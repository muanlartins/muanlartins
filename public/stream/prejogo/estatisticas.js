// The viewers' tournament pre-show's numbers (prejogo.html): each player's record in the chat's matches so far, from
// the draws the Σ API keeps for good (GET /disputas, infra/sigma/disputas.mjs). The same rules as the site's
// (lib/disputas.ts: who played a game, a series won is a title), so a ficha on the live says what the player's page
// says. Pure, no DOM: scripts/prejogo-estatisticas.test.mjs runs it in Node.

export const CANAL = "muanlartins"

/** A match's games won by its team a and its team b. */
export const serie = (p) => [p.jogos.filter((j) => j.a > j.b).length, p.jogos.filter((j) => j.b > j.a).length]

/** Whether the table makes the champion, with no final: the rodízio, everyone against everyone (torneio.js). */
const porTabela = (d) => d.formato?.estilo === "rodizio" || (d.formato?.estilo === "pontos" && !d.formato.final)

/** The draw's last match: a single match's only one, a bracket's final; none when the table decides. */
export const final = (d) => porTabela(d) ? undefined : [...d.partidas].filter((p) => !p.terceiro).sort((x, y) => y.rodada - x.rodada)[0]

/** Someone's name as the chat shows it. */
export const nomeDe = (d, login) => (login === CANAL ? "Luan" : (d?.nomes?.[login] ?? login))

/** Every title, newest first: each draw's champion, its final's rival and the series' score from the champion's side. */
export function titulos(ds) {
  return ds.flatMap((d) => {
    if (d.campeao === null || d.campeao === undefined) return []
    if (porTabela(d)) return [{ disputa: d, time: d.times[d.campeao], partida: null, rival: null, placar: null }]
    const p = final(d)
    if (!p) return []
    const [a, b] = serie(p)
    const deA = p.a === d.campeao
    const rival = deA ? p.b : p.a
    return [{ disputa: d, time: d.times[d.campeao], partida: p, rival: rival === null ? null : d.times[rival], placar: deA ? [a, b] : [b, a] }]
  })
}

/**
 * Who played a game on each side. With every player's login known (from the game), them; otherwise the team as kept,
 * plus whoever the game named. Luan is the one the dock always knows, so a game with players but not him on a side he
 * was drawn to (a substitute played for him) leaves him out.
 */
export function ladosDoJogo(d, p, j) {
  const jogadores = j.jogadores ?? []
  const lado = (l, t) => {
    const deles = jogadores.filter((x) => x.lado === l)
    const conhecidos = deles.flatMap((x) => (x.login ? [x.login] : []))
    if (deles.length && conhecidos.length === deles.length) return conhecidos
    const time = (t === null || t === undefined ? [] : d.times[t].logins).filter((x) => x !== CANAL || !jogadores.length || conhecidos.includes(x))
    return [...new Set([...time, ...conhecidos])]
  }
  return { a: lado("a", p.a), b: lado("b", p.b) }
}

const NUMEROS = ["gols", "assistencias", "defesas", "chutes", "pontos"]

/** The team (index into the draw's teams) someone played a match for: the side of most of its games, else their own. */
function timeNaPartida(p, nosLados, time) {
  if (nosLados.a || nosLados.b) return nosLados.a >= nosLados.b ? p.a : p.b
  return time >= 0 && [p.a, p.b].includes(time) ? time : null
}

/** Whether a title is someone's: they played its final for the champions, or were in the champions' team and didn't play it. */
function campeaoDe(t, login) {
  const d = t.disputa
  const p = t.partida
  if (!p) return t.time.logins.includes(login)
  const nosLados = { a: 0, b: 0 }
  for (const j of p.jogos ?? []) {
    const l = ladosDoJogo(d, p, j)
    if (l.a.includes(login)) nosLados.a++
    else if (l.b.includes(login)) nosLados.b++
  }
  return timeNaPartida(p, nosLados, d.times.findIndex((x) => x.logins.includes(login))) === d.campeao
}

/**
 * Someone's record in the viewers' matches (`ds`, every kept draw): draws taken part in and played, series and games
 * with their wins, the game's numbers summed over the games that brought them (`comNumeros`), MVPs, the best game
 * (most points), titles, the first day they played, and who they played with and against, most games first.
 */
