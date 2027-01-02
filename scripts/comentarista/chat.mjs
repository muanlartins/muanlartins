// The channel's chat for the commentator (2027-01-01), read anonymously as the overlays do (public/stream/stream.js's
// `irc`): nothing is ever written there. What's filtered from a Pix is filtered here too, before he can see it.

import { filtrar } from "../../infra/sala/filtro.mjs"

const CANAL = process.env.COMENTARISTA_CANAL || "muanlartins"
const BOTS = new Set(["nightbot", "streamelements", "streamlabs", "moobot", "fossabot", "wizebot", "sery_bot", "soundalerts", "pokemoncommunitygame", "kofistreambot", "tangiabot", "own3d", "blerp", "streamholics"])
// as people write it: "! galvao", "!Galvão:", "!galvan"
const COMANDO = /^!\s*galv(?:[aã]o|[aã]n?)(?![\p{L}\p{N}])[,:]?/iu

/** A line of Twitch's IRC as { tipo: "mensagem", id, quem (the account's number), login, nome, texto, dono, direto (sent with !galvao) } or { tipo: "apaga", id?, login?, banido? }, or null. */
export function lerLinha(linha) {
  const m = linha.match(/^(?:@(\S+) )?(?::(\S+) )?(\S+)(?: (?!:)\S+)*(?: :(.*))?$/)
  if (!m) return null
  const [, marcas = "", prefixo = "", comando, final = ""] = m
  const t = Object.fromEntries(marcas.split(";").map((x) => [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1)]))
  if (comando === "CLEARMSG") return { tipo: "apaga", id: t["target-msg-id"] }
  // no name: the whole chat was cleared
  if (comando === "CLEARCHAT") return { tipo: "apaga", login: final || undefined, ...(final && !t["ban-duration"] ? { banido: t["target-user-id"] ?? "" } : {}) }
  if (comando !== "PRIVMSG") return null
  const login = prefixo.split("!")[0].toLowerCase()
  if (!login || BOTS.has(login)) return null
  const texto = final.replace(/^\u0001ACTION |\u0001$/g, "").replace(/https?:\S+|\S+@\S+\.\S+/gi, "").replace(/\s+/g, " ").trim()
  const direto = COMANDO.test(texto)
  const pedido = texto.replace(COMANDO, "Galvão,")
  if (!/\p{L}/u.test(pedido) || pedido.startsWith("!")) return null // other commands aren't talk
  const nome = (t["display-name"] || login).replace(/\\s/g, " ").trim()
  if (filtrar(pedido).sujo || filtrar(nome).sujo) return null
  return { tipo: "mensagem", id: t.id, quem: t["user-id"], login, nome, texto: pedido.slice(0, 220), dono: login === CANAL, direto }
}

/** Each message and each deletion to `receber`, until the function returned is called. */
export function ouvirChat(receber) {
  let vivo = true
  let ws = null
  let demora = 1000
  const abrir = () => {
    if (!vivo) return
    ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443")
    ws.onopen = () => {
      demora = 1000
      for (const l of ["CAP REQ :twitch.tv/tags twitch.tv/commands", "PASS SCHMOOPIIE", `NICK justinfan${Math.floor(10000 + Math.random() * 80000)}`, `JOIN #${CANAL}`]) ws.send(l)
    }
    ws.onmessage = ({ data }) => {
      for (const linha of String(data).split("\r\n")) {
        if (linha.startsWith("PING")) ws.send(linha.replace("PING", "PONG"))
        else if (linha) {
          const m = lerLinha(linha)
          if (m) receber(m)
        }
      }
    }
    ws.onerror = () => {}
    ws.onclose = () => {
      if (!vivo) return
      setTimeout(abrir, demora)
      demora = Math.min(demora * 2, 30_000)
    }
  }
  abrir()
  return () => {
    vivo = false
    ws?.close()
  }
}
