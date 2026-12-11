/**
 * The published characters, who may use each and who is drawn as which (Luan's calls, 2026-12-08): the classic fan is
 * no longer drawn for anyone. Shared by the site, every OBS screen and the profile API (infra/perfil/elenco.mjs links
 * it), and kept equal to Codex's catalogo.json (scripts/torcedor/migrar_personagens.py checks it).
 *
 * - PADROES: anyone may pick them. Until 2026-12-10 whoever had none of their own was one of them (padraoDe, by
 *   rendezvous hashing on the login); since, they're the creator's plain default instead (receitaPadraoDe, below).
 * - ESPECIAIS: made for one person, theirs alone (login → character). The API refuses to save one for anybody else,
 *   and someone else's saved anyway is drawn as their default.
 * A character published later goes in one of the two, never both.
 */
export const PADROES = ["ktac3b14c1a3", "ktf126ffb1d4", "kt70067a9a18", "kt23d88bf6a5"]
export const ESPECIAIS = { muanlartins: "9pthekbh", duoiinggoo: "ktb04b0c17c9", lufe_0407: "kt6ee6456003", woody_fdp: "7uekvjjb", exp0nja: "ue7ramqy", leila_m_30: "3e17f421", neilahm: "334a09c0", o_jkxss: "r503eghf" }

/**
 * The ready-made characters as the creator's recipes (Luan, 2026-12-10: the four were the old models): each id stays
 * public (profiles, `P1:kt…` links) and is drawn as its fixed `K1:` code, on every screen (`exibido`, and
 * personagem.js's `carregar` for whoever opens the id itself). The recipes are `scripts/criador/prontos/<id>.json`;
 * scripts/criador.test.mjs keeps these codes equal to them (it prints the new code when one changes).
 */
