// The VIP box's own things (Luan, 2027-01-01: "amenidades específicas de camarote", "chegar de helicóptero, ter bebidas
// premiadas"): how whoever wins a seat arrives (CHEGADAS, chosen on /perfil as `chegada`), the security guard at its
// rope, the waiter with the silver tray, their drinks, the bottle and the gold opera glasses. Only what's drawn and who
// they are: who does what, and when, is arquibancada3d.js's ("O camarote"). Units as in arquibancada-vida.js.
import { codigoDe } from "./torcedor3d/receita.js"

const NAVY = "#001447"
const KLEIN = "#002fa7"
const PAPEL = "#f4f5f7"
const OURO = "#ffd166"
const OURO_ESCURO = "#a8741a"
const PRATA = "#d5dbe6"

/** The ways in. The first is whoever never chose's. */
export const CHEGADAS = ["helicoptero", "limusine", "tapete", "paraquedas"]
export const chegadaDe = (v) => (CHEGADAS.includes(v) ? v : CHEGADAS[0])

/** What the waiter brings, all without alcohol ("coquetel" and the rest are items of desenharItem). */
export const ITENS_VIP = {
  garcom: { nome: "Camarote", jeito: "bebe", grito: ["Com licença!", "Serviço do camarote!", "Por conta da casa!"], cor: PRATA },
  coquetel: { nome: "Coquetel", jeito: "bebe" },
  fumegante: { nome: "Drink fumegante", jeito: "bebe" },
  taca: { nome: "Espumante sem álcool", jeito: "bebe" },
}
export const BEBIDAS_VIP = ["coquetel", "fumegante", "taca"]
export const CORES_VIP = { coquetel: ["#ff7a59", OURO, PAPEL], fumegante: ["#7b4dff", "#c9b8ff", PAPEL], taca: ["#ffe9a8", OURO, PAPEL] }

const corpo = (feminino, forte) => ({ feminino, forte, cheinho: 0, altura: 1, cabeca: 1, barriga: 0, quadril: 0, pernas: 0, compacto: 0 })
const rosto = (olhos, boca, marcas = []) => ({ olhos, iris: "simples", sobrancelha: "reta", cilios: "nenhum", nariz: "ponto", boca, marcas, corOlhos: "#3b2a20", corSobrancelha: "#17181d", olhosTam: 0, narizTam: 0, queixo: 0, bochecha: 0 })
/** The guard (dark suit; the shades and the earpiece are drawn over the picture) and the waiter. */
export const SEGURANCA = codigoDe({
  v: 1, pele: "#8d5a3a", corpo: corpo(0, 1), rosto: rosto("sereno", "reta"),
  pecas: {
    cabelo: { id: "cabelo-curto", cores: ["#17181d", "#17181d"] }, cima: { id: "paleto-com-colete", cores: ["#1b1f2c", PAPEL, "#1b1f2c"] },
    baixo: { id: "calca", cores: ["#1b1f2c", "#1b1f2c"] }, pes: { id: "tenis", cores: ["#1b1f2c", "#1b1f2c"] },
  },
  livre: [],
})
export const GARCOM = codigoDe({
  v: 1, pele: "#efc3a0", corpo: corpo(0.2, 0.2), rosto: rosto("sereno", "sorriso"),
  pecas: {
    cabelo: { id: "cabelo-curto", cores: ["#5b3a22", "#5b3a22"] }, cima: { id: "camisa-com-colete", cores: [PAPEL, "#1b1f2c", OURO] },
    baixo: { id: "calca", cores: ["#1b1f2c", "#1b1f2c"] }, pes: { id: "tenis", cores: ["#1b1f2c", "#1b1f2c"] },
  },
  livre: [],
})

function poli(g, pts, cor, traco = 0) {
  g.beginPath()
  for (const [x, y] of pts) g.lineTo(x, y)
  g.closePath()
  g.fillStyle = cor
  g.fill()
  if (!traco) return
  g.lineWidth = traco
  g.lineJoin = "round"
  g.strokeStyle = NAVY
  g.stroke()
}
function bola(g, x, y, r, cor, traco = 0) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = cor
  g.fill()
  if (!traco) return
  g.lineWidth = traco
  g.strokeStyle = NAVY
  g.stroke()
}

