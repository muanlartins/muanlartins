// The Bomba on the screen around his camera (see tempo.js): chuva.html, the source on top of every scene, loads this when
// the dock drops one. Until the second click it's only the sounds. Then the one flash and the dust wall (midia/poeira.bin,
// rendered ahead) fill the camera's frame, the dust goes out of it and rolls away over the stand, and the ash comes down.
// In Jogo nothing of it is ever drawn over the game. Its canvas is made for it and taken away after, so between bombs it
// costs nothing.
//
//   tocar({ id, desde, explode, caixa, cena }, { ctx, saida })   ctx/saida: the page's audio; again with `explode`
//   parar()
import { T, relogio, suave, acaso } from "./tempo.js"
import { baforada, carregarFumaca } from "./arte.js"
import { filme } from "./quadros.js"
import { tocarBomba } from "./som.js"

const W = 1920
const H = 1080
// The game in the game scene (palco.html), its line included: x, y, w, h.
const DO_JOGO = [318, 0, 1602, 902]
const menos = matchMedia("(prefers-reduced-motion: reduce)").matches
let atual = null

/** Its films and puffs brought ahead, while the camera gets ready. */
export function preparar() {
  carregarFumaca()
}

export function parar() {
  if (!atual) return
  atual.som?.parar()
  cancelAnimationFrame(atual.quadro)
  atual.poeira.fechar()
  atual.abertura.fechar()
  atual.tela?.remove()
  atual = null
}

export function tocar(pedido, audio) {
  const t = relogio(pedido)
  if (t > T.fim) return parar()
  if (atual?.id !== pedido.id) {
    parar()
    atual = { id: pedido.id, quadro: 0, som: null, tela: null, poeira: filme("midia/poeira.bin"), abertura: filme("midia/poeira.bin") }
    atual.poeira.carregar()
    atual.abertura.carregar() // (the same film at another place: each keeps only the pictures about to show)
    carregarFumaca()
  }
  const a = atual
  if (audio) {
    audio.ctx.resume()
    a.som?.parar()
    const zero = pedido.explode ? pedido.explode - T.explode : pedido.desde
    a.som = tocarBomba(audio.ctx, audio.saida, audio.ctx.currentTime + (zero - Date.now()) / 1000, !!pedido.explode)
  }
  if (!pedido.explode || a.tela || !pedido.caixa) return
  a.tela = document.createElement("canvas")
  a.tela.width = W
  a.tela.height = H
  a.tela.style.cssText = `position:absolute;inset:0;width:${W}px;height:${H}px;pointer-events:none`
  document.querySelector(".stage").append(a.tela)
  const g = a.tela.getContext("2d")
  const passo = () => {
    if (atual !== a) return
    const t = relogio(pedido)
    if (t > T.calma + 4000) {
      // (what's left is on his camera)
      a.tela.remove()
      a.poeira.fechar()
      a.abertura.fechar()
      return
    }
    g.clearRect(0, 0, W, H)
    if (t >= T.explode) desenhar(g, t, a, pedido)
    else a.abertura.em(ABRE)
    a.quadro = requestAnimationFrame(passo)
  }
  passo()
}

/** A film's picture at `s` seconds filling the box, between two of its pictures. */
function pintar(g, [x, y, w, h], f, s, alfa = 1) {
  const q = f.em(s)
  if (!q || alfa <= 0) return false
  const e = Math.max(w / q.a.width, h / q.a.height)
  const lugar = [x + (w - q.a.width * e) / 2, y + (h - q.a.height * e) / 2, q.a.width * e, q.a.height * e]
  g.globalAlpha = alfa
  g.drawImage(q.a, ...lugar)
  if (q.b !== q.a && q.k > 0.02) {
    g.globalAlpha = alfa * q.k
    g.drawImage(q.b, ...lugar)
  }
  g.globalAlpha = 1
  return true
}

