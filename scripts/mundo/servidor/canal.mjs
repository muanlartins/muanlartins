// What only the channel can ask Twitch: who follows it and who is banned from its chat. The key is the channel's own, given
// once by autorizar.mjs, and lives in a file beside the world's data, never in the repository.
//   moderator:read:followers · moderation:read: both only read.
import { gravar, ler } from "./disco.mjs"

export const PERMISSOES = "moderator:read:followers moderation:read"
const HELIX = "https://api.twitch.tv/helix", LEMBRA = 30 * 60e3
const numero = (id) => /^\d{1,20}$/.test(id)

/** `canal`: the channel's Twitch id. */
export function criarCanal({ arquivo, clientId, canal, buscar = fetch, agora = Date.now }) {
  let chave = ler(arquivo), renovando = null
  if (!chave?.access || !chave?.refresh) throw new Error(`Falta a chave do canal em ${arquivo}. Roda autorizar.mjs.`)
  const seguem = new Map() // who follows, for a while: a yes is remembered, a no is asked again
  // the refresh token works once, so everyone who finds the old one expired waits for the same renewal
  const renovar = () => (renovando ??= (async () => {
    const r = await buscar("https://id.twitch.tv/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: clientId, grant_type: "refresh_token", refresh_token: chave.refresh }).toString(), signal: AbortSignal.timeout(5000) })
    if (!r.ok) throw new Error(`A chave do canal não renovou (${r.status}).`)
    const d = await r.json(); chave = { access: d.access_token, refresh: d.refresh_token ?? chave.refresh }; gravar(arquivo, chave)
  })().finally(() => { renovando = null }))
  async function pedir(caminho, denovo = false) {
    const usada = chave.access
    const r = await buscar(HELIX + caminho, { headers: { authorization: `Bearer ${usada}`, "client-id": clientId }, signal: AbortSignal.timeout(5000) })
    if (r.status === 401 && !denovo) { if (usada === chave.access) await renovar(); return pedir(caminho, true) }
    if (!r.ok) throw new Error(`Twitch: ${r.status} em ${caminho.split("?")[0]}`)
    return (await r.json()).data ?? []
  }
  return {
    canal,
    async segue(id) {
      if (id === canal) return true
      if (!numero(id)) return false
      if (seguem.get(id) > agora()) return true
      const sim = (await pedir(`/channels/followers?broadcaster_id=${canal}&user_id=${id}`)).some((f) => f.user_id === id)
      if (sim) { if (seguem.size > 5000) seguem.clear(); seguem.set(id, agora() + LEMBRA) } else seguem.delete(id)
      return sim
    },
    /** Of these, the ones banned for good. A timeout isn't a ban. */
    async banidos(ids) {
      const fora = new Set(), todos = ids.filter((id) => numero(id) && id !== canal)
      for (let k = 0; k < todos.length; k += 100) {
        const d = await pedir(`/moderation/banned?broadcaster_id=${canal}&first=100${todos.slice(k, k + 100).map((id) => `&user_id=${id}`).join("")}`)
        for (const b of d) if (!b.expires_at) fora.add(b.user_id)
      }
      return fora
    },
  }
}
