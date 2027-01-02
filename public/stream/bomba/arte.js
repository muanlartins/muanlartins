// The Bomba's drawings, flat and in two tones as the channel's toon, on a 2D canvas: the bomb, the puffs of smoke and
// the mushroom cloud. Everything is a function of the time, nothing is kept between frames.
import { suave, mola, acaso } from "./tempo.js"

export const NAVY = "#001447"
export const PAPEL = "#f4f5f7"
export const OURO = "#ffd23f"
const CORPO = "#3f5f52"
const CORPO2 = "#2c463d"
const AVISO = "#e03131"

function disco(g, x, y, r, cor) {
  g.fillStyle = cor
  g.beginPath()
  g.arc(x, y, Math.max(0, r), 0, Math.PI * 2)
  g.fill()
}
function forma(g, pts, cor) {
  g.fillStyle = cor
  g.beginPath()
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
  g.fill()
}

/** The bomb, nose down, its nose's tip at (0, 0), `h` px long; `luz` 0…1 its warning light. */
export function bomba(g, h, luz = 0) {
  const u = h / 100
  g.save()
  g.scale(u, u)
  g.lineJoin = "round"
  const contorno = () => {
    g.lineWidth = 3.4
    g.strokeStyle = NAVY
    g.stroke()
  }
  // the tail: the box of fins and its struts
  for (const [pts, cor] of [
    [[[-9, -66], [-29, -84], [-29, -101], [-9, -92]], CORPO2],
    [[[9, -66], [29, -84], [29, -101], [9, -92]], CORPO2],
    [[[-5, -68], [5, -68], [5, -103], [-5, -103]], CORPO],
  ]) {
    forma(g, pts, cor)
    contorno()
  }
  // the body: fat, the nose round
  const casco = () => {
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(20, -1, 31, -17, 31, -35)
    g.bezierCurveTo(31, -56, 18, -72, 9, -77)
    g.lineTo(-9, -77)
    g.bezierCurveTo(-18, -72, -31, -56, -31, -35)
    g.bezierCurveTo(-31, -17, -20, -1, 0, 0)
    g.closePath()
  }
  casco()
  g.fillStyle = CORPO
  g.fill()
  g.save()
  g.clip()
  g.fillStyle = CORPO2
  g.beginPath()
  g.ellipse(-17, -40, 34, 52, 0, 0, Math.PI * 2)
  g.rect(50, -120, -130, 140)
  g.fill("evenodd")
  // the yellow nose
  g.fillStyle = OURO
  g.fillRect(-40, -13, 80, 20)
  g.fillStyle = NAVY
  g.fillRect(-40, -15.5, 80, 2.8)
  // the shine
  g.fillStyle = "rgba(244,245,247,.5)"
  g.beginPath()
  g.ellipse(-19, -48, 3.2, 12, 0.22, 0, Math.PI * 2)
  g.fill()
  g.restore()
  casco()
  contorno()
  // the sign of radiation
  disco(g, 0, -40, 15.5, NAVY)
  disco(g, 0, -40, 13.4, OURO)
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3
    g.fillStyle = NAVY
    g.beginPath()
    g.arc(0, -40, 11, a - 0.52, a + 0.52)
    g.arc(0, -40, 4.4, a + 0.52, a - 0.52, true)
    g.fill()
  }
  disco(g, 0, -40, 2.5, NAVY)
  // the light over it
  disco(g, 0, -64, 4.6, NAVY)
  disco(g, 0, -64, 3, luz > 0.5 ? "#ff5a5a" : "#6b2230")
  if (luz > 0) {
    g.globalAlpha = luz * 0.45
    disco(g, 0, -64, 11, "#ff5a5a")
  }
  g.restore()
}

/** Puffs as one mass: every rim first, then every body, then every lit side, so none shows a seam. */
export function bolas(g, lista, { rim = null, borda = 5, dx = -0.2, dy = -0.24, parte = 0.68 } = {}) {
  if (rim) for (const b of lista) disco(g, b.x, b.y, b.r + borda, rim)
  for (const b of lista) disco(g, b.x, b.y, b.r, b.cor)
  for (const b of lista) if (b.luz) disco(g, b.x + b.r * (b.dx ?? dx), b.y + b.r * (b.dy ?? dy), b.r * parte, b.luz)
}

const mistura = (a, b, k) => {
  const n = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16)
  return `rgb(${[0, 1, 2].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * Math.min(1, Math.max(0, k)))).join(",")})`
}

