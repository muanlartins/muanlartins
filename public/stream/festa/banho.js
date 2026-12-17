// The party's bathers: some guests come in swimwear (Codex's beach pieces in the kit, 2026-12-14) and only they go
// in the pool. Who comes dressed for it is drawn from the login (the same every time), so a viewer doesn't change
// clothes between lives. Their own character with its clothes swapped: hair, face, body, hat and held things stay.
// A kit without the pieces (the published one, until they ship) dresses nobody: the guest comes as they are.
import { receitaPadrao, receitaDoCodigo, codigoDe } from "../torcedor3d/receita.js"

const PECAS = ["sunga", "bermuda-de-praia", "maio", "top-de-biquini", "calcinha-de-biquini", "chinelo", "oculos-de-sol", "boia-redonda"]
// swimwear's colours, bright and summery, drawn per login
const CORES = [["#1645bb", "#60e4d3"], ["#057d96", "#86f2ce"], ["#e63959", "#ffdb72"], ["#ff7a2f", "#fff2c4"], ["#7a3fd1", "#f7b6ff"],
  ["#0f8a5f", "#c9f27a"], ["#d81b60", "#ffd1e3"], ["#14399a", "#ffc552"], ["#23272f", "#f4f5f7"]]
export const PARTE_DE_BANHISTAS = 0.3

function hash(texto) {
  let h = 0x811c9dc5
  for (const c of new TextEncoder().encode(texto)) h = Math.imul(h ^ c, 0x01000193) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0
  return (h ^ (h >>> 13)) >>> 0
}
const sorte = (login, sal) => hash(`${sal}|${login}`) / 4294967296

/** Whether the kit's catalogue has every swim piece. */
export const temBanho = (catalogo) => PECAS.every((id) => (catalogo?.pecas ?? []).some((p) => p.id === id))

/** Whether `login` comes in swimwear. */
export const ehBanhista = (login) => sorte(login, "banhista") < PARTE_DE_BANHISTAS

/**
 * `ref` (a K1 code or a KP default) in swimwear, as a K1 code; null when it isn't a recipe (a special's own model) or
 * the catalogue lacks the pieces. `boia`: a ring round the waist (about a third of them, by the login).
 */
export function deBanho(ref, login, catalogo, { boia = sorte(login, "com-boia") < 0.3 } = {}) {
  if (!temBanho(catalogo) || typeof ref !== "string") return null
  const r = ref.startsWith("KP:") ? receitaPadrao(ref.slice(3), catalogo) : receitaDoCodigo(ref)
  if (!r) return null
  const um = (lista, sal) => lista[Math.floor(sorte(login, sal) * lista.length) % lista.length]
  const cores = um(CORES, "cores")
  const pecas = { ...r.pecas }
  for (const slot of ["cima", "baixo", "pes", "pescoco", "costas", "peito", "cintura", "ombro"]) delete pecas[slot]
  const feminino = (r.corpo?.feminino ?? 0) > 0
  if (feminino) {
    if (sorte(login, "maio") < 0.45) pecas.cima = { id: "maio", cores }
    else {
      pecas.cima = { id: "top-de-biquini", cores }
      pecas.baixo = { id: "calcinha-de-biquini", cores }
    }
  } else pecas.baixo = { id: um(["sunga", "bermuda-de-praia", "bermuda-de-praia"], "baixo"), cores }
  pecas.pes = { id: "chinelo", cores: [um(["#14399a", "#e63959", "#f4f5f7", "#23272f", "#ffc552"], "chinelo"), "#ffc552"] }
  if (!pecas.oculos && sorte(login, "oculos") < 0.4) pecas.oculos = { id: "oculos-de-sol", cores: ["#19244b", "#14628a", "#88e5ef"] }
  if (boia) pecas.cintura = { id: "boia-redonda", cores: [um(["#ff573b", "#ffc552", "#3fa7d6", "#e63959"], "boia"), "#fff6d6"] }
  return codigoDe({ ...r, pecas })
}
