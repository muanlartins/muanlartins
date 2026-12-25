// The support in the Ringue (Luan, 2026-12-18: the chat cheers and throws money "como apoio", never as a bet, and
// "quem tiver mais apoio pode ter mais chance de ganhar"). Pure rules, no page, tested by scripts/ringue-apoio.test.mjs:
//
// - a viewer cheers for one side, "!vermelho", "!azul" or "!torco <nome>", and may change sides until the bell;
// - what a cheer weighs grows slowly with their Σ, as a goal's dedication does (sigma.js's `peso`: a log, so a newcomer
//   counts too). Nothing is spent, ever;
// - cheering again (10 s apart) adds a fifth of it, until it's doubled;
// - the bell closes it: what comes later is only noise. The two fighters don't count.

export const ESPERA = 10e3
const CHEIO = 5 // the repeats that count

/** A name without accents, spaces, @ or case, to compare. */
const simples = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f\s@]/g, "").toLowerCase()

/** Which side a chat line cheers for ("a" red, "b" blue), or null. `lutadores`: { a: login, b: login }. */
export function ladoDaMensagem(texto, lutadores) {
  const m = /^!(\p{L}+)\s*(.*)$/u.exec(String(texto ?? "").trim())
  if (!m) return null
  const comando = simples(m[1])
  if (comando === "vermelho") return "a"
  if (comando === "azul") return "b"
  if (!["torco", "torcida", "apoio"].includes(comando)) return null
  const quem = simples(m[2].replace(/^(pro|pra|pelo|pela|para)\s+(o\s+|a\s+)?/i, ""))
  if (!quem) return null
  if (quem === "vermelho") return "a"
  if (quem === "azul") return "b"
  const [a, b] = [simples(lutadores.a), simples(lutadores.b)]
  if (quem === a) return "a"
  if (quem === b) return "b"
  // the start of one name, and of only one
  const bate = (nome) => quem.length >= 3 && nome.startsWith(quem)
  return bate(a) === bate(b) ? null : bate(a) ? "a" : "b"
}

/** The support of one fight. `gente`: what was kept of it (login → { lado, sigma, vezes, em, nome }). */
export function criarApoio({ lutadores, gente = {} }) {
  const todos = new Map(Object.entries(gente))
  const pesoDe = (p) => 10 * (1 + Math.log(1 + Math.max(0, p.sigma || 0))) * (1 + Math.min(CHEIO, p.vezes || 0) / CHEIO)
  return {
    todos,
    /** A cheer: { conta, novo, mudou }; `conta` false when it changes nothing (a fighter, or too soon). */
    torcer(login, lado, { nome = login, em = Date.now() } = {}) {
      if (login === lutadores.a || login === lutadores.b) return { conta: false }
      const p = todos.get(login)
      if (!p) {
        todos.set(login, { lado, nome, sigma: 0, vezes: 0, em })
        return { conta: true, novo: true }
      }
      if (p.lado !== lado) {
        Object.assign(p, { lado, em, vezes: 0 })
        return { conta: true, mudou: true }
      }
      if (em - p.em < ESPERA) return { conta: false }
      p.em = em
      p.vezes = Math.min(CHEIO, p.vezes + 1)
      return { conta: true }
    },
    sigma(login, valor) {
      const p = todos.get(login)
      if (p) p.sigma = valor
    },
    /** Each side's support and how many are behind it. */
    total() {
      const t = { a: 0, b: 0, gente: { a: 0, b: 0 } }
      for (const p of todos.values()) {
        t[p.lado] += pesoDe(p)
        t.gente[p.lado]++
      }
      return { ...t, a: Math.round(t.a), b: Math.round(t.b) }
    },
    guardar: () => Object.fromEntries(todos),
  }
}
