// The people of the world, as light as they come: each is one file of about 200 KB (scripts/mundo/assar/) and everybody
// moves by the same picture of bones, read by the card. The processor only says which move, and when.
//
//   const mov = await carregarMovimentos(url)
//   const p = await criarPessoa(url, mov, { luz })   → p.raiz (stand it on the floor, feet at its origin), p.tocar("andar"),
//     p.atualizar(dt), p.olhar(rad), p.rosto("festa"), p.falando = true, p.nivel(0…3), p.contorno(true), p.descartar()
//   `luz`: leve.js's light uniforms, one set a person.
import * as THREE from "three"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { FRAG, FRAG_CASCA, comum } from "/stream/torcedor3d/leve.js"
import { CABECA, FPS, OSSOS, PERNAS, PESCOCO, ROSTOS, abrir } from "../assar/comum.js"

const baixar = (url) => fetch(url).then((r) => { if (!r.ok) throw Error(`${url}: ${r.status}`); return r.arrayBuffer() })

export async function carregarMovimentos(url) {
  const [arq] = await Promise.all([baixar(url), MeshoptDecoder.ready])
  const { cab, bloco } = abrir(arq), n = cab.largura * cab.linhas
  const dados = new Uint8Array(n * 8)
  MeshoptDecoder.decodeVertexBuffer(dados, n, 8, bloco("ossos"))
  const textura = new THREE.DataTexture(new Uint16Array(dados.buffer), cab.largura, cab.linhas, THREE.RGBAFormat, THREE.HalfFloatType)
  // between two pictures the card draws what's halfway by itself; across, bones never mix (each is read at its middle)
  textura.minFilter = textura.magFilter = THREE.LinearFilter
  textura.needsUpdate = true
  return { textura, clipes: cab.clipes, cabeca: new THREE.Vector3(...cab.cabeca), largura: cab.largura, linhas: cab.linhas }
}

const PERNA_DE = PERNAS[0], PERNA_ATE = PERNAS[0] + 3, PERNA2_DE = PERNAS[4], PERNA2_ATE = PERNAS[4] + 3
const PELE = /* glsl */ `
precision highp float; precision highp int;
attribute vec4 aPos; attribute vec4 aNormal; attribute vec4 aCor; attribute vec4 aOsso; attribute vec4 aPeso;
attribute vec4 aPisca; attribute vec4 aFala; attribute vec4 aFesta; attribute vec4 aTriste;
uniform highp sampler2D uOssos; uniform vec2 uTamOssos;
uniform vec3 uAgora; // the picture now, the one the last move stopped at, how much of it is left
uniform vec3 uMin; uniform float uTam; uniform vec4 uRosto; uniform float uRostoTam;
uniform float uOlhar; uniform vec3 uCabeca; uniform float uPernas; uniform float uPiso;
mat3x4 quadro(float osso, float y){
  float x = osso * 3.0;
  return mat3x4(texture2D(uOssos, vec2(x + 0.5, y) / uTamOssos), texture2D(uOssos, vec2(x + 1.5, y) / uTamOssos), texture2D(uOssos, vec2(x + 2.5, y) / uTamOssos));
}
mat3x4 doOsso(float osso){
  mat3x4 m = quadro(osso, uAgora.x + 0.5);
  if (uAgora.z > 0.0) { mat3x4 a = quadro(osso, uAgora.y + 0.5); m = m * (1.0 - uAgora.z) + a * uAgora.z; }
  return m;
}
void pele(out vec3 p, out vec3 n){
  vec4 r = vec4(uMin + aPos.xyz * uTam + (aPisca.xyz * uRosto.x + aFala.xyz * uRosto.y + aFesta.xyz * uRosto.z + aTriste.xyz * uRosto.w) * uRostoTam, 1.0);
  mat3x4 m = doOsso(aOsso.x) * aPeso.x;
  if (aPeso.y > 0.0) m += doOsso(aOsso.y) * aPeso.y;
  if (aPeso.z > 0.0) m += doOsso(aOsso.z) * aPeso.z;
  if (aPeso.w > 0.0) m += doOsso(aOsso.w) * aPeso.w;
  p = r * m; n = vec4(aNormal.xyz, 0.0) * m;
  // the head turns on its neck to whoever it looks at
  if (uOlhar != 0.0) {
    vec4 naCabeca = step(abs(aOsso - ${CABECA}.0), vec4(0.1)) + 0.45 * step(abs(aOsso - ${PESCOCO}.0), vec4(0.1));
    float a = uOlhar * dot(naCabeca, aPeso);
    if (a != 0.0) {
      vec3 eixo = vec4(uCabeca, 1.0) * doOsso(${CABECA}.0); float c = cos(a), s = sin(a);
      vec3 d = p - eixo; p = eixo + vec3(c * d.x + s * d.z, d.y, c * d.z - s * d.x); n = vec3(c * n.x + s * n.z, n.y, c * n.z - s * n.x);
    }
  }
  // short legs: what's theirs shrinks towards the floor and the rest comes down with them
  if (uPernas != 1.0) {
    float h = (vec4(0.0, ${"ALTURA_DO_QUADRIL"}, 0.0, 1.0) * doOsso(0.0)).y;
    vec4 perna = step(${PERNA_DE}.0 - 0.1, aOsso) * step(aOsso, vec4(${PERNA_ATE}.1)) + step(${PERNA2_DE}.0 - 0.1, aOsso) * step(aOsso, vec4(${PERNA2_ATE}.1));
    p.y = mix(p.y - h * (1.0 - uPernas), p.y - min(p.y, h) * (1.0 - uPernas), clamp(dot(perna, aPeso), 0.0, 1.0));
  }
  p.y -= uPiso;
}`
const VERT = `${PELE}
varying vec3 vN; varying vec3 vW; varying vec2 vUv; varying vec3 vCor; varying float vLimiar; varying float vPano;
uniform float uCasca;
void main(){
  vec3 p, n; pele(p, n);
  vUv = uv; vCor = aCor.rgb; vPano = aCor.a; vLimiar = aNormal.w;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vN = normalize(mat3(modelMatrix) * n);
  // far away the outline keeps to about a pixel, or it would break into dots
  if (uCasca > 0.0) w.xyz += vN * clamp(distance(w.xyz, cameraPosition) * 0.0011, uCasca, 0.014);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`.replace("ALTURA_DO_QUADRIL", "0.415")
