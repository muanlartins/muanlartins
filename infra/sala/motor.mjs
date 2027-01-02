// The live games' rules ("Jogar", Luan, 2026-12-30: "sabe como um Kahoot funciona?"): the viewers play on their phones
// (/jogar) while the screen is on the live. Pure: no clock, no network, no table; every function takes the state and
// the time and gives the next state, or throws a Recusa. index.mjs gives it the table and the sockets.
//
// The kinds of round, which any game is made of:
// - "segredo": the two fighters each pick one option without the other knowing (pedra, papel e tesoura);
// - "reflexo": the two wait for the signal and the fastest wins (the western duel);
// - "ritmo": the two play the same song's notes on their phones and the room counts the score itself, while the crowd
//   votes for its favourite, who may be the other one (the dance battle; danca-notas.mjs has the songs);
// - "quiz": everyone answers a question (quiz.mjs), read first ("leitura"), then open ("escolha");
// - "bomba" (bomba.mjs), "desenho" (desenho.mjs), "stop" (stop.mjs), "ultimodepe" (ultimodepe.mjs) and "maldade" (maldade.mjs, where one
//   of them, picked on the dock, runs against the others): whoever is on the page is in from
//   the call, unless they say they only want to watch; each has its own phases, told in its file, and this only hands
//   them over;
// - "damas" (damas.mjs): two are called, as in a duel, and the game then has its own phases.
//
// A round's phases: "chamada" (the two are called) → "escolha" (segredo), "tocando" (ritmo) or "espera" → "sinal" (reflexo) →
// "revelada" (decided; the screen is showing it) → "placar" (shown: now the phones may know) → the next round, or "fim".
// The screen on the live is the clock: it asks for every step but the ones an answer brings.
//
// Two promises the views keep (`paraOPalco`, `paraOJogador`; tested):
// - before a round closes nobody but its owner gets an answer, the screen included: it only knows who answered (the
//   dance's notes are the show, so the screen gets those as they come; the votes, only how many);
// - the phones never tell a result before the screen has shown it (the live arrives seconds late).

import { CONTAGEM, duracaoDe, musicaDe, notasDe, SOBRA, somar } from "./danca-notas.mjs"
import * as Bomba from "./bomba.mjs"
import * as Damas from "./damas.mjs"
import * as Desenho from "./desenho.mjs"
import * as Maldade from "./maldade.mjs"
import * as UltimoDePe from "./ultimodepe.mjs"
import * as Stop from "./stop.mjs"
import { classificar, limparConjunto, pontuar } from "./quiz.mjs"

export class Recusa extends Error {}
const recusar = (codigo) => {
  throw new Recusa(codigo)
}

export const JOGOS = {
  jokenpo: {
    tipo: "segredo",
    ate: 2,
    tempo: 12_000,
    opcoes: ["pedra", "papel", "tesoura"],
    vence: { pedra: "tesoura", papel: "pedra", tesoura: "papel" },
  },
  faroeste: { tipo: "reflexo", ate: 2, tempo: 4_000 },
  danca: { tipo: "ritmo", ate: 1 },
  quiz: { tipo: "quiz" },
  bomba: { tipo: "bomba" },
  desenho: { tipo: "desenho" },
  stop: { tipo: "stop" },
  ultimodepe: { tipo: "ultimodepe" },
  maldade: { tipo: "maldade" },
  damas: { tipo: "damas", ate: 1, dupla: true },
}
const PROPRIOS = { bomba: Bomba, desenho: Desenho, stop: Stop, ultimodepe: UltimoDePe, maldade: Maldade, damas: Damas }
const proprio = (jogo) => PROPRIOS[jogo?.tipo]
/** Whether the whole room is in it from the call. */
export const temInscricao = (nome) => Object.hasOwn(PROPRIOS, nome) && !JOGOS[nome].dupla
/** Whether every answer is news to the whole room: the phones play these in real time. */
export const aoVivo = (jogo) => Boolean(proprio(jogo))
export const ATE_MAX = 5
/** The phone times its own shot; the trip there and back may take this long, and no more is believed. */
export const VIAGEM = 1_500
/** An answer that left the phone in time may arrive this late. */
export const TOLERANCIA = 1_500

