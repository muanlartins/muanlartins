// The character creator's runtime: a recipe (receita.js) built on the Klein Toon Chibi mannequin, live in three.js.
// The kit is a folder, /personagens/kit/ (scripts/criador/ makes it, publicar_personagens.py ships it):
//   base.glb       the mannequin: skeleton, body (sliders corpo_*, the attributes _REGIAO/_AO_LONGO), face (Fcl_*
//                  expressions, sliders rosto_*); base.json its bones' rest positions
//   acoes.glb      the moves, bound to the bones by name
//   movimentos.glb more moves, animators' clips retargeted onto the mannequin (optional)
//   catalogo.json  every part: { id, slot, arquivo, cobre, cores, … } (scripts/criador/README.md has the format)
//   pecas/<id>.glb each part, skinned to the same skeleton
//   the catalogue's `rosto`: the face's options (eyes, irises, brows, lashes, noses, mouths, marks) as data (rosto.py):
//                  the face shapes each mixes, the face materials it hides, what it draws on the skin
// `montarReceita(kit, receita)` returns what personagem.js's `montar` returns (corpo, expressao, tocar, …), so the
// stage, the live scenes and the photographer draw a recipe as they draw a made-to-measure character.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { clone as clonarEsqueleto } from "three/addons/utils/SkeletonUtils.js"
import { instalarAssinaturas } from "./assinaturas.js"
import { instrumentosDe, instrumentosDoAtor } from "./instrumentos.js"
import { instalarEmotes, maoLivre } from "./emotes.js"
import { pintar, finalizar, ALTURA_BASE } from "./personagem.js"
import { urlDoKit, normalizar, semConflitos, CADEIAS, CAMADAS_DO_ROSTO, OSSOS_LIVRES } from "./receita.js"

let pastaKit = "/personagens/kit"
/** Where the kit is (an OBS page served elsewhere: its full URL). */
export function configurarKit({ pasta } = {}) {
  if (typeof pasta === "string") pastaKit = pasta.replace(/\/$/, "")
}

const loader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
let kitPromessa = null
/**
 * A scene's own moves (a GLB made by scripts/criador/transferir.py --lista) beside the kit's, for the characters built
 * from here on. Returns their names; vivo.js's `emPe` must hear of the ones done standing.
 */
export async function juntarMovimentos(url) {
  const [kit, glb] = await Promise.all([carregarKit(), loader().loadAsync(url)])
  for (const c of glb.animations) if (!kit.acoes.some((a) => a.name === c.name)) kit.acoes.push(c)
  return glb.animations.map((c) => c.name)
}
/**
 * A scene's own props (a pecas.json of catalogue entries, scripts/criador/adereco.py's, their GLBs beside it) in the
 * kit for this page only: a recipe the scene changes may wear them; the creator and everyone else's never see them.
 */
export async function juntarPecas(url) {
  const [kit, pecas] = await Promise.all([carregarKit(), fetch(url).then((r) => r.json())])
  for (const p of pecas) {
    if (kit.porId.has(p.id)) continue
    const def = { ...p, url: new URL(p.arquivo, url).href }
    kit.catalogo.pecas.push(def)
    kit.porId.set(p.id, def)
  }
  return kit
}
// OBS keeps the page open across kit releases. A saved K1 may name parts or face layers that
// normalizar would silently strip. Check once before baking its pictures, never once per frame.
const consultas = new WeakMap()
export async function completarCatalogo(kit, r) {
  const { catalogo, porId } = kit
  const falta = (k, id) => id && !catalogo.rosto?.[k]?.some(o => o.id === id)
  if (!Object.values(r.pecas).some(p => !porId.has(p.id)) &&
      !r.rosto.marcas.some(id => falta("marcas", id)) &&
      !CAMADAS_DO_ROSTO.some(k => falta(k, r.rosto[k]))) return

  // Share a pending read across the row. Obsolete codes mustn't keep fetching the catalogue.
  const anterior = consultas.get(kit)
  if (anterior && Date.now() - anterior.em < 30000) return anterior.leitura
  const leitura = (async () => {
    const resp = await fetch(`${pastaKit}/catalogo.json`, { cache: "no-store", signal: AbortSignal.timeout(5000) })
    if (!resp.ok) return
    const novo = await resp.json()
    if (!Array.isArray(novo?.pecas) || !novo.rosto) return
    // Keep the scene's own props (juntarPecas), live actors, loaded GLBs and clips.
    for (const p of novo.pecas) {
      if (porId.has(p.id)) continue
      porId.set(p.id, p)
      catalogo.pecas.push(p)
    }
    catalogo.rosto ??= {}
    for (const k of [...CAMADAS_DO_ROSTO, "marcas"]) {
      const opcoes = catalogo.rosto[k] ??= []
      for (const op of novo.rosto[k] ?? []) if (!opcoes.some(o => o.id === op.id)) opcoes.push(op)
    }
    if (novo.mascaras) catalogo.mascaras = { ...novo.mascaras, ...catalogo.mascaras }
  })().catch(() => {}) // Offline: still draw what the page already has.
  consultas.set(kit, { em: Date.now(), leitura })
  return leitura
}

/** The kit, once per page: the mannequin, the moves, the catalogue, and the parts and layers as they're asked for. */
export function carregarKit() {
  kitPromessa ??= (async () => {
    const [base, acoes, movimentos, catalogo, info] = await Promise.all([
      loader().loadAsync(urlDoKit(pastaKit, "base.glb")),
      loader().loadAsync(urlDoKit(pastaKit, "acoes.glb")),
      // the moves retargeted onto the mannequin (walking, a jump…: scripts/criador/transferir.py); a kit without them
      // still works, and a scene asking for one gets the idle
      loader().loadAsync(urlDoKit(pastaKit, "movimentos.glb")).catch(() => null),
      fetch(urlDoKit(pastaKit, "catalogo.json")).then((r) => (r.ok ? r.json() : { pecas: [], rosto: {} })),
      fetch(urlDoKit(pastaKit, "base.json")).then((r) => r.json()),
    ])
    const pecas = new Map()
    const imagens = new Map()
    const acoesPublicas = {}
    const salsa = acoes.animations.find((c) => c.name === "danca")
    if (salsa) acoesPublicas.danca = { rotulo: "Dançar salsa", dur: salsa.duration }
    for (const a of movimentos?.parser.json.animations ?? []) {
      const meta = a.extras?.acao
      const clipe = movimentos.animations.find((c) => c.name === a.name)
      if (meta && clipe) acoesPublicas[a.name] = { ...meta, dur: clipe.duration * (meta.voltas ?? 1) }
    }
    const clipes = [...acoes.animations, ...(movimentos?.animations ?? [])]
    const concentrar = clipes.find(c => c.name === "emburrado")
    if (concentrar) {
      // The folded-arm stance opens into a charge between the palms (emotes.js).
      clipes.push(new THREE.AnimationClip("descarga", 2.8, concentrar.tracks))
      acoesPublicas.descarga = { rotulo: "Descarga elétrica", dur: 2.8, expressoes: [[0, "confiante"], [1.2, "grito2"], [2.35, "sorriso"]] }
    }
    return {
      acoesPublicas, base, acoes: clipes, catalogo, info,
      porId: new Map((catalogo.pecas ?? []).map((p) => [p.id, p])),
      /** A part's GLB, once. */
      peca(id) {
        const p = this.porId.get(id)
        if (!p) return Promise.resolve(null)
        if (!pecas.has(id)) pecas.set(id, loader().loadAsync(p.url ?? urlDoKit(pastaKit, p.arquivo)).catch(() => { pecas.delete(id); return null }))
        return pecas.get(id)
      },
      /** A picture of the kit (a face layer), decoded once. */
      imagem(arquivo) {
        if (!imagens.has(arquivo))
          imagens.set(arquivo, fetch(urlDoKit(pastaKit, arquivo)).then((r) => r.blob()).then((b) => createImageBitmap(b)).catch(() => { imagens.delete(arquivo); return null }))
        return imagens.get(arquivo)
      },
    }
  })().catch((e) => { kitPromessa = null; throw e })
  return kitPromessa
}

const LIN = THREE.LinearSRGBColorSpace
const cor = (h) => new THREE.Color().setStyle(h, LIN)

/** A recipe's colour for a part's material: "T1".."T3" its colours, else the material's own. */
function corDaPeca(nome, cores) {
  const m = /^T([1-3])\b/.exec(nome)
  return m && cores?.[+m[1] - 1] ? cor(cores[+m[1] - 1]) : null
}

/** The skin hidden under the parts: per chain, up to two stretches of its coordinate (comum.py), merged. */
function esconderPor(pecas) {
  const trechos = CADEIAS.map(() => [])
  for (const p of pecas)
    for (const [cadeia, [a, b]] of Object.entries(p.cobre ?? {})) {
      const i = CADEIAS.indexOf(cadeia)
      // a margin inside the garment's edge: the skin shows up to the hem, never a gap
      if (i > 0) trechos[i].push([a <= 0 ? -1 : a + 0.03, b >= 1 && cadeia !== "braco" && cadeia !== "perna" ? 2 : b - 0.03])
    }
  return trechos.map((t) => {
    t.sort((x, y) => x[0] - y[0])
    const juntos = []
    for (const [a, b] of t) {
      const u = juntos[juntos.length - 1]
      if (u && a <= u[1]) u[1] = Math.max(u[1], b)
      else juntos.push([a, b])
    }
    const [p = [2, -2], q = [2, -2]] = juntos
    return new THREE.Vector4(p[0], p[1], q[0], q[1])
  })
}

/** A part's skinned meshes moved onto the copy's skeleton (bones found by name, the part's own bind kept). */
function vestirPeca(raiz, gltf, ossos) {
  const malhas = []
  const copia = clonarEsqueleto(gltf.scene)
  copia.traverse((o) => {
    if (!o.isMesh) return
    if (o.isSkinnedMesh) {
      const bones = o.skeleton.bones.map((b) => ossos.get(b.name) ?? null)
      if (bones.some((b) => !b)) return console.warn("kit: osso que a base não tem em", gltf.scene.name)
      o.bind(new THREE.Skeleton(bones, o.skeleton.boneInverses.map((m) => m.clone())), o.bindMatrix.clone())
    }
    malhas.push(o)
  })
  for (const o of malhas) raiz.add(o)
  return malhas
}

// --- the face -----------------------------------------------------------------------------------------------------------
/** The recipe's face options, found in the catalogue: their shapes summed, what they hide, what they draw. */
function opcoesDoRosto(kit, rosto) {
  const morfos = {}, ocultar = [], desenho = [], corpo = []
  const luminosa = kit.catalogo.rosto?.iris?.some(i => i.id === rosto.iris && i.luminosa)
  if (luminosa) ocultar.push("EyeHighlight", "EyeExtra")
  const escolhidas = [...CAMADAS_DO_ROSTO.map((k) => [k, rosto[k]]), ...rosto.marcas.map((m) => ["marcas", m])]
  for (const [k, id] of escolhidas) {
    const op = (kit.catalogo.rosto?.[k] ?? []).find((o) => o.id === id)
    if (!op) continue
    for (const [m, w] of Object.entries(op.morfos ?? {})) morfos[m] = (morfos[m] ?? 0) + w
    ocultar.push(...(op.ocultar ?? []))
    desenho.push(...(op.desenho ?? []))
    if (op.corpo) corpo.push(...(op.desenho ?? []))
  }
  return { morfos, ocultar, desenho, corpo, luminosa }
}

