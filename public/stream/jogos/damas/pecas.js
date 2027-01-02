// The draughts on the square's table: bottle caps (tampinhas.glb, scripts/jogos/aderecos/tampinhas.py), the ones taken
// beside the board, each side's pile of crowned caps waiting for a king, and the chess's double clock with both times.
// It has the hands' interface of xadrez/pecas3d.js: a move comes off the position (`pegar`) and is carried
// (xadrez/jogador.js) or put at once (`soltar`).
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { LUZ, SOL, sombra } from "../../xadrez/cenario.js"
import { montarPecas } from "../../xadrez/pecas3d.js"
import { G_SOLIDO } from "../../podio/cenario.js"
import { donoDe, ehDama } from "./regras.js"
import { CORES } from "./marcas.js"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const PILHA = 3 // crowned caps in sight, each side

// Painted tin: the paint's own colour under a coat that takes the square's light, the bare metal at the ring and the
// rim, the mark pressed on top. The UVs carry what Blender measured: x, which of the three; y, how open to the sky.
const lata = ({ tinta, marca }) =>
  new THREE.ShaderMaterial({
    uniforms: { ...LUZ, uA: { value: new THREE.Color().setStyle(tinta, "") }, uB: { value: new THREE.Color().setStyle(marca, "") }, uSol: { value: SOL } },
    vertexShader: /* glsl */ `varying vec3 vN, vW; varying vec2 vU; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vU = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform vec3 uA, uB, uSol; uniform float uNoite; varying vec3 vN, vW; varying vec2 vU;
      vec3 entorno(vec3 r){
        vec3 tarde = mix(vec3(0.98, 0.76, 0.5), vec3(0.66, 0.82, 1.0), smoothstep(0.05, 0.75, r.y));
        vec3 noite = mix(vec3(0.62, 0.42, 0.22), vec3(0.10, 0.14, 0.34), smoothstep(0.0, 0.5, r.y));
        return mix(mix(vec3(0.3, 0.28, 0.32), vec3(0.12, 0.12, 0.2), uNoite), mix(tarde, noite, uNoite), smoothstep(-0.12, 0.1, r.y)); }
      void main(){ vec3 N = normalize(vN), v = normalize(cameraPosition - vW), r = reflect(-v, N);
        float ao = mix(0.3, 1.0, smoothstep(0.1, 0.85, 1.0 - vU.y));
        float metal = step(0.5, vU.x) * step(vU.x, 1.5), marca = step(1.5, vU.x);
        float fres = pow(1.0 - max(dot(N, v), 0.0), 4.0);
        vec3 sol = mix(uSol, normalize(vec3(0.1, 1.0, 0.35)), uNoite);
        float s = max(dot(r, sol), 0.0), brilho = pow(s, 70.0) + 0.16 * pow(s, 10.0);
        vec3 luz = mix(vec3(1.0, 0.93, 0.8), vec3(1.0, 0.8, 0.5), uNoite);
        vec3 pintado = mix(uA, uB, marca) * ao + entorno(r) * (0.04 + 0.4 * fres) * ao + luz * brilho * 0.5;
        vec3 folha = vec3(0.86, 0.87, 0.9) * (0.25 + 0.8 * entorno(r)) * ao + luz * brilho * 0.8;
        gl_FragColor = vec4(mix(pintado, folha, metal), 1.0); }`,
  })

