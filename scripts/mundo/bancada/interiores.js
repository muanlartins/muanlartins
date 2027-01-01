// The places behind the square's doors: the cinema, with the lives on its screen, and the arcade, whose machines open the
// channel's own minigames. Each is a room of sala.js read from its model (blender/salas.py), brought in the first time
// somebody goes through its door.
import * as THREE from "three"
import { criarSala } from "./sala.js"
import { c } from "./visual.js"

export const INTERIORES = {
  cinema: { nome: "Cinema", sub: "Escolha uma live e sente", w: 12, d: 11, luz: 0.5, longe: 7.6, queda: 0.42, lugar: "cinema-dentro", acao: "Escolher a live", volta: "cinema" },
  fliperama: { nome: "Fliperama", sub: "Chega numa máquina e aperta E", w: 11, d: 9, luz: 0.62, longe: 6.8, queda: 0.44, lugar: "fliperama-dentro", volta: "fliperama" },
}
/** What each machine opens: pages the channel already has. */
export const MAQUINAS = {
  duelo: { nome: "Duelo", url: () => `/stream/duelo.html?site&lutadores=mundo_visita_a,mundo_visita_b&nomes=${encodeURIComponent("Você")},${encodeURIComponent(["Bento", "Kiko", "Pitanga", "Cacau"][Math.floor(Math.random() * 4)])}`, cor: "#ff806c", fala: "BOLA × BOLA", razao: 332 / 392 },
  corrida: { nome: "Corrida", url: "/stream/corrida.html?site&w=640&h=360", cor: "#5cc3a4", fala: "CORRIDA DE BOLINHAS", razao: 16 / 9 },
  torre: { nome: "Torre", url: "/aincrad/index.html", cor: "#5a78c9", fala: "ANDAR 1", razao: 16 / 9 },
}
const VS = "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"

/** A machine's picture: its name over something moving, drawn small and read as pixels. */
function telinha(id, n) {
  const t = document.createElement("canvas"); t.width = 152; t.height = 124
  const g = t.getContext("2d"), tex = new THREE.CanvasTexture(t), m = MAQUINAS[id]; tex.colorSpace = THREE.NoColorSpace; tex.magFilter = THREE.NearestFilter
  const desenhar = (s) => {
    g.fillStyle = "#0a1440"; g.fillRect(0, 0, 152, 124)
    g.fillStyle = "rgb(120 150 255 / .25)"; for (let i = 0; i < 26; i++) g.fillRect((i * 47 + Math.floor(s * (4 + (i % 3) * 5))) % 152, (i * 31) % 124, 2, 2)
    g.textAlign = "center"
    if (!m) { g.fillStyle = "#8fa4e8"; g.font = "700 15px 'Space Grotesk', sans-serif"; g.fillText("EM BREVE", 76, 58); g.fillStyle = "#ffc845"; for (let i = 0; i < 3; i++) if (Math.floor(s * 2 + n) % 4 > i) g.fillRect(62 + i * 11, 72, 6, 6); return (tex.needsUpdate = true) }
    if (id === "duelo") for (const [k, cor] of [[0, "#ff806c"], [1, "#85a7ff"]]) { const a = s * (1.7 + k * 0.4) + k * 2, x = 76 + Math.sin(a) * 46, y = 74 + Math.sin(a * 1.63 + k) * 26; g.fillStyle = cor; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = "#f4f5f7"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + Math.cos(s * 5 + k) * 11, y + Math.sin(s * 5 + k) * 11); g.lineTo(x + Math.cos(s * 5 + k) * 24, y + Math.sin(s * 5 + k) * 24); g.stroke() }
    if (id === "corrida") { g.strokeStyle = "#3f5fd0"; g.lineWidth = 3; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(j % 2 ? 150 : 2, 46 + j * 20); g.lineTo(j % 2 ? 22 : 130, 58 + j * 20); g.stroke() } for (let k = 0; k < 5; k++) { const v = ((s * (0.34 + k * 0.021) + k * 0.13) % 1) * 4, j = Math.floor(v), f = v - j; g.fillStyle = ["#ff806c", "#ffc845", "#97e4c6", "#ffb6cf", "#f4f5f7"][k]; g.beginPath(); g.arc(j % 2 ? 150 - f * 128 : 2 + f * 128, 40 + j * 20 + f * 12, 5, 0, 7); g.fill() } }
    if (id === "torre") for (let i = 0; i < 7; i++) { const w = 62 - i * 7; g.fillStyle = Math.floor(s * 2) % 7 === i ? "#ffc845" : i % 2 ? "#85a7ff" : "#5a78c9"; g.fillRect(76 - w / 2, 106 - i * 10, w, 8) }
    g.fillStyle = m.cor; g.font = "700 22px 'Space Grotesk', sans-serif"; g.fillText(m.nome.toUpperCase(), 76, 27)
    if (Math.floor(s * 1.6) % 2) { g.fillStyle = "#f4f5f7"; g.font = "600 9px 'Space Grotesk', sans-serif"; g.fillText("APERTE  E", 76, 119) }
    tex.needsUpdate = true
  }
  desenhar(0)
  return { desenhar, mat: new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, vertexShader: VS, fragmentShader: "uniform sampler2D t; varying vec2 u; void main(){ vec3 k = texture2D(t, u).rgb; k *= 0.9 + 0.1 * sin(u.y * 390.0); vec2 q = u - 0.5; gl_FragColor = vec4(k * 1.25 * (1.0 - dot(q, q) * 0.7), 1.0); }" }) }
}

