// The podium's square on the page: the arena and the podium as baked in Blender (scripts/podio/, podio/assado/*.glb and
// their pictures), under the show's light, the suspense's penumbra or in between, plus the gate's light in the colour of
// whoever is coming; what's metal drawn with the square's own reflections; the doors, the screen over the portal, the
// night sky, the bulbs, the soft shadows under everyone's feet and the show's beams.
// Colours are as written (the page's renderer converts nothing: personagem.js's criarDesenho), textures as pictures.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"

const LOCAL = new URL("./assado/", import.meta.url).href
const PUBLICADO = "/personagens/podio/"
/** Where the baked files are: beside this module (this PC's checkout) or, released, with the characters. */
let base = null
async function pasta() {
  if (base) return base
  const daqui = await fetch(`${LOCAL}arena.glb`, { method: "HEAD" }).then((r) => r.ok).catch(() => false)
  return (base = daqui ? LOCAL : PUBLICADO)
}

/** What the suspense dims and the show lights, shared by every material of the square. */
export const LUZ = {
  uPenumbra: { value: 0 }, // 0 the show's light … 1 the suspense's
  uPortao: { value: new THREE.Color(0, 0, 0) }, // the gate's light, in its colour times its strength
  uClarao: { value: new THREE.Color(0, 0, 0) }, // a firework's or a flash's, over everything
}

const VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w; }`
const VERT_INST = VERT.replace("modelMatrix * vec4(position, 1.0)", "modelMatrix * instanceMatrix * vec4(position, 1.0)")

export const materialG = (lados = THREE.FrontSide, linhas = 0) =>
  new THREE.ShaderMaterial({
    uniforms: { uId: { value: linhas } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `uniform float uId; varying vec3 vN; varying vec3 vW;
      void main(){ vec3 n = normalize((viewMatrix * vec4(normalize(vN), 0.0)).xyz); if (!gl_FrontFacing) n = -n;
        gl_FragColor = vec4(n.xy, uId, -(viewMatrix * vec4(vW, 1.0)).z); }`,
    side: lados,
  })
// The baked square hides the characters' ink behind it but takes none itself (its edges are its light's): an id under 0
// (personagem.js's FRAG_TELA).
export const G_CENARIO = materialG(THREE.DoubleSide, -16)
export const G_SOLIDO = materialG()
export const G_DOIS = materialG(THREE.DoubleSide)

const assado = (t) =>
  new THREE.ShaderMaterial({
    uniforms: { ...LUZ, tA: { value: t.acesa }, tB: { value: t.penumbra }, tP: { value: t.portao } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D tA; uniform sampler2D tB; uniform sampler2D tP; uniform float uPenumbra; uniform vec3 uPortao; uniform vec3 uClarao;
      varying vec2 vUv;
      void main(){
        vec3 a = texture2D(tA, vUv).rgb; vec3 c = mix(a, texture2D(tB, vUv).rgb, uPenumbra);
        vec3 p = texture2D(tP, vUv).rgb * uPortao;
        c = 1.0 - (1.0 - c) * (1.0 - min(p, 0.98)); // light over light, never burnt flat
        c += a * uClarao + p * p * 0.12;
        gl_FragColor = vec4(c, 1.0);
      }`,
  })

