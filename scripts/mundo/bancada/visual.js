// How the world is drawn (mundo/estilo.md): the painted materials, the lamps' light, the grass, the sky, what floats in
// the air and the glow over the finished picture. Everything reads one picture of painted tiles (texturas/pintar.py).
import * as THREE from "three"

const LIN = THREE.LinearSRGBColorSpace
export const c = (h) => h.isColor ? h.clone() : new THREE.Color().setStyle(h, LIN)
// The hours: the light's colour, the shadow's, the sky from top to bottom, how much the lamps count and glow
export const HORAS = {
  dia: { luz: "#fffaf0", sombra: "#b3aaf0", ceu: ["#2f8df2", "#86cfff", "#fff0d2", "#b9e2ff"], bruma: "#c6e8ff", rim: "#fff6d8", lampadas: 0.0, brilho: 1.06, nuvens: 0.5, estrelas: 0, nuvemCeu: "#ffffff", satura: 1.06 },
  tarde: { luz: "#ffddb8", sombra: "#9a78cc", ceu: ["#5f74e6", "#ffab9f", "#ffd9b4", "#c9a3e6"], bruma: "#ffcdb8", rim: "#ffd9a0", lampadas: 0.38, brilho: 1.3, nuvens: 0.35, estrelas: 0, nuvemCeu: "#ffd9c4", satura: 1.08 },
  noite: { luz: "#7c8ae6", sombra: "#3d4093", ceu: ["#0e1444", "#2f3688", "#8a76cf", "#242a70"], bruma: "#4b4fa4", rim: "#9db6ff", lampadas: 0.95, brilho: 1.5, nuvens: 0, estrelas: 1, nuvemCeu: "#6d72c4", satura: 1.06 },
}
for (const h of Object.values(HORAS)) for (const k of ["luz", "sombra", "bruma", "rim", "nuvemCeu"]) h[k] = c(h[k])
for (const h of Object.values(HORAS)) h.ceu = h.ceu.map(c)
HORAS.noite.escuro = 1; HORAS.dia.escuro = 0; HORAS.tarde.escuro = 0.25
/** The hour between two: `k` 0 is `a`, 1 is `b`. */
export function entreHoras(a, b, k) {
  const h = {}
  for (const n in a) h[n] = n === "ceu" ? a.ceu.map((x, i) => x.clone().lerp(b.ceu[i], k)) : a[n].isColor ? a[n].clone().lerp(b[n], k) : a[n] + (b[n] - a[n]) * k
  return h
}
export const LUZ = new THREE.Vector3(-0.55, 0.65, 0.75).normalize()
export const tempo = { value: 0 }
/** The world's clock, the same for everybody: the residents' day, the trains, the training in the gym. */
export const relogio = { segundo: 0 }
/** Who the camera follows (x, y, z of the chest; w 1 while it does): the treetops in between open up. */
export const seguido = { value: new THREE.Vector4() }

/** The painted tiles as one array texture. */
export async function carregarPintura(url, n = 10) {
  const img = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: "none" })
  const L = img.width, tela = new OffscreenCanvas(L, L * n), g = tela.getContext("2d", { willReadFrequently: true })
  g.drawImage(img, 0, 0)
  const t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, L, L * n).data.buffer), L, L, n)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true
  return { value: t }
}

