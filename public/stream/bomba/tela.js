// The Bomba on the whole screen (see tempo.js): chuva.html, the source on top of every scene, loads this when the dock
// drops one: the siren's warning, the one flash, the dust wall that takes the whole screen and opens in rags
// (midia/poeira.bin, rendered ahead), the ash in the air after it. In a scene without his camera the explosion itself is
// here too. Its canvas is made for it and taken away after, so between bombs it costs nothing.
//
//   tocar({ id, desde, caixa }, { ctx, saida })   ctx/saida: the page's audio
//   parar()
import { T, suave, acaso } from "./tempo.js"
import { NAVY, PAPEL, OURO } from "./arte.js"
import { filme } from "./quadros.js"
import { tocarBomba } from "./som.js"

const W = 1920
const H = 1080
const FONTE = '"Space Grotesk", sans-serif'
let atual = null

export function parar() {
  if (!atual) return
  atual.som?.parar()
  cancelAnimationFrame(atual.quadro)
  atual.poeira.fechar()
  atual.abertura.fechar()
  atual.cogumelo?.fechar()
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
  const a = (atual = { tela, g: tela.getContext("2d"), quadro: 0, som: null, poeira: filme("midia/poeira.bin"), abertura: filme("midia/poeira.bin"), cogumelo: pedido.caixa ? null : filme("midia/cogumelo.bin") })
  a.poeira.carregar()
  a.abertura.carregar() // (the same film at another place: each keeps only the pictures about to show)
  a.cogumelo?.carregar()
  if (audio) {
    audio.ctx.resume()
    a.som = tocarBomba(audio.ctx, audio.saida, audio.ctx.currentTime + (pedido.desde - Date.now()) / 1000)
  }
  const passo = () => {
    if (atual !== a) return
    const t = Date.now() - pedido.desde
    if (t > T.fim) return parar()
    a.g.clearRect(0, 0, W, H)
    desenhar(a.g, t, a)
    a.quadro = requestAnimationFrame(passo)
  }
  passo()
}

/** A film's picture at `s` seconds over the whole screen, between two of its pictures. */
function pintar(g, f, s, alfa = 1) {
  const q = f.em(s)
  if (!q || alfa <= 0) return false
  g.globalAlpha = alfa
  g.drawImage(q.a, 0, 0, W, H)
  if (q.b !== q.a && q.k > 0.02) {
    g.globalAlpha = alfa * q.k
    g.drawImage(q.b, 0, 0, W, H)
  }
  g.globalAlpha = 1
  return true
}

// The dust's own film covers the camera 0.55 s in and is a shapeless blur from 0.7 to 1.9 s, its camera inside the dust:
// here it stays on its last billows, pushing on through them, and melts into where it opens.
const COBRE = 0.52
const ABRE = 1.93
function poeiraEm(g, f, abertura, t, some) {
  if (t < T.coberto) return pintar(g, f, ((t - T.poeira) / (T.coberto - T.poeira)) * COBRE, some)
  const u = (t - T.coberto) / (T.abre + 300 - T.coberto)
  const troca = suave(t, T.abre - 200, T.abre + 250)
  // (the opening's first pictures, decoded before they're needed)
  if (t < T.abre) abertura.em(ABRE)
  if (troca < 1) {
    const z = 1 + 0.3 * u
    g.save()
    g.translate(W * 0.58, H * 0.45)
    g.scale(z, z)
    g.translate(-W * 0.58, -H * 0.45)
    const ok = pintar(g, f, COBRE + 0.07 * u, some)
    g.restore()
    if (!ok) return false
  }
  return troca <= 0 || pintar(g, abertura, ABRE + (Math.max(0, t - T.abre) / 1000) * 1.5, some * troca)
}

