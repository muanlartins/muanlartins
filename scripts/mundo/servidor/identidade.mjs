// Who someone is. The server takes one of these: async (ficha) => { conta, nome, visual } or null when it isn't valid.
// Throw when it couldn't be checked (the service is down): the page is told to try again. The name always comes from here.

/** Prototype only: "dev:lua_azul", or "dev:lua_azul:<look>" to try one. Anyone can be anyone. */
export async function fichaDeTeste(ficha) {
  const m = /^dev:([a-z0-9_]{1,25})(?::(.{1,200}))?$/.exec(ficha)
  return m && { conta: `dev:${m[1]}`, nome: m[1], visual: m[2] ?? `KP:${m[1]}` }
}

/**
 * The Twitch token the site already has, checked with Twitch on every entry. `perfilDe(id)` brings the saved look.
 * The token is never kept nor logged. Twitch also asks for a new check every hour, which isn't done yet.
 */
export function criarTwitch({ clientId, perfilDe = async () => null, buscar = fetch }) {
  return async (ficha) => {
    if (!/^[A-Za-z0-9]{10,100}$/.test(ficha)) return null
    const r = await buscar("https://id.twitch.tv/oauth2/validate", { headers: { authorization: `OAuth ${ficha}` }, signal: AbortSignal.timeout(5000) })
    if (r.status === 401) return null
    if (!r.ok) throw new Error(`Twitch: ${r.status}`)
    const d = await r.json()
    // a token another site got from the same person is valid too, and isn't ours to accept
    if (d.client_id !== clientId || !/^\d+$/.test(d.user_id ?? "")) return null
    return { conta: `tw:${d.user_id}`, nome: d.login, visual: (await perfilDe(d.user_id))?.visual ?? `KP:${d.login}` }
  }
}
