/**
 * The character creator's recipe: what a character made in the creator is, as data. Pure (no three.js), shared by
 * the site, every OBS screen, the profile API (infra/perfil links it) and the scripts.
 *
 *   { v: 1,
 *     pele: "#rrggbb",
 *     corpo: { feminino, forte, cheinho: 0…1, altura: 0.9…1.1, barriga, quadril, pernas: 0…1, compacto: 0…2.4, cabeca: 1 (fixed chibi proportion) },
 *     rosto: { olhos, iris, sobrancelha, cilios, nariz, boca: a layer's id (the catalogue's `rosto`), marcas: [ids],
 *              corOlhos, corSobrancelha: "#rrggbb", olhosTam, narizTam, queixo, bochecha: -1…1 },
 *     pecas: { <slot>: { id, cores: ["#rrggbb", …] } },   one part per slot (SLOTS)
 *     livre: [{ forma, osso, pos: [x, y, z], rot: [x, y, z] (degrees), esc: [x, y, z], cor, espelho }] }
 *
 * A recipe travels as a code, "K1:" + base64url of its JSON, and is saved in the profile as `aparencia.receita`.
 * Whoever has none is drawn as their default, `receitaPadrao(login)`: the plain style, drawn from the login, the same
 * on every screen and never written anywhere.
 */
export const VERSAO = 1
// The files of a published kit keep their names and are cached for a day.
export const urlDoKit = (pasta, arquivo) => {
  if (arquivo === "catalogo.json") return `${pasta}/${arquivo}?kit=20270101-vigia`
  if (arquivo === "miniaturas/base-patrick-estrela.webp") return `${pasta}/${arquivo}?kit=20270101-estrela`
  const mudou = arquivo.startsWith("miniaturas/base-") ||
    arquivo === "pecas/cabelo-penteado-em-v.glb" || arquivo === "miniaturas/cabelo-cabelo-penteado-em-v.webp"
  return `${pasta}/${arquivo}?kit=${mudou ? "20261218-chibi" : arquivo === "movimentos.glb" ? "20270101-gestos" : "20261213-rlcs"}`
}
/** The mannequin's chains (scripts/criador/comum.py), in its order: a part covers stretches of them. */
export const CADEIAS = ["cabeca", "pescoco", "tronco", "braco", "perna"]
/**
 * Where parts go: one each. Ids never change (saved K1s name them); a new one goes at the end (semConflitos's order).
 * `mao2` is the other hand (the right): it takes the parts of `mao` (the left), on the mirrored point (`cabeNoSlot`).
 */