export const PRONTOS = {
  ktac3b14c1a3: "K1:eyJ2IjoxLCJwZWxlIjoiI2U5YjQ4YSIsImNvcnBvIjp7ImZlbWluaW5vIjowLCJmb3J0ZSI6MC4zLCJjaGVpbmhvIjoxLCJhbHR1cmEiOjEsImNhYmVjYSI6MS4wNX0sInJvc3RvIjp7Im9saG9zIjoic2VyZW5vIiwiaXJpcyI6InNpbXBsZXMiLCJzb2JyYW5jZWxoYSI6Imdyb3NzYSIsImNpbGlvcyI6Im5lbmh1bSIsIm5hcml6IjoiYm90YW8iLCJib2NhIjoibGFyZ2EiLCJtYXJjYXMiOlsicnVib3IiXSwiY29yT2xob3MiOiIjMzMyMzFkIiwiY29yU29icmFuY2VsaGEiOiIjNWEzODI1Iiwib2xob3NUYW0iOjAsIm5hcml6VGFtIjowLjMsInF1ZWl4byI6MCwiYm9jaGVjaGEiOjAuNH0sInBlY2FzIjp7ImNhYmVsbyI6eyJpZCI6ImNhYmVsby1yYXNwYWRvIiwiY29yZXMiOlsiIzVhMzgyNSIsIiM1YTM4MjUiXX0sImNpbWEiOnsiaWQiOiJtYW5nYS1sb25nYSIsImNvcmVzIjpbIiNmNGY1ZjciLCIjZTAzMTMxIl19LCJiYWl4byI6eyJpZCI6ImNhbGNhIiwiY29yZXMiOlsiIzJiMmYzOCIsIiMyYjJmMzgiXX0sInBlcyI6eyJpZCI6InRlbmlzIiwiY29yZXMiOlsiIzVhMzgyNSIsIiMyYjJmMzgiXX0sImNoYXBldSI6eyJpZCI6ImNoYXBldS1jb3ppbmhlaXJvIiwiY29yZXMiOlsiI2Y0ZjVmNyJdfSwicGVzY29jbyI6eyJpZCI6ImxlbmNvLXBlc2NvY28iLCJjb3JlcyI6WyIjZTAzMTMxIl19LCJtYW8iOnsiaWQiOiJlc3BhdHVsYSIsImNvcmVzIjpbIiNjMDhiNWMiLCIjOGE1YTM2Il19fSwibGl2cmUiOlt7ImZvcm1hIjoiY2Fwc3VsYSIsIm9zc28iOiJjYWJlY2EiLCJwb3MiOlswLjAyNiwwLjA0NSwwLjE3Ml0sInJvdCI6WzAsMCw3OF0sImVzYyI6WzAuMDEyLDAuMDMsMC4wMTJdLCJjb3IiOiIjNWEzODI1IiwiZXNwZWxobyI6dHJ1ZX1dfQ",
  ktf126ffb1d4: "K1:eyJ2IjoxLCJwZWxlIjoiI2QyOWE2YyIsImNvcnBvIjp7ImZlbWluaW5vIjoxLCJmb3J0ZSI6MCwiY2hlaW5obyI6MC4yNSwiYWx0dXJhIjowLjk3LCJjYWJlY2EiOjF9LCJyb3N0byI6eyJvbGhvcyI6ImdyYW5kZSIsImlyaXMiOiJzaW1wbGVzIiwic29icmFuY2VsaGEiOiJmaW5hIiwiY2lsaW9zIjoibG9uZ29zIiwibmFyaXoiOiJwb250byIsImJvY2EiOiJwZXF1ZW5hIiwibWFyY2FzIjpbXSwiY29yT2xob3MiOiIjMzMyMzFkIiwiY29yU29icmFuY2VsaGEiOiIjOWFhM2I1Iiwib2xob3NUYW0iOjAuMSwibmFyaXpUYW0iOjAsInF1ZWl4byI6MCwiYm9jaGVjaGEiOjB9LCJwZWNhcyI6eyJjYWJlbG8iOnsiaWQiOiJjYWJlbG8tY29xdWUiLCJjb3JlcyI6WyIjOWFhM2I1IiwiIzdkODc5YyJdfSwiY2ltYSI6eyJpZCI6ImNhbWlzZXRhIiwiY29yZXMiOlsiI2ZmZDIzZiIsIiMxZjhhNGMiXX0sImJhaXhvIjp7ImlkIjoiY2FsY2EiLCJjb3JlcyI6WyIjM2Q1YTNhIiwiIzNkNWEzYSJdfSwicGVzIjp7ImlkIjoidGVuaXMiLCJjb3JlcyI6WyIjNWEzODI1IiwiIzJiMmYzOCJdfSwib2N1bG9zIjp7ImlkIjoib2N1bG9zLXJlZG9uZG9zIiwiY29yZXMiOlsiI2I1NDYyYiJdfSwib3JlbGhhcyI6eyJpZCI6ImFyZ29sYXMiLCJjb3JlcyI6WyIjYzlhMDYzIl19LCJtYW8iOnsiaWQiOiJ2YXJhLWRlLXBlc2NhIiwiY29yZXMiOlsiIzhhNWEzNiIsIiNmZjlmNDMiLCIjZjRmNWY3Il19fSwibGl2cmUiOltdfQ",
  kt70067a9a18: "K1:eyJ2IjoxLCJwZWxlIjoiI2QyOWE2YyIsImNvcnBvIjp7ImZlbWluaW5vIjowLCJmb3J0ZSI6MC44LCJjaGVpbmhvIjowLCJhbHR1cmEiOjEuMDIsImNhYmVjYSI6MX0sInJvc3RvIjp7Im9saG9zIjoiZmlubyIsImlyaXMiOiJzaW1wbGVzIiwic29icmFuY2VsaGEiOiJicmF2YSIsImNpbGlvcyI6Im5lbmh1bSIsIm5hcml6IjoidHJhY28iLCJib2NhIjoibGFyZ2EiLCJtYXJjYXMiOltdLCJjb3JPbGhvcyI6IiMzMzIzMWQiLCJjb3JTb2JyYW5jZWxoYSI6IiMxNzE4MWQiLCJvbGhvc1RhbSI6MCwibmFyaXpUYW0iOjAsInF1ZWl4byI6MC4zLCJib2NoZWNoYSI6MH0sInBlY2FzIjp7ImNhYmVsbyI6eyJpZCI6ImNhYmVsby1jdXJ0byIsImNvcmVzIjpbIiMxNzE4MWQiLCIjMTcxODFkIl19LCJjaW1hIjp7ImlkIjoiY2FtaXNldGEiLCJjb3JlcyI6WyIjZjRmNWY3IiwiIzJmMzQ0MiJdfSwiYmFpeG8iOnsiaWQiOiJjYWxjYSIsImNvcmVzIjpbIiMzYjJhMjAiLCIjM2IyYTIwIl19LCJwZXMiOnsiaWQiOiJ0ZW5pcyIsImNvcmVzIjpbIiM1YTM4MjUiLCIjMmIyZjM4Il19LCJjaGFwZXUiOnsiaWQiOiJiYW5kYW5hLXBpcmF0YSIsImNvcmVzIjpbIiNlMDMxMzEiXX0sIm9yZWxoYXMiOnsiaWQiOiJhcmdvbGFzIiwiY29yZXMiOlsiI2ZmZDIzZiJdfX0sImxpdnJlIjpbeyJmb3JtYSI6ImNvbmUiLCJvc3NvIjoiY2FiZWNhIiwicG9zIjpbMCwtMC4wMTUsMC4xNjVdLCJyb3QiOlsxODAsMCwwXSwiZXNjIjpbMC4wMTYsMC4wMywwLjAxNl0sImNvciI6IiMxNzE4MWQiLCJlc3BlbGhvIjpmYWxzZX0seyJmb3JtYSI6ImNpbGluZHJvIiwib3NzbyI6ImNhYmVjYSIsInBvcyI6Wy0wLjA2LDAuMDg1LDAuMTVdLCJyb3QiOls5MCwwLC0yNV0sImVzYyI6WzAuMDMyLDAuMDEsMC4wMjhdLCJjb3IiOiIjMTcxODFkIiwiZXNwZWxobyI6ZmFsc2V9XX0",
  kt23d88bf6a5: "K1:eyJ2IjoxLCJwZWxlIjoiI2Y2YzlhNCIsImNvcnBvIjp7ImZlbWluaW5vIjowLjQsImZvcnRlIjowLCJjaGVpbmhvIjowLCJhbHR1cmEiOjAuOTgsImNhYmVjYSI6MX0sInJvc3RvIjp7Im9saG9zIjoiZ3JhbmRlIiwiaXJpcyI6ImdyYW5kZSIsInNvYnJhbmNlbGhhIjoicmV0YSIsImNpbGlvcyI6Im5lbmh1bSIsIm5hcml6IjoicG9udG8iLCJib2NhIjoicGVxdWVuYSIsIm1hcmNhcyI6W10sImNvck9saG9zIjoiIzFmOGE0YyIsImNvclNvYnJhbmNlbGhhIjoiIzE3MTgxZCIsIm9saG9zVGFtIjowLCJuYXJpelRhbSI6MCwicXVlaXhvIjowLCJib2NoZWNoYSI6MH0sInBlY2FzIjp7ImNhYmVsbyI6eyJpZCI6ImNhYmVsby1tZWRpbyIsImNvcmVzIjpbIiMxNzE4MWQiLCIjMTcxODFkIl19LCJjaW1hIjp7ImlkIjoiY2FtaXNldGEtZ29sYS12IiwiY29yZXMiOlsiIzJiMmYzOCIsIiNmZjVjOWEiXX0sImJhaXhvIjp7ImlkIjoiY2FsY2EiLCJjb3JlcyI6WyIjMjQzNjRmIiwiIzI0MzY0ZiJdfSwicGVzIjp7ImlkIjoidGVuaXMiLCJjb3JlcyI6WyIjZjJmMmVlIiwiI2ZmNWM5YSJdfSwiY2hhcGV1Ijp7ImlkIjoiYm9uZSIsImNvcmVzIjpbIiNmZjVjOWEiLCIjZjRmNWY3Il19LCJvcmVsaGFzIjp7ImlkIjoiZm9uZS1taWNyb2ZvbmUiLCJjb3JlcyI6WyIjZjRmNWY3IiwiIzAwMTQ0NyJdfSwibWFvIjp7ImlkIjoic2thdGUiLCJjb3JlcyI6WyIjZmZkMjNmIiwiIzJiMmYzOCJdfX0sImxpdnJlIjpbXX0",
}
/** The recipe a ready-made character is drawn as, or null for any other id. */
export const receitaDoPronto = (id) => (typeof id === "string" && Object.hasOwn(PRONTOS, id) ? PRONTOS[id] : null)
/** The ready-made character whose recipe `ref` is, or null. */
export const prontoDaReceita = (ref) => Object.keys(PRONTOS).find((id) => PRONTOS[id] === ref) ?? null

