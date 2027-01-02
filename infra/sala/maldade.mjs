// The Pista da maldade (Luan, 2027-01-01, from Exp0nja's "me against every viewer"): one of them, picked on the dock,
// runs a track; before each round each viewer leaves one more trap on it, and the traps pile up. Whoever's trap gets the
// runner scores, and so does whoever's spring or tomato sent them there.
//
// The run itself isn't here: the runner's own page plays it, with no network in between, and says how it went (a death
// and by whose trap, across the line, out of time). What it pressed goes by to the live's screen ("corre" in sala.mjs),
// which plays the very same run from it. The room keeps the track, the lives and the score, and refuses a trap that
// would leave no way through (the robot of maldade-robo.mjs looks for one).
//
// Phases: "chamada" → "armando" (each leaves theirs; whoever doesn't gets one placed for them) → "correndo" → "passou"
// or "acabou" (the screen is still showing it) → "armando" …, or "fim". The phones hear how a game ended only once the
// screen has shown it.

import * as Regras from "./maldade-regras.mjs"
import { criarRobo } from "./maldade-robo.mjs"

const { completar, passa } = criarRobo(Regras)
const { TIPOS, montar, por: porNaPista, serve, sortear } = Regras

export const TURMA_MAX = 20
export const RODADAS = 4
/** How many traps a round brings, whoever they are: few people leave more each, a crowd takes turns. */
export const POR_RODADA = 12
const POR_PESSOA = 3
export const VIDAS = [5, 10, 15, 20]
export const TEMPO = 80_000
/** To choose a place: the first time there's more to look at. */
const ESCOLHE = [40_000, 30_000]
const VIAGEM = 1_500

const pistaDe = (jogo) => ({ ...montar(jogo.roteiro), armadilhas: jogo.armadilhas })
const novo = (login) => ({ login, mortes: 0, passes: 0, postas: 0 })
const naTurma = (jogo, login) => jogo.turma.some((p) => p.login === login)
const trocar = (jogo, login, muda) => jogo.turma.map((p) => (p.login === login ? { ...p, ...muda(p) } : p))

// (called by the arcade's vote nobody is picked to run: Luan, when he's in the room)
export function abrir({ id, inscritos = [], lutadores = [], vidas }, agora) {
  const corre = lutadores[0] ? String(lutadores[0]).toLowerCase() : inscritos.includes("muanlartins") ? "muanlartins" : null
  const n = VIDAS.includes(vidas) ? vidas : 10
  return { id: String(id), nome: "maldade", tipo: "maldade", lutadores: [], respostas: {}, corre, pronto: false, turma: inscritos.filter((l) => l !== corre).slice(0, TURMA_MAX).map(novo), roteiro: null, armadilhas: [], rodada: 0, fase: "chamada", faltam: {}, comeco: n, vidas: n, vida: 0, resta: TEMPO, sala: 0, venceu: null, podio: null, fecha: null, em: agora }
}

/** Who leaves traps in this round, and how many each: whoever has left the fewest first. */
function repartir(jogo) {
  const livres = montar(jogo.roteiro).lugares.length - jogo.armadilhas.length
  const cada = Math.min(POR_PESSOA, Math.max(1, Math.round(POR_RODADA / jogo.turma.length)))
  const fila = [...jogo.turma].sort((a, b) => a.postas - b.postas)
  const faltam = {}
  let n = Math.min(POR_RODADA, livres)
  for (let k = 0; k < cada; k++) for (const p of fila) if (n > 0) (faltam[p.login] = (faltam[p.login] ?? 0) + 1), n--
  return faltam
}
function armar(jogo, agora) {
  const j = { ...jogo, rodada: jogo.rodada + 1, fase: "armando", resta: TEMPO, sala: 0, venceu: null }
  return { ...j, faltam: repartir(j), fecha: agora + ESCOLHE[j.rodada > 1 ? 1 : 0] }
}
export function comecar(jogo, agora, sorte, recusar) {
  if (jogo.fase !== "chamada") recusar("fase")
  if (!jogo.corre || !jogo.turma.length) recusar("vazia")
  return armar({ ...jogo, roteiro: sortear(sorte) }, agora)
}

