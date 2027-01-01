// The pets: one file a kind (scripts/mundo/blender/bichos.py), a coat painted by the card, and a body that moves by joints
// worked out each frame: paws that stay where they step, a spine that bends, a tail that trails. Nothing is played back.
//
//   await carregarBichos()                          reads the four kinds (about 700 KB)
//   const b = criarBicho("gato", "lumi", { luz })   → b.raiz, paws at its origin, looking at +z
//   b.acao("sentar") · b.andar(1.2) · b.olhar(rad) · b.atualizar(dt) · b.nivel(0|1) · b.contorno(sim) · b.descartar()
//   b.seguir(dono, chao, dt)   it lives by itself beside { x, z, y, giro, v } and calls atualizar: nothing else is needed
//   b.carinho() · b.festejar()   what it does when it's petted, or when its owner celebrates
import * as THREE from "three"
import { comum } from "/stream/torcedor3d/leve.js"
import { abrir } from "../assar/comum.js"

const H = (s) => new THREE.Color().setStyle(s, THREE.LinearSRGBColorSpace)
// claro: belly and muzzle · pelo: the coat · escuro: stripes · d: [stripes, how much white, mask or saddle, the tail's tip (-1 dark, 1 light)]
export const TIPOS = {
  gato: {
    nome: "Gato",
    pelos: {
      zosia: { nome: "Zosia", claro: "#fff8ec", pelo: "#a98468", escuro: "#4a3b3d", nariz: "#33283a", iris: "#e8b93c", orelha: "#f6b3a6", d: [1, 1, 0, 1], reservado: true },
      lumi: { nome: "Lumi", claro: "#fff8ec", pelo: "#9c7b66", escuro: "#2f2f3f", nariz: "#f48fa2", iris: "#8fbf6a", orelha: "#f9b6ae", d: [1, 1, 0, -1], reservado: true },
      laranja: { nome: "Laranja", claro: "#fff0da", pelo: "#f6a552", escuro: "#d97a34", nariz: "#f0858a", iris: "#9ccc5e", orelha: "#ffc2ac", d: [1, 0.55, 0, 1] },
      preto: { nome: "Preto", claro: "#4a4766", pelo: "#3a3752", escuro: "#2c2a42", nariz: "#26243a", iris: "#f4c443", orelha: "#8a7396", d: [0.35, 0, 0, 0] },
      cinza: { nome: "Cinza", claro: "#eef1fa", pelo: "#9aa5c4", escuro: "#6c7799", nariz: "#d98a9c", iris: "#f0b13e", orelha: "#e9b4c2", d: [0.8, 0.45, 0, 0] },
      branco: { nome: "Branco", claro: "#fffaf2", pelo: "#fbf3e8", escuro: "#eadfd6", nariz: "#f49aaa", iris: "#6fb2f2", orelha: "#ffc4c4", d: [0, 1, 0, 0] },
    },
  },
  cachorro: {
    nome: "Cachorro",
    pelos: {
      caramelo: { nome: "Caramelo", claro: "#ffe9c6", pelo: "#e2a35c", escuro: "#b87438", nariz: "#3c2f38", iris: "#7a4a2a", orelha: "#f2b59a", d: [0, 0.6, 0.25, 0] },
      malhado: { nome: "Malhado", claro: "#fffaf0", pelo: "#4a4560", escuro: "#38344c", nariz: "#2c2838", iris: "#6a4630", orelha: "#d9a0a4", d: [0, 1, 0, 1] },
      chocolate: { nome: "Chocolate", claro: "#d9a577", pelo: "#85553f", escuro: "#5d3a30", nariz: "#3f2a2a", iris: "#a8743a", orelha: "#c98d7c", d: [0, 0.35, 0.5, 0] },
    },
  },
  nuvelo: {
    nome: "Nuvelo",
    pelos: {
      dia: { nome: "Dia", claro: "#ffffff", pelo: "#ffdcc8", escuro: "#bcd4ff", nariz: "#e98a94", iris: "#4d78d8", orelha: "#ffb9b4", d: [0, 0, 0, 0], chifre: "#ffd98a" },
      tarde: { nome: "Fim de tarde", claro: "#ffe9d2", pelo: "#fff3e4", escuro: "#f6a6b8", nariz: "#d9728a", iris: "#a0529a", orelha: "#ffb0a6", d: [0, 0, 0, 0], chifre: "#ffc463" },
      noite: { nome: "Noite", claro: "#6d74c9", pelo: "#e4dcf6", escuro: "#39408f", nariz: "#a882c8", iris: "#3a3f9c", orelha: "#c3a4dc", d: [0, 0, 1, 0], chifre: "#ffe6a0" },
    },
  },
  dragao: {
    nome: "Dragãozinho",
    pelos: {
      anil: { nome: "Anil", claro: "#fff0d6", pelo: "#4b82ff", escuro: "#1f4fd0", nariz: "#1b3aa0", iris: "#ffc845", orelha: "#a9c6ff", d: [0, 0, 0, 0], chifre: "#fff0cf", placa: "#9cc0ff" },
      menta: { nome: "Menta", claro: "#fff6dc", pelo: "#6fd0b0", escuro: "#35a58c", nariz: "#2b7f70", iris: "#ff8f6a", orelha: "#d2f5e2", d: [0, 0, 0, 0], chifre: "#fff0cf", placa: "#ffd27a" },
      cereja: { nome: "Cereja", claro: "#fff0e2", pelo: "#ff94b4", escuro: "#e0608f", nariz: "#b8446e", iris: "#7a8cff", orelha: "#ffd6e0", d: [0, 0, 0, 0], chifre: "#fff6e4", placa: "#c9a7ff" },
    },
  },
}
const QUAL = { gato: 0, cachorro: 1, nuvelo: 2, dragao: 3 }

// ---------------------------------------------------------------- how they're drawn
const NO = 31
const PELE = /* glsl */ `
precision highp float;
attribute vec4 aPos; attribute vec4 aRest; attribute vec4 aNormal; attribute vec4 aA; attribute vec4 aOsso; attribute vec4 aPeso;
uniform vec4 uOssos[${NO * 3}];
vec3 P, N; float zona;
void pele(){
  vec4 r = vec4(aPos.xyz / 32767.0, 1.0); vec3 n = aNormal.xyz; P = vec3(0.0); N = vec3(0.0); zona = aPos.w;
  for (int k = 0; k < 4; k++) {
    float w = k == 0 ? aPeso.x : k == 1 ? aPeso.y : k == 2 ? aPeso.z : aPeso.w; if (w <= 0.0) continue;
    int o = int(k == 0 ? aOsso.x : k == 1 ? aOsso.y : k == 2 ? aOsso.z : aOsso.w) * 3;
    P += w * vec3(dot(uOssos[o], r), dot(uOssos[o + 1], r), dot(uOssos[o + 2], r));
    N += w * vec3(dot(uOssos[o].xyz, n), dot(uOssos[o + 1].xyz, n), dot(uOssos[o + 2].xyz, n));
  }
}`
const VERT = `${PELE}
uniform float uCasca; varying vec3 vN, vW, vR; varying vec2 vUv; varying vec4 vA; varying float vZ;
void main(){
  pele(); vR = aRest.xyz / 32767.0; vUv = uv / 32767.0; vA = aA; vZ = zona;
  vec4 w = modelMatrix * vec4(P, 1.0); vN = normalize(mat3(modelMatrix) * N);
  if (uCasca > 0.0) { if (zona > 1.5 && zona < 4.5 || zona > 6.5 && zona < 8.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } w.xyz += vN * clamp(distance(w.xyz, cameraPosition) * 0.0009, uCasca, 0.012); }
  vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`