const ESPELHO = { bochechaL: "bochechaR", bochechaR: "bochechaL", olhoL: "olhoR", olhoR: "olhoL", olhoBaixoL: "olhoBaixoR", olhoBaixoR: "olhoBaixoL" }
/** A small seeded scatter (freckles), the same everywhere. */
function espalhar(n, semente) {
  let a = (semente || 1) >>> 0
  const rnd = () => ((a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296)
  return Array.from({ length: n }, () => {
    const ang = rnd() * Math.PI * 2, r = Math.sqrt(rnd())
    return [Math.cos(ang) * r, Math.sin(ang) * r * 0.6]
  })
}
/** Strokes (rosto.py's `desenho`) drawn on the face skin's canvas, `uv` the face's anchors (base.json). */
export function desenharRosto(ctx, W, H, uv, desenho) {
  const cm = uv.cm * W
  for (const d of desenho) {
    const onde = [[d.em, 1]]
    if (d.espelho) onde.push([ESPELHO[d.em] ?? d.em, -1])
    for (const [ancora, sx] of onde) {
      const p = uv[ancora]
      if (!p) continue
      // +dx is away from the middle: on an R anchor (u < 0.5) that's to the left; a middle anchor's mirror flips it
      const lado = ancora.endsWith("R") ? -1 : ancora.endsWith("L") ? 1 : sx
      ctx.save()
      ctx.translate(p[0] * W + (d.dx ?? 0) * cm * lado, p[1] * H + (d.dy ?? 0) * cm)
      ctx.scale(lado, 1)
      ctx.rotate(((d.rot ?? 0) * Math.PI) / 180)
      ctx.globalAlpha = d.alfa ?? 1
      ctx.globalCompositeOperation = d.modo ?? "multiply"
      ctx.filter = d.borrar ? `blur(${(d.borrar * cm).toFixed(2)}px)` : "none"
      ctx.fillStyle = ctx.strokeStyle = d.cor ?? "#000000"
      ctx.lineCap = ctx.lineJoin = "round"
      ctx.beginPath()
      if (d.forma === "elipse") {
        ctx.ellipse(0, 0, (d.rx ?? 0.1) * cm, (d.ry ?? d.rx ?? 0.1) * cm, 0, 0, Math.PI * 2)
        ctx.fill()
      } else if (d.forma === "linha" && d.pts?.length) {
        d.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * cm, y * cm) : ctx.moveTo(x * cm, y * cm)))
        if (d.fechado) { ctx.closePath(); ctx.fill() }
        else { ctx.lineWidth = (d.largura ?? 0.06) * cm; ctx.stroke() }
      } else if (d.forma === "pontos") {
        for (const [x, y] of espalhar(d.n ?? 6, d.semente)) {
          ctx.moveTo((x * (d.raio ?? 0.6) + (d.r ?? 0.05)) * cm, y * (d.raio ?? 0.6) * cm)
          ctx.arc(x * (d.raio ?? 0.6) * cm, y * (d.raio ?? 0.6) * cm, (d.r ?? 0.05) * cm, 0, Math.PI * 2)
        }
        ctx.fill()
      }
      ctx.restore()
    }
  }
}

const peles = new Map()
/** The face skin's texture with the recipe's strokes on it, one per set of strokes (shared by everyone with it). */
function peleDesenhada(kit, mapa, desenho, corpo = false) {
  const chave = (corpo ? "corpo:" : "rosto:") + JSON.stringify(desenho)
  if (peles.has(chave)) return peles.get(chave)
  const img = mapa.image
  const W = img.width, H = img.height
  const tela = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, H) : Object.assign(document.createElement("canvas"), { width: W, height: H })
  const ctx = tela.getContext("2d")
  ctx.drawImage(img, 0, 0, W, H)
  if (corpo) {
    // The body UV packs both arms and legs into the same space as one face.
    for (const x of [0, W / 2]) for (const y of [0, H / 2]) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y, W / 2, H / 2)
      ctx.clip()
      ctx.translate(x, y)
      desenharRosto(ctx, W / 2, H / 2, kit.info.uv, desenho)
      ctx.restore()
    }
  } else desenharRosto(ctx, W, H, kit.info.uv, desenho)
  const t = new THREE.CanvasTexture(tela)
  for (const k of ["flipY", "wrapS", "wrapT", "magFilter", "minFilter", "colorSpace"]) t[k] = mapa[k]
  t.needsUpdate = true
  peles.set(chave, t)
  return t
}

// --- free pieces (the recipe's `livre`) -------------------------------------------------------------------------------
// Each shape about 2 units across (radius 1), so `esc` is its half-size in metres on each axis.
function estrela(pontas = 5, dentro = 0.45) {
  const f = new THREE.Shape()
  for (let i = 0; i <= pontas * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / pontas, r = i % 2 ? dentro : 1
    if (i) f.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    else f.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  return f
}
function coracao() {
  const f = new THREE.Shape()
  f.moveTo(0, -1)
  f.bezierCurveTo(-0.35, -0.6, -1, -0.25, -1, 0.3)
  f.bezierCurveTo(-1, 0.85, -0.35, 1.05, 0, 0.55)
  f.bezierCurveTo(0.35, 1.05, 1, 0.85, 1, 0.3)
  f.bezierCurveTo(1, -0.25, 0.35, -0.6, 0, -1)
  return f
}
const extrudar = (forma) => {
  const g = new THREE.ExtrudeGeometry(forma, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3, curveSegments: 16 })
  g.translate(0, 0, -0.25)
  return g
}
/** A cone bent along +z as it rises (a horn, an ear's tip): `curva` how far its tip goes back. */
function curvado(curva, achata = 1) {
  const g = new THREE.ConeGeometry(1, 2, 20, 12)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) + 1) / 2
    p.setZ(i, p.getZ(i) * achata - curva * t * t)
  }
  g.computeVertexNormals()
  return g
}
const GEOMETRIAS = {
  esfera: () => new THREE.SphereGeometry(1, 24, 16),
  cubo: () => new THREE.BoxGeometry(2, 2, 2),
  cilindro: () => new THREE.CylinderGeometry(1, 1, 2, 24),
  cone: () => new THREE.ConeGeometry(1, 2, 24),
  capsula: () => new THREE.CapsuleGeometry(0.6, 0.8, 8, 16),
  toro: () => new THREE.TorusGeometry(0.8, 0.22, 12, 36),
  estrela: () => extrudar(estrela()),
  coracao: () => extrudar(coracao()),
  chifre: () => curvado(0.9),
  orelha: () => curvado(0.6, 0.3),
}
const geometrias = new Map()
const geometriaDe = (forma) => {
  if (!geometrias.has(forma)) geometrias.set(forma, GEOMETRIAS[forma]())
  return geometrias.get(forma)
}
// the left/right twin of a side bone, for a mirrored piece
const GEMEO = { E: "D", D: "E" }
const gemeoDe = (osso) => osso.replace(/[ED]$/, (l) => GEMEO[l])

/**
 * The free pieces on the skeleton at rest: each placed in the body's space (x to the character's left, y up, z
 * forward, in metres from its bone; rotation in degrees), then parented to the bone so it follows the moves.
 * `espelho` adds its twin across the middle (on the twin bone, for a side one).
 */
function porLivres(raiz, ossos, livre) {
  raiz.updateMatrixWorld(true)
  const inv = new THREE.Matrix4()
  for (const [i, l] of livre.entries()) {
    const vezes = l.espelho ? [1, -1] : [1]
    for (const lado of vezes) {
      const nome = lado < 0 && /[ED]$/.test(l.osso) ? gemeoDe(l.osso) : l.osso
      const osso = ossos.get(OSSOS_LIVRES[nome])
      if (!osso) continue
      const centro = osso.getWorldPosition(new THREE.Vector3())
      const pos = new THREE.Vector3(l.pos[0] * lado, l.pos[1], l.pos[2]).add(centro)
      const r = l.rot.map((g) => THREE.MathUtils.degToRad(g))
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1] * lado, r[2] * lado, "XYZ"))
      const esc = new THREE.Vector3(l.esc[0] * lado, l.esc[1], l.esc[2])
      const mundo = new THREE.Matrix4().compose(pos, q, esc)
      const malha = new THREE.Mesh(geometriaDe(l.forma), new THREE.MeshBasicMaterial({ color: cor(l.cor), name: "Livre" }))
      malha.name = `livre_${l.forma}`
      malha.userData.tipo = 0
      malha.userData.livre = i
      if (nome === "maoE" || nome === "maoD") malha.userData.naMao = true
      inv.copy(osso.matrixWorld).invert()
      new THREE.Matrix4().multiplyMatrices(inv, mundo).decompose(malha.position, malha.quaternion, malha.scale)
      osso.add(malha)
    }
  }
}

/**
 * The mannequin's skin where the light falls (the lit forehead), as the shader reads it (linear): personagem.js
 * recolours skin by `pele / pele_base`, so with this a recipe's hex is what shows there, not a paler one (the VRoid
 * texture is nearly white in its lit parts; measured from a render, 2026-12-10).
 */
const PELE_DO_MANEQUIM = [0.983, 0.956, 0.935]

/**
 * "Chibi marcado" (Luan, 2026-12-09, Codex's MANUAL.md: Leila and Neila's head 1.86× and body 0.84×): the mannequin's
 * head is baked at 1.7× (base.py's CHIBI), the rest of the head here, and the whole character a little shorter, so a
 * creator's character stands beside the made-to-measure ones on their scale.
 */
export const MARCADO = { cabeca: 1.86 / 1.7, geral: 0.84 }

/**
 * December's hat on the head at rest (`modelo`: personagem.js's chapeuDeNatal), fitted to what the recipe wears on its
 * head, so a shaved head and an afro both get one that sits: the skinned meshes' vertices (skin, hair, a cap) over
 * the neck are measured in the bind pose, the hair's top and, a little over half the head's width under it, the
 * head's cross-section (its 90th percentile across and deep, so a bun or a ponytail doesn't widen it). The hat's
 * brim (its model's ring of radius 1 at y = 0) goes there, a little wider than the hair, so the hair stays under it.
 * Parented to the head bone before the head's scale, so it grows with it.
 */
function porChapeu(raiz, ossos, modelo, pesos = null) {
  const cabeca = ossos.get("J_Bip_C_Head")
  // measured with the shape keys it's drawn with (a morphed skull, the Pássaro's, is another size than the base)
  const m = modelo && abaDoGorro(medirCabeca(raiz, ossos, undefined, pesos))
  if (!m) return
  const c = modelo.clone(true)
  const pos = new THREE.Vector3(m.cx, m.aba, m.zc)
  const esc = new THREE.Vector3(m.rx, (m.rx + m.rz) / 2 * 1.1, m.rz)
  const mundo = new THREE.Matrix4().compose(pos, new THREE.Quaternion(0, 1, 0, 0), esc)
  new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(cabeca.matrixWorld).invert(), mundo).decompose(c.position, c.quaternion, c.scale)
  c.traverse((o) => { if (o.isMesh) o.userData.tipo = 0 })
  // vivo.js's chapeuDaEpoca finds it by this (the Aula's detention puts another hat in its place)
  c.userData.chapeuDaEpoca = true
  cabeca.add(c)
}

