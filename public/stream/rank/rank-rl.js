// Rocket League's ranks for the viewers' matches (Luan, 2026-12-01: "colocar o rank dos jogadores no sorteio pro
// pareamento ficar equilibrado"): what the chat's !rank understands, the dock's list, each rank's emblem and its
// value for balancing. Shared like the 3D fan's modules: the "Sorteio" scene and the "Pareamento" dock import it from /stream/rank/,
// and the Σ and profile APIs link it in as rank-rl.mjs (package.json here only tells Node this is an ES module).
//
// A rank is an id as the emblems are named in public/ranks/ ("gold-2", "supersonic-legend") or "unranked". Its value
// is one step per tier number, Bronze 1 = 1 … Grande Campeão 3 = 21, Lenda Supersônica = 22; Sem rank has none.

export const TIERS = [
  { id: "bronze", nome: "Bronze", atalho: "bronze", apelidos: ["bronze", "b", "br"] },
  { id: "silver", nome: "Prata", atalho: "prata", apelidos: ["prata", "silver", "s", "pr"] },
  { id: "gold", nome: "Ouro", atalho: "ouro", apelidos: ["ouro", "gold", "o", "g", "ou"] },
  { id: "platinum", nome: "Platina", atalho: "plat", apelidos: ["platina", "platinum", "plat", "pl", "pla", "p"] },
  { id: "diamond", nome: "Diamante", atalho: "diamante", apelidos: ["diamante", "diamond", "diam", "dima", "dia", "d"] },
  { id: "champion", nome: "Campeão", atalho: "champ", apelidos: ["campeao", "champion", "champ", "camp", "c", "ch"] },
  {
    id: "grand-champion",
    nome: "Grande Campeão",
    atalho: "gc",
    apelidos: ["grande campeao", "grand champion", "grand champ", "grao campeao", "grand", "grande", "gc", "gch"],
  },
  { id: "supersonic-legend", nome: "Lenda Supersônica", atalho: "ssl", apelidos: ["lenda supersonica", "supersonic legend", "supersonic", "lenda", "ssl"], unico: true },
]
const SEM = ["sem rank", "sem", "unranked", "nenhum", "nada", "nao tenho", "sr"]

/** Every rank, lowest first: { id, nome ("Ouro 2"), valor }; Sem rank last, without a value. */
export const RANKS = [
  ...TIERS.flatMap((t, i) => (t.unico ? [{ id: t.id, nome: t.nome, valor: 22, tier: t.id }] : [1, 2, 3].map((n) => ({ id: `${t.id}-${n}`, nome: `${t.nome} ${n}`, valor: i * 3 + n, tier: t.id })))),
  { id: "unranked", nome: "Sem rank", valor: null, tier: "unranked" },
]
const POR_ID = new Map(RANKS.map((r) => [r.id, r]))

/** The rank `id` names, or null. */
export const rankDe = (id) => POR_ID.get(id) ?? null
/** A rank's value for balancing, or null (Sem rank, or none). */
export const valorDe = (id) => POR_ID.get(id)?.valor ?? null
/** The rank nearest a value (an average of a team, say). */
export function rankDoValor(v) {
  if (v === null || v === undefined || Number.isNaN(v)) return null
  const n = Math.min(22, Math.max(1, Math.round(v)))
  return RANKS.find((r) => r.valor === n)
}
/** A rank's emblem in public/ranks/, (`base`: the site's folder of them). */
export const emblema = (id, base = "/ranks/") => `${base}${POR_ID.has(id) ? id : "unranked"}.webp`

const ROMANOS = { i: 1, ii: 2, iii: 3 }
const semAcento = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")

/**
 * A rank as typed in the chat ("ouro 2", "Diamante III", "d3", "gc1", "ssl", "Grande Campeão 2", "gold-2", "sem rank").
 * Returns { id } or { erro: "vazio" | "numero" (a tier without its number: `tier` and `atalho` say which) | "desconhecido" }.
 */
export function lerRank(texto) {
  let s = semAcento(texto)
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .trim()
  if (!s) return { erro: "vazio" }
  // "diamante 3 div 2", "ouro 2 divisao 4": the division doesn't count.
  s = s.replace(/\s+(div|divisao|division)(\s+\d|\s+i{1,3}|\s+iv)?$/, "").trim()
  if (SEM.includes(s)) return { id: "unranked" }
  const partes = s.split(" ")
  let numero = null
  const ultima = partes.at(-1)
  if (/^[1-3]$/.test(ultima)) numero = Number(ultima)
  else if (ROMANOS[ultima] && partes.length > 1) numero = ROMANOS[ultima]
  const nome = (numero === null ? partes : partes.slice(0, -1)).join(" ")
  const tier = TIERS.find((t) => t.apelidos.includes(nome))
  if (!tier) return { erro: "desconhecido" }
  if (tier.unico) return { id: tier.id }
  if (numero === null) return { erro: "numero", tier: tier.nome, atalho: tier.atalho }
  return { id: `${tier.id}-${numero}` }
}
