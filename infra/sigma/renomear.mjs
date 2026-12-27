// Who a viewer is: their Twitch user id, never their login. Twitch lets anyone change their login (hartz_ws became
// hartzws on 2026-12-10, and the credits that day called him "Primeira vez aqui": the table, keyed by login, took the
// new one for a new person, with none of his Σ, lives, races or draws). The id never changes, so it decides who is who,
// and the login stays what it has always been here: the key, the address on the site (/torcedor/<login>) and what the
// chat's commands send.
//
// - Each viewer's item keeps their id (`twitchId`), and the item "#id/<id>" says which login is theirs now (`login` is
//   its key, `de` the viewer's login). POST /presenca learns the id of anyone it credits whose item hasn't one: from
//   the chat's own tags (the stand sends each speaker's `user-id`), else from DecAPI (decapi.me/twitch/id/<login>, the
//   one the site already uses for Twitch photos), a few a minute. GET /eu learns it from the site's Twitch sign-in.
// - When a login comes with an id that "#id/<id>" gives to another login, that's the same person under a new name:
//   everything of the old login moves to the new one, here (`planoDeRenomear`) and in the profile and Pix APIs (their
//   POST /canal/renomear, with the key). Nothing is lost: their two items become one (`juntarPessoa`), and every other
//   item naming the old login (the live's people, the draws kept for good, the viewers' matches' ranks and nicks, the
//   duel's and the race's rankings, other viewers' latest fights) names the new one instead.
// - The old item stays as a forwarding note (`renomeado`: the new login, with the id), so the site can send
//   /torcedor/<old> to the new page. Twitch frees an old login after a while: if someone else (another id) comes with it,
//   the note is cleared and they start as themselves.
//
// The texts that only show a name as it was (a team called "Time hartz_ws", the Discord message of a draw) stay as they
// were; only values that are exactly the old login are changed.

export const ID = /^\d{1,20}$/
export const chaveDoId = (id) => `#id/${id}`

const num = (x) => Number(x ?? 0) || 0
const mais = (a, b, campos) => Object.fromEntries(campos.map((c) => [c, num(a?.[c]) + num(b?.[c])]))
const conjunto = (s) => (s instanceof Set ? [...s] : Array.isArray(s) ? s : [])
const porData = (lista, max) =>
  [...new Map(lista.map((x) => [x.id ?? JSON.stringify(x), x])).values()].sort((a, b) => (String(b.em) < String(a.em) ? -1 : String(b.em) > String(a.em) ? 1 : 0)).slice(0, max)

/**
 * The streak as of the merged item's last live. `dias`: every kept live, oldest first (#canal's `dias`). The later
 * item's run goes on with the earlier one's when the earlier one's last live is the one right before that run began.
 */
function sequenciaJunta(depois, antes, dias) {
  const s = num(depois.sequencia)
  if (!antes?.ultimaLive || !s) return s
  if (antes.ultimaLive === depois.ultimaLive) return Math.max(s, num(antes.sequencia))
  const i = dias.indexOf(depois.ultimaLive)
  return i >= s && dias[i - s] === antes.ultimaLive ? s + num(antes.sequencia) : s
}

/**
 * One viewer's item from their old login's and their new one's (either may be missing): the new login's, with
 * everything of the old one added. A live both watched (they changed their login mid-live) counts once.
 */