export function desenhar(g, t, { poeira, abertura, cogumelo }) {
  if (t < 0) return
  if (t < T.explode) alerta(g, t)
  if (cogumelo && t >= T.explode && t < T.abre) {
    const s = (t - T.explode) / 1000
    const ceu = g.createRadialGradient(W / 2, H * 0.6, 80, W / 2, H * 0.6, 1250)
    const f = Math.exp(-s * 0.5)
    ceu.addColorStop(0, `rgb(${Math.round(120 + 130 * f)},${Math.round(44 + 80 * f)},${Math.round(20 + 24 * f)})`)
    ceu.addColorStop(1, "rgb(20,10,24)")
    g.fillStyle = ceu
    g.fillRect(0, 0, W, H)
    pintar(g, cogumelo, s * 1.16)
  }
  if (t >= T.poeira) {
    const some = 1 - suave(t, T.abre + 750, T.abre + 1900)
    const ok = some > 0 && poeiraEm(g, poeira, abertura, t, some)
    // (its pictures late or missing: the screen still goes dark for the camera's change)
    if (!ok && some > 0) {
      g.fillStyle = `rgba(70,38,28,${suave(t, T.poeira + 300, T.coberto) * (1 - suave(t, T.abre, T.abre + 900))})`
      g.fillRect(0, 0, W, H)
    }
    // the fire's glow dying in the dust, then only its dark
    const dentro = suave(t, T.coberto - 250, T.coberto) * (1 - suave(t, T.abre, T.abre + 500))
    if (dentro > 0) {
      const v = g.createRadialGradient(W * 0.66, H * 0.42, 60, W * 0.6, H * 0.5, 1150)
      const q = 1 - suave(t, T.coberto, T.abre)
      v.addColorStop(0, `rgba(255,140,50,${0.42 * q * dentro})`)
      v.addColorStop(0.5, `rgba(90,35,18,${0.12 * dentro})`)
      v.addColorStop(1, `rgba(14,8,10,${0.5 * dentro})`)
      g.fillStyle = v
      g.fillRect(0, 0, W, H)
    }
  }
  // One flash, up fast and down slow, never a second one (whoever is sensitive to flashing lights).
  const claro = t < T.explode ? 0 : Math.min(1, (t - T.explode) / 110) * (1 - suave(t, T.explode + 240, T.explode + 1500))
  if (claro > 0) {
    g.fillStyle = `rgba(255,246,226,${claro})`
    g.fillRect(0, 0, W, H)
  }
  if (t > T.abre) cinzas(g, t)
}

// The warning: a red glow breathing at the edges (a slow swell, no blinking), the striped band along the top, its words.
function alerta(g, t) {
  const k = suave(t, 0, 350) * (1 - suave(t, T.explode - 90, T.explode))
  const pulsa = 0.5 - 0.5 * Math.cos((t / 1500) * Math.PI * 2)
  const some = 1 - 0.6 * suave(t, T.cai, T.toca)
  const v = g.createRadialGradient(W / 2, H / 2, 520, W / 2, H / 2, 1120)
  v.addColorStop(0, "rgba(224,49,49,0)")
  v.addColorStop(1, `rgba(224,49,49,${k * some * (0.3 + 0.5 * pulsa)})`)
  g.fillStyle = v
  g.fillRect(0, 0, W, H)
  const y = -96 + 96 * suave(t, 100, 520) - 110 * suave(t, T.cai - 500, T.cai - 100)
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

// The ash coming down after it, near and far, until the soot is gone.
function cinzas(g, t) {
  const k = suave(t, T.abre, T.abre + 900) * (1 - suave(t, T.limpa - 600, T.fim - 200))
  const s = (t - T.abre) / 1000
  for (let i = 0; i < 110; i++) {
    const perto = 0.4 + 0.9 * acaso(i + 20)
    const y = ((acaso(i) * 1200 + s * (70 + 80 * perto)) % 1200) - 60
    const x = acaso(i + 60) * W + Math.sin(s * (0.7 + acaso(i + 5)) + i) * 40 * perto
    // flakes: small, soft, turning as they fall; the few near ones out of focus; here and there a spark
    const longe = i % 11 !== 0
    const faisca = i % 13 === 0
    const r = longe ? 1.4 + 2.2 * perto : 9 + 9 * acaso(i + 90)
    g.save()
    g.translate(x, y)
    g.rotate(s * (acaso(i + 8) - 0.5) * 4 + i)
    g.scale(1, 0.3 + 0.7 * Math.abs(Math.sin(s * 1.7 + i)))
    g.globalAlpha = k * (longe ? 0.35 + 0.45 * acaso(i + 31) : 0.1)
    g.fillStyle = faisca ? "#ffab54" : i % 3 ? "#b9b2ad" : "#77706d"
    g.beginPath()
    g.ellipse(0, 0, r, r * (0.5 + 0.4 * acaso(i + 44)), 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
}