/**
 * Where December's hat sits on a measured head (medirCabeca's), so it fits seen from behind too (Luan, 2026-12-13:
 * "vendo os personagens de trás… falhas como nos gorros de natal"): its centre and size from a band of the head 6 cm
 * deep around the brim, not the props' thin slice, which on a head of few points (the Pássaro's bald dome) caught its
 * front and missed the back of the skull, perching a small hat forward; and its brim down from the props' height until
 * the head is nearly as wide and deep as at its middle, so a tall dome wears it on the skull, not on the crown.
 */
function abaDoGorro(m) {
  if (!m) return null
  const { pts, cx, r, cy } = m
  const faixa = (y0, meia = 0.03) => {
    const xs = [], zs = []
    for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 1] - y0) < meia) { xs.push(pts[i]); zs.push(pts[i + 2]) }
    xs.sort((p, q) => p - q)
    zs.sort((p, q) => p - q)
    return { xs, zs }
  }
  const q = (a, f) => a[Math.min(a.length - 1, Math.max(0, Math.floor(a.length * f)))]
  const meiaLargura = (f) => Math.max(cx - q(f.xs, 0.05), q(f.xs, 0.95) - cx)
  const meiaFundo = (f) => (q(f.zs, 0.95) - q(f.zs, 0.05)) / 2
  const meio = faixa(cy + (m.topo - cy) * 0.45)
  if (meio.xs.length < 8) return m
  const largo = meiaLargura(meio), fundo = meiaFundo(meio)
  let aba = m.aba
  for (let y = m.aba; y > m.topo - r * 1.6; y -= 0.004) {
    const f = faixa(y)
    if (f.xs.length < 8) break
    aba = y
    if (meiaLargura(f) >= largo * 0.9 && meiaFundo(f) >= fundo * 0.85) break
  }
  const f = faixa(aba)
  if (f.xs.length < 8) return m
  const zc = (q(f.zs, 0.05) + q(f.zs, 0.95)) / 2
  return { ...m, aba, zc, rx: meiaLargura(f) * 1.1, rz: meiaFundo(f) * 1.1 }
}

/**
 * The head with its hair, measured at rest (the skinned meshes' points above the head bone; a rigid prop is none):
 * the dome's top (not a bun's or a spike's), its centre `cx`, `zc`, and its half width `rx` and depth `rz` at the
 * brim's height `aba`. The Christmas hat and the props on the head go by it; scripts/criador/aderecos.py measures
 * the characters the props came from with the same steps.
 */
function medirCabeca(raiz, ossos, so = () => true, pesos = null) {
  const cabeca = ossos.get("J_Bip_C_Head")
  if (!cabeca) return null
  raiz.updateMatrixWorld(true)
  const centro = cabeca.getWorldPosition(new THREE.Vector3())
  const pts = []
  const v = new THREE.Vector3()
  raiz.traverse((o) => {
    if (!o.isSkinnedMesh || !o.visible || !so(o)) return
    const pos = o.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      vertice(o, i, pesos, v)
      if (v.y > centro.y) pts.push(v.x, v.y, v.z)
    }
  })
  if (!pts.length) return null
  let topo = -Infinity
  for (let i = 1; i < pts.length; i += 3) if (Math.abs(pts[i - 1] - centro.x) < 0.04 && pts[i] > topo) topo = pts[i]
  if (topo === -Infinity) for (let i = 1; i < pts.length; i += 3) topo = Math.max(topo, pts[i])
  const faixa = (y0) => {
    const xs = [], zs = []
    for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 1] - y0) < 0.012) { xs.push(pts[i]); zs.push(pts[i + 2]) }
    return { xs, zs }
  }
  const p90 = (a) => { a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * 0.9))] }
  // the widest the head gets (its middle), then the brim a share of that under the top
  const meio = faixa(centro.y + (topo - centro.y) * 0.45)
  if (meio.xs.length < 8) return null
  const r = p90(meio.xs.map((x) => Math.abs(x - centro.x)))
  // the dome's top, not a bun's or a spike's: the highest slice still half the head wide
  for (let y = topo; y > centro.y + r * 0.5; y -= 0.005) {
    const f = faixa(y)
    if (f.xs.length >= 8 && p90(f.xs.map((x) => Math.abs(x - centro.x))) >= r * 0.5) { topo = y; break }
  }
  const aba = topo - r * 0.62
  const { xs, zs } = faixa(aba)
  if (xs.length < 8) return null
  zs.sort((a, b) => a - b)
  const zc = (zs[Math.floor(zs.length * 0.05)] + zs[Math.floor(zs.length * 0.95)]) / 2
  return { cx: centro.x, topo, aba, zc, rx: p90(xs.map((x) => Math.abs(x - centro.x))) * 1.12, rz: p90(zs.map((z) => Math.abs(z - zc))) * 1.12, pts, r, cy: centro.y }
}

/** The middle of the two irises and half the distance between them (glasses' socket), at rest, with `pesos`' shape keys. */
function medirOlhos(raiz, pesos = null) {
  raiz.updateMatrixWorld(true)
  const lados = [[0, 0, 0, 0], [0, 0, 0, 0]]
  const ys = []
  const v = new THREE.Vector3()
  raiz.traverse((o) => {
    if (!o.isSkinnedMesh || !(o.material?.name ?? "").includes("EyeIris")) return
    const pos = o.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      vertice(o, i, pesos, v)
      const l = lados[v.x > 0 ? 0 : 1]
      l[0] += v.x; l[1] += v.y; l[2] += v.z; l[3]++
      if (v.x > 0) ys.push(v.y)
    }
  })
  if (!lados[0][3] || !lados[1][3]) return null
  const [a, b] = lados.map(([x, y, z, n]) => new THREE.Vector3(x / n, y / n, z / n))
  // half an iris's height (the left one's, between its 5th and 95th percentile), as aderecos.py measures it
  ys.sort((p, q) => p - q)
  const sy = ys.length ? (ys[Math.floor(ys.length * 0.95)] - ys[Math.floor(ys.length * 0.05)]) / 2 : a.distanceTo(b) / 2
  return { meio: a.clone().add(b).multiplyScalar(0.5), s: a.distanceTo(b) / 2, sy }
}

/**
 * The hand `lado` ("L" or "R") closed round a handle, over every move: its fingers back to rest, the move's frame
 * (a clip that keys them sets them), then curled about their own z (the VRoid skeleton's fingers lie along x, the
 * palm down). Wraps the character's `tocar`, which every page calls each frame.
 */
const CURVA = [1.0, 1.15, 0.8]
// the wrist turned while it holds, about the hand's length: the idle's palm faces back, a held thing
// would point across the body; turned, the palm faces the thigh and the handle runs front to back
const GIRO_DO_PUNHO = Math.PI / 2
function segurar(copia, ossos, lado, giro = GIRO_DO_PUNHO) {
  const s = lado === "L" ? -1 : 1
  const eixo = new THREE.Vector3(0, 0, 1)
  const dedos = []
  for (const d of ["Index", "Middle", "Ring", "Little"])
    CURVA.forEach((a, k) => {
      const b = ossos.get(`J_Bip_${lado}_${d}${k + 1}`)
      if (b) dedos.push([b, b.quaternion.clone(), new THREE.Quaternion().setFromAxisAngle(eixo, s * a)])
    })
  // the hand's own length: towards its middle finger (the bones' rest axes aren't along the arm after the A pose)
  const mao = ossos.get(`J_Bip_${lado}_Hand`), medio = ossos.get(`J_Bip_${lado}_Middle1`)
  const torcer = mao && medio && giro ? new THREE.Quaternion().setFromAxisAngle(medio.position.clone().normalize(), s * giro) : null
  if (torcer) dedos.push([mao, mao.quaternion.clone(), torcer])
  const tocar = copia.tocar.bind(copia)
  copia.tocar = (...args) => {
    for (const [b, repouso] of dedos) b.quaternion.copy(repouso)
    tocar(...args)
    if (!maoLivre(args[0])) for (const [b, , q] of dedos) b.quaternion.multiply(q)
  }
  const polegar = fecharPolegar(ossos, lado)
  if (polegar) dedos.push(polegar)
  if (torcer && copia.tem?.("parado")) erguer(copia, ossos, lado, mao, torcer)
}

/**
 * The thumb over the closed fist: its first bone turned so the thumb points across the handle's top (medirPegada's
 * circle, the index's side), where a hand's thumb wraps it, instead of straight out to the side. Measured at rest,
 * as a turn in the bone's own frame, played over every move like the fingers' curl.
 */
function fecharPolegar(ossos, lado) {
  const t1 = ossos.get(`J_Bip_${lado}_Thumb1`), t3 = ossos.get(`J_Bip_${lado}_Thumb3`)
  if (!t1 || !t3) return null
  let raiz = t1
  while (raiz.parent) raiz = raiz.parent
  raiz.updateMatrixWorld(true)
  const pegada = medirPegada(raiz, ossos, lado)
  if (!pegada) return null
  const w = (o) => o.getWorldPosition(new THREE.Vector3())
  const fim = t3.children.find((c) => c.isBone)
  const base = w(t1), ponta = fim ? w(fim) : w(t3).sub(base).multiplyScalar(1.5).add(base)
  const x = new THREE.Vector3().setFromMatrixColumn(pegada.eixos, 0), y = new THREE.Vector3().setFromMatrixColumn(pegada.eixos, 1)
  const alvo = pegada.centro.clone().addScaledVector(y, pegada.raio * POLEGAR[0]).addScaledVector(x, -pegada.raio * POLEGAR[1])
  const giro = new THREE.Quaternion().setFromUnitVectors(ponta.sub(base).normalize(), alvo.sub(base).normalize())
  const q = t1.getWorldQuaternion(new THREE.Quaternion())
  return [t1, t1.quaternion.clone(), q.clone().invert().multiply(giro).multiply(q)]
}
// where the thumb's tip aims, in the grip circle's radii: up the handle (+y) and across it, away from the knuckle (-x)
const POLEGAR = [1.0, 1.0]

/**
 * The wrist bent so that what the hand holds stands up in the idle pose (`parado`'s first frame), leaning forward a
 * little (`INCLINACAO`): the grip's axis (medirPegada's +y, the handle) is fixed in the hand, so one rotation of the
 * hand, measured once, keeps it upright at rest and following the hand in every other move. Without it the handle
 * pointed 53° off the vertical, down and forward along the hanging arm.
 */
