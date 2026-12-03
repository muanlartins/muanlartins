// Santa's sleigh behind Luan on the camera (2026-12-03, an idea of neilahm's that Luan wanted "passivamente no fundo da
// minha câmera"): now and then, while the dock's "Trenó no fundo" is on, a cartoon sleigh pulled by four reindeer
// (Rudolph in front, his nose lit) flies across the background, Santa waving, a trail of gold sparkles behind, its
// bells ringing softly. It passes behind him: the body mask hides it wherever he is (and the hat, drawn later, goes over
// it), so it needs the camera and the mask only for the few seconds it's crossing. filtros.html opens the camera a
// little before each pass (`querCamera`), asks for the mask (`querMascara`) and starts it once a fresh mask has come.
//
// It's drawn on a 2D canvas the size of the camera's box, once a frame while it's crossing, and laid over the camera
// where the mask says he isn't. A pass every ?treno= minutes (4), give or take a quarter, the first ~20 s after it's
// turned on; the dock's "Passar o trenó" (key T in a browser) sends one now. Each pass flies the other way from the
// last, at its own height, about his head's, so it passes behind it.
//
//   criarTreno({ THREE, uniforms, GLSL_COMMON, VERT, quad, q })
//     ligar(sim)            the dock's switch
//     agora()               a pass as soon as the mask is there
//     tick(now, maskTime)   the schedule, every frame, camera or not
//     querCamera(now), querMascara(now), visivel
//     atualizar(now, sons)  moves and draws it (sons: { ctx, saida } to ring its bells, or null)
//     desenhar(renderer, ortho)   behind him, right after a filter's own "atras"
//     estado                for the HUD
//
// The drawing is treno-arte.js's, shared with the stand's Christmas Pix.
import { arteDoTreno } from "./treno-arte.js"

const LARG = 960
const ALT = 540
const DURA = 8.5 // s across the box
const ESPERA_MAX = 8000 // ms waiting for a mask before giving up on a pass
const ANTES = 2500 // ms the camera opens before a pass