/** Each one's name as shown (catalogo.json's `nomes`; a character's own personagem.json may name its file instead). */
export const NOMES = {
  ktac3b14c1a3: "Cozinheiro", ktf126ffb1d4: "Pescadora", kt70067a9a18: "Pirata", kt23d88bf6a5: "Skatista",
  "9pthekbh": "Frieren", ktb04b0c17c9: "Pássaro Gigachad", kt6ee6456003: "João Frango", "7uekvjjb": "Gragas",
  ue7ramqy: "Exp0nja", "3e17f421": "Leila", "334a09c0": "Neila", r503eghf: "Killua",
}

/** Whose a special character is (character → login), null for a default. */
const DONO = Object.fromEntries(Object.entries(ESPECIAIS).map(([login, id]) => [id, login]))
export const donoDe = (id) => DONO[id] ?? null
/** Whether `id` is a published character. */
export const doElenco = (id) => typeof id === "string" && (PADROES.includes(id) || id in DONO)
const norm = (login) => String(login ?? "").trim().toLowerCase()
/** Whether `login` may use `id`: a default, or their own special. */
export const podeUsar = (id, login) => PADROES.includes(id) || (id in DONO && DONO[id] === norm(login))
/** What `login` may pick on /perfil: their specials first, then the defaults. */
export const escolhas = (login) => [...Object.entries(ESPECIAIS).filter(([l]) => l === norm(login)).map(([, id]) => id), ...PADROES]

