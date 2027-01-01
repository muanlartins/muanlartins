// The drawing ("Desenho"; Luan, 2026-12-31: "é o nosso gartic"): who signed up draws one word each, by turns, on their
// phone, and everyone else types what it is. The picture grows at the same time on every phone and on the big canvas of
// the live. The strokes aren't in here: they go straight from the artist to everyone (sala.mjs, `traco`), kept apart.
//
// Phases: "chamada" (artists sign up: { pronto: true }) → "palavra" (the artist picks one of three) → "desenho" (two
// letters come by themselves: the screen's `sinal`) → "revelada" → "placar" → the next artist's "palavra", or "fim".
// The word is the artist's alone until the round closes: not even the screen gets it, since those playing are watching it.
import { sortearPalavras, TEMAS } from "./desenho-palavras.mjs"
import { classificar } from "./quiz.mjs"
import { normalizar as nua } from "./bomba.mjs"

export const ARTISTAS_MAX = 12
export const TEMPO_PALAVRA = 15_000
export const TEMPO_DESENHO = 80_000
/** A finger on a small screen is slower than a mouse: who draws on a phone has this much more. */
export const FOLGA_CELULAR = 20_000
/** Each hit takes this off the clock (Tales, 2027-01-01), but never leaves less than the floor: whoever types slowly still has a go. */
export const CORTE = 10_000
export const PISO = 15_000
const TOLERANCIA = 1_500
export const PALPITE_MAX = 40

export const normalizar = (t) => nua(t).replace(/[^a-z0-9]/g, "")

/** How many letters apart two words are. */
export function distancia(a, b) {
  let linha = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const nova = [i]
    for (let k = 1; k <= b.length; k++) nova[k] = Math.min(nova[k - 1] + 1, linha[k] + 1, linha[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1))
    linha = nova
  }
  return linha[b.length]
}
/** "certo", "perto" (a letter away) or "" . */
export function julgar(palavra, texto) {
  const p = normalizar(palavra)
  const t = normalizar(texto)
  if (p === t) return "certo"
  return p.length > 3 && distancia(p, t) === 1 ? "perto" : ""
}

/** Whose drawing each round is: `ordem`, settled as it begins. */
export const artistaDe = (jogo) => (jogo.ordem ?? jogo.artistas)[(jogo.rodada - 1) % (jogo.ordem ?? jogo.artistas).length] ?? null

/** What's left on the clock after a hit, and how much of it that took. */
export function cortar(fecha, agora) {
  const resta = fecha - agora
  const corte = Math.max(0, resta - Math.max(PISO, resta - CORTE))
  return { fecha: fecha - corte, corte }
}
const letrasDe = (texto) => [...texto].filter((c) => /\p{L}/u.test(c)).length
/** How many letters a word gives: two, or fewer for a short one. */
const dicasDe = (jogo) => Math.min(2, Math.floor(letrasDe(jogo.palavra?.texto ?? "") / 3))

/** `celulares`: which of those who signed up are on a phone. `tema`: one of TEMAS, or a mix. */
export function abrir({ id, inscritos = [], celulares = [], tema }, agora) {
  return { id: String(id), nome: "desenho", tipo: "desenho", lutadores: [], respostas: {}, artistas: inscritos.slice(0, ARTISTAS_MAX), celulares, escolhido: Object.hasOwn(TEMAS, tema ?? "") ? tema : null, total: 0, rodada: 0, fase: "chamada", opcoes: null, palavra: null, dicas: [], pontos: {}, usadas: [], desenhadas: [], resultado: null, sinal: null, fecha: null, prazo: null, corte: 0, em: agora }
}

export function comecar(jogo, agora, sorte, recusar) {
  if (jogo.fase !== "chamada" && jogo.fase !== "placar") recusar("fase")
  let { artistas, ordem, total } = jogo
  if (jogo.fase === "chamada") {
    if (!artistas.length) recusar("vazia")
    artistas = artistas.map((a) => [sorte(), a]).sort((a, b) => a[0] - b[0]).map(([, a]) => a)
    // few artists draw twice
    ordem = artistas.length <= 3 ? [...artistas, ...artistas] : [...artistas]
    total = ordem.length
  } else if (jogo.rodada >= total) return { ...jogo, fase: "fim" } // (who was left to draw has been taken out)
  const opcoes = sortearPalavras(jogo, sorte)
  return { ...jogo, artistas, ordem, total, rodada: jogo.rodada + 1, fase: "palavra", opcoes, palavra: null, dicas: [], respostas: {}, resultado: null, sinal: null, fecha: agora + TEMPO_PALAVRA, prazo: TEMPO_PALAVRA, corte: 0 }
}
function escolher(jogo, i, agora) {
  const prazo = TEMPO_DESENHO + (jogo.celulares.includes(artistaDe(jogo)) ? FOLGA_CELULAR : 0)
  return { ...jogo, fase: "desenho", palavra: jogo.opcoes[i], usadas: [...jogo.usadas, ...jogo.opcoes.map((o) => o.texto)], desenhadas: [...jogo.desenhadas, jogo.opcoes[i].texto], opcoes: null, sinal: agora, fecha: agora + prazo, prazo }
}

