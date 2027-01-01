// The places behind the square's doors: the cinema, with the lives on its screen, and the arcade, whose machines open the
// channel's own minigames. Each is a room of sala.js read from its model (blender/salas.py), brought in the first time
// somebody goes through its door.
import * as THREE from "three"
import { criarSala } from "./sala.js"
import { criarCenario } from "./cenarios.js"
import { c } from "./visual.js"

export const INTERIORES = {
  cinema: { nome: "Cinema", sub: "Escolha uma live e sente", w: 12, d: 11, luz: 0.5, longe: 7.6, queda: 0.42, lugar: "cinema-dentro", acao: "Escolher a live", volta: "cinema" },
  fliperama: { nome: "Fliperama", sub: "Chega numa máquina e aperta E", w: 11, d: 9, luz: 0.62, longe: 6.8, queda: 0.44, lugar: "fliperama-dentro", volta: "fliperama" },
  oficina: { nome: "Oficina", sub: "O que está sendo feito e o que vem aí", w: 11, d: 9, luz: 0.7, longe: 6.8, queda: 0.44, lugar: "oficina-dentro", acao: "Ver o que vem aí", volta: "oficina" },
  festa: { nome: "Casa da Festa", sub: "Chega aí, a porta tá aberta", longe: 6.4, queda: 0.52, lugar: "festa-dentro", volta: "festa" }, // festa.js
  ginasio: { nome: "Ginásio", sub: "Treino aberto o dia todo", longe: 5.6, queda: 0.36, lugar: "ginasio-dentro", volta: "ginasio" }, // ginasio.js
  tribunal: { nome: "Tribunal", sub: "Ordem no recinto!", w: 12, d: 10.4, luz: 0.8, longe: 7.2, queda: 0.44 },
  escola: { nome: "Escola", sub: "A lição está na lousa", w: 11.4, d: 9.4, luz: 0.86, longe: 6.8, queda: 0.44 },
  teatro: { nome: "Teatro", sub: "O palco é de quem subir", w: 13, d: 12.4, luz: 0.52, longe: 7.8, queda: 0.4 },
  estudio: { nome: "Estúdio", sub: "Puxe uma cadeira e sente", w: 11, d: 9, luz: 0.64, longe: 6.8, queda: 0.44 },
  analise: { nome: "Sala de Análise", sub: "Cada jogada, de todo lado", w: 11.4, d: 9.6, luz: 0.66, longe: 7, queda: 0.44 },
  consultorio: { nome: "Consultório", sub: "Respira, sem pressa", w: 9.6, d: 8.2, luz: 0.82, longe: 6.4, queda: 0.46 },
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
    if (id.startsWith("obra")) { // the workshop's monitors: something being made, turning in wire
      const k = +id[4]; g.fillStyle = "#0a1440"; g.fillRect(0, 0, 152, 124); g.strokeStyle = "rgb(120 150 255 / .22)"; g.lineWidth = 1; for (let x = 0; x < 152; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 124); g.stroke() } for (let y = 6; y < 124; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(152, y); g.stroke() }
      const perfil = [[[10, 42], [26, 30], [26, 4], [34, 0], [14, -22], [12, -40], [0, -44]], [[0, 30], [20, 26], [30, 8], [28, -8], [18, -24], [0, -30]], [[34, 34], [34, 10], [26, 10], [26, -8], [18, -8], [18, -26], [0, -46]]][k % 3], N = 12, a0 = s * 0.7, cor = ["#85a7ff", "#ff9fbf", "#97e4c6"][k % 3]
      const P = (r, y, i) => { const a = a0 + (i / N) * Math.PI * 2; return [76 + Math.cos(a) * r, 64 - y * -1 + Math.sin(a) * r * 0.28] }, feito = Math.floor((s * 1.5) % (perfil.length + 5))
      g.strokeStyle = cor; g.lineWidth = 1.2; perfil.forEach(([r, y], j) => { if (j > feito) return; g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(...P(r, y, i)); g.stroke(); if (j) for (let i = 0; i < N; i++) { g.beginPath(); g.moveTo(...P(...perfil[j - 1], i)); g.lineTo(...P(r, y, i)); g.stroke() } })
      g.fillStyle = "#26356e"; g.fillRect(12, 112, 128, 4); g.fillStyle = cor; g.fillRect(12, 112, 128 * Math.min(1, feito / perfil.length), 4)
      return (tex.needsUpdate = true)
    }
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