// ---------------------------------------------------------------- the lamps' light
// Any number of lamps for the price of two reads: how much light reaches each spot of the ground, and from where, is
// worked out once over a map of the islands seen from above.
export const MAPA = { x0: -100, z0: -116, w: 210, d: 216 }
export function mapaDeLuz(luzes, { x0, z0, w, d } = MAPA) {
  const nx = Math.ceil(w * 4), nz = Math.ceil(d * 4)
  const cor = new Float32Array(nx * nz * 4), dir = new Float32Array(nx * nz * 4)
  const pintar = (luzes) => { for (const { p, cor: k, raio: r, forca = 1 } of luzes) {
    const i0 = Math.max(0, Math.floor(((p.x - r - x0) / w) * nx)), i1 = Math.min(nx - 1, Math.ceil(((p.x + r - x0) / w) * nx))
    const j0 = Math.max(0, Math.floor(((p.z - r - z0) / d) * nz)), j1 = Math.min(nz - 1, Math.ceil(((p.z + r - z0) / d) * nz))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = p.x - (x0 + ((i + 0.5) / nx) * w), dz = p.z - (z0 + ((j + 0.5) / nz) * d), q = Math.hypot(dx, dz) / r
      if (q >= 1) continue
      const f = forca * (1 - q * q) ** 2 * (1 / (1 + 5 * q * q) + 0.12), o = (j * nx + i) * 4, m = Math.hypot(dx, dz, 1.5)
      cor[o] += k.r * f; cor[o + 1] += k.g * f; cor[o + 2] += k.b * f
      dir[o] += (dx / m) * f; dir[o + 1] += (1.5 / m) * f; dir[o + 2] += (dz / m) * f; dir[o + 3] += p.y * f; cor[o + 3] += f
    }
  } }
  pintar(luzes)
  const meia = (a, h) => { for (let i = 0; i < a.length; i++) h[i] = THREE.DataUtils.toHalfFloat(a[i]); return h }
  const tex = (a) => {
    const h = meia(a, new Uint16Array(a.length))
    const t = new THREE.DataTexture(h, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType)
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true
    return { value: t }
  }
  const uLmCor = tex(cor), uLmDir = tex(dir)
  return {
    uLmCor, uLmDir, uMapa: { value: new THREE.Vector4(x0, z0, w, d) },
    /** More lamps, of an island that came later. */
    somar(mais) { pintar(mais); for (const [u, a] of [[uLmCor, cor], [uLmDir, dir]]) { meia(a, u.value.image.data); u.value.needsUpdate = true } },
    /** The light at a spot, for whoever walks by. */
    em(x, z, saida = new THREE.Color()) {
      const i = Math.floor(((x - x0) / w) * nx), j = Math.floor(((z - z0) / d) * nz)
      if (i < 0 || j < 0 || i >= nx || j >= nz) return saida.setRGB(0, 0, 0)
      const o = (j * nx + i) * 4
      return saida.setRGB(cor[o], cor[o + 1], cor[o + 2])
    },
  }
}
const GLSL_LUZ = /* glsl */ `
uniform sampler2D uLmCor; uniform sampler2D uLmDir; uniform float uLampadas;
uniform vec4 uMapa;
vec3 luzDasLampadas(vec3 p, vec3 N, float macio){
  vec2 uv = (p.xz - uMapa.xy) / uMapa.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
  vec4 a = texture2D(uLmCor, uv), b = texture2D(uLmDir, uv);
  if (a.a < 0.002) return vec3(0.0);
  float alto = b.a / a.a; // the lamps' mean height here
  vec3 L = normalize(b.xyz + vec3(0.0, clamp(alto - p.y - 1.5, -3.0, 2.0) * a.a * 0.4, 0.0) + 1e-4);
  float k = mix(smoothstep(-0.05, 0.45, dot(N, L)), 1.0, macio) * (1.0 - smoothstep(alto + 0.2, alto + 3.2, p.y)) * smoothstep(alto - 8.0, alto - 4.5, p.y);
  return a.rgb / (1.0 + 0.35 * a.a) * k;
}`

