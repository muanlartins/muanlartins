// Who someone is. The server takes one of these: async (ficha) => { conta, nome, visual, sigma } or null when it isn't valid.
// Throw when it couldn't be checked (the service is down): the page is told to try again. The name always comes from here.

import { Balde } from "./guardas.mjs"

/** Prototype only: "dev:lua_azul", or "dev:lua_azul:<look>" to try one. Anyone can be anyone. */
export async function fichaDeTeste(ficha) {
  const m = /^dev:([a-z0-9_]{1,25})(?::(.{1,200}))?$/.exec(ficha)
  return m && { conta: `dev:${m[1]}`, nome: m[1], visual: m[2] ?? `KP:${m[1]}`, sigma: 2310 }
}

/**
 * The Twitch token the site already has, checked with Twitch on every entry. Whoever follows the channel lives here; who
 * doesn't yet comes back as { visita: "seguir" }, and who is banned from the chat as { banido: true }.
 * Each account asks only so often, however many addresses it comes from: the channel's quota at Twitch is everybody's, and
 * with it spent nobody could tell who is banned. Too often comes back as { calma: true }.
 * `lembrados` ({ tem, por }): the bans already known, for when Twitch doesn't answer.
 * `canal` (canal.mjs) answers both · `conhece(account)`: who was let in before, for when Twitch answers who they are but not
 * that · `sigmaDe(login)`: their Σ, null when it couldn't be known: they come in all the same, and the house only takes
 * what it already had · `rever()`: the hourly check Twitch asks for. It's the only thing that holds the token, in memory,
 * while the person is in; it's never kept nor logged.
 */
export function criarTwitch({ clientId, canal = null, conhece = () => false, perfilDe = async () => null, sigmaDe = async () => null, lembrados = null, buscar = fetch, agora = Date.now }) {
  const vezes = new Map(), achados = new Map() // account → its bucket · → { ate, r }: what the channel said of it a moment ago
  const podeAgora = (conta) => {
    const t = agora()
    if (vezes.size > 2000) for (const [c, b] of vezes) if (b.cheio(t)) vezes.delete(c)
    if (!vezes.has(conta)) vezes.set(conta, new Balde(8, 1 / 10, t))
    return vezes.get(conta).tirar(t)
  }
  /** What the channel says of them: { fora, segue }. Two entries at once share the question; a ban is remembered for a minute, and "doesn't follow" never, since they may have just done it. */
  function doCanal(id, conta) {
    const t = agora(), a = achados.get(conta)
    if (a && a.ate > t) return a.r
    if (achados.size > 2000) for (const [c, x] of achados) if (x.ate <= t) achados.delete(c)
    const item = { ate: t + 10e3 }
    const velha = (e) => { if (conhece(conta)) return null; throw e }
    item.r = Promise.all([canal.banidos([id]).then((l) => { const sim = l.has(id); lembrados?.por(conta, sim); return sim }, (e) => lembrados?.tem(conta) || velha(e)), canal.segue(id).catch(velha)])
      .then(([fora, segue]) => { item.ate = agora() + (fora ? 60e3 : 0); return { fora, segue } }, (e) => { achados.delete(conta); throw e })
    achados.set(conta, item)
    return item.r
  }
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
      if (!podeAgora(conta)) return { calma: true }
      const { fora, segue } = await doCanal(d.user_id, conta)
      if (fora) return { banido: true }
      if (segue === false) return { visita: "seguir" }
    }
    const [perfil, sigma] = await Promise.all([perfilDe(d.user_id, d.login).catch(() => null), sigmaDe(d.login).catch(() => null)])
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