const RUIDO = /* glsl */ `
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float no(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`
// the coat, from where each point was when the animal was carved
const PINTA = /* glsl */ `
uniform vec3 uClaro, uPelo, uEscuro, uNariz, uIris, uOrelha, uChifre, uPlaca, uCab; uniform vec4 uD; uniform float uR, uBarriga, uTipo; uniform vec4 uOlho; // closed, smiling, looking x, y
varying vec3 vN, vW, vR; varying vec2 vUv; varying vec4 vA; varying float vZ;
float corte(float d, float m){ float a = fwidth(d) + m; return smoothstep(-a, a, d); }
vec3 pelagem(out float fio){
  vec3 q = vR, c = (vR - uCab) / uR; float n = no(q * 46.0) - 0.5, n2 = no(q * 17.0) - 0.5, cabeca = smoothstep(0.35, 0.65, vA.z), perna = vA.y, rabo = vA.x;
  fio = no(vec3(q.x * 190.0, q.y * 120.0, q.z * 55.0)) - 0.5;
  vec3 cor = uPelo;
  if (uTipo < 0.5) { // cat
    float branco = -1.0;
    if (uD.y > 0.0) {
      float corpo = max(uBarriga - 0.03 + 0.035 * uD.y - q.y + 0.045 * smoothstep(0.0, 0.12, q.z), (q.z - 0.215 + 0.1 * uD.y) * 0.8 - max(0.0, q.y - 0.34) * 0.5);
      corpo = max(corpo, uD.y > 0.9 ? 0.075 - abs(q.x) * 0.15 - q.y * 0.28 : 0.055 - q.y);
      float foc = max(-c.y * 0.9 - 0.16 - abs(c.x) * 0.24, 0.1 * uD.y - abs(c.x) * (0.75 + 0.75 * max(0.0, c.y + 0.2)) - max(0.0, c.y - 0.45) * 0.4); foc = min(foc, c.z * 0.5 + 0.1);
      branco = mix(corpo, foc * 0.12, cabeca) + n * 0.014;
      if (rabo > 0.02) branco = -1.0;
    }
    float lis = sin(q.z * 74.0 + abs(q.x) * 20.0 - q.y * 12.0 + n2 * 3.4) - 0.42 - smoothstep(0.055, 0.0, q.y - uBarriga + 0.01) * 0.9;
    lis = mix(lis, sin(q.y * 78.0 + n2 * 3.0) - 0.45, smoothstep(0.55, 0.8, perna));
    float testa = sin(abs(c.x) * 17.0 + 0.4) - 0.35 - smoothstep(0.35, 0.12, c.y) * 2.0, face = sin(c.y * 15.0 - abs(c.x) * 5.0 + 1.0) - 0.5 - smoothstep(0.72, 0.6, abs(c.x)) * 2.0;
    lis = mix(lis, max(testa, face), cabeca);
    if (rabo > 0.02) lis = sin(rabo * 40.0 + 0.8) - 0.1 + smoothstep(0.12, 0.0, abs(q.x)) * 0.1;
    cor = mix(uPelo, uEscuro, corte(lis, 0.12) * uD.x);
    if (rabo > 0.84 + n * 0.05 && abs(uD.w) > 0.5) cor = uD.w > 0.0 ? uClaro : uEscuro;
    cor = mix(cor, uClaro, corte(branco, 0.0022));
    if (uD.y > 0.9 && uD.w > 0.5) cor = mix(cor, uEscuro, corte(0.011 - distance(q, vec3(0.088, 0.062, -0.19)) * 0.36, 0.0008)); // Zosia's spot
  } else if (uTipo < 1.5) { // dog
    float corpo = max(uBarriga - 0.03 - q.y, (q.z - 0.19) * 0.7 - max(0.0, q.y - 0.43) * 0.6 - abs(q.x) * 0.25); corpo = max(corpo, (0.055 + 0.06 * uD.y) - q.y);
    float foc = max(-c.y * 0.8 - 0.25 - abs(c.x) * 0.3 + max(0.0, c.z - 0.8) * 0.5, c.z * 0.5 - 0.55); if (uD.y > 0.9) foc = max(foc, 0.16 - abs(c.x) * 0.9 - max(0.0, c.y - 0.75) * 0.5);
    foc = min(foc, c.z * 0.5 + 0.1);
    if (uD.y > 0.9) corpo = max(corpo, (no(q * 8.0 + 5.0) - 0.6) * 0.22);
    float suave = uD.y > 0.9 ? 0.002 : 0.016, b = mix(corpo, foc * 0.13, cabeca) + n * 0.016; if (rabo > 0.02) b = (rabo - 0.72) * 0.1 * uD.w + (uD.w > 0.5 ? 0.0 : -0.02 + max(0.0, 0.03 - q.y * 0.02) * 0.2);
    cor = mix(uPelo, uEscuro, uD.z * smoothstep(0.32, 0.42, q.y + n2 * 0.05) * (1.0 - cabeca) * (1.0 - step(0.02, rabo) * 0.5));
    cor = mix(cor, uClaro, smoothstep(-suave, suave, b));
    cor = mix(cor, uClaro, (1.0 - smoothstep(0.09, 0.13, length(vec2(abs(c.x) - 0.42, c.y - 0.52) * vec2(1.0, 1.5)))) * cabeca * (uD.y < 0.9 ? 0.75 : 0.0) * step(0.0, c.z)); // brows
  } else if (uTipo < 2.5) { // cloud
    float la = no(q * 30.0) * 0.5 + 0.5 * smoothstep(0.16, 0.42, q.y);
    cor = mix(uEscuro, uClaro, smoothstep(0.1, 0.55, la + cabeca * 0.25));
    float cara = min((0.62 - length(vec2(c.x * 0.86, (c.y + 0.16) * 0.92))) * 0.5, c.z - 0.1) ; cara = mix(-1.0, cara, cabeca);
    cara = max(cara, mix(-1.0, 0.145 - q.y, step(0.3, perna)) * 3.0);
    cor = mix(cor, uPelo, corte(cara + n * 0.05, 0.015));
    cor = mix(cor, uEscuro * 0.8, corte(0.033 - q.y, 0.002)); // hooves
    if (uD.z > 0.5) { vec3 g = q * 34.0, k = floor(g); float e = h3(k); vec3 o = vec3(h3(k + 7.0), h3(k + 13.0), h3(k + 29.0)) * 0.6 + 0.2; cor = mix(cor, vec3(1.0, 0.95, 0.7), step(0.8, e) * smoothstep(0.17, 0.08, length(fract(g) - o)) * (1.0 - corte(cara, 0.01))); } // stars
  } else { // dragon
    cor = mix(uPelo, uEscuro, smoothstep(0.09, 0.02, q.y) * 0.6 * step(rabo, 0.02) + smoothstep(0.5, 1.0, rabo) * 0.7);
    cor = mix(cor, mix(uPelo, vec3(1.0), 0.3), smoothstep(0.62, 0.75, no(q * 26.0)) * 0.35 * step(0.27, q.y)); // mottled back
    float barr = 0.052 - abs(q.x) * 0.9 + smoothstep(0.0, 0.14, q.z) * 0.018; float baixo = min(barr, (0.255 + 0.52 * max(0.0, q.z - 0.02) - q.y) * 0.8);
    baixo = min(baixo, (q.z + 0.17 + n * 0.02) * 0.6); if (rabo > 0.02) baixo = -0.1;
    baixo = mix(baixo, min(-c.y - 0.42, 0.55 - abs(c.x)) * 0.1, cabeca); baixo = min(mix(baixo, -0.1, smoothstep(0.15, 0.5, perna) * (1.0 - cabeca)), 0.06);
    float risca = abs(fract((q.z * 0.75 - q.y * 0.85) * 26.0) - 0.5);
    cor = mix(cor, uClaro * mix(0.9, 1.0, smoothstep(0.03, 0.1, risca) + cabeca), corte(baixo, 0.0015));
  }
  // cheeks
  cor = mix(cor, vec3(1.0, 0.56, 0.55), (1.0 - smoothstep(0.08, 0.24, length(vec2(abs(c.x) - 0.66, c.y + 0.3)))) * cabeca * step(0.1, c.z) * 0.34);
  return cor;
}
// the eye: a dark lash line, an iris lit from below, a pupil, two lights, and the lid coming down over it
vec4 pintarOlho(){
  vec2 p = vUv; float fechado = uOlho.x, feliz = uOlho.y, pelo; vec3 tinta = vec3(0.11, 0.08, 0.2);
  float r = length(p), palpebra = mix(1.15, -0.25, fechado) - p.x * p.x * 0.35;
  if (fechado > 0.82) { // a line: the curve of sleep, or of a smile
    float y = feliz > 0.5 ? 0.3 - p.x * p.x * 0.95 : -0.35 + p.x * p.x * 0.55, l = abs(p.y - y) - 0.1 * (1.0 - 0.55 * p.x * p.x);
    return vec4(tinta, (1.0 - smoothstep(0.0, 0.09, l)) * step(abs(p.x), 0.88));
  }
  vec2 o = p - vec2(uOlho.z, uOlho.w) * 0.22; float ri = length(o);
  vec3 iris = mix(uIris * 1.18 + 0.05, uIris * 0.42, smoothstep(-0.65, 0.55, o.y)); iris = mix(iris, uIris * 0.35, smoothstep(0.6, 0.74, ri));
  vec2 pu = uTipo < 0.5 ? o * vec2(1.75, 1.0) : o * vec2(1.06, 0.95); float pup = 1.0 - smoothstep(-0.03, 0.03, length(pu) - (uTipo < 0.5 ? 0.53 : uTipo < 1.5 ? 0.6 : 0.5));
  vec3 c = mix(iris, tinta, pup);
  c = mix(c, uIris * 1.25 + 0.12, (1.0 - smoothstep(0.1, 0.2, length((o - vec2(0.0, -0.5)) * vec2(0.65, 1.3)))) * 0.55);
  c = mix(c, vec3(1.0), 1.0 - smoothstep(0.0, 0.04, length((p - vec2(-0.26, 0.32)) * vec2(1.0, 0.86)) - 0.215));
  c = mix(c, vec3(1.0), (1.0 - smoothstep(0.0, 0.04, length(p - vec2(0.3, -0.3)) - 0.1)) * 0.9);
  float borda = smoothstep(0.76 - 0.15 * smoothstep(-0.1, 0.7, p.y), 0.84 - 0.15 * smoothstep(-0.1, 0.7, p.y), r); c = mix(c, tinta, borda);
  float corteP = p.y - palpebra; if (corteP > 0.13) return vec4(0.0); if (corteP > -0.05) c = tinta;
  return vec4(c, 1.0 - smoothstep(0.93, 1.0, r));
}`
const FRAG = `precision highp float;
uniform vec3 uLuz, uRimDir, uSombra, uRim, uCorLuz; ${RUIDO} ${PINTA}
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  float fio = 0.0; vec3 base; int z = int(vZ + 0.5);
  if (z == 0) base = pelagem(fio);
  else if (z == 1) { vec3 fora = uTipo > 1.5 && uTipo < 2.5 ? uPelo : uPelo; if (uTipo > 0.5 && uTipo < 1.5) fora = mix(uPelo, uEscuro, 0.35 + uD.z * 0.5); if (uTipo < 0.5) fora = mix(uPelo, uEscuro, 0.3 * uD.x); base = mix(fora, uOrelha, smoothstep(0.3, 0.42, vA.x)); fio = no(vR * vec3(160.0, 60.0, 160.0)) - 0.5; }
  else if (z == 2) base = uNariz;
  else if (z == 3) base = vec3(0.16, 0.1, 0.2);
  else if (z == 4) { vec4 o = pintarOlho(); if (o.a < 0.5) discard; base = o.rgb; }
  else if (z == 5) base = uChifre * mix(0.84, 1.06, smoothstep(0.1, 0.2, abs(fract(vR.y * 46.0 + vR.z * 30.0) - 0.5)));
  else if (z == 6) base = mix(uOrelha, uPlaca, vA.z * 0.5);
  else if (z == 7) base = vec3(1.0, 0.52, 0.56);
  else if (z == 8) base = vec3(1.0, 0.98, 0.94);
  else base = mix(uPlaca, vec3(1.0), vA.z * 0.18);
  base *= 1.0 + fio * 0.11;
  float ndl = dot(N, uLuz); if (z == 4 || z == 3) { gl_FragColor = vec4(z == 4 ? mix(base, base * uCorLuz, 0.5) : base * uCorLuz, 1.0); return; }
  float luz = smoothstep(-0.06, 0.14, ndl + fio * 0.1);
  vec3 c = mix(base * uSombra, base * uCorLuz, luz) * mix(0.9, 1.0, smoothstep(-0.9, 0.1, N.y));
  float d = distance(vW, cameraPosition), fres = 1.0 - max(dot(N, (cameraPosition - vW) / d), 0.0);
  c = mix(c, uRim, smoothstep(0.6, 0.66, fres) * smoothstep(0.0, 0.25, dot(N, uRimDir)) * 0.6 * (1.0 - smoothstep(3.0, 8.0, d)) * (z == 0 || z == 1 ? 1.0 : 0.3));
  if (z == 2) c += pow(max(dot(N, normalize(uLuz + (cameraPosition - vW) / d)), 0.0), 40.0) * 0.6;
  gl_FragColor = vec4(c, 1.0);
}`
const TINTA = `precision highp float; ${RUIDO} ${PINTA}
void main(){ float f; vec3 c = int(vZ + 0.5) == 0 ? pelagem(f) : int(vZ + 0.5) == 5 ? uChifre : int(vZ + 0.5) >= 6 ? uPlaca : uPelo; gl_FragColor = vec4(mix(vec3(0.0, 0.078, 0.278), c * 0.56, 0.4), 1.0); }`
const SOMBRA = `${PELE} void main(){ pele(); gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.0); }`

