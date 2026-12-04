// Each live, kept (since 2026-12-01; Luan: "eu queria saber exatamente quais lives cada viewer assistiu, as estatísticas
// de cada live", so that "eu assistia suas lives no início!" can be checked on the profile years on). From that day on,
// nothing before it: the table had only totals, and Luan let the past go ("o que foi até hoje foi").
//
// A live is a day in Luan's time, as everywhere in the Σ API. Two places hold it, both written by POST /presenca:
//
// - on each viewer's item, `assistidas`: a map day → the minutes they were in that live, set in the same update that
//   credits their minute (so it's counted exactly as their Σ minutes are, once a minute, never twice);
// - the item "#live/<day>": the live's own numbers: `pessoas` (a string set of everyone credited in it), `minutos` (their
//   minutes summed), `duracao` (minutes with anyone credited), `pico` (the most in the chat in one minute), `inicio` and
//   `fim` (the first and last such minute, ms), `ultimoMinuto` (so a second overlay calling in the same minute doesn't
//   count it twice). Its key isn't a login (LOGIN refuses "#"), so no viewer route reaches it, and the scans that list
//   viewers skip it (no `lives`, no `minuto`).
//
// "#canal" keeps `dias`, the set of every day kept, for GET /lives.
//
// GET /mes?mes=2026-12 is a month's whole crowd in one read: everyone in at least one of its lives, with how many and
// their minutes (`torcidaDoMes`), for the site's tree of December's crowd (Exp0nja's idea, 2026-12-03: a ball for each
// one who watched a live of December 2026).
//
// The live's writes never cost anyone their Σ: a viewer's update that fails for its history part is tried again without
// it, and the live's item is written apart, its errors logged and swallowed.

export const PRIMEIRO_DIA = "2026-12-01"
export const DIA = /^\d{4}-\d{2}-\d{2}$/
export const chaveDaLive = (dia) => `#live/${dia}`

/**
 * The viewer's minute, with the live's history: what to add to the update index.mjs already builds for a credited
 * minute. `temMapa`: their item already has `assistidas` (DynamoDB can't set a key in a map that isn't there).
 */
export function minutoNaHistoria(dia, temMapa) {
  return temMapa
    ? { set: "assistidas.#dia = if_not_exists(assistidas.#dia, :zero) + :um", nomes: { "#dia": dia }, valores: { ":zero": 0 } }
    : { set: "assistidas = :assistidas", nomes: {}, valores: { ":assistidas": { [dia]: 1 } } }
}

/**
 * The live's item this minute: who was credited (already once each), how many were in the chat and how many of them
 * show a sign of a person (reais.mjs; `picoTorcida`, the peak the site shows, since 2026-12-04).
 */
export function minutoDaLive(dia, minuto, agora, creditados, presentes, reais = 0) {
  const chave = { login: chaveDaLive(dia) }
  const atualizacoes = []
  if (creditados.length)
    atualizacoes.push({
      Key: chave,
      UpdateExpression: "ADD pessoas :pessoas, minutos :n",
      ExpressionAttributeValues: { ":pessoas": new Set(creditados), ":n": creditados.length },
    })
  // Once per minute however many overlays call: the live's length and its ends.
  atualizacoes.push({
    Key: chave,
    ConditionExpression: "attribute_not_exists(ultimoMinuto) OR ultimoMinuto < :m",
    UpdateExpression: "SET ultimoMinuto = :m, fim = :agora, inicio = if_not_exists(inicio, :agora) ADD duracao :um",
    ExpressionAttributeValues: { ":m": minuto, ":agora": agora, ":um": 1 },
  })
  // Its peak: only ever up.
  if (presentes > 0)
    atualizacoes.push({
      Key: chave,
      ConditionExpression: "attribute_not_exists(pico) OR pico < :p",
      UpdateExpression: "SET pico = :p",
      ExpressionAttributeValues: { ":p": presentes },
    })
  if (reais > 0)
    atualizacoes.push({
      Key: chave,
      ConditionExpression: "attribute_not_exists(picoTorcida) OR picoTorcida < :p",
      UpdateExpression: "SET picoTorcida = :p",
      ExpressionAttributeValues: { ":p": reais },
    })
  return atualizacoes
}

/**
 * A live's numbers, as the API answers them (no list of logins: GET /live?dia= has the people). With `reais`, the
 * items of the people the site shows (reais.mjs), its people and minutes are theirs alone, and its peak theirs: kept
 * since 2026-12-04 (`picoTorcida`), before that at most how many of them there were.
 */
export function numerosDaLive(dia, item, reais) {
  if (!item) return null
  const deles = reais?.filter((i) => Number(i?.assistidas?.[dia]) > 0)
  const pessoas = deles ? deles.length : (item.pessoas?.size ?? item.pessoas?.length ?? 0)
  return {
    dia,
    pessoas,
    minutos: deles ? deles.reduce((t, i) => t + Number(i.assistidas[dia]), 0) : (item.minutos ?? 0),
    duracao: item.duracao ?? 0,
    pico: deles ? Math.min(item.picoTorcida ?? item.pico ?? 0, pessoas) : (item.pico ?? 0),
    inicio: item.inicio ?? null,
    fim: item.fim ?? null,
  }
}

/** Someone's lives, oldest first: [{ dia, minutos }]. */
export function livesDaPessoa(assistidas) {
  return Object.entries(assistidas ?? {})
    .filter(([dia, minutos]) => DIA.test(dia) && Number(minutos) > 0)
    .map(([dia, minutos]) => ({ dia, minutos: Number(minutos) }))
    .sort((a, b) => (a.dia < b.dia ? -1 : 1))
}

/** Everyone in a live, most minutes first, from their items (`publico` adds their Σ and the rest). */
export function quemAssistiu(dia, itens, publico) {
  return itens
    .filter((i) => i && Number(i.assistidas?.[dia]) > 0)
    .map((i) => ({ login: i.login, ...publico(i), minutosLive: Number(i.assistidas[dia]), ...(i.primeira ? { primeira: i.primeira } : {}) }))
    .sort((a, b) => b.minutosLive - a.minutosLive || b.sigma - a.sigma || (a.login < b.login ? -1 : 1))
}

export const MES = /^\d{4}-\d{2}$/

/**
 * A month's crowd, from everyone's items: who was in at least one of its lives, with how many (`lives`), their minutes
 * in them and the first of them (`primeira`); most lives first, then most minutes.
 */
export function torcidaDoMes(mes, itens) {
  return itens
    .flatMap((i) => {
      const dias = livesDaPessoa(i?.assistidas).filter((l) => l.dia.startsWith(`${mes}-`))
      if (!dias.length) return []
      return [{ login: i.login, lives: dias.length, minutos: dias.reduce((t, l) => t + l.minutos, 0), primeira: dias[0].dia }]
    })
    .sort((a, b) => b.lives - a.lives || b.minutos - a.minutos || (a.login < b.login ? -1 : 1))
}

/** The days kept, newest first. */
export const diasGuardados = (canal) => [...(canal?.dias ?? [])].filter((d) => DIA.test(d)).sort().reverse()
