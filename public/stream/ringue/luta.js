// The ring's fight (Luan, 2026-12-18, from the Oficina: "a luta tem que ser aleatória, mas bem pensada, com uma
// animação de luta muito boa e um algoritmo bom pra decidir a luta"; the chat cheers and throws money as support,
// never as a bet, and "quem tiver mais apoio pode ter mais chance de ganhar"; 2026-12-29: "melhor equilíbrio na luta,
// diferentes estilos, poderes e combos de soco, mais dinamismo nos rounds (rounds de 30s com pancadaria intensa)").
// Pure: no page, no clock, no three.js, so scripts can run thousands of fights and the page plays the one it gets.
//
// Three steps, so the result is fair, the chat matters until the last bell, and the fight still looks like a story:
// 1. WHO WINS is one number, drawn once from the seed, against odds anyone can read: 50% each, moved by the support up
//    to ±20 points (`chances(apoio)`). The number never changes; the odds are read again at each round's bell, so
//    support that comes during the fight still counts.
// 2. HOW is a simulation, exchange by exchange. Each fighter has a style (ESTILOS: what they throw, how hard, how often
//    they slip away), stamina (fôlego), guard and momentum (embalo). Punches landed in a row are a combo, which hits
//    harder and harder. Landing and taking punches fills the special (`gas`, 0..100); full, they let their style's
//    power go (PODERES). Whoever is losing badly gets desperation, so comebacks happen. Knockdowns stop the round's
//    clock for the count.
// 3. At each bell, `criarLuta().planejar` simulates the rest of the fight many times from where it stands, keeps those
//    the drawn fighter wins, and plays the next round of the best story among them (`drama`). How it should end (which
//    round, knockout or cards) is drawn from the seed too, so the fights don't all end alike.
//
// The styles are even: over thousands of free simulations each beats each other about half the time
// (scripts/ringue-luta.test.mjs holds them to it).

/** A seeded random generator (mulberry32): the same seed, the same fight. */
export function aleatorio(semente) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const limitar = (x, a, b) => Math.min(b, Math.max(a, x))
const outro = (k) => (k === "a" ? "b" : "a")
const LADOS = ["a", "b"]

/** The punches: cost in stamina, damage, how often they land, and how long until the next one can follow (s). */
export const GOLPES = {
  jab: { nome: "Jab", dano: 5, acerto: 0.68, folego: 1, dur: 0.25 },
  direto: { nome: "Direto", dano: 9, acerto: 0.56, folego: 1.7, dur: 0.29 },
  gancho: { nome: "Gancho", dano: 13, acerto: 0.46, folego: 2.3, dur: 0.34 },
  upper: { nome: "Uppercut", dano: 17, acerto: 0.38, folego: 3, dur: 0.4 },
}

// What a fighter throws in one go. `clipe`: a whole combination captured in one take (movimentos.json), its punches
// `ritmo` seconds apart, as the boxer threw them; without it, one clip a punch. `corpo`: which ones go to the body.
const COMBOS = {
  jab: { golpes: ["jab"] },
  direto: { golpes: ["direto"] },
  gancho: { golpes: ["gancho"] },
  upper: { golpes: ["upper"] },
  dois_jabs: { golpes: ["jab", "jab"] },
  um_dois: { golpes: ["jab", "direto"], clipe: "boxe_um_dois", ritmo: [0.25] },
  tres_retos: { golpes: ["direto", "jab", "direto"], clipe: "boxe_tres", ritmo: [0.28, 0.32] },
  tres_curvos: { golpes: ["direto", "gancho", "direto"], clipe: "boxe_tres_2", ritmo: [0.25, 0.32] },
  gancho_direto: { golpes: ["gancho", "direto"], clipe: "boxe_gancho_direto", ritmo: [0.22] },
  corpo_upper: { golpes: ["direto", "gancho", "upper"], clipe: "boxe_corpo_upper", ritmo: [0.2, 0.44], corpo: [1, 1, 0] },
  jab_gancho_upper: { golpes: ["jab", "gancho", "upper"] },
  metralha: { golpes: ["jab", "direto", "jab", "direto", "gancho"] },
}