const VERT_SOMBRA = `${PELE}
void main(){ vec3 p, n; pele(p, n); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`.replace("ALTURA_DO_QUADRIL", "0.415")

// the light on the edge thins out with the distance: a broken line of white dots otherwise
const FRAG_LONGE = FRAG.replace(/uRim\b(?!Dir)(?!;)/g, "(uRim * (1.0 - smoothstep(3.0, 9.0, distance(vW, cameraPosition)) * 0.85))")

// a person's file is read once, however many of them walk about
const moldes = new Map()
function molde(url) {
  if (!moldes.has(url)) moldes.set(url, (async () => {
    const [arq] = await Promise.all([baixar(url), MeshoptDecoder.ready])
    const { cab, bloco } = abrir(arq), n = cab.vertices
    const ler = (nome) => { const b = cab.blocos[nome], v = new Uint8Array(n * b.passo); MeshoptDecoder.decodeVertexBuffer(v, n, b.passo, bloco(nome)); return v.buffer }
    const at = { aPos: [Uint16Array, "pos", 4], aNormal: [Int8Array, "nor", 4], uv: [Uint16Array, "uv", 2], aCor: [Uint8Array, "cor", 4], aPeso: [Uint8Array, "sw", 4] }
    const atributos = Object.fromEntries(Object.entries(at).map(([k, [T, b, i]]) => [k, new THREE.BufferAttribute(new T(ler(b)), i, true)]))
    atributos.aOsso = new THREE.BufferAttribute(new Uint8Array(ler("si")), 4)
    for (const r of Object.keys(ROSTOS)) atributos["a" + r[0].toUpperCase() + r.slice(1)] = new THREE.BufferAttribute(new Int8Array(ler("rosto_" + r)), 4, true)
    const esfera = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 1.1)
    const geos = []
    for (let q = 0; cab.blocos["nivel" + q]; q++) {
      const b = cab.blocos["nivel" + q], x = new Uint8Array(b.n * 4)
      MeshoptDecoder.decodeIndexBuffer(x, b.n, 4, bloco("nivel" + q))
      const g = new THREE.BufferGeometry()
      for (const [k, a] of Object.entries(atributos)) g.setAttribute(k, a)
      g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(new Uint32Array(x.buffer)) : new Uint32Array(x.buffer), 1))
      g.boundingSphere = esfera
      geos.push(g)
    }
    const imagem = await createImageBitmap(new Blob([bloco("pintura")], { type: "image/webp" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" })
    const pintura = new THREE.Texture(imagem)
    Object.assign(pintura, { flipY: false, colorSpace: THREE.NoColorSpace, anisotropy: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, needsUpdate: true })
    return { cab, geos, pintura }
  })().catch((e) => { moldes.delete(url); throw e })) // asked for again, it may come
  return moldes.get(url)
}

