// STOP (Luan, 2027-01-01), the one everybody played at school, in a newsroom: a letter is drawn, five categories, and
// everyone writes at once on their phone. The first to fill them all shouts STOP and the others have five seconds left. Then
// each category goes up on the live and the whole room votes out what doesn't count; the stream has the last word (`julgar`).
//
// An answer only you gave is worth 10, one others gave too 5; an empty one, one with another letter or one voted out, 0.
//
// Phases: "chamada" ({ pronto: true }) → "letra" (being drawn on the screen; the phones wait) → "escrevendo" → "parou" (the
// five seconds) → "correcao" (a category is up, people vote: `cat`) → "pontuada" (its points are in) → the next category,
// or "placar" → the next letter … → "fim".
import { filtrar } from "./filtro.mjs"
import { classificar } from "./quiz.mjs"
import { CLASSICAS, LETRAS, NOSSAS } from "./stop-categorias.mjs"

export const JOGADORES_MAX = 20
export const RODADAS = 4
export const CATEGORIAS = 5
export const RESPOSTA_MAX = 32
export const TEMPO = 75_000
/** With someone on a phone in it, everybody has this much more: the clock is one. */
export const FOLGA_CELULAR = 20_000
export const DEPOIS_DO_STOP = 5_000
export const TEMPO_VOTO = 13_000
const TOLERANCIA = 1_500

export const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()
const limpar = (t) => String(t ?? "").replace(/\p{C}/gu, "").replace(/\s+/g, " ").trim().slice(0, RESPOSTA_MAX)
/** Whether it starts with the round's letter. */
export const serve = (texto, letra) => normalizar(texto).startsWith(letra.toLowerCase())
const sortear = (lista, n, sorte) => {
  const l = [...lista]
  return Array.from({ length: Math.min(n, l.length) }, () => l.splice(Math.floor(sorte() * l.length), 1)[0])
}

export function abrir({ id, inscritos = [], celulares = [] }, agora) {
  return { id: String(id), nome: "stop", tipo: "stop", lutadores: [], respostas: {}, mesa: inscritos.slice(0, JOGADORES_MAX), celulares, total: RODADAS, rodada: 0, fase: "chamada", letra: null, letras: [], categorias: [], usadas: [], parou: null, cat: -1, itens: [], ganhos: {}, pontos: {}, unicas: {}, paradas: {}, prazo: null, fecha: null, em: agora }
}

/** What comes after: a letter, or the next category. */
export function comecar(jogo, agora, sorte, recusar) {
  if (jogo.fase === "pontuada") return jogo.cat + 1 < jogo.categorias.length ? corrigir(jogo, jogo.cat + 1, agora) : { ...jogo, fase: jogo.rodada >= jogo.total ? "fim" : "placar", fecha: null }
  if (jogo.fase !== "chamada" && jogo.fase !== "placar") recusar("fase")
  if (!jogo.mesa.length) recusar("vazia")
  const [letra] = sortear([...LETRAS].filter((l) => !jogo.letras.includes(l)), 1, sorte)
  const novas = (l) => l.filter((c) => !jogo.usadas.includes(c))
  const categorias = [...sortear(novas(CLASSICAS).length >= CATEGORIAS - 1 ? novas(CLASSICAS) : CLASSICAS, CATEGORIAS - 1, sorte), ...sortear(novas(NOSSAS), 1, sorte)]
  const usadas = [...jogo.usadas, ...categorias]
  return { ...jogo, rodada: jogo.rodada + 1, fase: "letra", letra, letras: [...jogo.letras, letra], categorias, usadas, respostas: {}, parou: null, cat: -1, itens: [], ganhos: {}, fecha: null }
}
/** The letter is out: pens down on paper. */
export function sinal(jogo, agora, recusar) {
  if (jogo.fase !== "letra") recusar("fase")
  const prazo = TEMPO + (jogo.mesa.some((l) => jogo.celulares.includes(l)) ? FOLGA_CELULAR : 0)
  return { ...jogo, fase: "escrevendo", prazo, fecha: agora + prazo }
}