export const SLOTS = ["cabelo", "cima", "baixo", "pes", "chapeu", "oculos", "orelhas", "pescoco", "costas", "mao", "mao2", "peito", "cintura", "ombro", "face", "brincos"]
/** The slots of props (adereços: rigid pieces a point holds, scripts/criador/adereco.py), the rest are dressed. */
export const SLOTS_DE_ADERECO = ["chapeu", "oculos", "orelhas", "pescoco", "costas", "mao", "mao2", "peito", "cintura", "ombro", "face", "brincos"]
/** The slot whose parts another slot takes too: the right hand holds what the left does. */
export const SLOT_DAS_PECAS = { mao2: "mao" }
/** Whether a catalogue part (`def`) may be worn in `slot`. */
export const cabeNoSlot = (def, slot) => !!def && (def.slot === slot || SLOT_DAS_PECAS[slot] === def.slot)
export const CAMADAS_DO_ROSTO = ["olhos", "iris", "sobrancelha", "cilios", "nariz", "boca"]
export const LIVRE_MAX = 12
export const FORMAS = ["esfera", "cubo", "cilindro", "cone", "capsula", "toro", "estrela", "coracao", "chifre", "orelha"]
/** The bones a free piece may follow, as the editor names them. */
export const OSSOS_LIVRES = {
  cabeca: "J_Bip_C_Head", pescoco: "J_Bip_C_Neck", peito: "J_Bip_C_UpperChest", barriga: "J_Bip_C_Spine", quadril: "J_Bip_C_Hips",
  bracoE: "J_Bip_L_UpperArm", antebracoE: "J_Bip_L_LowerArm", maoE: "J_Bip_L_Hand",
  bracoD: "J_Bip_R_UpperArm", antebracoD: "J_Bip_R_LowerArm", maoD: "J_Bip_R_Hand",
  coxaE: "J_Bip_L_UpperLeg", canelaE: "J_Bip_L_LowerLeg", peE: "J_Bip_L_Foot",
  coxaD: "J_Bip_R_UpperLeg", canelaD: "J_Bip_R_LowerLeg", peD: "J_Bip_R_Foot",
}
export const FAIXAS = {
  corpo: { feminino: [0, 1], forte: [0, 1], cheinho: [0, 1], altura: [0.9, 1.1], cabeca: [1, 1], barriga: [0, 1], quadril: [0, 1], pernas: [0, 1], compacto: [0, 2.4] },
  rosto: { olhosTam: [-1, 1], narizTam: [-1, 1], queixo: [-1, 1], bochecha: [-1, 1] },
}
export const PADRAO = {
  v: VERSAO,
  pele: "#f2c9a8",
  corpo: { feminino: 0, forte: 0, cheinho: 0, altura: 1, cabeca: 1, barriga: 0, quadril: 0, pernas: 0, compacto: 0 },
  rosto: { olhos: "redondo", iris: "simples", sobrancelha: "reta", cilios: "nenhum", nariz: "ponto", boca: "sorriso", marcas: [],
    corOlhos: "#5b3a24", corSobrancelha: "#3b2a20", olhosTam: 0, narizTam: 0, queixo: 0, bochecha: 0 },
  pecas: {},
  livre: [],
}

const HEX = /^#[0-9a-f]{6}$/i
const ID = /^[a-z0-9-]{1,32}$/
const num = (x, [a, b], padrao) => (typeof x === "number" && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : padrao)
const hex = (x, padrao) => (typeof x === "string" && HEX.test(x) ? x.toLowerCase() : padrao)
const r3 = (x) => Math.round(x * 1000) / 1000

// Existing K1 codes carry a snapshot, not a preset id. Upgrade a matching snapshot
// only with the catalogue in hand. A mix keeps the person's choices and fills the
// empty clothing slots left by an obsolete suit. Never change the saved object.
function atualizarVisual(r, catalogo) {
  if (!catalogo?.anteriores || !r.pecas) return r
  const cima = r.pecas.cima?.id
  for (const [id, antiga] of Object.entries(catalogo.anteriores)) {
    if (cima !== antiga.pecas.cima?.id) continue
    if (!cima?.startsWith("traje-de-") && (r.pele !== antiga.pele ||
      r.pecas.chapeu?.id !== antiga.pecas.chapeu?.id)) continue
    const nova = catalogo.bases.find(b => b.id === id)?.receita
    if (!nova) continue
    if (codigoDe(r) === codigoDe(antiga)) return nova
    if (!cima?.startsWith("traje-de-")) continue
    const pecas = { ...nova.pecas, ...r.pecas, cima: nova.pecas.cima }
    if (pecas.chapeu?.id === antiga.pecas.chapeu.id) delete pecas.chapeu
    return { ...r, pecas }
  }
  return r
}

/**
 * Any recipe made whole and safe: every field in range, unknown keys dropped. With a catalogue (the kit's
 * catalogo.json), parts and face layers it doesn't have are dropped too (their slot left empty, the layer the
 * default's), a part in a slot it can't go in as well (cabeNoSlot).
 */
