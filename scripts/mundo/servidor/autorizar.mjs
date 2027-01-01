// Once, by hand: the channel's account lets the world read who follows it and who is banned. Twitch gives a link and a
// code; whoever is signed in as the channel says yes. The key goes to a file only this user can read.
//   node scripts/mundo/servidor/autorizar.mjs <the site's Twitch app id> [folder]
import { homedir } from "node:os"
import { join } from "node:path"
import { PERMISSOES } from "./canal.mjs"
import { gravar } from "./disco.mjs"

const [clientId, pasta = join(homedir(), ".local/share/muanlartins/mundo")] = process.argv.slice(2)
if (!/^[a-z0-9]{10,60}$/.test(clientId ?? "")) { console.error("Diz qual é o aplicativo da Twitch: node autorizar.mjs <client id>"); process.exit(1) }
const pedir = async (url, campos) => { const r = await fetch(url, { method: "POST", body: new URLSearchParams(campos) }); return { ok: r.ok, d: await r.json().catch(() => ({})) } }
const { ok, d } = await pedir("https://id.twitch.tv/oauth2/device", { client_id: clientId, scopes: PERMISSOES })
if (!ok) { console.error("A Twitch não deu o código:", d.message); process.exit(1) }
console.log(`Abre ${d.verification_uri} com a conta do canal e confirma. O código é ${d.user_code}.`)
const fim = Date.now() + d.expires_in * 1000
while (Date.now() < fim) {
  await new Promise((ok) => setTimeout(ok, (d.interval ?? 5) * 1000))
  const t = await pedir("https://id.twitch.tv/oauth2/token", { client_id: clientId, scopes: PERMISSOES, device_code: d.device_code, grant_type: "urn:ietf:params:oauth:grant-type:device_code" })
  if (t.ok) {
    const quem = await (await fetch("https://id.twitch.tv/oauth2/validate", { headers: { authorization: `OAuth ${t.d.access_token}` } })).json()
    gravar(join(pasta, "canal.json"), { access: t.d.access_token, refresh: t.d.refresh_token })
    console.log(`Pronto: ${quem.login}, id ${quem.user_id}. Esse número é o MUNDO_CANAL_ID.`)
    process.exit(0)
  }
  if (t.d.message !== "authorization_pending") { console.error("Não deu:", t.d.message); process.exit(1) }
}
console.error("O código venceu. Roda de novo."); process.exit(1)
