// December on the stand (Luan, 2026-12-02, with neilahm's idea of a garland and string lights on it): a pine garland
// draped along the front rail with red bows on its posts, bulbs hanging under it, and a second string of lights along
// the stand's top edge, behind the fans. While the Grinch camera filter is on, they're out (apagar). The bulbs are the camera frame's (stream.js's `acender`: the same five colours and three
// groups twinkling out of step every 2.7 s), and they follow the stand's moments: on our goal (or round, or win) a
// chase runs out from the middle, slow enough never to strobe; on theirs the lights sag and come back one by one from
// the ends; the ola lights them as it passes; a save, a quick glow.
//
// Drawn by arquibancada3d.js while its Santa hats are on (natal(true)): the top string before everything, the front
// after the rail and before its plate. The garland is drawn once into a picture of its own (thousands
// of needles), the bulbs from a picture per colour, so a frame costs a few dozen drawImage calls.

const CORES = ["#ff4d4d", "#ffd23f", "#3ddc97", "#85a7ff", "#ff9f43"]
const FIO = "#0b1f4d"
const AGULHAS = ["#0f5a34", "#157041", "#1f8a4c", "#2a9d5c", "#38b46c"]
const PONTAS = "#6fdc98"
const LACO = "#e03131"
const LACO_ESCURO = "#a61e1e"
const PISCA_MS = 2700
const entre = (x, a, b) => Math.min(b, Math.max(a, x))
// A fixed pseudo-random, so the garland is the same every time it's drawn.
const acaso = (n) => {
  const x = Math.sin(n * 91.345 + 17.17) * 43758.5453
  return x - Math.floor(x)
}