/**
 * The styles: what each fighter is like. `forca` (damage), `mira` (landing), `agressao` (starting the exchange),
 * `agilidade` (dodging), `guarda`, `contra` (punishing a dodge), `queixo` (what they take), `combos` (what they like to
 * throw, by weight) and `poder` (their special). `queixo` is what evens them out.
 */
// TODO(Luan): nomes dos estilos e dos especiais são rascunho, revisar
export const ESTILOS = {
  pegador: {
    nome: "Pegador", frase: "Bate pouco, bate forte", poder: "marretada",
    forca: 1.32, mira: 0.94, agressao: 0.82, agilidade: 0.72, guarda: 0.56, contra: 0.3, queixo: 1.165,
    combos: { direto: 1.2, gancho: 2.2, upper: 1.8, gancho_direto: 2.4, corpo_upper: 1.8, tres_curvos: 1 },
  },
  tecnico: {
    nome: "Técnico", frase: "Jab, distância e paciência", poder: "mil_jabs",
    forca: 0.94, mira: 1.12, agressao: 1, agilidade: 1.08, guarda: 0.6, contra: 0.34, queixo: 0.918,
    combos: { jab: 1.4, dois_jabs: 1.8, um_dois: 3, tres_retos: 2.4, metralha: 0.8, direto: 0.8 },
  },
  pressao: {
    nome: "Pressão", frase: "Não para de vir pra cima", poder: "avalanche",
    forca: 0.86, mira: 1, agressao: 1.36, agilidade: 0.86, guarda: 0.5, contra: 0.26, queixo: 1.055,
    combos: { metralha: 2.2, tres_retos: 1.8, tres_curvos: 2, corpo_upper: 2, um_dois: 1.2, jab_gancho_upper: 1.4 },
  },
  contragolpe: {
    nome: "Contragolpe", frase: "Espera o erro e cobra", poder: "espelho",
    forca: 1.06, mira: 1.04, agressao: 0.74, agilidade: 1.5, guarda: 0.58, contra: 0.72, queixo: 0.963,
    combos: { jab: 1, um_dois: 2, gancho_direto: 2, direto: 1.6, gancho: 1, tres_curvos: 1 },
  },
  malandro: {
    nome: "Malandragem", frase: "Ninguém sabe de onde vem", poder: "piao",
    forca: 1.04, mira: 0.98, agressao: 1.06, agilidade: 1.24, guarda: 0.46, contra: 0.42, queixo: 1.166,
    combos: { upper: 1.6, gancho: 1.6, jab_gancho_upper: 2, dois_jabs: 1, corpo_upper: 1.6, gancho_direto: 1.4 },
  },
}

/**
 * The specials, one a style. `golpes`: [punch, seconds until the next, share of the special's damage]; `defesa`: how
 * often it's survived whole (blocked or slipped). `clipes`: as COMBOS, the captured takes its punches come from.
 */
export const PODERES = {
  marretada: { nome: "Marretada", dano: 27, defesa: 0.24, golpes: [["upper", 0.7, 1]] },
  mil_jabs: { nome: "Mil jabs", dano: 24, defesa: 0, golpes: [...Array.from({ length: 10 }, (_, i) => [i % 2 ? "direto" : "jab", i === 9 ? 0.2 : 0.13, 0.06]), ["direto", 0.6, 0.4]] },
  avalanche: { nome: "Avalanche", dano: 24, defesa: 0, golpes: [["direto", 0.25, 0.1], ["gancho", 0.32, 0.13], ["direto", 0.42, 0.13], ["direto", 0.2, 0.1], ["gancho", 0.44, 0.14], ["upper", 0.6, 0.4]], clipes: [["boxe_tres_2", 3], ["boxe_corpo_upper", 3]] },
  espelho: { nome: "Espelho", dano: 25, defesa: 0.1, vazios: 3, golpes: [["direto", 0.7, 1]] },
  piao: { nome: "Pião", dano: 27, defesa: 0.24, golpes: [["gancho", 0.7, 1]] },
}
export const PREPARO = 1.25 // from the special's call to its first punch (s)

