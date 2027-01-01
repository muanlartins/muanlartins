// The world's wire format, shared by the browser and Node: no imports, no side effects. README.md has the byte tables.
// The lists travel by position, so they only ever grow at the end; changing a line in the middle needs a new VERSAO.

export const VERSAO = 1
/** Ticks per second. The tick number in a snapshot always counts these, even when the server sends fewer. */
export const HZ = 10
/** How often positions travel, each way: the page draws the way between two of them. */
export const RITMO = 5
/** With nobody this near (metres), the page says where it is only this often. */
export const MEIO = 30, SOZINHO = 2
/** Units per metre on the wire: half a centimetre each, which reaches ±163.8 m in 16 bits. */
export const UNIDADE = 200
export const ALCANCE = 32767 / UNIDADE

export const PARADO = 0, ANDANDO = 1, CORRENDO = 2, SENTADO = 3
/** Indoors, in a room of one's own: the others don't see them. · In the sky train: where it is, everybody works out. */
export const DENTRO = 4, NO_TREM = 5
/** States from here up are gestures: GESTO + the place in GESTOS. */
export const GESTO = 16
export const ANDAR = 2.6, CORRER = 5 // metres per second

export const GESTOS = [
  { id: "aceno", clipe: "dar_tchau", texto: "Acenar", dura: 2.6 },
  { id: "danca", clipe: "danca", texto: "Dançar", dura: 12 },
  { id: "palmas", clipe: "bater_palmas", texto: "Bater palma", dura: 2.8 },
  { id: "comemorar", clipe: "comemora", texto: "Comemorar", dura: 2.8 },
  { id: "passinho", clipe: "passinho", texto: "Passinho", dura: 6 },
  { id: "rir", clipe: "rir", texto: "Rir", dura: 2.8 },
  { id: "reverencia", clipe: "reverencia", texto: "Reverência", dura: 2.8 },
  { id: "triste", clipe: "triste", texto: "Ficar triste", dura: 2.8 },
]
const f = (texto, gesto) => ({ texto, gesto: gesto ? GESTOS.findIndex((g) => g.id === gesto) : -1 })
/** What can be said, in the menu's order (bancada/menu.js). */
export const FRASES = [
  f("Oi, galera!", "aceno"), f("Cheguei!", "aceno"), f("Já volto!"), f("Tchau!", "aceno"),
  f("Bora!", "comemorar"), f("GOOOL!", "comemorar"), f("Que defesa!", "palmas"), f("GG!", "palmas"),
  f("Bora jogar?", "aceno"), f("Vem ver a live!", "aceno"), f("Vem cá!", "aceno"), f("Cadê todo mundo?"),
  f("Boa!", "palmas"), f("Kkkkk", "rir"), f("Errei feio.", "triste"), f("Valeu!", "aceno"),
]
export const MOTIVOS = ["Ofensa", "Assédio", "Nome ou personagem ofensivo", "Trapaça", "Outro"]

/** Why a connection was closed. `volta`: whether trying again by itself makes sense. */
export const FECHOS = {
  1001: { texto: "O mundo reiniciou.", volta: true },
  4001: { texto: "Não deu pra confirmar a sua conta. Entra de novo.", volta: false },
  4002: { texto: "A Twitch não respondeu. Tenta de novo daqui a pouco.", volta: true },
  4003: { texto: "Você não pode entrar no mundo por enquanto.", volta: false },
  4004: { texto: "Você ficou muito tempo sem mexer.", volta: false },
  4005: { texto: "Você entrou em outra aba.", volta: false },
  4006: { texto: "Movimento rápido demais.", volta: false },
  4007: { texto: "Esta página está desatualizada. Recarrega.", volta: false },
  4008: { texto: "Mensagens demais.", volta: false },
  4009: { texto: "O mundo está só pra visita este mês.", volta: false },
  4010: { texto: "O mundo está cheio. Tenta de novo daqui a pouco.", volta: true },
  4012: { texto: "O que era seu no mundo foi apagado.", volta: false },
  4011: { texto: "A conexão caiu.", volta: true },
}

