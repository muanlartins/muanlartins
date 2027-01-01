// Who someone is. The server takes one of these: async (ficha) => { conta, nome, visual, sigma } or null when it isn't valid.
// Throw when it couldn't be checked (the service is down): the page is told to try again. The name always comes from here.

/** Prototype only: "dev:lua_azul", or "dev:lua_azul:<look>" to try one. Anyone can be anyone. */
export async function fichaDeTeste(ficha) {
  const m = /^dev:([a-z0-9_]{1,25})(?::(.{1,200}))?$/.exec(ficha)
  return m && { conta: `dev:${m[1]}`, nome: m[1], visual: m[2] ?? `KP:${m[1]}`, sigma: 2310 }
}

/**
 * The Twitch token the site already has, checked with Twitch on every entry. Whoever follows the channel lives here; who
 * doesn't yet comes back as { visita: "seguir" }, and who is banned from the chat as { banido: true }.
 * `canal` (canal.mjs) answers both · `conhece(account)`: who was let in before, for when Twitch answers who they are but not
 * that · `sigmaDe(login)`: their Σ, null when it couldn't be known: they come in all the same, and the house only takes
 * what it already had · `rever()`: the hourly check Twitch asks for. It's the only thing that holds the token, in memory,
 * while the person is in; it's never kept nor logged.
 */
export function criarTwitch({ clientId, canal = null, conhece = () => false, perfilDe = async () => null, sigmaDe = async () => null, buscar = fetch }) {
  const conferir = async (ficha) => {
    const r = await buscar("https://id.twitch.tv/oauth2/validate", { headers: { authorization: `OAuth ${ficha}` }, signal: AbortSignal.timeout(5000) })
    if (r.status === 401) return null
    if (!r.ok) throw new Error(`Twitch: ${r.status}`)
    const d = await r.json()
    // a token another site got from the same person is valid too, and isn't ours to accept
    return d.client_id === clientId && /^\d{1,20}$/.test(d.user_id ?? "") && /^[a-z0-9_]{1,25}$/.test(d.login ?? "") ? d : null
  }
  return async (ficha) => {
    if (!/^[A-Za-z0-9]{10,100}$/.test(ficha)) return null
    const d = await conferir(ficha)
    if (!d) return null
    const conta = `tw:${d.user_id}`
    if (canal) {
      const velha = (e) => { if (conhece(conta)) return null; throw e }
      const [fora, segue] = await Promise.all([canal.banidos([d.user_id]).catch(velha), canal.segue(d.user_id).catch(velha)])
      if (fora?.has(d.user_id)) return { banido: true }
      if (segue === false) return { visita: "seguir" }
    }
    const [perfil, sigma] = await Promise.all([perfilDe(d.user_id).catch(() => null), sigmaDe(d.login).catch(() => null)])
    return { conta, nome: d.login, visual: perfil?.visual ?? `KP:${d.login}`, sigma, ...(canal && { dono: d.user_id === canal.canal }), rever: async () => (await conferir(ficha))?.user_id === d.user_id }
  }
}

/** Someone's Σ from the site's own API, which is public. */
export const criarSigma = ({ api, buscar = fetch }) => async (login) => {
  const r = await buscar(`${api}/sigmas?logins=${encodeURIComponent(login)}`, { signal: AbortSignal.timeout(3000) })
  if (!r.ok) throw new Error(`Sigma: ${r.status}`)
  const n = (await r.json())?.[login]?.sigma ?? 0 // who hasn't been to a live yet isn't there
  return Number.isFinite(n) && n >= 0 ? n : null
}