// FNV-1a, 32 bits, mixed: the same number in every browser, OBS and Node, with no async crypto.
function fnv(texto) {
  let h = 0x811c9dc5
  for (const c of new TextEncoder().encode(texto)) h = Math.imul(h ^ c, 0x01000193) >>> 0
  // murmur3's finaliser: FNV alone leaves logins that differ in their last letters too close
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0
  return (h ^ (h >>> 16)) >>> 0
}
/** The default `login` is drawn as (an anonymous fan, no login: the first). */
export function padraoDe(login) {
  const l = norm(login)
  if (!l) return PADROES[0]
  let melhor = PADROES[0], nota = -1
  for (const id of PADROES) {
    const n = fnv(`${l}|${id}`)
    if (n > nota) {
      nota = n
      melhor = id
    }
  }
  return melhor
}

/**
 * A character made in the creator, by reference (personagem.js's REF_RECEITA, repeated here so this file stays alone
 * for the profile API): "K1:…" a recipe someone saved (`aparencia.receita`), "KP:<login>" that login's plain default.
 */
const REF_RECEITA = /^(K1:[A-Za-z0-9_-]{8,6000}|KP:[a-z0-9_]{1,25})$/
export const ehReceita = (ref) => typeof ref === "string" && REF_RECEITA.test(ref)
/** The plain default of the creator for `login` (Luan, 2026-12-10: whoever makes no character is plain, and each one different). */
export const receitaPadraoDe = (login) => `KP:${norm(login).replace(/[^a-z0-9_]/g, "").slice(0, 25) || "anonimo"}`
/**
 * Who someone is drawn as: the character their profile saved when they may use it (one of PADROES, as its recipe,
 * PRONTOS; or their own special), else the recipe they made in the creator, else the creator's plain default drawn
 * from their login.
 */
export function exibido(aparencia, login) {
  const a = aparencia && typeof aparencia === "object" ? aparencia : {}
  if (typeof a.personagem === "string" && podeUsar(a.personagem, login)) return receitaDoPronto(a.personagem) ?? a.personagem
  if (typeof a.receita === "string" && a.receita.startsWith("K1:") && ehReceita(a.receita)) return a.receita
  return receitaPadraoDe(login)
}