let moldes = null
export function carregarBichos(base = "/modelos/") {
  return (moldes ??= Promise.all(Object.keys(TIPOS).map(async (tipo) => {
    const r = await fetch(`${base}bichos-${tipo}.mundo`); if (!r.ok) throw Error(`bichos-${tipo}: ${r.status}`)
    const { cab, bloco } = abrir(await r.arrayBuffer()), ler = (T, n) => { const b = bloco(n); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }
    const geos = cab.niveis.map((_, q) => {
      const g = new THREE.BufferGeometry(), k = `n${q}_`
      const at = (nome, T, b, n, norm = false) => g.setAttribute(nome, new THREE.BufferAttribute(ler(T, k + b), n, norm))
      at("aPos", Int16Array, "pos", 4); at("aRest", Int16Array, "r", 4); at("aNormal", Int8Array, "nor", 4); at("aA", Uint8Array, "a", 4, true); at("uv", Int16Array, "uv", 2); at("aOsso", Uint8Array, "si", 4); at("aPeso", Uint8Array, "sw", 4, true)
      g.setIndex(new THREE.BufferAttribute(ler(Uint16Array, k + "idx"), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.35, 0), 0.9)
      return g
    })
    moldes[tipo] = { cab, geos }
    return [tipo, { cab, geos }]
  })).then(Object.fromEntries))
}

