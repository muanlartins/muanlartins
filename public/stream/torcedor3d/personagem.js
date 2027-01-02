// The made-to-measure fans ("personagens"): an animated GLB made by the 3D pipeline (a CC0 anime base dressed with
// parts generated from drawings, ~/.local/share/muanlartins/torcedores-2/base and its MANUAL.md), drawn in the channel's
// Klein toon look: one shadow tone tinted blue, a halftone in the shadow, and line art drawn on the screen, fine and
// even at any size (the depth steps, the silhouette and where two parts meet), the picture drawn 2 to 4 times larger
// and halved. Each one is a folder, public/personagens/<id>/: torcedor.glb (meshopt + WebP) and personagem.json
// (name, skin, eyes, brows). An ES module like boneco.js: bundled by the site with npm's three.
import { doisOssos } from "./bracos.js"
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { clone as clonarEsqueleto } from "three/addons/utils/SkeletonUtils.js"
import { tingir } from "./folhas.js"
import * as R from "./receita.js"
import { NOMES, PADROES, prontoDaReceita, receitaDoPronto } from "./elenco.js"
import { poseDaSequencia, temFolga } from "./sequencias.js"

export const PASTA = "/personagens"
/** A character's id: what follows "P1:" in a code, and its folder's name. */
export const ID = /^[a-z0-9]{4,16}$/
export const codigoDe = (id) => `P1:${id}`
/** The id in "P1:<id>", or null. */
export function idDoCodigo(t) {
  const m = /^P1:([a-z0-9]{4,16})$/.exec(String(t ?? "").trim())
  return m ? m[1] : null
}

// Colours go in and out as written (no sRGB conversion: the drawing's hex is what the screen shows).
const LIN = THREE.LinearSRGBColorSpace
const hex = (h) => new THREE.Color().setStyle(h, LIN)

