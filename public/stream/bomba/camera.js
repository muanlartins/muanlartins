// The Bomba on his camera (see tempo.js): a layer of filtros.html over whatever filter is on, or none, as Santa's
// sleigh (treno.js). The picture jolts as the bomb lands and shakes with the blast; then the box is full of smoke with
// two cartoon eyes blinking where his are; the smoke is blown off and he's there with his hair on end, smoking, and
// patches of ash on his face and shirt (drawn patches, his face showing between them, never a darkened face); at the
// end a shake takes it all off.
//
// Three drawings on him: behind him (the hair: the body mask hides it where he is), on him (the soot: only where he is)
// and over everything (the smoke, the eyes). They follow his face by the page's landmarks; without a face they keep the
// last place, or the middle of the box.
//
//   criarBombaNaCamera({ THREE, uniforms, GLSL_COMMON, VERT, quad, toScreen, W, H, sacudir, deslocar })
//     tocar({ id, desde }), parar()
//     quer(now)     { camera, mascara, rosto }: what it needs of the page now
//     visivel       something of it shows (the page must draw the camera under it)
//     atualizar(faceLm, now, recorte)   once a frame (recorte: he's cut out, in a scene's room)
//     atras(renderer, ortho), sobre(renderer, ortho), livre(renderer, ortho)
import { T, suave, mola, acaso } from "./tempo.js"
import { bolas, fio, NAVY, PAPEL } from "./arte.js"

const L = 960
const A = 540

