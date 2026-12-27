/**
 * Short links to a fan, /t/<id>: the profile API keeps the code (a T1 look or a character's "P1:<id>") under an id made
 * from the code itself (`curto` in infra/perfil/rotas.mjs), so the same fan always gets the same link. A pasted text
 * may be a code, a long link (#t=…), a short link or its id alone: `resolver` turns any of them into the code.
 */
import { PROFILE_API } from "@/lib/profile"

export const CURTO_ID = /^[a-z0-9]{4,12}$/

/** The short link's address for a code, or null when the API can't be reached. */
export async function encurtar(codigo: string): Promise<string | null> {
  try {
    const r = await fetch(`${PROFILE_API}/curto`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ codigo }) })
    if (!r.ok) return null
    const { id } = (await r.json()) as { id?: string }
    return id && CURTO_ID.test(id) ? `${location.origin}/t/${id}` : null
  } catch {
    return null
  }
}

/** The code a short link's id names, or null. */
export async function codigoDoCurto(id: string): Promise<string | null> {
  if (!CURTO_ID.test(id)) return null
  try {
    const r = await fetch(`${PROFILE_API}/curto/${id}`)
    if (!r.ok) return null
    const { codigo } = (await r.json()) as { codigo?: string }
    return typeof codigo === "string" ? codigo : null
  } catch {
    return null
  }
}

/** The short link's id in a pasted text (".../t/<id>" or the id alone), or null. */
export function idDoCurto(texto: string): string | null {
  const t = String(texto).trim()
  const m = /\/t\/([a-z0-9]{4,12})(?:[?#/]|$)/.exec(t)
  if (m) return m[1]
  return CURTO_ID.test(t) && !/^\d+$/.test(t) ? t : null
}

/** A character's id in a code ("P1:<id>"), or null. */
export function personagemDoCodigo(texto: string): string | null {
  return /P1:([a-z0-9]{4,16})/.exec(String(texto))?.[1] ?? null
}

/** Whatever was pasted, as a code: a code or a long link as it is, a short link asked of the API. */
export async function resolver(texto: string): Promise<string | null> {
  let t = String(texto)
  try {
    t = decodeURIComponent(t)
  } catch {}
  const code = t.match(/(?:T1:[A-Za-z0-9_\-+/=]+|P1:[a-z0-9]{4,16})/)?.[0]
  if (code) return code
  const id = idDoCurto(t)
  return id ? codigoDoCurto(id) : null
}