export function criarTreno({ THREE, uniforms, GLSL_COMMON, VERT, quad, q }) {
  const tela = document.createElement("canvas")
  tela.width = LARG
  tela.height = ALT
  const g = tela.getContext("2d")
  const tex = new THREE.CanvasTexture(tela)
  tex.colorSpace = THREE.NoColorSpace
  tex.minFilter = tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = false
  const U = { uCam: uniforms.uCam, uMask: uniforms.uMask, uCover: uniforms.uCover, uAspect: uniforms.uAspect, uMaskShift: uniforms.uMaskShift, uTreno: { value: tex } }
  const camada = quad(
    new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: VERT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform sampler2D uTreno;
        uniform vec2 uMaskShift;
        void main() {
          vec4 c = texture2D(uTreno, vUv);
          float m0 = max(maskAt(vUv, 0.0), maskAt(vUv - uMaskShift, 0.0));
          float body = smoothstep(0.35, 0.7, m0);
          gl_FragColor = vec4(c.rgb, c.a * (1.0 - body));
        }`,
    }),
  )

  const MINUTOS = Math.max(0.5, Number(q.get("treno")) || 4)
  const ESCALA = Number(q.get("treno-escala")) || 1
  const st = { ligado: false, proxima: Infinity, pedidoEm: 0, passando: null, sentido: -1, faiscas: [], sinosEm: -1e9, passadas: 0 }

  const agendar = (now, ms) => (st.proxima = now + ms)
  function ligar(sim) {
    if (!!sim === st.ligado) return
    st.ligado = !!sim
    if (st.ligado) agendar(performance.now(), 20000)
    else st.proxima = Infinity
  }
  function agora() {
    if (st.passando) return
    agendar(performance.now(), 0)
  }
  // Waiting for this pass: the camera opens ANTES ms ahead and the mask is asked for from then on.
  const esperando = (now) => !st.passando && now >= st.proxima - ANTES
  function tick(now, maskTime) {
    if (st.passando || now < st.proxima) return
    if (!st.pedidoEm) st.pedidoEm = now
    // A mask made after it was asked: him, as he is now.
    if (maskTime > Math.max(st.pedidoEm, st.proxima - ANTES) + 50) {
      const y = 0.42 + Math.random() * 0.08
      st.passando = { em: now, y, sobe: 0.04 + Math.random() * 0.05, sentido: (st.sentido = -st.sentido) }
      st.faiscas = []
      st.pedidoEm = 0
      st.passadas++
    } else if (now - st.pedidoEm > ESPERA_MAX) {
      // No mask (no camera, the source off screen): try again in a minute.
      st.pedidoEm = 0
      agendar(now, st.ligado ? 60000 : Infinity)
    }
  }

  const { equipe, faisca, COMPRIMENTO } = arteDoTreno(g)

  // --- Moving ------------------------------------------------------------------------------------------------------
  let visivel = false
  let anterior = 0
  function atualizar(now, sons) {
    const p = st.passando
    if (!p) {
      if (visivel) {
        g.clearRect(0, 0, LARG, ALT)
        tex.needsUpdate = true
        visivel = false
      }
      return
    }
    const dt = Math.min(0.05, (now - (anterior || now)) / 1000)
    anterior = now
    const s = (now - p.em) / 1000
    const k = Math.min(1, s / DURA)
    if (k >= 1 && !st.faiscas.length) {
      st.passando = null
      anterior = 0
      agendar(now, st.ligado ? MINUTOS * 60000 * (0.75 + Math.random() * 0.5) : Infinity)
      return atualizar(now, sons)
    }
    visivel = true
    const esc = (0.95 * ESCALA * LARG) / 960
    const larg = COMPRIMENTO * esc
    // Flying `sentido` (+1 rightwards): from just off one edge to just off the other, rising a little, then down.
    const x = p.sentido > 0 ? -larg * 0.85 + (LARG + larg * 1.7) * k : LARG + larg * 0.85 - (LARG + larg * 1.7) * k
    const y = ALT * (p.y - p.sobe * Math.sin(Math.PI * k))
    // Nose up while it climbs, down as it comes down.
    const inclina = -Math.cos(Math.PI * k) * p.sobe * 0.9
    // The trail: sparkles from the sleigh's back as long as it's on screen.
    if (k < 1)
      for (let i = 0; i < 3; i++)
        st.faiscas.push({
          x: x + p.sentido * (-80 * esc + (Math.random() - 0.5) * 20 * esc),
          y: y + (28 + (Math.random() - 0.5) * 16) * esc,
          vx: -p.sentido * (10 + Math.random() * 25),
          vy: 10 + Math.random() * 25,
          r: (3 + Math.random() * 5) * esc,
          v: 0,
          cor: Math.random() < 0.7 ? "#ffd23f" : "#f4f5f7",
          vida: 1.1 + Math.random() * 0.8,
        })
    for (const f of st.faiscas) {
      f.v += dt
      f.x += f.vx * dt
      f.y += f.vy * dt
    }
    st.faiscas = st.faiscas.filter((f) => f.v < f.vida)
    // The bells: once as it comes in, softly.
    if (sons?.ctx && k < 1 && now - st.sinosEm > DURA * 1000) {
      st.sinosEm = now
      st.tocar?.(sons)
    }

    g.clearRect(0, 0, LARG, ALT)
    for (const f of st.faiscas) faisca(f.x, f.y, f.r * (1 - 0.4 * (f.v / f.vida)), f.cor, Math.min(1, 3 * (1 - f.v / f.vida)))
    if (k < 1) {
      g.save()
      g.translate(x, y)
      g.scale(p.sentido * esc, esc)
      g.rotate(inclina * p.sentido * 0.6)
      equipe(s)
      g.restore()
    }
    tex.needsUpdate = true
  }

  return {
    ligar,
    agora,
    tick,
    atualizar,
    querCamera: (now) => st.ligado && esperando(now) || !!st.passando || (st.proxima <= now + ANTES),
    querMascara: (now) => !!st.passando || esperando(now),
    get visivel() {
      return visivel
    },
    desenhar(renderer, ortho) {
      if (visivel) renderer.render(camada, ortho)
    },
    /** How its bells ring (set by the page: papai-noel/sinos.js). */
    set sinos(f) {
      st.tocar = f
    },
    get estado() {
      return { ligado: st.ligado, passando: !!st.passando, passadas: st.passadas, em: st.proxima === Infinity ? null : Math.round((st.proxima - performance.now()) / 1000) }
    },
  }
}
