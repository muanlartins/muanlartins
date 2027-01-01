// "Batatinha frita 1, 2, 3" (Luan, 2027-01-01: "como no Round 6?"): everyone at the start line in numbered tracksuits, a
// giant doll at the other end with her back turned. While she sings whoever holds their phone walks; on "três" she turns,
// and whoever is still walking is out. Across the line before the songs run out, you're through: several can win.
//
// It's played in real time on the phones: each one knows the song (when every syllable falls) and times its own finger
// against it, so neither the network nor the live's delay ever takes anybody out. The phone says how long it walked
// (`andou`, ms in this round) and whether it moved under her eyes (`mexeu`); the room believes what the round allows.
//
// Phases: "chamada" ({ pronto: true }) → "anda" (she sings; `rodada` counts the songs) → "parada" (she looks) → "tiros"
// (who moved goes down; the screen shows it) → "anda" … → "fim".

export const CORREDORES_MAX = 24
/** Walking, in ms, from the start to the line. */
export const PISTA = 19_000
export const CANTOS_MAX = 10
/** After she turns, a finger has this long to let go. */
export const GRACA = 400
const VIAGEM = 1_500
/** Ba-ta-ti-nha fri-ta, um, dois, três. */
export const SILABAS = 9

/**
 * One song: when each syllable falls, in ms; she turns on the last. Never the same twice: an even one, one that rushes at
 * the end, one that drags and then fires, one that stops dead before "três".
 */
export function sortearCanto(rodada, sorte) {
  const passo = (330 + 260 * sorte()) * Math.max(0.7, 1 - 0.04 * (rodada - 1))
  const jeito = ["reto", "corre", "arrasta", "para"][rodada === 1 ? 0 : Math.floor(sorte() * 4)]
  const peso = { reto: () => 1, corre: (i) => 1.5 - i * 0.14, arrasta: (i) => (i < 6 ? 1.35 : 0.5), para: (i) => (i === SILABAS - 1 ? 3.4 : 0.85) }[jeito]
  let t = 350
  const tempos = Array.from({ length: SILABAS }, (_, i) => Math.round(i ? (t += passo * peso(i)) : t))
  return { jeito, tempos, dura: tempos[SILABAS - 1] }
}

const conta = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
/** Someone at the start, with a number nobody else has. */
function novo(login, corrida) {
  let n = (conta(login) % 456) + 1
  while (corrida.some((p) => p.numero === n)) n = (n % 456) + 1
  return { login, numero: n, andou: 0, agora: 0, mexeu: false, fora: null, chegou: null }
}
const por1 = (corrida, login) => [...corrida, novo(login, corrida)]
const correndo = (p) => p.fora === null && p.chegou === null
const acabou = (jogo) => !jogo.corrida.some(correndo) || jogo.rodada >= CANTOS_MAX

export function abrir({ id, inscritos = [] }, agora) {
  return { id: String(id), nome: "batatinha", tipo: "batatinha", lutadores: [], respostas: {}, corrida: inscritos.slice(0, CORREDORES_MAX).reduce(por1, []), rodada: 0, fase: "chamada", canto: null, resultado: null, podio: null, sinal: null, fecha: null, em: agora }
}

/** The next song. */
export function comecar(jogo, agora, sorte, recusar) {
  if (jogo.fase !== "chamada" && jogo.fase !== "tiros") recusar("fase")
  if (jogo.fase === "tiros" && acabou(jogo)) return encerrar(jogo)
  if (!jogo.corrida.length) recusar("vazia")
  const rodada = jogo.rodada + 1
  const canto = sortearCanto(rodada, sorte)
  return { ...jogo, rodada, fase: "anda", canto, sinal: agora, fecha: agora + canto.dura, resultado: null, corrida: jogo.corrida.map((p) => ({ ...p, agora: 0, mexeu: false })) }
}

/** Over: whoever crossed, in the order they did; the others by how far they got. */
function encerrar(jogo) {
  const chegaram = jogo.corrida.filter((p) => p.chegou !== null).sort((a, b) => a.chegou - b.chegou)
  const resto = jogo.corrida.filter((p) => p.chegou === null).sort((a, b) => b.andou - a.andou)
  return { ...jogo, fase: "fim", fecha: null, podio: chegaram.map((p) => p.login), resto: resto.map((p) => p.login) }
}