/** A VIP item at the origin of an already scaled canvas (desenharItem's: about ±1); false when it isn't one. */
export function desenharItemVip(g, item, mordido = 0) {
  if (item === "coquetel") {
    // a wide glass, its drink two-coloured, a slice and a paper umbrella
    poli(g, [[-0.07, 0.3], [0.07, 0.3], [0.07, 1.05], [-0.07, 1.05]], PAPEL, 0.08)
    poli(g, [[-0.5, 1.02], [0.5, 1.02], [0.42, 1.16], [-0.42, 1.16]], PAPEL, 0.08)
    poli(g, [[-0.95, -0.6], [0.95, -0.6], [0, 0.45]], "rgba(244,245,247,.75)", 0.09)
    const y = -0.42 + 0.6 * mordido
    const l = (yy) => (0.95 * (0.45 - yy)) / 1.05 - 0.09
    poli(g, [[-l(y), y], [l(y), y], [0, 0.34]], "#ff7a59")
    if (mordido < 0.5) poli(g, [[-l(0), 0], [l(0), 0], [0, 0.34]], OURO)
    bola(g, 0.82, -0.68, 0.3, "#b9d64a", 0.07)
    g.lineWidth = 0.08
    g.strokeStyle = "#7a4f2e"
    g.beginPath()
    g.moveTo(-0.1, -0.1)
    g.lineTo(-0.55, -1.35)
    g.stroke()
    poli(g, [[-1.25, -1.05], [-0.95, -1.5], [-0.5, -1.62], [-0.02, -1.42], [0.12, -1.18]], "#ff5c9a", 0.07)
    poli(g, [[-0.95, -1.12], [-0.72, -1.55], [-0.5, -1.62], [-0.3, -1.52], [-0.28, -1.18]], PAPEL)
    return true
  }
  if (item === "fumegante") {
    // a round tumbler, violet, with its mist falling over the rim (it drifts on the clock)
    poli(g, [[-0.7, -0.45], [0.7, -0.45], [0.55, 1.05], [-0.55, 1.05]], "rgba(244,245,247,.7)", 0.09)
    const y = -0.2 + 0.9 * mordido
    poli(g, [[-0.6, y], [0.6, y], [0.47, 0.95], [-0.47, 0.95]], "#7b4dff")
    poli(g, [[-0.35, 0.1], [0.1, 0.1], [0.1, 0.5], [-0.35, 0.5]], "rgba(255,255,255,.45)")
    const t = performance.now() / 900
    for (let i = 0; i < 6; i++) {
      const f = (t + i / 6) % 1
      const lado = i % 2 ? 1 : -1
      g.globalAlpha = 0.75 * (1 - f)
      bola(g, lado * (0.15 + 0.85 * f) + 0.1 * Math.sin(i * 9), -0.6 - 0.5 * Math.sin(Math.PI * f) + 0.5 * f, 0.2 + 0.24 * f, "#e6ddff")
    }
    g.globalAlpha = 1
    return true
  }
  if (item === "taca") {
    poli(g, [[-0.06, 0.45], [0.06, 0.45], [0.06, 1.1], [-0.06, 1.1]], PAPEL, 0.08)
    poli(g, [[-0.42, 1.06], [0.42, 1.06], [0.36, 1.2], [-0.36, 1.2]], PAPEL, 0.08)
    poli(g, [[-0.38, -1.1], [0.38, -1.1], [0.3, 0.2], [0.08, 0.5], [-0.08, 0.5], [-0.3, 0.2]], "rgba(244,245,247,.75)", 0.09)
    const y = -0.85 + 1.0 * mordido
    poli(g, [[-0.31, y], [0.31, y], [0.24, 0.18], [0.05, 0.42], [-0.05, 0.42], [-0.24, 0.18]], "#ffdf7e")
    const t = performance.now() / 700
    for (let i = 0; i < 4; i++) {
      const f = (t + i / 4) % 1
      const yy = 0.25 - (0.25 - y) * f
      bola(g, 0.12 * Math.sin(i * 5 + f * 4), yy, 0.045, PAPEL)
    }
    return true
  }
  if (item === "garrafa") {
    poli(g, [[-0.42, 1.25], [0.42, 1.25], [0.42, -0.15], [0.15, -0.75], [0.15, -1.45], [-0.15, -1.45], [-0.15, -0.75], [-0.42, -0.15]], "#1f6b45", 0.1)
    poli(g, [[-0.17, -0.8], [0.17, -0.8], [0.17, -1.47], [-0.17, -1.47]], OURO, 0.06)
    poli(g, [[-0.42, 0.15], [0.42, 0.15], [0.42, 0.85], [-0.42, 0.85]], PAPEL, 0.05)
    poli(g, [[0, 0.28], [0.18, 0.5], [0, 0.72], [-0.18, 0.5]], KLEIN)
    poli(g, [[-0.33, -0.05], [-0.22, -0.2], [-0.22, 0.12], [-0.33, 0.12]], "rgba(255,255,255,.55)")
    return true
  }
  return false
}