/** The style a login has when nobody chose one: always the same for the same person. */
export function estiloDe(login) {
  let h = 2166136261
  for (const c of String(login ?? "")) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  const ids = Object.keys(ESTILOS)
  return ids[((h ^ (h >>> 13)) >>> 0) % ids.length]
}

/** Each side's chance to win, from the support (any numbers: cheers counted, Σ thrown): { a, b } summing 1. */
export function chances(apoio = { a: 0, b: 0 }, { teto = 0.2 } = {}) {
  const total = (apoio.a || 0) + (apoio.b || 0)
  const parte = total > 0 ? (apoio.a || 0) / total : 0.5
  const a = 0.5 + (parte - 0.5) * 2 * teto
  return { a, b: 1 - a }
}

// how much of a punch's damage counts, for rounds of a second (fitted by the share of knockouts and knockdowns)
const ESCALA = 5.7
const CONTAGEM = 0.62 // seconds a number

const novo = (estilo) => ({ estilo, vida: 100, folego: 100, guarda: ESTILOS[estilo].guarda, embalo: 0, gas: 0, quedas: 0, quedasNoRound: 0, pontos: 0, golpes: 0, acertos: 0, dano: 0, seguidos: 0, maiorCombo: 0, especiais: 0 })
const copiar = (F) => ({ a: { ...F.a }, b: { ...F.b } })
const redondo = (x) => Math.round(x * 100) / 100

/**
 * From the bell of round `de` on, exchange by exchange, until round `ate` or the end. `F`: both fighters as they stand
 * (not touched). `inicio`: that bell's time. `apoio`: side a's odds, which weigh a little on every exchange. `puxa`:
 * -1..1, a hand on the scales towards b or a, for a story that must end as drawn. Returns { rounds: [{ eventos, F }],
 * fim } (fim: { vencedor, como, round, t } or null), each round with its events and the fighters after it.
 *
 * Events have `t`, seconds from the first bell, and `tipo`:
 *   sino { round, final }, golpe { de, golpe, resultado: "acerto" | "bloqueio" | "esquiva", dano, critico, combo, i,
 *   seguidos (landed in a row, this one in), seq? (the captured clip the combination plays), si? (its place in it),
 *   corpo?, troca?, contra?, poder?, ultimo? }, trocacao { de, n } (toe to toe: the next n punches come from both),
 *   contra { de } (a counter after a dodge, followed by its golpe), especial { de, poder, defendido, dura } (its
 *   punches come PREPARO later), queda { quem }, contagem { quem, n }, levanta { quem, final }, nocaute { quem },
 *   fimRound { round, cartao, pontos }, fim { vencedor, como, pontos }, passo { de } (circling).
 * `final` is when the round ends by the clock, which stops for a count. Every event carries the state after it:
 * `vida`, `folego` and `gas` per side.
 */
