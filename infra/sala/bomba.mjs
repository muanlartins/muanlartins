// The bomb ("Bomba"; Luan, 2026-12-31: "falar palavras que contenham aquela sílaba… umas bombas que são as suas vidas"):
// the word game of BombParty. Whoever wants in stands in the ring round one bomb; a syllable comes up and whose turn it is
// types a word with it, which passes the bomb on. Each turn has its own time, whole, and everyone sees it run (Luan: "o
// tempo é individual", "explícito… na live inclusive"); past it the bomb goes off with whoever holds it, who loses a life. The last one standing wins. Everyone in the room sees the letters as they're typed.
//
// Phases: "chamada" (people come in: { pronto: true }) → "vez" (someone's turn; `rodada` counts the turns) → "estouro"
// (it went off; the screen shows it) → "vez" … → "fim". The dictionary is scripts/jogos/palavras.py's.
import { readFileSync } from "node:fs"
import { gunzipSync } from "node:zlib"

export const RODA_MAX = 14
export const VIDAS_MAX = 3
/** On a phone the keyboard has to open and thumbs are slower: each of their turns has this much more. */
export const FOLGA_CELULAR = 5_000
/** What each turn lasts, the same for everyone in a lap but for the phones' extra: a second less at each one. */
export const prazoDa = (volta, celular = false) => Math.max(6_000, 12_000 - 1_000 * volta) + (celular ? FOLGA_CELULAR : 0)
/** Using all of these gives a life back. */
export const LETRAS = "abcdefgilmnoprstuv"
export const PALAVRA_MAX = 24

export const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()

// one sorted buffer of lines and a binary search: half a million words cost a warm function nothing
let livro = null
export function existe(palavra) {
  livro ??= gunzipSync(readFileSync(new URL("./palavras.txt.gz", import.meta.url)))
  let a = 0
  let b = livro.length
  while (a < b) {
    let i = (a + b) >> 1
    while (i > a && livro[i - 1] !== 10) i--
    const fim = livro.indexOf(10, i)
    const linha = livro.toString("latin1", i, fim)
    if (linha === palavra) return true
    if (linha < palavra) a = fim + 1
    else b = i
  }
  return false
}
let lista = null
const silabas = () => (lista ??= JSON.parse(readFileSync(new URL("./silabas.json", import.meta.url), "utf8")).map(([s, texto, n, exemplos]) => ({ s, texto, n, exemplos })))

/** A syllable for this lap: the ones half the dictionary has first, rarer as it goes; none of the latest again. */
function sortearSilaba(jogo, sorte) {
  const v = jogo.voltas
  const [de, ate] = v < 2 ? [380, 1e9] : v < 4 ? [170, 1500] : v < 7 ? [90, 500] : [45, 250]
  const boas = silabas().filter((x) => x.n >= de && x.n < ate && !jogo.saidas.includes(x.s))
  return boas[Math.floor(sorte() * boas.length)]
}
const vivos = (jogo) => jogo.roda.filter((p) => p.vidas > 0)
const acabou = (jogo) => vivos(jogo).length <= (jogo.roda.length > 1 ? 1 : 0)

export function abrir({ id, inscritos = [], celulares = [] }, agora) {
  return { id: String(id), nome: "bomba", tipo: "bomba", lutadores: [], respostas: {}, roda: inscritos.slice(0, RODA_MAX).map((l) => novo(l, celulares.includes(l))), vez: -1, voltas: 0, rodada: 0, fase: "chamada", silaba: null, usadas: [], saidas: [], ultima: null, resultado: null, fecha: null, prazo: null, em: agora }
}
const novo = (login, celular) => ({ login, celular: Boolean(celular), vidas: VIDAS_MAX, letras: "", palavras: 0, maior: "" })