/** The cinema's screen: the chosen live's picture, or a hole through which the player behind the picture shows. */
function telao() {
  const t = document.createElement("canvas"); t.width = 1280; t.height = 720
  const g = t.getContext("2d"), tex = new THREE.CanvasTexture(t); tex.colorSpace = THREE.NoColorSpace
  const u = { t: { value: tex }, furo: { value: 0 } }
  const escrever = (titulo, linha, img) => {
    const f = g.createRadialGradient(640, 330, 60, 640, 360, 760); f.addColorStop(0, "#2450d8"); f.addColorStop(1, "#001447"); g.fillStyle = f; g.fillRect(0, 0, 1280, 720)
    if (img) { g.drawImage(img, 0, (img.height - img.width * 9 / 16) / 2, img.width, img.width * 9 / 16, 0, 0, 1280, 720); const v = g.createLinearGradient(0, 430, 0, 720); v.addColorStop(0, "rgb(0 20 71 / 0)"); v.addColorStop(1, "rgb(0 20 71 / .92)"); g.fillStyle = v; g.fillRect(0, 430, 1280, 290) }
    g.fillStyle = "#f4f5f7"; g.textAlign = "center"; g.font = "500 62px 'Space Grotesk', sans-serif"; g.fillText(titulo, 640, img ? 640 : 350, 1180); g.font = "400 32px 'Space Grotesk', sans-serif"; g.fillStyle = "#bcd0ff"; g.fillText(linha, 640, img ? 688 : 412, 1180)
    tex.needsUpdate = true
  }
  return { escrever, furo: (s) => (u.furo.value = s ? 1 : 0), mat: new THREE.ShaderMaterial({ uniforms: u, blending: THREE.NoBlending, vertexShader: VS, fragmentShader: "uniform sampler2D t; uniform float furo; varying vec2 u; void main(){ gl_FragColor = furo > 0.5 ? vec4(0.0) : vec4(texture2D(t, u).rgb * 1.1, 1.0); }" }) }
}