function lutar(r, F0, { de: primeiro = 1, ate = 3, rounds = 3, duracao = 30, intervalo = 8, inicio = 0, apoio = 0.5, pesoApoio = 0.12, puxa = 0 }) {
  const F = copiar(F0)
  const escalaDano = ESCALA / duracao
  const E = { a: ESTILOS[F.a.estilo], b: ESTILOS[F.b.estilo] }
  const saida = []
  let eventos = []
  let fim = null
  let dano = null // dealt by each in the round
  let final = 0
  const estado = () => ({
    vida: { a: Math.round(F.a.vida), b: Math.round(F.b.vida) },
    folego: { a: Math.round(F.a.folego), b: Math.round(F.b.folego) },
    gas: { a: Math.round(F.a.gas), b: Math.round(F.b.gas) },
  })
  const ev = (t, tipo, o = {}) => eventos.push({ t: redondo(t), tipo, ...o, ...estado() })
  // the support on an exchange: +bonus for a, −bonus for b
  const bonus = (k) => (k === "a" ? 1 : -1) * ((apoio - 0.5) * 2 * pesoApoio + puxa * 0.45)
  // desperation: how far behind on health (0..1)
  const desespero = (k) => limitar((F[outro(k)].vida - F[k].vida) / 60, 0, 1)
  const sortear = (pares) => {
    let x = r() * pares.reduce((s, [, p]) => s + p, 0)
    return (pares.find(([, p]) => (x -= p) < 0) ?? pares[0])[0]
  }

  for (let round = primeiro; round <= ate && !fim; round++) {
    eventos = []
    let t = inicio
    final = inicio + duracao
    ev(t, "sino", { round, final })
    for (const k of LADOS) {
      F[k].quedasNoRound = 0
      F[k].seguidos = 0
    }
    dano = { a: 0, b: 0 }
    t += (round === 1 ? 1.3 : 2.1) + r() * 0.3 // they come out and meet
    while (t < final - 0.5 && !fim) {
      // a full special goes at the next chance, and whoever needs it more doesn't wait
      const cheio = LADOS.filter((k) => F[k].gas >= 100).sort((x, y) => F[x].vida - F[y].vida)[0]
      if (cheio && final - t > PREPARO + 2.4 && r() < 0.45 + desespero(cheio) * 0.5) {
        t = especial(cheio, t)
        if (fim) break
        t += 0.35 + r() * 0.2
        continue
      }
      // who attacks: aggression, stamina, momentum, support, desperation
      const peso = (k) => E[k].agressao * (0.5 + F[k].folego / 200) * (1 + F[k].embalo * 0.3) * (1 + bonus(k)) * (1 + desespero(k) * 0.55)
      const pa = peso("a")
      const at = r() < pa / (pa + peso("b")) ? "a" : "b"
      const df = outro(at)
      // toe to toe: both throw at once, nobody steps back; more when both are hurt, and the last seconds are all of it
      const quente = limitar((160 - F.a.vida - F.b.vida) / 200, 0, 0.28) + (final - t < 8 ? 0.3 : 0)
      if (r() < 0.15 + quente && F[at].folego > 15 && F[df].folego > 15) {
        const n = 5 + Math.floor(r() * 5)
        ev(t, "trocacao", { de: at, n })
        let vez = at
        for (let i = 0; i < n && !fim; i++) {
          const g = sortear([["direto", 3], ["gancho", 3], ["jab", 1.5], ["upper", 1.2]])
          const res = soco(vez, g, t, { combo: n, i, troca: true })
          if (F[outro(vez)].vida <= 0) {
            t = queda(outro(vez), t + 0.25)
            break
          }
          t += res.critico ? 0.42 : 0.17 + r() * 0.06
          vez = outro(vez)
        }
        t += 0.15
      } else {
        // a combination, and another on its heels while it's working
        for (let emenda = 0; emenda < 4 && !fim; emenda++) {
          const [seguiu, ateT] = sequencia(at, t)
          t = ateT
          if (!seguiu || r() > 0.42 + F[at].embalo * 0.3 + desespero(at) * 0.2 || F[at].folego < 15) break
          t += 0.03 + r() * 0.07
        }
      }
      if (fim) break
      // the breath between: a beat, now and then they circle and measure each other
      const x = r()
      const pausa = x < 0.78 ? 0.05 + r() * 0.2 : x < 0.95 ? 0.3 + r() * 0.3 : 0.75 + r() * 0.35
      for (const k of LADOS) F[k].folego = limitar(F[k].folego + (pausa + 0.7) * (4 + (F[k].vida / 100) * 2), 0, 100)
      for (const k of LADOS) F[k].embalo *= 0.93
      if (pausa > 0.28) ev(t + 0.03, "passo", { de: r() < 0.5 ? "a" : "b" })
      t += pausa
    }
    if (fim) {
      saida.push({ eventos, F: copiar(F) })
      break
    }
    // the round's card: 10–9 to whoever dealt more, a point less a knockdown, 10–10 when close
    const dif = dano.a - dano.b
    const cartao = { a: 10, b: 10 }
    if (Math.abs(dif) > 2) cartao[dif > 0 ? "b" : "a"] = 9
    cartao.a -= F.a.quedasNoRound
    cartao.b -= F.b.quedasNoRound
    F.a.pontos += cartao.a
    F.b.pontos += cartao.b
    // an exchange or a count that runs past the bell ends first
    const fimReal = Math.max(final, t + 0.3)
    ev(fimReal, "fimRound", { round, cartao, pontos: { a: F.a.pontos, b: F.b.pontos } })
    // the corner's rest
    for (const k of LADOS) {
      F[k].folego = limitar(F[k].folego + 45, 0, 100)
      F[k].vida = Math.min(100, F[k].vida + 8)
      F[k].embalo = 0
    }
    if (round === rounds) {
      const v = F.a.pontos === F.b.pontos ? null : F.a.pontos > F.b.pontos ? "a" : "b"
      fim = { vencedor: v, como: v ? "pontos" : "empate", round, t: fimReal + 0.5 }
      ev(fimReal + 0.5, "fim", { vencedor: v, como: fim.como, pontos: { a: F.a.pontos, b: F.b.pontos } })
    }
    inicio = fimReal + intervalo
    saida.push({ eventos, F: copiar(F) })
  }
  return { rounds: saida, fim, seguinte: inicio }

  // one combination of `at`'s: [did it work (may go on), when it's over]
  function sequencia(at, t) {
    const df = outro(at)
    const cansado = F[at].folego < 30
    const lista = Object.entries(E[at].combos).map(([id, p]) => [COMBOS[id], p * (cansado && COMBOS[id].golpes.length > 2 ? 0.45 : 1)])
    const combo = sortear(lista)
    let entrou = 0
    for (let i = 0; i < combo.golpes.length; i++) {
      const res = soco(at, combo.golpes[i], t, { combo: combo.golpes.length, i, ...(combo.clipe ? { seq: combo.clipe, si: i } : {}), ...(combo.corpo?.[i] ? { corpo: true } : {}) })
      if (res.resultado === "acerto") entrou++
      if (F[df].vida <= 0) return [false, queda(df, t + 0.25)]
      // a dodge may be punished, which ends the combination
      if (res.resultado === "esquiva" && r() < E[df].contra) {
        t += 0.26
        ev(t, "contra", { de: df })
        const cg = sortear([["direto", 5], ["gancho", 3], ["upper", 2]])
        const c = soco(df, cg, t, { combo: 1, i: 0, contra: true })
        if (F[at].vida <= 0) return [false, queda(at, t + 0.25)]
        return [false, t + GOLPES[cg].dur * (c.critico ? 1.4 : 1)]
      }
      t += (combo.ritmo?.[i] ?? GOLPES[combo.golpes[i]].dur) + (res.critico ? 0.18 : 0)
    }
    return [entrou > 0, t]
  }

  /** What a hit does: the damage, the momentum, the combo, the special filling on both sides. */
  function ferir(at, d, { critico = false, contra = false, poder = false } = {}) {
    const df = outro(at)
    F[df].vida -= d
    F[df].folego = limitar(F[df].folego - d * 0.3, 0, 100)
    F[at].acertos++
    F[at].dano += d
    F[at].seguidos++
    F[at].maiorCombo = Math.max(F[at].maiorCombo, F[at].seguidos)
    F[df].seguidos = 0
    F[at].embalo = limitar(F[at].embalo + 0.1 + (critico ? 0.2 : 0) + (contra ? 0.12 : 0), -1, 1)
    F[df].embalo = limitar(F[df].embalo - 0.1, -1, 1)
    F[df].guarda = limitar(F[df].guarda - 0.012, 0.25, 0.8)
    if (!poder) F[at].gas = limitar(F[at].gas + 1.7 + d * 1.0, 0, 100)
    F[df].gas = limitar(F[df].gas + 1 + d * (poder ? 0.5 : 1.1), 0, 100)
    dano[at] += d
  }

  // one punch: who it costs, whether it lands, what it does; its event
  function soco(at, golpe, t, { troca = false, contra = false, ...info }) {
    const df = outro(at)
    const g = GOLPES[golpe]
    F[at].folego = limitar(F[at].folego - g.folego, 0, 100)
    F[at].golpes++
    // defence: block by guard, dodge by agility and stamina; desperation drops the guard, and so does trading
    const guarda = limitar(F[df].guarda * (0.55 + F[df].folego / 220) * (1 - desespero(df) * 0.3) * (troca ? 0.6 : 1) - bonus(at) * 0.3, 0.05, 0.75)
    const esquiva = troca || contra ? 0 : limitar(0.17 * E[df].agilidade * (0.5 + F[df].folego / 200) - bonus(at) * 0.2, 0.03, 0.34)
    const acerto = limitar((g.acerto * E[at].mira + (contra ? 0.18 : 0)) * (0.78 + F[at].folego / 450) * (1 + F[at].embalo * 0.12) * (1 + bonus(at)), 0.1, 0.92)
    let resultado
    if (r() < esquiva) resultado = "esquiva"
    else if (r() > acerto) resultado = troca || contra || r() < guarda / (guarda + 0.2) ? "bloqueio" : "esquiva"
    else resultado = r() < guarda * 0.4 ? "bloqueio" : "acerto"
    let d = 0
    let critico = false
    if (resultado === "acerto") {
      critico = r() < 0.02 + (golpe === "upper" || golpe === "gancho" ? 0.035 : 0) + desespero(at) * 0.04 + (contra ? 0.07 : 0) + Math.max(0, F[at].seguidos - 3) * 0.03
      // each one landed in a row hits harder than the last, up to a third more
      const linha = 1 + Math.min(F[at].seguidos, 7) * 0.05
      d = (g.dano * E[at].forca * (0.8 + r() * 0.4) * (contra ? 1.25 : 1) * (1 + desespero(at) * 0.4) * (critico ? 2.2 : 1) * linha * (1 + bonus(at)) * (0.7 + F[at].folego / 330) * escalaDano) / E[df].queixo
      ferir(at, d, { critico, contra })
    } else if (resultado === "bloqueio") {
      d = (g.dano * 0.1 * escalaDano) / E[df].queixo
      F[df].vida -= d
      F[df].guarda = limitar(F[df].guarda + 0.006, 0.25, 0.8)
      F[df].gas = limitar(F[df].gas + 1.4, 0, 100)
      dano[at] += d * 0.5
    } else {
      F[at].embalo = limitar(F[at].embalo - 0.06, -1, 1)
      F[df].gas = limitar(F[df].gas + 2, 0, 100)
    }
    ev(t, "golpe", { de: at, golpe, resultado, dano: Math.round(d * 10) / 10, critico, seguidos: F[at].seguidos, ...info, ...(troca ? { troca } : {}), ...(contra ? { contra } : {}) })
    return { resultado, critico }
  }

  /** The special: called, then its punches; whoever gets out of it whole gets the crowd. Returns when it's over. */
  function especial(at, t) {
    const df = outro(at)
    const id = E[at].poder
    const p = PODERES[id]
    F[at].gas = 0
    F[at].especiais++
    const defendido = r() < limitar(p.defesa - bonus(at), 0, 0.5)
    const total = p.golpes.reduce((s, [, d]) => s + d, 0) + (p.vazios ?? 0) * 0.36
    ev(t, "especial", { de: at, poder: id, defendido, dura: redondo(PREPARO + total) })
    t += PREPARO
    // the Mirror: they swing at nothing first
    for (let i = 0; i < (p.vazios ?? 0); i++) {
      ev(t, "golpe", { de: df, golpe: ["jab", "gancho", "direto"][i % 3], resultado: "esquiva", dano: 0, critico: false, seguidos: 0, combo: 1, i: 0, vazio: true })
      t += 0.36
    }
    const base = ((p.dano * (0.85 + r() * 0.3) * (1 + desespero(at) * 0.25) * (1 + bonus(at)))) / E[df].queixo
    let clipe = 0
    let ci = 0
    for (let i = 0; i < p.golpes.length; i++) {
      const [golpe, espera, parte] = p.golpes[i]
      const ultimo = i === p.golpes.length - 1
      const resultado = defendido ? (id === "piao" || id === "marretada" ? "esquiva" : "bloqueio") : "acerto"
      const d = defendido ? 0 : base * parte
      F[at].golpes++
      if (!defendido) ferir(at, d, { critico: ultimo, poder: true })
      const c = p.clipes?.[clipe]
      ev(t, "golpe", { de: at, golpe, resultado, dano: Math.round(d * 10) / 10, critico: ultimo && !defendido, combo: p.golpes.length, i, seguidos: F[at].seguidos, poder: id, ultimo, ...(c ? { seq: c[0], si: ci } : {}) })
      if (c && ++ci >= c[1]) {
        clipe++
        ci = 0
      }
      // nobody falls before the last one lands
      if (!ultimo) F[df].vida = Math.max(F[df].vida, 1)
      t += espera
    }
    if (defendido) {
      F[df].embalo = limitar(F[df].embalo + 0.4, -1, 1)
      F[df].gas = limitar(F[df].gas + 25, 0, 100)
    }
    if (F[df].vida <= 0) return queda(df, t - p.golpes.at(-1)[1] + 0.25)
    return t
  }

  // a knockdown: the count, the clock stopped, and up (health back a little) or out
  function queda(k, t) {
    const caiu = t
    F[k].quedas++
    F[k].quedasNoRound++
    F.a.seguidos = F.b.seguidos = 0
    F[k].vida = 0
    ev(t, "queda", { quem: k })
    // up: worse every knockdown, better with stamina; the third in a round ends it
    const chance = F[k].quedasNoRound >= 3 ? 0 : limitar(0.92 - F[k].quedas * 0.24 + F[k].folego / 500 + bonus(k) * 0.9, 0.04, 0.94)
    const levanta = r() < chance
    const conta = levanta ? 4 + Math.floor(r() * 5) : 10
    for (let n = 1; n <= conta; n++) ev(t + 0.75 + n * CONTAGEM, "contagem", { quem: k, n })
    t += 0.75 + conta * CONTAGEM + 0.35
    if (levanta) {
      F[k].vida = 30 + r() * 16
      F[k].folego = limitar(F[k].folego + 25, 0, 100)
      F[k].gas = limitar(F[k].gas + 20, 0, 100)
      F[k].embalo = 0
      F[outro(k)].embalo = 0.3
      final += t + 1.3 - caiu
      ev(t, "levanta", { quem: k, final })
      return t + 1.3
    }
    ev(t, "nocaute", { quem: k })
    fim = { vencedor: outro(k), como: "nocaute", round: eventos[0].round, t: t + 0.6 }
    ev(t + 0.6, "fim", { vencedor: outro(k), como: "nocaute", pontos: { a: F.a.pontos, b: F.b.pontos } })
    return t
  }
}