const INCLINACAO = 0.35
function erguer(copia, ossos, lado, mao, torcer) {
  let raiz = mao
  while (raiz.parent) raiz = raiz.parent
  raiz.updateMatrixWorld(true)
  const pegada = medirPegada(raiz, ossos, lado)
  if (!pegada) return
  const eixo = new THREE.Vector3().setFromMatrixColumn(pegada.eixos, 1)
  const qm = new THREE.Quaternion()
  // the handle in the hand's own frame (at rest, before any move)
  const local = eixo.applyQuaternion(mao.getWorldQuaternion(qm).invert())
  copia.tocar("parado", 0, 0)
  raiz.updateMatrixWorld(true)
  mao.getWorldQuaternion(qm)
  const agora = local.clone().applyQuaternion(qm)
  const alvo = new THREE.Vector3(0, 1, INCLINACAO).normalize()
  const noMundo = new THREE.Quaternion().setFromUnitVectors(agora, alvo)
  // the same turn in the hand's frame, after the twist (torcer is the one segurar applies every frame)
  torcer.multiply(qm.clone().invert().multiply(noMundo).multiply(qm))
}

/**
 * The hair pressed in under a hat that covers the head (`cobre`: a cap), which porAdereco put a little out from the
 * skull (`FOLGA_DO_CABELO`, of the top-to-eyes height): what of it is over the skull's rim (`cranio`, medirCabeca of
 * the skin alone) and outside an ellipsoid a little out from the skull is brought onto it, towards its middle; the
 * fringe under the rim stays. In the rest pose, on this character's own copy of the hair's geometry, before its
 * outline is made (finalizar).
 */
const FOLGA_DO_CABELO = 0.08
function apertarCabelo(cabelo, m) {
  if (!cabelo.length) return
  const F = 1 + FOLGA_DO_CABELO * 0.6
  const rx = (m.rx / 1.12) * F, rz = (m.rz / 1.12) * F, ry = (m.topo - m.aba) * F
  const v = new THREE.Vector3(), inv = new THREE.Matrix4()
  for (const o of cabelo) {
    if (!o.isMesh) continue
    o.updateMatrixWorld(true)
    inv.copy(o.matrixWorld).invert()
    o.geometry = o.geometry.clone()
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      const dy = v.y - m.aba
      if (dy <= 0) continue
      const dx = v.x - m.cx, dz = v.z - m.zc
      const d = Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2 + (dz / rz) ** 2)
      if (d <= 1) continue
      v.set(m.cx + dx / d, m.aba + dy / d, m.zc + dz / d).applyMatrix4(inv)
      p.setXYZ(i, v.x, v.y, v.z)
    }
    p.needsUpdate = true
    o.geometry.computeVertexNormals()
    o.geometry.computeBoundingSphere()
  }
}

/**
 * How far a head prop placed at `pos`, `esc` floats over the head (negative: how deep it sinks), down the head's middle
 * column: the prop's lowest point there against the head's highest (`pts`). Only the middle: a band or a cap's rim
 * wraps the head's sides, under its top, by design. A prop with nothing over the middle (a band, earrings) stays.
 * `assenta` lets it down by that, so a hat sits on any hair (the head the prop came from was another).
 */
function folgaSobre(c, pos, esc, pts, m) {
  const raio = Math.min(m.rx, m.rz) * 0.35
  const dentro = (x, z) => (x - m.cx) ** 2 + (z - m.zc) ** 2 < raio * raio
  let cabelo = -Infinity
  for (let i = 0; i < pts.length; i += 3) if (dentro(pts[i], pts[i + 2])) cabelo = Math.max(cabelo, pts[i + 1])
  let menor = Infinity
  const v = new THREE.Vector3()
  c.updateMatrixWorld(true)
  c.traverse((o) => {
    if (!o.isMesh) return
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).multiply(esc).add(pos)
      if (dentro(v.x, v.z)) menor = Math.min(menor, v.y)
    }
  })
  return Number.isFinite(menor) && cabelo > -Infinity ? menor - cabelo : 0
}

// --- the sockets: named points of the body, each with a frame measured on the recipe (scripts/criador/README.md) ------
/**
 * The points a prop hangs on (Roblox's attachments, Luan's 2026-12-10 plan: scripts/criador/PLANO-ADERECOS.md), each
 * with the bone that carries it. A point's frame, its origin, axes and measure, is measured on this recipe at rest
 * (`medirPonto`), and a prop's GLB is modelled in that frame (scripts/criador/adereco.py, on the mold that
 * `montarPreparada(…, { molde: true })` exports), so one model fits every body, head and hair with no number of its
 * own. E and D are the character's left and right (+x is its left); a D point is its E twin's mirror image (a frame
 * of negative determinant), so a prop modelled for one side fits the other.
 *
 *   topo     the skull (the skin alone): its top's middle; measure its half width, top-to-eyes, half depth (per axis:
 *            a cap's brim follows the head's section). Hats, caps, bands, tiaras: the hair is the prop's `cabelo`.
 *   rosto    the irises' middle; measure √(half their distance × half an iris's height), the same on all three axes
 *            (a lens stays round, the frame follows the eyes' size and spacing).
 *   orelhaE  the ear's outermost point; measure top-to-eyes, uniform. orelhaD its mirror.
 *   pescoco  the neck bone; measure half the shoulders' width, x and z times how much the sliders thicken the neck.
 *   costas   the back's surface (the clothes on it) at the upper chest's height; measure neck-to-hips, x times how
 *            much the sliders widen the trunk there (`alargar`; peito and cintura the same).
 *   peito    the chest's front surface (the clothes on it) at the upper chest's height; measure neck-to-hips, uniform.
 *   cintura  the front surface at the hips' height (a bag on a belt, a tail goes behind: its model says so); the same
 *            measure. Follows the hips.
 *   golaE    the top of the left shoulder (the clothes on it) over the arm's joint, following the chest (not the arm:
 *            a pet sitting there); measure the neck to the arm's joint, uniform. golaD its mirror.
 *   maoE     the closed hand's grip: the middle of the circle its middle finger curls round (`segurar`'s curl), +y the
 *            handle's axis towards the index, +x towards the knuckle; measure neck-to-hips, uniform (a chibi's hand is
 *            small, what it holds goes by the body). maoD its mirror.
 */
export const PONTOS = {
  topo: "J_Bip_C_Head", maxilar: "J_Bip_C_Head", rosto: "J_Bip_C_Head", orelhaE: "J_Bip_C_Head", orelhaD: "J_Bip_C_Head",
  pescoco: "J_Bip_C_UpperChest", costas: "J_Bip_C_UpperChest", maoE: "J_Bip_L_Hand", maoD: "J_Bip_R_Hand",
  peito: "J_Bip_C_UpperChest", cintura: "J_Bip_C_Hips", golaE: "J_Bip_C_UpperChest", golaD: "J_Bip_C_UpperChest",
}
const REFLEXO = new THREE.Matrix4().makeScale(-1, 1, 1)
const doCorpo = (o) => Boolean(o.geometry.attributes._regiao)
/** The skin alone, the body's and the head's (the scalp and the ears are the face's mesh): the skull's measure. */
const daPele = (o) => doCorpo(o) || (o.material?.name ?? "").includes("Face_00_SKIN")

const _alvo = new THREE.Vector3()
/** A vertex of a mesh at rest with the recipe's shape keys (`pesos`, by name) applied, in the world. */
function vertice(o, i, pesos, v) {
  v.fromBufferAttribute(o.geometry.attributes.position, i)
  const ma = o.geometry.morphAttributes?.position, dic = o.morphTargetDictionary
  if (ma && dic && pesos)
    for (const [k, w] of Object.entries(pesos)) {
      const j = dic[k]
      if (j === undefined || !w) continue
      if (o.geometry.morphTargetsRelative) v.addScaledVector(_alvo.fromBufferAttribute(ma[j], i), w)
      else v.lerp(_alvo.fromBufferAttribute(ma[j], i), w)
    }
  if (o.isSkinnedMesh) o.applyBoneTransform(i, v)
  return v.applyMatrix4(o.matrixWorld)
}

/**
 * Where a skinned mesh's vertex `i` is drawn at the bones' current pose, as the matrix of its geometry's point (its
 * weights' bones blended, the bind matrices): a part's mesh moved onto the mannequin keeps its own bind, so its
 * matrixWorld alone is off by it (about 5% on the hair). For a plain mesh, its matrixWorld.
 */
const _osso = new THREE.Matrix4()
function matrizDoVertice(o, i, m) {
  if (!o.isSkinnedMesh) return m.copy(o.matrixWorld)
  const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight
  const soma = new Array(16).fill(0)
  for (let k = 0; k < 4; k++) {
    const w = sw.getComponent(i, k)
    if (!w) continue
    const j = si.getComponent(i, k)
    _osso.multiplyMatrices(o.skeleton.bones[j].matrixWorld, o.skeleton.boneInverses[j])
    for (let e = 0; e < 16; e++) soma[e] += w * _osso.elements[e]
  }
  _osso.fromArray(soma)
  return m.multiplyMatrices(o.matrixWorld, o.bindMatrixInverse).multiply(_osso).multiply(o.bindMatrix)
}

/** The fingers of hand `lado` ("L"/"R") curled round a handle (segurar's curl), on the bones' current rotation. */
function curvarDedos(ossos, lado, dedos = ["Index", "Middle", "Ring", "Little"]) {
  const s = lado === "L" ? -1 : 1
  const eixo = new THREE.Vector3(0, 0, 1)
  const feitos = []
  for (const d of dedos)
    CURVA.forEach((a, k) => {
      const b = ossos.get(`J_Bip_${lado}_${d}${k + 1}`)
      if (!b) return
      feitos.push([b, b.quaternion.clone()])
      b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(eixo, s * a))
    })
  return () => { for (const [b, q] of feitos) b.quaternion.copy(q) }
}

/** The closed hand's grip frame (PONTOS' maoE/maoD), at rest. */
function medirPegada(raiz, ossos, lado) {
  const b = (n) => ossos.get(`J_Bip_${lado}_${n}`)
  const [m1, m2, m3, i1, l1] = ["Middle1", "Middle2", "Middle3", "Index1", "Little1"].map(b)
  if (![m1, m2, m3, i1, l1].every(Boolean)) return null
  const w = (o) => o.getWorldPosition(new THREE.Vector3())
  const desfazer = curvarDedos(ossos, lado, ["Middle"])
  raiz.updateMatrixWorld(true)
  const fim = m3.children.find((c) => c.isBone)
  const [a, p, q] = [w(m1), w(m2), fim ? w(fim) : w(m3)]
  desfazer()
  raiz.updateMatrixWorld(true)
  // the circle through the knuckle, the middle joint and the tip, curled: its centre is where the handle goes
  const ab = p.clone().sub(a), ac = q.clone().sub(a), n = new THREE.Vector3().crossVectors(ab, ac)
  if (n.lengthSq() < 1e-12) return null
  const centro = a.clone().add(new THREE.Vector3().crossVectors(n, ab).multiplyScalar(ac.lengthSq())
    .add(new THREE.Vector3().crossVectors(ac, n).multiplyScalar(ab.lengthSq())).divideScalar(2 * n.lengthSq()))
  const y = n.normalize()
  if (y.dot(w(i1).sub(w(l1))) < 0) y.negate()
  const x = a.clone().sub(centro)
  x.addScaledVector(y, -x.dot(y)).normalize()
  const z = new THREE.Vector3().crossVectors(x, y)
  if (lado === "R") z.negate()
  return { centro, eixos: new THREE.Matrix4().makeBasis(x, y, z), raio: a.distanceTo(centro) }
}

