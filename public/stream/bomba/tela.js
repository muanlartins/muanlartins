// The Bomba on the whole screen (see tempo.js): chuva.html, the source on top of every scene, loads this when the dock
// drops one. Its canvas is made for it and taken away after, so between bombs it costs nothing.
//
//   tocar({ id, desde, caixa }, { ctx, saida })   ctx/saida: the page's audio
//   parar()
import { T, suave, acaso } from "./tempo.js"
import { bomba, cogumelo, cortinaDeFumaca, NAVY, PAPEL, OURO } from "./arte.js"
import { tocarBomba } from "./som.js"

const W = 1920
const H = 1080
const FONTE = '"Space Grotesk", sans-serif'
let atual = null

export function parar() {
  if (!atual) return
  atual.som?.parar()
  cancelAnimationFrame(atual.quadro)
  atual.tela.remove()
  atual = null
}

export function tocar(pedido, audio) {
  parar()
  if (Date.now() - pedido.desde > T.fim) return
  const tela = document.createElement("canvas")
  tela.width = W
  tela.height = H
  tela.style.cssText = `position:absolute;inset:0;width:${W}px;height:${H}px;pointer-events:none`
  document.querySelector(".stage").append(tela)
  const a = (atual = { tela, g: tela.getContext("2d"), caixa: pedido.caixa ?? { x: 660, y: 300, w: 600, h: 480 }, quadro: 0, som: null })
  if (audio) {
    audio.ctx.resume()
    a.som = tocarBomba(audio.ctx, audio.saida, audio.ctx.currentTime + (pedido.desde - Date.now()) / 1000)
  }
  const passo = () => {
    if (atual !== a) return
    const t = Date.now() - pedido.desde
    if (t > T.fim) return parar()
    a.g.clearRect(0, 0, W, H)
    desenhar(a.g, t, a.caixa)
    a.quadro = requestAnimationFrame(passo)
  }
  passo()
}

export function desenhar(g, t, caixa) {
  if (t < 0) return
  if (t < T.explode) alerta(g, t)
  if (t >= T.cai && t < T.explode) queda(g, t, caixa)
  if (t >= T.explode + 100 && t < T.corte) {
    const s = (t - T.explode) / 1000
    const treme = 26 * Math.exp(-s * 2)
    g.save()
    g.translate(Math.sin(t / 21) * treme, Math.cos(t / 17) * treme)
    cogumelo(g, s)
    g.restore()
  }
  if (t >= T.fumaca && t < T.abre + 1100) {
    const sai = t > T.abre
    cortinaDeFumaca(g, sai ? 1 - suave(t, T.abre, T.abre + 1100) : suave(t, T.fumaca, T.corte - 60), t / 1000, sai)
  }
  // One flash, up fast and down slow, never a second one (whoever is sensitive to flashing lights).
  const claro = t < T.explode ? 0 : Math.min(1, (t - T.explode) / 110) * (1 - suave(t, T.explode + 260, T.explode + 1300))
  if (claro > 0) {
    g.fillStyle = `rgba(255,246,222,${claro})`
    g.fillRect(0, 0, W, H)
  }
  if (t > T.abre) cinzas(g, t)
}

// The warning: a red glow breathing at the edges (a slow swell, no blinking), the striped band along the top, its words.
function alerta(g, t) {
  const k = suave(t, 0, 350) * (1 - suave(t, T.explode - 90, T.explode))
  const pulsa = 0.5 - 0.5 * Math.cos((t / 1500) * Math.PI * 2)
  const some = t > T.toca ? 0.35 : 1
  const v = g.createRadialGradient(W / 2, H / 2, 520, W / 2, H / 2, 1120)
  v.addColorStop(0, "rgba(224,49,49,0)")
  v.addColorStop(1, `rgba(224,49,49,${k * some * (0.3 + 0.5 * pulsa)})`)
  g.fillStyle = v
  g.fillRect(0, 0, W, H)
  const y = -96 + 96 * suave(t, 100, 520) - 110 * suave(t, T.toca - 500, T.toca - 150)
  if (y <= -96) return
  g.save()
  g.fillStyle = OURO
  g.fillRect(0, y, W, 64)
  g.beginPath()
  g.rect(0, y, W, 64)
  g.clip()
  g.fillStyle = NAVY
  for (let x = -120 + ((t * 0.07) % 96); x < W + 120; x += 96) {
    g.beginPath()
    g.moveTo(x, y + 64)
    g.lineTo(x + 64, y)
    g.lineTo(x + 112, y)
    g.lineTo(x + 48, y + 64)
    g.fill()
  }
  g.restore()
  // the plate, cut at two corners as the overlays'
  g.fillStyle = NAVY
  const L = 560
  g.beginPath()
  for (const [x, yy] of [[960 - L / 2 + 20, y], [960 + L / 2, y], [960 + L / 2, y + 74], [960 + L / 2 - 20, y + 94], [960 - L / 2, y + 94], [960 - L / 2, y + 20]]) g.lineTo(x, yy)
  g.fill()
  g.fillStyle = "#ff5a5a"
  g.fillRect(960 - L / 2 + 20, y, L - 20, 4)
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillStyle = PAPEL
  g.font = `700 46px ${FONTE}`
  g.fillText("ALERTA NUCLEAR", 960, y + 51)
}

