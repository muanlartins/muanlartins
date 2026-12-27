// The channel's money, for the Pix's rain (chuva.html, 2026-12-11; Luan: "dinheiro chovendo / personagem fazendo chover
// dinheiro no PIX"): a note of our own, never a copy of a real one (no Banco Central design, no real value), in the
// identity's geometry: a green note cut at 45° on two opposite corners like every plate of the live, the lattice
// engraved over it, "R$" and the channel's Σ; its back a darker green. A gold coin with the Σ, and December's snowflake.
//
// Drawn once per page on canvases (`nota`, `moeda`, `floco`), which the rain draws as sprites and the 3D stack in the
// character's hand (emotes.js's `chuva`) uses as a texture. Nothing here runs at import: Node imports kit.js too.

const VERDE = "#1f8a5b"
const VERDE_CLARO = "#38b27a"
const VERDE_ESCURO = "#145c3d"
const TINTA = "#f4f5f7" // the live's Branco
const OURO = "#ffd166"

let cache = null

function cortado(g, w, h, c) {
  g.beginPath()
  g.moveTo(c, 0)
  g.lineTo(w, 0)
  g.lineTo(w, h - c)
  g.lineTo(w - c, h)
  g.lineTo(0, h)
  g.lineTo(0, c)
  g.closePath()
}

/** One side of the note on a W×H canvas (2.13:1, as a real note's proportions). */
function lado(costas) {
  const W = 256, H = 120, C = 18
  const c = document.createElement("canvas")
  c.width = W
  c.height = H
  const g = c.getContext("2d")
  cortado(g, W, H, C)
  const fundo = g.createLinearGradient(0, 0, W, H)
  fundo.addColorStop(0, costas ? VERDE_ESCURO : VERDE)
  fundo.addColorStop(1, costas ? "#0f4a31" : VERDE_CLARO)
  g.fillStyle = fundo
  g.fill()
  g.save()
  g.clip()
  // the lattice, engraved
  g.strokeStyle = costas ? "rgb(244 245 247 / 0.10)" : "rgb(244 245 247 / 0.16)"
  g.lineWidth = 1.2
  for (let x = -H; x < W + H; x += 14) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke()
    g.beginPath(); g.moveTo(x + H, 0); g.lineTo(x, H); g.stroke()
  }
  g.restore()
  // the frame inside, cut like the note
  g.save()
  g.translate(8, 8)
  cortado(g, W - 16, H - 16, C - 6)
  g.strokeStyle = "rgb(244 245 247 / 0.7)"
  g.lineWidth = 3
  g.stroke()
  g.restore()
  g.fillStyle = TINTA
  g.textBaseline = "middle"
  if (costas) {
    g.font = "700 64px 'Space Grotesk', system-ui, sans-serif"
    g.textAlign = "center"
    g.globalAlpha = 0.85
    g.fillText("Σ", W / 2, H / 2 + 3)
  } else {
    g.font = "700 40px 'Space Grotesk', system-ui, sans-serif"
    g.textAlign = "left"
    g.fillText("R$", 22, H / 2 + 2)
    // the Σ in a paper medallion, the note's portrait
    g.beginPath()
    g.arc(W - 62, H / 2, 33, 0, Math.PI * 2)
    g.fillStyle = TINTA
    g.fill()
    g.fillStyle = VERDE_ESCURO
    g.font = "700 44px 'Space Grotesk', system-ui, sans-serif"
    g.textAlign = "center"
    g.fillText("Σ", W - 62, H / 2 + 3)
    // the two streaks of the identity, across its middle
    g.fillStyle = TINTA
    g.globalAlpha = 0.9
    g.fillRect(92, H / 2 - 9, 64, 5)
    g.fillStyle = "#85a7ff"
    g.fillRect(100, H / 2 + 4, 56, 5)
  }
  g.globalAlpha = 1
  return c
}

function fazerMoeda() {
  const R = 40, c = document.createElement("canvas")
  c.width = c.height = R * 2
  const g = c.getContext("2d")
  const brilho = g.createRadialGradient(R * 0.7, R * 0.6, 4, R, R, R)
  brilho.addColorStop(0, "#fff1c4")
  brilho.addColorStop(0.55, OURO)
  brilho.addColorStop(1, "#c9902a")
  g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2); g.fillStyle = brilho; g.fill()
  g.beginPath(); g.arc(R, R, R - 7, 0, Math.PI * 2); g.strokeStyle = "rgb(150 100 20 / 0.55)"; g.lineWidth = 3; g.stroke()
  g.fillStyle = "#9a6a17"
  g.font = "700 40px 'Space Grotesk', system-ui, sans-serif"
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText("Σ", R, R + 2)
  return c
}

function fazerFloco() {
  const R = 32, c = document.createElement("canvas")
  c.width = c.height = R * 2
  const g = c.getContext("2d")
  g.translate(R, R)
  g.strokeStyle = TINTA
  g.lineCap = "round"
  g.lineWidth = 4
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3)
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R + 4); g.stroke()
    g.beginPath(); g.moveTo(0, -R * 0.55); g.lineTo(-9, -R * 0.75); g.moveTo(0, -R * 0.55); g.lineTo(9, -R * 0.75); g.stroke()
  }
  return c
}

/** The art, drawn once: { frente, costas } of the note, the coin and the snowflake (canvases). */
export function dinheiro() {
  cache ??= { frente: lado(false), costas: lado(true), moeda: fazerMoeda(), floco: fazerFloco() }
  return cache
}

/** The note's front and back side by side on one canvas (the 3D notes' texture: u 0–0.5 front, 0.5–1 back). */
let folha = null
export function folhaDaNota() {
  if (folha) return folha
  const { frente, costas } = dinheiro()
  folha = document.createElement("canvas")
  folha.width = frente.width * 2
  folha.height = frente.height
  const g = folha.getContext("2d")
  g.drawImage(frente, 0, 0)
  g.drawImage(costas, frente.width, 0)
  return folha
}
