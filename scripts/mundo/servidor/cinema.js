// What's on at the world's cinema, as everybody in the world hears of it: the session Luan runs from the live's own dock
// (public/stream/cinema/painel.js). Read by the server, which passes nothing else on, and by the page.
//   { sessao, etapa, conteudo: { tipo, valor }, agito }
// The people in the world get the content itself when it's a channel or a video. Anything only his computer has (his
// browser, a tape at his pace, a page, a file) they watch through the live, which is showing it.
export const ETAPAS = ["antes", "fita", "conteudo", "intervalo"]
export const VALE = 60e3 // ms: with no word from the live for this long, the session is over
const CANAL = /^\w{1,25}$/, VIDEO = /^[\w-]{11}$/, SESSAO = /^[a-z0-9-]{1,40}$/
const LIVE = { tipo: "live", valor: "" }

/** A channel's name out of whatever the dock was given: a name or an address. */
const canalDe = (v) => String(v ?? "").trim().replace(/^(https?:\/\/)?(www\.)?twitch\.tv\//i, "").toLowerCase()
const videoDe = (v) => { const s = String(v ?? "").trim(); return /(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})(?![\w-])/.exec(s)?.[1] ?? s }

/** What the world may be told of a content. */
export function conteudoPublico(c, etapa) {
  if (etapa === "fita") return LIVE
  if (c?.tipo === "twitch" && CANAL.test(canalDe(c.valor))) return { tipo: "twitch", valor: canalDe(c.valor) }
  if (c?.tipo === "youtube" && VIDEO.test(videoDe(c.valor))) return { tipo: "youtube", valor: videoDe(c.valor) }
  return LIVE
}
/** A session fit to be passed on, or null. Whatever it came with besides is dropped. */
export function sessaoPublica(d) {
  if (!d || typeof d !== "object" || !SESSAO.test(d.sessao) || !ETAPAS.includes(d.etapa)) return null
  return { sessao: d.sessao, etapa: d.etapa, conteudo: conteudoPublico(d.conteudo, d.etapa), agito: Number.isSafeInteger(d.agito) && d.agito > 0 ? d.agito : 0 }
}