export function criarBombaNaCamera({ THREE, uniforms, GLSL_COMMON, VERT, quad, toScreen, sacudir, deslocar }) {
  let pedido = null
  let t = -1
  let visivel = false
  let tremeu = false
  // where his face is: centre of the eyes' line, half width, half height, turn, the two eyes
  const rosto = { x: L / 2, y: A * 0.42, w: 92, h: 122, a: 0, olhos: [[L / 2 - 38, A * 0.42], [L / 2 + 38, A * 0.42]] }

  function camada(ondeEle) {
    const tela = document.createElement("canvas")
    tela.width = L
    tela.height = A
    const tex = new THREE.CanvasTexture(tela)
    tex.colorSpace = THREE.NoColorSpace
    tex.minFilter = tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = false
    const cena = quad(
      new THREE.ShaderMaterial({
        uniforms: { uCam: uniforms.uCam, uMask: uniforms.uMask, uCover: uniforms.uCover, uAspect: uniforms.uAspect, uMaskShift: uniforms.uMaskShift, uArte: { value: tex } },
        vertexShader: VERT,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        fragmentShader: /* glsl */ `
          ${GLSL_COMMON}
          uniform sampler2D uArte;
          uniform vec2 uMaskShift;
          void main() {
            vec4 c = texture2D(uArte, vUv);
            float corpo = smoothstep(0.35, 0.7, max(maskAt(vUv, 0.0), maskAt(vUv - uMaskShift, 0.0)));
            gl_FragColor = vec4(c.rgb, c.a * ${{ fora: "(1.0 - corpo)", dentro: "corpo", tudo: "1.0" }[ondeEle]});
          }`,
      }),
    )
    return { g: tela.getContext("2d"), tex, cena, sujo: false }
  }
  let camadas = null // made on the first bomb
  const limpar = (c) => {
    if (c.sujo) {
      c.g.clearRect(0, 0, L, A)
      c.tex.needsUpdate = true
    }
    c.sujo = false
  }

  function medirRosto(lm) {
    if (!lm) return
    const P = (i) => {
      const [x, y] = toScreen(lm[i].x, lm[i].y)
      return [x * L, (1 - y) * A]
    }
    const meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const olhos = [meio(P(33), P(133)), meio(P(362), P(263))].sort((a, b) => a[0] - b[0])
    const topo = P(10)
    const queixo = P(152)
    const e = P(234)
    const d = P(454)
    const c = meio(...olhos)
    Object.assign(rosto, { x: c[0], y: c[1], w: Math.hypot(e[0] - d[0], e[1] - d[1]) / 2, h: Math.hypot(topo[0] - queixo[0], topo[1] - queixo[1]) / 2, olhos })
    // (upright is 0: the chin under the forehead)
    rosto.a = -Math.atan2(queixo[0] - topo[0], queixo[1] - topo[1])
  }
  const noRosto = (g, f) => {
    g.save()
    g.translate(rosto.x, rosto.y)
    g.rotate(rosto.a)
    f()
    g.restore()
  }

  // The hair blown up and back: locks out of the head, each its own length, still quivering.
  function cabelo(g) {
    const k = mola(t, T.sopro - 200, T.sopro + 260) * (1 - suave(t, T.limpa, T.limpa + 380))
    if (k <= 0) return
    const { w, h } = rosto
    noRosto(g, () => {
      g.translate(0, -h * 0.35)
      g.lineJoin = "round"
      for (const fundo of [true, false]) {
        const N = fundo ? 15 : 12
        for (let i = 0; i < N; i++) {
          const a = -Math.PI / 2 + ((i + 0.5) / N - 0.5) * (fundo ? 3.7 : 3.2)
          const c = (fundo ? 1.55 + 0.55 * acaso(i + 3) : 1.25 + 0.45 * acaso(i + 33)) * h * k * (0.82 + 0.18 * Math.abs(Math.sin(a)))
          const torto = (acaso(i + 70) - 0.5) * 0.5 + Math.sin(t / 90 + i * 2) * 0.025
          const larg = 0.19
          const q = w * 0.85
          g.beginPath()
          g.moveTo(Math.cos(a - larg) * q, Math.sin(a - larg) * q)
          g.quadraticCurveTo(Math.cos(a - larg * 0.5) * c * 0.7, Math.sin(a - larg * 0.5) * c * 0.7, Math.cos(a + torto * 0.5) * c, Math.sin(a + torto * 0.5) * c)
          g.quadraticCurveTo(Math.cos(a + larg * 0.9) * c * 0.66, Math.sin(a + larg * 0.9) * c * 0.66, Math.cos(a + larg) * q, Math.sin(a + larg) * q)
          g.closePath()
          g.fillStyle = fundo ? "#1c1b27" : "#35313c"
          g.fill()
          g.lineWidth = 2.5
          g.strokeStyle = "#111019"
          g.stroke()
          // a tip still burning, dying out
          const brasa = 1 - suave(t, T.sopro + 300 + 1500 * acaso(i), T.sopro + 900 + 1700 * acaso(i))
          if (!fundo && brasa > 0) {
            g.globalAlpha = brasa
            g.fillStyle = i % 2 ? "#ff9a3a" : "#ffd23f"
            g.beginPath()
            g.arc(Math.cos(a + torto * 0.5) * c, Math.sin(a + torto * 0.5) * c, w * 0.045, 0, Math.PI * 2)
            g.fill()
            g.globalAlpha = 1
          }
        }
      }
    })
  }

  // The soot: ash rubbed on, not painted: each smudge a picture made once of many soft strokes one way, worn through
  // by others, with a finger's drag in it and specks round it. [x, y, rx, ry, turn] in his face's halves (0, 0 between
  // the eyes), away from the eyes and leaving most of the face; then the shirt's.
  const MANCHAS = [
    [-0.62, 0.5, 0.38, 0.27, -0.55], [0.64, 0.74, 0.4, 0.25, 0.5], [0.2, -0.52, 0.5, 0.17, -0.12], [0.02, 0.44, 0.17, 0.13, 0.2], [-0.25, 1.2, 0.34, 0.13, 0.15],
    [-1.5, 2.1, 0.95, 0.36, 0.35], [0.5, 2.5, 0.8, 0.34, -0.2], [1.75, 2, 0.9, 0.38, -0.45], [-0.6, 3.1, 0.9, 0.36, 0.1], [-2.6, 2.7, 0.8, 0.45, 0.6], [2.7, 2.8, 0.8, 0.45, -0.6],
  ]
  let pinceis = null
  const fazerPinceis = () =>
    Array.from({ length: 5 }, (_, n) => {
      const c = document.createElement("canvas")
      c.width = 360
      c.height = 240
      const g = c.getContext("2d")
      const r = (i) => acaso(n * 1000 + i)
      g.translate(180, 120)
      const risco = (i, larg, cor, alfa, comp = 1) => {
        const a = r(i) * Math.PI * 2
        const q = Math.sqrt(r(i + 1)) * 0.8
        const x = Math.cos(a) * q * 105
        const y = Math.sin(a) * q * 58
        const meio = (34 + 52 * r(i + 2)) * comp * (1 - q * 0.45)
        g.globalAlpha = alfa
        g.strokeStyle = cor
        g.lineWidth = larg
        g.lineCap = "round"
        g.beginPath()
        g.moveTo(x - meio, y + (r(i + 3) - 0.5) * 12)
        g.quadraticCurveTo(x, y - 7 + r(i + 4) * 14, x + meio, y + (r(i + 5) - 0.5) * 12)
        g.stroke()
      }
      g.filter = "blur(7px)"
      for (let i = 0; i < 60; i++) risco(i * 6, 16 + 18 * r(i + 400), i % 4 ? "#34343d" : "#6c6c77", 0.2, 0.8)
      g.filter = "blur(2.5px)"
      for (let i = 0; i < 40; i++) risco(400 + i * 6, 4 + 6 * r(i + 500), i % 3 ? "#2b2b34" : "#85858f", 0.2, 0.7)
      // worn through, and two fingers dragged across
      g.globalCompositeOperation = "destination-out"
      for (let i = 0; i < 12; i++) risco(800 + i * 6, 3 + 5 * r(i + 600), "#000", 0.3, 0.8)
      for (const y of [-14, 12]) {
        g.globalAlpha = 0.6
        g.lineWidth = 9
        g.beginPath()
        g.moveTo(10, y - 8)
        g.quadraticCurveTo(70, y - 4, 160, y + 10)
        g.stroke()
      }
      g.globalCompositeOperation = "source-over"
      g.filter = "none"
      for (let i = 0; i < 46; i++) {
        const a = r(i + 900) * Math.PI * 2
        const q = 0.45 + 0.6 * r(i + 950)
        g.globalAlpha = 0.75 * (1.1 - q * 0.6)
        g.fillStyle = "#2b2b34"
        g.beginPath()
        g.arc(Math.cos(a) * q * 150, Math.sin(a) * q * 92, 0.8 + 2.4 * r(i + 980) ** 3, 0, Math.PI * 2)
        g.fill()
      }
      return c
    })
  function fuligem(g) {
    const k = 1 - suave(t, T.limpa, T.limpa + 620)
    if (k <= 0) return
    pinceis ??= fazerPinceis()
    const { w, h } = rosto
    noRosto(g, () =>
      MANCHAS.forEach(([x, y, rx, ry, gira], n) => {
        const cai = suave(t, T.limpa + acaso(n) * 200, T.limpa + 620)
        g.save()
        g.globalAlpha = k
        g.translate(x * w, y * h + cai * h * 0.5)
        g.rotate(gira)
        g.drawImage(pinceis[n % 5], -rx * w * 1.4, -ry * h * 1.7, rx * w * 2.8, ry * h * 3.4)
        g.restore()
      }),
    )
  }

  // The smoke filling the box (only round him when he's cut out of it), blown off to the sides.
  function fumaca(g, recorte) {
    const sai = suave(t, T.sopro, T.sopro + 900)
    if (sai >= 1) return
    const s = t / 1000
    const lista = []
    const N = recorte ? 34 : 70
    for (let i = 0; i < N; i++) {
      const a = acaso(i + 11) * Math.PI * 2
      const q = Math.sqrt((i + 0.5) / N)
      const x0 = recorte ? rosto.x + Math.cos(a) * q * rosto.w * 2.1 : L / 2 + Math.cos(a) * q * L * 0.62
      const y0 = recorte ? rosto.y + Math.sin(a) * q * rosto.h * 1.9 : A / 2 + Math.sin(a) * q * A * 0.66
      const fuga = Math.atan2(y0 - rosto.y - rosto.h * 0.6, x0 - rosto.x)
      const vai = sai * sai * 620 + sai * 120
      const r = (recorte ? rosto.w * 0.75 : 104) * (0.8 + 0.4 * acaso(i + 90)) * (1 - 0.75 * sai)
      lista.push({ x: x0 + Math.cos(fuga) * vai + Math.sin(s * 1.1 + i) * 7, y: y0 + Math.sin(fuga) * vai + Math.cos(s * 0.9 + i * 2) * 6, r, cor: i % 3 ? "#2b2a38" : "#353345", luz: i % 3 ? "#343242" : "#403e50" })
    }
    if (!recorte && sai === 0) {
      g.fillStyle = "#1c1b27"
      g.fillRect(0, 0, L, A)
    }
    bolas(g, lista, { rim: "#1c1b27", borda: 4, parte: 0.6 })
  }
  function olhos(g) {
    const k = mola(t, T.olhos, T.olhos + 160) * (1 - suave(t, T.sopro, T.sopro + 120))
    if (t < T.olhos || k <= 0) return
    // open, looking to one side, a blink, the other, a blink, at us
    const pisca = [T.olhos + 700, T.olhos + 980].reduce((m, em) => Math.min(m, Math.abs(t - em - 60) < 60 ? 0.08 : 1), 1)
    const d = t - T.olhos
    const olha = d < 260 ? 0 : d < 700 ? -1 : d < 1040 ? 1 : 0
    const r = rosto.w * 0.36
    for (const [x, y] of rosto.olhos) {
      g.save()
      g.translate(x, y)
      g.rotate(rosto.a)
      g.scale(k, k * pisca)
      g.fillStyle = PAPEL
      g.beginPath()
      g.ellipse(0, 0, r, r * 1.18, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = NAVY
      g.beginPath()
      g.arc(olha * r * 0.42, 0, r * 0.42, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = PAPEL
      g.beginPath()
      g.arc(olha * r * 0.42 - r * 0.13, -r * 0.15, r * 0.12, 0, Math.PI * 2)
      g.fill()
      g.restore()
    }
  }
  // Threads of smoke off the hair's tips.
  function fumacinha(g) {
    const k = suave(t, T.sopro + 300, T.sopro + 900) * (1 - suave(t, T.limpa - 200, T.limpa + 300))
    if (k <= 0) return
    for (const [lado, sai, alto, larg] of [[-0.8, 1.4, 1.1, 0.13], [-0.25, 1.7, 1.5, 0.17], [0.35, 1.65, 1.25, 0.15], [0.85, 1.35, 1, 0.12]]) {
      const c = rosto.h * sai
      fio(g, rosto.x + Math.sin(rosto.a) * c + lado * rosto.w, rosto.y - Math.cos(rosto.a) * c, rosto.h * alto, rosto.w * larg, t, lado * 5, k)
    }
  }
  // (by the clock, not by the last frame: with the camera closed no frame comes to end it)
  const vale = () => !!pedido && Date.now() - pedido.desde <= T.fim

  return {
    tocar(p) {
      if (!p?.desde || Date.now() - p.desde > T.fim) return
      pedido = p
      tremeu = false
      camadas ??= { atras: camada("fora"), sobre: camada("dentro"), livre: camada("tudo") }
    },
    parar() {
      pedido = null
    },
    quer() {
      const q = vale() ? Date.now() - pedido.desde : -1
      // (the camera and the face from the start: opening it and finding him take a few seconds)
      return { camera: vale(), rosto: q > 1500, mascara: q > T.fumaca - 1200 }
    },
    get visivel() {
      return visivel && vale()
    },
    atualizar(lm, now, recorte) {
      t = pedido ? Date.now() - pedido.desde : -1
      if (t > T.fim) pedido = null
      if (!pedido) {
        if (visivel) Object.values(camadas).forEach(limpar)
        visivel = false
        return
      }
      if (t > 1500) medirRosto(lm)
      // the knock on his head, then the blast
      const u = (t - T.toca) / 420
      if (u > 0 && u < 1) deslocar(0, -46 * Math.sin(u * Math.PI) * (1 - u))
      if (!tremeu && t > T.explode) {
        tremeu = true
        sacudir(1800, 30, now)
      }
      visivel = t > T.toca && t < T.fim
      for (const c of Object.values(camadas)) c.g.clearRect(0, 0, L, A)
      const { atras, sobre, livre } = camadas
      if (t > T.fumaca) {
        cabelo(atras.g)
        if (t > T.sopro - 100) fuligem(sobre.g)
        fumaca(livre.g, recorte)
        olhos(livre.g)
        fumacinha(livre.g)
      }
      for (const c of Object.values(camadas)) {
        c.sujo = true
        if (t > T.fumaca) c.tex.needsUpdate = true
      }
    },
    atras(renderer, ortho) {
      if (visivel && t > T.sopro - 200) renderer.render(camadas.atras.cena, ortho)
    },
    sobre(renderer, ortho) {
      if (visivel && t > T.sopro - 100) renderer.render(camadas.sobre.cena, ortho)
    },
    livre(renderer, ortho) {
      if (visivel && t > T.fumaca) renderer.render(camadas.livre.cena, ortho)
    },
  }
}
