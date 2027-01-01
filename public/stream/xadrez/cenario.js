// The chess square on the page: the set as baked in Blender (scripts/xadrez/blender/, xadrez/assado/), in the late
// afternoon's light, the night's or on the way between them; the trees' crowns, baked per vertex, swaying a little; the
// sky; and the soft shadow under whoever stands on the pavement, falling as the sun does.
// Colours are as written (personagem.js's criarDesenho converts nothing), the textures as pictures.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { G_CENARIO } from "../podio/cenario.js"

const LOCAL = new URL("./assado/", import.meta.url).href
const PUBLICADO = "/personagens/xadrez/"

/** uNoite: 0 the afternoon … 1 the night; uT: seconds, for the wind. */
export const LUZ = { uNoite: { value: 0 }, uT: { value: 0 } }
/** Where the afternoon's sun is, from the table (praca.py's luzes). */
export const SOL = new THREE.Vector3(-11, 7.2, 8.2).normalize()

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

async function textura(url) {
  const t = await new THREE.TextureLoader().loadAsync(url)
  t.colorSpace = THREE.NoColorSpace
  t.flipY = false
  t.anisotropy = 8
  return t
}

/** { grupo, marcas: [{ tipo, x, y, z, … }] } */
export async function montarPraca() {
  const daqui = await fetch(`${LOCAL}praca.glb`, { method: "HEAD" }).then((r) => r.ok, () => false)
  const de = daqui ? LOCAL : PUBLICADO
  const partes = ["praca", "mesa", "chao"]
  const [g, ...t] = await Promise.all([new GLTFLoader().loadAsync(`${de}praca.glb`), ...partes.flatMap((p) => ["tarde", "noite"].map((e) => textura(`${de}${p}-${e}.webp`)))])
  const materiais = Object.fromEntries(
    partes.map((p, i) => [
      p,
      new THREE.ShaderMaterial({
        uniforms: { ...LUZ, tA: { value: t[i * 2] }, tB: { value: t[i * 2 + 1] } },
        vertexShader: VERT,
        fragmentShader: /* glsl */ `uniform sampler2D tA, tB; uniform float uNoite; varying vec2 vUv;
          void main(){ vec3 n = texture2D(tB, vUv).rgb; vec3 c = mix(texture2D(tA, vUv).rgb, n, uNoite);
            float m = min(n.r, n.g); // the lamps' glass, lit: past white, it blooms
            gl_FragColor = vec4(c + n * smoothstep(0.95, 0.995, m) * uNoite * 0.9, 1.0); }`,
      }),
    ]),
  )
  const VENTO = /* glsl */ `attribute vec3 _tarde, _noite; uniform float uT, uNoite; varying vec3 vC;
    vec3 ventar(vec3 p){ float k = smoothstep(1.2, 4.0, p.y) + 0.25; float a = p.x * 0.9 + p.z * 0.7;
      return p + vec3(sin(uT * 0.9 + a) * 0.022 + sin(uT * 3.1 + p.y * 9.0 + a * 5.0) * 0.006, sin(uT * 2.3 + a * 4.0) * 0.006, cos(uT * 0.8 + a) * 0.016) * k; }`
  const folhas = new THREE.ShaderMaterial({
    uniforms: LUZ,
    side: THREE.DoubleSide,
    vertexShader: `${VENTO} void main(){ vC = mix(_tarde, _noite, uNoite); gl_Position = projectionMatrix * modelViewMatrix * vec4(ventar(position), 1.0); }`,
    fragmentShader: "varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }",
  })
  const marcas = []
  g.scene.updateMatrixWorld(true)
  g.scene.traverse((o) => {
    if (o.userData?.tipo) {
      const p = o.getWorldPosition(new THREE.Vector3())
      marcas.push({ ...o.userData, x: p.x, y: p.y, z: p.z })
    }
    if (!o.isMesh) return
    const qual = /assado_(\w+)/.exec(o.material.name)?.[1]
    o.material = o.userData.cor = qual === "folhas" ? folhas : materiais[qual]
    o.userData.g = G_CENARIO
    o.frustumCulled = qual !== "folhas"
  })
  g.scene.add(ceu())
  return { grupo: g.scene, marcas }
}

function ceu() {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(90, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: LUZ,
      vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `varying vec3 p; uniform float uNoite, uT;
        float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
        float r(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ vec3 d = normalize(p); float y = max(d.y, 0.0);
          vec3 tarde = mix(mix(vec3(1.0, 0.80, 0.60), vec3(0.90, 0.74, 0.78), smoothstep(0.02, 0.16, y)), vec3(0.42, 0.58, 0.90), smoothstep(0.12, 0.55, y));
          vec3 noite = mix(vec3(0.14, 0.19, 0.44), vec3(0.02, 0.04, 0.16), smoothstep(0.0, 0.5, y));
          vec2 q = vec2(atan(d.z, d.x) * 5.0, y * 16.0) + uT * vec2(0.008, 0.0);
          float n = r(q) * 0.55 + r(q * 2.1) * 0.3 + r(q * 4.3) * 0.15;
          float nuvem = smoothstep(0.52, 0.66, n) * smoothstep(0.02, 0.1, y) * smoothstep(0.75, 0.25, y);
          tarde = mix(tarde, mix(vec3(1.0, 0.72, 0.58), vec3(1.0, 0.95, 0.86), smoothstep(0.5, 0.75, n)), nuvem * 0.85);
          noite += vec3(0.05, 0.06, 0.12) * nuvem + step(0.9972, h(floor(d.xy * 240.0))) * smoothstep(0.1, 0.4, y) * 0.55;
          gl_FragColor = vec4(mix(tarde, noite, uNoite), 1.0); }`,
    }),
  )
  m.renderOrder = -10
  m.userData.g = null
  return m
}

/** A soft shadow on what's flat under something: an ellipse that runs away from the sun. `r` its half width, `h` how
 * tall the thing is (how long the shadow goes). */
export function sombra(r, h, forca = 0.42) {
  const comp = Math.min(h * 0.95, 1.6)
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: { ...LUZ, uF: { value: forca }, uP: { value: r / (r * 2 + comp) } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      // across: the width; along: from the feet to the far end, fading
      fragmentShader: /* glsl */ `varying vec2 vUv; uniform float uF, uP, uNoite;
        void main(){ float y = vUv.y, x = abs(vUv.x - 0.5) * 2.0;
          float corpo = smoothstep(1.0, 0.45, length(vec2(x, (y - uP * 0.5 - 0.42) / 0.58))) * smoothstep(1.0, 0.1, y);
          float pe = smoothstep(1.0, 0.1, length(vec2(x, (y - uP) / max(uP, 0.05))));
          float a = mix(max(corpo * 0.8, pe), pe * 0.9, uNoite);
          gl_FragColor = vec4(mix(vec3(0.10, 0.10, 0.26), vec3(0.01, 0.02, 0.08), uNoite), a * uF); }`,
    }),
  )
  m.scale.set(r * 2, 1, r * 2 + comp)
  const g = new THREE.Group()
  m.position.z = -(r * 2 + comp) / 2 + r
  g.add(m)
  g.rotation.y = Math.atan2(SOL.x, SOL.z)
  g.renderOrder = 1
  m.renderOrder = 1
  m.userData.g = null
  return g
}
