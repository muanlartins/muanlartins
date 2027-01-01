// What moves in the later rooms (blender/salas2.py): the pictures on their walls, drawn here, and what one does in each.
// Everything that plays by itself is a sum over the world's clock, so everybody sees the same and the server sends nothing.
//   const k = criarCenario(nome, { sala, modelo, marcas, som }) ; k.passo(seg, eu)
import * as THREE from "three"
import { ILHAS, PONTES } from "../servidor/lugares.js"
import { relogio } from "./visual.js"

const VS = "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
const FONTE = "'Space Grotesk', sans-serif", TAU = Math.PI * 2, macio = (k) => k * k * (3 - 2 * k), entre = (a, b, k) => Math.max(a, Math.min(b, k))

// ---------------------------------------------------------------- one play, over and over: ball and cars on a pitch of 2 × 1.3
const CICLO = 14
const BOLA = [[0, 0, 0, 0], [1.6, -0.35, -0.3, 0.12], [3.2, -0.62, 0.42, 0], [4.6, -0.2, 0.5, 0.05], [6.2, 0.3, 0.18, 0.34], [7.4, 0.55, -0.22, 0.2], [8.6, 0.78, -0.05, 0.3], [9.3, 1.03, 0.03, 0.12], [14, 1.03, 0.03, 0]]
const CARROS = [
  [[0, -0.62, 0], [1.5, -0.42, -0.24], [3.1, -0.55, 0.36], [6.1, 0.2, 0.16], [8.5, 0.7, -0.05], [14, 0.5, 0.3]], [[0, -0.8, 0.4], [3.4, -0.7, 0.5], [4.6, -0.25, 0.54], [7.4, 0.25, 0.3], [14, 0, 0.1]], [[0, -0.95, -0.1], [5, -0.5, -0.1], [9, 0.1, -0.3], [14, -0.4, -0.1]],
  [[0, 0.62, 0], [1.7, -0.2, -0.3], [4, -0.3, -0.5], [7, 0.3, -0.4], [9.3, 0.8, 0.14], [14, 0.6, 0]], [[0, 0.8, -0.4], [4.4, 0.1, 0.44], [7.3, 0.5, -0.1], [14, 0.8, -0.3]], [[0, 0.96, 0.1], [7, 0.9, 0.12], [9.2, 0.97, -0.12], [14, 0.95, 0]],
]
/** Where something is at `s`, smooth through its marks. */
function em(l, s) {
  let i = 0; while (i < l.length - 2 && l[i + 1][0] <= s) i++
  const a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)], k = entre(0, 1, (s - b[0]) / (c[0] - b[0])), r = []
  for (let n = 1; n < b.length; n++) { const m = c === l.at(-1) && b[1] === c[1] ? 0 : (c[n] - a[n]) * 0.4, q = c === l.at(-1) ? 0 : (d[n] - b[n]) * 0.4, k2 = k * k, k3 = k2 * k; r.push((2 * k3 - 3 * k2 + 1) * b[n] + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * c[n] + (k3 - k2) * q) }
  return r
}
const AZUL = "#5f8bff", LARANJA = "#ff8a4c"
function campinho(g, w, h, m = 30, cor = "rgb(190 208 255 / .75)") {
  const X = (x) => w / 2 + x * (w / 2 - m), Y = (z) => h / 2 + (z / 0.65) * (h / 2 - m)
  g.strokeStyle = cor; g.lineWidth = Math.max(2, w / 340); g.strokeRect(X(-1), Y(-0.65), X(1) - X(-1), Y(0.65) - Y(-0.65)); g.beginPath(); g.moveTo(X(0), Y(-0.65)); g.lineTo(X(0), Y(0.65)); g.stroke(); g.beginPath(); g.ellipse(X(0), Y(0), (X(1) - X(0)) * 0.2, (Y(0.65) - Y(0)) * 0.3, 0, 0, TAU); g.stroke()
  for (const s of [-1, 1]) { g.strokeStyle = s < 0 ? AZUL : LARANJA; g.strokeRect(s < 0 ? X(-1) - m * 0.6 : X(1), Y(-0.17), m * 0.6, Y(0.17) - Y(-0.17)) }
  return [X, Y]
}
function carro(g, x, y, a, k, cor) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cor; g.beginPath(); g.roundRect(-13 * k, -7 * k, 26 * k, 14 * k, 4 * k); g.fill(); g.fillStyle = "rgb(10 20 60 / .55)"; g.fillRect(-4 * k, -5 * k, 8 * k, 10 * k); g.restore() }
const MODOS = ["A jogada", "Mapa de calor", "Quem chega primeiro"]