const CHAO = 940
/** The whole screen's mushroom cloud (1920×1080), `s` seconds after the blast. */
export function cogumelo(g, s) {
  const X = 960
  const ceu = g.createLinearGradient(0, 0, 0, CHAO)
  ceu.addColorStop(0, "#1a0f3d")
  ceu.addColorStop(0.45, "#7d1f3f")
  ceu.addColorStop(0.8, "#ef6b2e")
  ceu.addColorStop(1, "#ffd97a")
  g.fillStyle = ceu
  g.fillRect(-60, -60, 2040, 1200)
  // rays and the glow behind the cloud
  const e = 1 - Math.exp(-s * 1.7)
  const topo = CHAO - 130 - 520 * e - 34 * s
  g.save()
  g.translate(X, topo + 60)
  g.rotate(s * 0.06)
  g.fillStyle = "rgba(255,217,122,.16)"
  for (let i = 0; i < 16; i++) {
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, 1700, (i * Math.PI) / 8, (i * Math.PI) / 8 + 0.19)
    g.fill()
  }
  g.restore()
  const brilho = g.createRadialGradient(X, topo + 120, 60, X, topo + 120, 900)
  brilho.addColorStop(0, "rgba(255,236,170,.95)")
  brilho.addColorStop(0.35, "rgba(255,176,60,.5)")
  brilho.addColorStop(1, "rgba(255,120,40,0)")
  g.fillStyle = brilho
  g.fillRect(0, 0, 1920, 1080)

  // the blast's ring through the sky
  const anel = s * 1500
  g.strokeStyle = `rgba(255,247,222,${Math.max(0, 0.9 - s * 0.55)})`
  g.lineWidth = 26 + s * 20
  g.beginPath()
  g.ellipse(X, CHAO - 40, anel, anel * 0.42, 0, Math.PI, Math.PI * 2)
  g.stroke()

  const Rx = 130 + 350 * e + 26 * s
  const frio = suave(s, 0.5, 2.8)
  const fogo = mistura("#fff0b8", "#ff9a3a", frio)
  const fogo2 = mistura("#ffc247", "#c93a2b", frio)
  const fumo = mistura("#ffb04a", "#5c2c48", frio)
  const fumoLuz = mistura("#ffe08c", "#a14a52", frio)
  const RIM = "#2a0d33"

  // the stem, its smoke climbing
  const tronco = []
  const altura = CHAO - topo
  for (let i = 0; i < 44; i++) {
    const v = (acaso(i) + s * 0.42) % 1
    const larg = 62 + 46 * e + 150 * (1 - v) ** 5 + 70 * v ** 4
    const lado = acaso(i + 90) * 2 - 1
    tronco.push({ x: X + lado * larg, y: CHAO - 10 - v * altura, r: (38 + 30 * acaso(i + 50)) * (0.55 + 0.45 * e), cor: Math.abs(lado) < 0.5 ? fogo2 : fumo, luz: Math.abs(lado) < 0.5 ? fogo : fumoLuz })
  }
  // the ground's skirt, running outwards
  const saia = []
  const corre = 1 - Math.exp(-s * 1.1)
  for (let i = 0; i < 46; i++) {
    const lado = i % 2 ? 1 : -1
    const q = acaso(i + 200)
    saia.push({ x: X + lado * (70 + q * (160 + 860 * corre)), y: CHAO + 14 - 46 * (1 - q) * e - 16 * acaso(i), r: (34 + 46 * (1 - q) + 20 * acaso(i + 9)) * (0.5 + 0.5 * corre), cor: mistura("#ffb04a", "#6e3148", frio * 0.9), luz: mistura("#ffe6a3", "#d9694a", frio * 0.9) })
  }
  // the cap: a ring of smoke turning in on itself, lit from under, and its dome
  const chapeu = []
  const Rt = Rx * 0.62
  const rt = Rx * 0.42
  for (let i = 0; i < 120; i++) {
    const phi = (i * 2.39996) % (Math.PI * 2)
    const th = acaso(i + 300) * Math.PI * 2 + s * 1.9
    const fora = Rt + rt * Math.cos(th)
    const z = Math.sin(phi) * fora
    const alto = Math.sin(th)
    chapeu.push({ x: X + Math.cos(phi) * fora, y: topo - alto * rt * 0.78 + z * 0.16, z, r: Rx * (0.15 + 0.07 * acaso(i + 7)), cor: alto < -0.25 ? fogo2 : fumo, luz: alto < -0.25 ? fogo : fumoLuz, dy: alto < -0.25 ? 0.2 : -0.24 })
  }
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.08 + 0.84 * acaso(i + 500))
    const q = Math.sqrt(acaso(i + 540))
    chapeu.push({ x: X + Math.cos(a) * Rx * 0.72 * q, y: topo - Math.sin(a) * Rx * 0.5 * q - 12 * Math.sin(s * 2 + i), z: 60 + i, r: Rx * (0.19 + 0.07 * acaso(i + 560)), cor: fumo, luz: fumoLuz })
  }
  chapeu.sort((a, b) => a.z - b.z)

  bolas(g, tronco, { rim: RIM })
  // the ring of cloud round the stem: its back was behind it, the front crosses it
  const aro = suave(s, 0.5, 1.2)
  if (aro > 0) {
    g.strokeStyle = `rgba(255,240,205,${0.85 * aro * (1 - suave(s, 2, 3))})`
    g.lineWidth = 20
    g.beginPath()
    g.ellipse(X, topo + altura * 0.42, 150 + 210 * aro, 34 + 26 * aro, 0, -0.35, Math.PI + 0.35)
    g.stroke()
  }
  bolas(g, chapeu, { rim: RIM, borda: 6 })
  bolas(g, saia, { rim: RIM })

  // the ground, and his arena against the light: the stadium's towers and a goal
  g.fillStyle = "#160a2c"
  g.beginPath()
  g.moveTo(-60, CHAO + 22)
  g.quadraticCurveTo(X, CHAO - 6, 1980, CHAO + 22)
  g.lineTo(1980, 1140)
  g.lineTo(-60, 1140)
  g.fill()
  for (const lado of [-1, 1]) {
    const torre = (x, h) => {
      const b = X + lado * x
      const cai = lado * suave(s, 0.35 + x / 2400, 1.5 + x / 2400) * 0.5
      g.save()
      g.translate(b, CHAO + 30)
      g.rotate(cai)
      g.fillRect(-7, -h, 14, h)
      g.fillRect(-52, -h - 44, 104, 50)
      g.restore()
    }
    torre(610, 250)
    torre(820, 330)
  }
  // what the blast throws: a ball, seats, a cone, all in shadow
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.12 + 0.76 * acaso(i + 700))
    const v = 620 + 760 * acaso(i + 730)
    const x = X + Math.cos(a) * v * s * 1.1
    const y = CHAO - 60 - Math.sin(a) * v * s + 520 * s * s
    if (y > CHAO + 30 || s < 0.25) continue
    g.save()
    g.translate(x, y)
    g.rotate(s * (4 + 6 * acaso(i + 3)) * (i % 2 ? 1 : -1))
    const r = 10 + 20 * acaso(i + 760)
    if (i % 5 === 0) disco(g, 0, 0, r, "#160a2c")
    else if (i % 5 === 1) forma(g, [[0, -r], [r * 0.8, r], [-r * 0.8, r]], "#160a2c")
    else forma(g, [[-r, -r], [-r * 0.6, -r], [-r * 0.6, 0], [r, 0], [r, r * 0.4], [-r, r * 0.4]], "#160a2c")
    g.restore()
  }
}

