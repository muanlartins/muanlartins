// The support in the Ringue (Luan, 2026-12-18: the chat cheers and throws money "como apoio", never as a bet, and
// "quem tiver mais apoio pode ter mais chance de ganhar"). Pure rules, no page, tested by scripts/ringue-apoio.test.mjs:
//
// - a viewer cheers for one side, "!vermelho", "!azul" or "!torco <nome>", and may change sides until the bell;
// - what a cheer weighs grows slowly with their Σ, as a goal's dedication does (sigma.js's `peso`: a log, so a newcomer
//   counts too). Nothing is spent, ever;
// - cheering again (10 s apart) adds a fifth of it, until it's doubled;
// - the first bell closes the sides: from there on nobody changes theirs, but whoever comes still picks one, and every
//   cheer still counts in the odds, which are read again at each round's bell (luta.js; Luan, 2026-12-29: "alguma
//   interação com o chat"). The two fighters don't count;
// - the noise (`criarBarulho`): what the chat cheers from one bell to the next. The louder side's fighter begins the
//   round with the special ready.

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

/** The style a fighter picks for themselves in the chat, "!estilo pegador" (an id of luta.js's ESTILOS), or null. */
export function estiloDaMensagem(texto, estilos) {
  const m = /^!estilo\s+(.+)$/iu.exec(String(texto ?? "").trim())
  const quer = simples(m?.[1])
  if (quer.length < 3) return null
  return Object.keys(estilos).find((id) => simples(id).startsWith(quer) || simples(estilos[id].nome).startsWith(quer)) ?? null
}

/**
 * The noise of a round. Each person's cheers count less and less (1, 1/2, 1/3…), and a side's sum is divided by the
 * square root of how many are behind it: the big crowd still has the edge, and a small one that doesn't stop can win it.
 */
export function criarBarulho() {
  const quem = new Map() // login → { lado, vezes }
  return {
    gritar(login, lado) {
      const p = quem.get(login)
      if (p?.lado === lado) p.vezes++
      else quem.set(login, { lado, vezes: 1 })
    },
    /** { a, b, lider: "a" | "b" | null (nobody, or even) }; `torcida`: how many are behind each side. */
    total(torcida = { a: 0, b: 0 }) {
      const t = { a: 0, b: 0 }
      const n = { a: torcida.a, b: torcida.b }
      const vieram = { a: 0, b: 0 }
      for (const p of quem.values()) {
        for (let i = 1; i <= p.vezes; i++) t[p.lado] += 1 / i
        vieram[p.lado]++
      }
      for (const k of ["a", "b"]) t[k] /= Math.sqrt(Math.max(1, n[k], vieram[k]))
      return { ...t, lider: Math.abs(t.a - t.b) < 0.05 ? null : t.a > t.b ? "a" : "b" }
    },
    zerar: () => quem.clear(),
  }
}

/** The support of one fight. `gente`: what was kept of it (login → { lado, sigma, vezes, em, nome }). */
export function criarApoio({ lutadores, gente = {} }) {
  const todos = new Map(Object.entries(gente))
  const pesoDe = (p) => 10 * (1 + Math.log(1 + Math.max(0, p.sigma || 0))) * (1 + Math.min(CHEIO, p.vezes || 0) / CHEIO)
  let fechado = false // the first bell rang: nobody changes sides
  return {
    todos,
    fecharLados: () => (fechado = true),
    /** A cheer: { conta, novo, mudou }; `conta` false when it changes nothing (a fighter, or too soon). */
    torcer(login, lado, { nome = login, em = Date.now() } = {}) {
      if (login === lutadores.a || login === lutadores.b) return { conta: false }
      const p = todos.get(login)
      if (!p) {
        todos.set(login, { lado, nome, sigma: 0, vezes: 0, em })
        return { conta: true, novo: true }
      }
      if (p.lado !== lado) {
        if (fechado) return { conta: false, preso: p.lado }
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