// ---------------------------------------------------------------- a pose: thirty-odd numbers, so any one melts into another
const CAMPOS = ["y", "z", "giro", "rola", "pit", "lomP", "lomY", "peiP", "peiY", "pesP", "pesY", "cabP", "cabY", "cabR", "r0P", "rP", "r0Y", "rY", "orT", "orA", "olho", "feliz", "ling", "asa", "asa2", "abre", "alt", "fJ", "tJ", "resp",
  ...["fE", "fD", "tE", "tD"].flatMap((p) => ["x", "y", "z", "a"].map((c) => p + c))]
const nova = () => Object.fromEntries(CAMPOS.map((c) => [c, 0]))
const copiar = (a, b) => { for (const c of CAMPOS) a[c] = b[c] }
const S = Math.sin, { PI, min, max, abs } = Math, TAU = PI * 2
const volta = (d) => Math.atan2(S(d), Math.cos(d)), liso = (k) => { k = min(1, max(0, k)); return k * k * (3 - 2 * k) }, entre = (a, b, t) => liso((t - a) / (b - a))

/** What each kind is like: its tail held how, how it wags, how big its step is. */
const JEITO = {
  gato: { rabo: 0.55, curva: 0.13, abana: 0.28, ritmo: 1.5, passo: 1, rosto: 0 },
  cachorro: { rabo: 0.35, curva: 0.2, abana: 0.6, ritmo: 9, passo: 1.15, rosto: 1 },
  nuvelo: { rabo: 0.2, curva: 0, abana: 0.35, ritmo: 7, passo: 0.8, rosto: 0 },
  dragao: { rabo: 0.25, curva: 0.16, abana: 0.3, ritmo: 1.8, passo: 0.85, rosto: 0 },
}
function acoes(tipo, H) {
  const J = JEITO[tipo], voa = tipo === "dragao"
  const base = (p, t) => {
    for (const c of CAMPOS) p[c] = 0
    p.resp = S(t * 2.3); p.r0P = J.rabo; p.rP = J.curva; p.rY = S(t * J.ritmo) * J.abana * (tipo === "cachorro" ? 0.18 : 0.4); p.r0Y = S(t * J.ritmo + 0.6) * J.abana * 0.4; p.asa = -0.5; p.asa2 = -0.35; p.abre = 0
    p.y = -0.004 + S(t * 2.3) * 0.0015; p.cabP = S(t * 1.1) * 0.03; p.cabR = S(t * 0.43) * 0.04; p.orT = S(t * 0.7) * 0.05
  }
  const A = {
    em_pe(p, t) { base(p, t); p.z = S(t * 0.6) * 0.004; p.giro = S(t * 0.37) * 0.02 },
    sentar(p, t) {
      base(p, t); const lan = tipo === "nuvelo"
      p.y = -(lan ? 0.5 : 0.6) * H; p.z = 0.3 * H; p.pit = -0.72; p.lomP = -0.12; p.peiP = 0.3; p.pesP = 0.24; p.cabP += 0.3
      for (const l of ["tE", "tD"]) { p[l + "z"] = 0.46 * H; p[l + "a"] = -0.62; p[l + "x"] = (l === "tE" ? 1 : -1) * 0.1 * H }
      for (const l of ["fE", "fD"]) p[l + "z"] = -0.02 * H
      p.r0P = 0.78; p.rP = 0.02; if (tipo === "gato") { p.r0Y = -0.55; p.rY = -0.5 + S(t * 1.4) * 0.05; p.rP = 0.0 } else if (voa) { p.r0Y = -0.35; p.rY = -0.3 + S(t * 1.2) * 0.08; p.r0P = 0.9 }
      p.cabR = S(t * 0.31) * 0.1
    },
    deitar(p, t) {
      base(p, t); p.y = -0.63 * H; p.pit = 0.02; p.lomP = 0.02; p.pesP = -0.12; p.cabP += 0.1
      for (const [l, s] of [["fE", 1], ["fD", -1]]) { p[l + "z"] = 0.42 * H; p[l + "x"] = -s * 0.03 * H }
      for (const [l, s] of [["tE", 1], ["tD", -1]]) { p[l + "z"] = 0.3 * H; p[l + "a"] = -0.66; p[l + "x"] = s * 0.17 * H }
      p.r0P = -0.02; p.rP = 0.02; p.r0Y = -0.5; p.rY = (tipo === "cachorro" ? S(t * 5) * 0.2 : -0.42 + S(t * 0.9) * 0.1)
    },
    dormir(p, t) { // the chin on its paws, a little curled, the tail round it
      A.deitar(p, t); const b = S(t * 1.25); p.resp = b * 1.9; p.y = -0.66 * H; p.lomY = 0.2; p.peiY = 0.26; p.pesY = 0.2; p.pesP = 1.02 - b * 0.015; p.cabY = 0.1; p.cabP = -0.98; p.cabR = 0.2; p.olho = 1; p.feliz = 0; p.ling = 0
      for (const [l, s] of [["fE", 1], ["fD", -1]]) { p[l + "z"] = 0.36 * H; p[l + "x"] = -s * 0.05 * H + 0.1 * H }
      p.r0P = -0.04; p.rP = 0; p.r0Y = -0.7; p.rY = -0.5 + b * 0.02; p.orT = -0.12; p.orA = 0.16; p.asa = -0.8; p.asa2 = -0.2
    },
    espreguicar(p, t) { // the front goes down and far, then the back legs, one long pull
      base(p, t); const k = entre(0, 0.7, t) * (1 - entre(2.0, 2.6, t)), j = entre(2.2, 2.9, t) * (1 - entre(3.5, 4.1, t)), tr = S(t * 34) * 0.004 * k
      p.y = 0.05 * H * k; p.z = -0.22 * H * k + 0.3 * H * j; p.pit = 0.46 * k - 0.1 * j; p.lomP = 0.2 * k - 0.12 * j; p.peiP = 0.02 * k - 0.1 * j; p.pesP = -0.4 * k - 0.3 * j; p.cabP = -0.3 * k - 0.1 * j + tr
      for (const l of ["fE", "fD"]) { p[l + "z"] = 0.56 * H * k + 0.1 * H * j; p[l + "a"] = -0.25 * k }
      for (const l of ["tE", "tD"]) { p[l + "z"] = -0.3 * H * j; p[l + "a"] = 0.55 * j }
      p.r0P = J.rabo + 0.5 * k; p.rP = J.curva + 0.1 * k; p.olho = max(k, j); p.feliz = 1; p.orT = -0.3 * k; p.asa = -0.5 + 1.3 * j; p.abre = j; p.ling = tipo === "cachorro" ? k : 0
    },
    carinho(p, t) { // it leans its head into the hand
      base(p, t); const k = entre(0, 0.4, t), m = S(t * 2.6)
      p.pesP = -0.22 * k; p.cabP = (-0.24 + m * 0.07) * k; p.cabR = m * 0.24 * k; p.cabY = S(t * 1.3) * 0.16 * k; p.pesY = S(t * 1.3 + 0.5) * 0.1 * k; p.peiY = m * 0.05; p.olho = k; p.feliz = 1; p.orT = -0.34 * k; p.orA = 0.12 * k; p.y = 0.012 * k
      p.giro = S(t * 1.3) * 0.05; p.z = S(t * 2.6 + 1) * 0.008
      if (tipo === "cachorro") { p.rY = S(t * 15) * 0.16; p.r0Y = S(t * 15 + 0.7) * 0.5; p.ling = k; p.giro += S(t * 15) * 0.03 } else { p.r0P = J.rabo + 0.45 * k; p.rY = S(t * 2.2) * 0.14 }
      const q = max(0, S(t * 5.2)) * 0.05 * H; p.fEy = max(0, S(t * 2.6)) * 0.1 * H * k + q * 0; p.fDy = max(0, -S(t * 2.6)) * 0.1 * H * k // kneading
    },
    brincar(p, t) {
      base(p, t); const g = t % 2.4
      if (tipo === "gato" || voa) { // sits up and bats at something in the air
        A.sentar(p, t); p.pit -= 0.34; p.z -= 0.12 * H; p.pesP += 0.1; p.fJ = 0.0
        for (const [l, f] of [["fE", 0], ["fD", 0.5]]) { const b = (t * 1.5 + f) % 1, k = S(min(1, b * 1.9) * PI); p[l + "y"] = (0.62 + 0.5 * k) * H; p[l + "z"] = (0.42 + 0.36 * k) * H; p[l + "a"] = -0.5 - 0.7 * k; p[l + "x"] = (l === "fE" ? -1 : 1) * 0.1 * H * k }
        p.cabP -= 0.16; p.cabY = S(t * 4.7) * 0.18; p.r0Y = S(t * 3) * 0.4; p.rY = S(t * 3 - 0.8) * 0.3; if (voa) { p.abre = 1; p.asa = 0.2 + S(t * 9) * 0.5; p.asa2 = S(t * 9 - 0.8) * 0.4 }
      } else if (tipo === "cachorro") { // the bow, then a hop to each side
        const k = g < 1.6 ? 1 : 1 - S(entre(1.6, 2.35, g) * PI), s = Math.floor(t / 2.4) % 2 ? 1 : -1
        p.y = 0.03 * H * k; p.z = -0.14 * H * k; p.pit = 0.42 * k; p.lomP = 0.14 * k; p.pesP = -0.5 * k; p.cabP = -0.12 * k; p.cabR = 0.14 * s * k
        for (const l of ["fE", "fD"]) { p[l + "z"] = 0.44 * H * k; p[l + "a"] = -0.25 * k }
        p.alt = (1 - k) * 0.12; p.giro = s * 0.3 * (1 - k); p.fJ = p.tJ = 1 - k; p.r0P = 0.9; p.r0Y = S(t * 15 + 0.7) * 0.55; p.rY = S(t * 15) * 0.15; p.ling = 1; p.orT = 0.15 * k
      } else { const b = abs(S(t * 4.4)); p.alt = b * 0.16; p.y -= (1 - b) * 0.12 * H; p.fJ = p.tJ = b; p.giro = S(t * 2.2) * 0.35; p.cabR = S(t * 4.4) * 0.16; p.orA = -0.35 * b + 0.2; for (const l of ["fE", "fD", "tE", "tD"]) p[l + "y"] = b * 0.06 * H; p.olho = 1; p.feliz = 1 }
    },
    pular(p, t) {
      base(p, t); const c = entre(0, 0.14, t) * (1 - entre(0.18, 0.26, t)), ar = min(1, max(0, (t - 0.22) / 0.5)), q = entre(0.7, 0.78, t) * (1 - entre(0.82, 1.05, t)), v = ar > 0 && ar < 1 ? 1 : 0, sobe = (1 - 2 * ar) * v
      p.alt = 4 * ar * (1 - ar) * 0.42; p.y = -(0.34 * c + 0.28 * q) * H; p.pit = -0.5 * sobe; p.fJ = p.tJ = v
      for (const l of ["fE", "fD"]) { p[l + "z"] = (sobe > 0 ? 0.3 : 0.16) * H * v; p[l + "y"] = 0.26 * H * max(0, sobe) * v }
      for (const l of ["tE", "tD"]) { p[l + "z"] = (-0.42 * sobe + 0.1) * H * v; p[l + "a"] = 0.6 * max(0, sobe) * v; p[l + "y"] = 0.18 * H * max(0, -sobe) * v }
      p.r0P = J.rabo + 0.3 - 0.5 * sobe; p.orT = -0.25 * sobe; if (voa) { p.abre = v; p.asa = S(t * 24) * 0.7; p.asa2 = S(t * 24 - 0.9) * 0.5 }
    },
    coçar(p, t) { // a hind leg at the ear
      A.sentar(p, t); const k = entre(0.1, 0.5, t) * (1 - entre(2.3, 2.8, t)); p.tEy = (0.82 + S(t * 42) * 0.09) * H * k; p.tEz += (0.6 + S(t * 42 + 1) * 0.1) * H * k; p.tEx += 0.22 * H * k; p.tEa = -0.62 - 0.7 * k
      p.cabR = 0.42 * k; p.cabY = 0.35 * k; p.pesY = 0.3 * k; p.pesP += 0.3 * k; p.olho = k; p.feliz = 1; p.rola = -0.12 * k
    },
    pairar(p, t) { // the dragon in the air, standing still
      base(p, t); const w = S(t * 11); p.alt = 0.72 + S(t * 1.7) * 0.05 - w * 0.018; p.pit = -0.42; p.peiP = 0.2; p.pesP = 0.16; p.cabP = 0.12; p.fJ = p.tJ = 1; p.abre = 1; p.asa = 0.15 + w * 0.75; p.asa2 = S(t * 11 - 0.9) * 0.55
      for (const [l, f] of [["fE", 0], ["fD", 1]]) { p[l + "z"] = 0.14 * H; p[l + "y"] = 0.3 * H + S(t * 1.7 + f) * 0.02; p[l + "a"] = 0.5 }
      for (const [l, f] of [["tE", 2], ["tD", 3]]) { p[l + "z"] = 0.12 * H; p[l + "y"] = 0.14 * H + S(t * 1.7 + f) * 0.02; p[l + "a"] = 0.45 }
      p.r0P = 0.1; p.rP = 0.13; p.rY = S(t * 1.7) * 0.16
    },
  }
  // ---- walking: when each paw leaves the ground (left front, right front, left back, right back), how long it's down
  const MARCHAS = [{ ate: 0.75, f: [0.25, 0.75, 0, 0.5], chao: 0.64 }, { ate: 2.1, f: [0.5, 0, 0, 0.5], chao: 0.5 }, { ate: 99, f: [0.5, 0.6, 0, 0.1], chao: 0.34 }]
  const passoDe = (v) => J.passo * (v < 0.75 ? 0.17 + 0.25 * v : v < 2.1 ? 0.3 + 0.17 * v : 0.44 + 0.13 * v) * (H / 0.285)
  A.passoDe = passoDe
  A.marcha = (p, t, v, f) => {
    base(p, t)
    if (voa && v > 1.5) { // it flies, leaning into the speed
      const k = entre(1.5, 3, v), w = S(t * (12 + v * 1.5)); p.alt = 0.55 + 0.25 * k + S(t * 2) * 0.03 - w * 0.02; p.pit = -0.3 + 0.38 * k; p.pesP = 0.1 - 0.3 * k; p.cabP = 0.08 - 0.12 * k; p.fJ = p.tJ = 1; p.abre = 1; p.asa = 0.12 + w * 0.8; p.asa2 = S(t * (12 + v * 1.5) - 0.9) * 0.6
      for (const l of ["fE", "fD"]) { p[l + "z"] = -0.15 * H * k; p[l + "y"] = 0.3 * H; p[l + "a"] = 0.7 } for (const l of ["tE", "tD"]) { p[l + "z"] = -0.5 * H * k; p[l + "y"] = 0.3 * H; p[l + "a"] = 0.9 }
      p.r0P = 0.05; p.rP = 0.05; p.rY = S(t * 4) * 0.13; p.orT = -0.3 * k; return
    }
    const M = MARCHAS.find((m) => v < m.ate), g = M === MARCHAS[2], tr = M === MARCHAS[1], L = passoDe(v) * M.chao, k = min(1, v / 0.25)
    for (const [i, l] of ["fE", "fD", "tE", "tD"].entries()) {
      const u = (f + M.f[i]) % 1, pe = l[0] === "t"
      if (u < M.chao) { const q = u / M.chao; p[l + "z"] = L * (0.5 - q) * k; p[l + "a"] = pe ? entre(0.6, 1, q) * 0.5 : entre(0.7, 1, q) * 0.45 }
      else { const q = (u - M.chao) / (1 - M.chao), e = liso(q); p[l + "z"] = L * (e - 0.5) * k; p[l + "y"] = S(q * PI) * (g ? 0.36 : tr ? 0.27 : 0.19) * H * k; p[l + "a"] = (0.9 * S(min(1, q * 1.4) * PI) * (1 - q) - 0.3 * entre(0.6, 1, q)) * k }
    }
    const w = f * TAU
    if (g) { // the back bends and stretches
      const c = S(w + 0.9); p.y = (0.05 + 0.07 * S(w + 2.3)) * H; p.pit = 0.13 * S(w + 3.5); p.lomP = 0.17 * c; p.peiP = 0.14 * c; p.pesP = -0.12 - 0.15 * c; p.cabP = -0.07 - 0.1 * S(w + 3.5); p.z = 0.03 * c; p.alt = max(0, S(w + 2.6)) * 0.035; p.orT = -0.25 - 0.1 * c; p.r0P = tipo === "cachorro" ? 0.3 : 0.12; p.rP = 0.05 + 0.05 * c; p.rY = S(w) * 0.05
    } else {
      p.y = (tr ? -0.05 + 0.05 * abs(S(w * 1)) * 2 : -0.03 + 0.022 * S(w * 2 + 0.5)) * H * k; p.giro = 0.05 * S(w) * k * (tr ? 0.4 : 1); p.lomY = -0.06 * S(w) * k; p.peiY = -0.06 * S(w + 0.5) * k; p.pesY = 0.07 * S(w + 0.5) * k; p.rola = 0.035 * S(w + 1.2) * k
      p.pesP = -0.05; p.cabP = 0.05 * S(w * 2 + 1.2) * k; p.r0Y = S(w - 0.6) * 0.14; p.rY = S(w - 1.5) * 0.1 + (tipo === "cachorro" ? S(t * 9) * 0.1 : 0); p.r0P = J.rabo + (tipo === "gato" ? 0.35 : 0.1)
      if (tipo === "nuvelo") { p.alt = tr ? abs(S(w)) * 0.03 : 0; p.orA = S(w * 2) * 0.12 }
    }
  }
  return A
}
/** Seconds of the ones that end by themselves. */
const DURA = { espreguicar: 4.2, pular: 1.1, coçar: 2.9 }