const PADRAO = { uLuz: comum.uLuz, uRimDir: comum.uRimDir, uSombra: comum.uSombra, uRim: comum.uRim, uCorLuz: comum.uCorLuz, uPontos: comum.uPontos }
const CARAS = Object.keys(ROSTOS)
/** From a seat's middle to its front edge, when nobody says; from a seated person's middle to the back of the calves. The
 * thighs are shorter than most seats: people sit by the edge, or the shins would go through it. */
const BORDA = 0.23, PANTURRILHA = -0.045
const sentadoEm = (n, b) => (n.startsWith("sentado") ? b - PANTURRILHA : 0)
const MARCHAS = new Set(["andar", "passear", "trote", "correr", "corrida"])
const ALEGRES = new Set(["danca", "passinho", "comemora", "pular_de_alegria", "vibrar", "rir", "bater_palmas", "dar_tchau"])

export async function criarPessoa(url, mov, { luz = {}, casca = 0.0042, escala = 1.62 } = {}) {
  const { cab, geos, pintura } = await molde(url)
  const u = {
    ...PADRAO, ...luz, uMapa: { value: pintura }, uCasca: { value: 0 }, uOssos: { value: mov.textura }, uTamOssos: { value: new THREE.Vector2(mov.largura, mov.linhas) },
    uAgora: { value: new THREE.Vector3() }, uMin: { value: new THREE.Vector3(...cab.min) }, uTam: { value: cab.tam }, uRosto: { value: new THREE.Vector4() }, uRostoTam: { value: cab.rosto },
    uOlhar: { value: 0 }, uCabeca: { value: mov.cabeca }, uPernas: { value: cab.pernas }, uPiso: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG_LONGE, side: THREE.DoubleSide })
  const tinta = new THREE.ShaderMaterial({ uniforms: { ...u, uCasca: { value: casca } }, vertexShader: VERT, fragmentShader: FRAG_CASCA, side: THREE.BackSide })
  const malha = new THREE.Mesh(geos[0], material), linha = new THREE.Mesh(geos[0], tinta)
  malha.customDepthMaterial = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT_SOMBRA, fragmentShader: "void main(){ gl_FragColor = vec4(1.0); }", side: THREE.DoubleSide })
  malha.castShadow = true
  const raiz = new THREE.Group()
  raiz.add(malha, linha)
  raiz.scale.setScalar(escala * cab.escala)

  let borda = BORDA, avanco = 0, avancoAntes = 0 // seated: how far the seat goes ahead of its middle, and how far that brings whoever sits
  let clipe = null, nome = "", t = 0, ritmo = 1, uma = false, resta = 0, dura = 0.25, pisoAntes = 0, aoFim = null
  let piscar = 1 + Math.random() * 4, olhar = 0, olharPara = 0, boca = 0
  const cara = [0, 0, 0, 0], caraPara = [0, 0, 0, 0]
  const linhaDe = () => clipe.de + (Math.min(t, clipe.dur) / clipe.dur) * clipe.n
  const p = {
    raiz, malha, cab, luz, falando: false, altura: (cab.topo - cab.baixo) * 1, escala: escala * cab.escala,
    get clipe() { return nome }, get info() { return clipe },
    tem: (n) => n in mov.clipes, duracao: (n) => mov.clipes[n]?.dur ?? 0,
    /** Move `n`. `borda`: the seat's front edge, from its middle · `fase`: in step with the gait before. `vez`: once, then `fim()` (else the last picture stays) · `mistura`: seconds from the last move to this one. */
    tocar(n, { mistura = 0.25, vez = false, denovo = false, velocidade = 1, desde = 0, fim = null, borda: b, fase = false } = {}) {
      ritmo = velocidade; if (n.startsWith("sentado")) borda = b ?? (nome.startsWith("sentado") ? borda : BORDA)
      if ((n === nome && !denovo) || !mov.clipes[n]) return
      if (fase && clipe && MARCHAS.has(nome)) desde = (t / clipe.dur) * mov.clipes[n].dur
      if (clipe) { u.uAgora.value.y = linhaDe(); resta = dura = mistura; pisoAntes = u.uPiso.value; avancoAntes = avanco }
      clipe = mov.clipes[n]; nome = n; t = desde; uma = vez; aoFim = fim
      caraPara[2] = ALEGRES.has(n) ? 0.8 : 0; caraPara[3] = n === "triste" || n === "reclamar" ? 1 : 0
    },
    olhar(a) { olharPara = Math.max(-1.1, Math.min(1.1, a)) },
    rosto(n, k = 1) { const i = CARAS.indexOf(n); caraPara[2] = caraPara[3] = 0; if (i > 1) caraPara[i] = k },
    atualizar(dt) {
      if (!clipe) return
      t += dt * ritmo
      if (uma) { if (t >= clipe.dur) { t = clipe.dur; const f = aoFim; aoFim = null; f?.() } } else t %= clipe.dur
      const a = u.uAgora.value
      a.x = linhaDe()
      resta = Math.max(0, resta - dt)
      const k = resta / dura
      a.z = k > 0 ? k * k * (3 - 2 * k) : 0
      u.uPiso.value = clipe.piso + (pisoAntes - clipe.piso) * a.z
      const ate = sentadoEm(nome, borda); avanco = ate + (avancoAntes - ate) * a.z; malha.position.z = linha.position.z = avanco / raiz.scale.z
      olhar += (olharPara - olhar) * Math.min(1, dt * 6)
      u.uOlhar.value = Math.abs(olhar) < 0.004 ? 0 : olhar
      // a blink every few seconds; a mouth that opens and shuts while it talks
      piscar -= dt; if (piscar < -0.14) piscar = 1.8 + Math.random() * 4
      caraPara[0] = 0; caraPara[1] = 0
      for (let i = 2; i < 4; i++) cara[i] += (caraPara[i] - cara[i]) * Math.min(1, dt * 9)
      boca += ((p.falando ? 0.5 + 0.5 * Math.sin(t * 17 + Math.sin(t * 6.3) * 2) : 0) - boca) * Math.min(1, dt * 22)
      const livre = 1 - Math.max(cara[2], cara[3] * 0.6)
      u.uRosto.value.set((piscar < 0 ? Math.sin((-piscar / 0.14) * Math.PI) : 0) * livre, boca * livre, cara[2], cara[3])
    },
    /** Squash (below 0) and stretch. */
    esticar(k) { const e = p.escala; raiz.scale.set(e * (1 - k * 0.45), e * (1 + k), e * (1 - k * 0.45)) },
    nivel(k) { malha.geometry = linha.geometry = geos[Math.min(k, geos.length - 1)] },
    contorno(sim) { linha.visible = sim },
    descartar() { raiz.removeFromParent(); material.dispose(); tinta.dispose(); malha.customDepthMaterial.dispose() },
  }
  // ---------------------------------------------------------------- where a hand is, for what it holds or wears (boxing gloves)
  const meio = {}
  /** The middle, at rest, of what bone `i` moves. */
  function emRepouso(i) {
    if (meio[i]) return meio[i]
    const { aPos: P, aOsso: O, aPeso: W } = geos[0].attributes, v = new THREE.Vector3(); let n = 0
    for (let k = 0; k < P.count; k++) if (O.getX(k) === i && W.getX(k) > 0.6) { v.x += P.getX(k); v.y += P.getY(k); v.z += P.getZ(k); n++ }
    if (n) v.multiplyScalar(cab.tam / n); v.x += cab.min[0]; v.y += cab.min[1]; v.z += cab.min[2]
    return (meio[i] = v)
  }
  /** That point as bone `i` has it in the picture now, in `raiz`'s space. */
  p.osso = (i, r, out) => {
    const L = (y) => { const a = Math.floor(y), f = y - a, d = mov.textura.image.data, h = THREE.DataUtils.fromHalfFloat, o = []; for (let j = 0; j < 12; j++) { const q = i * 12 + j, A = h(d[a * mov.largura * 4 + q]), B = h(d[Math.min(a + 1, mov.linhas - 1) * mov.largura * 4 + q]); o.push(A + (B - A) * f) } return o }
    const g = u.uAgora.value; let m = L(g.x); if (g.z > 0) { const b = L(g.y); m = m.map((x, j) => x + (b[j] - x) * g.z) }
    out.set(r.x * m[0] + r.y * m[1] + r.z * m[2] + m[3], r.x * m[4] + r.y * m[5] + r.z * m[6] + m[7], r.x * m[8] + r.y * m[9] + r.z * m[10] + m[11])
    if (cab.pernas !== 1) { const h = 0.415; out.y -= h * (1 - cab.pernas) } // as the shader does to what's over the hips
    out.y -= u.uPiso.value; out.z += malha.position.z
    return out
  }
  p.repouso = (nome) => { const i = OSSOS.indexOf("J_Bip_" + nome); return { i, v: emRepouso(i) } }
  p.tocar("em_pe", { desde: Math.random() * 2 }); p.atualizar(0)
  return p
}
export { FPS, OSSOS }