export function juntarPessoa(velho, novo, para, dias = []) {
  const a = velho ?? {}
  const b = novo ?? {}
  const assistidas = { ...(a.assistidas ?? {}) }
  for (const [dia, m] of Object.entries(b.assistidas ?? {})) assistidas[dia] = num(assistidas[dia]) + num(m)
  const repetidas = Object.keys(a.assistidas ?? {}).filter((d) => b.assistidas && d in b.assistidas).length
  // The later of the two, by their last live, is who they are now.
  const [depois, antes] = String(a.ultimaLive ?? "") > String(b.ultimaLive ?? "") ? [a, b] : [b, a]
  const sequencia = sequenciaJunta(depois, antes, dias)
  const r = {
    ...a,
    ...b,
    login: para,
    ...mais(a, b, ["sigma", "minutos", "doado"]),
    lives: Math.max(0, num(a.lives) + num(b.lives) - repetidas),
    sequencia,
    recorde: Math.max(num(a.recorde), num(b.recorde), num(a.sequencia), num(b.sequencia), sequencia),
  }
  if (!r.doado) delete r.doado
  // Where part of their Σ came from (index.mjs, ORIGEM).
  for (const c of ["deVitorias", "deBolao"]) {
    if (a[c] || b[c]) r[c] = num(a[c]) + num(b[c])
    else delete r[c]
  }
  if (Object.keys(assistidas).length) r.assistidas = assistidas
  // Whoever lacks `primeira` was there before 2026-11-07: the earlier of the two, or none.
  r.primeira = a.lives && !a.primeira ? undefined : b.lives && !b.primeira ? undefined : [a.primeira, b.primeira].filter(Boolean).sort()[0]
  if (!r.primeira) delete r.primeira
  for (const c of ["ultimaLive", "minuto"]) {
    const v = [a[c], b[c]].filter((x) => x != null).sort((x, y) => (x < y ? 1 : -1))[0]
    if (v != null) r[c] = v
  }
  if (a.ultimaLive && a.ultimaLive === b.ultimaLive) r.minutosLive = num(a.minutosLive) + num(b.minutosLive)
  else if (depois.minutosLive != null) r.minutosLive = depois.minutosLive
  const sinais = new Set([...conjunto(a.sinais), ...conjunto(b.sinais)])
  if (sinais.size) r.sinais = sinais
  else delete r.sinais
  const dedicatorias = porData([...(a.dedicatorias ?? []), ...(b.dedicatorias ?? [])], 60)
  if (dedicatorias.length) r.dedicatorias = dedicatorias
  if (a.corridas || b.corridas) {
    const x = a.corridas ?? {}
    const y = b.corridas ?? {}
    r.corridas = { ...mais(x, y, ["v", "p", "c"]), ultimas: porData([...(x.ultimas ?? []), ...(y.ultimas ?? [])], 10) }
    const melhor = Math.min(x.melhor ?? Infinity, y.melhor ?? Infinity)
    if (Number.isFinite(melhor)) r.corridas.melhor = melhor
  }
  if (a.duelos || b.duelos) {
    const x = a.duelos ?? {}
    const y = b.duelos ?? {}
    const classes = { ...(x.classes ?? {}) }
    for (const [k, [v, p]] of Object.entries(y.classes ?? {})) classes[k] = [num(classes[k]?.[0]) + num(v), num(classes[k]?.[1]) + num(p)]
    r.duelos = { ...mais(x, y, ["v", "p"]), classes, ultimas: porData([...(x.ultimas ?? []), ...(y.ultimas ?? [])], 10) }
  }
  delete r.renomeado
  delete r.renomeadoEm
  return a.login ? renomearValor(r, a.login, para) : r
}

// When the old login and the new one are both keys of the same map, what the new key keeps. The rankings add up the
// two records; a rank, the later one; anything else, the new login's own.
function juntarChave(pai, velho, novo) {
  if (pai === "placar") {
    const r = { ...velho, ...novo }
    for (const c of ["v", "p", "c"]) if (c in velho || c in novo) r[c] = num(velho[c]) + num(novo[c])
    return r
  }
  if (pai === "ranks") return String(velho?.em ?? "") > String(novo?.em ?? "") ? velho : novo
  return novo
}

/** `v` with every value that is exactly `de`, and every key that is `de`, made `para`. */
export function renomearValor(v, de, para, pai = "") {
  if (v === de) return para
  if (v instanceof Set) return new Set([...v].map((x) => (x === de ? para : x)))
  if (Array.isArray(v)) {
    const r = v.map((x) => renomearValor(x, de, para, pai))
    // A list of logins that had both keeps one.
    return v.includes(de) && v.includes(para) && v.every((x) => typeof x === "string") ? [...new Set(r)] : r
  }
  if (v && typeof v === "object") {
    const r = {}
    for (const [k, x] of Object.entries(v)) {
      if (k === de) continue
      r[k] = renomearValor(x, de, para, k)
    }
    if (Object.hasOwn(v, de)) {
      const velho = renomearValor(v[de], de, para, de)
      r[para] = Object.hasOwn(v, para) ? juntarChave(pai, velho, r[para]) : velho
    }
    return r
  }
  return v
}

const mencionaValor = (v, de) =>
  v === de ||
  (v instanceof Set ? v.has(de) : Array.isArray(v) ? v.some((x) => mencionaValor(x, de)) : !!v && typeof v === "object" && Object.entries(v).some(([k, x]) => k === de || mencionaValor(x, de)))

const ehPessoa = (i) => !i.login.startsWith("#")
// The fields a viewer's item may hold beyond these are left alone by the forwarding note; these are what it removes.
const TRAVA = { "#pareamento": "versao", "#duelos": "total", "#corridas": "total" }

/**
 * The writes that move the login `de` to `para` (the same Twitch id, `twitchId`), from every item of the table
 * (`itens`, a scan). Each is an UpdateItem's input without TableName:
 * - `pessoa`: the two viewer items as one transaction, the new login's item made the two joined and the old one the
 *   forwarding note, each only as read (so nothing credited between the read and the write is lost, and a second run
 *   finds the note and joins nothing twice); null when the old item is already a note;
 * - `outros`: every other item naming `de`: the live's people by ADD, then DELETE (the stand adds to them every minute),
 *   the rankings and the viewers' matches only on the version read (their own lock), anything else whole.
 */