/** One whole fight from `semente`, whoever wins it. Returns { eventos, vencedor, como, round, duracao, F }. */
export function simular(semente, { estilos = { a: "tecnico", b: "pegador" }, rounds = 3, duracao = 30, intervalo = 8, apoio = 0.5, puxa = 0 } = {}) {
  const l = lutar(aleatorio(semente), { a: novo(estilos.a), b: novo(estilos.b) }, { ate: rounds, rounds, duracao, intervalo, apoio, puxa })
  return { eventos: l.rounds.flatMap((x) => x.eventos), ...l.fim, rounds, duracao: l.fim.t, F: l.rounds.at(-1).F }
}

/** How good a fight is to watch: the lead changing hands, both hurting each other, knockdowns, specials. */
export function drama(eventos, F, fim) {
  let trocas = 0
  let lider = null
  let especiais = 0
  let maior = 0
  const quedas = { a: 0, b: 0 }
  for (const e of eventos) {
    if (e.tipo === "queda") quedas[e.quem]++
    else if (e.tipo === "especial") especiais++
    if (e.tipo !== "golpe") continue
    maior = Math.max(maior, e.seguidos)
    const dif = e.vida.a - e.vida.b
    if (Math.abs(dif) < 6) continue
    const l = dif > 0 ? "a" : "b"
    if (lider && l !== lider) trocas++
    lider = l
  }
  const perdedor = fim.vencedor ? F[outro(fim.vencedor)] : F.a
  const parte = perdedor.dano / Math.max(1, F.a.dano + F.b.dano)
  let n = Math.min(trocas, 5) * 1.3 + (quedas.a && quedas.b ? 3 : 0) + Math.min(quedas.a + quedas.b, 2) * 1.1
  // too many counts and it's all standing around
  n -= Math.max(0, quedas.a + quedas.b - 2) * 2.2
  n -= Math.max(0, 0.46 - parte) * 40 // a beating is no fight
  n += Math.min(especiais, 4) * 1.1 + (F.a.especiais && F.b.especiais ? 2.5 : 0)
  n += Math.min(maior, 8) * 0.25
  return n
}

