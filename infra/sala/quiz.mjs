// The live's quiz (Luan, 2026-12-30: "um kahoot próprio… de maneira genérica"): the sets of questions he writes at
// /jogar/quiz and how a round of one is scored. Pure, like motor.mjs, which plays it.
//
// A set: { id, titulo, perguntas: [{ tipo, texto, opcoes?, certa, tempo, imagem?, quem?, dobro? }] }
// - tipo "opcoes" (2 to 4), "vf" (verdadeiro or falso) or "numero" (whoever gets closest);
// - certa: the right option's index, or the number;
// - imagem: a picture's https address; quem: a Twitch login whose character the screen shows as a silhouette.
//
// The sets live in the room's table, never in the repository: it's public, and so would the answers be.

export const LIMITES = { titulo: 80, texto: 160, opcao: 60, perguntas: 40, tempoMin: 8, tempoMax: 60 }
export const TEMPO = 20
const LOGIN = /^[a-z0-9_]{1,25}$/
const linha = (t, max) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, max)

/** A set as it's kept, or { erro, pergunta } saying what's missing (pergunta: which one, from 1). */
export function limparConjunto(c) {
  const id = /^[a-z0-9-]{1,60}$/.test(c?.id ?? "") ? c.id : null
  if (!id) return { erro: "id" }
  const titulo = linha(c.titulo, LIMITES.titulo)
  if (!titulo) return { erro: "titulo" }
  if (!Array.isArray(c.perguntas) || !c.perguntas.length || c.perguntas.length > LIMITES.perguntas) return { erro: "perguntas" }
  const perguntas = []
  for (const [i, q] of c.perguntas.entries()) {
    const erro = (e) => ({ erro: e, pergunta: i + 1 })
    const tipo = ["opcoes", "vf", "numero"].includes(q?.tipo) ? q.tipo : "opcoes"
    const texto = linha(q?.texto, LIMITES.texto)
    if (!texto) return erro("texto")
    const p = { tipo, texto, tempo: Math.min(LIMITES.tempoMax, Math.max(LIMITES.tempoMin, Math.round(Number(q.tempo)) || TEMPO)) }
    if (tipo === "numero") {
      if (typeof q.certa !== "number" || !Number.isFinite(q.certa)) return erro("certa")
      p.certa = q.certa
    } else {
      p.opcoes = tipo === "vf" ? ["Verdadeiro", "Falso"] : (Array.isArray(q.opcoes) ? q.opcoes : []).map((o) => linha(o, LIMITES.opcao))
      if (p.opcoes.length < 2 || p.opcoes.length > 4 || p.opcoes.some((o) => !o)) return erro("opcoes")
      if (!Number.isInteger(q.certa) || q.certa < 0 || q.certa >= p.opcoes.length) return erro("certa")
      p.certa = q.certa
    }
    if (q.imagem) {
      if (!/^https:\/\/\S{4,500}$/.test(q.imagem)) return erro("imagem")
      p.imagem = q.imagem
    }
    if (q.quem) {
      const quem = String(q.quem).trim().replace(/^@/, "").toLowerCase()
      if (!LOGIN.test(quem)) return erro("quem")
      p.quem = quem
    }
    if (q.dobro) p.dobro = true
    perguntas.push(p)
  }
  return { id, titulo, perguntas }
}

export const VALE = 1000
export const SEQUENCIA = 100 // more for each right answer in a row before this one, up to five
const PERTO = [1000, 800, 650, 500, 400, 300, 200]

/**
 * What each answer earns: { login: pontos }. `respostas`: { login: { valor, tempo } }, `seq`: right answers in a row so
 * far. A choice is worth 1000 at once, down to 500 at the last second; a number, by how close it came, whatever the
 * time: the exact one 1000, then by the order of the distances (the same distance, the same points).
 */
export function pontuar(p, respostas, seq = {}) {
  const k = p.dobro ? 2 : 1
  const ganhos = {}
  const acertou = {}
  if (p.tipo === "numero") {
    const dist = (r) => Math.abs(r.valor - p.certa)
    const ordem = [...new Set(Object.values(respostas).map(dist))].sort((a, b) => a - b)
    for (const [l, r] of Object.entries(respostas)) {
      const lugar = ordem.indexOf(dist(r))
      ganhos[l] = (PERTO[lugar] ?? 100) * k
      acertou[l] = lugar === 0
    }
    return { ganhos, acertou }
  }
  for (const [l, r] of Object.entries(respostas)) {
    acertou[l] = r.valor === p.certa
    ganhos[l] = acertou[l] ? Math.round((VALE * (1 - Math.min(1, r.tempo / (p.tempo * 1000)) / 2) + SEQUENCIA * Math.min(5, seq[l] ?? 0)) * k) : 0
  }
  return { ganhos, acertou }
}

/** Everyone by points: [{ login, pontos, lugar }], ties sharing the place. */
export function classificar(pontos) {
  const l = Object.entries(pontos).map(([login, p]) => ({ login, pontos: p })).sort((a, b) => b.pontos - a.pontos || (a.login < b.login ? -1 : 1))
  l.forEach((x, i) => (x.lugar = i && l[i - 1].pontos === x.pontos ? l[i - 1].lugar : i + 1))
  return l
}