/** One more letter for everyone, never the last ones left. */
export function sinal(jogo, sorte, recusar) {
  if (jogo.fase !== "desenho") recusar("fase")
  const letras = [...jogo.palavra.texto].map((c, i) => [c, i]).filter(([c, i]) => /\p{L}/u.test(c) && !jogo.dicas.includes(i))
  // (refused, never the same game back: the screen would hear it as news and ask again at once, until the time was up)
  if (jogo.dicas.length >= dicasDe(jogo)) recusar("dicas")
  return { ...jogo, dicas: [...jogo.dicas, letras[Math.floor(sorte() * letras.length)][1]] }
}

export function responder(jogo, login, dado, agora, recusar) {
  if (typeof dado.pronto === "boolean") {
    if (jogo.fase !== "chamada") recusar("comecou")
    if (jogo.artistas.includes(login) === dado.pronto) return jogo
    if (dado.pronto && jogo.artistas.length >= ARTISTAS_MAX) recusar("lotada")
    const sem = jogo.celulares.filter((a) => a !== login)
    return { ...jogo, artistas: dado.pronto ? [...jogo.artistas, login] : jogo.artistas.filter((a) => a !== login), celulares: dado.pronto && dado.celular ? [...sem, login] : sem }
  }
  const artista = artistaDe(jogo)
  if (jogo.fase === "palavra") {
    if (login !== artista) recusar("vez")
    if (!Number.isInteger(dado.valor) || !jogo.opcoes[dado.valor]) recusar("valor")
    return escolher(jogo, dado.valor, agora)
  }
  if (jogo.fase !== "desenho" || agora > jogo.fecha + TOLERANCIA) recusar("fechou")
  if (login === artista) recusar("vez")
  if (Object.hasOwn(jogo.respostas, login)) recusar("repetida")
  if (julgar(jogo.palavra.texto, dado.valor) !== "certo") recusar("errado")
  // sooner is worth more (by the time gone: what the others' hits took off the clock costs nobody points), and so is being the first
  const resta = Math.max(0, Math.min(1, 1 - (agora - jogo.sinal) / jogo.prazo))
  const n = Object.keys(jogo.respostas).length
  const ganho = 40 + Math.round(5 * resta) * 10 + ([20, 10][n] ?? 0)
  return { ...jogo, ...cortar(jogo.fecha, agora), respostas: { ...jogo.respostas, [login]: { ganho, tempo: agora - jogo.sinal } } }
}

/** Closes the word's time (one is drawn) or the drawing's. `anular`: the round is worth nothing and the drawing goes. */
export function fechar(jogo, agora, sorte, recusar, anular = false) {
  if (jogo.fase === "palavra" && !anular) return escolher(jogo, Math.floor(sorte() * jogo.opcoes.length), agora)
  if (jogo.fase !== "desenho" && jogo.fase !== "palavra") recusar("fase")
  const artista = artistaDe(jogo)
  const ganhos = {}
  if (!anular) {
    const certos = Object.entries(jogo.respostas)
    for (const [l, r] of certos) ganhos[l] = r.ganho
    if (certos.length) ganhos[artista] = Math.min(100, 30 + 20 * certos.length)
  }
  const pontos = { ...jogo.pontos }
  for (const [l, g] of Object.entries(ganhos)) pontos[l] = (pontos[l] ?? 0) + g
  return { ...jogo, fase: "revelada", fecha: null, pontos, resultado: { palavra: jogo.palavra?.texto ?? "", ganhos, anulada: anular } }
}
export function mostrar(jogo, recusar) {
  if (jogo.fase !== "revelada") recusar("fase")
  return { ...jogo, fase: jogo.rodada >= jogo.total ? "fim" : "placar" }
}