/** Where the bomb stops: its nose on the top of his head, and how long it is. */
function alvo(c) {
  const y = Math.max(190, c.y + c.h * 0.31)
  // (never longer than the room over it, so its tail stays on the screen)
  return { x: c.x + c.w / 2, y, h: Math.min(330, Math.max(190, c.h * 0.62), y * 0.97) }
}
function queda(g, t, caixa) {
  const p = alvo(caixa)
  const u = Math.min(1, (t - T.cai) / (T.toca - T.cai))
  // the mark on him, closing as it comes
  if (u < 1) {
    const r = p.h * (1.15 - 0.72 * u)
    g.save()
    g.translate(p.x, p.y + p.h * 0.28)
    g.rotate(u * 1.6)
    g.globalAlpha = suave(u, 0, 0.15)
    for (const [cor, larg] of [[NAVY, 13], ["#ff5a5a", 7]]) {
      g.strokeStyle = cor
      g.lineWidth = larg
      for (let i = 0; i < 4; i++) {
        g.beginPath()
        g.arc(0, 0, r, i * (Math.PI / 2) + 0.22, (i + 1) * (Math.PI / 2) - 0.22)
        g.stroke()
        g.beginPath()
        g.moveTo(Math.cos((i * Math.PI) / 2) * r * 0.78, Math.sin((i * Math.PI) / 2) * r * 0.78)
        g.lineTo(Math.cos((i * Math.PI) / 2) * r * 1.2, Math.sin((i * Math.PI) / 2) * r * 1.2)
        g.stroke()
      }
    }
    g.restore()
  }
  const depois = (t - T.toca) / 1000
  let y = -40 + (p.y + 40) * u * u
  let gira = Math.sin(t / 150) * 0.07 * (1 - u)
  let sx = 1 - 0.06 * u
  let sy = 1 + 0.1 * u
  if (depois >= 0) {
    // it bounces once on his head and stays there, leaning
    const pulo = depois < 0.42 ? Math.sin((depois / 0.42) * Math.PI) : 0
    y = p.y - pulo * p.h * 0.28
    gira = 0.3 * suave(depois, 0, 0.42) + Math.sin(depois * 17) * 0.16 * Math.exp(-depois * 4)
    const amassa = depois < 0.42 ? Math.exp(-depois * 22) : Math.exp(-(depois - 0.42) * 16) * 0.5
    sx = 1 + 0.34 * amassa
    sy = 1 - 0.32 * amassa
    // and at the end it swells
    const incha = suave(t, T.tique, T.explode)
    sx *= 1 + 0.26 * incha
    sy *= 1 + 0.14 * incha
    gira += Math.sin(t / 13) * 0.05 * incha
  }
  // the lines of its fall
  if (u < 1) {
    g.strokeStyle = PAPEL
    g.lineWidth = 6
    g.lineCap = "round"
    for (let i = 0; i < 5; i++) {
      const x = p.x + (i - 2) * p.h * 0.17
      const de = y - p.h * (1.1 + 0.25 * acaso(i + Math.floor(t / 60)))
      g.globalAlpha = 0.75 * u
      g.beginPath()
      g.moveTo(x, de)
      g.lineTo(x, de - p.h * (0.3 + 0.5 * u))
      g.stroke()
    }
    g.globalAlpha = 1
  }
  const pisca = [T.tique, T.tique + 300].reduce((m, em) => Math.max(m, t < em ? 0 : 1 - (t - em) / 260), 0)
  g.save()
  g.translate(p.x, y)
  g.rotate(gira)
  g.scale(sx, sy)
  bomba(g, p.h, Math.max(0, pisca))
  g.restore()
  // the clang
  if (depois >= 0 && depois < 0.75) {
    const k = suave(depois, 0, 0.1)
    g.save()
    g.translate(p.x + p.h * 0.62, p.y - p.h * 0.1)
    g.rotate(0.14)
    g.scale(k, k)
    g.globalAlpha = 1 - suave(depois, 0.6, 0.75)
    g.beginPath()
    for (let i = 0; i < 22; i++) {
      const r = p.h * (i % 2 ? 0.25 : 0.4 + 0.05 * acaso(i))
      g.lineTo(Math.cos((i * Math.PI) / 11) * r * 1.25, Math.sin((i * Math.PI) / 11) * r)
    }
    g.closePath()
    g.fillStyle = PAPEL
    g.fill()
    g.strokeStyle = NAVY
    g.lineWidth = 5
    g.stroke()
    g.fillStyle = NAVY
    g.font = `700 ${Math.round(p.h * 0.2)}px ${FONTE}`
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.fillText("POC", 0, 2)
    g.restore()
  }
}

// The ash coming down after it, near and far, until the soot is gone.
function cinzas(g, t) {
  const k = suave(t, T.abre, T.abre + 900) * (1 - suave(t, T.limpa - 600, T.fim - 200))
  const s = (t - T.abre) / 1000
  for (let i = 0; i < 110; i++) {
    const perto = 0.4 + 0.9 * acaso(i + 20)
    const y = ((acaso(i) * 1200 + s * (70 + 80 * perto)) % 1200) - 60
    const x = acaso(i + 60) * W + Math.sin(s * (0.7 + acaso(i + 5)) + i) * 40 * perto
    g.save()
    g.translate(x, y)
    g.rotate(s * (acaso(i + 8) - 0.5) * 4 + i)
    g.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(s * 1.7 + i)))
    g.globalAlpha = k * (0.5 + 0.4 * acaso(i + 31))
    g.fillStyle = i % 9 === 0 ? "#ff9a3a" : i % 2 ? "#8d8f9c" : "#4a4a58"
    const r = 7 * perto
    g.beginPath()
    g.moveTo(-r, -r * 0.4)
    g.lineTo(r * 0.3, -r)
    g.lineTo(r, r * 0.5)
    g.lineTo(-r * 0.4, r)
    g.fill()
    g.restore()
  }
}