const VERT = /* glsl */ `
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
#ifdef ESCONDE
attribute float _regiao; attribute float _ao_longo;
varying float vRegiao; varying float vAoLongo;
#endif
#ifdef CORTE
attribute float _livre; varying float vLivre;
#endif
void main(){
  vUv = uv;
  #ifdef ESCONDE
  vRegiao = _regiao; vAoLongo = _ao_longo;
  #endif
  #ifdef CORTE
  vLivre = _livre;
  #endif
  #include <morphinstance_vertex>
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * objectNormal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`
// uTipo: 0 cloth or hair, 1 skin (retinted), 2 a face layer (little shadow), 3 iris (tinted), 4 brows (tinted)
const FRAG = /* glsl */ `
uniform sampler2D uMapa; uniform float uTipo; uniform vec3 uPeleBase; uniform vec3 uPeleNova; uniform vec3 uCor; uniform float uEscarlate;
uniform float uAlfaCorte; uniform float uTransp; uniform vec3 uFator; uniform float uVolume;
uniform vec3 uLuz; uniform vec3 uRimDir; uniform vec3 uSombra; uniform vec3 uRim; uniform float uRimForca; uniform float uPontos;
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
#ifdef ESCONDE
// The mannequin's skin under a garment (kit.js): per chain (comum.py's: 1 neck, 2 trunk, 3 arm, 4 leg) two stretches
// of its coordinate that clothes cover, [x, y] and [z, w]; an empty one is [2, -2]. A triangle across two chains
// (vRegiao between them) mixes their coordinates' scales, so it's never hidden: it showed the background through
// a jagged ring at the neck's base.
uniform vec4 uEsconde[5]; varying float vRegiao; varying float vAoLongo;
bool escondido(){
  if (abs(vRegiao - floor(vRegiao + 0.5)) > 0.01) return false;
  int r = int(vRegiao + 0.5);
  vec4 e = uEsconde[0];
  if (r == 1) e = uEsconde[1]; else if (r == 2) e = uEsconde[2]; else if (r == 3) e = uEsconde[3]; else if (r == 4) e = uEsconde[4]; else return false;
  return (vAoLongo > e.x && vAoLongo < e.y) || (vAoLongo > e.z && vAoLongo < e.w);
}
#endif
#ifdef CORTE
// A cut (vivo.js's cortar: the keyboard's fan, its bust cut at the box's edge): what's under the plane goes, but what
// _livre frees (the arms, over the keys).
uniform vec4 uCorte; varying float vLivre;
#endif
void main(){
  #ifdef ESCONDE
  if (escondido()) discard;
  #endif
  #ifdef CORTE
  #ifdef CORTE_TUDO
  if (dot(vW, uCorte.xyz) + uCorte.w < 0.0) discard;
  #else
  if (vLivre < 0.5 && dot(vW, uCorte.xyz) + uCorte.w < 0.0) discard;
  #endif
  #endif
  vec4 tx = texture2D(uMapa, vUv);
  tx.rgb *= uFator;
  if (uTransp < 0.5 && tx.a < uAlfaCorte) discard;
  vec3 base = tx.rgb;
  float limiar = 0.0;
  if (uTipo == 0.0) {
    float l = dot(base, vec3(0.299, 0.587, 0.114));
    base = clamp(mix(vec3(l), base, 1.08), 0.0, 1.0);
  } else if (uTipo == 1.0) {
    // pure magenta in a face option's drawing (rosto.py's DENTE) is a tooth: white whatever the skin's tone
    float dente = smoothstep(0.35, 0.7, min(base.r, base.b) - base.g);
    base = mix(clamp(base * uPeleNova / uPeleBase, 0.0, 1.0), vec3(1.0, 0.985, 0.95), dente);
    limiar = -0.25;
  } else if (uTipo == 3.0) {
    float l = dot(base, vec3(0.299, 0.587, 0.114));
    vec3 iris = mix(uCor, vec3(0.80, 0.09, 0.15), uEscarlate);
    base = mix(base, iris * l * 2.2, 0.8);
    limiar = -0.7;
  } else if (uTipo == 4.0) {
    float l = dot(base, vec3(0.299, 0.587, 0.114));
    base = uCor * (0.55 + l);
    limiar = -0.7;
  } else {
    limiar = -0.7;
  }
  #ifdef BOLA
  // Colour on the glass. bolinha.js or the race lights the sphere itself.
  if (tx.a < 0.45) discard;
  gl_FragColor = vec4(base, 1.0);
  return;
  #endif
  vec3 N = normalize(vN); if (!gl_FrontFacing && uVolume < 0.5) N = -N;
  vec3 V = normalize(cameraPosition - vW);
  float ndl = dot(N, uLuz);
  float aa = fwidth(ndl) * 1.5 + 0.002;
  float luz = smoothstep(limiar - aa, limiar + aa, ndl);
  vec3 sombra = base * uSombra;
  float a = 0.7853982;
  vec2 g = mat2(cos(a), -sin(a), sin(a), cos(a)) * gl_FragCoord.xy / uPontos;
  float d = length(fract(g) - 0.5);
  float r = clamp((limiar - ndl) * 0.75, 0.0, 0.42);
  float ponto = 1.0 - smoothstep(r - 0.07, r + 0.07, d);
  sombra = mix(sombra, base * uSombra * 0.74, ponto);
  vec3 c = mix(sombra, base, luz);
  float fres = 1.0 - max(dot(N, V), 0.0);
  float rim = smoothstep(0.58, 0.62, fres) * smoothstep(0.0, 0.25, dot(N, uRimDir));
  if (uTipo < 2.0 && uVolume < 0.5) c = mix(c, uRim, rim * uRimForca);
  gl_FragColor = vec4(c, uTransp > 0.5 ? tx.a : 1.0);
}`
// The lines' G buffer: view normal xy, the surface's id (x16, plus how few inner lines it wants), view depth (0: none)
const FRAG_G = /* glsl */ `
uniform float uId; uniform sampler2D uMapa; uniform float uAlfaCorte;
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
#ifdef ESCONDE
// The mannequin's skin under a garment (kit.js): per chain (comum.py's: 1 neck, 2 trunk, 3 arm, 4 leg) two stretches
// of its coordinate that clothes cover, [x, y] and [z, w]; an empty one is [2, -2]. A triangle across two chains
// (vRegiao between them) mixes their coordinates' scales, so it's never hidden: it showed the background through
// a jagged ring at the neck's base.
uniform vec4 uEsconde[5]; varying float vRegiao; varying float vAoLongo;
bool escondido(){
  if (abs(vRegiao - floor(vRegiao + 0.5)) > 0.01) return false;
  int r = int(vRegiao + 0.5);
  vec4 e = uEsconde[0];
  if (r == 1) e = uEsconde[1]; else if (r == 2) e = uEsconde[2]; else if (r == 3) e = uEsconde[3]; else if (r == 4) e = uEsconde[4]; else return false;
  return (vAoLongo > e.x && vAoLongo < e.y) || (vAoLongo > e.z && vAoLongo < e.w);
}
#endif
#ifdef CORTE
// A cut (vivo.js's cortar: the keyboard's fan, its bust cut at the box's edge): what's under the plane goes, but what
// _livre frees (the arms, over the keys).
uniform vec4 uCorte; varying float vLivre;
#endif
void main(){
  #ifdef ESCONDE
  if (escondido()) discard;
  #endif
  #ifdef CORTE
  #ifdef CORTE_TUDO
  if (dot(vW, uCorte.xyz) + uCorte.w < 0.0) discard;
  #else
  if (vLivre < 0.5 && dot(vW, uCorte.xyz) + uCorte.w < 0.0) discard;
  #endif
  #endif
  if (texture2D(uMapa, vUv).a < uAlfaCorte) discard;
  vec3 n = normalize((viewMatrix * vec4(normalize(vN), 0.0)).xyz);
  if (!gl_FrontFacing) n = -n;
  float z = -(viewMatrix * vec4(vW, 1.0)).z;
  gl_FragColor = vec4(n.xy, uId, z);
}`
// Lines where the surface steps away (depth beyond what its own slope explains), at the silhouette and where two parts
// meet (hair over the face, a sleeve over the wrist), on the nearer side, so nothing grows past the silhouette.
const VERT_TELA = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`
const FRAG_TELA = /* glsl */ `
uniform sampler2D tCor; uniform sampler2D tG; uniform vec2 uTam; uniform float uRaio; uniform float uMpp;
uniform vec3 uTinta; uniform float uLimiar; uniform float uRetrato;
varying vec2 vUv;
void main(){
  vec4 cor = texture2D(tCor, vUv);
  vec4 g = texture2D(tG, vUv);
  // nothing there, or a set that hides what's behind it but takes no ink of its own (an id under 0: the podium's)
  if (g.a <= 0.0 || g.b < 0.0) { gl_FragColor = cor; return; }
  vec2 n = g.xy; float nz = sqrt(max(1.0 - dot(n, n), 0.0));
  float mpp = uMpp * g.a;
  float linha = 0.0;
  for (int j = -7; j <= 7; j++) for (int i = -7; i <= 7; i++) {
    vec2 o = vec2(float(i), float(j)); float d = length(o);
    float rs = uRaio * mix(1.35, 0.94, uRetrato);
    if (d > rs + 0.5 || d < 0.5) continue;
    vec4 q = texture2D(tG, vUv + o / uTam);
    float e = 0.0; float r = uRaio * mix(1.0, 0.48, uRetrato);
    if (q.a <= 0.0) { e = 1.0; r = rs; }
    else {
      float dz = q.a - g.a;
      float esp = dot(n, o) * mpp / max(nz, 0.3);
      float nivel = mod(g.b, 16.0);
      if (dz - max(esp, 0.0) > (uLimiar + 0.006 * g.a) * (1.0 + 0.7 * nivel)) e = 1.0;
      if (abs(floor(q.b / 16.0) - floor(g.b / 16.0)) > 0.5 && dz > 0.003) e = 1.0;
    }
    linha = max(linha, e * clamp(r + 0.5 - d, 0.0, 1.0));
  }
  vec3 tinta = mix(uTinta, cor.rgb * 0.28, 0.35);
  gl_FragColor = vec4(mix(cor.rgb, tinta * cor.a, linha), cor.a);
}`

const EXPR = {
  neutro: { Fcl_HA_Hide: 1 },
  sorriso: { Fcl_BRW_Fun: 0.7, Fcl_EYE_Fun: 0.6, Fcl_MTH_Fun: 1, Fcl_HA_Hide: 1 },
  confiante: { Fcl_BRW_Angry: 0.55, Fcl_EYE_Fun: 0.4, Fcl_MTH_Fun: 0.85, Fcl_MTH_Up: 0.25, Fcl_HA_Hide: 1 },
  grito: { Fcl_BRW_Joy: 1, Fcl_EYE_Joy: 1, Fcl_MTH_A: 0.85, Fcl_MTH_Joy: 0.3 },
  grito2: { Fcl_BRW_Surprised: 0.7, Fcl_EYE_Surprised: 0.5, Fcl_MTH_O: 0.8 },
  riso: { Fcl_BRW_Joy: 1, Fcl_EYE_Joy: 1, Fcl_MTH_A: 1, Fcl_MTH_Joy: 0.4 },
  riso2: { Fcl_BRW_Joy: 1, Fcl_EYE_Joy: 1, Fcl_MTH_A: 0.55, Fcl_MTH_I: 0.35 },
  gole: { Fcl_BRW_Joy: 0.6, Fcl_EYE_Close: 1, Fcl_MTH_O: 0.7, Fcl_HA_Hide: 1 },
  // singing: a smile that stays while the voice's mouth (boca) opens over it, the eyes shut with joy or open
  canto: { Fcl_BRW_Joy: 1, Fcl_EYE_Joy: 1, Fcl_MTH_Joy: 0.5 },
  canto2: { Fcl_BRW_Fun: 0.7, Fcl_EYE_Fun: 0.6, Fcl_MTH_Joy: 0.5 },
  triste: { Fcl_BRW_Sorrow: 1, Fcl_EYE_Sorrow: 0.6, Fcl_MTH_Sorrow: 0.8, Fcl_HA_Hide: 1 },
  piscar: { Fcl_EYE_Close: 1, Fcl_MTH_Fun: 0.4, Fcl_HA_Hide: 1 },
  // talking (the Torcedor filter's mouth follows Luan's): each face with the mouth open
  "neutro+fala": { Fcl_MTH_A: 0.6, Fcl_HA_Hide: 1 },
  "sorriso+fala": { Fcl_BRW_Fun: 0.7, Fcl_EYE_Fun: 0.6, Fcl_MTH_A: 0.5, Fcl_MTH_Joy: 0.45, Fcl_HA_Hide: 1 },
  "piscar+fala": { Fcl_EYE_Close: 1, Fcl_MTH_A: 0.6, Fcl_HA_Hide: 1 },
}
/** The site's poses (boneco.js's) as [action, seconds in, expression, turn]. */
export const POSES = {
  parado: ["parado", 0, "sorriso", 0.22],
  cima: ["comemora", 8 / 24, "grito", 0.12],
  aceno: ["dar_tchau", 1.6, "sorriso", 0.22],
  palmas: ["bater_palmas", 0.05, "grito", 0.12],
  triste: ["triste", 12 / 24, "triste", 0.3],
  pisca: ["parado", 0, "piscar", 0.22],
  // The stand's own life (arquibancada-vida.js, leila_m_30's idea, 2026-12-18): looking at a neighbour (olha, the
  // whole bust turned to the screen's right, D, or left, E) and talking to them (conversa); a snack held at the chest
  // with both hands (segura, the rail's lean's arms) and brought to the mouth (morde, the phone's raised hand, eyes
  // shut); on the phone (telefone, talking and listening); biting a nail (nervoso: a tight match's end); arms folded
  // (emburrado: their goal); dozing (dorme), a stretch with a yawn (espreguica); and the walk along the row, turned to
  // the screen's left (the stand mirrors it going right): to the bathroom and back, and the vendors
  olhaD: ["parado", 0, "sorriso", 0.8],
  olhaE: ["parado", 0, "sorriso", -0.8],
  conversaD: ["conversar", 0.5, "sorriso+fala", 0.8],
  conversaE: ["conversar", 0.5, "sorriso+fala", -0.8],
  riD: ["conversar", 1.2, "riso", 0.8],
  riE: ["conversar", 1.2, "riso", -0.8],
  segura: ["parado", 0, "sorriso", 0.22, ["debrucado", 0.5]],
  morde: ["parado", 0, "gole", 0.22, ["no_telefone", 0]],
  telefone: ["no_telefone", 0, "sorriso+fala", 0.22],
  telefone2: ["no_telefone", 1.5, "neutro", 0.22],
  nervoso: ["parado", 0, "triste", 0.22, ["no_telefone", 0]],
  emburrado: ["emburrado", 0.5, "triste", 0.22],
  dorme: ["triste", 0.5, "piscar", 0.22],
  espreguica: ["comemora", 4 / 24, "gole", 0.22],
  ...Object.fromEntries([0, 1, 2, 3].map((i) => [`anda${i}`, ["andar", (i * 4) / 12, "sorriso", -1.1]])),
  // The Christmas Pix's elves (caos-natal.js), in the whole body (`corpo`, Luan 2026-12-11: the drawn legs under the
  // bust read as broken): standing; cheering with both arms up, a V then straight up (the wave's one raised arm read as
  // a salute; also in the air); and four frames of the kit's walk turned to the screen's left (the stand mirrors them going
  // right), empty-handed or with the arms of the cheer's `cima` holding the presents over the head (`bracos`)
  elfo_parado: ["parado", 0, "sorriso", 0.22],
  elfo_vibra: ["comemora", 4 / 24, "grito", 0.12],
  elfo_cima: ["comemora", 8 / 24, "grito", 0.12],
  ...Object.fromEntries([0, 1, 2, 3].flatMap((i) => [
    [`elfo_anda${i}`, ["andar", (i * 4) / 12, "sorriso", -1.1]],
    [`elfo_carrega${i}`, ["andar", (i * 4) / 12, "grito", -1.1, ["comemora", 8 / 24]]],
  ])),
}
/** The arm bones, which a pose's `bracos` takes from another action. */
const BRACO = /^J_Bip_[LR]_(Shoulder|UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/
/**
 * The frames, as boneco.js's FOTO (the same proportions, so a character takes a classic fan's place): the height
 * seen and its middle, in metres on the 0.96 m body. `inteiro` is tighter than a classic fan's bust (a character is
 * slim and tall, and was lost in that frame): waist up, little room over the head.
 */
export const QUADROS = {
  inteiro: { y: 0.77, h: 0.55, aspecto: 4.5 / 5.3 }, // waist up, the head near the top: a slim anime body fills the card
  cabeca: { y: 0.9, h: 0.34, aspecto: 3.0 / 3.4 },
  corpo: { y: 0.5, h: 1.06, aspecto: 1 },
  alto: { y: 0.84, h: 0.56, aspecto: 3.6 / 4.4 },
  olhos: { y: 0.888, h: 0.1, aspecto: 1.18 / 1.34 },
}
const FOV = 26
export const ALTURA_BASE = 0.96 / 1.73 // every fan on the same body scale (the male base is 1.73 m)

/**
 * A character made in the creator, by reference: "K1:…" a saved recipe (its code, receita.js) or "KP:<login>" that
 * login's plain default (receitaPadrao). elenco.js's `exibido` gives one for whoever has no made-to-measure character;
 * everything here takes it where it takes a character's id.
 */
export const REF_RECEITA = /^(K1:[A-Za-z0-9_-]{8,6000}|KP:[a-z0-9_]{1,25})$/
export const ehReceita = (ref) => typeof ref === "string" && REF_RECEITA.test(ref)

async function carregarReceita(ref, veste = null) {
  const [K, R] = await Promise.all([import("./kit.js"), import("./receita.js")])
  const kit = veste ? await K.juntarPecas(veste.de) : await K.carregarKit()
  const padrao = ref.startsWith("KP:")
  const receita = padrao ? R.receitaPadrao(ref.slice(3), kit.catalogo) : R.receitaDoCodigo(ref)
  if (!receita) return null
  // (a slot given as null is emptied: the hands that hold the prop let go of what they had)
  for (const [slot, peca] of Object.entries(veste?.pecas ?? {})) {
    if (peca) receita.pecas[slot] = structuredClone(peca)
    else delete receita.pecas[slot]
  }
  if (!padrao) await K.completarCatalogo?.(kit, receita)
  const preparada = await K.prepararReceita(kit, receita)
  // a ready-made character (elenco.js's PRONTOS) takes the team's colour on its shirt, as the plain default does
  const pronto = prontoDaReceita(ref)
  return { id: ref, receita: preparada.r, padrao, tinge: padrao || PADROES.includes(pronto),
    cfg: { acoes: kit.acoesPublicas, nome: pronto ? NOMES[pronto] : padrao ? "Padrão" : "Criado" }, montar: (o) => K.montarPreparada(kit, preparada, o) }
}

const chapeus = new Map()
/**
 * December's hat for a creator's character ("gorro" or "elfo", /personagens/acessorios/<nome>.glb, the same the scenes
 * use), once per page; null when it isn't there. A made-to-measure character has it in its sheets instead.
 */
export function chapeuDeNatal(nome) {
  if (nome !== "gorro" && nome !== "elfo") return Promise.resolve(null)
  let p = chapeus.get(nome)
  if (!p) {
    p = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${PASTA}/acessorios/${nome}.glb`).then((g) => g.scene, () => null)
    chapeus.set(nome, p)
  }
  return p
}