// ---------------------------------------------------------------- the animal
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), EU = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), M4 = new THREE.Matrix4()
export function criarBicho(tipo, pelo, { luz = {}, casca = 0.0036, escala = 1 } = {}) {
  const molde = moldes?.[tipo]; if (!molde) throw Error("carregarBichos() antes de criarBicho")
  const { cab, geos } = molde, T = TIPOS[tipo], C = T.pelos[pelo] ?? Object.values(T.pelos)[0], N = cab.ossos.length, ix = Object.fromEntries(cab.ossos.map((o, i) => [o, i]))
  const juntas = cab.juntas.map((j) => new THREE.Vector3(...j)), ossos = Array.from({ length: NO * 3 }, () => new THREE.Vector4())
  const pos = juntas.map((j) => j.clone()), rot = juntas.map(() => new THREE.Quaternion()), tam = new Float32Array(N).fill(1)
  const u = {
    uLuz: comum.uLuz, uRimDir: comum.uRimDir, uSombra: comum.uSombra, uRim: comum.uRim, uCorLuz: comum.uCorLuz, ...luz, uOssos: { value: ossos }, uCasca: { value: 0 },
    uClaro: { value: H(C.claro) }, uPelo: { value: H(C.pelo) }, uEscuro: { value: H(C.escuro) }, uNariz: { value: H(C.nariz) }, uIris: { value: H(C.iris) }, uOrelha: { value: H(C.orelha) }, uChifre: { value: H(C.chifre ?? "#fff0cf") }, uPlaca: { value: H(C.placa ?? "#ffffff") },
    uD: { value: new THREE.Vector4(...C.d) }, uCab: { value: new THREE.Vector3(...cab.cab) }, uR: { value: cab.r }, uBarriga: { value: cab.barriga }, uTipo: { value: QUAL[tipo] }, uOlho: { value: new THREE.Vector4() },
  }
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }), tinta = new THREE.ShaderMaterial({ uniforms: { ...u, uCasca: { value: casca } }, vertexShader: VERT, fragmentShader: TINTA, side: THREE.BackSide })
  const malha = new THREE.Mesh(geos[0], mat), linha = new THREE.Mesh(geos[0], tinta)
  malha.customDepthMaterial = new THREE.ShaderMaterial({ uniforms: u, vertexShader: SOMBRA, fragmentShader: "void main(){ gl_FragColor = vec4(1.0); }", side: THREE.DoubleSide }); malha.castShadow = true
  const raiz = new THREE.Group(); raiz.add(malha, linha); raiz.scale.setScalar(escala)

  const altura = juntas[0].y, A = acoes(tipo, altura), J = JEITO[tipo]
  const p = nova(), de = nova(), alvo = nova()
  let acao = "em_pe", t = Math.random() * 20, ta = 0, mist = 1, dura = 0.3, vel = 0, velPara = 0, fase = Math.random(), aoFim = null
  let olhaY = 0, olhaP = 0, olhaYp = 0, olhaPp = 0, piscar = 1 + Math.random() * 3, rabo = 0, giroAntes = null, tique = 2 + Math.random() * 4, tiqueE = 1, tiqueD = 0
  const muda = (s) => { copiar(de, p); mist = 0; dura = s }

  // ---- from the pose to the joints
  const filho = (o, x, y, z, ordem = "YXZ") => { const i = ix[o], k = cab.pais[i]; EU.set(x, y, z, ordem); rot[i].copy(rot[k]).multiply(q1.setFromEuler(EU)); pos[i].copy(juntas[i]).sub(juntas[k]).applyQuaternion(rot[k]).add(pos[k]) }
  function perna(f, l, k, junto) {
    const a = ix[f + "sup" + l], b = ix[f + "inf" + l], c = ix[f + "pe" + l], pai = cab.pais[a], ang = p[k + "a"]
    pos[a].copy(juntas[a]).sub(juntas[pai]).applyQuaternion(rot[pai]).add(pos[pai])
    // the paw: on the ground where the step says, or hanging with the body
    const zp = juntas[c].z + (f === "f" ? 0.02 : 0.045); v1.set(juntas[c].x + p[k + "x"], 0.03 + p[k + "y"], zp + p[k + "z"])
    EU.set(ang, 0, 0); rot[c].setFromEuler(EU)
    if (junto > 0) { v2.copy(v1).sub(juntas[pai]).applyQuaternion(rot[pai]).add(pos[pai]); v1.y += p.alt; v1.lerp(v2, junto); q2.copy(rot[pai]).multiply(rot[c]); rot[c].slerp(q2, junto) } else v1.y += p.alt
    v2.set(0, juntas[c].y - 0.03, juntas[c].z - zp).applyQuaternion(rot[c]).add(v1) // the ankle
    const A1 = juntas[a].distanceTo(juntas[b]), B1 = juntas[b].distanceTo(juntas[c]); v3.copy(v2).sub(pos[a]); let d = v3.length(); v3.divideScalar(d || 1); const dm = (A1 + B1) * 0.995
    if (d > dm) { d = dm; v2.copy(pos[a]).addScaledVector(v3, d) } d = max(d, abs(A1 - B1) + 0.004)
    const co = (A1 * A1 + d * d - B1 * B1) / (2 * A1 * d), se = Math.sqrt(max(0, 1 - co * co))
    v4.set(0, 0, f === "f" ? -1 : 1).applyQuaternion(rot[pai]); v4.addScaledVector(v3, -v4.dot(v3)).normalize()
    pos[b].copy(pos[a]).addScaledVector(v3, A1 * co).addScaledVector(v4, A1 * se)
    v3.copy(juntas[b]).sub(juntas[a]).normalize().applyQuaternion(rot[pai]); v4.copy(pos[b]).sub(pos[a]).normalize(); rot[a].setFromUnitVectors(v3, v4).multiply(rot[pai])
    v3.copy(juntas[c]).sub(juntas[b]).normalize().applyQuaternion(rot[a]); v4.copy(v2).sub(pos[b]).normalize(); rot[b].setFromUnitVectors(v3, v4).multiply(rot[a])
    pos[c].copy(v2)
  }
  function montar() {
    const s = ix.quadril; EU.set(p.pit, p.giro, p.rola, "YXZ"); rot[s].setFromEuler(EU); pos[s].copy(juntas[s]); pos[s].y += p.y + p.alt; pos[s].z += p.z
    filho("lombo", p.lomP, p.lomY, 0); filho("peito", p.peiP, p.peiY, 0)
    const oy = olhaY, perto = 1 - p.olho * (1 - p.feliz)
    filho("pescoco", p.pesP + olhaP * 0.35 * perto, p.pesY + oy * 0.4 * perto, 0); filho("cabeca", p.cabP + olhaP * 0.6 * perto, p.cabY + oy * 0.55 * perto, p.cabR)
    filho("orelhaE", p.orT + tiqueE * 0.3, p.orT * -0.5, -p.orA - tiqueE * 0.18); filho("orelhaD", p.orT + tiqueD * 0.3, p.orT * 0.5, p.orA + tiqueD * 0.18)
    for (let i = 1; i <= 5; i++) filho("cauda" + i, i === 1 ? p.r0P : p.rP, (i === 1 ? p.r0Y : p.rY) + rabo * (0.12 + i * 0.05), 0)
    perna("f", "E", "fE", p.fJ); perna("f", "D", "fD", p.fJ); perna("t", "E", "tE", p.tJ); perna("t", "D", "tD", p.tJ)
    const fe = 1 - p.abre
    filho("asaE1", 0, fe * 1.05, p.asa, "ZYX"); filho("asaD1", 0, -fe * 1.05, -p.asa, "ZYX"); filho("asaE2", 0, fe * 0.75, p.asa2, "ZYX"); filho("asaD2", 0, -fe * 0.75, -p.asa2, "ZYX")
    filho("lingua", 0, 0, 0)
    tam[ix.lingua] = max(0.01, p.ling) * (1 + 0.1 * S(t * 11) * p.ling); tam[ix.lombo] = 1 + p.resp * 0.014; tam[ix.peito] = 1 + p.resp * 0.01
    for (let i = 0; i < N; i++) {
      M4.makeRotationFromQuaternion(rot[i]); const e = M4.elements, k = tam[i], j = juntas[i], P = pos[i]
      for (let r = 0; r < 3; r++) { const a = e[r] * k, b = e[4 + r] * k, c = e[8 + r] * k; ossos[i * 3 + r].set(a, b, c, (r === 0 ? P.x : r === 1 ? P.y : P.z) - a * j.x - b * j.y - c * j.z) }
    }
    u.uOlho.value.set(max(p.olho, piscar < 0 ? S((-piscar / 0.16) * PI) : 0), p.feliz * (p.olho > 0.4 ? 1 : 0), max(-1, min(1, olhaY * 0.9)), max(-1, min(1, -olhaP * 1.2)))
  }

  const b = {
    raiz, malha, tipo, pelo, nome: C.nome, x: 0, z: 0, y: 0, giro: 0, altura: cab.topo,
    get acaoAtual() { return velPara > 0.05 ? "andar" : acao }, acoes: Object.keys(A).filter((k) => !["passoDe", "marcha"].includes(k) && (k !== "pairar" || tipo === "dragao")),
    acao(n, { mistura = 0.45, fim = null } = {}) { if (!A[n] || n === "marcha") return; velPara = 0; if (n === acao && !DURA[n]) return; muda(mistura); acao = n; ta = 0; aoFim = fim },
    /** Its speed over the ground, in metres a second; 0 stops it. */
    andar(v) { if (v > 0.05 && velPara <= 0.05 && vel < 0.05) { muda(0.22); acao = "em_pe"; aoFim = null } else if (v <= 0.05 && velPara > 0.05) muda(0.28); velPara = v <= 0.05 ? 0 : v; if (!velPara) vel = 0 },
    /** Where the head turns to: sideways and, if given, up (negative) or down. */
    olhar(y, x = 0) { olhaYp = max(-1.15, min(1.15, y)); olhaPp = max(-0.8, min(0.6, x)) },
    atualizar(dt) {
      t += dt; ta += dt
      if (velPara > 0.05) { const antes = vel; vel += (velPara - vel) * min(1, dt * 7); const m = (v) => (v < 0.75 ? 0 : v < 2.1 ? 1 : 2); if (antes > 0.05 && m(antes) !== m(vel)) muda(0.16); fase = (fase + (vel * dt) / A.passoDe(vel)) % 1; A.marcha(alvo, t, vel, fase) }
      else { const d = DURA[acao]; if (d && ta > d) { const f = aoFim; muda(0.3); acao = "em_pe"; ta = 0; aoFim = null; f?.() } A[acao](alvo, DURA[acao] || acao === "carinho" ? ta : t) }
      mist = min(1, mist + dt / dura); const k = liso(mist); for (const c of CAMPOS) p[c] = de[c] + (alvo[c] - de[c]) * k
      olhaY += (olhaYp - olhaY) * min(1, dt * 7); olhaP += (olhaPp - olhaP) * min(1, dt * 7)
      piscar -= dt; if (piscar < -0.16) piscar = Math.random() < 0.2 ? 0.12 : 1.6 + Math.random() * 4
      tique -= dt; const q = tique < 0 && tique > -0.28 ? S((-tique / 0.28) * PI) * S(tique * 40) : 0; if (tique < -0.28) { tique = 1.5 + Math.random() * 5; tiqueE = Math.random() < 0.5 ? 1e-9 : 0; tiqueD = tiqueE ? 0 : 1e-9 }
      const ladoE = tiqueE !== 0; tiqueE = ladoE ? q || 1e-9 : 0; tiqueD = ladoE ? 0 : q || 1e-9
      // the tail trails behind a turn
      const g = raiz.rotation.y; if (giroAntes !== null) rabo += volta(g - giroAntes) * -1.6; giroAntes = g; rabo = max(-1.6, min(1.6, rabo)) * Math.exp(-dt * 5)
      montar()
    },
    nivel(k) { malha.geometry = linha.geometry = geos[min(k, geos.length - 1)] }, contorno(s) { linha.visible = s },
    descartar() { raiz.removeFromParent(); mat.dispose(); tinta.dispose(); malha.customDepthMaterial.dispose() },
  }
  Object.assign(b, companhia(b, J))
  b.atualizar(0)
  return b
}