/** The time to choose is over, or everyone has: the rest are placed for them, and the run begins. */
export function fechar(jogo, _, sorte, recusar) {
  if (jogo.fase !== "armando") recusar("fase")
  const fila = Object.entries(jogo.faltam).flatMap(([l, n]) => Array(n).fill(l))
  const pista = completar(pistaDe(jogo), fila, { rodada: jogo.rodada, sorte })
  return { ...jogo, armadilhas: pista.armadilhas, faltam: {}, turma: jogo.turma.map((p) => ({ ...p, postas: pista.armadilhas.filter((a) => a.dono === p.login).length })), fase: "correndo", fecha: null }
}

/** The screen has shown how the round went. */
export function mostrar(jogo, recusar, agora = Date.now()) {
  if (jogo.fase === "passou") return armar(jogo, agora)
  if (jogo.fase !== "acabou") recusar("fase")
  return { ...jogo, fase: "fim", podio: classificar(jogo) }
}
const pontos = (p) => p.mortes * 2 + p.passes
/** Everyone's place: who won first. With the runner through, the viewers come after; else the runner has none. */
function classificar(jogo) {
  const l = [...jogo.turma].sort((a, b) => pontos(b) - pontos(a))
  // who never got anybody has no place: with the clock or the falls alone the crowd wins, and nobody in it
  const lugar = (p) => (pontos(p) ? (jogo.venceu ? 2 : 1) + l.filter((q) => pontos(q) > pontos(p)).length : null)
  const turma = l.map((p) => ({ login: p.login, lugar: lugar(p), mortes: p.mortes, passes: p.passes }))
  const ele = { login: jogo.corre, lugar: jogo.venceu ? 1 : null, passou: jogo.venceu ? jogo.rodada : jogo.rodada - 1 }
  return jogo.venceu ? [ele, ...turma] : [...turma, ele]
}

/** The runner's page tells how it's going. `vida` is the life it's about: said twice, it counts once. */
function correr(jogo, dado, recusar) {
  if (jogo.fase !== "correndo") recusar("fase")
  if (dado.vida !== jogo.vida) recusar("repetida")
  const resta = Math.min(jogo.resta, Math.max(0, Math.round(Number(dado.resta) || 0)))
  const sala = Math.min(jogo.roteiro.length - 1, Math.max(0, Math.floor(Number(dado.sala) || 0)))
  const j = { ...jogo, resta, sala, vida: jogo.vida + 1 }
  if (dado.chegou === true) return jogo.rodada >= RODADAS ? { ...j, fase: "acabou", venceu: true } : { ...j, fase: "passou", venceu: true, vidas: jogo.vidas + 2 }
  if (dado.tempo === true) return { ...j, resta: 0, fase: "acabou", venceu: false }
  if (!dado.morte) recusar("valor")
  const { dono, ajuda } = dado.morte
  const conta = (l, login, campo) => l.map((p) => (p.login === login ? { ...p, [campo]: p[campo] + 1 } : p))
  let turma = jogo.turma
  // only a trap that's there gets anybody, and nobody helps themselves
  if (jogo.armadilhas.some((a) => a.dono === dono)) {
    turma = conta(turma, dono, "mortes")
    if (ajuda && ajuda !== dono) turma = conta(turma, ajuda, "passes")
  }
  const vidas = jogo.vidas - 1
  return { ...j, turma, vidas, ...(vidas <= 0 && { fase: "acabou", venceu: false }) }
}

