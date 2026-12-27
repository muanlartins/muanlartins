// Several chat balloons on screen at once, none over another (Luan, 2026-12-13: "quando 2 da arquibancada falam juntos
// os textos competem e 1 some"; until then the Cinema, the Aula and the Terapia kept one balloon, and a new line wiped
// the one being read). Each page still places its own balloons by its characters' heads; these only keep them apart.

/** How many lines show at once; past it, the oldest goes. */
export const MAX_BALOES = 3

const cobre = (x, y, w, h, o, folga) => x < o.x + o.w + folga && x + w + folga > o.x && y < o.y + o.h + folga && y + h + folga > o.y

/**
 * Each box in turn (the first ones keep their places, so give the oldest first and nothing that's being read jumps)
 * goes to the free height nearest the one it wants, over or under the boxes already placed, within [topo, base].
 * caixas: [{ x, y, w, h }] in px, top-left, changed in place.
 */
export function separarBaloes(caixas, { topo = 0, base = Infinity, folga = 8 } = {}) {
  const postas = []
  for (const c of caixas) {
    const dentro = (y) => Math.max(topo, Math.min(base - c.h, y))
    const candidatos = [c.y]
    for (const o of postas) candidatos.push(o.y - c.h - folga, o.y + o.h + folga)
    const livres = candidatos.map(dentro).filter((y) => !postas.some((o) => cobre(c.x, y, c.w, c.h, o, folga)))
    if (livres.length) c.y = livres.reduce((a, b) => (Math.abs(b - c.y) < Math.abs(a - c.y) ? b : a))
    postas.push(c)
  }
  return caixas
}

/**
 * Fills a balloon with a chat line: its text, and each Twitch emote as its picture where the IRC tag puts it ("25:0-4,
 * 12-16/1902:6-10", positions in code points; Luan, 2026-12-13: the emotes showed as their names in the Cinema), cut at
 * `max` characters with "…" (an emote counting as its name). `antes` goes first (a label, say).
 */
export function encherBalao(el, texto, emotes = "", { max = 140, antes = [] } = {}) {
  estiloDosEmotes()
  const chars = Array.from(String(texto ?? ""))
  const marcas = []
  for (const grupo of emotes ? String(emotes).split("/") : []) {
    const [id, faixas = ""] = grupo.split(":")
    for (const faixa of faixas.split(",")) {
      const [a, b] = faixa.split("-").map(Number)
      if (id && Number.isInteger(a) && Number.isInteger(b) && a <= b && b < chars.length) marcas.push({ id, a, b })
    }
  }
  marcas.sort((x, y) => x.a - y.a)
  const partes = [...antes]
  let usados = 0
  let em = 0
  let cortou = false
  const texto_ = (de, ate) => {
    if (ate <= de) return
    const pedaco = chars.slice(de, Math.min(ate, de + Math.max(0, max - usados)))
    if (pedaco.length < ate - de) cortou = true
    usados += pedaco.length
    if (pedaco.length) partes.push(pedaco.join(""))
  }
  for (const { id, a, b } of marcas) {
    if (a < em) continue
    texto_(em, a)
    if (usados >= max) {
      cortou = true
      em = chars.length
      break
    }
    const img = document.createElement("img")
    img.className = "emote"
    img.src = `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/default/dark/2.0`
    img.alt = chars.slice(a, b + 1).join("")
    partes.push(img)
    usados += b + 1 - a
    em = b + 1
  }
  texto_(em, chars.length)
  if (cortou) partes.push("…")
  el.replaceChildren(...partes)
  return el
}
let estilo = false
function estiloDosEmotes() {
  if (estilo) return
  estilo = true
  const s = document.createElement("style")
  s.textContent = ".balao img.emote { height: 1.6em; width: auto; vertical-align: middle; margin: -0.3em 0.05em; }"
  document.head.append(s)
}