export const tempoDaDanca = (id) => CONTAGEM + Math.round(duracaoDe(musicaDe(id)) * 1000) + SOBRA

const perguntaDe = (jogo) => jogo.perguntas[jogo.rodada - 1]
export const LOGIN = /^[a-z0-9_]{1,25}$/
/** Who plays with only a name: `nome (anon)`, which no Twitch login can be. */
const ANONIMO = /^[\p{L}\p{N}_. -]{1,20} \(anon\)$/u
const NOME_MAX = 16

/** A name typed at /jogar as it's kept, or null: lower case, as the logins are. */
export function limparNome(nome) {
  const n = String(nome ?? "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim()
  return [...n].length <= NOME_MAX && /[\p{L}\p{N}]/u.test(n) && /^[\p{L}\p{N}_. -]+$/u.test(n) ? n : null
}
export const anonimo = (nome, n = 1) => `${nome}${n > 1 ? ` ${n}` : ""} (anon)`

/** Whether `login` is in the game on now. */
export const estaNoJogo = (jogo, login) => (proprio(jogo) ? proprio(jogo).estaNoJogo(jogo, login) : estaNoJogoDosDois(jogo, login))
const estaNoJogoDosDois = (jogo, login) => Boolean(jogo) && (jogo.lutadores.includes(login) || Object.hasOwn(jogo.respostas, login) || (jogo.tipo === "quiz" && Object.hasOwn(jogo.pontos, login)))

/**
 * What the stream does to someone in the game (the Sala dock): "por" in the ring or among the artists, "tirar" of it,
 * "corre" the one who runs the Pista da maldade, "vida" one more in the bomb, "pular" the bomb's turn, "trocar" one of the two called, before it starts, for `para`.
 */
export function mexer(jogo, { faz, login, para, celular }, agora, sorte = Math.random) {
  if (!jogo) recusar("fase")
  if (faz === "tirar") {
    const sem = tirarDoJogo(jogo, login, agora, sorte)
    // (being on the page is being in: without this, a phone that reconnects would put them back)
    return jogo.fase === "chamada" && temInscricao(jogo.nome) ? { ...sem, tirados: [...new Set([...(jogo.tirados ?? []), login])] } : sem
  }
  if (faz === "por" && temInscricao(jogo.nome)) return proprio(jogo).por(jogo.tirados ? { ...jogo, tirados: jogo.tirados.filter((l) => l !== login) } : jogo, login, recusar, celular)
  if (faz === "corre" && jogo.tipo === "maldade") return LOGIN.test(login) || ANONIMO.test(login) ? Maldade.escolher(jogo, login, recusar) : recusar("lutadores")
  if (faz === "vida" && jogo.tipo === "ultimodepe") return UltimoDePe.por(jogo, login, recusar)
  if (faz === "vida" && jogo.tipo === "bomba") return Bomba.vida(jogo, login, recusar)
  if (faz === "pular" && jogo.tipo === "bomba") return Bomba.pular(jogo, agora, sorte, recusar)
  if (faz === "trocar" && jogo.lutadores.includes(login)) {
    if (jogo.fase !== "chamada") recusar("fase")
    if (jogo.lutadores.includes(para) || !(LOGIN.test(para) || ANONIMO.test(para))) recusar("lutadores")
    const { [login]: _, ...prontos } = jogo.prontos ?? {}
    return { ...jogo, lutadores: jogo.lutadores.map((l) => (l === login ? para : l)), prontos }
  }
  return recusar("fase")
}
/** Gone from the game on now; a duel's two stay, it ends or one is swapped. */
function tirarDoJogo(jogo, login, agora, sorte) {
  if (jogo.tipo === "bomba") return Bomba.tirar(jogo, login, agora, sorte)
  if (jogo.tipo === "desenho") return Desenho.tirar(jogo, login, agora, recusar)
  if (proprio(jogo)) return proprio(jogo).tirar(jogo, login, agora)
  return trocarLogin(jogo, login, null)
}

/** The game with all that was `de`'s under `para`; with no `para`, gone (a quiz's points). */
export function trocarLogin(jogo, de, para) {
  if (proprio(jogo)) return proprio(jogo).trocarLogin(jogo, de, para)
  if (jogo?.tipo !== "quiz") return jogo
  const troca = (o) => {
    if (!o || !Object.hasOwn(o, de)) return o
    const { [de]: dele, ...resto } = o
    return para ? { ...resto, [para]: dele } : resto
  }
  const r = jogo.resultado
  return { ...jogo, respostas: troca(jogo.respostas), pontos: troca(jogo.pontos), seq: troca(jogo.seq), certas: troca(jogo.certas), resultado: r && { ...r, ganhos: troca(r.ganhos), acertou: troca(r.acertou) } }
}
const lado = (jogo, login) => jogo.lutadores.indexOf(login)

/** A new game: between two people, a quiz with its set (`conjunto`, from the table), or one people sign up for, with
 *  those who are here to play (`inscritos`; `celulares`, which of them are on a phone), in the drawing its `tema`, and in
 *  the Pista da maldade who runs (`lutadores`, one) and with how many lives (`vidas`). */
export function abrir({ id, jogo: nome, lutadores, ate, conjunto, inscritos, celulares, tema, minutos, vidas }, agora) {
  const regra = Object.hasOwn(JOGOS, nome) ? JOGOS[nome] : recusar("jogo")
  if (temInscricao(nome)) return PROPRIOS[nome].abrir({ id, inscritos, celulares, tema, lutadores: (Array.isArray(lutadores) ? lutadores : []).filter((l) => LOGIN.test(l) || ANONIMO.test(l)), vidas }, agora)
  if (regra.tipo === "quiz") {
    const c = limparConjunto(conjunto)
    if (c.erro) recusar("conjunto")
    // the last question is worth twice
    const perguntas = c.perguntas.map((p, i) => (i === c.perguntas.length - 1 && i > 0 ? { ...p, dobro: true } : p))
    return { id: String(id), nome, tipo: "quiz", titulo: c.titulo, perguntas, lutadores: [], pontos: {}, seq: {}, certas: {}, rodada: 0, fase: "chamada", respostas: {}, resultado: null, em: agora }
  }
  const dois = (Array.isArray(lutadores) ? lutadores : []).map((l) => String(l).toLowerCase())
  if (dois.length !== 2 || dois[0] === dois[1] || !dois.every((l) => LOGIN.test(l) || ANONIMO.test(l))) recusar("lutadores")
  const duelo = {
    id: String(id),
    nome,
    tipo: regra.tipo,
    lutadores: dois,
    ate: Number.isInteger(ate) && ate >= 1 && ate <= ATE_MAX ? ate : regra.ate,
    pontos: [0, 0],
    rodada: 0,
    fase: "chamada",
    respostas: {},
    resultado: null,
    em: agora,
    prontos: {},
    ...(regra.tipo === "ritmo" && { musica: musicaDe(id).id }),
  }
  return regra.tipo === "damas" ? Damas.armar(duelo, { minutos }) : duelo
}

/** The next round opens. */
export function comecar(jogo, agora, sorte = Math.random) {
  if (proprio(jogo)) return proprio(jogo).comecar(jogo, agora, sorte, recusar)
  if (jogo?.fase !== "chamada" && jogo?.fase !== "placar") recusar("fase")
  const { tipo, tempo } = JOGOS[jogo.nome]
  if (tipo === "quiz") return { ...jogo, rodada: jogo.rodada + 1, fase: "leitura", respostas: {}, resultado: null, sinal: null, fecha: null }
  if (tipo === "ritmo") return { ...jogo, rodada: jogo.rodada + 1, fase: "tocando", respostas: {}, resultado: null, sinal: null, comeca: agora + CONTAGEM, fecha: agora + tempoDaDanca(jogo.id) }
  const reflexo = tipo === "reflexo"
  return { ...jogo, rodada: jogo.rodada + 1, fase: reflexo ? "espera" : "escolha", respostas: {}, resultado: null, sinal: null, fecha: reflexo ? null : agora + tempo }
}

/** The signal of the western duel; in a quiz, the question's options open; in the drawing, one more letter; in STOP, the writing. */
export function sinal(jogo, agora, sorte = Math.random) {
  if (jogo?.tipo === "desenho") return Desenho.sinal(jogo, sorte, recusar)
  if (jogo?.tipo === "stop") return Stop.sinal(jogo, agora, recusar)
  if (jogo?.fase === "leitura") return { ...jogo, fase: "escolha", sinal: agora, fecha: agora + perguntaDe(jogo).tempo * 1000 }
  if (jogo?.fase !== "espera") recusar("fase")
  return { ...jogo, fase: "sinal", sinal: agora, fecha: agora + JOGOS[jogo.nome].tempo }
}

/**
 * The new notes over the ones already in. A note in never changes but for how much of it was held (known only once let
 * go), one skipped (under `ate`, the notes already decided) never comes back, and none counts before the song got there.
 */
function juntarToques(jogo, antes, dado, agora) {
  const notas = notasDe(musicaDe(jogo.id))
  const passou = (agora - jogo.comeca) / 1000 + 0.25
  const cabem = notas.filter((n) => n.t <= passou).length
  const toques = { ...antes.toques }
  for (const [k, v] of Object.entries(dado.toques ?? {})) {
    const i = Number(k)
    if (!Number.isInteger(i) || i < 0 || i >= cabem || !Array.isArray(v) || !Number.isFinite(v[0])) continue
    const segurou = Math.min(1, Math.max(0, Number(v[1]) || 0))
    if (toques[i]) toques[i] = [toques[i][0], Math.max(toques[i][1], segurou)]
    else if (i >= antes.ate) toques[i] = [Math.round(v[0]), segurou]
  }
  return { ate: Math.min(cabem, Number.isInteger(dado.ate) ? Math.max(antes.ate, dado.ate) : antes.ate), toques }
}

/** Someone's answer: { rodada, valor } (segredo, a vote) or { rodada, tempo } | { rodada, antes: true } (reflexo); in the
 *  dance, { rodada, toques: { [note]: [dt, held] }, ate } as the song goes, and { rodada, pronto: true } before it. */
export function responder(jogo, login, dado, agora, sorte) {
  if (!jogo || dado.jogo !== jogo.id || dado.rodada !== jogo.rodada) recusar("rodada")
  if (jogo.fase === "chamada" && dado.pronto === true && jogo.tirados?.includes(login)) return jogo
  if (jogo.tipo === "bomba") return Bomba.responder(jogo, login, dado, agora, sorte ?? Math.random, recusar)
  if (jogo.tipo === "desenho") return Desenho.responder(jogo, login, dado, agora, recusar)
  if (proprio(jogo)) return proprio(jogo).responder(jogo, login, dado, agora, sorte ?? Math.random, recusar)
  const i = lado(jogo, login)
  const gravar = (valor) => ({ ...jogo, respostas: { ...jogo.respostas, [login]: valor } })
  const jaFoi = Object.hasOwn(jogo.respostas, login)

  if (jogo.tipo === "quiz") {
    if (jogo.fase !== "escolha" || agora > jogo.fecha + TOLERANCIA) recusar("fechou")
    if (jaFoi) recusar("repetida")
    const p = perguntaDe(jogo)
    const vale = p.tipo === "numero" ? Number.isFinite(dado.valor) && Math.abs(dado.valor) <= 1e12 : Number.isInteger(dado.valor) && dado.valor >= 0 && dado.valor < p.opcoes.length
    if (!vale) recusar("valor")
    // timed by the phone, as the western duel's shot, and believed as far as the trip allows
    const passou = agora - jogo.sinal
    const disse = Number.isFinite(dado.tempo) && dado.tempo >= 0 ? dado.tempo : passou
    return gravar({ valor: dado.valor, tempo: Math.round(Math.min(passou, Math.max(disse, passou - VIAGEM))) })
  }
  // the two called say they're there (and that touch turns their phone's sound on)
  if (dado.pronto === true && jogo.fase === "chamada") return i < 0 ? recusar("torcida") : { ...jogo, prontos: { ...jogo.prontos, [login]: true } }
  if (jogo.tipo === "ritmo") {
    if (jogo.fase !== "tocando" || agora > jogo.fecha + TOLERANCIA) recusar("fechou")
    if (i >= 0) return gravar(juntarToques(jogo, jogo.respostas[login] ?? { ate: 0, toques: {} }, dado, agora))
    if (dado.valor !== 0 && dado.valor !== 1) recusar("valor")
    return gravar(dado.valor)
  }
  if (i < 0) recusar("torcida")
  if (jaFoi) recusar("repetida")
  if (jogo.tipo === "segredo") {
    if (jogo.fase !== "escolha" || agora > jogo.fecha + TOLERANCIA) recusar("fechou")
    if (!JOGOS[jogo.nome].opcoes.includes(dado.valor)) recusar("valor")
    const novo = gravar(dado.valor)
    return Object.keys(novo.respostas).length === 2 ? fechar(novo, agora, sorte) : novo
  }
  // reflexo
  if (jogo.fase !== "espera" && jogo.fase !== "sinal") recusar("fechou")
  if (dado.antes === true) return fechar(gravar("queimou"), agora, sorte)
  if (jogo.fase !== "sinal") recusar("fase")
  if (!Number.isFinite(dado.tempo) || dado.tempo < 0) recusar("valor")
  const passou = agora - jogo.sinal
  // once their screen was yellow the shot counts, however fast: "antes da hora" over a signal they saw reads as a bug
  // (mellyssalves, live of 2026-12-30), and a lucky guess in that instant is rare
  const novo = gravar(Math.max(1, Math.round(Math.max(dado.tempo, passou - VIAGEM))))
  return Object.keys(novo.respostas).length === 2 ? fechar(novo, agora, sorte) : novo
}

/** Closes the round and decides it; whoever didn't pick gets a drawn option. `sorte()` is in [0, 1). */
export function fechar(jogo, agora, sorte = Math.random) {
  if (proprio(jogo)) return proprio(jogo).fechar(jogo, agora, sorte, recusar)
  if (jogo?.fase !== "escolha" && jogo?.fase !== "tocando" && jogo?.fase !== "sinal" && !(jogo?.fase === "espera" && Object.keys(jogo.respostas).length)) recusar("fase")
  if (jogo.tipo === "quiz") {
    const { ganhos, acertou } = pontuar(perguntaDe(jogo), jogo.respostas, jogo.seq)
    const pontos = { ...jogo.pontos }
    const seq = { ...jogo.seq }
    const certas = { ...jogo.certas }
    // whoever let one pass loses the run
    for (const l of new Set([...Object.keys(seq), ...Object.keys(ganhos)])) seq[l] = acertou[l] ? (seq[l] ?? 0) + 1 : 0
    for (const l of Object.keys(ganhos)) {
      pontos[l] = (pontos[l] ?? 0) + ganhos[l]
      certas[l] = (certas[l] ?? 0) + (acertou[l] ? 1 : 0)
    }
    return { ...jogo, fase: "revelada", fecha: null, resultado: { certa: perguntaDe(jogo).certa, ganhos, acertou }, pontos, seq, certas }
  }
  const [a, b] = jogo.lutadores
  let resultado
  if (jogo.tipo === "segredo") {
    const { opcoes, vence } = JOGOS[jogo.nome]
    const sorteadas = [a, b].map((l) => !Object.hasOwn(jogo.respostas, l))
    const escolhas = [a, b].map((l, k) => (sorteadas[k] ? opcoes[Math.floor(sorte() * opcoes.length)] : jogo.respostas[l]))
    const vencedor = escolhas[0] === escolhas[1] ? null : vence[escolhas[0]] === escolhas[1] ? 0 : 1
    resultado = { vencedor, escolhas, sorteadas }
  } else if (jogo.tipo === "reflexo") {
    // a number, "queimou" (before the signal) or null (never shot)
    const tempos = [a, b].map((l) => jogo.respostas[l] ?? null)
    const queimou = tempos.map((t) => t === "queimou")
    // before the signal, whoever burned loses and the other didn't need to shoot
    const conta = tempos.map((t, k) => (queimou[k] ? Infinity : (t ?? (queimou[1 - k] ? 0 : Infinity))))
    resultado = { vencedor: conta[0] === conta[1] ? null : conta[0] < conta[1] ? 0 : 1, tempos }
  } else {
    // the notes decide; the crowd's vote names its favourite
    const maior = ([x, y]) => (x === y ? null : x > y ? 0 : 1)
    const votos = [0, 0]
    for (const v of Object.values(jogo.respostas)) if (v === 0 || v === 1) votos[v]++
    const placar = [a, b].map((l) => somar(musicaDe(jogo.id), jogo.respostas[l]?.toques))
    resultado = { vencedor: maior(placar.map((p) => p.pontos)), placar, votos, favorito: maior(votos) }
  }
  const pontos = jogo.pontos.map((p, k) => p + (resultado.vencedor === k ? 1 : 0))
  return { ...jogo, fase: "revelada", fecha: null, resultado, pontos }
}

/** The stream's word on one of STOP's answers. */
export const julgar = (jogo, dado) => (jogo?.tipo === "stop" ? Stop.julgar(jogo, dado, recusar) : recusar("fase"))

/** Closes a drawing as if it never was: no points, and the picture goes. */
export const anular = (jogo, agora) => (jogo?.tipo === "desenho" ? Desenho.fechar(jogo, agora, null, recusar, true) : recusar("fase"))

/** The screen has shown the round: the phones may know it. A tied dance ends too: nobody dances twice for a tie. */
export function mostrar(jogo, agora) {
  if (proprio(jogo)) return proprio(jogo).mostrar(jogo, recusar, agora)
  if (jogo?.fase !== "revelada") recusar("fase")
  if (jogo.tipo === "quiz") return { ...jogo, fase: jogo.rodada >= jogo.perguntas.length ? "fim" : "placar" }
  const acabou = jogo.pontos.some((p) => p >= jogo.ate) || jogo.tipo === "ritmo"
  return { ...jogo, fase: acabou ? "fim" : "placar" }
}

const falta = (jogo, agora) => (jogo.fecha ? Math.max(0, jogo.fecha - agora) : null)

/** The question without its answer; its options only once they're open. */
function perguntaSemResposta(jogo) {
  if (!jogo.rodada) return null
  const { tipo, texto, opcoes, tempo, imagem, quem, dobro } = perguntaDe(jogo)
  return { tipo, texto, tempo, ...(imagem && { imagem }), ...(quem && { quem }), ...(dobro && { dobro }), ...(opcoes && jogo.fase !== "leitura" && { opcoes }) }
}

/** The game as the live's screen gets it. */
export function paraOPalco(jogo, agora) {
  if (!jogo) return null
  if (proprio(jogo)) return proprio(jogo).paraOPalco(jogo, agora)
  if (jogo.tipo === "quiz") {
    const { id, nome, tipo, titulo, rodada, fase, resultado } = jogo
    const base = { id, nome, tipo, titulo, lutadores: [], total: jogo.perguntas.length, rodada, fase, falta: falta(jogo, agora), fechaEm: jogo.fecha ?? null, pergunta: perguntaSemResposta(jogo), prontos: Object.keys(jogo.respostas) }
    if (!resultado) return { ...base, resultado: null, ranking: classificar(jogo.pontos) }
    return { ...base, resultado: { ...resultado, valores: Object.fromEntries(Object.entries(jogo.respostas).map(([l, r]) => [l, r.valor])) }, ranking: classificar(jogo.pontos), seq: jogo.seq, certas: jogo.certas }
  }
  const { id, nome, tipo, lutadores, ate, pontos, rodada, fase, resultado } = jogo
  const responderam = Object.keys(jogo.respostas)
  const chegaram = lutadores.map((l) => Boolean(jogo.prontos?.[l]))
  if (tipo === "ritmo") {
    const toques = lutadores.map((l) => jogo.respostas[l] ?? { ate: 0, toques: {} })
    return { id, nome, tipo, lutadores, ate, pontos, rodada, fase, falta: falta(jogo, agora), fechaEm: jogo.fecha ?? null, musica: jogo.musica, prontos: chegaram, votos: responderam.filter((l) => lado(jogo, l) < 0).length, toques, resultado }
  }
  return { id, nome, tipo, lutadores, ate, pontos, rodada, fase, falta: falta(jogo, agora), fechaEm: jogo.fecha ?? null, prontos: fase === "chamada" ? chegaram : lutadores.map((l) => responderam.includes(l)), resultado }
}

/** The game as `login`'s phone gets it. */
export function paraOJogador(jogo, login, agora) {
  if (!jogo) return null
  if (proprio(jogo)) return proprio(jogo).paraOJogador(jogo, login, agora)
  if (jogo.tipo === "quiz") {
    const { id, nome, tipo, titulo, rodada, fase, resultado, respostas } = jogo
    const mostrou = fase === "placar" || fase === "fim"
    const eu = classificar(jogo.pontos).find((x) => x.login === login)
    const antes = (eu?.pontos ?? 0) - (resultado?.ganhos[login] ?? 0)
    return {
      id, nome, tipo, titulo, lutadores: [], total: jogo.perguntas.length, rodada, fase, falta: falta(jogo, agora), fechaEm: jogo.fecha ?? null, eu: 0,
      pergunta: perguntaSemResposta(jogo),
      minha: respostas[login]?.valor ?? null,
      pontos: mostrou || !resultado ? (eu?.pontos ?? 0) : antes,
      resultado: mostrou && resultado ? { certa: resultado.certa, acertou: resultado.acertou[login] ?? null, ganho: resultado.ganhos[login] ?? 0, lugar: eu?.lugar ?? null, gente: Object.keys(jogo.pontos).length, seq: jogo.seq[login] ?? 0, certas: jogo.certas[login] ?? 0 } : null,
    }
  }
  const { id, nome, tipo, lutadores, ate, rodada, fase, resultado } = jogo
  const mostrou = fase === "placar" || fase === "fim"
  const pontos = mostrou || !resultado ? jogo.pontos : jogo.pontos.map((p, k) => p - (resultado.vencedor === k ? 1 : 0))
  // the dance's own notes come back too: a phone reloaded in the middle of the song goes on from them
  return { id, nome, tipo, lutadores, ate, pontos, rodada, fase, falta: falta(jogo, agora), fechaEm: jogo.fecha ?? null, eu: lado(jogo, login), minha: jogo.respostas[login] ?? null, resultado: mostrou ? resultado : null, prontos: lutadores.map((l) => Boolean(jogo.prontos?.[l])), ...(tipo === "ritmo" && { musica: jogo.musica }) }
}

/** Whoever turns up while the game is still being called is in it too; full, or started, they watch. */
export function chegar(jogo, login, celular) {
  if (jogo?.fase !== "chamada" || !proprio(jogo) || !temInscricao(jogo.nome) || estaNoJogo(jogo, login) || jogo.tirados?.includes(login)) return jogo
  try {
    return responder(jogo, login, { jogo: jogo.id, rodada: jogo.rodada, pronto: true, celular }, 0)
  } catch (e) {
    if (e instanceof Recusa) return jogo
    throw e
  }
}
/** Whether `login` throws things at the runner now, and whether they are the runner. */
export const atira = (jogo, login) => jogo?.tipo === "maldade" && Maldade.atira(jogo, login)
export const corre = (jogo, login) => jogo?.tipo === "maldade" && jogo.fase === "correndo" && jogo.corre === login

/** Whether an answer that didn't change the phase is only between these and the screen: login → its phone hears of it. */
export function soEntre(jogo, login) {
  if (jogo.tipo === "ultimodepe" && jogo.fase !== "chamada") return (quem) => UltimoDePe.interessa(jogo, login, quem)
  return null
}