export const estaNoJogo = (jogo, login) => jogo.artistas.includes(login) || Object.hasOwn(jogo.pontos, login) || Object.hasOwn(jogo.respostas, login)
export function trocarLogin(jogo, de, para) {
  const troca = (o) => {
    if (!o || !Object.hasOwn(o, de)) return o
    const { [de]: dele, ...resto } = o
    return para ? { ...resto, [para]: dele } : resto
  }
  const r = jogo.resultado
  const saiu = { ...jogo, respostas: troca(jogo.respostas), pontos: troca(jogo.pontos), resultado: r && { ...r, ganhos: troca(r.ganhos) } }
  if (para) {
    const t = (a) => (a === de ? para : a)
    return { ...saiu, artistas: jogo.artistas.map(t), celulares: jogo.celulares.map(t), ...(jogo.ordem && { ordem: jogo.ordem.map(t) }) }
  }
  return saiu
}

// ---------- the stream's hand on who draws (Luan, 2027-01-01) ----------
/** Someone else draws too: in the call, or with a drawing of theirs after the ones still to come. */
export function por(jogo, login, recusar, celular) {
  if (jogo.fase === "fim") recusar("fase")
  const faltam = jogo.ordem?.slice(jogo.rodada) ?? []
  if (jogo.fase === "chamada" ? jogo.artistas.includes(login) : faltam.includes(login)) return jogo
  if (jogo.fase === "chamada" && jogo.artistas.length >= ARTISTAS_MAX) recusar("lotada")
  const artistas = jogo.artistas.includes(login) ? jogo.artistas : [...jogo.artistas, login]
  const celulares = [...jogo.celulares.filter((a) => a !== login), ...(celular ? [login] : [])]
  if (jogo.fase === "chamada") return { ...jogo, artistas, celulares }
  const ordem = [...(jogo.ordem ?? jogo.artistas), login]
  return { ...jogo, artistas, celulares, ordem, total: ordem.length }
}
/** They draw no more: what they were at is worth nothing, the turns they had left go, their points stay. */
export function tirar(jogo, login, agora, recusar) {
  if (jogo.fase === "chamada") return { ...jogo, artistas: jogo.artistas.filter((a) => a !== login) }
  if (jogo.fase === "fim") return jogo
  const todos = jogo.ordem ?? jogo.artistas
  const ordem = [...todos.slice(0, jogo.rodada), ...todos.slice(jogo.rodada).filter((a) => a !== login)]
  const sem = { ...jogo, ordem, total: ordem.length, artistas: jogo.artistas.filter((a) => a !== login) }
  return artistaDe(jogo) === login && ["palavra", "desenho"].includes(jogo.fase) ? fechar(sem, agora, null, recusar, true) : sem
}

/** The word as those guessing see it: "_" for each letter still hidden. */
export const mascara = (jogo) => (jogo.palavra ? [...jogo.palavra.texto].map((c, i) => (/\p{L}/u.test(c) && !jogo.dicas.includes(i) ? "_" : c)).join("") : null)
function comum(jogo, agora) {
  const { id, nome, tipo, artistas, total, rodada, fase } = jogo
  return { id, nome, tipo, lutadores: [], artistas, artista: rodada ? artistaDe(jogo) : null, total, rodada, fase, falta: jogo.fecha ? Math.max(0, jogo.fecha - agora) : null, fechaEm: jogo.fecha, mascara: mascara(jogo), tema: jogo.palavra?.tema ?? null, escolhido: jogo.escolhido, prazo: jogo.prazo, corte: jogo.corte, maisDicas: fase === "desenho" && jogo.dicas.length < dicasDe(jogo), dicas: jogo.dicas.length, acertaram: Object.keys(jogo.respostas) }
}
const antesDaRodada = (jogo) => Object.fromEntries(Object.entries(jogo.pontos).map(([l, p]) => [l, p - (jogo.resultado?.ganhos[l] ?? 0)]).filter(([, p]) => p > 0))
export const paraOPalco = (jogo, agora) => ({ ...comum(jogo, agora), resultado: jogo.resultado, ranking: classificar(jogo.pontos), desenharam: (jogo.ordem ?? jogo.artistas).slice(0, jogo.rodada) })
export function paraOJogador(jogo, login, agora) {
  const mostrou = jogo.fase === "placar" || jogo.fase === "fim"
  const artista = jogo.rodada > 0 && artistaDe(jogo) === login
  return {
    ...comum(jogo, agora),
    souArtista: artista,
    ...(artista && jogo.fase === "palavra" && { opcoes: jogo.opcoes }),
    palavra: artista || mostrou || Object.hasOwn(jogo.respostas, login) ? (jogo.palavra?.texto ?? null) : null,
    ganho: mostrou ? (jogo.resultado?.ganhos[login] ?? 0) : (jogo.respostas[login]?.ganho ?? null),
    resultado: mostrou ? jogo.resultado : null,
    ranking: classificar(mostrou || !jogo.resultado ? jogo.pontos : antesDaRodada(jogo)),
  }
}