/** The first turn, or the next one after a bang. */
export function comecar(jogo, agora, sorte, recusar) {
  if (jogo.fase === "chamada") {
    if (!jogo.roda.length) recusar("vazia")
    const roda = [...jogo.roda]
    for (let i = roda.length - 1; i > 0; i--) {
      const k = Math.floor(sorte() * (i + 1))
      ;[roda[i], roda[k]] = [roda[k], roda[i]]
    }
    // a big ring goes round with a life less
    const vidas = roda.length > 5 ? VIDAS_MAX - 1 : VIDAS_MAX
    return passar({ ...jogo, roda: roda.map((p) => ({ ...p, vidas })) }, agora, sorte)
  }
  if (jogo.fase !== "estouro") recusar("fase")
  // someone was taken out while it went off, and that was the end of it
  return acabou(jogo) ? encerrar(jogo) : passar(jogo, agora, sorte)
}
/** Over: whoever is left, then the others from the last one out. */
const encerrar = (jogo) => ({ ...jogo, fase: "fim", fecha: null, podio: [...vivos(jogo).map((p) => p.login), ...(jogo.fora ?? [])] })
/** On to the next one alive, with a turn's whole time. */
function passar(jogo, agora, sorte) {
  let vez = jogo.vez
  let voltas = jogo.voltas
  do {
    vez++
    if (vez >= jogo.roda.length) {
      vez = 0
      voltas++
    }
  } while (jogo.roda[vez].vidas <= 0)
  const antes = { ...jogo, voltas }
  const x = sortearSilaba(antes, sorte)
  const prazo = prazoDa(voltas, jogo.roda[vez].celular)
  return { ...antes, vez, rodada: jogo.rodada + 1, fase: "vez", silaba: { s: x.s, texto: x.texto }, exemplos: x.exemplos, saidas: [...jogo.saidas, x.s].slice(-40), prazo, fecha: agora + prazo, resultado: null }
}

export function responder(jogo, login, dado, agora, sorte, recusar) {
  if (typeof dado.pronto === "boolean") {
    if (jogo.fase !== "chamada") recusar("comecou")
    const esta = jogo.roda.some((p) => p.login === login)
    if (esta === dado.pronto) return jogo
    if (dado.pronto && jogo.roda.length >= RODA_MAX) recusar("lotada")
    return { ...jogo, roda: dado.pronto ? [...jogo.roda, novo(login, dado.celular)] : jogo.roda.filter((p) => p.login !== login) }
  }
  if (jogo.fase !== "vez") recusar("fechou")
  if (jogo.roda[jogo.vez].login !== login) recusar("vez")
  const p = normalizar(dado.valor)
  if (!/^[a-z]{3,24}$/.test(p)) recusar("palavra")
  if (!p.includes(jogo.silaba.s)) recusar("silaba")
  if (jogo.usadas.includes(p)) recusar("usada")
  if (!existe(p)) recusar("palavra")
  const eu = jogo.roda[jogo.vez]
  let letras = [...new Set([...eu.letras, ...p].filter((c) => LETRAS.includes(c)))].sort().join("")
  const bonus = letras.length === LETRAS.length
  if (bonus) letras = ""
  const roda = jogo.roda.map((x) => (x === eu ? { ...eu, letras, vidas: Math.min(VIDAS_MAX, eu.vidas + (bonus ? 1 : 0)), palavras: eu.palavras + 1, maior: p.length > eu.maior.length ? p : eu.maior } : x))
  return passar({ ...jogo, roda, usadas: [...jogo.usadas, p], ultima: { login, palavra: String(dado.valor).trim().toLowerCase().slice(0, PALAVRA_MAX), s: jogo.silaba.s, bonus } }, agora, sorte)
}

/** It goes off with whoever holds it. */
export function fechar(jogo, agora, sorte, recusar) {
  if (jogo.fase !== "vez") recusar("fase")
  const eu = jogo.roda[jogo.vez]
  const roda = jogo.roda.map((x) => (x === eu ? { ...eu, vidas: eu.vidas - 1 } : x))
  const exemplos = jogo.exemplos.filter((e) => !jogo.usadas.includes(normalizar(e)))
  const depois = { ...jogo, roda, fase: "estouro", fecha: null, ultima: null, resultado: { login: eu.login, vidas: eu.vidas - 1, silaba: jogo.silaba, exemplo: exemplos[Math.floor(sorte() * exemplos.length)] ?? "" } }
  // who went out, the last one first
  if (eu.vidas <= 1) depois.fora = [eu.login, ...(jogo.fora ?? [])]
  return depois
}
export function mostrar(jogo, recusar) {
  if (jogo.fase !== "estouro") recusar("fase")
  return acabou(jogo) ? encerrar(jogo) : jogo
}