/** The workshop's wall: what comes next and what just came out, on paper cards. */
function mural(larg, alto) {
  const t = document.createElement("canvas"); t.width = 1400; t.height = Math.round((1400 * alto) / larg)
  const g = t.getContext("2d"), tex = new THREE.CanvasTexture(t); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8
  const linhas = (s, w, n) => { const r = []; let l = ""; for (const p of s.split(" ")) { if (g.measureText(l + p).width > w && l) { r.push(l.trim()); l = "" } l += p + " " } r.push(l.trim()); if (r.length > n) { r.length = n; r[n - 1] += "…" } return r }
  function desenhar({ vem, pronto }) {
    g.fillStyle = "#d9b27e"; g.fillRect(0, 0, t.width, t.height); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? "rgb(140 90 50 / .16)" : "rgb(255 235 200 / .2)"; g.fillRect((i * 733) % 1400, (i * 389) % t.height, 5, 3) }
    const bloco = (titulo, itens, x, w, cor, col) => {
      g.textAlign = "left"; g.fillStyle = cor; g.fillRect(x, 30, w, 62); g.fillStyle = "#f4f5f7"; g.font = "500 40px 'Space Grotesk', sans-serif"; g.fillText(titulo, x + 20, 75)
      const W = (w - 16 * (col - 1)) / col, A = (t.height - 138) / 2 - 8
      itens.slice(0, col * 2).forEach((it, i) => { const X = x + (i % col) * (W + 16), Y = 108 + Math.floor(i / col) * (A + 16); g.save(); g.translate(X + W / 2, Y + A / 2); g.rotate(((i * 7 + col) % 5 - 2) * 0.008); g.fillStyle = "rgb(90 50 20 / .3)"; g.fillRect(-W / 2 + 6, -A / 2 + 8, W, A); g.fillStyle = ["#fffaf0", "#fff3c4", "#e3ecff", "#ffe3ea"][(i + col) % 4]; g.fillRect(-W / 2, -A / 2, W, A); g.fillStyle = "#001447"; g.font = "500 27px 'Space Grotesk', sans-serif"; linhas(it.title, W - 36, 3).forEach((l, j) => g.fillText(l, -W / 2 + 18, -A / 2 + 52 + j * 32)); g.fillStyle = cor; g.beginPath(); g.arc(0, -A / 2 + 10, 9, 0, 7); g.fill(); g.restore() })
    }
    bloco("Vem aí", vem, 30, 640, "#002fa7", 2); bloco("Acabou de sair", pronto, 700, 670, "#2a8f6c", 2); tex.needsUpdate = true
  }
  desenhar({ vem: [], pronto: [] })
  fetch("/roadmap.json").then((r) => r.json()).then(desenhar).catch(() => { /* the cork alone */ })
  return new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, vertexShader: VS, fragmentShader: "uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb * vec3(0.97, 0.93, 0.9), 1.0); }" })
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

