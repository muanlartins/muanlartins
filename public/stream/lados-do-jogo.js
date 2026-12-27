// Which of a draw's two teams (infra/sigma/pareamento.mjs) is on which side of a private match in Rocket League:
// blue is the game's team 0, orange its team 1. Found by the players' in-game names against each team's logins and
// chat names (and aliados.json, in-game names Luan has tied to a login, and the draw's own `nicks`), or by Luan
// himself when he plays (his side is his team's). Shared by the Campeonato scene (campeonato.html, which draws the
// match) and the Pareamento dock (pareamento.html, which takes each game's score from the Partidas dock, 2026-12-04).
//
// aliados.json changes only with a release, which is no use mid-live (Luan, 2026-12-05: "o DirectLion5518 é o
// paulinhogc8, e eu não consegui adaptar o nome dele"): since then the Pareamento dock ties a nick to a login in the
// Σ API (pareamento.mjs's `nicks`, the "nick" action), and every page that reads the draw's state hands it over with
// `definirNicks(estado.nicks)`. A name either map ties to someone is theirs and nobody else's, the dock's map first.

// A name as the game and the chat write it, compared loosely: lowercase, no accents, 0→o and the like, letters and
// digits only. An in-game name is someone's when it's their login or chat name, or holds it (ExponjaBR is exp0nja),
// or aliados.json or the draw's nicks name it theirs (and then only theirs).
const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b" }
export const solto = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[0134578]/g, (d) => LEET[d])
    .replace(/[^a-z0-9]/g, "")

let aliados = new Map() // in-game name → login
/** aliados.json, once; `base` is where the page finds it. */
export const carregarAliados = (base = "aliados.json") =>
  fetch(base)
    .then((r) => r.json())
    .then((j) => (aliados = new Map(j.aliados.flatMap((a) => a.jogo.map((n) => [n, a.login])))))
    .catch(() => {})

let nicks = new Map() // in-game name → login, the draw's (pareamento.mjs)
/** The draw's `nicks` ({ in-game name: login }, from GET /pareamento), each time the page reads the state. */
export function definirNicks(mapa) {
  nicks = new Map(Object.entries(mapa && typeof mapa === "object" ? mapa : {}).filter(([, l]) => typeof l === "string" && l))
}

/** Whose an in-game name is by name alone, as the dock's nicks or aliados.json tie it: a login, or null. */
export const quemE = (nomeNoJogo) => nicks.get(nomeNoJogo) ?? aliados.get(nomeNoJogo) ?? null

export function ehDele(nomeNoJogo, login, nome) {
  const dono = quemE(nomeNoJogo)
  if (dono) return dono === login
  const n = solto(nomeNoJogo)
  return [login, nome].some((x) => {
    const c = solto(x)
    return c && n && (c === n || (Math.min(c.length, n.length) >= 4 && (n.includes(c) || c.includes(n))))
  })
}

/**
 * Whether the draw's two teams play the other way round from the game's sides: `times` [the match's a, its b], each
 * { logins, nomes: { login: chat name } }; `jogadores` the game's [{ nome, time: 0 | 1 }]; `dono` Luan's login and
 * `ladoDoDono` his side when he plays (null when he watches). Ties stay as drawn (a first, blue).
 */
export function virado(times, jogadores, dono = null, ladoDoDono = null) {
  const { porDono, direto, trocado } = contarLados(times, jogadores, dono, ladoDoDono)
  return porDono ?? trocado > direto
}

/**
 * Whether `virado` knew the sides rather than guessed them (the Pareamento dock's automatic confirm, 2026-12-11):
 * Luan's side when he plays in one of the two teams, else more names on one way round than on the other.
 */
export function ladosClaros(times, jogadores, dono = null, ladoDoDono = null) {
  const { porDono, direto, trocado } = contarLados(times, jogadores, dono, ladoDoDono)
  return porDono !== null || direto !== trocado
}

function contarLados(times, jogadores, dono, ladoDoDono) {
  if (ladoDoDono === 0 || ladoDoDono === 1) {
    const dele = times.findIndex((t) => t.logins.includes(dono))
    if (dele >= 0) return { porDono: dele !== ladoDoDono, direto: 0, trocado: 0 }
  }
  const doLado = (n) => jogadores.filter((j) => j.time === n).map((j) => j.nome)
  const acertos = (time, nomes) => nomes.filter((n) => time.logins.some((l) => ehDele(n, l, time.nomes[l]))).length
  const direto = acertos(times[0], doLado(0)) + acertos(times[1], doLado(1))
  const trocado = acertos(times[0], doLado(1)) + acertos(times[1], doLado(0))
  return { porDono: null, direto, trocado }
}