// The dust's own film covers the camera 0.55 s in and is a shapeless blur from 0.7 to 1.9 s, its camera inside the dust:
// here it stays on its last billows, pushing on through them, and melts into where it opens.
const COBRE = 0.52
const ABRE = 1.93
function poeiraEm(g, c, f, abertura, t, some) {
  if (t < T.coberto) return pintar(g, c, f, ((t - T.poeira) / (T.coberto - T.poeira)) * COBRE, some)
  const u = (t - T.coberto) / (T.abre + 200 - T.coberto)
  const troca = suave(t, T.abre - 200, T.abre + 200)
  // (the opening's first pictures, decoded before they're needed)
  if (t < T.abre) abertura.em(ABRE)
  if (troca < 1) {
    const z = 1 + 0.12 * u
    const [x, y, w, h] = c
    if (!pintar(g, [x - (w * (z - 1)) / 2, y - (h * (z - 1)) / 2, w * z, h * z], f, COBRE + 0.05 * u, some)) return false
  }
  return troca <= 0 || pintar(g, c, abertura, ABRE + (Math.max(0, t - T.abre) / 1000) * 1.7, some * troca)
}

function desenhar(g, t, { poeira, abertura }, { caixa, cena }) {
  const c = [caixa.x, caixa.y, caixa.w, caixa.h]
  g.save()
  // (inside the frame's line, its two cut corners kept)
  const [X, Y, L, A] = c
  const q = L < 480 ? 16 : 26
  g.beginPath()
  for (const [x, y] of [[X + 3 + q, Y + 3], [X + L - 3, Y + 3], [X + L - 3, Y + A - 3 - q], [X + L - 3 - q, Y + A - 3], [X + 3, Y + A - 3], [X + 3, Y + 3 + q]]) g.lineTo(x, y)
  g.clip()
  if (t >= T.poeira) {
    const some = 1 - suave(t, T.abre + 600, T.abre + 1700)
    const ok = some > 0 && poeiraEm(g, c, poeira, abertura, t, some)
    // (its pictures late or missing: the frame still goes dark for the camera's change)
    if (!ok && some > 0) {
      g.fillStyle = `rgba(150,92,58,${suave(t, T.poeira + 200, T.coberto) * (1 - suave(t, T.abre, T.abre + 900))})`
      g.fillRect(...c)
    }
  }
  // One flash, up fast and down slow, never a second one (whoever is sensitive to flashing lights), in his frame only.
  const claro = Math.min(1, (t - T.explode) / 110) * (1 - suave(t, T.explode + 160, T.explode + 1000))
  if (claro > 0) {
    g.fillStyle = `rgba(255,246,226,${claro})`
    g.fillRect(...c)
  }
  g.restore()

  g.save()
  if (cena === "Jogo") {
    g.beginPath()
    g.rect(0, 0, W, H)
    g.rect(...DO_JOGO)
    g.clip("evenodd")
  }
  // its glow on what's round the frame
  const luz = claro * 0.75 + 0.3 * suave(t, T.explode, T.explode + 200) * (1 - suave(t, T.poeira, T.abre))
  if (luz > 0.01) {
    const [x, y, w, h] = c
    const r = Math.max(w, h) * 1.5
    const v = g.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * 0.4, x + w / 2, y + h / 2, r)
    v.addColorStop(0, `rgba(255,190,110,${luz * 0.7})`)
    v.addColorStop(1, "rgba(255,150,70,0)")
    g.globalCompositeOperation = "screen"
    g.fillStyle = v
    g.fillRect(x + w / 2 - r, y + h / 2 - r, r * 2, r * 2)
    g.globalCompositeOperation = "source-over"
  }
  if (!menos) derramar(g, t, c, cena, poeira)
  cinzas(g, t, c)
  g.restore()
}