/**
 * The skull (the skin alone, `daPele`) over the eyes' height `oy`, at rest: its top's middle and its extents (the skin
 * has no spikes, so extremes, not medirCabeca's percentiles: the scalp's back is the body's sparse mesh). `rx`, `rz`
 * are its half width and depth, `zc` its depth's middle; `cranio` the same in medirCabeca's terms, for apertarCabelo.
 */
function medirCranio(raiz, ossos, oy) {
  const cabeca = ossos.get("J_Bip_C_Head")?.getWorldPosition(new THREE.Vector3())
  if (!cabeca) return null
  raiz.updateMatrixWorld(true)
  const v = new THREE.Vector3()
  let topo = -Infinity, rx = 0, z0 = Infinity, z1 = -Infinity
  raiz.traverse((o) => {
    if (!o.isSkinnedMesh || !daPele(o)) return
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      vertice(o, i, null, v)
      if (v.y < oy + 0.02) continue
      if (Math.abs(v.x - cabeca.x) < 0.04) topo = Math.max(topo, v.y)
      rx = Math.max(rx, Math.abs(v.x - cabeca.x))
      z0 = Math.min(z0, v.z)
      z1 = Math.max(z1, v.z)
    }
  })
  if (!(topo > oy) || !rx) return null
  const zc = (z0 + z1) / 2, rz = (z1 - z0) / 2
  return { cx: cabeca.x, topo, zc, rx, rz, cranio: { cx: cabeca.x, topo, aba: topo - rx * 0.62, zc, rx: rx * 1.12, rz: rz * 1.12 } }
}

/** The outermost point of the ear on side `s` (+1 the character's left), at rest. */
function medirOrelha(raiz, ossos, s, pesos) {
  const cabeca = ossos.get("J_Bip_C_Head")?.getWorldPosition(new THREE.Vector3())
  if (!cabeca) return null
  const pts = []
  const v = new THREE.Vector3()
  raiz.traverse((o) => {
    if (!o.isSkinnedMesh || !daPele(o)) return
    for (let i = 0; i < o.geometry.attributes.position.count; i++) {
      vertice(o, i, pesos, v)
      if (v.x * s > 0 && v.y > cabeca.y + 0.03 && v.y < cabeca.y + 0.17 && Math.abs(v.z - cabeca.z) < 0.08) pts.push(v.clone())
    }
  })
  if (!pts.length) return null
  const max = Math.max(...pts.map((p) => p.x * s))
  const ponta = pts.filter((p) => p.x * s > max - 0.012)
  return ponta.reduce((t, p) => t.add(p), new THREE.Vector3()).divideScalar(ponta.length)
}

/** The back's surface (skin and clothes) on the middle line at height `y`, at rest: its z, or null. */
function medirCostas(raiz, y, pesos, lado = -1) {
  let z = -lado * Infinity
  const v = new THREE.Vector3()
  raiz.traverse((o) => {
    if (!o.isSkinnedMesh || !o.visible || o.userData.slot === "cabelo") return
    for (let i = 0; i < o.geometry.attributes.position.count; i++) {
      vertice(o, i, pesos, v)
      if (Math.abs(v.x) < 0.03 && Math.abs(v.y - y) < 0.025) z = lado > 0 ? Math.max(z, v.z) : Math.min(z, v.z)
    }
  })
  return Number.isFinite(z) ? z : null
}
/**
 * How much wider the body is at height `y` in region `regiao` (comum.py's chains: 1 the neck, 2 the trunk) with the
 * recipe's sliders than without them, the skin alone: a prop modelled on the mold's body widens with a stronger or
 * fuller one (the bones, which the frames come from, don't change with the sliders).
 */
function alargar(raiz, y, regiao, pesos) {
  const v = new THREE.Vector3()
  const larg = (ps) => {
    let x = 0
    raiz.traverse((o) => {
      if (!o.isSkinnedMesh || !doCorpo(o)) return
      const r = o.geometry.attributes._regiao
      for (let i = 0; i < r.count; i++) {
        if (Math.round(r.getX(i)) !== regiao) continue
        vertice(o, i, ps, v)
        if (Math.abs(v.y - y) < 0.01) x = Math.max(x, Math.abs(v.x))
      }
    })
    return x
  }
  if (!pesos || !Object.values(pesos).some(Boolean)) return 1
  const a = larg(null), b = larg(pesos)
  return a > 0 && b > 0 ? Math.min(1.8, Math.max(1, b / a)) : 1
}
/** The body's top (the clothes on it, never the hair) over (x, z), under `teto` (the neck's: not the head): the
    shoulder's, for `golaE`. */
function medirOmbro(raiz, x, z, teto, pesos) {
  let y = -Infinity
  const v = new THREE.Vector3()
  raiz.traverse((o) => {
    if (!o.isSkinnedMesh || !o.visible || o.userData.slot === "cabelo") return
    for (let i = 0; i < o.geometry.attributes.position.count; i++) {
      vertice(o, i, pesos, v)
      if (v.y < teto && Math.abs(v.x - x) < 0.02 && Math.abs(v.z - z) < 0.04) y = Math.max(y, v.y)
    }
  })
  return Number.isFinite(y) ? y : null
}

/**
 * The points' frames of a recipe being built, measured once each as asked: `ponto(nome)` is its world matrix at rest
 * (origin, axes and measure, PONTOS), or null when this body can't give it.
 */
function medidor(raiz, ossos, pesos) {
  const feitos = new Map()
  const w = (n) => ossos.get(n)?.getWorldPosition(new THREE.Vector3())
  const olhoY = () => {
    const ys = ["J_Adj_L_FaceEye", "J_Adj_R_FaceEye"].map((n) => w(n)?.y)
    return ys.some((y) => y === undefined) ? null : (ys[0] + ys[1]) / 2
  }
  const tronco = () => (w("J_Bip_C_Neck")?.y ?? NaN) - (w("J_Bip_C_Hips")?.y ?? NaN)
  const c = {
    cranio: null,
    craneo: null,
    medir(nome) {
      raiz.updateMatrixWorld(true)
      const uniforme = (k) => new THREE.Vector3(k, k, k)
      if (nome === "topo") {
        const oy = olhoY(), m = oy === null ? null : (c.craneo ??= medirCranio(raiz, ossos, oy))
        if (!m) return null
        c.cranio = m.cranio
        return moldura(new THREE.Vector3(m.cx, m.topo, m.zc), null, new THREE.Vector3(m.rx, m.topo - oy, m.rz))
      }
      if (nome === "maxilar") {
        const oy = olhoY()
        const cranio = oy === null ? null : (c.craneo ??= medirCranio(raiz, ossos, oy))
        return cranio && moldura(w("J_Bip_C_Head"), null, uniforme(cranio.rx))
      }
      if (nome === "rosto") {
        const m = medirOlhos(raiz, pesos)
        return m && moldura(m.meio, null, uniforme(Math.sqrt(m.s * m.sy)))
      }
      if (nome === "orelhaE" || nome === "orelhaD") {
        const oy = olhoY(), m = oy === null ? null : (c.craneo ??= medirCranio(raiz, ossos, oy))
        const p = medirOrelha(raiz, ossos, nome === "orelhaE" ? 1 : -1, pesos)
        if (!m || !p) return null
        return moldura(p, nome === "orelhaD" ? REFLEXO : null, uniforme(m.topo - oy))
      }
      if (nome === "pescoco") {
        const p = w("J_Bip_C_Neck"), a = w("J_Bip_L_UpperArm"), b = w("J_Bip_R_UpperArm")
        if (!p || !a || !b) return null
        const k = a.distanceTo(b) / 2, r = alargar(raiz, p.y + 0.02, 1, pesos)   // round a thicker neck
        return moldura(p, null, new THREE.Vector3(k * r, k, k * r))
      }
      if (nome === "costas") {
        const p = w("J_Bip_C_UpperChest"), t = tronco()
        const z = p && medirCostas(raiz, p.y, pesos)
        if (z === null || !p || !(t > 0)) return null
        return moldura(new THREE.Vector3(0, p.y, z), null, new THREE.Vector3(t * alargar(raiz, p.y, 2, pesos), t, t))
      }
      if (nome === "peito" || nome === "cintura") {
        const p = w(nome === "peito" ? "J_Bip_C_UpperChest" : "J_Bip_C_Hips"), t = tronco()
        const z = p && medirCostas(raiz, p.y, pesos, 1)
        if (z === null || !p || !(t > 0)) return null
        return moldura(new THREE.Vector3(0, p.y, z), null, new THREE.Vector3(t * alargar(raiz, p.y, 2, pesos), t, t))
      }
      if (nome === "golaE" || nome === "golaD") {
        const s = nome === "golaE" ? 1 : -1, n = w("J_Bip_C_Neck"), b = w(s > 0 ? "J_Bip_L_UpperArm" : "J_Bip_R_UpperArm")
        if (!n || !b) return null
        // over the arm's joint (a chibi's shoulder is nearly flat from the neck to it), under the jaw
        const x = b.x, z = b.z, y = medirOmbro(raiz, x, z, n.y + Math.abs(b.x - n.x) * 0.3, pesos)
        return y === null ? null : moldura(new THREE.Vector3(x, y, z), s < 0 ? REFLEXO : null, uniforme(Math.abs(b.x - n.x)))
      }
      if (nome === "maoE" || nome === "maoD") {
        const g = medirPegada(raiz, ossos, nome === "maoE" ? "L" : "R"), t = tronco()
        return g && t > 0 ? moldura(g.centro, g.eixos, uniforme(t)) : null
      }
      return null
    },
    ponto(nome) {
      if (!feitos.has(nome)) feitos.set(nome, c.medir(nome))
      return feitos.get(nome)
    },
  }
  return c
}

/** A frame: origin, axes (a rotation or a reflection; null, the world's) and a measure per axis. */
function moldura(origem, eixos, medida) {
  const m = eixos ? eixos.clone() : new THREE.Matrix4()
  return m.scale(medida).setPosition(origem)
}

/**
 * How far a prop already at `mundo` floats over the hair (negative: how deep it sinks into it), wherever it's over the
 * head: in each column of the head's points (`m.pts`, medirCabeca with its hair), the prop's lowest point against the
 * hair's highest, the least of them. A crown open in the middle sits on its rim, a hat on its band.
 */