/** The gold opera glasses over somebody's eyes. (x, y): between the eyes; u: px a unit; a glint crosses now and then. */
export function desenharBinoculo(g, x, y, u, agora) {
  g.save()
  g.translate(x, y)
  g.scale(u, u)
  poli(g, [[-0.25, -0.14], [0.25, -0.14], [0.25, 0.12], [-0.25, 0.12]], OURO_ESCURO, 0.07)
  for (const s of [-1, 1]) {
    poli(g, [[s * 0.1, -0.3], [s * 0.72, -0.38], [s * 0.72, 0.38], [s * 0.1, 0.3]], OURO, 0.08)
    bola(g, s * 0.44, 0, 0.44, OURO, 0.08)
    bola(g, s * 0.44, 0, 0.31, "#16306e", 0.05)
    poli(g, [[s * 0.44 - 0.2, 0.02], [s * 0.44 - 0.02, -0.2], [s * 0.44 + 0.08, -0.2], [s * 0.44 - 0.14, 0.1]], "rgba(255,255,255,.75)")
  }
  const b = (agora % 2600) / 500
  if (b < 1) {
    const r = 0.5 * Math.sin(Math.PI * b)
    poli(g, [[0.62, -0.35 - r], [0.62 + r * 0.18, -0.35 - r * 0.18], [0.62 + r, -0.35], [0.62 + r * 0.18, -0.35 + r * 0.18], [0.62, -0.35 + r], [0.62 - r * 0.18, -0.35 + r * 0.18], [0.62 - r, -0.35], [0.62 - r * 0.18, -0.35 - r * 0.18]], "#fff")
  }
  g.restore()
}

/** The guard's shades and earpiece. (x, y): between the eyes, `lado` -1..1 how far the head is turned. */
export function desenharOculosEscuros(g, x, y, u, lado = 0) {
  g.save()
  g.translate(x + lado * 0.3 * u, y)
  g.scale(u * (1 - 0.18 * Math.abs(lado)), u)
  poli(g, [[-1.15, -0.16], [1.15, -0.16], [1.15, -0.04], [-1.15, -0.04]], "#0c0f18")
  for (const s of [-1, 1]) {
    poli(g, [[s * 0.1, -0.24], [s * 0.94, -0.24], [s * 0.88, 0.2], [s * 0.68, 0.32], [s * 0.3, 0.3], [s * 0.14, 0.12]], "#0c0f18", 0.06)
    poli(g, [[s * 0.52 - 0.26, -0.12], [s * 0.52 - 0.06, -0.12], [s * 0.52 - 0.22, 0.14], [s * 0.52 - 0.3, 0.1]], "rgba(133,167,255,.6)")
  }
  g.restore()
}