export async function montarDamas(marca) {
  // the chess's table as it is, with no pieces: its clock is this one's too
  const [xadrez, glb] = await Promise.all([montarPecas(marca), new GLTFLoader().loadAsync(new URL("./tampinhas.glb", import.meta.url).href)])
  const formas = {}
  // turned to be read from the camera's side, +z
  glb.scene.traverse((o) => o.isMesh && (formas[o.name] = o.geometry))
  const C = marca.casa
  const PE = C * 0.84
  const ALTO = 0.318 * PE
  const SOBE = 0.285 * PE // a cap on another: the skirt goes down over its edge
  const MAT = CORES.map(lata)
  const grupo = xadrez.grupo
  let em = new Map() // square → piece
  let tiradas = [[], []] // what each side has taken
  let pilhas = [[], []]

  const ponto = (i) => V(((i >> 3) - 3.5) * C, 0, ((i & 7) - 3.5) * C)
  const malha = (forma, lado) => {
    const m = new THREE.Mesh(formas[forma], MAT[lado])
    m.userData.cor = MAT[lado]
    m.userData.g = G_SOLIDO
    return m
  }
  function criar(forma, lado) {
    const o = new THREE.Group()
    const m = new THREE.Group()
    const corpo = malha(forma, lado)
    // nobody lines them up by the letter
    corpo.rotation.y = (Math.random() - 0.5) * 0.5
    m.add(corpo)
    m.scale.setScalar(PE)
    const s = sombra(C * 0.4, C * 0.3, 0.5)
    s.position.y = 0.001
    o.add(m, s)
    grupo.add(o)
    return { o, m, s, lado, pega: { y: 0.2 * PE, r: 0.455 * PE, lados: 0 } }
  }
  /** The crowned cap on top, as the same piece from here on. */
  function coroar(p) {
    if (p.dama) return
    p.dama = true
    const c = malha("coroa", p.lado)
    c.position.y = SOBE / PE
    p.m.add(c)
    p.pega = { ...p.pega, y: 0.2 * PE + SOBE }
  }
  function encolher(p, k) {
    p.m.scale.setScalar(PE * (1 - 0.38 * k))
    p.s.scale.setScalar(1 - 0.38 * k)
  }
  const aoLado = (lado, n) => V((lado ? 1 : -1) * (4.1 - (n % 8) * 0.52) * C, 0, (4 + 0.72 + Math.floor(n / 8) * 0.56) * C)
  function porAoLado(p, lado, n) {
    p.o.position.copy(aoLado(lado, n))
    p.m.rotation.z = 0
    encolher(p, 1)
  }
  const naPilha = (lado, n) => V((lado ? 1 : -1) * 3.2 * C, n * SOBE, -4.75 * C)
  function empilhar(lado) {
    while (pilhas[lado].length < PILHA) {
      const p = criar("coroa", lado)
      p.o.position.copy(naPilha(lado, pilhas[lado].length))
      if (pilhas[lado].length) p.s.visible = false
      pilhas[lado].push(p)
    }
  }

  function montar(casas) {
    for (const p of [...em.values(), ...tiradas.flat(), ...pilhas.flat()]) grupo.remove(p.o)
    em = new Map()
    tiradas = [[], []]
    pilhas = [[], []]
    const ficou = [0, 0]
    ;[...casas].forEach((x, i) => {
      const lado = donoDe(x)
      if (lado < 0) return
      ficou[lado]++
      const p = criar(lado ? "b" : "a", lado)
      if (ehDama(x)) coroar(p)
      p.o.position.copy(ponto(i))
      em.set(i, p)
    })
    for (const lado of [0, 1]) {
      empilhar(lado)
      for (let n = 0; n < 12 - ficou[1 - lado]; n++) {
        const p = criar(lado ? "a" : "b", 1 - lado)
        porAoLado(p, lado, n)
        tiradas[lado].push(p)
      }
    }
  }

  /** A move ({ lado, caminho, presas, coroou }) given to whoever carries it, as the chess's; null when the piece isn't there. */
  function pegar({ lado, caminho, presas, coroou }) {
    const de = caminho[0]
    const para = caminho.at(-1)
    const p = em.get(de)
    if (!p || p.lado !== lado || presas.some((i) => !em.has(i))) return null
    em.delete(de)
    const levadas = presas.map((i) => {
      const c = em.get(i)
      em.delete(i)
      const n = tiradas[lado].push(c) - 1
      return { peca: c, lugar: aoLado(lado, n), guardar: () => porAoLado(c, lado, n) }
    })
    em.set(para, p)
    // the crown comes off the pile by the same hand (as the chess's castling rook)
    const cap = coroou ? pilhas[lado].pop() : null
    const pousarCoroa = () => {
      if (!cap || p.dama) return
      grupo.remove(cap.o)
      coroar(p)
      empilhar(lado)
    }
    return {
      peca: p, de: ponto(de), para: ponto(para), paradas: caminho.slice(1).map(ponto), levadas,
      torre: cap ? { peca: cap, de: cap.o.position.clone(), para: ponto(para).setY(SOBE), fim: pousarCoroa } : null,
      pousar() {
        p.o.position.copy(ponto(para))
        p.m.rotation.z = 0
      },
      soltar() {
        this.pousar()
        for (const l of levadas) l.guardar()
        pousarCoroa()
      },
    }
  }

  return { ALTURA: ALTO + SOBE, C, encolher, grupo, montar, pegar, marcar: xadrez.marcar, botao: xadrez.botao, ponto: (i) => ponto(i).add(grupo.position) }
}