const CELULA = 0.008
function folgaNaCabeca(gltf, mundo, m) {
  // A flat base can have every vertex outside the crown. Intersect the head
  // samples with the faces above them, including the interior of a broad panel.
  const colunas = new Map()
  for (let i = 0; i < m.pts.length; i += 3) {
    const x = Math.floor(m.pts[i] / CELULA), z = Math.floor(m.pts[i + 2] / CELULA)
    const chave = x + "," + z
    if (!colunas.has(chave)) colunas.set(chave, [])
    colunas.get(chave).push(i)
  }
  let folga = Infinity
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return
    const M = new THREE.Matrix4().multiplyMatrices(mundo, o.matrixWorld)
    const pos = o.geometry.attributes.position, idx = o.geometry.index
    const vertices = Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(M))
    const vertice = (i) => vertices[idx ? idx.getX(i) : i]
    for (let i = 0; i < (idx?.count ?? pos.count); i += 3) {
      const a = vertice(i), b = vertice(i + 1), c = vertice(i + 2)
      const bx = b.x - a.x, bz = b.z - a.z, cx = c.x - a.x, cz = c.z - a.z
      const det = bx * cz - bz * cx
      if (Math.abs(det) < 1e-12) continue
      const x0 = Math.floor(Math.min(a.x, b.x, c.x) / CELULA), x1 = Math.floor(Math.max(a.x, b.x, c.x) / CELULA)
      const z0 = Math.floor(Math.min(a.z, b.z, c.z) / CELULA), z1 = Math.floor(Math.max(a.z, b.z, c.z) / CELULA)
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const pontos = colunas.get(x + "," + z)
        if (!pontos) continue
        for (const k of pontos) {
          const dx = m.pts[k] - a.x, dz = m.pts[k + 2] - a.z
          const u = (dx * cz - dz * cx) / det, v = (dz * bx - dx * bz) / det
          if (u < 0 || v < 0 || u + v > 1) continue
          const alturaDaFace = a.y + u * (b.y - a.y) + v * (c.y - a.y)
          folga = Math.min(folga, alturaDaFace - m.pts[k + 1])
        }
      }
    }
  })
  return Number.isFinite(folga) ? folga : 0
}

/**
 * The hair pressed in under a prop on `topo` that covers the head (`cabelo: "aperta"`, a cap, a beanie), by the prop's
 * own shape: in the point's frame (the skull is the unit sphere round (0, -1, 0)), for each direction round the head,
 * how far down the prop comes and how far out its dome's inside is; the hair over that height and outside it is
 * brought onto it (never inside the skull), towards the sphere's centre. In the rest pose, on this recipe's own copy
 * of the hair's geometry, before its outline is made (finalizar). `minimo` (the piece's `encaixe.minimo`): the nearest
 * the hair comes, over 1 for a hat that comes off, so what's left isn't the bare skull.
 */
const SETORES = 48
// how far inside the prop's inside the hair goes: room for the hair's outline, drawn out from it
const APERTO = 0.9
// how far under the prop's rim the press still pulls the hair in, fading (in the point's units: 1 = top to eyes)
const FAIXA = 0.55
function apertarNoAdereco(cabelo, gltf, mundo, minimo = 1) {
  if (!cabelo.length) return
  const setor = (x, z) => Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1 * SETORES) % SETORES
  const borda = new Array(SETORES).fill(Infinity), raio = new Array(SETORES).fill(Infinity)
  const v = new THREE.Vector3()
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      const k = setor(v.x, v.z), dy = v.y + 1
      borda[k] = Math.min(borda[k], v.y)
      // the dome's inside: what's over the skull's equator (a brim, low and far out, isn't the inside)
      if (dy > 0.25) raio[k] = Math.min(raio[k], Math.hypot(v.x, dy, v.z))
    }
  })
  // each sector with its neighbours' (a coarse dome has few points per sector, or none: its rim is continuous)
  const janela = (lista) => lista.map((_, k) => Math.min(...[-2, -1, 0, 1, 2].map((d) => lista[(k + d + SETORES) % SETORES])))
  const [bordaJ, raioJ] = [janela(borda), janela(raio)]
  borda.splice(0, SETORES, ...bordaJ)
  raio.splice(0, SETORES, ...raioJ)
  const inv = mundo.clone().invert(), m = new THREE.Matrix4()
  for (const o of cabelo) {
    if (!o.isMesh) continue
    o.updateMatrixWorld(true)
    o.geometry = o.geometry.clone()
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      matrizDoVertice(o, i, m)
      v.fromBufferAttribute(p, i).applyMatrix4(m).applyMatrix4(inv)
      const k = setor(v.x, v.z)
      if (!Number.isFinite(raio[k]) || !Number.isFinite(borda[k])) continue
      // under the rim the press fades out (FAIXA), so a big hair bulges out under it instead of a shelf
      const abaixo = borda[k] - v.y, t = abaixo <= 0 ? 1 : abaixo >= FAIXA ? 0 : (1 - abaixo / FAIXA) ** 2 * (1 + 2 * abaixo / FAIXA)
      if (!t) continue
      const dy = v.y + 1, r = Math.hypot(v.x, dy, v.z), alvo = Math.max(raio[k] * APERTO, minimo)
      if (r <= alvo) continue
      const f = 1 + (alvo / r - 1) * t
      v.set(v.x * f, dy * f - 1, v.z * f).applyMatrix4(mundo).applyMatrix4(m.invert())
      p.setXYZ(i, v.x, v.y, v.z)
    }
    p.needsUpdate = true
    o.geometry.computeVertexNormals()
    o.geometry.computeBoundingSphere()
  }
}

/** How deep a hat that sits on the hair (`cabelo: "pousa"`) goes into it, of the top-to-eyes measure: worn, not perched. */
const AFUNDA_NO_CABELO = 0.05

/**
 * A prop on its point (`encaixe: { ponto, cabelo, par }`, scripts/criador/adereco.py): its GLB is in the point's
 * frame, so it's put at this recipe's frame and parented to the point's bone (the head before its scale, so it grows
 * with it). `par` puts its mirror image on the D twin too (earrings). `cabelo` on the head: "pousa" lets it down onto
 * the hair under it (any hair, any height), "aperta" presses the hair over the skull's rim in under it (a cap: on
 * this recipe's own copy of the hair). Returns its meshes ([] when the point can't be measured).
 */
function porPonto(raiz, ossos, def, gltf, med, cabelo, naCabeca = []) {
  const e = def.encaixe
  const malhas = []
  const nomes = e.par && /E$/.test(e.ponto) ? [e.ponto, e.ponto.replace(/E$/, "D")] : [e.ponto]
  for (const nome of nomes) {
    const mundo = med.ponto(nome)
    const pai = ossos.get(PONTOS[nome])
    if (!mundo || !pai) continue
    const quadro = mundo.clone()
    if (nome === "topo" && e.cabelo === "pousa") {
      const m = medirCabeca(raiz, ossos)
      const alto = new THREE.Vector3().setFromMatrixColumn(mundo, 1).length()
      // and on the props already on the head (headphones over a cap: the head's slots come first, SLOTS)
      if (m && naCabeca.length) m.pts = [...m.pts, ...pontosDe(naCabeca)]
      if (m) quadro.premultiply(new THREE.Matrix4().makeTranslation(0, -folgaNaCabeca(gltf, mundo, m) - AFUNDA_NO_CABELO * alto, 0))
    }
    if (nome === "topo" && e.cabelo === "aperta") apertarNoAdereco(cabelo, gltf, mundo, e.minimo)
    const c = gltf.scene.clone(true)
    if (nome === "topo" && e.cabelo === "contorna") contornar(c, mundo, raiz, ossos, naCabeca)
    // the frame as a matrix, never decomposed: a measure that differs per axis under a turned bone is a shear, which
    // position, quaternion and scale can't hold
    c.matrix.multiplyMatrices(new THREE.Matrix4().copy(pai.matrixWorld).invert(), quadro)
    c.matrixAutoUpdate = false
    c.traverse((o) => {
      if (!o.isMesh) return
      // A sculpted facial feature shares the face outline group and its soft shading.
      o.userData.tipo = e.relevoFacial ? 2 : 0
      o.userData.adereco = def.id
      malhas.push(o)
    })
    pai.add(c)
  }
  return malhas
}

/**
 * A prop on `topo` that goes round the head and rests on the ears (`cabelo: "contorna"`: headphones), modelled on the
 * bald mannequin, fitted to this head's hair and to the props already on it, on this recipe's own copy of its
 * geometry:
 * - what is below the ears' top (`ORELHAS`, the cups and what hangs from them) moves out sideways, each side as one
 *   piece, by how much thicker the hair (or a prop) is than the skin there, so a cup sits on the hair over the ear;
 * - what is over the head (the band) is pushed out from the skull's middle, (0, -1, 0), to clear the hair and the
 *   props in its direction, by the most of them round it (`DIRECOES`);
 * - in between the two blend, so the band stays joined to the cups.
 * In the point's frame (the skull the unit sphere round (0, -1, 0)).
 */
const ORELHAS = [-0.75, -0.35]
const DIRECOES = [48, 16]
const FOLGA_DO_ARCO = 0.06
function contornar(c, mundo, raiz, ossos, naCabeca) {
  const todos = medirCabeca(raiz, ossos), pele = medirCabeca(raiz, ossos, daPele)
  if (!todos || !pele) return
  const inv = mundo.clone().invert(), v = new THREE.Vector3()
  const noPonto = (pts) => {
    const out = []
    for (let i = 0; i < pts.length; i += 3) out.push(v.set(pts[i], pts[i + 1], pts[i + 2]).applyMatrix4(inv).clone())
    return out
  }
  const cabeca = noPonto([...todos.pts, ...pontosDe(naCabeca)]), skin = noPonto(pele.pts)
  // the head's reach in each direction from the skull's middle
  const [NA, NE] = DIRECOES
  const dir = (x, y, z) => {
    const r = Math.hypot(x, y + 1, z)
    const a = Math.floor(((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * NA) % NA
    const e = Math.min(NE - 1, Math.floor(((Math.asin(Math.max(-1, Math.min(1, (y + 1) / (r || 1)))) / Math.PI) + 0.5) * NE))
    return [a, e, r]
  }
  const alcance = new Float32Array(NA * NE)
  for (const p of cabeca) {
    const [a, e, r] = dir(p.x, p.y, p.z)
    alcance[e * NA + a] = Math.max(alcance[e * NA + a], r)
  }
  // the most round each direction, then smoothed, so the band rounds over spikes instead of following each one
  const janela = (grade, da0, de0, juntar, ini) => {
    const out = new Float32Array(NA * NE)
    for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) {
      let m = ini, n = 0
      for (let de = -de0; de <= de0; de++) for (let da = -da0; da <= da0; da++) {
        const ee = e + de
        if (ee < 0 || ee >= NE) continue
        m = juntar(m, grade[ee * NA + ((a + da + NA) % NA)]); n++
      }
      out[e * NA + a] = juntar === Math.max ? m : m / n
    }
    return out
  }
  const suave = janela(janela(alcance, 1, 1, Math.max, 0), 3, 1, (x, y) => x + y, 0)
  const perto = (a, e) => suave[e * NA + a]
  // the meshes' vertices in the point's frame (the clone is still at its own origin)
  c.updateMatrixWorld(true)
  const malhas = []
  c.traverse((o) => { if (o.isMesh) malhas.push(o) })
  const peso = (y) => {
    const t = Math.max(0, Math.min(1, (y - ORELHAS[0]) / (ORELHAS[1] - ORELHAS[0])))
    return t * t * (3 - 2 * t)
  }
  // each side: how much thicker than the skin the head is at the ears, round the prop's low parts' depth
  const lado = {}
  for (const s of [-1, 1]) {
    let zs = 0, n = 0
    for (const o of malhas) {
      const p = o.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
        if (Math.sign(v.x) === s && v.y < ORELHAS[0]) { zs += v.z; n++ }
      }
    }
    if (!n) { lado[s] = 0; continue }
    const z = zs / n
    const largura = (pts) => pts.reduce((m, p) => (p.y > -1.3 && p.y < -0.8 && Math.abs(p.z - z) < 0.4 ? Math.max(m, s * p.x) : m), 0)
    lado[s] = Math.max(0, largura(cabeca) - largura(skin))
  }
  for (const o of malhas) {
    o.geometry = o.geometry.clone()
    const p = o.geometry.attributes.position, M = o.matrixWorld, Mi = M.clone().invert()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(M)
      const w = peso(v.y)
      const embaixo = new THREE.Vector3(v.x + Math.sign(v.x) * lado[Math.sign(v.x) || 1], v.y, v.z)
      const [a, e, r] = dir(v.x, v.y, v.z)
      const R = perto(a, e) + FOLGA_DO_ARCO
      const f = r > 1e-6 && r < R ? R / r : 1
      const encima = new THREE.Vector3(v.x * f, (v.y + 1) * f - 1, v.z * f)
      v.copy(embaixo).lerp(encima, w).applyMatrix4(Mi)
      p.setXYZ(i, v.x, v.y, v.z)
    }
    p.needsUpdate = true
    o.geometry.computeVertexNormals()
    o.geometry.computeBoundingSphere()
  }
}