// ---------------------------------------------------------------- the lessons: what's drawn in chalk, and a line under it
const LICOES = [
  { t: "Saída de bola", f: "Vai quem está mais perto. Os outros cobrem.", d(g, X, Y, p) { p.carro(-0.55, 0.28, 0); p.carro(-0.85, 0); p.carro(-0.7, -0.4); p.seta([-0.46, 0.24], [-0.05, 0.03]); p.seta([-0.76, 0], [-0.45, 0], true); p.bola(0, 0) } },
  { t: "Rodízio", f: "Bateu na bola? Volte por trás e deixe o próximo ir.", d(g, X, Y, p) { p.carro(0.5, 0.1); p.carro(-0.05, 0.3); p.carro(-0.6, 0); p.bola(0.66, 0.05); p.seta([0.46, -0.05], [-0.7, -0.35], false, -0.42); p.seta([0.04, 0.3], [0.42, 0.14]); p.seta([-0.5, 0.04], [-0.14, 0.24]) } },
  { t: "Boost", f: "Os pequenos ficam no caminho: passe por cima deles.", d(g, X, Y, p) { for (const [x, z] of [[-0.9, 0.55], [0, 0.58], [0.9, 0.55], [-0.9, -0.55], [0, -0.58], [0.9, -0.55]]) p.ponto(x, z, 13); for (const [x, z] of [[-0.6, 0.3], [-0.35, 0.18], [-0.1, 0.06], [0.15, -0.06], [0.4, -0.18]]) p.ponto(x, z, 5); p.carro(-0.84, 0.42, -0.45); p.seta([-0.72, 0.36], [0.55, -0.25]) } },
  { t: "Chute", f: "A bola sai pro lado contrário de onde o carro encosta.", d(g, X, Y, p) { p.bola(0.2, 0.1); p.carro(-0.25, 0.32, -0.45); p.seta([-0.12, 0.26], [0.13, 0.13]); p.seta([0.28, 0.06], [0.94, -0.1]) } },
  { t: "Defesa", f: "Espere no poste mais longe da bola, de olho no campo todo.", d(g, X, Y, p) { p.bola(-0.3, 0.45); p.carro(-0.9, -0.14, 0.4); p.seta([-0.38, 0.4], [-0.95, 0.1], true); p.seta([-0.82, -0.1], [-0.66, 0.06]) } },
]
function lousa(g, w, h, n) {
  g.fillStyle = "#2c5a50"; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgb(235 245 238 / ${0.012 + (i % 5) * 0.006})`; g.beginPath(); g.ellipse((i * 377) % w, (i * 211) % h, 60 + (i * 31) % 130, 12 + (i * 17) % 30, (i % 7) * 0.4, 0, TAU); g.fill() }
  const l = LICOES[n], giz = "#f4f3e8"; g.fillStyle = giz; g.textAlign = "left"; g.font = `600 58px ${FONTE}`; g.fillText(l.t, 52, 84); g.font = `500 32px ${FONTE}`; g.fillStyle = "#ffe9a8"; g.textAlign = "right"; g.fillText(`Lição ${n + 1} de ${LICOES.length}`, w - 52, 80)
  g.save(); g.translate(w * 0.14, 104); const W = w * 0.72, H = h - 196; g.lineCap = "round"; const [X, Y] = campinho(g, W, H, 26, "rgb(244 243 232 / .7)")
  const p = {
    carro: (x, z, a = 0) => carro(g, X(x), Y(z), a, 1.7, AZUL), ponto: (x, z, r) => { g.fillStyle = "#ffc845"; g.beginPath(); g.arc(X(x), Y(z), r, 0, TAU); g.fill() },
    bola: (x, z) => { g.strokeStyle = giz; g.lineWidth = 4; g.beginPath(); g.arc(X(x), Y(z), 15, 0, TAU); g.stroke(); g.beginPath(); g.arc(X(x), Y(z), 6, 0, TAU); g.stroke() },
    seta: ([a, b], [c, d], risca = false, curva = 0) => { const x0 = X(a), y0 = Y(b), x1 = X(c), y1 = Y(d), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + curva * H * 0.5; g.strokeStyle = "#ffe9a8"; g.lineWidth = 5; g.setLineDash(risca ? [14, 12] : []); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); g.setLineDash([]); const q = Math.atan2(y1 - cy, x1 - cx); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(x1, y1); g.lineTo(x1 - Math.cos(q + s * 0.5) * 20, y1 - Math.sin(q + s * 0.5) * 20) } g.stroke() },
  }
  l.d(g, X, Y, p); g.restore(); g.fillStyle = giz; g.textAlign = "center"; g.font = `500 36px ${FONTE}`; g.fillText(l.f, w / 2, h - 34)
}
/** The islands as a school map. */
function mapa(g, w, h) {
  g.fillStyle = "#bfe3f5"; g.fillRect(0, 0, w, h); const X = (x) => w / 2 + (x - 4) * (w / 232), Y = (z) => h / 2 + (z - 6) * (w / 232) * 0.98
  g.strokeStyle = "#8b6f5c"; g.lineWidth = 5; for (const [a, b, c, d] of PONTES) { g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(d)); g.stroke() }
  const ilha = (x, z, rx, rz, cor, nome, a = 0) => { g.fillStyle = "rgb(60 80 140 / .25)"; g.beginPath(); g.ellipse(X(x) + 3, Y(z) + 7, rx * w / 232, rz * w / 232, a, 0, TAU); g.fill(); g.fillStyle = cor; g.beginPath(); g.ellipse(X(x), Y(z), rx * w / 232, rz * w / 232, a, 0, TAU); g.fill(); g.fillStyle = "#22306b"; g.textAlign = "center"; g.font = `600 ${rx > 20 ? 21 : 17}px ${FONTE}`; g.fillText(nome, X(x), Y(z) + 6) }
  ilha(0, 0, 25, 25, "#ffd98a", "Praça"); ilha(65, 21, 33, 24, "#a8dcae", "Vizinhança", 0.31); ilha(16, -88, 27, 21, "#cdbcf2", "Mirante")
  Object.values(ILHAS).forEach((i, n) => ilha(i.x, i.z, i.rx, i.rz, ["#f7a99b", "#cdbcf2", "#f2c48f", "#9fc2f2", "#f7b6cf", "#a8dcae"][n % 6], i.nome.replace("Casa da ", "").replace("Sala de ", "")))
}
/** Breathing: 4 s in, 4 s held, 6 s out. */
const folego = (s) => { const t = s % 14; return t < 4 ? [macio(t / 4), "Puxa o ar", 4 - t] : t < 8 ? [1, "Segura", 8 - t] : [1 - macio((t - 8) / 6), "Solta devagar", 14 - t] }

const TAMANHO = { lousa: [1280, 450], mapa: [1024, 580], jogada: [1280, 500], numeros: [300, 675], raio: [352, 200], podcast: [1160, 480], noar: [544, 176], respira: [640, 640] }
const QUADROS = { jogada: 20, raio: 10, numeros: 6, podcast: 12, respira: 20 } // pictures a second; the others only when something changes

export function criarCenario(nome, { sala, modelo, marcas, som }) {
  const estado = { licao: 0, modo: 0, sentados: false, visto: {} }, telas = [], onde = new THREE.Vector3()
  const DESENHO = {
    lousa: (g, w, h) => lousa(g, w, h, estado.licao), mapa,
    jogada(g, w, h, s) {
      const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, "#0b1d66"); f.addColorStop(1, "#07113d"); g.fillStyle = f; g.fillRect(0, 0, w, h); const [X, Y] = campinho(g, w, h, 46), t = s % CICLO
      if (estado.modo === 1) for (let i = 0; i < 64; i++) for (const [n, c] of CARROS.entries()) { const [x, z] = em(c, (i / 64) * CICLO), r = 74; const q = g.createRadialGradient(X(x), Y(z), 0, X(x), Y(z), r); q.addColorStop(0, n < 3 ? "rgb(95 139 255 / .13)" : "rgb(255 138 76 / .13)"); q.addColorStop(1, "rgb(0 0 0 / 0)"); g.fillStyle = q; g.fillRect(X(x) - r, Y(z) - r, r * 2, r * 2) }
      const [bx, bz, by] = em(BOLA, t)
      if (estado.modo !== 1) { g.lineWidth = 4; g.strokeStyle = "rgb(244 245 247 / .55)"; g.setLineDash([4, 12]); g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, z] = em(BOLA, Math.max(0, t - 2.4 + (i / 40) * 2.4)); g.lineTo(X(x), Y(z)) } g.stroke(); g.setLineDash([]) }
      if (estado.modo === 2) { const d = CARROS.map((c) => { const [x, z] = em(c, t); return Math.hypot(x - bx, z - bz) }), m = d.indexOf(Math.min(...d)); CARROS.forEach((c, n) => { const [x, z] = em(c, t); g.strokeStyle = n === m ? "#ffc845" : "rgb(190 208 255 / .22)"; g.lineWidth = n === m ? 6 : 2; g.beginPath(); g.moveTo(X(x), Y(z)); g.lineTo(X(bx), Y(bz)); g.stroke() }) }
      CARROS.forEach((c, n) => { const [x, z] = em(c, t), [x2, z2] = em(c, t + 0.12); carro(g, X(x), Y(z), Math.atan2(Y(z2) - Y(z), X(x2) - X(x)), 1.35, n < 3 ? AZUL : LARANJA) })
      g.fillStyle = "rgb(0 0 0 / .4)"; g.beginPath(); g.ellipse(X(bx), Y(bz) + 7, 13, 6, 0, 0, TAU); g.fill(); g.fillStyle = "#f4f5f7"; g.beginPath(); g.arc(X(bx), Y(bz) - by * 90, 12 + by * 14, 0, TAU); g.fill()
      if (t > 9.3 && t < 12.6) { g.fillStyle = AZUL; g.font = `700 ${Math.round(110 + Math.sin((t - 9.3) * 6) * 6)}px ${FONTE}`; g.textAlign = "center"; g.fillText("GOL!", w / 2, h / 2 + 38) }
      g.fillStyle = "#dfe7ff"; g.textAlign = "left"; g.font = `600 26px ${FONTE}`; g.fillText(MODOS[estado.modo], 50, 33); g.fillStyle = "rgb(244 245 247 / .2)"; g.fillRect(50, h - 24, w - 100, 7); g.fillStyle = "#ffc845"; g.fillRect(50, h - 24, (w - 100) * (t / CICLO), 7)
    },
    numeros(g, w, h, s) {
      g.fillStyle = "#07113d"; g.fillRect(0, 0, w, h); const t = s % CICLO, [x, z, y] = em(BOLA, t), [x2, z2, y2] = em(BOLA, t + 0.1), v = Math.min(160, Math.hypot(x2 - x, (z2 - z), (y2 - y)) * 920)
      const medida = (Y, nome, valor, k, cor) => { g.textAlign = "left"; g.fillStyle = "#9fb4f5"; g.font = `500 25px ${FONTE}`; g.fillText(nome, 26, Y); g.fillStyle = "#f4f5f7"; g.font = `600 54px ${FONTE}`; g.fillText(valor, 26, Y + 58); g.fillStyle = "rgb(244 245 247 / .14)"; g.fillRect(26, Y + 76, w - 52, 12); g.fillStyle = cor; g.fillRect(26, Y + 76, (w - 52) * entre(0, 1, k), 12) }
      medida(64, "Bola, em km/h", String(Math.round(v)), v / 160, "#ffc845"); medida(230, "Altura da bola", `${(y * 20).toFixed(1).replace(".", ",")} m`, y / 0.36, "#ff9fbf"); medida(396, "Carro mais perto", `${(Math.min(...CARROS.map((c) => { const [a, b] = em(c, t); return Math.hypot(a - x, b - z) })) * 51).toFixed(0)} m`, 1 - Math.min(...CARROS.map((c) => { const [a, b] = em(c, t); return Math.hypot(a - x, b - z) })), AZUL)
      g.fillStyle = "#9fb4f5"; g.font = `500 21px ${FONTE}`; g.fillText("Jogada de exemplo", 26, h - 34)
    },
    raio(g, w, h, s) { g.fillStyle = "#07113d"; g.fillRect(0, 0, w, h); const [X, Y] = campinho(g, w, h, 16, "rgb(140 165 245 / .5)"), t = s % CICLO; CARROS.forEach((c, n) => { const [x, z] = em(c, t); g.fillStyle = n < 3 ? AZUL : LARANJA; g.fillRect(X(x) - 5, Y(z) - 4, 10, 8) }); const [x, z] = em(BOLA, t); g.fillStyle = "#fff"; g.beginPath(); g.arc(X(x), Y(z), 5, 0, TAU); g.fill() },
    podcast(g, w, h, s) {
      const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, "#2b1e78"); f.addColorStop(1, "#0a2a9a"); g.fillStyle = f; g.fillRect(0, 0, w, h); g.fillStyle = "#f4f5f7"; g.textAlign = "center"; g.font = `700 92px ${FONTE}`; g.fillText("PODCAST", w / 2, 150); g.font = `500 40px ${FONTE}`; g.fillStyle = "#cdd9ff"; g.fillText(estado.sentados ? "Gravando com a torcida" : "Puxe uma cadeira e sente", w / 2, 212)
      for (let i = 0; i < 58; i++) { const a = (estado.sentados ? 1 : 0.16) * (0.3 + 0.7 * Math.abs(Math.sin(s * (2.1 + (i % 5) * 0.37) + i * 0.9))) * Math.sin((i + 1) / 59 * Math.PI), H = 8 + a * 150; g.fillStyle = i % 9 === 4 ? "#ffc845" : "#85a7ff"; g.fillRect(64 + i * 18, 345 - H / 2, 10, H) }
    },
    noar(g, w, h) { const a = estado.sentados; g.fillStyle = a ? "#d4203f" : "#2b2340"; g.fillRect(0, 0, w, h); g.fillStyle = a ? "#fff4ee" : "#6f6391"; g.textAlign = "center"; g.font = `700 112px ${FONTE}`; g.fillText("NO AR", w / 2, h / 2 + 40) },
    respira(g, w, h, s) {
      const [k, t, falta] = folego(s), r = 92 + k * 150, f = g.createRadialGradient(320, 300, 20, 320, 320, 460); f.addColorStop(0, "#2f6d6a"); f.addColorStop(1, "#153b45"); g.fillStyle = f; g.fillRect(0, 0, w, h)
      for (let i = 3; i >= 0; i--) { g.fillStyle = `rgb(190 236 214 / ${0.1 + (3 - i) * 0.08})`; g.beginPath(); for (let n = 0; n <= 90; n++) { const a = (n / 90) * TAU, q = (r + i * 17) * (1 + 0.045 * Math.sin(a * 8 + s * 0.25 + i)); g.lineTo(320 + Math.cos(a) * q, 300 + Math.sin(a) * q) } g.fill() }
      g.fillStyle = "#123a3f"; g.textAlign = "center"; g.font = `600 84px ${FONTE}`; g.fillText(String(Math.ceil(falta)), 320, 330); g.fillStyle = "#e9fff4"; g.font = `500 44px ${FONTE}`; g.fillText(t, 320, 612)
    },
  }
  for (const o of marcas) {
    const u = o.userData; o.getWorldPosition(onde)
    if (u.tipo === "visor") {
      const [w, h] = TAMANHO[u.oque], t = document.createElement("canvas"); t.width = w; t.height = h; const tex = new THREE.CanvasTexture(t); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8
      const fosco = ["lousa", "mapa"].includes(u.oque); o.add(new THREE.Mesh(new THREE.PlaneGeometry(u.larg, u.alto), new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, vertexShader: VS, fragmentShader: `uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb * ${fosco ? "0.96" : "1.12"}, 1.0); }` })))
      telas.push({ oque: u.oque, g: t.getContext("2d"), w, h, tex, visto: null })
    }
    if (u.tipo === "ponto") {
      const P = {
        martelo: { texto: "Bater o martelo", fazer: () => som()?.tocar("martelo") }, licao: { texto: "Próxima lição", r: 1.9, fazer: () => { estado.licao = (estado.licao + 1) % LICOES.length; som()?.tocar("escolher") } },
        mesa: { texto: "Trocar a visão", r: 1.5, fazer: () => { estado.modo = (estado.modo + 1) % MODOS.length; som()?.tocar("escolher") } }, palco: { texto: "Pedir aplausos", r: 1.6, fazer: () => som()?.palmas?.() },
      }[u.oque]
      if (P) sala.pontos.push({ x: onde.x, z: onde.z, ...P })
    }
  }
  // the play over the analysis table, in light
  let mesa = null
  const mm = marcas.find((o) => o.userData.tipo === "mesa")
  if (mm) {
    const luz = (cor, a = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(1.25), transparent: a < 1, opacity: a, depthWrite: a === 1 }), E = 0.94, linha = (x, z, w, d, y = 0.01) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), luz("#9fbcff")); m.position.set(x, y, z); mm.add(m) }
    for (const s of [-1, 1]) { linha(0, s * 0.65 * E, 2 * E, 0.014); linha(s * E, 0, 0.014, 1.3 * E); for (const y of [0.01, 0.17]) linha(s * (E + 0.05), 0, 0.012, 0.34, y) } linha(0, 0, 0.014, 1.3 * E)
    const anel = new THREE.Mesh(new THREE.RingGeometry(0.19, 0.205, 40).rotateX(-Math.PI / 2), luz("#9fbcff")); anel.position.y = 0.012; mm.add(anel)
    const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 2), luz("#ffffff")); mm.add(bola)
    const carros = CARROS.map((_, n) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.06), luz(n < 3 ? AZUL : LARANJA)); mm.add(m); return m })
    mesa = (t) => { const [x, z, y] = em(BOLA, t); bola.position.set(x * E, 0.05 + y * 0.9, z * E); carros.forEach((m, n) => { const [a, b] = em(CARROS[n], t), [c, d] = em(CARROS[n], t + 0.12); m.position.set(a * E, 0.03, b * E); if (Math.hypot(c - a, d - b) > 0.002) m.rotation.y = -Math.atan2(d - b, c - a) }) }
  }
  // the theatre's drapes and the spot that follows whoever is on the boards
  const panos = ["cortinaE", "cortinaD"].map((n) => modelo.getObjectByName(n)).filter(Boolean); let abre = 0, foco = null
  if (panos.length) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.85, 1, 32, 1, true).translate(0, -0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: "varying vec2 u; varying vec3 n; varying vec3 o; void main(){ u = uv; n = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(position, 1.0); o = m.xyz; gl_Position = projectionMatrix * m; }",
      // thin where the cone turns away from the eye, so it has no edge
      fragmentShader: "uniform float k; varying vec2 u; varying vec3 n; varying vec3 o; void main(){ float f = abs(dot(normalize(n), normalize(o))); gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * k * (0.06 + 0.16 * u.y) * smoothstep(0.0, 0.9, f) * smoothstep(0.0, 0.12, u.y), 1.0); }" }))
    const roda = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: cone.material.uniforms, vertexShader: VS, fragmentShader: "uniform float k; varying vec2 u; void main(){ float d = length(u - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * k * 0.42 * smoothstep(1.0, 0.72, d), 1.0); }" }))
    cone.renderOrder = roda.renderOrder = 3; cone.frustumCulled = false; sala.cena.add(cone, roda); foco = { cone, roda, x: 0, z: -4, k: cone.material.uniforms.k }
  }
  const DE = new THREE.Vector3(0, 5.3, 1.2), ATE = new THREE.Vector3(), BAIXO = new THREE.Vector3(0, -1, 0)
  let antes = null
  return {
    passo(seg, eu) {
      const dt = Math.min(0.1, Math.max(0, seg - (antes ?? seg))); antes = seg
      const s = relogio.segundo, [ox, , oz] = sala.onde ?? [0, 0, 0]
      estado.sentados = Boolean(eu?.sentado)
      for (const t of telas) {
        const q = QUADROS[t.oque], visto = q ? Math.floor(s * q) + (t.oque === "jogada" ? estado.modo * 1e9 : 0) : t.oque === "lousa" ? estado.licao : t.oque === "noar" ? +estado.sentados : 1
        if (visto !== t.visto) { t.visto = visto; DESENHO[t.oque](t.g, t.w, t.h, s); t.tex.needsUpdate = true }
      }
      mesa?.(s % CICLO)
      if (panos.length) {
        abre += ((eu ? 1 : 0) - abre) * Math.min(1, dt * 1.3); panos.forEach((p, n) => { p.scale.x = 1 - 0.84 * macio(entre(0, 1, abre)); p.position.x = (n ? 1 : -1) * 4.35 * (1 - p.scale.x) })
        const x = eu ? eu.x - ox : 0, z = eu ? eu.z - oz : 0, noPalco = eu && z < -2.35 && Math.abs(x) < 4.5; foco.k.value += ((noPalco ? 1 : 0) - foco.k.value) * Math.min(1, dt * 4)
        if (noPalco) { foco.x += (x - foco.x) * Math.min(1, dt * 7); foco.z += (z - foco.z) * Math.min(1, dt * 7) }
        ATE.set(foco.x, 0.57, foco.z); foco.roda.position.copy(ATE); foco.cone.position.copy(DE); const d = ATE.sub(DE), l = d.length(); foco.cone.scale.set(1, l, 1); foco.cone.quaternion.setFromUnitVectors(BAIXO, d.normalize())
      }
    },
  }
}