const carregados = new Map()
/** A character's GLB and settings, once per page (null when it isn't there); a creator's reference works too. */
export function carregar(id) {
  // a ready-made character is drawn as its recipe, whoever opens it by its id (the editor's stage, a P1: link)
  const pronto = receitaDoPronto(id)
  if (pronto) return carregar(pronto)
  if (ehReceita(id)) {
    let p = carregados.get(id)
    if (!p) {
      p = carregarReceita(id).catch((e) => {
        console.error("personagem: receita", e)
        carregados.delete(id)
        return null
      })
      carregados.set(id, p)
      if (carregados.size > 400) carregados.delete(carregados.keys().next().value)
    }
    return p
  }
  if (!ID.test(id)) return Promise.resolve(null)
  let p = carregados.get(id)
  if (!p) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    p = Promise.all([
      fetch(`${PASTA}/${id}/personagem.json`).then((r) => (r.ok ? r.json() : null)),
      loader.loadAsync(`${PASTA}/${id}/torcedor.glb`),
    ]).then(
      async ([cfg, gltf]) => (cfg ? { id, cfg, gltf, mascara: await mascaraDe(id, cfg) } : null),
      () => {
        carregados.delete(id)
        return null
      },
    )
    carregados.set(id, p)
  }
  return p
}

/** The team's mask in the shirt's UV (personagem.json's `time3D.mascara`: white where the colour goes), or null. */
async function mascaraDe(id, cfg) {
  const arquivo = cfg?.time3D?.mascara
  if (!arquivo) return null
  try {
    const r = await fetch(`${PASTA}/${id}/${arquivo}`)
    return r.ok ? await createImageBitmap(await r.blob()) : null
  } catch {
    return null
  }
}

const rgb = (hexa) => { const n = parseInt(hexa.replace("#", ""), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] }
const pintadas = new Map()
/** The shirt's texture with the team's colour where its mask says, once per character and colour. */
function texturaPintada(dados, mapa, cor) {
  const k = `${dados.id}|${cor}`
  if (pintadas.has(k)) return pintadas.get(k)
  const img = mapa.image, w = img.width, h = img.height
  // the same dye as the pictures (folhas.js's tingir), in the shirt's UV
  const c = new OffscreenCanvas(w, h)
  const g = c.getContext("2d", { willReadFrequently: true })
  g.drawImage(dados.mascara, 0, 0, w, h)
  const peso = g.getImageData(0, 0, w, h).data
  g.clearRect(0, 0, w, h)
  g.drawImage(img, 0, 0)
  const px = g.getImageData(0, 0, w, h)
  tingir(px.data, peso, cor)
  g.putImageData(px, 0, 0)
  const t = new THREE.CanvasTexture(c)
  t.flipY = mapa.flipY; t.wrapS = mapa.wrapS; t.wrapT = mapa.wrapT; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8
  if (pintadas.size > 40) pintadas.clear()
  pintadas.set(k, t)
  return t
}

/** What a character says about itself: name, line, colours (personagem.json). */
export async function ficha(id) {
  return (await carregar(id))?.cfg ?? null
}

/** One drawable copy of a loaded character: its own skeleton, materials and mixer. */
/**
 * A character ready to draw, its own copy (skeleton, materials, a mixer): `corpo` (the group to add), `expressao(nome)`,
 * `tocar(acao, t, passo)`, `tem(acao)`, `duracao(acao)`, `gmeshes` (the opaque meshes), `descartar()`. `cor` dyes a default's clothes.
 * The live scenes (vivo.js) and the stage use it.
 */
export function montar(dados, { cor, chapeu = null } = {}) {
  // a creator's character: the plain default and a ready-made one take the team's colour on their shirt, a recipe
  // someone made keeps theirs;
  // December's hat (`chapeu`, a model from chapeuDeNatal) goes on its head, as the made-to-measure ones' sheets have it
  if (dados.receita) return dados.montar({ cor: dados.tinge ? cor : null, chapeu })
  const { cfg, gltf } = dados
  // A default's clothes in the team's colour (personagem.json's time3D): the shirt's texture through its mask, the
  // plain parts (a solid vest, the sleeves) their own colour turned to the team's.
  const time = /^#[0-9a-f]{6}$/i.test(cor ?? "") && cfg.time3D ? cfg.time3D : null
  const solidos = time ? [time.material, ...(time.materiaisSolidos ?? [])] : []
  const raiz = clonarEsqueleto(gltf.scene)
  const { morfos, gmeshes, transparentes } = pintar(raiz, cfg, (nome, mapa, fator) => {
    if (time && nome === time.material && mapa && dados.mascara) return { mapa: texturaPintada(dados, mapa, cor), fator }
    if (time && solidos.some((s) => nome === s || nome.startsWith(`${s}_`) || nome.startsWith(`${s}.`)))
      return { mapa, fator: new THREE.Color().setRGB(...rgb(cor), THREE.SRGBColorSpace) } // a plain part: the team's colour, the light shades it
    return { mapa, fator }
  })
  return finalizar(raiz, cfg, gltf.animations, { morfos, gmeshes, transparentes })
}

