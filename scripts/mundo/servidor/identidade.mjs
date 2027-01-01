// Who someone is. The server takes one of these: async (ficha) => { conta, nome, visual, sigma } or null when it isn't valid.
// Throw when it couldn't be checked (the service is down): the page is told to try again. The name always comes from here.

/** Prototype only: "dev:lua_azul", or "dev:lua_azul:<look>" to try one. Anyone can be anyone. */
export async function fichaDeTeste(ficha) {
  const m = /^dev:([a-z0-9_]{1,25})(?::(.{1,200}))?$/.exec(ficha)
  return m && { conta: `dev:${m[1]}`, nome: m[1], visual: m[2] ?? `KP:${m[1]}`, sigma: 2310 }
}

/**
 * The Twitch token the site already has, checked with Twitch on every entry. `perfilDe(id)` brings the saved look,
 * `sigmaDe(login)` their Σ (null when it couldn't be known: they come in all the same, and the house only takes what it already had).
 * The token is never kept nor logged. Twitch also asks for a new check every hour, which isn't done yet.
 */
export function criarTwitch({ clientId, perfilDe = async () => null, sigmaDe = async () => null, buscar = fetch }) {
  return async (ficha) => {
    if (!/^[A-Za-z0-9]{10,100}$/.test(ficha)) return null
    const r = await buscar("https://id.twitch.tv/oauth2/validate", { headers: { authorization: `OAuth ${ficha}` }, signal: AbortSignal.timeout(5000) })
    if (r.status === 401) return null
    if (!r.ok) throw new Error(`Twitch: ${r.status}`)
    const d = await r.json()
    // a token another site got from the same person is valid too, and isn't ours to accept
    if (d.client_id !== clientId || !/^\d+$/.test(d.user_id ?? "")) return null
    const [perfil, sigma] = await Promise.all([perfilDe(d.user_id), sigmaDe(d.login).catch(() => null)])
    return { conta: `tw:${d.user_id}`, nome: d.login, visual: perfil?.visual ?? `KP:${d.login}`, sigma }
  }
}

/** Someone's Σ from the site's own API, which is public. */
export const criarSigma = ({ api, buscar = fetch }) => async (login) => {
  const r = await buscar(`${api}/sigmas?logins=${encodeURIComponent(login)}`, { signal: AbortSignal.timeout(3000) })
  if (!r.ok) throw new Error(`Sigma: ${r.status}`)
  const n = (await r.json())?.[login]?.sigma ?? 0 // who hasn't been to a live yet isn't there
  return Number.isFinite(n) && n >= 0 ? n : null
}