// ---------------------------------------------------------------- living beside someone
function companhia(b) {
  let modo = "junto", espera = 1, parado = 0, preso = 0, lado = Math.random() < 0.5 ? 1 : -1, v = 0, alvo = null, gesto = null, nasceu = false, naBeira = false, carinho = 0, aoLado = false
  const calmas = ["sentar", "sentar", "sentar", "deitar", "espreguicar", "brincar", "coçar", "passear", "passear"]
  return {
    /** It was put somewhere else with its owner: beside them at once. */
    juntar() { nasceu = false },
    /** Petted: it stops, turns to whoever does it and enjoys it. */
    carinho(s = 4) { carinho = s; modo = "carinho"; b.andar(0); b.acao("carinho", { mistura: 0.35 }) },
    festejar() { b.andar(0); b.acao("pular", { mistura: 0.12, fim: () => b.acao("brincar") }); modo = "parado"; espera = 3.6 },
    /** One frame of its life. `dono`: { x, z, y, giro, v, gesto? }. Places itself and moves. */
    seguir(dono, chao, dt) {
      const dx = dono.x - b.x, dz = dono.z - b.z, d = Math.hypot(dx, dz), vd = dono.v ?? 0, paraDono = Math.atan2(dx, dz)
      const por = (x, z) => { const q = chao.perto(x, z, 2.5) ?? [dono.x, dono.z]; b.x = q[0]; b.z = q[1]; b.y = chao.altura(b.x, b.z) ?? dono.y; b.giro = dono.giro; v = 0; preso = 0 }
      const nada = chao.agua?.(dono.x, dono.z); if (nada) preso = 0; else naBeira = false // its owner swims: it waits at the edge, watching
      if (!nasceu || d > 14 || preso > 1.6) { por(dono.x - S(dono.giro) * 1.1, dono.z - Math.cos(dono.giro) * 1.1); nasceu = true; modo = "junto" }
      parado = vd > 0.3 ? 0 : parado + dt
      const g = dono.gesto?.nome ?? dono.gesto ?? null; if (g !== gesto) { gesto = g; if (["comemora", "danca", "passinho", "pular_de_alegria", "vibrar", "bater_palmas"].includes(g) && d < 4) this.festejar() }
      if (modo === "carinho") { carinho -= dt; b.giro += volta(paraDono - b.giro) * min(1, dt * 4); if (carinho <= 0) { modo = "parado"; espera = 2; b.acao("sentar") } }
      // the owner leaves: it gets up after a moment, faster the further it is
      else if (!naBeira && d > (vd > 0.3 ? 1.5 : 3.4) && modo !== "junto") { espera = min(espera, 0.35); if (espera <= 0 || d > 3) { modo = "junto"; alvo = null } }
      let quer = 0, tx = dono.x, tz = dono.z, chega = 0.95
      if (modo === "junto") {
        if (vd > 0.3) { tx += -S(dono.giro) * 0.55 + Math.cos(dono.giro) * 0.75 * lado; tz += -Math.cos(dono.giro) * 0.55 - S(dono.giro) * 0.75 * lado; chega = 0.12 }
        const D = Math.hypot(tx - b.x, tz - b.z); quer = D > chega ? min(5.6, vd * (D > 0.3 ? 1 : 0.9) + (D - chega) * 1.9 + 0.25) : vd > 0.3 ? vd : 0
        if (!quer && vd <= 0.3) { // arrived: it comes round to where its owner can see it
          const a = dono.giro + lado * 0.75, q = [dono.x + S(a) * 0.95, dono.z + Math.cos(a) * 0.95]
          if (parado < 2 && chao.livre(...q) && Math.hypot(q[0] - b.x, q[1] - b.z) > 0.4) { alvo = q; modo = "passear"; aoLado = true } else { modo = "parado"; espera = 0.8 + Math.random() * 1.4; b.andar(0) }
        }
      } else if (modo === "passear") {
        tx = alvo[0]; tz = alvo[1]; const D = Math.hypot(tx - b.x, tz - b.z); quer = D > 0.15 ? (aoLado ? 1.1 : 0.55) : 0; if (!quer) { aoLado = false; modo = "parado"; espera = 1 + Math.random() * 2; b.andar(0); b.acao("em_pe") }
      } else if (modo === "parado") {
        espera -= dt
        if (espera <= 0 && d < 3.4) {
          const sono = parado > 45 && Math.random() < 0.6, n = sono ? "dormir" : calmas[Math.floor(Math.random() * calmas.length)]
          if (n === "passear") { const a = Math.random() * TAU, r = 0.9 + Math.random() * 1.3, q = [dono.x + S(a) * r, dono.z + Math.cos(a) * r]; if (chao.livre(...q)) { alvo = q; modo = "passear" } espera = 1 }
          else { b.acao(n); espera = n === "dormir" ? 20 + Math.random() * 20 : n === "deitar" ? 8 + Math.random() * 8 : n === "sentar" ? 5 + Math.random() * 6 : 4.4 }
        }
      }
      v += (quer - v) * min(1, dt * 6)
      if (quer > 0 && v > 0.06) {
        const a = Math.atan2(tx - b.x, tz - b.z), perto = Math.hypot(tx - b.x, tz - b.z)
        if (perto > 0.25) b.giro += volta(a - b.giro) * min(1, dt * 9); else b.giro += volta(dono.giro - b.giro) * min(1, dt * 5)
        const n = Math.ceil((v * dt) / 0.12); let ok = true; for (let i = 0; i < n && ok; i++) ok = chao.andar(b, (S(perto > 0.25 ? b.giro : a) * v * dt) / n, (Math.cos(perto > 0.25 ? b.giro : a) * v * dt) / n)
        preso = ok || modo === "passear" ? max(0, preso - dt) : preso + dt; if (!ok && modo === "passear") { modo = "parado"; espera = 1; b.andar(0) } else if (!ok && nada) { naBeira = true; modo = "parado"; espera = 6; b.andar(0); b.acao("sentar") } else b.andar(v)
      } else if (modo !== "parado" && modo !== "carinho") b.andar(0)
      // stopped, it turns to its owner and watches them
      const q = volta(paraDono - b.giro); if (modo === "parado" && abs(q) > 1.1 && ["em_pe", "sentar"].includes(b.acaoAtual) && espera > 0.3) b.giro += q * min(1, dt * 1.6)
      b.olhar(modo === "parado" && abs(q) < 1.7 && d < 5 ? q : 0, modo === "parado" && d < 5 ? -Math.atan2(0.75, d) * 0.75 : 0)
      const h = chao.altura(b.x, b.z) ?? b.y; b.y += (h - b.y) * min(1, dt * 14)
      b.raiz.position.set(b.x, b.y, b.z); b.raiz.rotation.y = b.giro
      b.atualizar(dt)
    },
  }
}
