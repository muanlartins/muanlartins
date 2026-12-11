/**
 * The ready-made characters anyone can wear, by universe (Luan, 2026-12-11: "escolher qualquer personagem pré-pronto
 * dos diferentes universos do site"), as the creator's "Personagens famosos" lists them: the kit's bases
 * (catalogo.json's `bases`, each with its `universo`, from scripts/criador/bases.json), the historical specials as
 * recipes (elenco.js's ESPECIAIS, their universe in UNIVERSOS when it has one) and the four the channel started with
 * (PADROES). Each comes with its ref, which goes wherever a character's ref goes (personagem.js, vivo.js).
 *
 * A dock or a filter names one as `p:<id>` (`refDoPersonagem`), so a login and a character never clash: a login never
 * has ":" in it.
 */
import * as E from "./elenco.js"
import { codigoDe, normalizar, urlDoKit } from "./receita.js"

export const PREFIXO = "p:"
const ID = /^[a-z0-9-]{1,40}$/i

/** The id of the character `valor` names (`p:<id>`), or null when it's a login. */
export const idDoPersonagem = (valor) => {
  if (typeof valor !== "string" || !valor.startsWith(PREFIXO)) return null
  const id = valor.slice(PREFIXO.length)
  return ID.test(id) ? id : null
}

/** The kit's catalogue alone (no models), from where the kit is served: an empty one when it can't be read. */
export async function catalogoDoKit(pasta = "/personagens/kit") {
  try {
    const r = await fetch(urlDoKit(pasta.replace(/\/$/, ""), "catalogo.json"), { signal: AbortSignal.timeout(8000) })
    return r.ok ? await r.json() : {}
  } catch {
    return {}
  }
}

/**
 * Every ready-made character, `{ id, nome, universo, ref, miniatura }` (miniatura: the kit's picture's file, which a
 * kit without it lacks), sorted by universe and then name. A base the catalogue holds wins over a special of the same id.
 */
export function famosos(catalogo) {
  const nomes = E.NOMES ?? {}
  const universos = E.UNIVERSOS ?? {}
  const lista = []
  const visto = new Set()
  for (const b of catalogo?.bases ?? []) {
    if (!b?.id || !ID.test(b.id) || !b.receita || visto.has(b.id)) continue
    let ref
    try {
      ref = codigoDe(normalizar(b.receita, catalogo))
    } catch {
      continue
    }
    visto.add(b.id)
    lista.push({ id: b.id, nome: b.nome || b.id, universo: b.universo || "Outros", ref })
  }
  for (const id of Object.values(E.ESPECIAIS ?? {})) {
    const ref = E.receitaDoPronto(id)
    if (!ref || visto.has(id)) continue
    visto.add(id)
    lista.push({ id, nome: nomes[id] || id, universo: universos[id] || "Da comunidade", ref })
  }
  for (const id of E.PADROES ?? []) {
    const ref = E.receitaDoPronto(id)
    if (!ref || visto.has(id)) continue
    visto.add(id)
    lista.push({ id, nome: nomes[id] || id, universo: "Do canal", ref })
  }
  for (const f of lista) f.miniatura = `miniaturas/base-${f.id}.webp`
  return lista.sort((a, b) => a.universo.localeCompare(b.universo, "pt-BR") || a.nome.localeCompare(b.nome, "pt-BR"))
}

/** The ref of the character `p:<id>` names, from the catalogue, or null. */
export function refDoPersonagem(valor, catalogo) {
  const id = idDoPersonagem(valor)
  return id ? (famosos(catalogo).find((f) => f.id === id)?.ref ?? null) : null
}