/**
 * Gives every mesh under `raiz` the Klein toon materials (and its G-buffer twin for the lines): skin retinted to
 * `cfg.pele`, irises to `cfg.olhos`, brows to `cfg.sobrancelha`, cloth as drawn. `trocar(nome, mapa, fator, o)` may
 * swap a material's texture or colour ({ mapa, fator }); a mesh's `userData.tipo` forces its kind and
 * `userData.esconde` (uniforms) turns on the skin hiding (kit.js). Returns the meshes with morphs, the opaque ones
 * (lines) and the transparent ones.
 */
export function pintar(raiz, cfg, trocar = (nome, mapa, fator) => ({ mapa, fator })) {
  const comum = {
    uLuz: { value: new THREE.Vector3(-0.55, 0.65, 0.75).normalize() },
    uRimDir: { value: new THREE.Vector3(0.85, 0.35, -0.6).normalize() },
    uSombra: { value: hex("#8d9ef2") },
    uRim: { value: hex("#85A7FF") },
    uRimForca: { value: 0.75 },
    uEscarlate: { value: 0 },
    uPontos: { value: 6.0 },
  }
  const PELE_BASE = new THREE.Color().setRGB(...(cfg.pele_base ?? [0.957, 0.81, 0.714]), LIN)
  const ORDEM = [["Face_00_SKIN", 0], ["FaceMouth", 1], ["EyeWhite", 2], ["EyeIris", 3], ["EyeHighlight", 5], ["EyeExtra", 5],
    ["FaceEyeline", 4], ["FaceEyelash", 4], ["FaceBrow", 4]]
  const morfos = [], gmeshes = [], transparentes = []
  let ids = 1
  raiz.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material, nome = m.name || ""
    let mapa = m.map
    if (mapa) { mapa.colorSpace = THREE.NoColorSpace; mapa.anisotropy = 8 }
    let fator = m.color ? m.color.clone() : new THREE.Color(1, 1, 1)
    ;({ mapa, fator } = trocar(nome, mapa, fator, o))
    let tipo = 0
    if (nome.includes("SKIN")) tipo = 1
    if (/EYE|FaceBrow|FaceEyelash|FaceEyeline|FaceMouth/.test(nome)) tipo = 2
    if (nome.includes("EyeIris")) tipo = 3
    if (nome.includes("FaceBrow")) tipo = 4
    if (o.userData.tipo !== undefined) tipo = o.userData.tipo
    const extra = (k) => o.userData[k] ?? o.parent?.userData[k]
    const transp = m.transparent || /EyeHighlight|EyeExtra|FaceBrow|FaceEyelash|FaceEyeline/.test(nome)
    const branco = mapa ?? BRANCO
    o.material = new THREE.ShaderMaterial({
      uniforms: {
        ...comum, uMapa: { value: branco }, uTipo: { value: tipo },
        uPeleBase: { value: PELE_BASE }, uPeleNova: { value: cfg.pele ? hex(cfg.pele) : PELE_BASE },
        uCor: { value: hex(tipo === 3 ? cfg.olhos ?? "#6b4a2e" : cfg.sobrancelha ?? "#3b2a20") },
        uAlfaCorte: { value: 0.5 }, uTransp: { value: transp ? 1 : 0 },
        uFator: { value: fator },
        uVolume: { value: extra("volume") ?? 0 },
        ...(o.userData.esconde ? { uEsconde: o.userData.esconde } : {}),
      },
      defines: o.userData.esconde ? { ESCONDE: "" } : {},
      vertexShader: VERT, fragmentShader: FRAG, transparent: transp, depthWrite: !transp,
      side: tipo === 0 ? THREE.DoubleSide : THREE.FrontSide,
    })
    if (transp) transparentes.push(o)
    else {
      o.userData.cor = o.material
      o.userData.g = new THREE.ShaderMaterial({
        uniforms: { uId: { value: (tipo === 0 ? ++ids : 1) * 16 + (extra("linha_interna") ?? 0) }, uMapa: { value: branco }, uAlfaCorte: { value: 0.5 },
          ...(o.userData.esconde ? { uEsconde: o.userData.esconde } : {}) },
        defines: o.userData.esconde ? { ESCONDE: "" } : {},
        vertexShader: VERT, fragmentShader: FRAG_G, side: tipo === 0 ? THREE.DoubleSide : THREE.FrontSide,
      })
      gmeshes.push(o)
    }
    const ord = ORDEM.find(([k]) => nome.includes(k))
    o.renderOrder = ord ? ord[1] : 0
    o.frustumCulled = false
    if (o.morphTargetDictionary) morfos.push(o)
  })
  return { morfos, gmeshes, transparentes }
}

/**
 * The rest of a drawable copy, shared by a character and the creator's (kit.js): scale, framing, the mixer and its API.
 * `base` are morph weights always on under the expressions (the creator's body and face sliders).
 */
export function finalizar(raiz, cfg, animacoes, { morfos, gmeshes, transparentes }, { base = {} } = {}) {
  raiz.scale.setScalar(ALTURA_BASE * (cfg.altura ?? 1))
  const corpo = new THREE.Group()
  corpo.add(raiz)
  corpo.updateMatrixWorld(true)
  // the framing follows the eyes: the female base (shorter) is shot as the male one
  const olho = raiz.getObjectByName("J_Adj_L_FaceEye")
  const dy = olho ? olho.getWorldPosition(new THREE.Vector3()).y - ALTURA_BASE * 1.6 : 0
  // its real top at rest (a chef's hat, a horn, hair standing up): the whole-body frame is fitted to it
  const topo = new THREE.Box3().setFromObject(corpo).max.y
  // the waist and the neck at rest, for a creator's character's frames (enquadrar's `marcos`)
  const altura = (nome) => raiz.getObjectByName(nome)?.getWorldPosition(new THREE.Vector3()).y ?? null
  const marcos = { topo, quadril: altura("J_Bip_C_Hips"), peito: altura("J_Bip_C_UpperChest"), pescoco: altura("J_Bip_C_Neck") }
  const mixer = new THREE.AnimationMixer(raiz)
  const clipes = Object.fromEntries(animacoes.map((c) => [c.name, c]))
  let atual = null
  // the face: the expression, then the voice's mouth over it (boca: how open, and on which vowel)
  let rosto = {}, abre = 0, vogal = "A"
  function aplicar() {
    for (const o of morfos) {
      o.morphTargetInfluences.fill(0)
      for (const [k, v] of Object.entries(base)) {
        const i = o.morphTargetDictionary[k]
        if (i !== undefined) o.morphTargetInfluences[i] = v
      }
      for (const [k, v] of Object.entries(rosto)) {
        const i = o.morphTargetDictionary[k]
        if (i !== undefined) o.morphTargetInfluences[i] = v
      }
      if (abre > 0.01) {
        const i = o.morphTargetDictionary[`Fcl_MTH_${vogal}`]
        if (i !== undefined) o.morphTargetInfluences[i] = Math.max(o.morphTargetInfluences[i], abre)
        // a smile's closed lips give way to the open mouth
        const f = o.morphTargetDictionary.Fcl_MTH_Fun
        if (f !== undefined) o.morphTargetInfluences[f] *= 1 - abre * 0.7
        const h = o.morphTargetDictionary.Fcl_HA_Hide
        if (h !== undefined) o.morphTargetInfluences[h] = 1
      }
    }
  }
  return {
    corpo, dy, topo, marcos, gmeshes, transparentes,
    expressao(nome) {
      rosto = cfg.expressoes?.[nome] ?? EXPR[nome] ?? {}
      aplicar()
    },
    /** The mouth open `k` (0..1) on vowel `v` (A, I, U, E, O) over the expression: a voice's loudness, live. */
    boca(k, v = "A") {
      k = Math.max(0, Math.min(1, k))
      if (Math.abs(k - abre) < 0.01 && v === vogal) return
      abre = k
      vogal = v
      aplicar()
    },
    /** The action `nome` at `t` seconds (looped; the entrance holds its last frame), stepped at `passo` a second. */
    tocar(nome, t, passo = 12) {
      const clipe = clipes[nome] ?? clipes.parado
      if (!clipe) return
      const acao = mixer.clipAction(clipe)
      if (atual !== acao) { mixer.stopAllAction(); acao.reset().play(); atual = acao }
      let tt = nome === "apresentacao" ? Math.min(t, clipe.duration - 1e-3) : t % clipe.duration
      if (passo) tt = Math.floor(tt * passo) / passo
      mixer.setTime(tt)
    },
    tem: (nome) => Boolean(clipes[nome]),
    /** Clip `nome`'s length in seconds (0 without it): a one-shot is held on its last frame by whoever plays it. */
    duracao: (nome) => clipes[nome]?.duration ?? 0,
    descartar() {
      mixer.stopAllAction()
      raiz.traverse((o) => {
        if (!o.isMesh) return
        o.material.dispose()
        o.userData.g?.dispose()
      })
    },
  }
}
const BRANCO = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
BRANCO.needsUpdate = true