// ---------------------------------------------------------------- the painted materials
const VERT = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 color; uniform float uVento; uniform float uTempo;
varying vec4 vCor; varying vec3 vN; varying vec3 vW; varying vec2 vPeca;
void main(){
  vCor = color; vPeca = uv;
  vec3 transformed = position; vec3 objectNormal = normal;
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
  float rajada = 0.6 + 0.8 * smoothstep(-0.3, 1.0, sin(uTempo * 0.5 - worldPosition.x * 0.08 - worldPosition.z * 0.05));
  worldPosition.xyz += uVento * rajada * vec3(sin(uTempo * 1.3 + worldPosition.x * 0.7 + worldPosition.y * 1.4), 0.35 * sin(uTempo * 1.7 + worldPosition.z), sin(uTempo * 1.1 + worldPosition.z * 0.8 + worldPosition.y)) * 0.045;
  vW = worldPosition.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vec3 transformedNormal = normalMatrix * normal;
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}`
const CABECA = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
precision highp sampler2DArray;
uniform sampler2DArray uPintura;
uniform vec3 uLuz; uniform vec3 uCorLuz; uniform vec3 uSombra; uniform vec3 uBruma; uniform vec3 uRim; uniform float uMacio; uniform float uTempo; uniform float uNuvens;
${GLSL_LUZ}
float sombraDaNuvem(vec3 p){
  float n = texture(uPintura, vec3(p.xz / 95.0 + vec2(uTempo * 0.0045, uTempo * 0.002), 9.0)).r;
  return 1.0 - uNuvens * smoothstep(0.56, 0.68, n);
}
// one step of light; the shadow keeps the colour alive, and where light turns to shadow the paint warms up
vec3 iluminar(vec3 base, vec3 N, float l, float ao){
  vec3 s = base * mix(uSombra, vec3(1.0), 0.16);
  s = mix(s, s * 1.12 + 0.02, max(N.y, 0.0));
  s += base * vec3(0.10, 0.07, 0.03) * max(-N.y, 0.0);
  vec3 cor = mix(s, base * uCorLuz, l);
  cor += base * vec3(0.10, 0.015, -0.03) * 4.0 * l * (1.0 - l);
  return cor * mix(mix(uSombra, vec3(1.0), 0.35), vec3(1.0), ao);
}
vec3 comBruma(vec3 cor, vec3 p){
  float d = distance(cameraPosition, p);
  float baixo = smoothstep(-4.0, -26.0, p.y) * 0.5; // the depths fade into the clouds
  return mix(cor, uBruma, max(0.72 * smoothstep(60.0, 210.0, d), baixo));
}`
const FRAG = /* glsl */ `${CABECA}
uniform float uGiro; uniform float uAgua; uniform float uFolha; uniform float uPinta; uniform vec4 uSeguido;
varying vec4 vCor; varying vec3 vN; varying vec3 vW; varying vec2 vPeca;
const float TAM[10] = float[10](1.0, 2.4, 1.1, 1.95, 1.9, 7.0, 3.0, 1.7, 2.0, 2.3);
const float FORCA[10] = float[10](0.0, 0.34, 0.8, 0.85, 0.5, 0.5, 0.6, 0.45, 0.9, 0.9);
const float RELEVO[10] = float[10](0.0, 0.015, 0.05, 0.15, 0.03, 0.10, 0.0, 0.0, 0.10, 0.12);
void main(){
  if (uFolha > 0.5 && uSeguido.w > 0.5 && vW.y > uSeguido.y - 0.2) {
    vec3 k = uSeguido.xyz - cameraPosition; float t = dot(vW - cameraPosition, k) / dot(k, k);
    if (t < 0.96 && length(vW - cameraPosition - k * clamp(t, 0.0, 1.0)) < 0.85 + 0.6 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
  }
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float dist = distance(cameraPosition, vW);
  vec3 base = vCor.rgb;
  int tx = int(floor(vPeca.x * 16.0));
  if (tx > 0 && tx < 10) {
    // the tile laid along the piece, on the side that faces
    float a = -vPeca.y * 6.2831853 + uGiro, co = cos(a), se = sin(a);
    vec3 q = vec3(vW.x * co - vW.z * se, vW.y, -vW.x * se - vW.z * co) / TAM[tx];
    vec3 n = abs(vec3(N.x * co - N.z * se, N.y, -N.x * se - N.z * co));
    vec3 w = pow(n, vec3(7.0)); w /= w.x + w.y + w.z;
    float k = float(tx - 1);
    vec2 t = w.x * texture(uPintura, vec3(q.z, -q.y, k)).rg + w.y * texture(uPintura, vec3(q.x, q.z, k)).rg + w.z * texture(uPintura, vec3(q.x, -q.y, k)).rg;
    float p = (t.r - 0.5) * 2.0 * FORCA[tx] * uPinta;
    // light strokes go warm, dark ones cool
    base *= 1.0 + p * vec3(1.05, 1.0, 0.82) * 0.95;
    float r = RELEVO[tx] * uPinta * (1.0 - smoothstep(18.0, 45.0, dist));
    if (r > 0.0) {
      vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, N), r2 = cross(N, dx);
      float det = dot(dx, r1);
      vec3 m = abs(det) * N - sign(det) * r * (dFdx(t.g) * r1 + dFdy(t.g) * r2); float mm = dot(m, m);
      if (mm > 0.0) N = m * inversesqrt(mm); // nothing to lean on in a sliver of a triangle
    }
  }
  // a wash of paint over big surfaces, so nothing is one flat colour
  float lavado = texture(uPintura, vec3((vW.xz + vW.y * vec2(0.7, 0.4)) / 13.0, 9.0)).g - 0.5;
  base *= 1.0 + lavado * 0.13 * uPinta * vec3(1.1, 1.0, 0.75);
  float ndl = dot(N, uLuz);
  float sm = getShadowMask() * 1.0;
  float l = min(smoothstep(0.02 - uMacio, 0.07 + uMacio, ndl), smoothstep(0.35, 0.65, sm)) * sombraDaNuvem(vW);
  float ao = smoothstep(0.1, 0.95, vCor.a);
  vec3 cor = iluminar(base, N, l, ao);
  // leaves let the sun through
  cor += uFolha * base * vec3(0.30, 0.26, 0.06) * uCorLuz * pow(max(dot(-V, uLuz), 0.0), 2.0) * (0.35 + 0.65 * sm);
  cor += base * luzDasLampadas(vW, N, 0.35 * uFolha) * uLampadas * mix(0.55, 1.0, ao);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  cor = mix(cor, uRim, fres * 0.30 * smoothstep(-0.1, 0.5, N.y + 0.25) * mix(0.35, 1.0, l));
  if (uAgua > 0.5) {
    float deitada = smoothstep(0.6, 0.9, N.y);
    float r = length(vW.xz);
    vec2 on = vec2(texture(uPintura, vec3(vW.xz / 3.2 + vec2(0.0, uTempo * 0.03), 9.0)).g, texture(uPintura, vec3(vW.zx / 2.3 - vec2(uTempo * 0.025, 0.0), 9.0)).g);
    float rede = abs(on.x - on.y); // light dancing on the bottom
    float anel = sin(r * 8.0 - uTempo * 3.2 + on.x * 5.0);
    vec3 fundo = mix(vec3(0.20, 0.60, 0.94), vec3(0.45, 0.86, 1.0), smoothstep(0.35, 0.65, on.x));
    fundo = mix(fundo, vec3(0.86, 0.98, 1.0), smoothstep(0.045, 0.0, rede) * 0.55);
    fundo = mix(fundo, vec3(1.0), smoothstep(0.90, 0.97, anel) * 0.6);
    vec3 cai = mix(vec3(0.55, 0.88, 1.0), vec3(1.0), smoothstep(0.1, 0.7, sin(vW.y * 9.0 + uTempo * 9.0 + on.x * 6.0)));
    vec3 ag = mix(cai, fundo, deitada);
    cor = ag * mix(mix(uSombra, vec3(1.0), 0.35), uCorLuz, 0.75) + ag * luzDasLampadas(vW, N, 0.5) * uLampadas * 0.7;
    cor += pow(max(dot(reflect(-uLuz, normalize(N + vec3(on.x - 0.5, 0.0, on.y - 0.5) * 0.5)), V), 0.0), 60.0) * 1.4 * deitada;
    cor = mix(cor, uRim, fres * 0.35);
  }
  gl_FragColor = vec4(comBruma(min(cor, vec3(uAgua > 0.5 ? 2.0 : 1.25)), vW), 1.0);
}`