/**
 * A fight played round by round. `u`, the number that decides it, comes from `semente` and never changes; `planejar`
 * reads it against the odds as they are. Before each bell the page calls
 *   planejar({ apoio, gas })   a generator: each `next()` a slice of the work, its return the round to play
 * with the support as it stands ({ a, b }) and `gas` ("a", "b" or null: whose special starts full, from the crowd's
 * noise). The round: { eventos, round, vencedor (as the odds now have it), chances, fim (or null), F }.
 */
export function criarLuta({ semente = Date.now(), estilos = { a: "tecnico", b: "pegador" }, rounds = 3, duracao = 30, intervalo = 8, quer = null } = {}) {
  const r = aleatorio(semente)
  const u = r()
  // how it ends, drawn too: [round, how]
  const x = r()
  const meta = quer === "pontos" ? [rounds, "pontos"] : rounds === 1 ? [1, x < 0.6 || quer ? "nocaute" : "pontos"] : x < 0.08 && !quer ? [1, "nocaute"] : x < 0.38 ? [Math.max(2, rounds - 1), "nocaute"] : x < 0.76 || quer ? [rounds, "nocaute"] : [rounds, "pontos"]
  let F = { a: novo(estilos.a), b: novo(estilos.b) }
  let round = 1
  let inicio = 0
  const passado = []
  return {
    u, meta, estilos, rounds,
    get round() {
      return round
    },
    get eventos() {
      return passado
    },
    get F() {
      return F
    },
    *planejar({ apoio = { a: 0, b: 0 }, gas = null, tentativas = 260, fatia = 16 } = {}) {
      const ch = chances(apoio)
      const vencedor = u < ch.a ? "a" : "b"
      const de = copiar(F)
      if (gas) de[gas].gas = 100
      let melhor = null
      // the rest of the fight, many times; with a heavier and heavier hand if the story so far leaves no way there
      for (let mao = 0; !melhor && mao <= 8; mao++)
        for (let i = 0; i < tentativas; i++) {
          if (i % fatia === fatia - 1) yield
          const puxa = ((vencedor === "a" ? 1 : -1) * mao) / 6
          const l = lutar(aleatorio(Math.floor(r() * 2 ** 32)), de, { de: round, ate: rounds, rounds, duracao, intervalo, inicio, apoio: ch.a, puxa })
          if (l.fim.vencedor !== vencedor) continue
          const nota = drama([...passado, ...l.rounds.flatMap((y) => y.eventos)], l.rounds.at(-1).F, l.fim) + (l.fim.round === meta[0] && l.fim.como === meta[1] ? 9 : 0) - Math.max(0, meta[0] - l.fim.round) * 2.5
          if (!melhor || nota > melhor.nota) melhor = { nota, l }
          // under a hand the first few that work will do
          if (mao && i > tentativas / 3) break
        }
      const agora = melhor.l.rounds[0]
      const acaba = melhor.l.rounds.length === 1 ? melhor.l.fim : null
      const plano = { eventos: agora.eventos, round, vencedor, chances: ch, fim: acaba, F: agora.F }
      F = agora.F
      passado.push(...agora.eventos)
      inicio = agora.eventos.find((e) => e.tipo === "fimRound")?.t + intervalo
      round++
      return plano
    },
  }
}

/** `planejar` to its end at once. */
export function ateOFim(g) {
  for (;;) {
    const { done, value } = g.next()
    if (done) return value
  }
}