/**
 * A renderer with the line pass: draws a scene into a colour target and the G buffer, then composes both on its canvas.
 * `ss` is how many times larger than shown it draws. `hdr`: colours over white are kept, for a scene that lights the
 * picture again and lets it glow (podio/clima.js, with `g`: normals, ids and depth as drawn).
 * `sobre` composites onto an existing renderer (autoClear=false) owned by the camera filters.
 */
export function criarDesenho(canvas, { hdr = false, sobre = null } = {}) {
  const renderer = sobre ?? new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.outputColorSpace = LIN
  renderer.setClearColor(0x000000, 0)
  const alvoCor = new THREE.WebGLRenderTarget(4, 4, { samples: 4, ...(hdr ? { type: THREE.HalfFloatType } : {}) })
  const alvoG = new THREE.WebGLRenderTarget(4, 4, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const tela = new THREE.ShaderMaterial({
    uniforms: { tCor: { value: alvoCor.texture }, tG: { value: alvoG.texture }, uTam: { value: new THREE.Vector2() },
      uRaio: { value: 2 }, uRetrato: { value: 0 }, uMpp: { value: 0.001 }, uTinta: { value: hex("#001447") }, uLimiar: { value: 0.004 } },
    vertexShader: VERT_TELA, fragmentShader: FRAG_TELA, depthTest: false, depthWrite: false,
    transparent: !!sobre, premultipliedAlpha: !!sobre,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), tela)
  const camTela = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const t = new THREE.Vector2()
  return {
    renderer,
    g: alvoG.texture,
    /** `ss`: drawn pixels per shown pixel; `dist`: the camera's distance to the subject, for the lines' width. */
    desenhar(cena, camera, ss, dist, alvo = null, retrato = false) {
      renderer.getDrawingBufferSize(t)
      for (const a of [alvoCor, alvoG]) if (a.width !== t.x || a.height !== t.y) a.setSize(t.x, t.y)
      renderer.setClearColor(0x000000, 0)
      renderer.setRenderTarget(alvoCor); renderer.clear(); renderer.render(cena, camera)
      const escondidos = []
      cena.traverse((o) => { if (o.visible && (o.isMesh || o.isSprite || o.isPoints || o.isLine) && !o.userData.g) { escondidos.push(o); o.visible = false } })
      cena.traverse((o) => { if (o.userData.g) o.material = o.userData.g })
      renderer.setRenderTarget(alvoG); renderer.clear(); renderer.render(cena, camera)
      cena.traverse((o) => { if (o.userData.g) o.material = o.userData.cor })
      for (const o of escondidos) o.visible = true
      // the line's width follows how big the fan is on screen (pixels per metre): fine on the stand, bolder up close
      const fov = THREE.MathUtils.degToRad(camera.fov)
      const ppm = t.y / ss / (2 * Math.tan(fov / 2) * dist)
      const w = Math.min(2.4, Math.max(0.9, 0.75 + ppm * 0.00055))
      tela.uniforms.uRetrato.value = retrato ? 1 : 0
      tela.uniforms.uRaio.value = Math.min(6.5, w * ss)
      tela.uniforms.uTam.value.copy(t)
      tela.uniforms.uMpp.value = (2 * Math.tan(fov / 2)) / t.y
      renderer.setRenderTarget(alvo); renderer.render(quad, camTela)
    },
    descartar(liberarContexto = false) {
      alvoCor.dispose(); alvoG.dispose(); quad.geometry.dispose(); tela.dispose()
      if (!sobre) renderer.dispose()
      if (!sobre && liberarContexto) renderer.forceContextLoss()
    },
  }
}

export function enquadrar(camera, q, dy, aspecto, topo = 0, marcos = null) {
  let f = QUADROS[q] ?? QUADROS.inteiro
  let y = f.y + dy
  // A creator's character, whose head and waist move with its sliders: each frame from its own top (with a little air)
  // down to a landmark, the waist for `inteiro`, the chest for `alto`, the neck for `cabeca`.
  const ate = marcos && { inteiro: marcos.quadril, alto: marcos.peito, cabeca: marcos.pescoco }[q]
  if (ate != null && marcos.topo > ate) {
    // `inteiro` keeps a fifth of the frame over the head, as the classic fan's: <Torcedor3D> and the stand spill it
    // over their box (escala 1.25)
    const cima = marcos.topo + (marcos.topo - ate) * (q === "inteiro" ? 0.26 : 0.06)
    const baixo = q === "cabeca" ? ate - (marcos.topo - ate) * 0.12 : ate
    f = { ...f, h: cima - baixo }
    y = (cima + baixo) / 2
  }
  // The whole body: from the floor (with corpo's margin under the feet) to the model's own top with a little air, so a
  // tall hat or hair is never cut; never tighter than the frame's own height.
  if (q === "corpo" && topo > 0) {
    const chao = f.y - f.h / 2
    // a creator's character (marcos) is framed to its own height, short or tall
    const h = marcos ? topo * 1.04 + 0.03 - chao : Math.max(f.h, topo * 1.04 + 0.03 - chao)
    f = { ...f, h }
    y = chao + h / 2
  }
  const d = f.h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  camera.fov = FOV
  camera.aspect = aspecto
  camera.near = 0.05; camera.far = 50
  camera.position.set(0, y, d)
  camera.lookAt(0, y, 0)
  camera.updateProjectionMatrix()
  return d
}

/** Halves a canvas until it's near w × h, then fits it: a smooth fine line, no shimmer. `alto`: only its top, this tall. */
function reduzir(fonte, w, h, alto = h) {
  let c = fonte
  while (c.width > w * 1.5) {
    const m = document.createElement("canvas")
    m.width = Math.round(c.width / 2); m.height = Math.round(c.height / 2)
    const g = m.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, m.width, m.height); c = m
  }
  const f = document.createElement("canvas"); f.width = w; f.height = alto
  const g = f.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, w, h)
  return f
}

/** A sequence's picture without its empty margins (a stand holds hundreds of them), its `desvio` and anchors following. */
function aparar(c) {
  const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height)
  let x0 = c.width, x1 = -1, y0 = c.height, y1 = -1
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (data[(y * c.width + x) * 4 + 3]) {
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    y1 = y
  }
  if (x1 < 0) return c
  const f = document.createElement("canvas")
  f.width = x1 - x0 + 1; f.height = y1 - y0 + 1
  f.getContext("2d").drawImage(c, -x0, -y0)
  f.desvio = [c.desvio[0] + x0, c.desvio[1] + y0]
  f.moldura = c.moldura
  f.ancoras = Object.fromEntries(Object.entries(c.ancoras ?? {}).map(([k, a]) => [k, Array.isArray(a) ? [a[0] - x0, a[1] - y0] : a]))
  return f
}

let estudio = null
const vestidas = new Map()
function carregarVestida(id, veste) {
  const chave = `${id}|${JSON.stringify(veste)}`
  if (!vestidas.has(chave)) {
    vestidas.set(chave, carregarReceita(id, veste).catch((e) => {
      console.error("personagem: veste", e)
      vestidas.delete(chave)
      return null
    }))
    if (vestidas.size > 12) vestidas.delete(vestidas.keys().next().value)
  }
  return vestidas.get(chave)
}

/**
 * A prop modelled at the eyes (the VIP box's opera glasses, scripts/camarote/aderecos/binoculo.py) held in both hands:
 * at the eyes (`k` 1), or on its way up from the chest (0), the arms reaching its sides wherever it is, so the hands
 * never let go of it. In the units of the prop's own frame (the eyes' middle, half an eye; x the character's left).
 */
