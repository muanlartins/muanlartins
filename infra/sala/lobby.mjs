// The lobby between the live's games (Luan, 2027-01-01: "pra que não caia sempre no primeiro jogo… mostrando todos os
// jogos que existem, pro pessoal poder escolher"): with no game on, whoever is on /jogar votes for the next one. Pure, as
// motor.mjs is. Each one's vote stays on their own connection ({ jogo, vez }), so a room voting at once never fights over
// one item; what is kept here is only the vote itself:
//   { vez, fora: [games Luan took out], ultimo (just played: sits one out), conjunto (the quiz's set; without one the quiz
//     isn't in it), fecha (counting down to when), vencedor, duelo: [the two it calls], em }
import { JOGOS, Recusa, temInscricao } from "./motor.mjs"

export const CONTAGEM_VOTO = 15_000
const DIA = 12 * 3600_000
const recusar = (codigo) => {
  throw new Recusa(codigo)
}

export const novoLobby = (agora) => ({ vez: 1, fora: [], ultimo: null, conjunto: null, fecha: null, vencedor: null, duelo: null, em: agora })
/** What was taken out comes back the next day. */
export const lerLobby = (l, agora) => (!l ? novoLobby(agora) : agora - l.em > DIA ? { ...novoLobby(agora), vez: l.vez + 1 } : l)

/** The games that may be voted for now. */
export const opcoes = (l) => Object.keys(JOGOS).filter((n) => !l.fora.includes(n) && n !== l.ultimo && (n !== "quiz" || l.conjunto))

/** Who voted for what, one vote a person: [{ login, jogo, em }], the first to vote first. */
export function votosDe(l, conexoes) {
  const vale = opcoes(l)
  const de = new Map()
  for (const { login, papel, voto } of conexoes) {
    if (papel !== "jogador" || voto?.vez !== l.vez || !vale.includes(voto.jogo)) continue
    if (!de.has(login) || de.get(login).em < voto.em) de.set(login, { login, jogo: voto.jogo, em: voto.em })
  }
  return [...de.values()].sort((a, b) => a.em - b.em)
}

export function votar(l, { jogo, vez }, agora) {
  if (vez !== l.vez || l.vencedor || (l.fecha && agora > l.fecha)) recusar("fechou")
  if (!opcoes(l).includes(jogo)) recusar("jogo")
  return { jogo, vez, em: agora }
}

/** What the stream does to the vote: `faz` "tira" | "poe" (a `jogo`), "quiz" (its `conjunto`, or null), "fechar" (the
 *  countdown starts), "abrir" (it's called off), "apurar" (the countdown is over: `conexoes` decide). */
export function mexer(l, { faz, jogo, conjunto = null }, conexoes, agora, sorte) {
  if (faz === "tira" || faz === "poe") {
    if (!Object.hasOwn(JOGOS, jogo)) recusar("jogo")
    const fora = l.fora.filter((n) => n !== jogo)
    return { ...l, fora: faz === "tira" ? [...fora, jogo] : fora, ultimo: faz === "poe" && l.ultimo === jogo ? null : l.ultimo, em: agora }
  }
  if (faz === "quiz") return { ...l, conjunto, em: agora }
  if (faz === "abrir") return l.fecha || l.vencedor ? { ...l, fecha: null, vencedor: null, duelo: null } : recusar("fase")
  const votos = votosDe(l, conexoes)
  if (faz === "fechar") return l.fecha || !votos.length ? recusar("fase") : { ...l, fecha: agora + CONTAGEM_VOTO }
  if (faz !== "apurar" || !l.fecha || l.vencedor || agora < l.fecha - 1000) recusar("fase")
  // everyone who had voted left meanwhile
  if (!votos.length) return { ...l, fecha: null }
  const conta = {}
  for (const v of votos) conta[v.jogo] = (conta[v.jogo] ?? 0) + 1
  const maior = Math.max(...Object.values(conta))
  const empate = Object.keys(conta).filter((n) => conta[n] === maior)
  const vencedor = empate[Math.floor(sorte() * empate.length)]
  return { ...l, vencedor, empate: empate.length > 1 ? empate : null, duelo: temInscricao(vencedor) || vencedor === "quiz" ? null : doisDe(vencedor, votos, conexoes) }
}

/** The two a duel calls: the line first, then whoever voted for it. Fewer than two when there's nobody else. */
function doisDe(jogo, votos, conexoes) {
  const fila = conexoes.filter((c) => c.papel === "jogador" && c.quer).sort((a, b) => a.quer - b.quer)
  const assistem = new Set(conexoes.filter((c) => c.assiste).map((c) => c.login))
  return [...new Set([...fila.map((c) => c.login), ...votos.filter((v) => v.jogo === jogo && !assistem.has(v.login)).map((v) => v.login)])].slice(0, 2)
}

/** A game was called: the votes that were in are spent, and it sits the next vote out. */
export const jogou = (l, nome, agora) => ({ ...l, vez: l.vez + 1, ultimo: nome, fecha: null, vencedor: null, duelo: null, empate: null, em: agora })

const base = (l, agora) => ({ t: "lobby", vez: l.vez, opcoes: opcoes(l), fechaEm: l.fecha, falta: l.fecha ? Math.max(0, l.fecha - agora) : null })
export const paraOPalco = (l, conexoes, agora) => ({
  ...base(l, agora), fora: l.fora, ultimo: l.ultimo, conjunto: l.conjunto, vencedor: l.vencedor, empate: l.empate ?? null, duelo: l.duelo,
  votos: Object.fromEntries(votosDe(l, conexoes).map((v) => [v.login, v.jogo])),
})
/** The phones get the count and their own, and never who won: the live shows it seconds later. */
export function paraOJogador(l, conexoes, login, agora) {
  const votos = votosDe(l, conexoes)
  const conta = {}
  for (const v of votos) conta[v.jogo] = (conta[v.jogo] ?? 0) + 1
  return { ...base(l, agora), descansa: l.ultimo && !l.fora.includes(l.ultimo) ? l.ultimo : null, fechou: Boolean(l.vencedor), conta, meu: votos.find((v) => v.login === login)?.jogo ?? null }
}
