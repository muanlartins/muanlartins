// The houses: how each one is furnished and whether its door is open, by account. A house is only numbers and names from
// the catalogue (bancada/catalogo.js), so nobody can hang a text or a picture of their own on a wall.
import { join } from "node:path"
import { CATALOGO, PAREDES, PISOS, QUARTO, assentosDe } from "../bancada/catalogo.js"
import { gravar, ler } from "./disco.mjs"

export const MAX_PECAS = 60
/** Where one comes in, and the floor one can stand on. What's in the way is the page's: nobody gains by crossing a sofa. */
export const ENTRADA = { x: -QUARTO.porta, z: QUARTO.d / 2 - 1.25, giro: Math.PI }
export const REGRA = { vagas: 12, fantasmas: 0, cabe: (x, z) => Math.abs(x) < QUARTO.w / 2 && Math.abs(z) < QUARTO.d / 2 }

const indice = (n, lista) => Number.isInteger(n) && n >= 0 && n < lista
const entre = (n, ate) => typeof n === "number" && Math.abs(n) <= ate // NaN fails too
const r2 = (n) => Math.round(n * 100) / 100
const PAREDE = { n: QUARTO.w, s: QUARTO.w, l: QUARTO.d, o: QUARTO.d }

/** The same plan with nothing else in it, or null when any part isn't one of ours. */
export function limpar(pl) {
  if (!pl || !indice(pl.parede, PAREDES.length) || !indice(pl.piso, PISOS.length) || !Array.isArray(pl.pecas) || pl.pecas.length > MAX_PECAS) return null
  const pecas = []
  for (const p of pl.pecas) {
    if (!Array.isArray(p) || p.length !== 5 || typeof p[0] !== "string" || !Object.hasOwn(CATALOGO, p[0])) return null
    const [id, a, b, g, cor] = p, k = CATALOGO[id]
    if (!indice(cor, Math.max(1, k.cores?.length ?? 1))) return null
    if (k.onde === "parede") {
      if (typeof a !== "string" || !Object.hasOwn(PAREDE, a) || !entre(b, PAREDE[a] / 2) || !(g >= 0 && g <= QUARTO.h)) return null
      pecas.push([id, a, r2(b), r2(g), cor])
    } else {
      if (!entre(a, QUARTO.w / 2) || !entre(b, QUARTO.d / 2) || !indice(g, 8)) return null
      pecas.push([id, r2(a), r2(b), g, cor])
    }
  }
  return { parede: pl.parede, piso: pl.piso, pecas }
}
/**
 * Whether a plan fits someone's Σ: each thing's rank reached and the sum within their total. Nothing is spent, so what was
 * already out may always be moved about or put away, even when the Σ isn't known (null).
 */
export function cabe(planta, sigma, antes) {
  const sobra = new Map()
  for (const [id] of antes?.pecas ?? []) sobra.set(id, (sobra.get(id) ?? 0) + 1)
  const soMudou = planta.pecas.every(([id]) => { const n = sobra.get(id) ?? 0; sobra.set(id, n - 1); return n > 0 })
  return soMudou || planta.pecas.reduce((s, [id]) => s + CATALOGO[id].vale, 0) <= (sigma ?? 0) && planta.pecas.every(([id]) => CATALOGO[id].abre <= (sigma ?? 0))
}
export const assentos = (planta) => assentosDe((planta?.pecas ?? []).filter((p) => typeof p[1] === "number").map(([id, x, z, g]) => ({ id, x, z, g })))

/** `pasta` null keeps them in memory. */
export class Casas {
  constructor(pasta) {
    this.arquivo = pasta && join(pasta, "casas.json")
    this.casas = new Map((this.arquivo && ler(this.arquivo)) ?? []) // account → { aberta, planta }
    this.sujo = false
  }
  de(conta) { return this.casas.get(conta) ?? { aberta: true, planta: null } }
  mudar(conta, o) { this.casas.set(conta, { ...this.de(conta), ...o }); this.sujo = true }
  salvar() { if (!this.sujo) return; if (this.arquivo) gravar(this.arquivo, [...this.casas]); this.sujo = false }
}