export function responder(jogo, login, dado, agora, sorte, recusar) {
  if (jogo.fase === "chamada") {
    if (typeof dado.pronto !== "boolean") recusar("valor")
    if (login === jogo.corre) return dado.pronto ? { ...jogo, pronto: true } : { ...jogo, corre: null, pronto: false }
    return dado.pronto ? por(jogo, login, recusar) : tirar(jogo, login)
  }
  if (login === jogo.corre) return correr(jogo, dado, recusar)
  if (jogo.fase !== "armando" || agora > jogo.fecha + VIAGEM) recusar("fechou")
  if (!jogo.faltam[login]) recusar("torcida")
  const pista = pistaDe(jogo)
  const lugar = pista.lugares.find((l) => l.id === dado.lugar)
  if (!lugar || !Object.hasOwn(TIPOS, dado.tipo) || !serve(lugar, dado.tipo)) recusar("valor")
  if (jogo.armadilhas.some((a) => a.lugar === lugar.id)) recusar("ocupado")
  const com = porNaPista(pista, { lugar: lugar.id, tipo: dado.tipo, dono: login, lado: dado.lado === 1 ? 1 : -1, fase: Math.floor(sorte() * 24) / 10, rodada: jogo.rodada })
  if (!passa(com, lugar.sala)) recusar("caminho")
  const { [login]: n, ...outros } = jogo.faltam
  const faltam = n > 1 ? { ...outros, [login]: n - 1 } : outros
  const j = { ...jogo, armadilhas: com.armadilhas, faltam, turma: trocar(jogo, login, (p) => ({ postas: p.postas + 1 })) }
  return Object.keys(faltam).length ? j : fechar(j, agora, sorte, recusar)
}

/** In at any time: from the next round on they leave traps too. */
export function por(jogo, login, recusar) {
  if (jogo.fase === "fim") recusar("fase")
  if (estaNoJogo(jogo, login)) return jogo
  if (jogo.turma.length >= TURMA_MAX) recusar("cheia")
  return { ...jogo, turma: [...jogo.turma, novo(login)] }
}
/** Out: what they left on the track stays there. The runner leaves only before it starts. */
export function tirar(jogo, login) {
  if (login === jogo.corre) return jogo.fase === "chamada" ? { ...jogo, corre: null, pronto: false } : jogo
  if (!naTurma(jogo, login) || jogo.fase === "fim") return jogo
  const { [login]: _, ...faltam } = jogo.faltam
  return { ...jogo, turma: jogo.turma.filter((p) => p.login !== login), faltam }
}
/** Who runs, before it starts; whoever was going to goes up with the rest. */
export function escolher(jogo, login, recusar) {
  if (jogo.fase !== "chamada") recusar("fase")
  if (login === jogo.corre) return jogo
  const turma = jogo.turma.filter((p) => p.login !== login)
  return { ...jogo, corre: login, pronto: false, turma: jogo.corre && turma.length < TURMA_MAX ? [...turma, novo(jogo.corre)] : turma }
}

export const estaNoJogo = (jogo, login) => jogo.corre === login || naTurma(jogo, login)
export function trocarLogin(jogo, de, para) {
  if (!para) return tirar(jogo, de)
  const t = (l) => (l === de ? para : l)
  return { ...jogo, corre: t(jogo.corre), turma: jogo.turma.map((p) => ({ ...p, login: t(p.login) })), armadilhas: jogo.armadilhas.map((a) => ({ ...a, dono: t(a.dono) })), faltam: Object.fromEntries(Object.entries(jogo.faltam).map(([l, n]) => [t(l), n])), podio: jogo.podio?.map((p) => ({ ...p, login: t(p.login) })) ?? null }
}

/** Whether `login` throws things at the runner now. */
export const atira = (jogo, login) => jogo.fase === "correndo" && naTurma(jogo, login)

const comum = (jogo, agora) => {
  const { id, nome, tipo, corre, pronto, roteiro, armadilhas, rodada, fase, vidas, comeco, vida, resta, sala, faltam, podio } = jogo
  return { id, nome, tipo, corre, pronto, turma: jogo.turma, roteiro, armadilhas, rodada, total: RODADAS, tempo: TEMPO, fase, faltam, vidas, comeco, vida, resta, sala, podio, falta: jogo.fecha ? Math.max(0, jogo.fecha - agora) : null, fechaEm: jogo.fecha ?? null }
}
export const paraOPalco = (jogo, agora) => ({ ...comum(jogo, agora), lutadores: [], venceu: jogo.venceu })
export function paraOJogador(jogo, login, agora) {
  const j = comum(jogo, agora)
  const corro = jogo.corre === login
  // the new ones are the runner's surprise
  if (corro && jogo.fase === "armando") j.armadilhas = jogo.armadilhas.filter((a) => a.rodada < jogo.rodada)
  return { ...j, corro, eu: jogo.turma.findIndex((p) => p.login === login), venceu: jogo.fase === "fim" ? jogo.venceu : null }
}