export async function criarInterior(nome, { ler, pintura, hora, alinhar, final, abrirTela, verRoadmap, mundo, som = () => null }) {
  const k = INTERIORES[nome], modelo = await ler("sala-" + nome)
  modelo.traverse((o) => o.isMesh && alinhar(o.geometry))
  const sala = criarSala({ pintura, hora, w: k.w, d: k.d, meiaLuz: k.luz, mundo }); sala.cena.add(modelo); modelo.updateMatrixWorld(true)
  sala.vestir(modelo); if (nome === "consultorio") sala.pintar(modelo, "#e08f78") // before the screens go in, which keep a material of their own
  const marcas = []; modelo.traverse((o) => o.userData.tipo && marcas.push(o))
  const telas = [], onde = new THREE.Vector3(), virado = new THREE.Vector3(), luzes = [], solidos = [], pisos = []; let n = 0, grande = null, mesa = null, porta = { x: 0, z: k.d / 2 - 0.9 }
  for (const o of marcas) {
    const u = o.userData; o.getWorldPosition(onde); o.getWorldDirection(virado); const giro = Math.atan2(virado.x, virado.z)
    if (u.tipo === "luz") luzes.push({ p: onde.clone(), cor: c(u.cor), raio: u.raio * 1.3, forca: 1.1 })
    if (u.tipo === "solido") solidos.push({ x: onde.x, z: onde.z, w: u.larg, d: u.fundo, giro })
    if (u.tipo === "piso") pisos.push({ x: onde.x, z: onde.z, w: u.larg, d: u.fundo, alto: u.alto })
    if (u.tipo === "sair") porta = { x: onde.x, z: onde.z }
    if (u.tipo === "assento") sala.assentos.push({ x: onde.x, z: onde.z, giro: giro + u.giro, alto: u.alto + 0.04, texto: "Sentar", r: 1.3, plateia: nome === "cinema" || nome === "teatro" })
    if (u.tipo === "quadro") { o.add(new THREE.Mesh(new THREE.PlaneGeometry(u.larg, u.alto), mural(u.larg, u.alto))); sala.pontos.push({ x: onde.x, z: onde.z + 1.1, r: 1.7, texto: k.acao, fazer: () => verRoadmap() }) }
    if (u.tipo === "maquina") {
      const obra = u.jogo.startsWith("obra"), t = telinha(u.jogo, n++), p = new THREE.Mesh(new THREE.PlaneGeometry(u.larg, u.alto), t.mat); if (!obra) p.rotation.x = -0.21; o.add(p); telas.push(t)
      if (obra) continue
      const m = MAQUINAS[u.jogo]
      sala.pontos.push({ x: onde.x + virado.x * 0.75, z: onde.z + virado.z * 0.75, r: 1, texto: m ? `Jogar ${m.nome}` : "Essa máquina chega em breve", fazer: m && (() => abrirTela(m)) })
    }
    if (u.tipo === "cinema") { mesa = telao(); grande = new THREE.Mesh(new THREE.PlaneGeometry(u.larg, u.alto), mesa.mat); o.add(grande); mesa.escrever("Em cartaz: as lives do canal", "Escolha uma e sente onde quiser") }
  }
  const AX = { n: [0, -1, k.d / 2], s: [0, 1, k.d / 2], o: [-1, 0, k.w / 2], l: [1, 0, k.w / 2] }
  for (const o of modelo.children) { const a = AX[o.name]; if (!a) continue; sala.paredes.push({ o, nx: a[0], nz: a[1], longe: a[2] }); o.traverse((m) => { if (m.isMesh) m.castShadow = false }) }
  if (!mundo) { const base = new THREE.Mesh(new THREE.BoxGeometry(k.w + 0.4, 0.4, k.d + 0.4).translate(0, -0.215, 0), new THREE.MeshBasicMaterial({ color: c("#3a2a66") })); sala.cena.add(base) }
  luzes.push({ p: new THREE.Vector3(0, 2.6, 0.5), cor: c("#ffdcc0"), raio: 7, forca: 0.35 }); sala.luzes(luzes); sala.obstaculos(solidos, pisos)
  const cenario = marcas.some((o) => ["visor", "ponto"].includes(o.userData.tipo)) ? criarCenario(nome, { sala, modelo, marcas, som }) : null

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
    passo(camera, seg, eu) { sala.passo(camera, seg); cenario?.passo(seg, eu); const q = Math.floor(seg * 12); if (q !== visto) { visto = q; for (const t of telas) t.desenhar(seg) } if (filme) encaixar(camera) },
  }
}