export async function criarInterior(nome, { ler, pintura, hora, alinhar, final, abrirTela }) {
  const k = INTERIORES[nome], modelo = await ler("sala-" + nome)
  modelo.traverse((o) => o.isMesh && alinhar(o.geometry))
  const sala = criarSala({ pintura, hora, w: k.w, d: k.d, meiaLuz: k.luz }); sala.cena.add(modelo); modelo.updateMatrixWorld(true)
  sala.vestir(modelo) // before the screens go in, which keep a material of their own
  const marcas = []; modelo.traverse((o) => o.userData.tipo && marcas.push(o))
  const telas = [], onde = new THREE.Vector3(), virado = new THREE.Vector3(), luzes = [], solidos = []; let n = 0, grande = null, mesa = null, porta = { x: 0, z: k.d / 2 - 0.9 }
  for (const o of marcas) {
    const u = o.userData; o.getWorldPosition(onde); o.getWorldDirection(virado); const giro = Math.atan2(virado.x, virado.z)
    if (u.tipo === "luz") luzes.push({ p: onde.clone(), cor: c(u.cor), raio: u.raio * 1.3, forca: 1.1 })
    if (u.tipo === "solido") solidos.push({ x: onde.x, z: onde.z, w: u.larg, d: u.fundo, giro })
    if (u.tipo === "sair") porta = { x: onde.x, z: onde.z }
    if (u.tipo === "assento") sala.assentos.push({ x: onde.x, z: onde.z, giro: giro + u.giro, alto: u.alto, texto: "Sentar", r: 1.3, plateia: nome === "cinema" })
    if (u.tipo === "maquina") {
      const t = telinha(u.jogo, n++), p = new THREE.Mesh(new THREE.PlaneGeometry(u.larg, u.alto), t.mat); p.rotation.x = -0.21; o.add(p); telas.push(t)
      const m = MAQUINAS[u.jogo]
      sala.pontos.push({ x: onde.x + virado.x * 0.75, z: onde.z + virado.z * 0.75, r: 1, texto: m ? `Jogar ${m.nome}` : "Essa máquina chega em breve", fazer: m && (() => abrirTela(m)) })
    }
    if (u.tipo === "cinema") { mesa = telao(); grande = new THREE.Mesh(new THREE.PlaneGeometry(u.larg, u.alto), mesa.mat); o.add(grande); mesa.escrever("Em cartaz: as lives do canal", "Escolha uma e sente onde quiser") }
  }
  const AX = { n: [0, -1, k.d / 2], s: [0, 1, k.d / 2], o: [-1, 0, k.w / 2], l: [1, 0, k.w / 2] }
  for (const o of modelo.children) { const a = AX[o.name]; if (!a) continue; sala.paredes.push({ o, nx: a[0], nz: a[1], longe: a[2] }); o.traverse((m) => { if (m.isMesh) m.castShadow = false }) }
  const base = new THREE.Mesh(new THREE.BoxGeometry(k.w + 0.4, 0.4, k.d + 0.4).translate(0, -0.215, 0), new THREE.MeshBasicMaterial({ color: c("#3a2a66") })); sala.cena.add(base)
  luzes.push({ p: new THREE.Vector3(0, 2.6, 0.5), cor: c("#ffdcc0"), raio: 7, forca: 0.35 }); sala.luzes(luzes); sala.obstaculos(solidos)

  // ---------------------------------------------------------------- the live on the screen: YouTube's own player, behind the picture
  let filme = null, visto = -1
  const quadro = document.createElement("iframe"); quadro.className = "filme"; quadro.allow = "autoplay; encrypted-media"; quadro.hidden = true; quadro.tabIndex = -1; quadro.title = "A live na tela do cinema"
  if (grande) document.body.append(quadro)
  const Q = new THREE.Vector3(), L = 1280, A = 720
  /** The player laid exactly over the screen's four corners. */
  function encaixar(camera) {
    const { width: w, height: h } = grande.geometry.parameters, p = []
    for (const [x, y] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { Q.set((x * w) / 2, (y * h) / 2, 0); grande.localToWorld(Q); Q.project(camera); if (Q.z > 1) return (quadro.style.visibility = "hidden"); p.push([(Q.x * 0.5 + 0.5) * innerWidth, (0.5 - Q.y * 0.5) * innerHeight]) }
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / D, i = (dx1 * sy - sx * dy1) / D
    quadro.style.visibility = "visible"
    quadro.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / L, (y1 - y0 + g * y1) / L, 0, g / L, (x3 - x0 + i * x3) / A, (y3 - y0 + i * y3) / A, 0, i / A, 0, 0, 1, 0, x0, y0, 0, 1].join()})`
  }
  return {
    ...k, id: nome, sala, porta, grande, get filme() { return filme },
    passar(live) {
      filme = live
      if (!live) { quadro.hidden = true; quadro.removeAttribute("src"); mesa.furo(false); final.furo(false); return }
      const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => mesa.escrever(live.titulo, live.quando, i); i.src = `https://i.ytimg.com/vi/${live.video}/hqdefault.jpg`; mesa.escrever(live.titulo, live.quando)
      quadro.src = `https://www.youtube-nocookie.com/embed/${live.video}?autoplay=1&controls=0&rel=0&modestbranding=1&playsinline=1&disablekb=1`; quadro.hidden = false; mesa.furo(true); final.furo(true)
    },
    /** Going out: what's on stops. */
    sair() { if (filme) this.passar(null) },
    passo(camera, seg) { sala.passo(camera, seg); const q = Math.floor(seg * 12); if (q !== visto) { visto = q; for (const t of telas) t.desenhar(seg) } if (filme) encaixar(camera) },
  }
}