const MOVER = 1 // client → server
const RETRATO = 1, CORRECAO = 2 // server → client
export const BYTES_MOVER = 8, BYTES_PESSOA = 8, BYTES_TOPO = 2, BYTES_CORRECAO = 8

const curto = (m) => Math.max(-32767, Math.min(32767, Math.round(m * UNIDADE) || 0))
const VOLTA = Math.PI * 2
/** Radians ↔ one byte, a full turn in 256 steps (1.4° each). */
export const giroEmByte = (rad) => Math.round((rad / VOLTA) * 256) & 255
export const byteEmGiro = (b) => (b / 256) * VOLTA
const ver = (dados) => (dados instanceof ArrayBuffer ? new DataView(dados) : new DataView(dados.buffer, dados.byteOffset, dados.byteLength))

const porLugar = (v, o, p) => { v.setInt16(o, curto(p.x), true); v.setInt16(o + 2, curto(p.z), true); v.setUint8(o + 4, giroEmByte(p.giro)); v.setUint8(o + 5, p.estado) }
const lerLugar = (v, o) => ({ x: v.getInt16(o, true) / UNIDADE, z: v.getInt16(o + 2, true) / UNIDADE, giro: byteEmGiro(v.getUint8(o + 4)), estado: v.getUint8(o + 5) })

/** Where I want to be. `epoca` is the last one the server gave: it ignores moves made before it put me elsewhere. */
export function escreverMover({ epoca, x, z, giro, estado }) {
  const b = new Uint8Array(BYTES_MOVER), v = ver(b)
  v.setUint8(0, MOVER); v.setUint8(1, epoca); porLugar(v, 2, { x, z, giro, estado })
  return b
}
/** null when it isn't a move. */
export function lerMover(dados) {
  const v = ver(dados)
  if (v.byteLength !== BYTES_MOVER || v.getUint8(0) !== MOVER || (v.getUint8(7) > CORRENDO && v.getUint8(7) !== DENTRO)) return null
  return { epoca: v.getUint8(1), ...lerLugar(v, 2) }
}

/** One person's 8 bytes, written at `o`. */
export function escreverPessoa(b, o, p) { const v = ver(b); v.setUint16(o, p.i, true); porLugar(v, o + 2, p) }
export function escreverRetrato(tique, pessoas) {
  const b = new Uint8Array(BYTES_TOPO + pessoas.length * BYTES_PESSOA)
  b[0] = RETRATO; b[1] = tique
  pessoas.forEach((p, k) => escreverPessoa(b, BYTES_TOPO + k * BYTES_PESSOA, p))
  return b
}
export function escreverCorrecao(p) {
  const b = new Uint8Array(BYTES_CORRECAO), v = ver(b)
  v.setUint8(0, CORRECAO); v.setUint8(1, p.epoca); porLugar(v, 2, p)
  return b
}
/** Any binary frame from the server: { tipo: "retrato", tique, pessoas } or { tipo: "correcao", epoca, x, z, giro, estado }. */
export function lerDoServidor(dados) {
  const v = ver(dados), n = v.byteLength
  if (n >= BYTES_TOPO && v.getUint8(0) === RETRATO && (n - BYTES_TOPO) % BYTES_PESSOA === 0) {
    const pessoas = []
    for (let o = BYTES_TOPO; o < n; o += BYTES_PESSOA) pessoas.push({ i: v.getUint16(o, true), ...lerLugar(v, o + 2) })
    return { tipo: "retrato", tique: v.getUint8(1), pessoas }
  }
  if (n === BYTES_CORRECAO && v.getUint8(0) === CORRECAO) return { tipo: "correcao", epoca: v.getUint8(1), ...lerLugar(v, 2) }
  return null
}