/** { pronto } in the call; { respostas: [five texts], stop? } while writing; { cat, contra: an answer's key, sim } while a category is up. */
export function responder(jogo, login, dado, agora, sorte, recusar) {
  const joga = jogo.mesa.includes(login)
  if (typeof dado.pronto === "boolean") {
    if (jogo.fase !== "chamada") recusar("comecou")
    if (joga === dado.pronto) return jogo
    if (dado.pronto && jogo.mesa.length >= JOGADORES_MAX) recusar("lotada")
    const sem = jogo.celulares.filter((l) => l !== login)
    return { ...jogo, mesa: dado.pronto ? [...jogo.mesa, login] : jogo.mesa.filter((l) => l !== login), celulares: dado.pronto && dado.celular ? [...sem, login] : sem }
  }
  if (Array.isArray(dado.respostas)) {
    if (!joga) recusar("torcida")
    if ((jogo.fase !== "escrevendo" && jogo.fase !== "parou") || agora > jogo.fecha + TOLERANCIA) recusar("fechou")
    const minhas = jogo.categorias.map((_, i) => limpar(dado.respostas[i]))
    const com = { ...jogo, respostas: { ...jogo.respostas, [login]: minhas } }
    if (!dado.stop) return com
    if (jogo.fase !== "escrevendo") return com // (someone was faster; what they wrote counts all the same)
    if (!minhas.every((t) => serve(t, jogo.letra))) recusar("falta")
    return { ...com, fase: "parou", parou: login, paradas: { ...jogo.paradas, [login]: (jogo.paradas[login] ?? 0) + 1 }, prazo: DEPOIS_DO_STOP, fecha: agora + DEPOIS_DO_STOP }
  }
  if (typeof dado.contra === "string") {
    // anyone in the room votes, playing or not; never against their own
    if (jogo.fase !== "correcao" || dado.cat !== jogo.cat || agora > jogo.fecha + TOLERANCIA) recusar("fechou")
    const item = jogo.itens[jogo.cat].find((x) => x.chave === dado.contra)
    if (!item) recusar("valor")
    if (item.donos.includes(login)) recusar("sua")
    const contra = item.contra.filter((l) => l !== login)
    return trocarItem(jogo, jogo.cat, { ...item, contra: dado.sim === false ? contra : [...contra, login] })
  }
  return recusar("valor")
}
const trocarItem = (jogo, cat, novo) => ({ ...jogo, itens: jogo.itens.map((l, i) => (i === cat ? l.map((x) => (x.chave === novo.chave ? novo : x)) : l)) })

/** Everyone's answers to a category, the same ones together; what starts with another letter is out from the start. */
function juntar(jogo, i) {
  const itens = new Map()
  for (const login of jogo.mesa) {
    const texto = jogo.respostas[login]?.[i]
    const chave = normalizar(texto)
    if (!chave) continue
    if (itens.has(chave)) itens.get(chave).donos.push(login)
    else itens.set(chave, { chave, texto: filtrar(texto).texto, donos: [login], serve: serve(texto, jogo.letra), contra: [], juiz: null })
  }
  return [...itens.values()].sort((a, b) => Number(b.serve) - Number(a.serve) || b.donos.length - a.donos.length)
}
const corrigir = (jogo, cat, agora) => ({ ...jogo, fase: "correcao", cat, prazo: TEMPO_VOTO, fecha: agora + TEMPO_VOTO })

/** How many votes put an answer out: more than half of who else plays, and never one person alone. */
export const precisa = (jogo, item) => Math.max(2, Math.floor((jogo.mesa.length - item.donos.length) / 2) + 1)
/** Whether it counts: the stream's word, or the room's. */
export const vale = (jogo, item) => item.serve && (item.juiz ?? item.contra.length < precisa(jogo, item))

/** The time's up: of writing, of the five seconds, or of a category's votes. */
export function fechar(jogo, agora, sorte, recusar) {
  // nobody shouted: a moment for what's on the phones to arrive
  if (jogo.fase === "escrevendo") return { ...jogo, fase: "parou", parou: null, prazo: TOLERANCIA, fecha: agora + TOLERANCIA }
  if (jogo.fase === "parou") return corrigir({ ...jogo, itens: jogo.categorias.map((_, i) => juntar(jogo, i)) }, 0, agora)
  if (jogo.fase !== "correcao") recusar("fase")
  const pontos = { ...jogo.pontos }
  const ganhos = { ...jogo.ganhos }
  const unicas = { ...jogo.unicas }
  const itens = jogo.itens[jogo.cat].map((x) => ({ ...x, vale: vale(jogo, x), ganho: !vale(jogo, x) ? 0 : x.donos.length > 1 ? 5 : 10 }))
  for (const x of itens)
    for (const l of x.donos) {
      pontos[l] = (pontos[l] ?? 0) + x.ganho
      ganhos[l] = (ganhos[l] ?? 0) + x.ganho
      if (x.ganho === 10) unicas[l] = (unicas[l] ?? 0) + 1
    }
  return { ...jogo, fase: "pontuada", fecha: null, pontos, ganhos, unicas, itens: jogo.itens.map((l, i) => (i === jogo.cat ? itens : l)) }
}
export const mostrar = (jogo, recusar) => recusar("fase")

