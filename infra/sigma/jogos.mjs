// The live's games kept for good (Luan, 2027-01-01: "registrado, nos perfis … e em algo como o museu … quem ganhou
// participou etc … uma foto do pódio"): each game of /jogar that came to its end (infra/sala), with who played, each
// one's place and what they did, and the picture of the podium. The live's page sends it with the key as the game ends
// (public/stream/jogos/registro.js): POST /jogo { jogo }, again if something changes (someone without Twitch linked to a
// login), then POST /jogo/foto { id, foto } and, from the dock, POST /jogo/apagar { id, apagado }, which hides it and can
// be undone. GET /jogos, public, is every one that shows, newest first, for the Museu and the viewers' pages.
//
// In the table, one item per game, "#jogo/<id>": `jogo` (the record), `em`, `foto` (the picture's file) and `apagado`;
// and "#jogos" with `ids`. A login that changes is changed here as in any item (renomear.mjs). The pictures go to the
// site's bucket, /fotos-jogos/ (the table is scanned whole by other routes, so they can't live in it).

import { createHash } from "node:crypto"
import { LOGIN } from "./comum/http.mjs"
import { filtrar } from "./filtro.mjs"

export const INDICE = "#jogos"
export const chave = (id) => `#jogo/${id}`
export const ID_DO_JOGO = /^[\w-]{6,64}$/
export const PASTA = "fotos-jogos"
export const NOMES = ["jokenpo", "faroeste", "danca", "quiz", "bomba", "desenho", "damas", "stop", "ultimodepe", "maldade"]
const FOTO_MAX = 1_500_000
const ANONIMO = /^([\p{L}\p{N}_. -]{1,20}) \(anon\)$/u

const inteiro = (x, max = 1e7) => (Number.isFinite(x) && x >= 0 ? Math.min(max, Math.round(x)) : null)
const texto = (x, max) => filtrar(String(x ?? "").replace(/\p{C}/gu, "").trim().slice(0, max)).texto
const NUMEROS = ["pontos", "certas", "palavras", "desenhos", "rodadas", "votos", "tomadas", "unicas", "paradas", "provas", "mortes", "passes", "passou"]

/** A record as it's kept, or null: { id, jogo, titulo?, total?, empate?, gente: [{ login | nome, lugar, … }] }, two people at least. */
export function limpar(r) {
  if (!r || !ID_DO_JOGO.test(String(r.id ?? "")) || !NOMES.includes(r.jogo) || !Array.isArray(r.gente)) return null
  const vistos = new Set()
  const gente = r.gente.slice(0, 200).flatMap((p) => {
    const login = String(p?.login ?? "")
    const anon = ANONIMO.exec(login)?.[1]
    if ((!anon && !LOGIN.test(login)) || vistos.has(login)) return []
    vistos.add(login)
    const numeros = Object.fromEntries(NUMEROS.map((c) => [c, inteiro(p[c])]).filter(([, v]) => v !== null))
    return [{ ...(anon ? { nome: texto(anon, 20) } : { login }), lugar: Number.isInteger(p.lugar) && p.lugar > 0 ? p.lugar : null, ...numeros, ...(p.maior && { maior: texto(p.maior, 24) }) }]
  })
  if (gente.length < 2) return null
  gente.sort((a, b) => (a.lugar ?? 1e9) - (b.lugar ?? 1e9))
  return { id: String(r.id), jogo: r.jogo, ...(r.titulo && { titulo: texto(r.titulo, 80) }), ...(inteiro(r.total) && { total: inteiro(r.total) }), ...(r.empate === true && { empate: true }), gente }
}

/** The picture's bytes, type and file name from its base64, or null: a WebP or a JPEG, never too big. */
export function lerFoto(id, base64) {
  if (!ID_DO_JOGO.test(String(id ?? "")) || typeof base64 !== "string" || base64.length > FOTO_MAX * 1.4) return null
  const corpo = Buffer.from(base64, "base64")
  const webp = corpo.toString("latin1", 0, 4) === "RIFF" && corpo.toString("latin1", 8, 12) === "WEBP"
  const jpeg = corpo[0] === 0xff && corpo[1] === 0xd8 && corpo[2] === 0xff
  if ((!webp && !jpeg) || corpo.length > FOTO_MAX) return null
  return { corpo, tipo: webp ? "image/webp" : "image/jpeg", arquivo: `${id}-${createHash("sha1").update(corpo).digest("hex").slice(0, 8)}.${webp ? "webp" : "jpg"}` }
}

const diaDe = (t) => new Date(t).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" })

/** The items as the site gets them, newest first. */
export const publicos = (itens) =>
  itens
    .filter((i) => i?.jogo && !i.apagado)
    .sort((a, b) => String(b.em).localeCompare(String(a.em)))
    .map((i) => ({ ...i.jogo, em: i.em, dia: diaDe(i.em), foto: i.foto ? `/${PASTA}/${i.foto}` : null }))
