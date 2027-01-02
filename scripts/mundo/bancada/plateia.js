// Who is in the live's Twitch chat, told to the world's server so each of them is in the place the live is showing
// (servidor/torcida.mjs): who is there, what they say and what a moderator took back. It's the live's own page that
// listens, with what the live's other pages have (public/stream/stream.js: naLive, irc, BOTS, CHANNEL).
//   criarPlateiaDaLive({ lugar, noAr(), mandar(d) → promise of whether it went })
const LISTA = 20e3, LOTE = 500, RECENTE = 30 * 60e3, FRESCA = 60e3
/* global BOTS, CHANNEL, irc, naLive, parseIrc */

/** One line of Twitch's as what the server hears: { fala } | { apagar } | { chegou } | { saiu } | null. */
export function lerLinha({ tags, prefix, command, trailing }, agora = Date.now()) {
  const login = prefix.split("!")[0].toLowerCase()
  if (command === "PRIVMSG") {
    const acao = trailing.startsWith("\u0001ACTION ") && trailing.endsWith("\u0001")
    return { fala: { login, id: tags["user-id"], texto: acao ? trailing.slice(8, -1) : trailing, m: tags.id, ...(tags.emotes && !acao && { emotes: tags.emotes }) }, quando: Number(tags["tmi-sent-ts"]) || agora }
  }
  if (command === "CLEARMSG") return tags["target-msg-id"] ? { apagar: { m: tags["target-msg-id"] } } : null
  if (command === "CLEARCHAT") return { apagar: trailing ? { login: trailing.toLowerCase(), segundos: Number(tags["ban-duration"]) || 0 } : { todos: true } }
  if (command === "JOIN") return { chegou: [login] }
  if (command === "353") return { chegou: trailing.toLowerCase().split(" ").filter(Boolean) }
  if (command === "PART") return { saiu: login }
  return null
}

export function criarPlateiaDaLive({ lugar, noAr, mandar }) {
  const presentes = new Set(), falou = new Map(), ids = new Map() // login → when they last talked · → Twitch's number
  let falas = [], apagar = [], espera = null, listado = 0, indo = false
  const gente = (l) => l && l !== CHANNEL && !l.startsWith("justinfan") && !BOTS.has(l)
  function pessoas() {
    const agora = Date.now(); for (const [l, em] of falou) if (agora - em > RECENTE) falou.delete(l)
    try { for (const k of Object.keys(localStorage)) if (k.startsWith("presenca:") && k !== "presenca:enviada") for (const [l, id] of Object.entries(JSON.parse(localStorage.getItem(k))?.ids ?? {})) ids.set(l.toLowerCase(), String(id)) } catch { /* without numbers, by name */ }
    return [...new Set([...naLive(), ...presentes, ...falou.keys()])].filter(gente).map((login) => ({ login, ...(ids.has(login) && { id: ids.get(login) }), ...(falou.has(login) && { ha: Math.round((agora - falou.get(login)) / 1000) }) }))
  }
  async function enviar() {
    clearTimeout(espera); espera = null
    if (!noAr() || indo) return
    const lista = performance.now() - listado > LISTA || !listado, d = { lugar, ...(apagar.length && { apagar }), ...(lista && { pessoas: pessoas() }), ...(falas.length && { falas: falas.slice(0, 50) }) }
    falas = []; apagar = []; indo = true
    const foi = await mandar(d); indo = false
    if (foi && lista) listado = performance.now(); if (!foi) console.warn("o mundo não soube da torcida")
    if (falas.length || apagar.length) logo()
  }
  const logo = () => (espera ??= setTimeout(enviar, LOTE)) // what comes together goes together
  function ouvir(linha) {
    const r = lerLinha(typeof linha === "string" ? parseIrc(linha) : linha); if (!r) return
    if (r.chegou) for (const l of r.chegou) presentes.add(l)
    if (r.saiu) presentes.delete(r.saiu)
    if (r.apagar) { const { m, login, todos } = r.apagar; falas = falas.filter((f) => !(todos || f.m === m || f.login === login)); if (login) { presentes.delete(login); falou.delete(login) } apagar.push(r.apagar); logo() }
    if (!r.fala || !gente(r.fala.login)) return
    const { login, id } = r.fala; if (id) ids.set(login, id)
    falou.set(login, Math.max(falou.get(login) ?? 0, r.quando))
    if (Date.now() - r.quando < FRESCA) { falas.push(r.fala); logo() } // older ones only say who is here
  }
  fetch(`https://recent-messages.robotty.de/api/v2/recent-messages/${CHANNEL}?limit=20&hide_moderation_messages=true&hide_moderated_messages=true`, { signal: AbortSignal.timeout(5000) })
    .then((r) => r.json()).then(({ messages = [] }) => { for (const l of messages) { const r = lerLinha(parseIrc(l)); if (r?.fala && gente(r.fala.login) && Date.now() - r.quando < RECENTE) { falou.set(r.fala.login, Math.max(falou.get(r.fala.login) ?? 0, r.quando)); if (r.fala.id) ids.set(r.fala.login, r.fala.id) } } }).catch(() => {}).finally(() => { listado = 0; logo() })
  irc(ouvir, { membership: true })
  setInterval(enviar, LISTA + 500)
  return { ouvir, pessoas, ar() { listado = 0; logo() } }
}