// ---------- the stream's hand on the ring (Luan, 2027-01-01: "melhor controle em relação aos jogadores") ----------
/** Someone goes into the ring: in the call, or in the middle of it (with the fewest lives anyone alive has; whoever was out, with one). */
export function por(jogo, login, recusar, celular) {
  const esta = jogo.roda.find((p) => p.login === login)
  if (jogo.fase === "fim") recusar("fase")
  if (esta && (jogo.fase === "chamada" || esta.vidas > 0)) return jogo
  if (esta) return { ...jogo, fora: (jogo.fora ?? []).filter((l) => l !== login), roda: jogo.roda.map((p) => (p === esta ? { ...p, vidas: 1 } : p)) }
  if (jogo.roda.length >= RODA_MAX) recusar("lotada")
  const vidas = jogo.fase === "chamada" ? VIDAS_MAX : Math.max(1, Math.min(VIDAS_MAX, ...vivos(jogo).map((p) => p.vidas)))
  return { ...jogo, roda: [...jogo.roda, { ...novo(login, celular), vidas }] }
}
/** Someone leaves it: the bomb, if they had it, goes on to the next one, and their place is the one they left in. */
export function tirar(jogo, login, agora, sorte) {
  if (jogo.fase === "chamada") return { ...jogo, roda: jogo.roda.filter((p) => p.login !== login) }
  const i = jogo.roda.findIndex((p) => p.login === login)
  if (i < 0 || jogo.fase === "fim" || jogo.roda[i].vidas <= 0) return jogo
  const sem = { ...jogo, fora: [login, ...(jogo.fora ?? [])], roda: jogo.roda.map((p, k) => (k === i ? { ...p, vidas: 0 } : p)) }
  if (jogo.fase !== "vez") return sem // (the screen's next step, after the bang, finds out if that was all)
  if (acabou(sem)) return encerrar(sem)
  return i === jogo.vez ? passar({ ...sem, ultima: null }, agora, sorte) : sem
}
/** A life more, for whoever lost one to a bad connection; out, they come back. */
export function vida(jogo, login, recusar) {
  const p = jogo.roda.find((x) => x.login === login)
  if (!p || jogo.fase === "chamada") recusar("fase")
  return p.vidas <= 0 ? por(jogo, login, recusar) : { ...jogo, roda: jogo.roda.map((x) => (x === p ? { ...p, vidas: Math.min(VIDAS_MAX, p.vidas + 1) } : x)) }
}
/** The turn goes on to the next one and nobody loses a thing. */
export function pular(jogo, agora, sorte, recusar) {
  if (jogo.fase !== "vez") recusar("fase")
  return passar({ ...jogo, ultima: null }, agora, sorte)
}

export const estaNoJogo = (jogo, login) => jogo.roda.some((p) => p.login === login)
/** Everything that was `de`'s under `para`. */
export function trocarLogin(jogo, de, para) {
  const t = (l) => (l === de ? para : l)
  return { ...jogo, roda: jogo.roda.map((p) => ({ ...p, login: t(p.login) })), ...(jogo.fora && { fora: jogo.fora.map(t) }), ...(jogo.podio && { podio: jogo.podio.map(t) }) }
}

const comum = ({ id, nome, tipo, roda, vez, voltas, rodada, fase, silaba, ultima, resultado, podio, prazo }) => ({ id, nome, tipo, lutadores: [], roda, vez, voltas, rodada, fase, silaba: fase === "vez" ? silaba : null, ultima, resultado, podio: podio ?? null, prazo: prazo ?? null })
const tempo = (jogo, agora) => ({ falta: jogo.fecha ? Math.max(0, jogo.fecha - agora) : null, fechaEm: jogo.fecha })
export const paraOPalco = (jogo, agora) => ({ ...comum(jogo), ...tempo(jogo, agora), acabou: acabou(jogo) })
/** The phones play in real time, so they know it all. */
export const paraOJogador = (jogo, login, agora) => ({ ...comum(jogo), ...tempo(jogo, agora), eu: jogo.roda.findIndex((p) => p.login === login) })