export function normalizar(r, catalogo = null) {
  const e = r && typeof r === "object" ? atualizarVisual(r, catalogo) : {}
  const pecasDe = catalogo ? new Map((catalogo.pecas ?? []).map((p) => [p.id, p])) : null
  const rostoDe = catalogo?.rosto ?? null
  const corpo = {}
  for (const [k, f] of Object.entries(FAIXAS.corpo)) corpo[k] = r3(num(e.corpo?.[k], f, PADRAO.corpo[k]))
  const ro = e.rosto ?? {}
  const rosto = {}
  for (const k of CAMADAS_DO_ROSTO) {
    const v = typeof ro[k] === "string" && ID.test(ro[k]) ? ro[k] : PADRAO.rosto[k]
    rosto[k] = !rostoDe || (rostoDe[k] ?? []).some((c) => c.id === v) ? v : PADRAO.rosto[k]
  }
  rosto.marcas = (Array.isArray(ro.marcas) ? ro.marcas : []).filter((m) => typeof m === "string" && ID.test(m)
    && (!rostoDe || (rostoDe.marcas ?? []).some((c) => c.id === m))).slice(0, 4)
  rosto.corOlhos = hex(ro.corOlhos, PADRAO.rosto.corOlhos)
  rosto.corSobrancelha = hex(ro.corSobrancelha, PADRAO.rosto.corSobrancelha)
  for (const [k, f] of Object.entries(FAIXAS.rosto)) rosto[k] = r3(num(ro[k], f, 0))
  const pecas = {}
  for (const slot of SLOTS) {
    const p = e.pecas?.[slot]
    if (!p || typeof p.id !== "string" || !ID.test(p.id)) continue
    const def = pecasDe?.get(p.id)
    if (pecasDe && !cabeNoSlot(def, slot)) continue
    const cores = (Array.isArray(p.cores) ? p.cores : []).slice(0, 3).map((c, i) => hex(c, def?.cores?.[i] ?? "#ffffff"))
    pecas[slot] = { id: p.id, cores: cores.length ? cores : [...(def?.cores ?? [])] }
  }
  const livre = (Array.isArray(e.livre) ? e.livre : []).slice(0, LIVRE_MAX).flatMap((l) => {
    if (!l || !FORMAS.includes(l.forma) || !(l.osso in OSSOS_LIVRES)) return []
    const v3 = (v, f, d) => [0, 1, 2].map((i) => r3(num(Array.isArray(v) ? v[i] : undefined, f, d)))
    return [{ forma: l.forma, osso: l.osso, pos: v3(l.pos, [-0.4, 0.4], 0), rot: v3(l.rot, [-180, 180], 0),
      esc: v3(l.esc, [0.01, 0.6], 0.06), cor: hex(l.cor, "#ffffff"), espelho: Boolean(l.espelho) }]
  })
  return { v: VERSAO, pele: hex(e.pele, PADRAO.pele), corpo, rosto, pecas, livre, ...(e.gorroAutomatico === false ? { gorroAutomatico: false } : {}) }
}

// --- props that take another slot too ---------------------------------------------------------------------------------
// A shell can be split between hat, eyes and beak. Match by part id so
// recolouring keeps the group, and replacing a detail makes it independent.
export function slotsDaMascara(pecas, catalogo, slot) {
  const mascara = catalogo?.mascaras?.[pecas[slot]?.id]
  if (!mascara || mascara.slot !== slot) return []
  const slots = [slot]
  for (const [s, id] of Object.entries(mascara.detalhes)) {
    if (pecas[s]?.id === id) slots.push(s)
  }
  return slots
}

/**
 * The slots a part takes: its own and its `encaixe.ocupa` (slot ids, never points: a helmet takes `oculos`).
 * `porId` (in the functions below) maps an id to its catalogue entry.
 */
const ocupados = (def, slot) => new Set([slot, ...(Array.isArray(def?.encaixe?.ocupa) ? def.encaixe.ocupa : [])])

/**
 * What of a recipe's parts is drawn when two take the same slot: a fixed order, the same everywhere (the site, the
 * oven), SLOTS's (the head first). The recipe isn't changed (an old K1 never loses a part by being opened): the parts
 * left out are only not drawn. Returns `{ pecas, fora }`, `fora` the slots left out.
 */
