// What the site already knows of somebody, by login: the character they made, their Σ and their shout. The site's own
// public addresses, asked for many at a time and remembered for a few minutes.
import { exibido } from "../../../public/stream/torcedor3d/elenco.js"

export function criarPerfis({ perfil, sigma, buscar = fetch, agora = Date.now, vale = 10 * 60e3 }) {
  const sei = new Map() // login → { em, d }
  const pedir = async (url, logins) => { const r = await buscar(`${url}?logins=${logins.map(encodeURIComponent).join(",")}`, { signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error(`${new URL(url).pathname}: ${r.status}`); return r.json() }
  /** → Map login → { visual, sigma, frase }. Throws when the characters can't be had; a Σ that can't comes as null. */
  return async (logins) => {
    const t = agora(), faltam = logins.filter((l) => !(t - sei.get(l)?.em < vale))
    for (let k = 0; k < faltam.length; k += 100) {
      const estes = faltam.slice(k, k + 100), [a, s] = await Promise.all([pedir(`${perfil}/torcedores`, estes), sigma ? pedir(`${sigma}/sigmas`, estes).catch(() => null) : null])
      for (const l of estes) sei.set(l, { em: t, d: { visual: exibido(a[l], l), sigma: s && (Number.isFinite(s[l]?.sigma) ? s[l].sigma : 0), frase: typeof a[l]?.frase === "string" ? a[l].frase : "" } })
    }
    if (sei.size > 2000) for (const [l, x] of sei) if (!(t - x.em < vale)) sei.delete(l)
    return new Map(logins.map((l) => [l, sei.get(l)?.d]).filter(([, d]) => d))
  }
}