/** The waiter's silver tray, held level: (x, y) its top middle. */
export function desenharBandejaDePrata(g, x, y, u, item) {
  BEBIDAS_VIP.forEach((b, i) => item(b, x + (i - 1) * 1.15 * u, y - u * 0.62, u * 0.95))
  g.beginPath()
  g.ellipse(x, y + 0.1 * u, 2.1 * u, 0.34 * u, 0, 0, Math.PI * 2)
  g.fillStyle = PRATA
  g.fill()
  g.lineWidth = Math.max(1.5, u * 0.1)
  g.strokeStyle = NAVY
  g.stroke()
  g.beginPath()
  g.ellipse(x, y + 0.04 * u, 1.75 * u, 0.2 * u, 0, Math.PI * 1.05, Math.PI * 1.6)
  g.strokeStyle = "#fff"
  g.stroke()
}

/** "Reservado" on a seat whose owner is on the way. */
export function desenharReservado(g, x, y) {
  g.save()
  g.font = '700 12px "Space Grotesk", sans-serif'
  const w = g.measureText("RESERVADO").width + 16
  const caixa = (d) => [[x - w / 2 + 5 - d, y - 10 - d], [x + w / 2 + d, y - 10 - d], [x + w / 2 + d, y + 5 + d], [x + w / 2 - 5 + d, y + 10 + d], [x - w / 2 - d, y + 10 + d], [x - w / 2 - d, y - 5 - d]]
  poli(g, caixa(1.5), OURO)
  poli(g, caixa(0), NAVY)
  g.fillStyle = OURO
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText("RESERVADO", x, y + 1)
  g.restore()
}

// --- The vehicles (scripts/camarote/veiculos.py renders them, all facing the screen's left) -------------------------
// `w`: how wide each shows; the points are fractions of its picture: the helicopter's door, the limousine's sunroof, and
// where the parachute's lines meet.
export const VEICULOS = {
  helicoptero: { quadros: ["heli-0", "heli-1", "heli-2", "heli-3"], w: 310, prop: 400 / 760, ponto: [0.484, 0.72] },
  limusine: { quadros: ["limo-0", "limo-1", "limo-2"], w: 470, prop: 260 / 1040, ponto: [0.551, 0.075], roda: 21 },
  paraquedas: { quadros: ["paraquedas"], w: 190, prop: 1, ponto: [0.5, 0.965] },
}
const imagens = new Map()
function imagem(nome) {
  let i = imagens.get(nome)
  if (!i) {
    i = new Image()
    i.src = new URL(`./camarote/${nome}.webp`, import.meta.url).href
    imagens.set(nome, i)
  }
  return i
}
/** Its pictures asked for; true once they're all in (the carpet has none). */
export const veiculoPronto = (tipo) => (VEICULOS[tipo]?.quadros ?? []).map(imagem).every((i) => i.complete && i.naturalWidth)
/** The vehicle with its `ponto` at (x, y). */
export function desenharVeiculo(g, tipo, x, y, { quadro = 0, rot = 0, escala = 1, achata = 1, alpha = 1 } = {}) {
  const v = VEICULOS[tipo]
  const img = imagem(v.quadros[((quadro % v.quadros.length) + v.quadros.length) % v.quadros.length])
  if (!img.naturalWidth) return
  const w = v.w * escala
  const h = w * v.prop
  g.save()
  g.globalAlpha *= alpha
  g.translate(x, y)
  g.rotate(rot)
  g.scale(1, achata)
  g.imageSmoothingQuality = "high"
  g.drawImage(img, -w * v.ponto[0], -h * v.ponto[1], w, h)
  g.restore()
}

/** A press camera's flash. `t` 0..1. */
export function desenharFlash(g, x, y, t) {
  const r = 26 * Math.sin(Math.PI * Math.min(1, t * 1.4))
  if (r <= 0) return
  const luz = g.createRadialGradient(x, y, 0, x, y, r * 1.6)
  luz.addColorStop(0, "rgba(255,255,255,.9)")
  luz.addColorStop(1, "rgba(255,255,255,0)")
  g.fillStyle = luz
  g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4)
  poli(g, [[x, y - r], [x + r * 0.14, y - r * 0.14], [x + r, y], [x + r * 0.14, y + r * 0.14], [x, y + r], [x - r * 0.14, y + r * 0.14], [x - r, y], [x - r * 0.14, y - r * 0.14]], "#fff")
}