let ambienteTex = null
/** Metal: the square's reflections (its picture from over the podium), as blurred as it's rough, in the metal's tint. */
export function metal(tinta, { rugoso = 0.3, mapa = null, relevo = 0, cor = null, instancias = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...LUZ, tAmb: { value: ambienteTex }, uTinta: { value: cruda(tinta) }, uRugoso: { value: rugoso }, uMapa: { value: mapa }, uRelevo: { value: relevo } },
    defines: { ...(mapa ? { MAPA: "" } : {}) },
    vertexShader: instancias ? VERT_INST : VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D tAmb; uniform vec3 uTinta; uniform float uRugoso; uniform sampler2D uMapa; uniform float uRelevo;
      uniform float uPenumbra; uniform vec3 uPortao; uniform vec3 uClarao;
      varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      vec3 amb(vec3 d, float borra){
        vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
        return textureLod(tAmb, uv, borra).rgb;
      }
      void main(){
        vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(cameraPosition - vW);
        float h = 1.0;
        #ifdef MAPA
        // the relief: the picture's light and dark as height
        h = texture2D(uMapa, vUv).r;
        vec3 px = dFdx(vW), py = dFdy(vW);
        float hx = dFdx(h), hy = dFdy(h);
        vec3 r1 = cross(py, N), r2 = cross(N, px);
        float det = dot(px, r1);
        N = normalize(abs(det) * N - sign(det) * (hx * r1 + hy * r2) * uRelevo);
        #endif
        vec3 R = reflect(-V, N);
        vec3 e = amb(R, uRugoso * 7.0);
        float brilho = smoothstep(0.62, 1.0, max(e.r, max(e.g, e.b)));
        float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        // a key light of its own, so a medal turning always catches it
        float chave = pow(max(dot(R, normalize(vec3(0.4, 0.75, 0.55))), 0.0), mix(90.0, 14.0, uRugoso));
        vec3 c = uTinta * (0.20 + 0.88 * e) * mix(0.42, 1.0, h) + uTinta * brilho * 0.22 + vec3(1.0, 0.95, 0.85) * (chave * 0.55 + fres * 0.14);
        c *= mix(1.0, 0.36, uPenumbra);
        c += uTinta * uPortao * 0.4 * max(dot(N, normalize(vec3(0.0, 0.2, -1.0))), 0.0);
        c += uTinta * uClarao * 0.6;
        gl_FragColor = vec4(min(c, 1.0), 1.0);
      }`,
  })
}
export const cruda = (h) => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace)

const METAIS = { ouro: ["#ffc24a", 0.24], prata: ["#dfe6f2", 0.22], bronze: ["#e08a52", 0.28], aco: ["#525d78", 0.5] }

const carregador = new GLTFLoader()
const imagens = new THREE.TextureLoader()
async function textura(url, { mapeia = false } = {}) {
  const t = await imagens.loadAsync(url)
  t.colorSpace = THREE.NoColorSpace
  t.flipY = mapeia // a GLB's pictures aren't flipped; the reflections are read as a map
  t.anisotropy = 8
  t.wrapS = mapeia ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  return t
}

/**
 * Loads the square and the podium for teams of `tam` with `n3` people on the third step (0: no third step, a match of
 * two teams; while that podium isn't published, the three-step one with its third empty). Resolves to { grupo, marcas,
 * degraus: { 1: { x, w, h } … }, telao, abrir(k), estrelas, atualizar(dt, s), penumbra(k), portao(cor, k), clarao(cor),
 * descartar() }.
 */
export async function montarCenario({ tam, n3 }) {
  const de = await pasta()
  ambienteTex ??= await textura(`${de}ambiente.webp`, { mapeia: true })
  const grupo = new THREE.Group()
  const marcas = []
  const usadas = []
  let telao = null
  const portas = []
  const pivos = {}
  const podio = `podio-${tam}-${n3}`
  const tem = n3 > 0 || (await fetch(`${de}${podio}.glb`, { method: "HEAD" }).then((r) => r.ok).catch(() => false))
  const pecas = await Promise.all(
    ["arena", tem ? podio : `podio-${tam}-${tam}`].map(async (nome) => {
      const [g, acesa, penumbra, portao] = await Promise.all([carregador.loadAsync(`${de}${nome}.glb`), ...["acesa", "penumbra", "portao"].map((e) => textura(`${de}${nome}-${e}.webp`))])
      usadas.push(acesa, penumbra, portao)
      return { g, mat: assado({ acesa, penumbra, portao }) }
    }),
  )
  for (const { g, mat } of pecas) {
    const lista = []
    g.scene.updateMatrixWorld(true)
    g.scene.traverse((o) => lista.push(o))
    for (const o of lista) {
      if (o.userData?.tipo) {
        const p = o.getWorldPosition(new THREE.Vector3())
        marcas.push({ nome: o.name, ...o.userData, x: p.x, y: p.y, z: p.z })
        if (o.userData.tipo === "pivo") pivos[o.userData.grupo] = p
      }
      if (!o.isMesh) continue
      const nome = o.name
      o.frustumCulled = true
      const metalDe = /^metal_([a-z]+)/.exec(nome)?.[1]
      if (metalDe && METAIS[metalDe]) o.material = metal(METAIS[metalDe][0], { rugoso: METAIS[metalDe][1] })
      else if (nome.startsWith("telao")) {
        telao = o
        o.material = new THREE.MeshBasicMaterial({ color: 0xffffff })
      } else if (nome.startsWith("bulbos"))
        o.material = new THREE.ShaderMaterial({
          uniforms: LUZ,
          vertexShader: VERT,
          fragmentShader: /* glsl */ `uniform float uPenumbra; varying vec3 vN; varying vec3 vW;
            void main(){ float f = max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.0);
              gl_FragColor = vec4(mix(vec3(1.0, 0.74, 0.38), vec3(1.0, 0.96, 0.84), f * f) * mix(2.6, 2.2, uPenumbra), 1.0); }`, // over white: they glow (clima.js)
        })
      else if (nome.startsWith("fio")) o.material = new THREE.MeshBasicMaterial({ color: cruda("#1c1e2a") })
      else o.material = mat
      o.userData.cor = o.material
      o.userData.g = G_CENARIO
      if (nome.startsWith("porta_")) portas.push({ o, lado: nome.startsWith("porta_e") ? -1 : 1 })
    }
    grupo.add(g.scene)
  }
  const degraus = {}
  for (const m of marcas) if (m.tipo === "degrau") degraus[m.n] = { x: m.x, w: m.largura, h: m.altura }

  // --- The night: a deep sky, stars, the moon's haze, behind everything
  const ceu = new THREE.Mesh(
    new THREE.SphereGeometry(90, 32, 20),
    new THREE.ShaderMaterial({
      uniforms: { ...LUZ, uT: { value: 0 } },
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uT; uniform float uPenumbra; uniform vec3 uClarao; varying vec3 vD;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          vec3 d = normalize(vD); float y = max(d.y, 0.0);
          vec3 c = mix(vec3(0.16, 0.20, 0.52), vec3(0.035, 0.05, 0.20), smoothstep(0.0, 0.55, y));
          c += vec3(0.30, 0.17, 0.16) * exp(-y * 9.0);
          c *= mix(1.0, 0.55, uPenumbra);
          for (int k = 0; k < 2; k++) {
            float n = k == 0 ? 95.0 : 170.0;
            vec2 q = vec2(atan(d.z, d.x) * n / 3.1416, d.y * n * 0.6);
            vec2 i = floor(q); float r = h(i + float(k) * 7.0);
            vec2 o = vec2(h(i + 3.1), h(i + 9.7)) * 0.7 + 0.15;
            float e = smoothstep(0.13 * h(i + 5.0) + 0.05, 0.0, length(fract(q) - o)) * step(0.86, r);
            c += e * vec3(0.8, 0.88, 1.0) * (0.55 + 0.45 * sin(uT * (0.6 + r) + r * 60.0)) * smoothstep(0.02, 0.3, y);
          }
          gl_FragColor = vec4(c + uClarao * 0.35, 1.0);
        }`,
    }),
  )
  ceu.renderOrder = -10
  grupo.add(ceu)

  // The floor past the square's edge, for the wide shots: the boards' tone, going down into the night
  const fora = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 14).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: LUZ,
      vertexShader: VERT,
      fragmentShader: `uniform float uPenumbra; varying vec3 vW; void main(){ vec3 c = mix(vec3(0.60, 0.36, 0.22), vec3(0.10, 0.09, 0.20), smoothstep(6.9, 10.5, vW.z)); gl_FragColor = vec4(c * mix(1.0, 0.4, uPenumbra), 1.0); }`,
    }),
  )
  fora.position.set(0, -0.012, 13.8)
  grupo.add(fora)

  // --- Soft shadows: under each foot and a wider one under the body
  const MAX = 260
  const sombras = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: `varying vec2 vUv; attribute float forca; varying float vF; void main(){ vUv = uv; vF = forca; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vUv; varying float vF; void main(){ float r = length(vUv - 0.5) * 2.0; float a = pow(max(1.0 - r, 0.0), 1.5); gl_FragColor = vec4(0.02, 0.03, 0.14, a * vF); }`,
    }),
    MAX,
  )
  const forcas = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1)
  sombras.geometry.setAttribute("forca", forcas)
  sombras.frustumCulled = false
  sombras.renderOrder = 1
  sombras.count = 0
  grupo.add(sombras)
  const mAux = new THREE.Matrix4()

  const alvo = { penumbra: 0, abre: 0, portao: 0, cor: new THREE.Color(1, 1, 1) }
  const agora = { penumbra: 0, abre: 0, portao: 0, clarao: 0 }
  const corClarao = new THREE.Color(1, 1, 1)
  LUZ.uPenumbra.value = 0
  LUZ.uPortao.value.setRGB(0, 0, 0)
  LUZ.uClarao.value.setRGB(0, 0, 0)

  return {
    grupo,
    marcas,
    degraus,
    telao,
    get penumbra() {
      return agora.penumbra
    },
    escurecer(k) {
      alvo.penumbra = k
    },
    /** The doors from shut (0) to open (1), and the light behind them. */
    portao(abre, luz, cor = null) {
      alvo.abre = abre
      alvo.portao = luz
      if (cor) alvo.cor.copy(cor)
    },
    clarao(cor, k) {
      if (k > agora.clarao) corClarao.copy(cor)
      agora.clarao = Math.max(agora.clarao, k)
    },
    /** One shadow per call: from sombrasNovas() on, each frame. */
    sombrasNovas() {
      sombras.count = 0
    },
    sombra(x, y, z, raio, forca = 0.5) {
      if (sombras.count >= MAX) return
      const i = sombras.count++
      mAux.makeScale(raio * 2, 1, raio * 2).setPosition(x, y + 0.012, z)
      sombras.setMatrixAt(i, mAux)
      forcas.array[i] = forca
    },
    atualizar(dt, s) {
      const ir = (de, para, vel) => de + (para - de) * (1 - Math.exp(-dt * vel))
      agora.penumbra = ir(agora.penumbra, alvo.penumbra, 1.7)
      agora.abre = ir(agora.abre, alvo.abre, 2.1)
      agora.portao = ir(agora.portao, alvo.portao, 2.4)
      agora.clarao *= Math.exp(-dt * 3.4)
      LUZ.uPenumbra.value = agora.penumbra
      // what gets past the leaves follows how open they are
      LUZ.uPortao.value.copy(alvo.cor).multiplyScalar(agora.portao * (0.04 + 0.96 * agora.abre))
      LUZ.uClarao.value.copy(corClarao).multiplyScalar(agora.clarao)
      const k = agora.abre * agora.abre * (3 - 2 * agora.abre)
      for (const p of portas) p.o.rotation.y = -p.lado * 1.62 * k
      ceu.material.uniforms.uT.value = s
      sombras.instanceMatrix.needsUpdate = true
      forcas.needsUpdate = true
    },
    descartar() {
      for (const t of usadas) t.dispose()
      grupo.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose?.()))
    },
  }
}