export function campanha(ds, login) {
  const c = { login, participacoes: 0, sorteado: 0, series: 0, seriesVencidas: 0, jogos: 0, vitorias: 0, comNumeros: 0, gols: 0, assistencias: 0, defesas: 0, chutes: 0, pontos: 0, mvps: 0, melhorJogo: null, titulos: [], estreia: null, rivais: [], parceiros: [] }
  const rivais = new Map()
  const parceiros = new Map()
  const contar = (m, d, outro, venceu) => {
    const x = m.get(outro) ?? { login: outro, nome: nomeDe(d, outro), jogos: 0, vitorias: 0 }
    x.jogos++
    if (venceu) x.vitorias++
    m.set(outro, x)
  }
  for (const d of ds) {
    const time = d.times.findIndex((t) => t.logins.includes(login))
    if ((d.inscritos ?? []).includes(login) || time >= 0) c.participacoes++
    if (time >= 0) c.sorteado++
    for (const p of d.partidas) {
      let jogou = false
      // The side they played the match's games on: a team's list misses the substitutions (2026-12-11: hartzws drawn
      // with exp0nja played the semifinal for Luan's team), so the series counts for the team they played for.
      const nosLados = { a: 0, b: 0 }
      for (const j of p.jogos ?? []) {
        const lados = ladosDoJogo(d, p, j)
        const lado = lados.a.includes(login) ? "a" : lados.b.includes(login) ? "b" : null
        if (!lado) continue
        jogou = true
        nosLados[lado]++
        const venceu = lado === "a" ? j.a > j.b : j.b > j.a
        c.jogos++
        if (venceu) c.vitorias++
        if (!c.estreia || d.dia < c.estreia) c.estreia = d.dia
        for (const outro of lado === "a" ? lados.b : lados.a) contar(rivais, d, outro, venceu)
        for (const outro of lado === "a" ? lados.a : lados.b) if (outro !== login) contar(parceiros, d, outro, venceu)
        const n = j.jogadores?.find((x) => x.login === login)
        if (n) {
          c.comNumeros++
          for (const k of NUMEROS) c[k] += n[k] ?? 0
          if (n.mvp) c.mvps++
          if (!c.melhorJogo || (n.pontos ?? 0) > c.melhorJogo.pontos) c.melhorJogo = { pontos: n.pontos ?? 0, gols: n.gols ?? 0, dia: d.dia }
        }
      }
      const seu = timeNaPartida(p, nosLados, time)
      if (jogou || (time >= 0 && p.vencedor !== null && p.vencedor !== undefined && [p.a, p.b].includes(time))) {
        c.series++
        if (p.vencedor === seu) c.seriesVencidas++
      }
    }
  }
  c.titulos = titulos(ds).filter((t) => campeaoDe(t, login))
  const ordem = (x, y) => y.jogos - x.jogos || y.vitorias - x.vitorias || x.nome.localeCompare(y.nome)
  c.rivais = [...rivais.values()].sort(ordem)
  c.parceiros = [...parceiros.values()].sort(ordem)
  return c
}

/** A number per game over the games that brought numbers (null without any). */
export const porJogo = (c, k) => (c.comNumeros ? c[k] / c.comNumeros : null)
/** Wins over games, 0–1 (null without a game). */
export const aproveitamento = (c) => (c.jogos ? c.vitorias / c.jogos : null)

/**
 * The ficha of someone in the match about to be played: their campanha, plus what the pre-show says of them.
 * `estreante`: they never played a game of the chat's matches. `parceiro`: the one they won the most games with (at
 * least 2 together). `carrasco`: the one who beat them the most (more losses than wins against, at least 2 games);
 * else `fregues`: the one they beat the most. `naPartida`: their record against the players of the other team.
 */
export function ficha(ds, login, outros = []) {
  const c = campanha(ds, login)
  const parceiro = c.parceiros.filter((x) => x.jogos >= 2).sort((x, y) => y.vitorias - x.vitorias || y.jogos - x.jogos)[0] ?? null
  const contra = c.rivais.filter((x) => x.jogos >= 2)
  const carrasco = contra.filter((x) => x.jogos - x.vitorias > x.vitorias).sort((x, y) => y.jogos - y.vitorias - (x.jogos - x.vitorias) || y.jogos - x.jogos)[0] ?? null
  const fregues = carrasco ? null : (contra.filter((x) => x.vitorias > x.jogos - x.vitorias).sort((x, y) => y.vitorias - x.vitorias || y.jogos - x.jogos)[0] ?? null)
  const naPartida = c.rivais.filter((x) => outros.includes(x.login))
  return { ...c, estreante: c.jogos === 0, parceiro, carrasco, fregues, naPartida }
}