/** { pronto } in the call; then { andou } (ms walked in this song, whenever it's known better) and { mexeu: true }. */
export function responder(jogo, login, dado, agora, sorte, recusar) {
  const eu = jogo.corrida.find((p) => p.login === login)
  if (typeof dado.pronto === "boolean") {
    if (jogo.fase !== "chamada") recusar("comecou")
    if (Boolean(eu) === dado.pronto) return jogo
    if (dado.pronto && jogo.corrida.length >= CORREDORES_MAX) recusar("lotada")
    return { ...jogo, corrida: dado.pronto ? por1(jogo.corrida, login) : jogo.corrida.filter((p) => p !== eu) }
  }
  if (jogo.fase !== "anda" && jogo.fase !== "parada") recusar("fechou")
  if (!eu || !correndo(eu)) recusar("torcida")
  const mudou = { ...eu }
  if (Number.isFinite(dado.andou)) {
    // no more than there was song, nor than has passed since it began
    const cabe = Math.min(jogo.canto.dura + GRACA, agora - jogo.sinal + VIAGEM)
    mudou.agora = Math.max(eu.agora, Math.round(Math.min(cabe, Math.max(0, dado.andou))))
    // across: they're through, whatever she sees next. The order is the song, then the moment in it
    if (eu.andou + mudou.agora >= PISTA) {
      const disse = Number.isFinite(dado.quando) ? dado.quando : cabe
      mudou.chegou = jogo.rodada * 100_000 + Math.round(Math.min(jogo.canto.dura + GRACA, Math.max(PISTA - eu.andou, disse)))
    }
  } else if (dado.mexeu !== true) recusar("valor")
  if (dado.mexeu === true && mudou.chegou === null) mudou.mexeu = true
  return { ...jogo, corrida: jogo.corrida.map((p) => (p === eu ? mudou : p)) }
}

/** She turns; or she has looked enough, and who moved is out. `sorte` says how long she looks. */
export function fechar(jogo, agora, sorte, recusar) {
  if (jogo.fase === "anda") return { ...jogo, fase: "parada", fecha: agora + 2_600 + Math.round(1_900 * sorte()) }
  if (jogo.fase !== "parada") recusar("fase")
  const fora = jogo.corrida.filter((p) => correndo(p) && p.mexeu).map((p) => p.login)
  const corrida = jogo.corrida.map((p) => (!correndo(p) && p.chegou === null ? p : { ...p, andou: Math.min(PISTA, p.andou + p.agora), agora: 0, mexeu: false, fora: fora.includes(p.login) ? jogo.rodada : p.fora }))
  const chegaram = corrida.filter((p) => p.chegou !== null && Math.floor(p.chegou / 100_000) === jogo.rodada).sort((a, b) => a.chegou - b.chegou).map((p) => p.login)
  const depois = { ...jogo, corrida, fase: "tiros", fecha: null }
  // the last song is over: whoever is still on the field is out too
  const tarde = jogo.rodada >= CANTOS_MAX ? corrida.filter(correndo).map((p) => p.login) : []
  if (tarde.length) depois.corrida = corrida.map((p) => (tarde.includes(p.login) ? { ...p, fora: jogo.rodada } : p))
  return { ...depois, resultado: { fora, chegaram, tarde } }
}
export function mostrar(jogo, recusar) {
  if (jogo.fase !== "tiros") recusar("fase")
  return acabou(jogo) ? encerrar(jogo) : jogo
}

// ---------- the stream's hand on the field ----------
/** In the call, or in the middle of it from where the last one is; whoever was out gets back up. */
export function por(jogo, login, recusar) {
  if (jogo.fase === "fim") recusar("fase")
  const eu = jogo.corrida.find((p) => p.login === login)
  if (eu) return eu.fora === null ? jogo : { ...jogo, corrida: jogo.corrida.map((p) => (p === eu ? { ...p, fora: null, agora: 0, mexeu: false } : p)) }
  if (jogo.corrida.length >= CORREDORES_MAX) recusar("lotada")
  const deles = jogo.corrida.filter(correndo).map((p) => p.andou)
  const corrida = por1(jogo.corrida, login)
  corrida.at(-1).andou = deles.length ? Math.min(...deles) : 0
  return { ...jogo, corrida }
}
export const tirar = (jogo, login) => (jogo.fase === "fim" ? jogo : { ...jogo, corrida: jogo.corrida.filter((p) => p.login !== login) })
export const estaNoJogo = (jogo, login) => jogo.corrida.some((p) => p.login === login)
export function trocarLogin(jogo, de, para) {
  const t = (l) => (l === de ? para : l)
  const r = jogo.resultado
  return { ...jogo, corrida: jogo.corrida.map((p) => ({ ...p, login: t(p.login) })), ...(jogo.podio && { podio: jogo.podio.map(t), resto: jogo.resto.map(t) }), resultado: r && { fora: r.fora.map(t), chegaram: r.chegaram.map(t), tarde: r.tarde.map(t) } }
}

const comum = (jogo, agora) => {
  const { id, nome, tipo, rodada, fase, canto, resultado, podio, resto } = jogo
  return { id, nome, tipo, lutadores: [], rodada, fase, canto, resultado, podio, resto: resto ?? null, total: CANTOS_MAX, pista: PISTA, graca: GRACA, falta: jogo.fecha ? Math.max(0, jogo.fecha - agora) : null, fechaEm: jogo.fecha }
}
export const paraOPalco = (jogo, agora) => ({ ...comum(jogo, agora), corrida: jogo.corrida, acabou: acabou(jogo) })
/** The others' moves only once she has dealt with them: who moved is the screen's to show. */
export function paraOJogador(jogo, login, agora) {
  const corrida = jogo.corrida.map(({ login: l, numero, andou, fora, chegou }) => ({ login: l, numero, andou, fora, chegou: chegou !== null }))
  const i = jogo.corrida.findIndex((p) => p.login === login)
  return { ...comum(jogo, agora), corrida, eu: i, minha: i < 0 ? null : { andou: jogo.corrida[i].agora, mexeu: jogo.corrida[i].mexeu } }
}