// A building that opens: it comes undone from the roof down, a line of light where it's going (cenas.js moves `abre`).
const CORTA = `uniform vec2 uAbre;`, CORTE = `
  float noCorte = 99.0;
  if (uAbre.x > 0.0) { float ate = mix(uAbre.y, -0.6, uAbre.x); noCorte = ate - vW.y - 0.9 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (noCorte < 0.0) discard; }`
/** A copy of an island's materials for a building that opens: `abre` (0 whole … 1 gone, the height it starts at). */
export function queAbrem(mats, abre) {
  const r = {}
  for (const [n, m] of Object.entries(mats)) {
    const o = (r[n] = m.clone()); o.uniforms = { ...m.uniforms, uAbre: abre }
    const f = m.fragmentShader, i = f.lastIndexOf("}"), k = f.indexOf("void main(){") // the map of lights and the hour stay shared
    o.fragmentShader = f.slice(0, k) + CORTA + "void main(){" + CORTE + f.slice(k + 12, i) + "  gl_FragColor.rgb = mix(vec3(0.55, 0.78, 1.7), gl_FragColor.rgb, smoothstep(0.0, 0.5, noCorte)); }"
  }
  return r
}

/** Every material of an island turned `giro` radians. */
export function criarMateriais({ H, pintura, luzes, pinta = 1 }) {
  const comuns = { uPintura: pintura, uLmCor: luzes.uLmCor, uLmDir: luzes.uLmDir, uMapa: luzes.uMapa, uLampadas: { value: H.lampadas }, uLuz: { value: LUZ }, uCorLuz: { value: H.luz }, uSombra: { value: H.sombra }, uBruma: { value: H.bruma }, uRim: { value: H.rim }, uNuvens: { value: H.nuvens }, uPinta: { value: pinta }, uTempo: tempo, uSeguido: seguido }
  const pintado = (x, giro) => {
    const m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.lights), vertexShader: VERT, fragmentShader: FRAG, lights: true })
    Object.assign(m.uniforms, comuns, { uGiro: { value: giro } }, Object.fromEntries(Object.entries({ uMacio: 0, uVento: 0, uAgua: 0, uFolha: 0, ...x }).map(([k, v]) => [k, { value: v }])))
    return m
  }
  // what gives light: over 1, so the picture glows round it
  const VL = `attribute vec4 color; varying vec4 vCor; varying vec3 vN; varying vec3 vW; void main(){ vCor = color; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`
  const brilho = new THREE.ShaderMaterial({ uniforms: { uForca: { value: H.brilho }, uTempo: tempo }, vertexShader: VL, fragmentShader: `uniform float uForca; uniform float uTempo; varying vec4 vCor; varying vec3 vN; varying vec3 vW;
    void main(){ float f = max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.0);
      float tremor = 1.0 + 0.04 * sin(uTempo * 3.0 + vW.x * 3.0 + vW.z * 5.0);
      float acesa = (uForca - 1.0) * 1.6;
      vec3 k = mix(vCor.rgb * mix(vec3(1.0), vec3(1.0, 0.86, 0.62), min(acesa, 1.0)), vec3(1.0, 0.95, 0.80), 0.35 * pow(f, 4.0)); // by night a warm flame, paler in its heart
      gl_FragColor = vec4(k * mix(1.0, uForca * tremor, vCor.a * (0.35 + 0.65 * f)), 1.0); }` })
  const magia = new THREE.ShaderMaterial({ uniforms: { uTempo: tempo, uForca: { value: 1 + (H.brilho - 1) * 0.35 } }, vertexShader: VL, fragmentShader: `uniform float uTempo; uniform float uForca; varying vec4 vCor; varying vec3 vN; varying vec3 vW;
    void main(){ float f = max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.0);
      float pulso = smoothstep(0.86, 1.0, sin(vW.z * 0.35 + vW.x * 0.2 - uTempo * 2.2)); // light running along
      gl_FragColor = vec4((mix(vCor.rgb, vec3(0.8, 0.9, 1.0), 0.5 * pow(1.0 - f, 2.0)) * 1.0 + vec3(0.2, 0.3, 0.55) * pulso) * uForca, 1.0); }` })
  // the Σ: a cut gem, each facet its own blue, light moving inside it
  const sigma = new THREE.ShaderMaterial({ uniforms: { uTempo: tempo, uPintura: pintura, uForca: { value: 1 + (H.brilho - 1) * 0.3 } }, vertexShader: VL, fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray uPintura; uniform float uTempo; uniform float uForca; varying vec3 vN; varying vec3 vW;
    void main(){ vec3 N = cross(dFdx(vW), dFdy(vW)); N = dot(N, N) > 0.0 ? N * inversesqrt(dot(N, N)) : normalize(vN); vec3 V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
      vec3 R = reflect(-V, N);
      vec3 dentro = vW + refract(-V, N, 0.75) * 0.5;
      float n = texture(uPintura, vec3(dentro.xy / 2.6 + vec2(uTempo * 0.02, -uTempo * 0.03), 9.0)).g;
      float alto = clamp((vW.y - 2.3) / 2.5, 0.0, 1.0);
      vec3 k = mix(vec3(0.05, 0.20, 0.78), vec3(0.25, 0.50, 1.0), alto);
      k = mix(k, vec3(0.45, 0.68, 1.0), smoothstep(0.5, 0.75, n) * 0.55);
      float ceu = smoothstep(-0.1, 0.9, R.y), luz = pow(max(dot(R, normalize(vec3(-0.35, 0.75, 0.65))), 0.0), 9.0);
      k += vec3(0.20, 0.30, 0.45) * ceu * 0.55 + vec3(0.9, 0.95, 1.0) * luz * 0.9;
      k = mix(k, vec3(0.72, 0.86, 1.0), pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.7);
      float varre = smoothstep(0.96, 1.0, sin((vW.x + vW.y) * 0.9 - uTempo * 0.9)); // a glint that crosses it now and then
      gl_FragColor = vec4(k * uForca + varre * 0.55, 1.0); }` })
  return {
    comuns, pintado,
    hora(h) {
      comuns.uLampadas.value = h.lampadas; comuns.uCorLuz.value = h.luz; comuns.uSombra.value = h.sombra; comuns.uBruma.value = h.bruma; comuns.uRim.value = h.rim; comuns.uNuvens.value = h.nuvens
      brilho.uniforms.uForca.value = h.brilho; magia.uniforms.uForca.value = 1 + (h.brilho - 1) * 0.35; sigma.uniforms.uForca.value = 1 + (h.brilho - 1) * 0.3
    },
    de: (giro = 0) => ({
      solido: pintado({}, giro), vento: pintado({ uMacio: 0.16, uVento: 1, uFolha: 1 }, giro), pedra: pintado({ uMacio: 0.22 }, giro), nuvem: pintado({ uMacio: 0.35 }, giro), agua: pintado({ uAgua: 1 }, giro), brilho, magia, sigma,
    }),
  }
}

// ---------------------------------------------------------------- the grass
/** Blades where the island's file says: each tuft leans its own way, a gust runs over the field. */
export async function plantar(url, { comuns, matriz, parte = 1 }) {
  const dados = new Int16Array(await (await fetch(url)).arrayBuffer()), n = Math.floor((dados.length / 4) * parte)
  const v = [], ix = [], s = ((k) => () => (k = (k * 16807) % 2147483647) / 2147483647)(5)
  for (let b = 0; b < 4; b++) { // (across, up, blade's turn, blade's lean and offset)
    const a = (b / 4) * 6.283 + s() * 1.2, inc = 0.25 + s() * 0.45, h = 0.7 + s() * 0.45, f = 0.05 + s() * 0.07, k = v.length / 4
    for (const [x, y] of [[-1, 0], [1, 0], [-0.72, 0.5], [0.72, 0.5], [0, 1]]) v.push(x, y * h, a, inc + Math.floor(f * 100))
    ix.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4)
  }
  const geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((v.length / 4) * 3), 3))
  geo.setAttribute("folha", new THREE.Float32BufferAttribute(v, 4))
  geo.setAttribute("lugar", new THREE.InstancedBufferAttribute(dados.subarray(0, n * 4), 4))
  geo.setIndex(ix); geo.instanceCount = n
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, lights: true, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights), comuns, { uMacio: { value: 0 }, uIlha: { value: matriz } }),
    vertexShader: /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
precision highp sampler2DArray;
attribute vec4 folha; attribute vec4 lugar; uniform mat4 uIlha; uniform float uTempo; uniform sampler2DArray uPintura;
varying float vAlto; varying float vTom; varying vec3 vW; varying float vSorte;
void main(){
  vec4 raiz = uIlha * vec4(lugar.xyz / 100.0, 1.0);
  float h1 = fract(sin(dot(lugar.xz, vec2(12.9898, 78.233)) * 0.01) * 43758.5453), h2 = fract(h1 * 57.31);
  float longe = distance(cameraPosition, raiz.xyz);
  float vivo = 1.0 - smoothstep(48.0, 78.0, longe);
  float moita = texture(uPintura, vec3(raiz.xz / 11.0, 9.0)).g; // taller in patches
  float alt = mix(0.15, 0.36, h2) * mix(0.55, 1.5, smoothstep(0.35, 0.68, moita)) * vivo;
  float a = folha.z + h1 * 6.2831, inc = fract(folha.w), f = floor(folha.w) / 100.0;
  vec2 d = vec2(cos(a), sin(a)), l = vec2(-d.y, d.x);
  float y = folha.y;
  float onda = texture(uPintura, vec3(raiz.xz / 26.0 - vec2(uTempo * 0.05, uTempo * 0.03), 9.0)).r;
  float vento = (smoothstep(0.42, 0.72, onda) * 0.85 + 0.12 * sin(uTempo * 3.1 + h1 * 6.28)) * y * y;
  // wider when far, so thin blades don't shimmer
  float larg = 0.021 * (1.0 + smoothstep(8.0, 40.0, longe) * 1.5);
  vec4 worldPosition = raiz;
  worldPosition.xz += d * (f + inc * alt * y * y) + l * folha.x * larg + vec2(0.9, 0.55) * vento * alt;
  worldPosition.y += alt * y * (1.0 - 0.25 * vento) - 0.02;
  vAlto = y; vTom = lugar.w / 1000.0; vW = worldPosition.xyz; vSorte = h2 + 0.5 * smoothstep(0.5, 0.75, onda) * y;
  vec3 transformedNormal = normalMatrix * vec3(0.0, 1.0, 0.0);
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}`,
    fragmentShader: /* glsl */ `${CABECA}
varying float vAlto; varying float vTom; varying vec3 vW; varying float vSorte;
void main(){
  // at its foot the ground's own colour, so the blades grow out of it
  vec3 chao = mix(vec3(0.55, 0.85, 0.46), vec3(0.72, 0.93, 0.50), vTom);
  float lavado = texture(uPintura, vec3((vW.xz + vW.y * vec2(0.7, 0.4)) / 13.0, 9.0)).g - 0.5;
  chao *= 1.0 + lavado * 0.13 * vec3(1.1, 1.0, 0.75);
  vec3 base = chao * mix(0.86, 1.0, smoothstep(0.0, 0.35, vAlto));
  base = mix(base, chao * vec3(1.16, 1.07, 0.98) + vec3(0.05, 0.05, 0.0), smoothstep(0.3, 1.0, vAlto) * (0.35 + 0.65 * vSorte));
  float l = smoothstep(0.35, 0.65, getShadowMask()) * sombraDaNuvem(vW);
  vec3 cor = iluminar(base, vec3(0.0, 1.0, 0.0), l, 1.0);
  vec3 V = normalize(cameraPosition - vW);
  cor += base * vec3(0.30, 0.28, 0.05) * uCorLuz * pow(max(dot(-V, uLuz), 0.0), 2.0) * vAlto * l;
  cor += base * luzDasLampadas(vW, vec3(0.0, 1.0, 0.0), 0.2) * uLampadas;
  gl_FragColor = vec4(comBruma(min(cor, vec3(1.25)), vW), 1.0);
}`,
  })
  const o = new THREE.Mesh(geo, m)
  o.frustumCulled = false; o.receiveShadow = true
  return o
}