/** The smoke over the whole screen: `k` 0…1 how closed; `s` its seconds, `sai` while it goes (the puffs drift out). */
export function cortinaDeFumaca(g, k, s, sai) {
  const lista = []
  for (let i = 0; i < 96; i++) {
    const c = i % 12
    const l = Math.floor(i / 12)
    const x = (c + 0.5 + (acaso(i) - 0.5) * 0.8) * 160
    const y = (l + 0.5 + (acaso(i + 40) - 0.5) * 0.8) * 135
    // closing it comes up from the ground; opening it goes from the middle out
    const longe = Math.hypot((x - 960) / 960, (y - 540) / 540) / 1.42
    const ordem = sai ? 1 - longe : 1 - y / 1080
    const q = Math.min(1, Math.max(0, k * 1.9 - ordem * 0.9))
    if (q <= 0) continue
    const fora = sai ? (1 - q) * 260 : 0
    const a = Math.atan2(y - 540, x - 960)
    lista.push({ x: x + Math.cos(a) * fora + Math.sin(s * 1.3 + i) * 14, y: y + Math.sin(a) * fora + (sai ? 0 : (1 - q) * 240), r: (150 + 70 * acaso(i + 15)) * mola(q, 0, 1), cor: acaso(i + 77) < 0.7 ? "#2b2a38" : "#353345", luz: acaso(i + 77) < 0.7 ? "#3a3849" : "#47455a", z: acaso(i + 120) })
  }
  lista.sort((a, b) => a.z - b.z)
  bolas(g, lista, { rim: "#1c1b27", borda: 6, parte: 0.6 })
}

/** A thread of smoke off something burnt, from (x, y) up: it sways, widens and thins out to nothing. */
export function fio(g, x, y, alto, larg, t, fase = 0, forca = 1) {
  const cor = g.createLinearGradient(0, y, 0, y - alto)
  cor.addColorStop(0, "rgba(150,151,164,0)")
  cor.addColorStop(0.12, `rgba(150,151,164,${0.85 * forca})`)
  cor.addColorStop(0.5, `rgba(172,173,185,${0.5 * forca})`)
  cor.addColorStop(1, "rgba(190,191,202,0)")
  const meio = (v) => x + (Math.sin(v * 7 - t / 330 + fase) * 0.9 + Math.sin(v * 12 - t / 210 + fase * 2) * 0.35) * larg * (0.25 + 1.5 * v)
  const grossa = (v) => larg * (0.22 + 0.75 * v) * (1 + 0.35 * Math.sin(v * 9 - t / 260 + fase))
  g.fillStyle = cor
  g.beginPath()
  for (let i = 0; i <= 20; i++) g.lineTo(meio(i / 20) - grossa(i / 20), y - (i / 20) * alto)
  for (let i = 20; i >= 0; i--) g.lineTo(meio(i / 20) + grossa(i / 20), y - (i / 20) * alto)
  g.fill()
}
