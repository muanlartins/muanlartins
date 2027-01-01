// The pieces on the square's table, the ones taken beside the board and the double clock with both times
// (xadrez/pecas.glb, turned in Blender by scripts/xadrez/blender/pecas_xadrez.py). It knows no rules: it follows the
// bridge's moves, each either put at once or given to a hand (jogador.js) that carries it.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { LUZ, SOL, sombra } from "./cenario.js"
import { G_SOLIDO } from "../podio/cenario.js"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)

const madeira = (claro, escuro, brilho) =>
  new THREE.ShaderMaterial({
    uniforms: { ...LUZ, uA: { value: new THREE.Color().setStyle(claro, "") }, uB: { value: new THREE.Color().setStyle(escuro, "") }, uSol: { value: SOL }, uK: { value: brilho } },
    vertexShader: /* glsl */ `varying vec3 vN, vW, vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vP = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform vec3 uA, uB, uSol; uniform float uK, uNoite; varying vec3 vN, vW, vP;
      void main(){ vec3 N = normalize(vN), v = normalize(cameraPosition - vW);
        float ao = smoothstep(-0.1, 0.55, vP.y); // the foot, darker where the board is near
        float veio = sin(vP.y * 26.0 + sin(vP.x * 9.0) * 1.4) * 0.5 + 0.5;
        vec3 c = mix(uB, uA, 0.35 + 0.65 * ao) * (0.96 + 0.05 * veio);
        vec3 r = reflect(-v, N);
        float lustro = pow(max(dot(r, mix(uSol, normalize(vec3(0.1, 1.0, 0.35)), uNoite)), 0.0), 38.0);
        gl_FragColor = vec4(c + lustro * uK * mix(vec3(1.0, 0.9, 0.72), vec3(1.0, 0.8, 0.5), uNoite), 1.0); }`,
  })

export async function montarPecas(marca) {
  const g = await new GLTFLoader().loadAsync(new URL("./pecas.glb", import.meta.url).href)
  const formas = {}
  g.scene.traverse((o) => o.isMesh && (formas[o.name] = o.geometry))
  const C = marca.casa
  const PE = C * 0.8
  const MAT = { w: madeira("#fff3da", "#d9bf95", 0.5), b: madeira("#3a4a86", "#151f4a", 0.75) }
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
    const s = sombra(C * 0.33, alto * 0.95, 0.5)
    s.position.y = 0.001
    o.add(m, s)
    grupo.add(o)
    return { o, m, s, peca, cor, alto }
  }
  function trocar(p, peca) {
    p.m.geometry = formas[peca]
    p.peca = peca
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
  const KR = 0.2
  const caixa = new THREE.Mesh(formas.relogio, madeira("#a5673a", "#6e3f24", 0.4))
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
  rel.position.set(0, 0, -(4 * C + 0.077))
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