/**
 * The two teams' past against each other: every game where someone of `a` played against someone of `b`, with how
 * many each side won, and the pair who met the most.
 */
export function confronto(ds, a, b) {
  const r = { jogos: 0, a: 0, b: 0, mesmosTimes: 0, duelos: [] }
  const duelos = new Map()
  for (const d of ds)
    for (const p of d.partidas)
      for (const j of p.jogos ?? []) {
        const l = ladosDoJogo(d, p, j)
        let lado = null
        if (l.a.some((x) => a.includes(x)) && l.b.some((x) => b.includes(x))) lado = "a"
        else if (l.b.some((x) => a.includes(x)) && l.a.some((x) => b.includes(x))) lado = "b"
        if (!lado) continue
        const deA = lado === "a" ? l.a : l.b
        const deB = lado === "a" ? l.b : l.a
        const venceuA = lado === "a" ? j.a > j.b : j.b > j.a
        r.jogos++
        if (venceuA) r.a++
        else r.b++
        if (a.every((x) => deA.includes(x)) && b.every((x) => deB.includes(x))) r.mesmosTimes++
        for (const x of deA.filter((y) => a.includes(y)))
          for (const y of deB.filter((z) => b.includes(z))) {
            const k = `${x}|${y}`
            const u = duelos.get(k) ?? { a: x, b: y, jogos: 0, vitoriasA: 0 }
            u.jogos++
            if (venceuA) u.vitoriasA++
            duelos.set(k, u)
          }
      }
  r.duelos = [...duelos.values()].sort((x, y) => y.jogos - x.jogos || Math.abs(y.vitoriasA * 2 - y.jogos) - Math.abs(x.vitoriasA * 2 - x.jogos))
  return r
}

/** A team's numbers summed from its players' fichas: titles, games, wins, and the numbers per game over them all. */
export function doTime(fichas) {
  const t = { titulos: 0, jogos: 0, vitorias: 0, comNumeros: 0, gols: 0, assistencias: 0, defesas: 0, chutes: 0, pontos: 0, mvps: 0, estreantes: 0 }
  for (const f of fichas) {
    t.titulos += f.titulos.length
    t.estreantes += f.estreante ? 1 : 0
    for (const k of ["jogos", "vitorias", "comNumeros", "mvps", ...NUMEROS]) t[k] += f[k]
  }
  return t
}

/**
 * The player to watch in the match: the most points per game among those with 3 games with numbers or more, else
 * whoever has the most titles, else the most games. Null when nobody played before.
 */
export function destaque(fichas) {
  const jogaram = fichas.filter((f) => !f.estreante)
  if (!jogaram.length) return null
  const firmes = jogaram.filter((f) => f.comNumeros >= 3)
  if (firmes.length) return firmes.sort((x, y) => porJogo(y, "pontos") - porJogo(x, "pontos"))[0]
  return jogaram.sort((x, y) => y.titulos.length - x.titulos.length || y.jogos - x.jogos)[0]
}

/** Everyone who ever played a game, with their record: the tournament's opening ranks the field against it. */
export function todos(ds) {
  const logins = new Set(ds.flatMap((d) => d.times.flatMap((t) => t.logins)))
  logins.delete(CANAL)
  return [...logins].map((login) => campanha(ds, login)).filter((c) => c.jogos)
}

/**
 * The draw's match to present: `id` when given, else the one the dock says is played now (`agora`), else the first
 * undecided with both teams, as the Campeonato scene picks it (campeonato.html's partidaDoSorteio). With its round's
 * name, its series length and its two teams { nome, logins, nomes }.
 */
export function partidaDoSorteio(s, id = null) {
  if (!s) return null
  const reais = s.partidas.filter((p) => !p.bye && p.a !== null && p.b !== null)
  const ordem = (p, q) => p.rodada - q.rodada || !!q.terceiro - !!p.terceiro || p.id.localeCompare(q.id, "pt", { numeric: true })
  const p = (id && reais.find((x) => x.id === id)) || reais.find((x) => x.id === s.agora && x.vencedor === null) || reais.filter((x) => x.vencedor === null).sort(ordem)[0]
  if (!p) return null
  const total = Math.max(...s.partidas.map((x) => x.rodada)) + 1
  const rodada = s.formato.tipo === "partida" ? "Partida da torcida" : p.terceiro ? "Disputa de 3º lugar" : p.nome ? p.nome : (["Final", "Semifinal", "Quartas de final"][total - 1 - p.rodada] ?? `Rodada ${p.rodada + 1}`)
  const time = (t) => ({
    nome: s.times[t].nome,
    logins: s.times[t].logins,
    nomes: Object.fromEntries(s.times[t].logins.map((l) => [l, nomeDe(s, l)])),
  })
  return { id: p.id, chave: `${s.id}/${p.id}`, rodada, md: p.melhorDe ?? s.formato.melhorDe ?? 1, jogos: p.jogos ?? [], a: time(p.a), b: time(p.b), partida: p, sorteio: s }
}