export function semConflitos(pecas, porId) {
  const tomados = new Set(), fica = {}, fora = []
  for (const slot of SLOTS) {
    const p = pecas?.[slot]
    if (!p) continue
    const toma = ocupados(porId?.get(p.id), slot)
    if ([...toma].some((s) => tomados.has(s))) { fora.push(slot); continue }
    for (const s of toma) tomados.add(s)
    fica[slot] = p
  }
  return { pecas: fica, fora }
}

/**
 * The editor's rule: the part just picked wins. The slots whose parts must come off for `def` (in `slot`) to be
 * worn, given the recipe's `pecas`.
 */
export function tiradosPor(pecas, slot, def, porId) {
  const toma = ocupados(def, slot)
  return Object.entries(pecas ?? {}).filter(([s, p]) => s !== slot
    && (toma.has(s) || [...ocupados(porId?.get(p.id), s)].some((x) => toma.has(x)))).map(([s]) => s)
}

// --- codes -----------------------------------------------------------------------------------------------------------
const b64url = (txt) => {
  const bytes = new TextEncoder().encode(txt)
  let s = ""
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}
const deB64url = (s) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}
/** A recipe as a code ("K1:…"). */
export const codigoDe = (r) => `K1:${b64url(JSON.stringify(normalizar(r)))}`
/** The recipe in a code, or null. */
export function receitaDoCodigo(t) {
  const m = /^K1:([A-Za-z0-9_-]+)$/.exec(String(t ?? "").trim())
  if (!m) return null
  try {
    return normalizar(JSON.parse(deB64url(m[1])))
  } catch {
    return null
  }
}

