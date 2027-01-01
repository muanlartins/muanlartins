// The pieces on the square's table, the ones taken beside the board and the double clock with both times
// (xadrez/pecas.glb, turned in Blender by scripts/xadrez/blender/pecas_xadrez.py). It knows no rules: it follows the
// bridge's moves, each either put at once or given to a hand (jogador.js) that carries it.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { LUZ, SOL, sombra } from "./cenario.js"
import { G_SOLIDO } from "../podio/cenario.js"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

// Turned wood, lacquered, with brass let into it. The mesh's UVs carry what Blender measured: x, 1 on the brass; y, how
// shut in each point is (the sides of a neck, the foot near the board).
const madeira = (claro, veio, fundo, verniz) =>
  new THREE.ShaderMaterial({
    uniforms: { ...LUZ, uA: { value: new THREE.Color().setStyle(claro, "") }, uB: { value: new THREE.Color().setStyle(veio, "") }, uC: { value: new THREE.Color().setStyle(fundo, "") }, uSol: { value: SOL }, uK: { value: verniz } },
    vertexShader: /* glsl */ `varying vec3 vN, vW, vP; varying vec2 vU; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vP = position; vU = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform vec3 uA, uB, uC, uSol; uniform float uK, uNoite; varying vec3 vN, vW, vP; varying vec2 vU;
      float acaso(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float ruido(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(acaso(i), acaso(i + vec3(1,0,0)), f.x), mix(acaso(i + vec3(0,1,0)), acaso(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(acaso(i + vec3(0,0,1)), acaso(i + vec3(1,0,1)), f.x), mix(acaso(i + vec3(0,1,1)), acaso(i + vec3(1,1,1)), f.x), f.y), f.z); }
      // what the square looks like in a polished curve: the board below, the low houses, the sky
      vec3 entorno(vec3 r){
        vec3 tarde = mix(vec3(0.95, 0.72, 0.45), vec3(0.62, 0.80, 1.0), smoothstep(0.05, 0.75, r.y));
        vec3 noite = mix(vec3(0.62, 0.42, 0.22), vec3(0.10, 0.14, 0.34), smoothstep(0.0, 0.5, r.y));
        vec3 c = mix(tarde, noite, uNoite);
        return mix(mix(vec3(0.34, 0.32, 0.34), vec3(0.12, 0.12, 0.2), uNoite), c, smoothstep(-0.12, 0.1, r.y)); }
      void main(){ vec3 N = normalize(vN), v = normalize(cameraPosition - vW), r = reflect(-v, N);
        float ceu = 1.0 - vU.y, metal = step(0.5, vU.x);
        float ao = mix(0.34, 1.0, smoothstep(0.15, 0.9, ceu));
        vec3 q = vP + 0.06 * vec3(ruido(vP * 3.0), 0.0, ruido(vP * 3.0 + 7.0));
        float fibra = ruido(vec3(q.x * 26.0, q.y * 2.2, q.z * 26.0)) * 0.6 + ruido(vec3(q.x * 60.0, q.y * 5.0, q.z * 60.0)) * 0.4;
        float aneis = smoothstep(0.35, 0.75, 0.5 + 0.5 * sin((q.x * 1.7 + q.z) * 24.0 + fibra * 3.0));
        vec3 pau = mix(uA, uB, 0.55 * aneis * fibra + 0.3 * smoothstep(0.55, 0.8, fibra));
        float fres = pow(1.0 - max(dot(N, v), 0.0), 4.0);
        vec3 sol = mix(uSol, normalize(vec3(0.1, 1.0, 0.35)), uNoite);
        float s = max(dot(r, sol), 0.0), brilho = pow(s, 90.0) + 0.22 * pow(s, 14.0);
        vec3 luz = mix(vec3(1.0, 0.92, 0.76), vec3(1.0, 0.8, 0.5), uNoite);
        vec3 madeira = mix(uC, pau, ao) + entorno(r) * (0.05 + 0.45 * fres) * uK * ao + luz * brilho * uK;
        vec3 latao = vec3(1.0, 0.72, 0.28) * (0.22 + 0.16 * uNoite + 1.05 * entorno(r)) * mix(0.45, 1.0, ao) + luz * brilho * 0.9;
        gl_FragColor = vec4(mix(madeira, latao, metal), 1.0); }`,
  })

// Where each is held, in the model's units: how high, half its width there, and whether by its sides (the knight)
const PEGAS = { p: [1.0, 0.3], b: [1.1, 0.34], r: [1.04, 0.44], q: [1.2, 0.27], k: [1.3, 0.29], n: [1.16, 0.19, 1] }