export function criarEnfeites({ largura: W, dpr, menos }) {
  // --- The bulbs' pictures: per colour, the glow and the bulb hanging down from its socket (at `s` px a unit) -----
  const sprites = new Map()
  function sprite(cor, s) {
    const chave = `${cor}${s}`
    if (sprites.has(chave)) return sprites.get(chave)
    const R = Math.ceil(13 * s)
    const brilho = document.createElement("canvas")
    brilho.width = brilho.height = 2 * R * dpr
    let c = brilho.getContext("2d")
    c.scale(dpr, dpr)
    const grad = c.createRadialGradient(R, R, 0, R, R, R)
    grad.addColorStop(0, `${cor}c0`)
    grad.addColorStop(0.35, `${cor}55`)
    grad.addColorStop(1, `${cor}00`)
    c.fillStyle = grad
    c.fillRect(0, 0, 2 * R, 2 * R)
    // The bulb: socket on top at (bw, 2), glass down to about 11 units.
    const bw = Math.ceil(5 * s)
    const bh = Math.ceil(13 * s)
    const lampada = document.createElement("canvas")
    lampada.width = 2 * bw * dpr
    lampada.height = bh * dpr
    c = lampada.getContext("2d")
    c.scale(dpr, dpr)
    c.fillStyle = FIO
    c.fillRect(bw - 1.6 * s, 0, 3.2 * s, 3.6 * s)
    c.fillStyle = cor
    c.beginPath()
    c.ellipse(bw, 3.4 * s + 3.9 * s, 2.7 * s, 3.9 * s, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = "rgba(255,255,255,.7)"
    c.beginPath()
    c.ellipse(bw - 0.9 * s, 5.6 * s, 0.7 * s, 1.4 * s, 0.3, 0, Math.PI * 2)
    c.fill()
    const sp = { brilho, R, lampada, bw, bh }
    sprites.set(chave, sp)
    return sp
  }

  // The Grinch (the camera filter, 2026-12-03): while he's on, the lights are his. They go out one by one from the
  // left, each with a last pop, as if pulled off the string; when he goes they come back from the middle outwards.
  const roubo = { sim: false, em: -1e9 }
  const APAGA_MS = 1600
  const VOLTA_MS = 900
  function roubada(x, agora) {
    const t = agora - roubo.em
    if (roubo.sim) {
      const d = t - (x / W) * APAGA_MS
      if (d < 0) return 1
      return d < 90 ? 1.35 : 1 - entre((d - 90) / 160, 0, 1)
    }
    return entre((t - (Math.abs(x - W / 2) / (W / 2)) * VOLTA_MS) / 220, 0, 1)
  }

  // How lit a bulb is now (0 → 1): its twinkle, then the stand's moment over it, then the Grinch. `i` its place on
  // its string, `x` where it is along the stand.
  function luz(i, x, agora, ev) {
    return momento(i, x, agora, ev) * roubada(x, agora)
  }
  function momento(i, x, agora, ev) {
    let v = menos ? 1 : 0.65 + 0.35 * Math.cos(((agora + (i % 3) * (PISCA_MS / 3)) / PISCA_MS) * Math.PI * 2)
    if (!ev) return v
    const t = agora - ev.em
    if (t < 0 || t > ev.ms + 600) return v
    const dentro = entre(t / 250, 0, 1) * entre((ev.ms + 600 - t) / 600, 0, 1)
    if (ev.tipo === "gol") {
      // A chase from the middle outwards: crests 170 px apart, running 420 px/s (each bulb lights 2.5 times a second).
      const fase = (Math.abs(x - W / 2) - t * 0.42) / 170
      const crista = Math.pow(0.5 + 0.5 * Math.cos(fase * Math.PI * 2), 3)
      return v + (0.55 + 0.45 * crista - v) * dentro + 0.35 * crista * dentro
    }
    if (ev.tipo === "deles") {
      // Down to a glimmer, then back one by one from the ends inwards over the moment's last 900 ms.
      const volta = entre((t - (ev.ms - 900) - (1 - Math.abs(x - W / 2) / (W / 2)) * 700) / 200, 0, 1)
      const cai = entre(t / 350, 0, 1)
      return v * (1 - 0.82 * cai * (1 - volta))
    }
    if (ev.tipo === "ola") {
      // The stand's own wave (arquibancada3d.js's agitar), a little ahead of the fans.
      const d = ev.x0 == null ? (t + 120 - x * 1.9) / 480 : (t + 120 - Math.abs(x - ev.x0) * 1.4) / 640
      return d > 0 && d < 1 ? v + (1.3 - v) * Math.sin(d * Math.PI) : v
    }
    if (ev.tipo === "defesa") return v + (1.2 - v) * Math.sin(entre(t / ev.ms, 0, 1) * Math.PI)
    return v
  }
  function lampada(g, cor, x, y, s, ang, v) {
    const sp = sprite(cor, s)
    const a = entre(v, 0, 1.4)
    g.globalAlpha = entre(a * 0.9, 0, 1)
    g.drawImage(sp.brilho, x - sp.R, y + 6 * s - sp.R, 2 * sp.R, 2 * sp.R)
    g.globalAlpha = entre(0.45 + 0.55 * a, 0, 1)
    if (ang) {
      g.save()
      g.translate(x, y)
      g.rotate(ang)
      g.drawImage(sp.lampada, -sp.bw, 0, 2 * sp.bw, sp.bh)
      g.restore()
    } else g.drawImage(sp.lampada, x - sp.bw, y, 2 * sp.bw, sp.bh)
    g.globalAlpha = 1
  }

  // --- The garland: swags from post to post along the rail (the rail's own posts, 94 px apart from x 56) ---------
  const POSTES = []
  for (let x = 56; x < W - 20; x += 94) POSTES.push(x + 1.5)
  const BORDA = 18 // how far the garland runs past the first and last post
  const CAI = 7 // a swag's sag
  const pontos = [-BORDA + POSTES[0], ...POSTES, POSTES.at(-1) + BORDA].filter((x) => x > 0 && x < W)
  // Along the rope (y from the rail's top edge): the sag between two posts.
  function corda(x) {
    for (let i = 1; i < pontos.length; i++) {
      const a = pontos[i - 1], b = pontos[i]
      if (x <= b) return 3 + CAI * Math.sin(((x - a) / (b - a)) * Math.PI)
    }
    return 3
  }
  let guirlanda = null
  const ALTO = 30 // the garland's picture: from 10 px over the rail's edge to 20 under
  function desenharGuirlanda() {
    const tela = document.createElement("canvas")
    tela.width = W * dpr
    tela.height = ALTO * dpr
    const c = tela.getContext("2d")
    c.scale(dpr, dpr)
    c.lineCap = "round"
    const x0 = pontos[0], x1 = pontos.at(-1)
    let n = 0
    // Needles in layers, darkest first, each a short stroke out from the rope in any direction but mostly sideways.
    for (const [camada, cor] of AGULHAS.entries()) {
      c.strokeStyle = cor
      c.lineWidth = 1.3
      c.beginPath()
      for (let x = x0; x <= x1; x += 1.1) {
        const y = 10 + corda(x)
        for (let k = 0; k < 2; k++) {
          const a = acaso(n++) * Math.PI * 2
          const r = (2 + camada * 0.5) + acaso(n++) * 3.5
          const ox = (acaso(n++) - 0.5) * 3
          const oy = (acaso(n++) - 0.5) * (5 - camada * 0.6)
          c.moveTo(x + ox, y + oy)
          c.lineTo(x + ox + Math.cos(a) * r * 1.3, y + oy + Math.sin(a) * r * 0.75)
        }
      }
      c.stroke()
    }
    c.strokeStyle = PONTAS
    c.globalAlpha = 0.55
    c.lineWidth = 1
    c.beginPath()
    for (let x = x0; x <= x1; x += 4) {
      const y = 10 + corda(x) - 1.5
      const a = -Math.PI / 2 + (acaso(n++) - 0.5) * 2.4
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 3)
    }
    c.stroke()
    c.globalAlpha = 1
    // A red bow on every other post (from the second), its tails hanging down the rail.
    POSTES.forEach((x, i) => {
      if (i % 2 === 0) return
      const y = 10 + 3
      c.fillStyle = LACO_ESCURO
      for (const lado of [-1, 1]) {
        c.beginPath()
        c.moveTo(x, y + 1)
        c.lineTo(x + lado * 2.5, y + 13)
        c.lineTo(x + lado * 5.5, y + 11)
        c.lineTo(x + lado * 1.5, y)
        c.fill()
      }
      c.fillStyle = LACO
      for (const lado of [-1, 1]) {
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x + lado * 9, y - 8, x + lado * 8.5, y + 1)
        c.quadraticCurveTo(x + lado * 7, y + 5, x, y)
        c.fill()
      }
      c.fillStyle = LACO_ESCURO
      c.beginPath()
      c.arc(x, y, 2.2, 0, Math.PI * 2)
      c.fill()
    })
    return tela
  }
  // The front string: a bulb every 31 px along the rope, hanging under it, tilted a little each way in turn.
  const FRENTE = []
  for (let x = pontos[0] + 9, i = 0; x < pontos.at(-1) - 4; x += 31, i++) {
    if (POSTES.some((p, j) => j % 2 && Math.abs(p - x) < 9)) continue // not under a bow
    FRENTE.push({ x, i, cor: CORES[i % CORES.length], ang: i % 2 ? 0.16 : -0.16 })
  }

  return {
    /** The Grinch took the lights (sim) or gave them back. */
    apagar(sim) {
      if (!!sim === roubo.sim) return
      roubo.sim = !!sim
      roubo.em = performance.now()
    },
    /** On the rail, `y` its top edge: the garland and its bulbs (drawn before the rail's plate, which goes over them). */
    frente(g, y, agora, ev) {
      guirlanda ??= desenharGuirlanda()
      g.drawImage(guirlanda, 0, y - 10, W, ALTO)
      for (const b of FRENTE) lampada(g, b.cor, b.x, y + corda(b.x) - 1, 0.85, b.ang, luz(b.i, b.x, agora, ev))
    },
    /** Along the stand's top edge `y`, from `L` to `D`: a wire in swags hanging down from it, a bulb every 38 px. */
    fundo(g, L, D, y, agora, ev) {
      const de = L + 20, ate = D - 20
      const vao = 76
      const n = Math.max(1, Math.round((ate - de) / vao))
      const passo = (ate - de) / n
      const fio = (x) => y + 3 + 9 * Math.sin((((x - de) / passo) % 1) * Math.PI)
      g.strokeStyle = FIO
      g.lineWidth = 1.4
      g.beginPath()
      for (let x = de; x <= ate; x += 4) (x === de ? g.moveTo : g.lineTo).call(g, x, fio(x))
      g.stroke()
      for (let k = 0, i = 0; k < 2 * n; k++, i++) {
        const x = de + (k + 0.5) * (passo / 2)
        lampada(g, CORES[(i + 2) % CORES.length], x, fio(x), 0.9, 0, luz(i + 1, x, agora, ev))
      }
    },
  }
}