// ---------------------------------------------------------------- the sky
export function criarCeu({ H, pintura }) {
  const u = { a: {}, b: {}, d: {}, e: {}, n: {}, uPintura: pintura, uTempo: tempo, uEstrelas: {} }
  const o = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: u,
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `precision highp sampler2DArray; uniform sampler2DArray uPintura; uniform vec3 a; uniform vec3 b; uniform vec3 d; uniform vec3 e; uniform vec3 n; uniform float uTempo; uniform float uEstrelas; varying vec3 p;
    float h21(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      vec3 q = normalize(p); float h = q.y;
      vec3 k = mix(d, b, smoothstep(0.0, 0.17, h)); k = mix(e, k, smoothstep(-0.22, -0.01, h)); k = mix(k, a, smoothstep(0.1, 0.62, h));
      if (h > 0.0) {
        // high clouds in long brush strokes
        vec2 uv = q.xz / (h + 0.22);
        float x = texture(uPintura, vec3(uv * vec2(0.10, 0.26) + vec2(uTempo * 0.0012, 0.0), 9.0)).r * 0.65 + texture(uPintura, vec3(uv * vec2(0.22, 0.75) + vec2(uTempo * 0.002, 0.3), 9.0)).g * 0.35;
        k = mix(k, n, smoothstep(0.50, 0.72, x) * 0.55 * smoothstep(0.02, 0.22, h));
        if (uEstrelas > 0.0) {
          vec2 s = vec2(atan(q.z, q.x) * 42.0, asin(h) * 42.0), i = floor(s);
          float r = h21(i), t = length(fract(s) - 0.5 - 0.35 * (vec2(h21(i + 3.1), h21(i + 7.7)) - 0.5));
          k += uEstrelas * step(0.80, r) * smoothstep(0.10 * (0.4 + fract(r * 31.0)), 0.0, t) * (0.9 + 0.6 * sin(uTempo * (1.0 + 2.0 * fract(r * 77.0)) + r * 40.0)) * vec3(1.5, 1.45, 1.8) * smoothstep(0.05, 0.3, h);
          vec3 lua = normalize(vec3(-0.5, 0.42, -0.95)); float m = dot(q, lua);
          k = mix(k, vec3(1.35, 1.3, 1.12), smoothstep(0.99845, 0.9987, m)); k += vec3(0.35, 0.36, 0.6) * pow(max(m, 0.0), 90.0) * 0.55;
        }
      }
      gl_FragColor = vec4(k, 1.0); }`,
  }))
  o.hora = (h) => { ["a", "b", "d", "e"].forEach((k, i) => (u[k].value = h.ceu[i])); u.n.value = h.nuvemCeu; u.uEstrelas.value = h.estrelas }
  o.hora(H)
  return o
}