/** Where meshes' vertices are now, as a flat [x, y, z, …] (a rigid prop's: no skin). */
function pontosDe(malhas) {
  const v = new THREE.Vector3(), pts = []
  for (const o of malhas) {
    o.updateWorldMatrix(true, false)
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      pts.push(v.x, v.y, v.z)
    }
  }
  return pts
}

/**
 * A prop (a part with an `encaixe`, scripts/criador/aderecos.py) on its socket: its model is stored in the measure of
 * the character it came from, so here it's put back in this recipe's measure and parented to the bone that carries
 * it (the head before its scale, so it grows with it). Returns its meshes, or [] when the socket can't be measured.
 */
function porAdereco(raiz, ossos, def, gltf, cabelo = []) {
  let pai, pos, esc
  let cranio = null
  if (def.encaixe === "cabeca") {
    // a hat that covers the head (`cobre`) goes by the skull (the mannequin's own skin), a little out from it, and
    // presses the hair in under it (apertarCabelo); the rest by the head with its hair
    cranio = def.cobre ? medirCabeca(raiz, ossos, (o) => Boolean(o.geometry.attributes._regiao)) : null
    const m = cranio ?? medirCabeca(raiz, ossos)
    if (!m) return []
    pai = ossos.get("J_Bip_C_Head")
    const olhos = ["J_Adj_L_FaceEye", "J_Adj_R_FaceEye"].map((n) => ossos.get(n)?.getWorldPosition(new THREE.Vector3()).y)
    if (olhos.some((y) => y === undefined)) return []
    const olhoY = (olhos[0] + olhos[1]) / 2
    const folga = cranio ? (m.topo - olhoY) * FOLGA_DO_CABELO : 0, larga = cranio ? 1 + FOLGA_DO_CABELO * 1.6 : 1
    pos = new THREE.Vector3(m.cx, m.topo + folga, m.zc)
    // from the top down to the eyes: a band on the brow, headphones on the ears, whatever the head's proportions
    esc = new THREE.Vector3(m.rx * larga, m.topo + folga - olhoY, m.rz * larga)
  } else if (def.encaixe === "rosto") {
    const m = medirOlhos(raiz)
    if (!m) return []
    pai = ossos.get("J_Bip_C_Head")
    pos = m.meio
    esc = new THREE.Vector3(m.s, m.sy, m.s)
  } else {
    pai = ossos.get(def.osso)
    const w = (n) => ossos.get(n)?.getWorldPosition(new THREE.Vector3())
    // what a hand holds goes by the body ("tronco": neck over hips; a chibi's hand is small), a scarf by the shoulders
    const [a, b] = def.medida === "tronco" ? [w("J_Bip_C_Neck"), w("J_Bip_C_Hips")] : [w("J_Bip_L_UpperArm"), w("J_Bip_R_UpperArm")]
    if (!pai || !a || !b) return []
    // what a hand holds: where the character held it (aderecos.py measured from its palm's middle) goes where this
    // hand's curled fingers close (segurar), most of the way to the middle finger's first joint
    const dedo = def.medida === "tronco" && w(def.osso.replace("Hand", "Middle1"))
    pos = pai.getWorldPosition(new THREE.Vector3())
    if (dedo) pos.lerp(dedo, 0.9)
    esc = new THREE.Vector3().setScalar(def.medida === "tronco" ? a.y - b.y : a.distanceTo(b))
  }
  if (!pai) return []
  const c = gltf.scene.clone(true)
  if (def.encaixe === "cabeca" && def.assenta) {
    const m = medirCabeca(raiz, ossos)
    // down onto the hair, and into it by `afunda` (in the top-to-eyes measure: a hat worn, not perched)
    pos.y -= folgaSobre(c, pos, esc, m.pts, m) + 0.004 + (def.afunda ?? 0) * esc.y
  }
  if (cranio) apertarCabelo(cabelo, cranio)
  const mundo = new THREE.Matrix4().compose(pos, new THREE.Quaternion(), esc)
  new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(pai.matrixWorld).invert(), mundo).decompose(c.position, c.quaternion, c.scale)
  const malhas = []
  c.traverse((o) => {
    if (!o.isMesh) return
    o.userData.tipo = 0
    o.userData.adereco = def.id
    malhas.push(o)
  })
  pai.add(c)
  return malhas
}

/**
 * The mold props are modelled on (scripts/criador/molde.py): the body as built so far, at rest with its shape keys and
 * both hands closed as `segurar` closes them, baked into plain meshes ("corpo", "<slot>:<mesh>" for the parts), and an
 * empty per point in its frame ("ponto:<nome>", PONTOS), so its scale is the point's measure. With `pontos`, each
 * frame as a matrix (column-major, three.js's toArray).
 */
function moldar(raiz, ossos, med) {
  const pontos = {}
  for (const nome of Object.keys(PONTOS)) {
    const m = med.ponto(nome)
    if (m) pontos[nome] = m
  }
  const desfazer = ["L", "R"].map((l) => curvarDedos(ossos, l))
  raiz.updateMatrixWorld(true)
  const cena = new THREE.Group()
  const v = new THREE.Vector3()
  const CORES = { corpo: 0xe9b48a, cabelo: 0x3b2a20 }
  raiz.traverse((o) => {
    if (!o.isMesh || !o.visible) return
    const p = o.geometry.attributes.position
    const xyz = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld)
      v.toArray(xyz, i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(xyz, 3))
    if (o.geometry.index) g.setIndex(o.geometry.index.clone())
    g.computeVertexNormals()
    const tipo = o.userData.slot ?? (doCorpo(o) ? "corpo" : "rosto")
    const malha = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: CORES[tipo] ?? (tipo === "rosto" ? 0x222233 : 0x8a90a0) }))
    malha.name = `${tipo}:${o.name}`
    cena.add(malha)
  })
  for (const f of desfazer) f()
  raiz.updateMatrixWorld(true)
  for (const [nome, m] of Object.entries(pontos)) {
    const e = new THREE.Object3D()
    e.name = `ponto:${nome}`
    m.decompose(e.position, e.quaternion, e.scale)
    cena.add(e)
  }
  return { cena, pontos: Object.fromEntries(Object.entries(pontos).map(([k, m]) => [k, m.toArray()])) }
}

// A closed shell fits the scalp. Keep the wearer's hair in K1 without
// downloading it or letting it change the fit of the shell.
function pecasVisiveis(kit, r) {
  const partes = Object.entries(semConflitos(r.pecas, kit.porId).pecas)
  return partes.some(([, p]) => kit.catalogo.mascaras?.[p.id]?.cobreCabelo)
    ? partes.filter(([slot]) => slot !== "cabelo")
    : partes
}

/** A recipe's parts loaded (and the recipe made whole), so `montarPreparada` builds it at once, as often as asked. */
export async function prepararReceita(kit, receitaCrua) {
  const r = normalizar(receitaCrua, kit.catalogo)
  const ids = pecasVisiveis(kit, r).map(([, p]) => p.id)
  for (const [acao, usos] of Object.entries(instrumentosDe))
    if (kit.acoesPublicas[acao]) ids.push(...Object.values(usos))
  if (kit.acoesPublicas.erguer_taca) ids.push("taca")
  const gltfs = new Map(await Promise.all([...new Set(ids)].map(async (id) => [id, await kit.peca(id)])))
  return { r, gltfs }
}

/** The recipe built, ready to draw (personagem.js's montar's API); a part the catalogue lacks is left out. */
export async function montarReceita(kit, receitaCrua) {
  return montarPreparada(kit, await prepararReceita(kit, receitaCrua))
}

/**
 * A prepared recipe (prepararReceita) built, synchronously; `cor`, when given, is the shirt's main colour; `chapeu`,
 * December's hat model (personagem.js's chapeuDeNatal). `molde`: instead, the mold props are modelled on (moldar).
 */
/** A left hand's part (`mao`) as the right hand holds it (`mao2`): the mirrored point, maoD (or the right hand's bone). */
function naOutraMao(def) {
  if (!def) return def
  if (def.encaixe?.ponto === "maoE") return { ...def, encaixe: { ...def.encaixe, ponto: "maoD" } }
  if (def.osso === "J_Bip_L_Hand") return { ...def, osso: "J_Bip_R_Hand" }
  return def
}
/** Widen the stance at the joints and shorten the legs along their long axes.
 * Offsets are in body space at rest, then expressed in each bone parent's frame.
 * Only the hips translate in our clips, so the stance survives every animation.
 */
function proporcoesDoCorpo(raiz, ossos) {
  raiz.updateMatrixWorld(true)
  const ajustes = []
  const raizDoRig = ossos.get("J_Bip_C_Hips").parent
  const repouso = raizDoRig.position.y
  const alturaPerna = ossos.get("J_Bip_L_UpperLeg").getWorldPosition(new THREE.Vector3()).y
  for (const [lado, sinal] of [["L", 1], ["R", -1]]) {
    for (const membro of ["UpperArm", "UpperLeg"]) {
      const osso = ossos.get(`J_Bip_${lado}_${membro}`)
      const q = osso.parent.getWorldQuaternion(new THREE.Quaternion())
      const lateral = new THREE.Vector3(sinal, 0, 0).applyQuaternion(q.invert())
      ajustes.push({ osso, membro, lateral, origem: osso.position.clone(), escala: osso.scale.y })
    }
  }
  return (corpo) => {
    const reducao = 0.30 * corpo.compacto
    raizDoRig.position.y = repouso - alturaPerna * reducao
    for (const { osso, membro, lateral, origem, escala } of ajustes) {
      const braco = membro === "UpperArm"
      const largura = braco ? 0.029 * corpo.forte + 0.054 * corpo.barriga : 0.023 * corpo.quadril + 0.028 * corpo.pernas
      osso.position.copy(origem).addScaledVector(lateral, largura)
      if (!braco) osso.scale.y = escala * (1 - reducao)
    }
  }
}