function levarAosOlhos(corpo, id, k) {
  let peca = null
  corpo.traverse((o) => { if (o.isMesh && o.userData.adereco === id) peca ??= o })
  while (peca && peca.matrixAutoUpdate) peca = peca.parent
  if (!peca) return
  const repouso = (peca.userData.repouso ??= peca.matrix.clone())
  const baixo = 1 - k
  peca.matrix.copy(repouso).multiply(new THREE.Matrix4().makeTranslation(0, -5.2 * baixo, 1.6 * baixo)).multiply(new THREE.Matrix4().makeRotationX(0.5 * baixo))
  corpo.updateMatrixWorld(true)
  const v = () => new THREE.Vector3()
  const no = (n) => corpo.getObjectByName(n)
  const eixo = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(peca.matrixWorld)
  for (const [lado, s] of [["L", 1], ["R", -1]]) {
    const [braco, ante, mao, medio, indicador, minimo] = ["UpperArm", "LowerArm", "Hand", "Middle1", "Index1", "Little1"].map((n) => no(`J_Bip_${lado}_${n}`))
    if (!braco || !ante || !mao || !medio || !indicador || !minimo) continue
    const pega = new THREE.Vector3(s * 2.55, -0.55, 2.0).applyMatrix4(peca.matrixWorld)
    const polo = new THREE.Vector3(s * 0.55, -1, 0.15).transformDirection(corpo.matrixWorld)
    // the hand as it should lie: fingers up over the barrel and forwards, the palm on its side
    const dedos = eixo(-s * 0.3, 0.8, 0.5)
    const palma = eixo(-s, 0.25, 0)
    palma.addScaledVector(dedos, -palma.dot(dedos)).normalize()
    const meia = mao.getWorldPosition(v()).distanceTo(medio.getWorldPosition(v())) * 0.75
    doisOssos(braco, ante, mao, pega.clone().addScaledVector(dedos, -meia).addScaledVector(palma, -meia * 0.3), polo)
    const f = medio.getWorldPosition(v()).sub(mao.getWorldPosition(v())).normalize()
    const a = minimo.getWorldPosition(v()).sub(indicador.getWorldPosition(v()))
    a.addScaledVector(f, -a.dot(f)).normalize()
    const base = (x, y) => new THREE.Matrix4().makeBasis(x, y, v().crossVectors(x, y))
    const alvo = s > 0 ? v().crossVectors(dedos, palma) : v().crossVectors(palma, dedos)
    const gira = new THREE.Quaternion().setFromRotationMatrix(base(dedos, alvo).multiply(base(f, a).transpose()))
    const pai = mao.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
    mao.quaternion.copy(pai.multiply(gira.multiply(mao.getWorldQuaternion(new THREE.Quaternion()))))
    // the fingers round the barrel
    for (const d of ["Index", "Middle", "Ring", "Little"])
      for (const [n, q] of [[1, 0.45], [2, 0.6], [3, 0.4]])
        no(`J_Bip_${lado}_${d}${n}`)?.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -s * q))
  }
  corpo.updateMatrixWorld(true)
}

async function copiaDoEstudio(id, cor, chapeu, veste = null) {
  const dados = await (veste && ehReceita(id) ? carregarVestida(id, veste) : carregar(id))
  if (!dados) return null
  // December's hat, for a creator's character only (`chapeu`: "gorro" or "elfo")
  const modeloChapeu = dados.receita && chapeu ? await chapeuDeNatal(chapeu) : null
  estudio ??= { desenho: criarDesenho(document.createElement("canvas")), copias: new Map() }
  const chave = `${id}|${cor}|${modeloChapeu ? chapeu : ""}|${veste ? JSON.stringify(veste) : ""}`
  let copia = estudio.copias.get(chave)
  if (!copia) {
    copia = montar(dados, { cor, chapeu: modeloChapeu })
    copia.cena = new THREE.Scene()
    copia.cena.add(copia.corpo)
    estudio.copias.set(chave, copia)
    // a stand bakes dozens: keep the last few copies, drop the oldest
    if (estudio.copias.size > 6) {
      const [k, velha] = estudio.copias.entries().next().value
      velha.descartar()
      estudio.copias.delete(k)
    }
  }
  return copia
}

/**
 * Pictures of a character, one canvas per pose, `altura` pixels tall at frame `quadro` (the whole frame, as boneco.js's
 * fotografo gives them). One hidden canvas for the page; null when the character isn't there.
 * @param {string} id
 * @param {string[]} poses
 * @param {{ altura?: number, quadro?: string, cor?: string, chapeu?: string | null, giroFixo?: number, respiro?: (() => Promise<void>) | null }} [opcoes]
 *   A sequence's pictures ("pula#3", sequencias.js) whose arms or jump leave the frame (`folga`) come wider and taller, as
 *   canvas.desvio [x, y] (where the canvas starts in the frame, negative) and canvas.moldura [W, H] (the frame) say.
 *   `veste`: a scene's own props on a recipe for these pictures only ({ de: its pecas.json, pecas: { slot: { id, cores } } }).
 *   `respiro`: awaited between two pictures, so a long set never holds the GPU in one go.
 */
export async function fotos(id, poses, { altura = 300, quadro = "inteiro", cor = "", chapeu = null, giroFixo, respiro = null, veste = null } = {}) {
  const copia = await copiaDoEstudio(id, cor, chapeu, veste)
  if (!copia) return null
  const f = QUADROS[quadro] ?? QUADROS.inteiro
  const H0 = Math.max(16, Math.round(altura)), W0 = Math.round(H0 * f.aspecto)
  // (the extra at the bottom is cut off: the bust ends where every other picture's does)
  const folga = poses.some(temFolga)
  const ladoX = folga ? Math.round(W0 * 0.34) : 0, ladoY = folga ? Math.round(H0 * 0.2) : 0
  const W = W0 + 2 * ladoX, H = H0 + 2 * ladoY
  const ss = Math.max(2, Math.min(4, Math.floor(1800 / H)))
  const { renderer } = estudio.desenho
  renderer.setPixelRatio(1)
  renderer.setSize(W * ss, H * ss, false)
  const camera = new THREE.PerspectiveCamera()
  const dist = enquadrar(camera, quadro, copia.dy, W0 / H0, copia.topo, copia.porMarcos ? copia.marcos : null)
  if (folga) {
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (H / H0)))
    camera.aspect = W / H
    camera.updateProjectionMatrix()
  }
  const out = {}
  const cabeca = copia.corpo.getObjectByName("J_Bip_C_Head"), olho = copia.corpo.getObjectByName("J_Adj_L_FaceEye")
  const v = new THREE.Vector3(), u = new THREE.Vector3()
  const osDe = (o) => { o.quaternion.normalize(); return o.quaternion.clone() }
  for (const p of poses) {
    if (respiro && p !== poses[0]) await respiro()
    const [acao, t, exp, giro, bracos] = POSES[p] ?? poseDaSequencia(p) ?? POSES.parado
    // the arms of another action at its time, over this one's (a sequence's: one or both going to a second action's)
    let deles = null
    if (bracos?.base && copia.tem(bracos.base[0]) && copia.tem(bracos.alvo[0])) {
      const meu = (o) => BRACO.test(o.name) && bracos.lado.includes(o.name.match(BRACO)[0][6])
      const de = new Map(), ate = new Map()
      copia.tocar(bracos.base[0], bracos.base[1], 0)
      copia.corpo.traverse((o) => { if (o.isBone && BRACO.test(o.name)) de.set(o, osDe(o)) })
      copia.tocar(bracos.alvo[0], bracos.alvo[1], 0)
      copia.corpo.traverse((o) => { if (o.isBone && meu(o)) ate.set(o, osDe(o)) })
      deles = [...de].map(([o, q]) => [o, ate.has(o) ? q.slerp(ate.get(o), bracos.k) : q])
    } else if (Array.isArray(bracos) && copia.tem(bracos[0])) {
      copia.tocar(bracos[0], bracos[1], 0)
      deles = []
      copia.corpo.traverse((o) => { if (o.isBone && BRACO.test(o.name)) deles.push([o, o.quaternion.clone()]) })
    }
    copia.tocar(copia.tem(acao) ? acao : acao === "triste" ? "parado" : "comemora", t, 0)
    if (deles) for (const [o, q] of deles) o.quaternion.copy(q)
    copia.expressao(exp)
    copia.corpo.rotation.y = giroFixo ?? giro
    copia.corpo.updateMatrixWorld(true)
    if (bracos?.binoculo !== undefined) levarAosOlhos(copia.corpo, "binoculo", bracos.binoculo)
    const retrato = quadro === "cabeca" && H <= 256
    const guardar = []
    if (quadro === "cabeca") copia.corpo.traverse(o => {
      if (o.visible && o.userData.naMao) { guardar.push(o); o.visible = false }
    })
    try { estudio.desenho.desenhar(copia.cena, camera, ss, dist, null, retrato) }
    finally { for (const o of guardar) o.visible = true }
    out[p] = reduzir(renderer.domElement, W, H, H - ladoY)
    out[p].desvio = [-ladoX, -ladoY]
    out[p].moldura = [W0, H0]
    // where the head is in the picture (the top of it: as far over the eyes as the eyes are over the head's bone), as
    // a sheet's `cabeca` anchor, in the picture's pixels
    if (cabeca && olho) {
      // the top of the head: up the head's own axis from its bone, twice as far as the eyes sit over it at rest
      cabeca.getWorldPosition(v)
      copia.alturaDaCabeca ??= Math.max(0.05, olho.getWorldPosition(u).y - v.y) * 2.2
      u.set(0, 1, 0).applyQuaternion(cabeca.getWorldQuaternion(new THREE.Quaternion())).multiplyScalar(copia.alturaDaCabeca).add(v)
      u.project(camera)
      out[p].ancoras = { cabeca: [((u.x + 1) / 2) * W, ((1 - u.y) / 2) * H] }
      // the mouth, under the eyes along the head's own axes, for what goes to it and what's worn on it (a false moustache)
      olho.getWorldPosition(u)
      const outro = copia.corpo.getObjectByName("J_Adj_R_FaceEye")
      if (outro) u.lerp(outro.getWorldPosition(v), 0.5)
      cabeca.getWorldPosition(v)
      const giroDaCabeca = cabeca.getWorldQuaternion(new THREE.Quaternion())
      u.add(new THREE.Vector3(0, -0.8, 0.4).applyQuaternion(giroDaCabeca).multiplyScalar(copia.alturaDaCabeca / 2.2))
      u.project(camera)
      out[p].ancoras.boca = [((u.x + 1) / 2) * W, ((1 - u.y) / 2) * H]
    }
    // the hands, as a sheet's maoL and maoR (the middle of the palm: halfway from the wrist to the middle finger's
    // first joint), for what the stand puts in them (arquibancada-vida.js: popcorn, a cup, a phone)
    for (const [chave, lado] of [["maoL", "L"], ["maoR", "R"]]) {
      const pulso = copia.corpo.getObjectByName(`J_Bip_${lado}_Hand`)
      if (!pulso) continue
      pulso.getWorldPosition(v)
      const dedo = copia.corpo.getObjectByName(`J_Bip_${lado}_Middle1`)
      if (dedo) v.lerp(dedo.getWorldPosition(u), 0.6)
      v.project(camera)
      out[p].ancoras = { ...out[p].ancoras, [chave]: [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] }
    }
    // the whole body's: where the floor under it is, how many pixels a metre is there and how high the higher hand is
    // (the elves stand on a rail, carrying presents over their heads)
    if (quadro === "corpo") {
      u.set(0, 0, 0).project(camera)
      v.set(0, 1, 0).project(camera)
      const chao = [((u.x + 1) / 2) * W, ((1 - u.y) / 2) * H]
      let mao = chao[1]
      for (const nome of ["J_Bip_L_Hand", "J_Bip_R_Hand"]) {
        const o = copia.corpo.getObjectByName(nome)
        if (o) mao = Math.min(mao, ((1 - o.getWorldPosition(v).project(camera).y) / 2) * H)
      }
      u.set(0, 1, 0).project(camera)
      const metro = chao[1] - ((1 - u.y) / 2) * H
      out[p].ancoras = { ...out[p].ancoras, chao, metro, mao }
    }
    if (String(p).includes("#")) out[p] = aparar(out[p])
  }
  return out
}

