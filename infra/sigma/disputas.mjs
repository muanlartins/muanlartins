// The viewers' matches kept for good (2026-12-05; Luan: "registrar … no site", in the Museu's Títulos and Ranking and on
// each viewer's page). The item "#pareamento" holds only the draw on screen and the last few as summaries
// (pareamento.mjs); here every draw is kept whole once it changes: its teams, the list it drew from (who took part),
// each match of it with its games, each game's goals and, when it came from the game (the Partidas dock), each
// player's numbers, and the champion. A series won is a title (Luan: "uma série também conta").
//
// In the table, one item per draw, "#disputa/<id>" with the record in `disputa` (`id` is the draw's id and its rematch's
// number: a rematch keeps the draw's id and plays again, a draw of its own here), and "#disputas" with `ids`, the set of
// every id, for GET /disputas. Their keys aren't logins ("#" never is one), so no viewer route reaches them, and the
// scans that list viewers skip them (no `lives`, no `minuto`). A redrawn draw is kept marked `refeito` and never shown.

import { LOGIN } from "./comum/http.mjs"

export const INDICE = "#disputas"
export const chave = (id) => `#disputa/${id}`
export const idDe = (sorteio) => `${sorteio.id}#${sorteio.revanches ?? 0}`
const diaDe = (t) => new Date(t).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" })

/** A draw (pareamento.mjs's sorteio) as kept: what the site needs, nothing of the scene's (seed, ranks, the reveal). */
export function registro(sorteio, extra = {}) {
  const s = sorteio
  return {
    id: idDe(s),
    em: s.em,
    dia: diaDe(s.em),
    formato: { tam: s.formato.tam, times: s.formato.times, tipo: s.formato.tipo, melhorDe: s.formato.melhorDe ?? 1, luan: !!s.formato.luan, ...(s.formato.estilo ? { estilo: s.formato.estilo } : {}), ...(s.formato.final ? { final: true } : {}), ...(s.formato.tamanhos ? { tamanhos: s.formato.tamanhos } : {}), ...(s.formato.descricao ? { descricao: s.formato.descricao } : {}) },
    // `dupla`: a rodízio's pair, made for its matches; its players are teams of one before them.
    times: s.times.map(({ nome, cor, detalhe, logins, dupla }) => ({ nome, cor, detalhe, logins, ...(dupla ? { dupla: true } : {}) })),
    nomes: s.nomes ?? {},
    // Who took part: everyone on the list the draw drew from (left out by the format too), and whoever came in later.
    inscritos: [...new Set([...(s.inscritos ?? []).map((i) => i.login), ...s.times.flatMap((t) => t.logins)])],
    partidas: s.partidas
      .filter((p) => !p.bye)
      .map(({ id, rodada, a, b, vencedor, melhorDe, jogos, terceiro, nome }) => ({ id, rodada, a, b, vencedor, melhorDe: melhorDe ?? 1, jogos: jogos ?? [], ...(terceiro ? { terceiro: true } : {}), ...(nome ? { nome } : {}) })),
    campeao: s.campeao ?? null,
    // Beyond the bracket (torneio.js): the tables and, once over, who took each place.
    ...(s.tabela ? { tabela: s.tabela } : {}),
    ...(s.podio ? { podio: s.podio } : {}),
    ...extra,
  }
}

/** Whether a kept draw shows: not redrawn, and some match of it played or decided. */
export const conta = (d) => !!d && !d.refeito && d.partidas.some((p) => p.vencedor !== null || p.jogos.length)

/** The kept draws that show, newest first. */
export const publicas = (lista) => lista.filter(conta).sort((x, y) => String(y.em).localeCompare(String(x.em)))

/**
 * The matches each viewer won in the kept draws (`lista`), by login: what their wins' Σ come from. The draws taken back
 * (`refeito`) gave none, and a match someone went through alone (a bye) isn't kept.
 */
export function vitoriasPorLogin(lista) {
  const r = {}
  for (const d of lista)
    if (d && !d.refeito) for (const p of d.partidas) if (p.vencedor !== null) for (const l of d.times[p.vencedor]?.logins ?? []) r[l] = (r[l] ?? 0) + 1
  return r
}

const inteiro = (x, max) => (Number.isInteger(Number(x)) && Number(x) >= 0 && Number(x) <= max ? Number(x) : 0)

/**
 * A game's players as the Pareamento dock sends them (each in-game name found among the match's two teams' logins, or
 * not): [{ login, nome, lado "a" | "b", gols, assistencias, defesas, chutes, pontos }], at most 8, cleaned. The MVP is
 * the game's: the most points on the winning side (`vencedor` "a" or "b").
 */
export function jogadoresDoJogo(lista, logins, vencedor) {
  if (!Array.isArray(lista)) return null
  const jogadores = lista.slice(0, 8).flatMap((j) => {
    if (!j || (j.lado !== "a" && j.lado !== "b")) return []
    const login = typeof j.login === "string" && LOGIN.test(j.login) && logins.includes(j.login) ? j.login : null
    const nome = String(j.nome ?? "").replace(/[\p{C}]/gu, "").trim().slice(0, 32)
    if (!login && !nome) return []
    return [{ login, nome, lado: j.lado, gols: inteiro(j.gols, 99), assistencias: inteiro(j.assistencias, 99), defesas: inteiro(j.defesas, 99), chutes: inteiro(j.chutes, 99), pontos: inteiro(j.pontos, 9999) }]
  })
  if (!jogadores.length) return null
  const melhor = jogadores.filter((j) => j.lado === vencedor).sort((x, y) => y.pontos - x.pontos)[0]
  return jogadores.map((j) => (j === melhor ? { ...j, mvp: true } : j))
}