export function montarPreparada(kit, { r, gltfs }, { cor, chapeu = null, molde = false } = {}) {
  const raiz = clonarEsqueleto(kit.base.scene)
  const ossos = new Map()
  raiz.traverse((o) => { if (o.isBone) ossos.set(o.name, o) })
  const escolhidas = pecasVisiveis(kit, r)
    .map(([slot, p]) => ({ slot, ...p, def: slot === "mao2" ? naOutraMao(kit.porId.get(p.id)) : kit.porId.get(p.id) })).filter((p) => p.def)
  if (/^#[0-9a-f]{6}$/i.test(cor ?? "")) {
    const cima = escolhidas.find((p) => p.slot === "cima")
    if (cima) cima.cores = [cor, ...cima.cores.slice(1)]
  }
  const malhasDe = new Map()
  // the garments first, then the props: those on the head measure it with its hair
  for (const p of escolhidas) {
    const g = gltfs.get(p.id)
    if (!g || p.def.encaixe) continue
    const malhas = vestirPeca(raiz, g, ossos)
    for (const o of malhas) o.userData.slot = p.slot
    malhasDe.set(p, malhas)
  }
  // the face's options and the sliders' shape keys, which the points are measured with (bigger eyes, a fuller chest)
  const rosto = opcoesDoRosto(kit, r.rosto)
  const base = {
    corpo_feminino: r.corpo.feminino, corpo_forte: r.corpo.forte, corpo_cheinho: r.corpo.cheinho,
    corpo_barriga: r.corpo.barriga, corpo_quadril: r.corpo.quadril, corpo_pernas: r.corpo.pernas,
    rosto_olhos: r.rosto.olhosTam, rosto_nariz: r.rosto.narizTam, rosto_queixo: r.rosto.queixo, rosto_bochecha: r.rosto.bochecha,
  }
  for (const [k, w] of Object.entries(rosto.morfos)) base[k] = (base[k] ?? 0) + w
  const med = medidor(raiz, ossos, base)
  // the mold measures every point now, before the materials are made (the irises are found by theirs)
  if (molde) for (const nome of Object.keys(PONTOS)) med.ponto(nome)
  const cabelo = [...malhasDe].find(([p]) => p.slot === "cabelo")?.[1] ?? []
  const naCabeca = []
  for (const p of escolhidas) {
    const g = gltfs.get(p.id)
    if (!g || !p.def.encaixe) continue
    const malhas = typeof p.def.encaixe === "object" ? porPonto(raiz, ossos, p.def, g, med, cabelo, naCabeca) : porAdereco(raiz, ossos, p.def, g, cabelo)
    malhasDe.set(p, malhas)
    if (p.def.encaixe === "cabeca" || PONTOS[p.def.encaixe?.ponto] === "J_Bip_C_Head") naCabeca.push(...malhas)
    // what a hand holds: a scene where they sit or lie leaves it out (vivo.js)
    if (/^mao[ED]$/.test(p.def.encaixe?.ponto ?? "") || /^J_Bip_[LR]_Hand$/.test(p.def.osso ?? "")) for (const m of malhas) m.traverse((o) => { o.userData.naMao = true })
  }
  const instrumentos = !molde && instrumentosDoAtor(raiz, ossos, med, PONTOS, escolhidas, malhasDe, gltfs, pintar)
  if (r.livre.length) porLivres(raiz, ossos, r.livre)
  // December's hat, unless a hat of theirs is already there
  if (chapeu && !r.pecas.chapeu && r.gorroAutomatico !== false) porChapeu(raiz, ossos, chapeu, base)
  // skin under the clothes
  const esconde = { value: esconderPor(escolhidas.map((p) => p.def)) }
  raiz.traverse((o) => { if (o.isMesh && o.geometry.attributes._regiao) o.userData.esconde = esconde })
  const cfg = { pele: r.pele, pele_base: PELE_DO_MANEQUIM, olhos: r.rosto.corOlhos, sobrancelha: r.rosto.corSobrancelha, altura: r.corpo.altura * MARCADO.geral }
  const coresDe = new Map()
  for (const [p, malhas] of malhasDe) for (const o of malhas) coresDe.set(o, p)
  // the face: hidden layers, strokes on the skin
  raiz.traverse((o) => {
    if (o.isMesh && rosto.ocultar.some((n) => (o.material?.name ?? "").includes(n))) o.visible = false
  })
  const pintado = pintar(raiz, cfg, (nome, mapa, fator, o) => {
    // Tint the eye surface itself so a luminous iris follows blinks and changes of expression.
    if (rosto.luminosa && /EyeWhite|EyeIris/.test(nome)) {
      o.userData.tipo = 3
      if (nome.includes("EyeIris")) return { mapa: null, fator: fator.multiplyScalar(0.66) }
      return { mapa, fator: fator.multiplyScalar(0.43) }
    }
    if (nome.includes("Face_00_SKIN") && mapa?.image && rosto.desenho.length && kit.info.uv)
      return { mapa: peleDesenhada(kit, mapa, rosto.desenho), fator }
    if (nome.includes("Body_00_SKIN") && mapa?.image && rosto.corpo.length && kit.info.uv)
      return { mapa: peleDesenhada(kit, mapa, rosto.corpo, true), fator }
    const p = coresDe.get(o)
    if (!p) return { mapa, fator }
    if (/^T[1-3]\b/.test(nome)) o.userData.recor = { slot: p.slot, nome }
    return { mapa, fator: corDaPeca(nome, p.cores) ?? fator }
  })
  for (const o of pintado.morfos) {
    for (const [k, v] of Object.entries(base)) {
      const i = o.morphTargetDictionary[k]
      if (i !== undefined) o.morphTargetInfluences[i] = v
    }
  }
  // the mold the props are modelled on (scripts/criador/molde.py): this body at rest, its points' frames
  if (molde) return moldar(raiz, ossos, med)
  // proportions: the head around the mannequin's chibi one, the whole body's height (finalizar)
  const cabeca = ossos.get("J_Bip_C_Head")
  if (cabeca) cabeca.scale.setScalar(r.corpo.cabeca * MARCADO.cabeca)
  const proporcoes = proporcoesDoCorpo(raiz, ossos)
  proporcoes(r.corpo)
  const copia = finalizar(raiz, cfg, kit.acoes, pintado, { base })
  // a hand that holds a prop closes round it, over whatever move plays (an open grip, `aberta`, doesn't)
  const maos = new Map()
  for (const p of escolhidas) {
    const e = p.def.encaixe
    if (e === "osso" && /^J_Bip_[LR]_Hand$/.test(p.def.osso ?? "")) maos.set(p.def.osso[6], 0)
    else if (/^mao[ED]$/.test(e?.ponto ?? "") && p.def.pegada !== "aberta") maos.set(e.ponto === "maoE" ? "L" : "R", GIRO_DO_PUNHO)
  }
  for (const [lado, giro] of maos) segurar(copia, ossos, lado, giro)
  copia.instrumentos = instrumentos
  instalarEmotes(copia, raiz, ossos, gltfs.get("taca")?.scene, pintar)
  instalarAssinaturas(copia, raiz, ossos)
  // framed by its own landmarks (personagem.js's enquadrar): the sliders move the head and the waist
  copia.porMarcos = true
  copia.receita = r
  copia.recolorir = (nova, o = {}) => recolorir(raiz, normalizar(nova, kit.catalogo), o)
  /**
   * The sliders (and the colours) of a recipe of the same parts and face options (receita.js's soAjustes) in place:
   * the morph weights under the expressions, the head's and the body's scale; the framing follows the height only
   * (montar again for the rest: the editor's stage does once the slider stops).
   */
  copia.ajustar = (crua, o = {}) => {
    const n = normalizar(crua, kit.catalogo)
    proporcoes(n.corpo)
    recolorir(raiz, n, o)
    const morfos = opcoesDoRosto(kit, n.rosto).morfos
    Object.assign(base, {
      corpo_feminino: n.corpo.feminino, corpo_forte: n.corpo.forte, corpo_cheinho: n.corpo.cheinho,
      corpo_barriga: n.corpo.barriga, corpo_quadril: n.corpo.quadril, corpo_pernas: n.corpo.pernas,
      rosto_olhos: n.rosto.olhosTam, rosto_nariz: n.rosto.narizTam, rosto_queixo: n.rosto.queixo, rosto_bochecha: n.rosto.bochecha,
    })
    for (const [k, w] of Object.entries(morfos)) base[k] = (base[k] ?? 0) + w
    if (cabeca) cabeca.scale.setScalar(n.corpo.cabeca * MARCADO.cabeca)
    const k = n.corpo.altura / copia.receita.corpo.altura
    if (Math.abs(k - 1) > 1e-6) {
      raiz.scale.setScalar(ALTURA_BASE * n.corpo.altura * MARCADO.geral)
      const olhoA = ALTURA_BASE * 1.6
      copia.dy = (copia.dy + olhoA) * k - olhoA
      copia.topo *= k
      for (const m of Object.keys(copia.marcos)) if (copia.marcos[m] != null) copia.marcos[m] *= k
    }
    copia.receita = n
  }
  return copia
}

/**
 * A built recipe's colours changed in place, uniforms only (no rebuild): what the editor does while a colour picker
 * is dragged, since each rebuild takes a few hundred ms. Only for a recipe of the same shape (receita.js's
 * mesmaForma): the same parts, face and sliders, only the colours differ. `cor` as montarPreparada's.
 */
function recolorir(raiz, r, { cor: camisa } = {}) {
  const pele = r.pele ? cor(r.pele) : null
  const coresDe = (slot) => {
    const cores = r.pecas[slot]?.cores
    return slot === "cima" && /^#[0-9a-f]{6}$/i.test(camisa ?? "") && cores ? [camisa, ...cores.slice(1)] : cores
  }
  raiz.traverse((o) => {
    if (!o.isMesh) return
    for (const m of new Set([o.material, o.userData.cor])) {
      const u = m?.uniforms
      if (!u) continue
      const tipo = u.uTipo?.value
      if (pele && u.uPeleNova) u.uPeleNova.value.copy(pele)
      if (tipo === 3) u.uCor.value.copy(cor(r.rosto.corOlhos))
      else if (tipo === 4) u.uCor.value.copy(cor(r.rosto.corSobrancelha))
      const nova = o.userData.recor ? corDaPeca(o.userData.recor.nome, coresDe(o.userData.recor.slot))
        : o.userData.livre !== undefined && r.livre[o.userData.livre] ? cor(r.livre[o.userData.livre].cor) : null
      if (nova && u.uFator) u.uFator.value.copy(nova)
    }
  })
}