// ---------------------------------------------------------------- in the air: petals by day, fireflies by night, smoke
export function criarAr({ H, fumacas, alvo }) {
  const g = new THREE.Group()
  const pontos = (n, fazer) => { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(fazer(i), i * 4); const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); b.setAttribute("dado", new THREE.BufferAttribute(a, 4)); return b }
  const r = Math.random
  const u = { uTempo: tempo, uAlvo: { value: alvo }, uAltura: { value: innerHeight } }
  const [petalas, vagalumes] = [false, true].map((noite) => new THREE.Points(pontos(noite ? 150 : 260, () => [r(), r(), r(), r()]), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...u, uK: { value: 1 } },
    vertexShader: noite
      ? `attribute vec4 dado; uniform float uTempo; uniform vec3 uAlvo; uniform float uAltura; varying float vK; void main(){ vec3 b = vec3(46.0, 3.4, 46.0); vec3 p = uAlvo + mod(dado.xyz * b - uAlvo, b) - vec3(23.0, uAlvo.y - 0.3, 23.0) ; p.y = 0.35 + dado.y * 3.0 + 0.4 * sin(uTempo * 0.7 + dado.w * 30.0); p.xz += 0.9 * vec2(sin(uTempo * 0.33 + dado.w * 40.0), cos(uTempo * 0.27 + dado.x * 40.0)); vK = smoothstep(0.1, 1.0, sin(uTempo * (0.8 + dado.w) + dado.w * 50.0)); vec4 v = viewMatrix * vec4(p, 1.0); gl_PointSize = 0.24 * uAltura / -v.z; gl_Position = projectionMatrix * v; }`
      : `attribute vec4 dado; uniform float uTempo; uniform vec3 uAlvo; uniform float uAltura; varying float vK; varying float vG; void main(){ vec3 b = vec3(50.0, 13.0, 50.0); vec3 q = dado.xyz * b + vec3(uTempo * (0.7 + dado.w * 0.5), -uTempo * (0.35 + 0.25 * dado.w), uTempo * 0.45); vec3 p = mod(q - uAlvo, b) + uAlvo - vec3(25.0, uAlvo.y + 0.5, 25.0); p.x += 0.6 * sin(uTempo * 0.9 + dado.w * 40.0); vG = uTempo * (1.0 + dado.w * 1.6) + dado.w * 60.0; vK = dado.x; vec4 v = viewMatrix * vec4(p, 1.0); gl_PointSize = 0.13 * uAltura / -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: noite
      ? `uniform float uK; varying float vK; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.9, 1.7, 0.75), uK * vK * (smoothstep(0.35, 0.0, d) + 0.25 * smoothstep(1.0, 0.0, d))); }`
      : `uniform float uK; varying float vK; varying float vG; void main(){ vec2 q = gl_PointCoord - 0.5; float a = vG; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; q.y /= 0.35 + 0.4 * abs(sin(vG * 0.7)); float d = length(q * vec2(1.0, 1.0)) * 2.0; if (d > 0.95) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.83), vec3(1.0, 0.86, 0.92), vK), 0.95 * uK); }`,
  })))
  for (const v of [petalas, vagalumes]) { v.frustumCulled = false; g.add(v) }
  const F = 9, fios = (l) => pontos(l.length * F, (i) => [...l[Math.floor(i / F)].toArray(), (i % F) / F + Math.floor(i / F) * 0.137])
  const fumo = new THREE.Points(fios(fumacas), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...u, uCor: { value: new THREE.Color() } },
    vertexShader: `attribute vec4 dado; uniform float uTempo; uniform float uAltura; varying float vK; void main(){ float t = fract(uTempo * 0.11 + dado.w); vec3 p = dado.xyz + vec3(t * t * 1.5 + 0.1 * sin(uTempo + dado.w * 20.0), t * 2.7, t * 0.6); vK = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.55, 1.0, t)); vec4 v = viewMatrix * vec4(p, 1.0); gl_PointSize = (0.35 + 0.95 * t) * uAltura / -v.z * 1.2; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform vec3 uCor; varying float vK; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uCor + 0.10 * (0.5 - gl_PointCoord.y), vK * 0.75 * smoothstep(1.0, 0.72, d)); }`,
  }))
  fumo.frustumCulled = false; fumo.visible = fumacas.length > 0; g.add(fumo)
  g.altura = (h) => { u.uAltura.value = h }
  /** The chimneys changed: an island that came later. */
  g.fumar = (l) => { fumo.geometry.dispose(); fumo.geometry = fios(l); fumo.visible = l.length > 0 }
  g.hora = (h) => {
    const k = THREE.MathUtils.smoothstep(h.escuro, 0.4, 0.9)
    petalas.material.uniforms.uK.value = 1 - k; petalas.visible = k < 1; vagalumes.material.uniforms.uK.value = k; vagalumes.visible = k > 0
    fumo.material.uniforms.uCor.value.copy(h.nuvemCeu).lerp(h.sombra, 0.12 + 0.18 * h.escuro)
  }
  g.hora(H)
  return g
}

// ---------------------------------------------------------------- the finished picture: glow, a soft haze, the grade
export function criarFinal(render, H) {
  const meio = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }
  const cheio = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 })
  const N = 6, desce = Array.from({ length: N }, () => new THREE.WebGLRenderTarget(1, 1, meio)), sobe = Array.from({ length: N - 1 }, () => new THREE.WebGLRenderTarget(1, 1, meio))
  const tri = new THREE.BufferGeometry()
  tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const cam = new THREE.Camera(), quadro = new THREE.Mesh(tri); quadro.frustumCulled = false
  const passe = (frag, uniforms) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: "varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "varying vec2 vUv; " + frag })
  const baixar = passe(`uniform sampler2D t; uniform vec2 px; uniform float primeiro; vec3 f(vec2 o){ vec3 k = texture2D(t, vUv + o * px).rgb; if (primeiro > 0.5) { if (!(dot(k, k) < 1e6)) return vec3(0.0); // not a number: one bad dot would spread over the whole glow
  float m = max(k.r, max(k.g, k.b)); k = k * (smoothstep(1.02, 1.5, m) * 0.9 + 0.016 * m * m); k = min(k, vec3(3.0)); } return k; }
    void main(){ vec3 k = f(vec2(0.0)) * 0.25; k += (f(vec2(1.0, 1.0)) + f(vec2(-1.0, 1.0)) + f(vec2(1.0, -1.0)) + f(vec2(-1.0))) * 0.125; k += (f(vec2(2.0, 0.0)) + f(vec2(-2.0, 0.0)) + f(vec2(0.0, 2.0)) + f(vec2(0.0, -2.0))) * 0.0625; gl_FragColor = vec4(k, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, primeiro: { value: 0 } })
  const subir = passe(`uniform sampler2D t; uniform sampler2D u; uniform vec2 px; uniform float k; void main(){ vec3 s = texture2D(t, vUv).rgb * 4.0; s += (texture2D(t, vUv + px * vec2(1, 0)).rgb + texture2D(t, vUv - px * vec2(1, 0)).rgb + texture2D(t, vUv + px * vec2(0, 1)).rgb + texture2D(t, vUv - px * vec2(0, 1)).rgb) * 2.0; s += texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + px * vec2(1, -1)).rgb + texture2D(t, vUv + px * vec2(-1, 1)).rgb; gl_FragColor = vec4(texture2D(u, vUv).rgb + s / 16.0 * k, 1.0); }`, { t: { value: null }, u: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0.85 } })
  const fim = passe(`uniform sampler2D t; uniform sampler2D b; uniform float satura; uniform float bloom; uniform float furo;
    void main(){ vec3 k = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb * bloom;
      float m = max(k.r, max(k.g, k.b)); // the lights roll off and keep their colour instead of clipping to white
      if (m > 0.88) { float d = 0.88 + 0.12 * (1.0 - exp(-(m - 0.88) / 0.16)); k = mix(k * d / m, vec3(d), 0.28 * smoothstep(1.3, 2.6, m)); }
      float y = dot(k, vec3(0.299, 0.587, 0.114)); k = mix(vec3(y), k, satura);
      k = mix(k, k * k * (3.0 - 2.0 * k), 0.22); // a touch of contrast
      vec2 q = vUv - 0.5; k *= 1.0 - vec3(0.15, 0.11, 0.05) * smoothstep(0.45, 1.0, length(q) * 1.4);
      k += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
      float a = mix(1.0, clamp(texture2D(t, vUv).a, 0.0, 1.0), furo); gl_FragColor = vec4(k * a, a); }`, { furo: { value: 0 }, t: { value: cheio.texture }, b: { value: null }, satura: { value: H.satura }, bloom: { value: 0.62 } })
  const rodar = (m, alvo) => { quadro.material = m; render.setRenderTarget(alvo); render.render(quadro, cam) }
  const info = { chamadas: 0, triangulos: 0 }, preto = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); preto.needsUpdate = true
  let brilha = true
  return {
    info,
    /** Where the scene wrote nothing (alpha 0), the page behind shows. */
    alvo: cheio,
    /** How many samples smooth the edges, 0 to 4; and whether the lights glow. */
    serrilha(n) { if (cheio.samples === n) return; cheio.samples = n; cheio.dispose() },
    brilho(s) { brilha = s },
    get amostras() { return cheio.samples },
    furo(s) { fim.uniforms.furo.value = s ? 1 : 0 },
    hora(h) { fim.uniforms.satura.value = h.satura },
    tamanho(w, h) { cheio.setSize(w, h); let x = w, y = h; for (let i = 0; i < N; i++) { x = Math.max(1, x >> 1); y = Math.max(1, y >> 1); desce[i].setSize(x, y); if (i < N - 1) sobe[i].setSize(x, y) } },
    desenhar(cena, camera) {
      render.setRenderTarget(cheio); render.render(cena, camera)
      info.chamadas = render.info.render.calls; info.triangulos = render.info.render.triangles
      const sombra = render.shadowMap.autoUpdate; render.shadowMap.autoUpdate = false
      if (!brilha) { fim.uniforms.b.value = preto; rodar(fim, null); render.shadowMap.autoUpdate = sombra; return }
      for (let i = 0; i < N; i++) { const de = i ? desce[i - 1] : cheio; baixar.uniforms.t.value = de.texture; baixar.uniforms.px.value.set(1 / de.width, 1 / de.height); baixar.uniforms.primeiro.value = i ? 0 : 1; rodar(baixar, desce[i]) }
      let atual = desce[N - 1]
      for (let i = N - 2; i >= 0; i--) { subir.uniforms.t.value = atual.texture; subir.uniforms.u.value = desce[i].texture; subir.uniforms.px.value.set(1 / atual.width, 1 / atual.height); rodar(subir, sobe[i]); atual = sobe[i] }
      fim.uniforms.b.value = atual.texture
      rodar(fim, null)
      render.shadowMap.autoUpdate = sombra
    },
  }
}