export async function montarPecas(marca) {
  const g = await new GLTFLoader().loadAsync(new URL("./pecas.glb", import.meta.url).href)
  const formas = {}
  g.scene.traverse((o) => o.isMesh && (formas[o.name] = o.geometry))
  const C = marca.casa
  const PE = C * 0.85
  const MAT = { w: madeira("#fff6e2", "#e9cf9f", "#a8814f", 0.55), b: madeira("#1f2546", "#3a3f6b", "#070a1c", 0.8) }
  const ALTURA = new THREE.Box3().setFromBufferAttribute(formas.k.attributes.position).max.y * PE // the tallest, the king
  const grupo = new THREE.Group()
  grupo.position.set(marca.x, marca.y, marca.z)
  let lado = "w"
  let em = new Map()
  let tiradas = { w: [], b: [] } // what each colour has taken

  const ponto = (casa) => {
    const c = casa.charCodeAt(0) - 97, l = casa[1] - 1
    return lado === "w" ? V((l - 3.5) * C, 0, (c - 3.5) * C) : V((3.5 - l) * C, 0, (3.5 - c) * C)
  }
  /** Whoever has `cor`: -1 the left seat (Luan's), 1 the right. */
  const mao = (cor) => (cor === lado ? -1 : 1)
  function criar(peca, cor) {
    const o = new THREE.Group()
    const m = new THREE.Mesh(formas[peca], MAT[cor])
    m.userData.cor = MAT[cor]
    m.userData.g = G_SOLIDO
    m.scale.setScalar(PE)
    // the knights look across the board (their muzzle is +z on the page)
    m.rotation.y = mao(cor) < 0 ? Math.PI / 2 : -Math.PI / 2
    const alto = new THREE.Box3().setFromBufferAttribute(formas[peca].attributes.position).max.y * PE
    const s = sombra(C * 0.37, alto * 0.95, 0.5)
    s.position.y = 0.001
    o.add(m, s)
    grupo.add(o)
    return { o, m, s, peca, cor, alto, pega: pegaDe(peca) }
  }
  const pegaDe = (peca) => ({ y: PEGAS[peca][0] * PE, r: PEGAS[peca][1] * PE, lados: PEGAS[peca][2] ?? 0 })
  function trocar(p, peca) {
    p.m.geometry = formas[peca]
    p.peca = peca
    p.pega = pegaDe(peca)
    p.alto = new THREE.Box3().setFromBufferAttribute(formas[peca].attributes.position).max.y * PE
  }
  /** The place beside the board of the nth piece `cor` took: on the near edge, its own half, two rows. */
  function aoLado(cor, n) {
    const s = mao(cor)
    return V(s * (4.1 - (n % 8) * 0.52) * C, 0, (4 + 0.72 + Math.floor(n / 8) * 0.56) * C)
  }
  /** A piece on its way off the board: a little smaller by the side of it, `k` of the way. */
  function encolher(p, k) {
    p.m.scale.setScalar(PE * (1 - 0.38 * k))
    p.s.scale.setScalar(1 - 0.38 * k)
  }
  function porAoLado(p, cor, n) {
    p.o.position.copy(aoLado(cor, n))
    p.m.rotation.z = 0
    encolher(p, 1)
  }

  function montar(fen, minhaCor, capturas = []) {
    for (const p of [...em.values(), ...tiradas.w, ...tiradas.b]) grupo.remove(p.o)
    lado = minhaCor
    em = new Map()
    tiradas = { w: [], b: [] }
    fen.split(" ")[0].split("/").forEach((linha, l) => {
      let c = 0
      for (const x of linha) {
        if (x >= "1" && x <= "8") { c += +x; continue }
        const casa = "abcdefgh"[c++] + (8 - l), p = criar(x.toLowerCase(), x === x.toLowerCase() ? "b" : "w")
        p.o.position.copy(ponto(casa))
        em.set(casa, p)
      }
    })
    for (const { cor, captura } of capturas) {
      const p = criar(captura, cor === "w" ? "b" : "w")
      porAoLado(p, cor, tiradas[cor].length)
      tiradas[cor].push(p)
    }
  }

  const roque = (l) => l.peca === "k" && Math.abs(l.de.charCodeAt(0) - l.para.charCodeAt(0)) === 2 && { de: (l.para[0] === "g" ? "h" : "a") + l.de[1], para: (l.para[0] === "g" ? "f" : "d") + l.de[1] }

  /**
   * A move taken off the position and given to whoever carries it: { peca, de, para, levada, lugar, torre, soltar }:
   * the piece and its two points (in the world), the one it takes and its place beside the board, the castling rook;
   * `pousar()` puts the piece exactly on its square (and promotes it), `guardar()` the taken one in its place, and
   * `soltar()` everything at once. Null when the piece isn't there.
   */
  function pegar(l) {
    const p = em.get(l.de)
    if (!p) return null
    const alvo = l.peca === "p" && l.captura && !em.has(l.para) ? l.para[0] + l.de[1] : l.para
    const levada = l.captura ? em.get(alvo) : null
    const r = roque(l), torre = r && em.get(r.de)
    em.delete(l.de)
    if (levada) em.delete(alvo)
    em.set(l.para, p)
    if (torre) { em.delete(r.de); em.set(r.para, torre) }
    const n = tiradas[l.cor].length
    if (levada) tiradas[l.cor].push(levada)
    return {
      peca: p, de: ponto(l.de), para: ponto(l.para), levada, lugar: levada ? aoLado(l.cor, n) : null,
      torre: torre ? { peca: torre, de: ponto(r.de), para: ponto(r.para) } : null,
      pousar() {
        p.o.position.copy(ponto(l.para))
        p.m.rotation.z = 0
        if (l.promocao) trocar(p, l.promocao)
      },
      guardar() { if (levada) porAoLado(levada, l.cor, n) },
      soltar() {
        this.pousar()
        this.guardar()
        if (torre) torre.o.position.copy(ponto(r.para))
      },
    }
  }

  // the clock, behind the board, its face to the camera
  const rel = new THREE.Group()
  const KR = 2.9 * C
  const caixa = new THREE.Mesh(formas.relogio, madeira("#c4763a", "#8a4a20", "#5a2d12", 0.5))
  caixa.userData.cor = caixa.material
  caixa.userData.g = G_SOLIDO
  const tela = document.createElement("canvas")
  tela.width = 640
  tela.height = 232
  const tex = new THREE.CanvasTexture(tela)
  tex.colorSpace = THREE.NoColorSpace
  const rosto = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.3625),
    new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }" }),
  )
  rosto.userData.cor = rosto.material
  rosto.userData.g = new THREE.ShaderMaterial({ vertexShader: "varying vec3 q; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.0); q = v.xyz; gl_Position = projectionMatrix * v; }", fragmentShader: "varying vec3 q; void main(){ gl_FragColor = vec4(0.0, 0.0, -16.0, -q.z); }" })
  rosto.position.set(0, 0.315, 0.139)
  rosto.rotation.x = -0.308
  rel.add(caixa, rosto, Object.assign(sombra(0.5, 0.5, 0.45), {}))
  rel.scale.setScalar(KR)
  rel.position.set(0, 0, -5.15 * C)
  grupo.add(rel)
  let escrito = ""
  /** The times, the left seat's first: [{ texto, anda, pouco }, …]. */
  function marcar(tempos) {
    const chave = JSON.stringify(tempos)
    if (chave === escrito) return
    escrito = chave
    const c = tela.getContext("2d")
    c.fillStyle = "#0b1020"
    c.fillRect(0, 0, 640, 232)
    tempos.forEach((t, i) => {
      const x = i * 320
      c.fillStyle = t.anda ? (t.pouco ? "#e2434b" : "#f4f5f7") : "#1c2747"
      c.fillRect(x + 12, 14, 296, 204)
      c.fillStyle = t.anda ? (t.pouco ? "#ffffff" : "#002fa7") : "#aebbe6"
      c.font = '700 124px "Space Grotesk", sans-serif'
      c.textAlign = "center"
      c.textBaseline = "middle"
      c.fillText(t.texto || "–", x + 160, 124, 276)
    })
    tex.needsUpdate = true
  }
  marcar([{ texto: "" }, { texto: "" }])

  return { ALTURA, encolher, relogioCaixa: () => ({ x: 0.58 * KR, z0: rel.position.z - 0.2 * KR, z1: rel.position.z + 0.2 * KR, y1: grupo.position.y + 0.5 * KR }), grupo, montar, pegar, marcar, mao, get lado() { return lado }, ponto: (c) => ponto(c).add(grupo.position), botao: (s) => V(s * 0.36 * KR, 0.6 * KR, rel.position.z - 0.07 * KR).add(grupo.position) }
}
