// What the baker (assar.html) and the reader (bancada/gente.js) agree on.
//
// A .mundo file is its JSON header's length (u32), the header padded to 4 bytes, then its blocks, each a meshopt stream or
// raw bytes: { de, bytes } from the end of the header. Every vertex block is 4 or 8 bytes a vertex (leve.js says why).

/** The bones that move, in the texture's order. Whatever hangs from another bone goes with the one it hangs from. */
export const OSSOS = ["C_Hips", "C_Spine", "C_Chest", "C_UpperChest", "C_Neck", "C_Head",
  ...["L", "R"].flatMap((s) => ["Shoulder", "UpperArm", "LowerArm", "Hand", ...["Index", "Little", "Middle", "Ring", "Thumb"].flatMap((d) => [1, 2, 3].map((i) => d + i)), "UpperLeg", "LowerLeg", "Foot", "ToeBase"].map((n) => `${s}_${n}`))].map((n) => "J_Bip_" + n)
export const CABECA = OSSOS.indexOf("J_Bip_C_Head"), PESCOCO = CABECA - 1
/** The legs' bones: theirs is the height that changes from one person to another. */
export const PERNAS = OSSOS.map((n, i) => (/Leg$|Foot$|ToeBase$/.test(n) ? i : -1)).filter((i) => i >= 0)
/** The faces kept as shape keys over the smile everyone rests on. */
export const ROSTOS = { pisca: "piscar", fala: "sorriso+fala", festa: "riso", triste: "triste" }
/** Pictures of the bones a second; the card draws what's between them. */
export const FPS = 20

export function escrever(cabecalho, blocos) {
  let de = 0
  cabecalho.blocos = {}
  for (const [nome, { dados, ...resto }] of Object.entries(blocos)) {
    cabecalho.blocos[nome] = { de, bytes: dados.byteLength, ...resto }
    de += Math.ceil(dados.byteLength / 4) * 4
  }
  const texto = new TextEncoder().encode(JSON.stringify(cabecalho)), t = Math.ceil(texto.length / 4) * 4
  const saida = new Uint8Array(4 + t + de)
  new DataView(saida.buffer).setUint32(0, t, true)
  saida.fill(32, 4, 4 + t)
  saida.set(texto, 4)
  for (const [nome, { dados }] of Object.entries(blocos)) saida.set(new Uint8Array(dados.buffer, dados.byteOffset, dados.byteLength), 4 + t + cabecalho.blocos[nome].de)
  return saida
}
export function abrir(buffer) {
  const t = new DataView(buffer).getUint32(0, true)
  const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, t)))
  return { cab, bloco: (nome) => { const b = cab.blocos[nome]; return b && new Uint8Array(buffer, 4 + t + b.de, b.bytes) } }
}
