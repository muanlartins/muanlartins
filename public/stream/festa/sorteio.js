// What's inside each birthday gift (festa/presentes.js), by luck: the rules alone, without a scene, so a test can run
// them (scripts/festa-presentes.test.mjs). The rarities are Rocket League's own ladder, which the chat knows by heart.
// The ids are the pieces of scripts/festa/blender/lembrancas.py (item_<id>); their names are textos.js's.

/** Rarest last. `peso` is out of 100; `cor` the glow, the sparks and the tag. */
export const RARIDADES = [
  { id: "incomum", peso: 34, cor: "#7fd0ff" },
  { id: "raro", peso: 26, cor: "#5b86ff" },
  { id: "muito_raro", peso: 18, cor: "#a873ff" },
  { id: "importado", peso: 12, cor: "#ff6a5e" },
  { id: "exotico", peso: 7, cor: "#ffd23f" },
  { id: "mercado_negro", peso: 3, cor: "#ff4fd0" },
]
export const ITENS = {
  meias: 0, caneca: 0, panetone: 0, cacto: 0, despertador: 0,
  bone: 1, urso: 1, headset: 1, bola: 1,
  violao: 2, skate: 2, controle: 2, luminaria: 2,
  fliperama: 3, vitrola: 3, robo: 3,
  roda: 4, corrente: 4, foguete: 4,
  carro: 5, gata: 5, trofeu: 5,
}
export const RECADO_MAX = 90

/** One gift: an item's id. `ja`: the ids already drawn (it repeats only once its rarity is used up); `minimo`: the
 * lowest rarity it may be (an index). */
export function sortear(ja = [], { minimo = 0, sorte = Math.random } = {}) {
  const podem = RARIDADES.map((r, i) => (i < minimo ? 0 : r.peso))
  let x = sorte() * podem.reduce((a, b) => a + b, 0)
  let rar = podem.length - 1
  for (let i = 0; i < podem.length; i++) if (podem[i] && (x -= podem[i]) < 0) { rar = i; break }
  const itens = Object.keys(ITENS).filter((id) => ITENS[id] === rar)
  const vezes = (id) => ja.reduce((n, j) => n + (j === id), 0)
  const menos = Math.min(...itens.map(vezes))
  const livres = itens.filter((id) => vezes(id) === menos)
  return livres[Math.min(livres.length - 1, Math.floor(sorte() * livres.length))]
}

/** The order they're opened in: any, but the best of the night is the last one. */
export function ordemDeAbrir(presentes, sorte = Math.random) {
  const l = [...presentes]
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(sorte() * (i + 1))
    ;[l[i], l[k]] = [l[k], l[i]]
  }
  let melhor = 0
  l.forEach((p, i) => ITENS[p.item] > ITENS[l[melhor].item] && (melhor = i))
  if (l.length) l.push(...l.splice(melhor, 1))
  return l
}

/** How long each of `n` takes on the screen (s): unhurried for a few, all of them inside about a minute and a half. */
export function duracoes(ordem) {
  const n = ordem.length
  const base = Math.min(7.5, Math.max(2.8, 90 / Math.max(1, n)))
  return ordem.map((p, i) => (i === n - 1 ? Math.max(base, 9) : base) + (p.recado && base > 3.5 ? 1.6 : 0) + (ITENS[p.item] >= 4 && i < n - 1 ? 1 : 0))
}

/** A gift's card as it may be shown: one line, no links, no more than fits. */
export function limparRecado(texto) {
  const t = String(texto ?? "")
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}\p{Co}\u{e0000}-\u{e007f}]/gu, " ")
    .replace(/(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|gg|tv|br|io|me|ly|xyz|link|live|app|site|online|shop)\b\S*/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
  const letras = [...t]
  return letras.length > RECADO_MAX ? `${letras.slice(0, RECADO_MAX - 1).join("").trimEnd()}…` : t
}
