// The WebSocket protocol (RFC 6455), only what the world needs: no extensions, small messages. Nothing to install.
import { createHash } from "node:crypto"

export const TEXTO = 1, BINARIO = 2, FECHAR = 8, PING = 9, PONG = 10
const VAZIO = Buffer.alloc(0)

export const aceite = (chave) => createHash("sha1").update(chave + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64")
export const chaveValida = (k) => typeof k === "string" && /^[A-Za-z0-9+/]{22}==$/.test(k)

/** One whole frame. `mascara` (4 bytes) is for the client's side, which must always mask. */
export function quadro(op, dados = VAZIO, mascara) {
  const n = dados.length, h = n < 126 ? 2 : n < 65536 ? 4 : 10
  const b = Buffer.allocUnsafe(h + (mascara ? 4 : 0) + n)
  b[0] = 0x80 | op
  if (h === 2) b[1] = n
  else if (h === 4) { b[1] = 126; b.writeUInt16BE(n, 2) }
  else { b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2) }
  if (!mascara) { b.set(dados, h); return b }
  b[1] |= 0x80; b.set(mascara, h)
  for (let i = 0; i < n; i++) b[h + 4 + i] = dados[i] ^ mascara[i & 3]
  return b
}
export function quadroDeFecho(codigo, motivo = "", mascara) {
  const t = Buffer.from(motivo), b = Buffer.allocUnsafe(2 + t.length)
  b.writeUInt16BE(codigo, 0); b.set(t, 2)
  return quadro(FECHAR, b, mascara)
}

/**
 * Turns the socket's bytes into messages. Never holds more than one message of `max` bytes: a length over it is
 * refused from the header, before its bytes come. `aoQuadro` runs for every frame, pieces and pings included.
 */
export class Leitor {
  constructor({ max, mascarado, aoReceber, aoErrar, aoQuadro }) {
    Object.assign(this, { max, mascarado, aoReceber, aoErrar, aoQuadro, resto: VAZIO, op: 0, partes: [], soma: 0, morto: false })
  }
  parar() { this.morto = true; this.resto = VAZIO; this.partes = [] }
  errar(codigo) { this.parar(); this.aoErrar(codigo) }
  receber(pedaco) {
    if (this.morto) return
    const b = this.resto.length ? Buffer.concat([this.resto, pedaco]) : pedaco
    let o = 0
    while (!this.morto && b.length - o >= 2) {
      const fim = b[o] & 0x80, op = b[o] & 15, controle = op >= 8
      let n = b[o + 1] & 127, h = o + 2
      if (b[o] & 0x70 || Boolean(b[o + 1] & 0x80) !== this.mascarado) return this.errar(1002)
      if (controle ? !fim || n > 125 || op > PONG : op > BINARIO || (op === 0) !== (this.op !== 0)) return this.errar(1002)
      if (n === 126) { if (b.length < h + 2) break; n = b.readUInt16BE(h); h += 2 }
      else if (n === 127) { if (b.length < h + 8) break; n = Number(b.readBigUInt64BE(h)); h += 8 }
      if (!controle && this.soma + n > this.max) return this.errar(1009)
      const d = h + (this.mascarado ? 4 : 0)
      if (b.length < d + n) break
      const dados = Buffer.from(b.subarray(d, d + n))
      if (this.mascarado) for (let i = 0; i < n; i++) dados[i] ^= b[h + (i & 3)]
      o = d + n
      this.aoQuadro?.()
      if (this.morto) return
      if (controle) { this.aoReceber(op, dados); continue }
      if (op) this.op = op
      this.soma += n
      if (!fim) { this.partes.push(dados); continue }
      const tudo = this.partes.length ? Buffer.concat([...this.partes, dados]) : dados, tipo = this.op
      this.op = 0; this.partes = []; this.soma = 0
      this.aoReceber(tipo, tudo)
    }
    if (!this.morto) this.resto = o === b.length ? VAZIO : Buffer.from(b.subarray(o)) // a copy: the slice would hold the whole chunk
  }
}