/** The stream's word on an answer still to be counted: `sim` true (counts), false (doesn't), null (the room decides);
 *  `esconder`: off the screen altogether, and it doesn't count. */
export function julgar(jogo, { cat, chave, sim, esconder }, recusar) {
  const item = jogo.itens[cat]?.find((x) => x.chave === chave)
  if (!item || item.ganho !== undefined) recusar("fase")
  return trocarItem(jogo, cat, { ...item, juiz: esconder ? false : typeof sim === "boolean" ? sim : null, ...(esconder && { texto: "•••", escondida: true }) })
}

// ---------- the stream's hand on who plays ----------
export function por(jogo, login, recusar, celular) {
  if (jogo.fase === "fim") recusar("fase")
  if (jogo.mesa.includes(login)) return jogo
  if (jogo.mesa.length >= JOGADORES_MAX) recusar("lotada")
  return { ...jogo, mesa: [...jogo.mesa, login], celulares: [...jogo.celulares.filter((l) => l !== login), ...(celular ? [login] : [])] }
}
/** What they had written goes; the points they made stay. */
export function tirar(jogo, login) {
  if (jogo.fase === "fim") return jogo
  const { [login]: _, ...respostas } = jogo.respostas
  const sem = (x) => (x.ganho !== undefined ? x : { ...x, donos: x.donos.filter((l) => l !== login) })
  return { ...jogo, mesa: jogo.mesa.filter((l) => l !== login), respostas, itens: jogo.itens.map((l) => l.map(sem).filter((x) => x.donos.length)) }
}
export const estaNoJogo = (jogo, login) => jogo.mesa.includes(login) || Object.hasOwn(jogo.pontos, login)
export function trocarLogin(jogo, de, para) {
  const t = (l) => (l === de ? para : l)
  const troca = (o) => Object.fromEntries(Object.entries(o).map(([l, v]) => [t(l), v]))
  return { ...jogo, mesa: jogo.mesa.map(t), celulares: jogo.celulares.map(t), parou: t(jogo.parou), respostas: troca(jogo.respostas), pontos: troca(jogo.pontos), ganhos: troca(jogo.ganhos), unicas: troca(jogo.unicas), paradas: troca(jogo.paradas), itens: jogo.itens.map((l) => l.map((x) => ({ ...x, donos: x.donos.map(t), contra: x.contra.map(t) }))) }
}

/** An answer on its way to being counted: how many are against it, never who. */
const visto = (jogo, x, login) => ({ chave: x.chave, texto: x.texto, donos: x.donos, serve: x.serve, contra: x.contra.length, precisa: precisa(jogo, x), juiz: x.juiz, vale: x.vale ?? vale(jogo, x), ganho: x.ganho ?? null, ...(x.escondida && { escondida: true }), ...(login && { votei: x.contra.includes(login) }) })
function comum(jogo, agora) {
  const { id, nome, tipo, mesa, total, rodada, fase, categorias, parou, cat, prazo, ganhos } = jogo
  return { id, nome, tipo, lutadores: [], mesa, total, rodada, fase, categorias, parou, cat, prazo, ganhos, ranking: classificar(jogo.pontos), falta: jogo.fecha ? Math.max(0, jogo.fecha - agora) : null, fechaEm: jogo.fecha }
}
const naCorrecao = (jogo) => jogo.fase === "correcao" || jogo.fase === "pontuada"
/** The screen: how many each has filled, never what, until it's up. `todas`, for the dock: what's still to come, to be hidden in time. */
export const paraOPalco = (jogo, agora) => ({
  ...comum(jogo, agora),
  letra: jogo.letra,
  feitas: Object.fromEntries(jogo.mesa.map((l) => [l, (jogo.respostas[l] ?? []).filter(Boolean).length])),
  itens: naCorrecao(jogo) ? jogo.itens[jogo.cat].map((x) => visto(jogo, x)) : [],
  todas: naCorrecao(jogo) ? jogo.itens.map((l) => l.map((x) => visto(jogo, x))) : [],
  unicas: jogo.unicas,
  paradas: jogo.paradas,
})
export const paraOJogador = (jogo, login, agora) => ({
  ...comum(jogo, agora),
  // while it's being drawn the letter and the categories are the screen's alone
  letra: jogo.fase === "letra" ? null : jogo.letra,
  categorias: jogo.fase === "letra" ? [] : jogo.categorias,
  jogo: jogo.mesa.includes(login),
  minhas: jogo.respostas[login] ?? null,
  itens: naCorrecao(jogo) ? jogo.itens[jogo.cat].map((x) => visto(jogo, x, login)) : [],
})
