/**
 * The published characters, who may use each and who is drawn as which (Luan's calls, 2026-12-08): the classic fan is
 * no longer drawn for anyone. Shared by the site, every OBS screen and the profile API (infra/perfil/elenco.mjs links
 * it), and kept equal to Codex's catalogo.json (scripts/torcedor/migrar_personagens.py checks it).
 *
 * - PADROES: anyone may use them, and whoever has none of their own is one of them, the same one on every screen:
 *   picked from the login by rendezvous hashing (each default scores the login, the highest wins), so adding a default
 *   changes only the people it wins, and nothing is ever written to a profile for it.
 * - ESPECIAIS: made for one person, theirs alone (login → character). The API refuses to save one for anybody else,
 *   and someone else's saved anyway is drawn as their default.
 * A character published later goes in one of the two, never both.
 */
export const PADROES = ["ktac3b14c1a3", "ktf126ffb1d4", "kt70067a9a18", "kt23d88bf6a5"]
export const ESPECIAIS = { muanlartins: "9pthekbh", duoiinggoo: "ktb04b0c17c9", lufe_0407: "kt6ee6456003", woody_fdp: "7uekvjjb", exp0nja: "ue7ramqy", leila_m_30: "9z67copf", neilahm: "ml1f0jri", o_jkxss: "vurxdz77" }

/** Each one's name as shown (catalogo.json's `nomes`; a character's own personagem.json may name its file instead). */
export const NOMES = {
  ktac3b14c1a3: "Cozinheiro", ktf126ffb1d4: "Pescadora", kt70067a9a18: "Pirata", kt23d88bf6a5: "Skatista",
  "9pthekbh": "Frieren", ktb04b0c17c9: "Pássaro Gigachad", kt6ee6456003: "João Frango", "7uekvjjb": "Gragas",
  ue7ramqy: "Exp0nja", "9z67copf": "Mamuska", ml1f0jri: "Mamãe Noel", vurxdz77: "Killua",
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

/** The character someone is drawn as: the one their profile saved when they may use it, else their default. */
export function exibido(aparencia, login) {
  const id = aparencia && typeof aparencia === "object" ? aparencia.personagem : null
  return typeof id === "string" && podeUsar(id, login) ? id : padraoDe(login)
}