// --- the default: the plain style, drawn from the login ----------------------------------------------------------------
// FNV-1a + murmur's finaliser (elenco.js's), then a small PRNG: the same in every browser, OBS and Node.
function semente(texto) {
  let h = 0x811c9dc5
  for (const c of new TextEncoder().encode(texto)) h = Math.imul(h ^ c, 0x01000193) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0
  return (h ^ (h >>> 16)) >>> 0
}
function gerador(seed) {
  let a = seed || 1
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** The skin tones the default draws from (and the editor's swatches): light to deep, warm and cool. */
export const PELES = ["#fbe1cf", "#f6d2b8", "#f2c9a8", "#e9b48a", "#d9a074", "#c68a5e", "#a8704a", "#8d5a3a", "#6f4430", "#553326"]
export const CABELOS = ["#17181d", "#2b211d", "#3b2a20", "#5a3a24", "#7a4f2e", "#a36b3c", "#c9a063", "#e3c98f", "#8f3b2a", "#6b6f7a"]
export const OLHOS = ["#3b2416", "#5b3a24", "#7a5634", "#3d5a3a", "#3f6d8c", "#2d3f73", "#6b6f7a", "#2a2a2a"]
/** Plain clothes' colours: muted, so a default reads as "padrão", any team's colour over it. */
export const ROUPAS = ["#3f5f9e", "#c94b4b", "#3e8a5a", "#e0b23c", "#7a56a8", "#2f3442", "#e8e6df", "#d9773a", "#4fa3b8", "#b0496f", "#6b7d4f", "#8a8f99"]
export const CALCAS = ["#2f3a52", "#3a3f4a", "#24364f", "#5a4636", "#6b6f78", "#1f2430", "#7a6a52"]

/**
 * The default `login` is drawn as: the plain style (the catalogue's parts marked `padrao`), the eyes, nose, mouth,
 * skin, hair and clothes drawn from the login, so everyone without a character looks plain and different. `cor`,
 * when given, is their team's colour: the shirt takes it.
 */
export function receitaPadrao(login, catalogo, { cor } = {}) {
  const l = String(login ?? "").trim().toLowerCase() || "anonimo"
  const rnd = gerador(semente(`padrao|${l}`))
  const um = (lista) => lista[Math.floor(rnd() * lista.length) % lista.length]
  const deSlot = (slot, filtro = () => true) => (catalogo?.pecas ?? []).filter((p) => p.slot === slot && p.padrao && filtro(p))
  const camada = (k) => {
    const op = (catalogo?.rosto?.[k] ?? []).filter((c) => c.padrao !== false)
    return op.length ? um(op).id : PADRAO.rosto[k]
  }
  const feminino = rnd() < 0.5 ? 0 : 0.35 + rnd() * 0.5
  const r = {
    pele: um(PELES),
    corpo: { feminino: r3(feminino), forte: r3(rnd() < 0.3 ? rnd() * 0.5 : 0), cheinho: r3(rnd() < 0.3 ? rnd() * 0.6 : 0),
      altura: r3(0.95 + rnd() * 0.1), cabeca: r3(0.95 + rnd() * 0.1) },
    rosto: {
      olhos: camada("olhos"), iris: camada("iris"), sobrancelha: camada("sobrancelha"),
      cilios: feminino > 0 && rnd() < 0.7 ? camada("cilios") : "nenhum", nariz: camada("nariz"), boca: camada("boca"),
      marcas: rnd() < 0.15 ? [camada("marcas")].filter((m) => m && m !== PADRAO.rosto.marcas) : [],
      corOlhos: um(OLHOS), olhosTam: r3(rnd() * 0.6 - 0.2), narizTam: r3(rnd() * 0.8 - 0.4), queixo: r3(rnd() * 0.8 - 0.3),
      bochecha: r3(rnd() * 0.6 - 0.2),
    },
    pecas: {},
  }
  const cabelo = um(CABELOS.filter((c) => c !== "#6b6f7a"))   // grey hair only by choice
  r.rosto.corSobrancelha = cabelo
  const escolher = (slot, cores, filtro) => {
    const op = deSlot(slot, filtro)
    if (op.length) r.pecas[slot] = { id: um(op).id, cores }
  }
  escolher("cabelo", [cabelo, cabelo], (p) => (feminino > 0 ? p.estilo !== "masculino" : p.estilo !== "feminino"))
  const camisa = HEX.test(cor ?? "") ? cor : um(ROUPAS)
  escolher("cima", [camisa, um(ROUPAS.filter((c) => c !== camisa)), "#f2f2ee"])
  escolher("baixo", [um(CALCAS), um(CALCAS)], (p) => (feminino > 0 ? true : p.estilo !== "feminino"))
  escolher("pes", [um(["#f2f2ee", "#2a2d36", "#c94b4b", "#3f5f9e"]), "#f2f2ee"])
  return normalizar(r, catalogo)
}

/**
 * Whether two recipes differ only in their colours (skin, eyes, brows, the parts' and the free pieces'): then a
 * character built from one is recoloured to the other in place (kit.js's recolorir) instead of rebuilt.
 */
export function mesmaForma(a, b) {
  return !!a && !!b && forma(a) === forma(b)
}

/**
 * Whether two recipes differ only in their colours and their sliders (the body's and the face's numbers): then a
 * character is adjusted in place while a slider is dragged (kit.js's ajustar), and rebuilt once the hand stops.
 */
export function soAjustes(a, b) {
  return !!a && !!b && forma(a, true) === forma(b, true)
}

const NUMEROS_DO_ROSTO = ["olhosTam", "narizTam", "queixo", "bochecha"]
function forma(r, semNumeros = false) {
  const rosto = { ...r.rosto, corOlhos: 0, corSobrancelha: 0 }
  if (semNumeros) for (const k of NUMEROS_DO_ROSTO) rosto[k] = 0
  return JSON.stringify({
    ...r, pele: 0, rosto,
    corpo: semNumeros ? 0 : r.corpo,
    pecas: Object.fromEntries(Object.entries(r.pecas ?? {}).map(([k, p]) => [k, { ...p, cores: (p.cores ?? []).length }])),
    livre: (r.livre ?? []).map((l) => ({ ...l, cor: 0 })),
  })
}
