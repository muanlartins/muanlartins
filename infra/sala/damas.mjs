// Draughts ("Damas"; Lufe's idea, Luan, 2027-01-01: "uma damas só nossa… muito parecido com a cena do xadrez"): two of the
// room at the square's table, Brazilian rules (damas-regras.mjs, the page's own file), on their phones. Each has a bank
// of time that only runs on their turn and gets a little back at each move; out of time, they lose. Everyone else may
// say who they root for, until the end, and is seen cheering for that side.
//
// It's called as any duel (motor.mjs). Phases: "chamada" → "vez" (someone's turn; `n` counts the moves) → "revelada"
// (it's over; the screen is showing it) → "fim". There's one round, so `rodada` stays 1 and a move says which it is
// (`n`). It's played in real time on the phones: only how it ended waits for the screen.
import { donoDe, INICIO, jogar, lances, limite } from "./damas-regras.mjs"

/** Minutes each has, as picked on the dock. */
export const TEMPOS = [1, 2, 3, 5]
export const TEMPO = 3
/** What each move gives back. */
export const VOLTA = 3_000
/** The first one's clock waits for the board to be shown. */
export const ABERTURA = 5_000
/** A move that left the phone in time may arrive this late. */
const VIAGEM = 1_000

/** Over a duel motor.mjs has just opened. */
export function armar(jogo, { minutos }) {
  const banco = (TEMPOS.includes(minutos) ? minutos : TEMPO) * 60_000
  return { ...jogo, casas: INICIO, vez: 0, n: 0, banco, bancos: [banco, banco], ultimo: null, quietos: 0, vistas: {}, torcida: {}, fecha: null }
}

export function comecar(jogo, agora, sorte, recusar) {
  if (jogo.fase !== "chamada") recusar("fase")
  const vez = sorte() < 0.5 ? 0 : 1
  return { ...jogo, rodada: 1, fase: "vez", vez, abriu: vez, desde: agora + ABERTURA, fecha: agora + ABERTURA + jogo.bancos[vez] }
}

const acabar = (jogo, vencedor, motivo) => ({ ...jogo, fase: "revelada", fecha: null, resultado: { vencedor, motivo }, pontos: [0, 1].map((k) => (vencedor === k ? 1 : 0)) })
const igual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])

/** { caminho, n } a move, { desiste: true }, { pronto: true } in the call, or, from the crowd, { valor: 0 | 1 }. */
export function responder(jogo, login, dado, agora, _, recusar) {
  const eu = jogo.lutadores.indexOf(login)
  if (jogo.fase === "chamada" && dado.pronto === true) return eu < 0 ? recusar("torcida") : { ...jogo, prontos: { ...jogo.prontos, [login]: true } }
  if (jogo.fase !== "vez" && jogo.fase !== "chamada") recusar("fechou")
  if (eu < 0) {
    if (dado.valor !== 0 && dado.valor !== 1) recusar("torcida")
    return { ...jogo, torcida: { ...jogo.torcida, [login]: dado.valor } }
  }
  if (jogo.fase !== "vez") recusar("fase")
  if (dado.desiste === true) return acabar(jogo, 1 - eu, "desistiu")
  if (eu !== jogo.vez || dado.n !== jogo.n) recusar("vez")
  if (agora > jogo.fecha + VIAGEM) recusar("fechou")
  const lance = Array.isArray(dado.caminho) && lances(jogo.casas, eu).find((l) => igual(l.caminho, dado.caminho) && (!dado.presas || igual(l.presas, dado.presas)))
  if (!lance) recusar("lance")

  const peca = jogo.casas[lance.caminho[0]]
  const { casas, coroou } = jogar(jogo.casas, lance)
  const bancos = [...jogo.bancos]
  bancos[eu] = Math.min(jogo.banco, Math.max(0, bancos[eu] - Math.max(0, agora - jogo.desde)) + VOLTA)
  // a man moved or a piece taken can't be undone: the count to a draw starts again
  const novo = lance.presas.length > 0 || peca === "a" || peca === "b"
  const vez = 1 - eu
  const posicao = `${vez}${casas}`
  const vistas = novo ? { [posicao]: 1 } : { ...jogo.vistas, [posicao]: (jogo.vistas[posicao] ?? 0) + 1 }
  const quietos = novo ? 0 : jogo.quietos + 1
  const depois = { ...jogo, casas, vez, n: jogo.n + 1, bancos, quietos, vistas, desde: agora, fecha: agora + bancos[vez], ultimo: { lado: eu, ...lance, coroou } }
  if (![...casas].some((x) => donoDe(x) === vez)) return acabar(depois, eu, "pecas")
  if (!lances(casas, vez).length) return acabar(depois, eu, "preso")
  if (vistas[posicao] >= 3) return acabar(depois, null, "repetiu")
  if (quietos >= 2 * limite(casas)) return acabar(depois, null, "lances")
  return depois
}

/** Out of time. */
export function fechar(jogo, agora, _, recusar) {
  if (jogo.fase !== "vez" || agora < jogo.fecha) recusar("fase")
  return acabar({ ...jogo, bancos: jogo.bancos.map((b, k) => (k === jogo.vez ? 0 : b)) }, 1 - jogo.vez, "tempo")
}
export const mostrar = (jogo, recusar) => (jogo.fase === "revelada" ? { ...jogo, fase: "fim" } : recusar("fase"))

export const estaNoJogo = (jogo, login) => jogo.lutadores.includes(login) || Object.hasOwn(jogo.torcida, login)
/** The crowd's: the two at the table stay who they are. With no `para`, gone. */
export function trocarLogin(jogo, de, para) {
  if (!Object.hasOwn(jogo.torcida, de)) return jogo
  const { [de]: dele, ...resto } = jogo.torcida
  return { ...jogo, torcida: para ? { ...resto, [para]: dele } : resto }
}
export const tirar = (jogo, login) => trocarLogin(jogo, login, null)

const comum = (jogo, agora) => {
  const { id, nome, tipo, lutadores, ate, rodada, fase, casas, vez, n, banco, bancos, ultimo } = jogo
  return { id, nome, tipo, lutadores, ate, rodada, fase, casas, vez, n, banco, bancos, ultimo, prontos: lutadores.map((l) => Boolean(jogo.prontos?.[l])), falta: jogo.fecha ? Math.max(0, jogo.fecha - agora) : null, fechaEm: jogo.fecha }
}
export const paraOPalco = (jogo, agora) => ({ ...comum(jogo, agora), pontos: jogo.pontos, torcida: Object.fromEntries(Object.entries(jogo.torcida).filter(([l]) => !jogo.lutadores.includes(l))), resultado: jogo.resultado })
export function paraOJogador(jogo, login, agora) {
  const mostrou = jogo.fase === "fim"
  return { ...comum(jogo, agora), pontos: mostrou ? jogo.pontos : [0, 0], resultado: mostrou ? jogo.resultado : null, eu: jogo.lutadores.indexOf(login), minha: jogo.torcida[login] ?? null }
}