// The dust out of the frame: it bursts over its edges and rolls away, along the stand in Jogo (where the camera sits at
// its left end), all round elsewhere. The puffs (baforada) are only its shape, each leaving with the wall, slowing down in
// the air and thinning out; what fills them is the wall's own picture, the same billows that covered his camera.
const N = 150
const RL = 760 // the wall's picture as its filling: its size on the screen
const RA = Math.round((RL * 0.66 * 9) / 16)
let forma = null // half the screen's size: smoke has no edges to lose
let recheio = null
function derramar(g, t, [x, y, w, h], cena, poeira) {
  const s0 = (t - T.coberto + 130) / 1000
  if (s0 < -0.4 || s0 > 5) return
  if (!recheio) {
    const q = poeira.em(0.4)
    if (!q) return
    // (its billows four times, mirrored both ways, so they go on without a seam)
    recheio = document.createElement("canvas")
    recheio.width = 2 * RL
    recheio.height = 2 * RA
    const r = recheio.getContext("2d")
    for (const ex of [1, -1])
      for (const ey of [1, -1]) {
        r.setTransform(ex, 0, 0, ey, ex < 0 ? 2 * RL : 0, ey < 0 ? 2 * RA : 0)
        r.drawImage(q.a, 0, q.a.height * 0.34, q.a.width, q.a.height * 0.66, 0, 0, RL, RA)
      }
  }
  if (s0 < 0) return
  if (!forma) {
    forma = document.createElement("canvas")
    forma.width = W / 2
    forma.height = H / 2
  }
  const m = forma.getContext("2d")
  m.setTransform(1, 0, 0, 1, 0, 0)
  m.globalCompositeOperation = "source-over"
  m.clearRect(0, 0, W / 2, H / 2)
  m.setTransform(0.5, 0, 0, 0.5, 0, 0)
  const faixa = cena === "Jogo"
  for (let i = 0; i < N; i++) {
    const [a, b, d, e] = [acaso(i), acaso(i + 200), acaso(i + 400), acaso(i + 600)]
    const s = s0 - a * 0.45 - (i / N) * 0.3
    const vida = 1.5 + 1.7 * b
    if (s < 0 || s > vida) continue
    const anda = 1 - Math.exp(-s * 1.9)
    let px, py, tam
    if (faixa && i % 5) {
      // along the band, low, its front rolling
      const longe = 120 + 1620 * d ** 1.1
      px = x + w * 0.75 + longe * anda
      py = H - 6 - 95 * e * (0.45 + 0.55 * anda) - 20 * s
      tam = 90 + 80 * b
    } else {
      const ang = a * Math.PI * 2
      const [cx, cy] = [Math.cos(ang), Math.sin(ang)]
      const ate = Math.min((w / 2) / Math.max(0.01, Math.abs(cx)), (h / 2) / Math.max(0.01, Math.abs(cy)))
      const r = ate * 0.9 + (60 + 0.42 * Math.min(w, h) * d) * anda
      px = x + w / 2 + cx * r
      py = y + h / 2 + cy * r - 20 * s
      tam = 0.2 * Math.min(w, h) + 60 + 50 * b
    }
    baforada(m, px, py, tam * (0.55 + 0.75 * Math.sqrt(s / vida)), s / vida, 1, a * 6.3 + (b - 0.5) * s * 1.1)
  }
  // (each puff's own grey stays as its relief)
  m.globalCompositeOperation = "source-atop"
  m.globalAlpha = 0.86
  const anda = 260 * (1 - Math.exp(-s0 * 0.9))
  for (let px = (anda % (2 * RL)) - 2 * RL; px < W; px += 2 * RL) for (let py = H - 14 * s0; py > -2 * RA; py -= 2 * RA) m.drawImage(recheio, px, py)
  m.globalAlpha = 1
  g.globalAlpha = 0.97
  g.drawImage(forma, 0, 0, W, H)
  g.globalAlpha = 1
}

// The ash coming down around him and over the stand after it, a few seconds.
function cinzas(g, t, [x0, y0, w, h]) {
  const k = suave(t, T.abre, T.abre + 900) * (1 - suave(t, T.calma, T.calma + 3500))
  if (k <= 0) return
  const s = (t - T.abre) / 1000
  const topo = Math.max(0, y0 - 60)
  const alto = H - topo + 40
  for (let i = 0; i < 90; i++) {
    const perto = 0.4 + 0.9 * acaso(i + 20)
    const y = topo + ((acaso(i) * alto + s * (38 + 44 * perto)) % alto) - 20
    const x = acaso(i + 60) * W + Math.sin(s * (0.7 + acaso(i + 5)) + i) * 26 * perto
    // flakes: small, soft, turning as they fall; here and there a spark
    const faisca = i % 13 === 0
    const r = 1.2 + 1.9 * perto
    // (thicker by the camera than far from it)
    const longe = Math.hypot(Math.max(0, x - x0 - w, x0 - x), Math.max(0, y - y0 - h, y0 - y))
    g.save()
    g.translate(x, y)
    g.rotate(s * (acaso(i + 8) - 0.5) * 4 + i)
    g.scale(1, 0.3 + 0.7 * Math.abs(Math.sin(s * 1.7 + i)))
    g.globalAlpha = k * (0.35 + 0.45 * acaso(i + 31)) * (0.35 + 0.65 * Math.exp(-longe / 500))
    g.fillStyle = faisca ? "#ffab54" : i % 3 ? "#b9b2ad" : "#77706d"
    g.beginPath()
    g.ellipse(0, 0, r, r * (0.5 + 0.4 * acaso(i + 44)), 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
  }
}
