// Who is signed in, with the very sign-in the site has (lib/profile.ts): Twitch sends the token back to /perfil, it stays
// in this browser, and the world's server checks it with Twitch. Whoever already signed in on the site has nothing to do.
const APP = "dploislenvijye1obbcm5dqxcxu5y1" // the site's Twitch app; public, as in lib/profile.ts
const TOKEN = "twitch:token", ESTADO = "twitch:state", VOLTA = "twitch:volta"
const ler = (o, k) => { try { return o().getItem(k) } catch { return null } }
const por = (o, k, v) => { try { if (v === null) o().removeItem(k); else o().setItem(k, v) } catch { /* a private window */ } }
const fica = () => localStorage, aba = () => sessionStorage

export const ficha = () => ler(fica, TOKEN)
export const esquecer = () => por(fica, TOKEN, null)
/** Off to Twitch, and back to this page. */
export function irPraTwitch() {
  const estado = crypto.randomUUID(); por(aba, ESTADO, estado); por(aba, VOLTA, location.pathname + location.search)
  location.assign("https://id.twitch.tv/oauth2/authorize?" + new URLSearchParams({ client_id: APP, redirect_uri: `${location.origin}/perfil`, response_type: "token", scope: "", state: estado }))
}
/** What the site's /perfil does on the way back, for the test server, which has no site. Returns where to go. */
export function voltar() {
  const f = new URLSearchParams(location.hash.slice(1)), volta = ler(aba, VOLTA); history.replaceState(null, "", location.pathname)
  if (f.get("access_token") && f.get("state") && f.get("state") === ler(aba, ESTADO)) por(fica, TOKEN, f.get("access_token"))
  por(aba, ESTADO, null); por(aba, VOLTA, null)
  return volta?.startsWith("/") && !/^\/[\/\\]/.test(volta) ? volta : "/"
}
