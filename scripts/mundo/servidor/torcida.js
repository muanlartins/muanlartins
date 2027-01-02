// The live's crowd in the world, as both sides read it: what a chat command makes somebody's character do. The list of
// commands is the live's own (public/stream/comandos.json); this only says what each looks like here.

/** ms: with no word from the live for this long, there is no live, and the crowd goes home. */
export const VALE = 60e3
/** ms: a line said longer ago than this is no longer worth a balloon. */
export const FRESCA = 8e3
/** ms between two of the same group, each person's. `ola` is everybody's: one at a time. */
export const ESPERAS = { mexe: 8e3, vida: 20e3, grito: 30e3, ola: 15e3 }

const dePe = (dura, ...clipes) => ({ grupo: "mexe", dePe: true, dura, clipes }), come = (dura) => ({ grupo: "vida", dura, clipes: ["sentado_comendo"], lanche: true })
/** id → `clipes` (one of them), for `dura` seconds · `dePe`: up from the seat and back · `lanche`: can be somebody else's treat. */
export const ACOES = {
  pula: dePe(3, "pular_de_alegria"), danca: dePe(8, "danca", "passinho"), comemora: dePe(3.4, "comemora", "vibrar"),
  pipoca: come(24), hamburguer: come(18), pizza: come(18), sushi: come(18), refri: come(14), suco: come(14), cerveja: come(14),
  grito: { grupo: "grito" }, ola: { grupo: "ola" },
}
const APELIDOS = { grita: "grito", burger: "hamburguer", refrigerante: "refri", sucos: "suco", cerva: "cerveja", breja: "cerveja", chopp: "cerveja", chope: "cerveja" }

/** "!Dança agora" → { acao: "danca", resto: "agora" }; null when it isn't one of these. */
export function comandoDe(texto) {
  const [, nome, resto = ""] = /^!(\S+)\s*(.*)$/s.exec(String(texto).trim()) ?? []
  const n = nome?.toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""), acao = APELIDOS[n] ?? n
  return n && Object.hasOwn(ACOES, acao) ? { acao, resto } : null
}