export function planoDeRenomear(itens, de, para, twitchId, agora = new Date().toISOString()) {
  const porLogin = Object.fromEntries(itens.map((i) => [i.login, i]))
  const velho = porLogin[de]
  const novo = porLogin[para]
  const dias = [...conjunto(porLogin["#canal"]?.dias)].sort()
  let pessoa = null
  if (velho && !velho.renomeado) {
    const junto = juntarPessoa(velho, novo, para, dias)
    junto.twitchId = twitchId
    const campos = Object.keys(junto).filter((c) => c !== "login" && junto[c] !== undefined)
    const remover = Object.keys(novo ?? {}).filter((c) => c !== "login" && !(c in junto))
    const nomes = Object.fromEntries([...campos, ...remover].map((c, n) => [`#c${n}`, c]))
    const nome = Object.fromEntries(Object.entries(nomes).map(([k, c]) => [c, k]))
    const valores = Object.fromEntries(campos.map((c, n) => [`:v${n}`, junto[c]]))
    if (novo?.minuto != null) valores[":m0"] = novo.minuto
    const novoComo = {
      Key: { login: para },
      UpdateExpression: `SET ${campos.map((c, n) => `${nome[c]} = :v${n}`).join(", ")}${remover.length ? ` REMOVE ${remover.map((c) => nome[c]).join(", ")}` : ""}`,
      ExpressionAttributeNames: nomes,
      ExpressionAttributeValues: valores,
      ConditionExpression: novo?.minuto != null ? "minuto = :m0" : "attribute_not_exists(minuto)",
    }
    const tirar = Object.keys(velho).filter((c) => c !== "login")
    const sair = tirar.filter((c) => c !== "twitchId")
    const nomesVelho = Object.fromEntries(tirar.map((c, n) => [`#c${n}`, c]))
    const velhoComo = {
      Key: { login: de },
      UpdateExpression: `SET renomeado = :para, twitchId = :id, renomeadoEm = :em${sair.length ? ` REMOVE ${sair.map((c) => `#c${tirar.indexOf(c)}`).join(", ")}` : ""}`,
      ...(sair.length ? { ExpressionAttributeNames: Object.fromEntries(Object.entries(nomesVelho).filter(([, c]) => c !== "twitchId")) } : {}),
      ExpressionAttributeValues: { ":para": para, ":id": twitchId, ":em": agora, ...(velho.minuto != null ? { ":m0": velho.minuto } : {}) },
      ConditionExpression: velho.minuto != null ? "attribute_not_exists(renomeado) AND minuto = :m0" : "attribute_not_exists(renomeado)",
    }
    pessoa = [novoComo, velhoComo]
  }
  const outros = []
  for (const i of itens) {
    if (i.login === de || i.login === para || i.renomeado) continue
    if (!mencionaValor(Object.fromEntries(Object.entries(i).filter(([k]) => k !== "login")), de)) continue
    if (i.login.startsWith("#live/")) {
      // Two writes: DynamoDB refuses ADD and DELETE on one attribute in one.
      if (conjunto(i.pessoas).includes(de))
        outros.push(
          { Key: { login: i.login }, UpdateExpression: "ADD pessoas :para", ExpressionAttributeValues: { ":para": new Set([para]) } },
          { Key: { login: i.login }, UpdateExpression: "DELETE pessoas :de", ExpressionAttributeValues: { ":de": new Set([de]) } },
        )
      continue
    }
    const mudados = Object.keys(i).filter((k) => k !== "login" && mencionaValor(i[k], de))
    const trava = TRAVA[i.login]
    const nomes = Object.fromEntries(mudados.map((c, n) => [`#c${n}`, c]))
    const valores = Object.fromEntries(mudados.map((c, n) => [`:v${n}`, renomearValor(i[c], de, para, c)]))
    let set = mudados.map((c, n) => `#c${n} = :v${n}`)
    let condicao
    if (trava && i[trava] != null) {
      nomes["#trava"] = trava
      valores[":trava"] = i[trava]
      condicao = "#trava = :trava"
      // The viewers' matches' version goes up, as any change of theirs does.
      if (trava === "versao") (set = [...set, "#trava = :travaNova"]), (valores[":travaNova"] = num(i[trava]) + 1)
    }
    // A viewer's own item (their latest fights name their rival): only as read, like their minute.
    if (ehPessoa(i) && i.minuto != null) (condicao = "minuto = :m0"), (valores[":m0"] = i.minuto)
    outros.push({ Key: { login: i.login }, UpdateExpression: `SET ${set.join(", ")}`, ExpressionAttributeNames: nomes, ExpressionAttributeValues: valores, ...(condicao ? { ConditionExpression: condicao } : {}) })
  }
  return { pessoa, outros }
}