/** Whether nothing of the draw was played yet: its first match, when the pre-show opens the tournament. */
export const comecando = (s) => !!s && s.formato.tipo !== "partida" && s.partidas.every((p) => !(p.jogos ?? []).length && (p.vencedor === null || p.bye))

/** How many of the last games someone won in a row, up to now (games without a time are left out). */
export function sequencia(ds, login) {
  const jogos = []
  for (const d of ds)
    for (const p of d.partidas)
      for (const j of p.jogos ?? []) {
        if (!Number.isFinite(j.em)) continue
        const l = ladosDoJogo(d, p, j)
        if (l.a.includes(login)) jogos.push([j.em, j.a > j.b])
        else if (l.b.includes(login)) jogos.push([j.em, j.b > j.a])
      }
  jogos.sort((x, y) => y[0] - x[0])
  const fim = jogos.findIndex(([, venceu]) => !venceu)
  return fim < 0 ? jogos.length : fim
}

/**
 * The one thing the pre-show says of a player (2026-12-29; Luan: "mais dinâmico e menos papo torto"): the strongest
 * of what their games tell, as { tipo, valor, texto }. Only good things, and only with enough games to mean something.
 * `usados` counts the kinds already said of the others in this pre-show, so the sheets don't all say the same;
 * `companheiros` are their team mates today, `nome` gives someone's name as shown.
 */
export function manchete(f, { seguidas = 0, companheiros = [], usados = {}, nome = (l) => l } = {}) {
  if (f.estreante) return { tipo: "estreia", valor: "Estreia", texto: "primeiro jogo no campeonato" }
  const dec = (v) => v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const c = [[1, { tipo: "jogos", valor: String(f.jogos), texto: f.jogos === 1 ? "jogo no campeonato" : "jogos no campeonato" }]]
  if (f.melhorJogo?.pontos) c.push([20, { tipo: "melhor", valor: String(f.melhorJogo.pontos), texto: "pontos no melhor jogo" }])
  if (seguidas >= 3) c.push([90 + seguidas, { tipo: "sequencia", valor: String(seguidas), texto: "vitórias seguidas" }])
  const n = f.titulos.length
  if (n) c.push([n >= 3 ? 85 : 60, { tipo: "titulos", valor: String(n), texto: n === 1 ? "título" : "títulos" }])
  const freguesia = f.naPartida.filter((x) => x.jogos >= 3 && x.vitorias / x.jogos >= 0.65).sort((x, y) => y.vitorias / y.jogos - x.vitorias / x.jogos || y.jogos - x.jogos)[0]
  if (freguesia) c.push([80, { tipo: "contra", valor: `${freguesia.vitorias} de ${freguesia.jogos}`, texto: `vitórias contra ${nome(freguesia.login)}` }])
  if (f.mvps >= 2 && f.mvps / f.comNumeros >= 0.35) c.push([75, { tipo: "mvps", valor: `${f.mvps} MVPs`, texto: `em ${f.comNumeros} jogos` }])
  const dupla = f.parceiros.filter((x) => companheiros.includes(x.login) && x.vitorias >= 3 && x.vitorias / x.jogos >= 0.5).sort((x, y) => y.vitorias - x.vitorias)[0]
  if (dupla) c.push([70, { tipo: "dupla", valor: String(dupla.vitorias), texto: `vitórias ao lado de ${nome(dupla.login)}` }])
  if (f.comNumeros >= 3 && porJogo(f, "gols") >= 1.5) c.push([65, { tipo: "gols", valor: dec(porJogo(f, "gols")), texto: "gols por jogo" }])
  if (f.comNumeros >= 3 && porJogo(f, "defesas") >= 1.5) c.push([62, { tipo: "defesas", valor: dec(porJogo(f, "defesas")), texto: "defesas por jogo" }])
  return c.map(([peso, m]) => [peso / (1 + (usados[m.tipo] ?? 0)), m]).sort((x, y) => y[0] - x[0])[0][1]
}
