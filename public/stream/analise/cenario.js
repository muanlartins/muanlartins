// The Sala de Análise's studio on the page: the set as baked in Blender (scripts/analise/, analise/assado/), under the
// show's light, the analysis's penumbra or in between, plus the table's own light; the metals with the room's
// reflections; and the two screens the page paints, the video wall (RLR's picture) and the light box.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { LUZ, G_CENARIO, cruda } from "../podio/cenario.js"

export { LUZ, G_CENARIO, cruda }
const LOCAL = new URL("./assado/", import.meta.url).href
const PUBLICADO = "/personagens/analise/"
const VERT = /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`

async function textura(url, mapa = false) {
  const t = await new THREE.TextureLoader().loadAsync(url)
  t.colorSpace = THREE.NoColorSpace
  t.flipY = mapa
  t.anisotropy = 8
  if (mapa) t.wrapS = THREE.RepeatWrapping
  return t
}

/** A screen lit from within: `tex` over its glass, `uForca` its brightness; `telao` bends a little light to the rims. */
export function materialTela(tex) {
  return new THREE.ShaderMaterial({
    uniforms: { ...LUZ, tT: { value: tex }, uForca: { value: 1 }, uLiga: { value: 1 } },
    vertexShader: VERT,
    side: THREE.DoubleSide,
    fragmentShader: /* glsl */ `uniform sampler2D tT; uniform float uForca, uLiga; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vec2 q = vec2(vUv.x, 1.0 - vUv.y); // a GLB's v runs down
        // switching on: a bright line that opens
        float d = abs(q.y - 0.5) * 2.0; float a = smoothstep(uLiga * 1.04, uLiga * 1.04 - 0.05, d);
        vec3 c = texture2D(tT, q).rgb * uForca * a + vec3(0.7, 0.85, 1.0) * smoothstep(0.05, 0.0, abs(d - uLiga)) * step(0.001, uLiga) * step(uLiga, 0.99) * 2.0;
        vec2 b = smoothstep(vec2(0.0), vec2(0.012, 0.02), q) * smoothstep(vec2(0.0), vec2(0.012, 0.02), 1.0 - q);
        c *= mix(0.7, 1.0, b.x * b.y);
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 3.0);
        gl_FragColor = vec4(c + vec3(0.03, 0.045, 0.1) + f * vec3(0.08, 0.1, 0.18), 1.0);
      }`,
  })
}

/** Loads the set: { grupo, marcas: { name: { x, y, z, … } }, telao, negatoscopio } (the two screens' meshes). */
export async function montarEstudio() {
  const daqui = await fetch(`${LOCAL}estudio.glb`, { method: "HEAD" }).then((r) => r.ok, () => false)
  const de = daqui ? LOCAL : PUBLICADO
  const [g, tA, tB, tP, tE, tAmb] = await Promise.all([
    new GLTFLoader().loadAsync(`${de}estudio.glb`),
    ...["acesa", "penumbra", "portao", "brilho"].map((n) => textura(`${de}estudio-${n}.webp`)),
    textura(`${de}ambiente.webp`, true),
  ])
  const assado = new THREE.ShaderMaterial({
    uniforms: { ...LUZ, tA: { value: tA }, tB: { value: tB }, tP: { value: tP }, tE: { value: tE } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `uniform sampler2D tA, tB, tP, tE; uniform float uPenumbra; uniform vec3 uPortao; uniform vec3 uClarao; varying vec2 vUv;
      void main(){
        vec3 a = texture2D(tA, vUv).rgb; vec3 c = mix(a, texture2D(tB, vUv).rgb, uPenumbra);
        vec3 p = texture2D(tP, vUv).rgb * uPortao;
        c = 1.0 - (1.0 - c) * (1.0 - min(p, 0.98));
        vec3 e = texture2D(tE, vUv).rgb;
        gl_FragColor = vec4(c * mix(1.0, 0.66, uPenumbra) + a * uClarao + pow(e, vec3(2.2)) * mix(0.9, 1.5, uPenumbra), 1.0); // what glows goes past white: it blooms
      }`,
  })
  const metal = (tinta, rugoso) =>
    new THREE.ShaderMaterial({
      uniforms: { ...LUZ, tAmb: { value: tAmb }, uTinta: { value: cruda(tinta) }, uRugoso: { value: rugoso } },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `uniform sampler2D tAmb; uniform vec3 uTinta; uniform float uRugoso, uPenumbra; varying vec3 vN; varying vec3 vW;
        void main(){
          vec3 N = normalize(vN), V = normalize(cameraPosition - vW), R = reflect(-V, N);
          vec2 uv = vec2(atan(R.z, R.x) * 0.15915494 + 0.5, asin(clamp(R.y, -1.0, 1.0)) * 0.31830989 + 0.5);
          vec3 e = textureLod(tAmb, uv, uRugoso * 7.0).rgb;
          float f = pow(1.0 - max(dot(N, V), 0.0), 4.0);
          gl_FragColor = vec4(uTinta * (0.16 + 0.95 * e) * mix(1.0, 0.5, uPenumbra) + f * 0.16, 1.0);
        }`,
    })
  const METAIS = { aco: metal("#59627a", 0.5), cromo: metal("#dfe6f2", 0.2) }
  const marcas = {}
  let telao = null
  let negatoscopio = null
  g.scene.updateMatrixWorld(true)
  const lista = []
  g.scene.traverse((o) => lista.push(o))
  for (const o of lista) {
    if (o.userData?.tipo) {
      const p = o.getWorldPosition(new THREE.Vector3())
      marcas[{ lugar: o.userData.papel, plateia: o.name }[o.userData.tipo] ?? o.userData.tipo] = { ...o.userData, x: p.x, y: p.y, z: p.z }
    }
    if (!o.isMesh) continue
    const k = /^metal_([a-z]+)/.exec(o.name)?.[1]
    if (o.name.startsWith("telao")) telao = o
    else if (o.name.startsWith("negatoscopio")) negatoscopio = o
    else o.material = METAIS[k] ?? assado
    o.userData.cor = o.material
    o.userData.g = G_CENARIO
  }
  return { grupo: g.scene, marcas, telao, negatoscopio }
}