// Like the classic marble (boneco.js), capture outwards from *inside* the head.
// The farthest opaque surface along each ray puts the fringe, glasses and hat over the skin.
function estudioDaBola() {
  const cubo = new THREE.WebGLCubeRenderTarget(256)
  const camera = new THREE.CubeCamera(.0005, 5, cubo)
  const material = new THREE.ShaderMaterial({
    uniforms: { mapa: { value: cubo.texture } },
    vertexShader: VERT_TELA,
    fragmentShader: `
      varying vec2 vUv; uniform samplerCube mapa;
      void main() {
        float phi = vUv.x * 6.2831853, theta = (1.0 - vUv.y) * 3.14159265;
        vec3 d = vec3(-cos(phi)*sin(theta), cos(theta), sin(phi)*sin(theta));
        gl_FragColor = vec4(textureCube(mapa, d).rgb, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  })
  const plano = new THREE.Scene()
  plano.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material))
  return { camera, plano, orto: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }
}

/** The rig's facial layers and head accessories wrapped directly onto the marble.
 * @param {string} id
 * @param {number} altura
 * @param {string|null} chapeu
 * @param {string} cor
 */
export async function mapaDaBola(id, altura, chapeu = null, cor = "") {
  const c = await copiaDoEstudio(id, cor, chapeu)
  if (!c) return null
  const cabeca = c.corpo.getObjectByName("J_Bip_C_Head")
  const olho = c.corpo.getObjectByName("J_Adj_L_FaceEye"), outro = c.corpo.getObjectByName("J_Adj_R_FaceEye")
  if (!cabeca || !olho || !outro) return null
  c.tocar("parado", 0, 0)
  c.expressao("sorriso")
  c.corpo.rotation.y = 0
  c.corpo.updateMatrixWorld(true)

  const b = estudio.bola ??= estudioDaBola()
  const centro = olho.getWorldPosition(new THREE.Vector3()).lerp(outro.getWorldPosition(new THREE.Vector3()), .5)
  const medida = centro.distanceTo(cabeca.getWorldPosition(new THREE.Vector3()))
  centro.z -= .34 * medida
  centro.y += .08 * medida
  b.camera.position.copy(centro)
  const cranio = new Set()
  cabeca.traverse(o => cranio.add(o))
  const esconder = [], restaurar = []
  c.corpo.traverseVisible(o => {
    if (!o.isMesh) return
    if (!(cranio.has(o) || o.userData.slot === "cabelo" || o.parent?.name === "Face")) {
      esconder.push(o)
      return
    }
    const m = o.material
    restaurar.push([m, m.side, m.depthFunc, m.depthWrite, m.transparent])
    m.defines.BOLA = 1
    m.side = THREE.DoubleSide
    m.depthFunc = THREE.GreaterEqualDepth
    m.depthWrite = true
    m.transparent = false
    m.needsUpdate = true
  })
  const { renderer } = estudio.desenho
  const fundo = renderer.getClearColor(new THREE.Color()), alfa = renderer.getClearAlpha()
  const depth = renderer.state.buffers.depth
  for (const o of esconder) o.visible = false
  try {
    renderer.setClearColor(hex(c.receita?.pele ?? "#eac7b5"), 1)
    depth.setClear(0)
    b.camera.update(renderer, c.cena)
  } finally {
    depth.setClear(1)
    renderer.setClearColor(fundo, alfa)
    for (const o of esconder) o.visible = true
    for (const [m, lado, teste, escrita, transparente] of restaurar) {
      delete m.defines.BOLA
      m.side = lado; m.depthFunc = teste; m.depthWrite = escrita; m.transparent = transparente
      m.needsUpdate = true
    }
  }
  const h = Math.max(16, Math.round(altura))
  renderer.setPixelRatio(1)
  renderer.setSize(4 * h, 2 * h, false)
  renderer.render(b.plano, b.orto)
  return reduzir(renderer.domElement, 2 * h, h)
}

/**
 * The characters' moves the stage can play on request, when the GLB has them (animar.py): seconds, how many times the
 * action runs in that time, and the expression at each moment `t` (seconds into it).
 */
/**
 * The moves a character has: ACOES's that its GLB has, then its own from personagem.json's `acoes` (`{ nome: { rotulo,
 * dur, expressoes: [[segundos, expressão], …] } }`, the expressions EXPR's or its own `expressoes`), which may also
 * redo one of ACOES (its salsa in the place of the dance); each with its button's label, its length and the
 * expression at `t`.
 */
export function acoesDe(cfg, tem) {
  const out = {}
  for (const [nome, a] of Object.entries(ACOES)) if (tem(nome)) out[nome] = a
  for (const [nome, a] of Object.entries(cfg?.acoes ?? {})) {
    if (!tem(nome) || !(a?.dur > 0)) continue
    const linha = (Array.isArray(a.expressoes) ? a.expressoes : []).filter((e) => Array.isArray(e) && typeof e[1] === "string").sort((x, y) => x[0] - y[0])
    const base = ACOES[nome]
    const exp = linha.length
      ? (t) => { let e = linha[0][1]; for (const [s, n] of linha) if (t >= s) e = n; return e }
      : base?.exp ?? (() => "sorriso")
    out[nome] = { rotulo: a.rotulo || base?.rotulo || nome, dur: a.dur, exp }
  }
  return out
}

export const listaDeAcoes = (acoes) => Object.entries(acoes).map(([nome, { rotulo, dur }]) => ({ nome, rotulo, dur }))

export const ACOES = {
  comemora: { rotulo: "Comemorar", dur: 2.8, exp: (t) => (Math.floor(t / 0.7) % 2 ? "grito2" : "grito") },
  risada: { rotulo: "Rir", dur: 1.7, exp: (t) => (t < 0.2 || t > 1.45 ? "riso2" : Math.floor(t / 0.125) % 2 ? "riso2" : "riso") },
  danca: { rotulo: "Dançar", dur: 4, exp: (t) => (Math.floor(t / 0.5) % 2 ? "sorriso" : "grito") },
  magia: { rotulo: "Magia", dur: 1.95, exp: (t) => (t < 0.75 ? "confiante" : t < 1.6 ? "grito2" : "confiante") },
  brinde: { rotulo: "Brindar", dur: 2.45, exp: (t) => (t < 0.85 ? "grito" : t < 1.75 ? "gole" : "riso") },
}

/**
 * The character alive on `canvas` (the editor's stage, the short link's page): at rest, breathing, turned by
 * dragging; `tocar(acao)` plays one of ACOES (`festa()` is the goal). Smooth at the screen's rate up to 60 a
 * second (`fps`), drawing less finely when a frame takes too long; draws only while on screen. `folga`: how much wider
 * and taller than the frame the canvas is, from the feet up and to both sides, so a jump or raised arms aren't cut (1).
 * `suave`: seconds a move takes to blend into the next (0: a cut). `tamanho`: [width, height] in CSS pixels when the page
 * scales the canvas by a transform, which would otherwise resize the drawing on every frame; `fino`: the supersampling.
 */
export async function palco(canvas, id, { quadro = "corpo", giro = 0.35, cor = "", chapeu = null, folga = 1, fps = 61, suave = 0, tamanho = null, fino: finura = 2 } = {}) {
  let dados = await carregar(id)
  if (!dados) return null
  const touca = chapeu ? await chapeuDeNatal(chapeu) : null
  let copia = montar(dados, { cor, chapeu: touca })
  let acoes = acoesDe(dados.cfg, copia.tem)
  const cena = new THREE.Scene()
  cena.add(copia.corpo)
  const desenho = criarDesenho(canvas)
  let pedido = 0
  let ultimaMontagem = { fim: 0, dur: 0 }
  const camera = new THREE.PerspectiveCamera()
  let angulo = giro, arrastando = null, vivo = true, ultimo = -1, quadroAtual = quadro
  let tocando = null   // { nome, desde }
  let clipe = null     // { nome, desde, exp }: any clip of its GLB, held on its last frame (mover)
  let fino = 1         // 1: supersampled; drops to 0 when the machine can't keep up
  const tempos = []
  const inicio = performance.now()
  // The blend between two moves (`suave`): the bones as last drawn, slid into the new clip's. What the mixer wrote goes
  // back after the drawing, since it only writes the values that changed.
  const ossosDe = (c) => { const l = []; c.corpo.traverse((o) => o.isBone && l.push({ o, q: o.quaternion.clone(), p: o.position.clone(), dq: o.quaternion.clone(), dp: o.position.clone(), mq: new THREE.Quaternion(), mp: new THREE.Vector3() })); return l }
  let ossos = suave ? ossosDe(copia) : null
  let movimento = null, trocouEm = -1
  const misturar = (nome, s) => {
    if (movimento && movimento !== nome) { trocouEm = s; for (const b of ossos) { b.q.copy(b.dq); b.p.copy(b.dp) } }
    movimento = nome
    const x = trocouEm < 0 ? 1 : Math.min(1, (s - trocouEm) / suave)
    const k = x * x * (3 - 2 * x)
    for (const b of ossos) {
      b.mq.copy(b.o.quaternion); b.mp.copy(b.o.position)
      if (k < 1) { b.o.quaternion.copy(b.q).slerp(b.mq, k); b.o.position.copy(b.p).lerp(b.mp, k) }
      b.dq.copy(b.o.quaternion); b.dp.copy(b.o.position)
    }
  }
  const apertar = (e) => { arrastando = { x: e.clientX, a: angulo }; canvas.setPointerCapture?.(e.pointerId) }
  const mover = (e) => { if (arrastando) angulo = arrastando.a + (e.clientX - arrastando.x) * 0.012 }
  const soltarArrasto = () => { arrastando = null }
  canvas.addEventListener("pointerdown", apertar)
  canvas.addEventListener("pointermove", mover)
  canvas.addEventListener("pointerup", soltarArrasto)
  canvas.addEventListener("pointercancel", soltarArrasto)
  canvas.style.touchAction = "pan-y"
  let visivel = true
  const olho = new IntersectionObserver(([e]) => { visivel = e.isIntersecting })
  olho.observe(canvas)
  const quadroAnim = (agora) => {
    if (!vivo) return
    requestAnimationFrame(quadroAnim)
    if (!visivel || agora - ultimo < 1000 / fps - 1) return   // 60 a second at most, on faster screens too
    ultimo = agora
    const r = tamanho ? { width: tamanho[0], height: tamanho[1] } : canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    const t0 = performance.now()
    const s = (agora - inicio) / 1000
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const ss = fino ? Math.min(finura, r.height * dpr > 900 ? 1.5 : 2) : 1
    desenho.renderer.setPixelRatio(dpr * ss)
    desenho.renderer.setSize(r.width, r.height, false)
    let dist = enquadrar(camera, quadroAtual, copia.dy, r.width / r.height, copia.topo, copia.porMarcos ? copia.marcos : null)
    if (folga !== 1) {
      // the camera further back, the frame's bottom edge staying where it was
      const meia = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const y = camera.position.y + dist * meia * (folga - 1)
      dist *= folga
      camera.position.set(0, y, dist)
      camera.lookAt(0, y, 0)
    }
    const a = tocando && acoes[tocando.nome]
    const f = a ? s - tocando.desde : -1
    if (a && f < a.dur) {
      copia.tocar(tocando.nome, f, 0)
      copia.expressao(a.exp(f))
    } else if (clipe) {
      copia.tocar(clipe.nome, Math.min(s - clipe.desde, Math.max(0, copia.duracao(clipe.nome) - 1e-3)), 0)
      copia.expressao(clipe.exp)
    } else {
      tocando = null
      copia.tocar("parado", s, 0)
      copia.expressao(Math.floor(s * 2.2) % 9 === 8 ? "piscar" : "sorriso")
    }
    if (ossos) misturar(tocando?.nome ?? clipe?.nome ?? "parado", s)
    copia.corpo.rotation.y = angulo
    copia.corpo.updateMatrixWorld(true)
    desenho.desenhar(cena, camera, dpr * ss, dist)
    if (ossos) for (const b of ossos) { b.o.quaternion.copy(b.mq); b.o.position.copy(b.mp) }
    // a slow machine: the lines a little coarser rather than a jerky character
    tempos.push(performance.now() - t0)
    if (tempos.length >= 30) {
      const media = tempos.reduce((x, y) => x + y, 0) / tempos.length
      tempos.length = 0
      if (fino && media > 22) fino = 0
    }
  }
  requestAnimationFrame(quadroAnim)
  return {
    ficha: dados.cfg,
    /** The moves this character has (acoesDe), ACOES's first: [{ nome, rotulo }]. */
    acoes: listaDeAcoes(acoes),
    tocar(nome) { if (acoes[nome]) tocando = { nome, desde: (performance.now() - inicio) / 1000 } },
    festa() { this.tocar("comemora") },
    /** Any clip of its GLB once, held on its last frame until mover(null), or null when it lacks it; its seconds back. */
    mover(nome, exp = "sorriso") {
      clipe = nome && copia.tem(nome) ? { nome, exp, desde: (performance.now() - inicio) / 1000 } : null
      return clipe ? copia.duracao(nome) : 0
    },
    /** How it's turned, in radians: read (after a drag) and set. */
    get angulo() { return angulo },
    set angulo(a) { angulo = a },
    get arrastando() { return Boolean(arrastando) },
    enquadrar(q) { quadroAtual = q },
    /**
     * Another character (or creator's reference) on the same stage, turned as it was: the creator's editor shows each
     * change so. Resolves false when it doesn't load; a newer call wins over an older one still loading.
     */
    async trocar(novo, opcoes = {}) {
      const meu = ++pedido
      const d = await carregar(novo)
      if (!d || meu !== pedido || !vivo) return false
      // only colours changed (a colour picker being dragged): recoloured in place, at once
      if (d.receita && copia.recolorir && R.mesmaForma(copia.receita, d.receita)) {
        copia.recolorir(d.receita, { cor: d.tinge ? opcoes.cor ?? cor : null })
        copia.receita = d.receita
        dados = d
        return true
      }
      // a slider being dragged: adjusted in place at once, and rebuilt (the framing, a hat) once the hand stops
      if (d.receita && copia.ajustar && R.soAjustes(copia.receita, d.receita)) {
        copia.ajustar(d.receita, { cor: d.tinge ? opcoes.cor ?? cor : null })
        await new Promise((r) => setTimeout(r, 400))
        if (meu !== pedido || !vivo) return false
      }
      // a rebuild takes a few hundred ms of the page: one at most every other such stretch (a slider dragged), the
      // newest request winning, so the page keeps half its time for the hand on the control
      const espera = ultimaMontagem.fim + ultimaMontagem.dur - performance.now()
      if (espera > 0) {
        await new Promise((r) => setTimeout(r, espera))
        if (meu !== pedido || !vivo) return false
      }
      const t0 = performance.now()
      const nova = montar(d, { cor: opcoes.cor ?? cor, chapeu: touca })
      cena.remove(copia.corpo)
      copia.descartar()
      dados = d
      copia = nova
      acoes = acoesDe(dados.cfg, copia.tem)
      cena.add(copia.corpo)
      if (ossos) { ossos = ossosDe(copia); movimento = null; trocouEm = -1 }
      ultimaMontagem = { fim: performance.now(), dur: performance.now() - t0 }
      this.ficha = dados.cfg
      this.acoes = listaDeAcoes(acoes)
      return true
    },
    descartar(liberarContexto = false) {
      vivo = false
      olho.disconnect()
      canvas.removeEventListener("pointerdown", apertar)
      canvas.removeEventListener("pointermove", mover)
      canvas.removeEventListener("pointerup", soltarArrasto)
      canvas.removeEventListener("pointercancel", soltarArrasto)
      copia.descartar()
      desenho.descartar(liberarContexto)
    },
  }
}
