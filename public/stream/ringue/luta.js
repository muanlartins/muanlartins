// The ring's fight (Luan, 2026-12-18, from the Oficina: "a luta tem que ser aleatória, mas bem pensada, com uma
// animação de luta muito boa e um algoritmo bom pra decidir a luta"; the chat cheers and throws money as support,
// never as a bet, and "quem tiver mais apoio pode ter mais chance de ganhar"). Pure: no page, no clock, no three.js,
// so scripts can run thousands of fights and the page plays the one it gets.
//
// Two steps, so the result is fair and the fight still looks like a story:
// 1. WHO WINS is one draw, with odds anyone can read on the screen: 50% each, moved by the support up to ±20 points
//    (the side with all the support wins 70% of the time; the underdog always keeps 30%). `chances(apoio)`.
// 2. HOW is a simulation, exchange by exchange: each fighter has stamina (fôlego), guard and momentum (embalo); every
//    exchange draws who attacks, which punch (jab, direto, gancho, uppercut, or a combo of them), and whether it lands,
//    is blocked or dodged (a dodge can be punished by a counter); the support weighs in a little on every exchange;
//    whoever is losing badly gets desperation (more power, less guard), so comebacks happen. Knockdowns get a count of
//    ten. Many simulated fights are run from the draw's seed and the one kept is the one where the drawn fighter wins
//    with the best story (lead changes, knockdowns on both sides, a late ending, no fight decided in ten seconds), so
//    the show is chosen but the winner never is.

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

/** The punches: cost in stamina, damage, how often they land, and how long until the next one can follow (s). */
export const GOLPES = {
  jab: { nome: "Jab", dano: 5, acerto: 0.66, folego: 1.2, dur: 0.32 },
  direto: { nome: "Direto", dano: 9, acerto: 0.54, folego: 2.1, dur: 0.38 },
  gancho: { nome: "Gancho", dano: 13, acerto: 0.44, folego: 2.8, dur: 0.44 },
  upper: { nome: "Uppercut", dano: 17, acerto: 0.36, folego: 3.6, dur: 0.5 },
}
// What a fighter throws in one go. `clipe`: a whole combination captured in one take (movimentos.json), its punches
// `ritmo` seconds apart, as the boxer threw them; without it, one clip a punch. `corpo`: which ones go to the body.
const COMBOS = [
  { golpes: ["jab"], peso: 1.5 },
  { golpes: ["direto"], peso: 0.7 },
  { golpes: ["gancho"], peso: 0.8 },
  { golpes: ["upper"], peso: 0.8 },
  { golpes: ["jab", "jab"], peso: 1.3 },
  { golpes: ["jab", "direto"], peso: 2.6, clipe: "boxe_um_dois", ritmo: [0.27] },
  { golpes: ["direto", "jab", "direto"], peso: 1.6, clipe: "boxe_tres", ritmo: [0.29, 0.33] },
  { golpes: ["direto", "gancho", "direto"], peso: 1.6, clipe: "boxe_tres_2", ritmo: [0.26, 0.33] },
  { golpes: ["gancho", "direto"], peso: 1.5, clipe: "boxe_gancho_direto", ritmo: [0.25] },
  { golpes: ["direto", "gancho", "upper"], peso: 1.6, clipe: "boxe_corpo_upper", ritmo: [0.21, 0.46], corpo: [1, 1, 0] },
  { golpes: ["jab", "jab", "direto"], peso: 1.2 },
  { golpes: ["jab", "gancho", "upper"], peso: 1 },
]

/** Each side's chance to win, from the support (any numbers: cheers counted, Σ thrown): { a, b } summing 1. */
export function chances(apoio = { a: 0, b: 0 }, { teto = 0.2 } = {}) {
  const total = (apoio.a || 0) + (apoio.b || 0)
  const parte = total > 0 ? (apoio.a || 0) / total : 0.5
  const a = 0.5 + (parte - 0.5) * 2 * teto
  return { a, b: 1 - a }
}

// how much of a punch's damage counts, for rounds of a second (fitted by the share of knockouts and knockdowns)
const ESCALA = 10.2

const NOVO = () => ({ vida: 100, folego: 100, guarda: 0.55, embalo: 0, quedas: 0, quedasNoRound: 0, pontos: 0, golpes: 0, acertos: 0 })

/**
 * One fight, exchange by exchange, from `semente`. Options: rounds, seconds a round, the support's share of side a
 * (0..1) and its weight on each exchange. Returns { eventos, vencedor: "a" | "b" | null (draw), como: "nocaute" |
 * "pontos" | "empate", round, placar }. Events have `t`, seconds from the first bell (the breaks between rounds are in
 * it: `intervalo` seconds each), and `tipo`:
 *   sino { round }, golpe { de, golpe, resultado: "acerto" | "bloqueio" | "esquiva", dano, critico, combo, i, seq?
 *   (the captured clip the whole combination plays), corpo?, troca?, contra? }, trocacao { de, n } (toe to toe: the
 *   next n punches come from both), contra { de } (a counter after a dodge, followed by its golpe), queda { quem }, contagem { quem, n },
 *   levanta { quem }, nocaute { quem }, fimRound { round, cartoes }, fim { vencedor, como }, passo { de } (circling).
 * Each event carries the state after it: `vida`, `folego` per side.
 */
export function simular(semente, { rounds = 3, duracao = 90, intervalo = 6, apoio = 0.5, pesoApoio = 0.12, dureza = 1 } = {}) {
  const r = aleatorio(semente)
  // the damage fitted to the round's length, so a fight of short rounds tells the same story as one of long ones
  const escalaDano = (ESCALA / duracao) / dureza
  const F = { a: NOVO(), b: NOVO() }
  // each fighter's style, drawn: aggression, power, agility (only shapes the story)
  for (const k of ["a", "b"]) {
    F[k].agressao = 0.85 + r() * 0.3
    F[k].forca = 0.9 + r() * 0.2
    F[k].agilidade = 0.85 + r() * 0.3
  }
  const outro = (k) => (k === "a" ? "b" : "a")
  const eventos = []
  const estado = () => ({ vida: { a: Math.round(F.a.vida), b: Math.round(F.b.vida) }, folego: { a: Math.round(F.a.folego), b: Math.round(F.b.folego) } })
  const ev = (t, tipo, o = {}) => eventos.push({ t: Math.round(t * 100) / 100, tipo, ...o, ...estado() })
  // the support on an exchange: +bonus for a, −bonus for b
  const bonus = (k) => (k === "a" ? 1 : -1) * (apoio - 0.5) * 2 * pesoApoio
  // desperation: how far behind on health (0..1)
  const desespero = (k) => limitar((F[outro(k)].vida - F[k].vida) / 60, 0, 1)
  let inicio = 0
  let fim = null
  let dano = null // dealt by each in the round
  for (let round = 1; round <= rounds && !fim; round++) {
    let t = inicio
    const final = inicio + duracao
    ev(t, "sino", { round })
    F.a.quedasNoRound = F.b.quedasNoRound = 0
    dano = { a: 0, b: 0 }
    t += (round === 1 ? 1.7 : 2.7) + r() * 0.4 // they come out and meet
    while (t < final - 0.8 && !fim) {
      // who attacks: aggression, stamina, momentum, support, desperation
      const peso = (k) => F[k].agressao * (0.45 + F[k].folego / 180) * (1 + F[k].embalo * 0.35) * (1 + bonus(k)) * (1 + desespero(k) * 0.5)
      const pa = peso("a")
      const at = r() < pa / (pa + peso("b")) ? "a" : "b"
      const de = outro(at)
      // toe to toe: both throw at once, nobody steps back; more often when both are hurt or the round is ending
      const quente = limitar((160 - F.a.vida - F.b.vida) / 200, 0, 0.3) + (t > final - 9 ? 0.18 : 0)
      if (r() < 0.12 + quente && F[at].folego > 25 && F[de].folego > 25) {
        const n = 5 + Math.floor(r() * 4)
        ev(t, "trocacao", { de: at, n })
        let vez = at
        for (let i = 0; i < n && !fim; i++) {
          const g = sortear([["direto", 3], ["gancho", 3], ["jab", 1.5], ["upper", 1.2]])
          const res = soco(vez, g, t, { combo: n, i, troca: true })
          if (F[outro(vez)].vida <= 0) {
            t = queda(outro(vez), t + 0.25)
            break
          }
          t += res.critico ? 0.5 : 0.2 + r() * 0.08
          vez = outro(vez)
        }
        t += 0.25
      } else {
        // a combination, and another on its heels while it's working
        for (let emenda = 0; emenda < 3 && !fim; emenda++) {
          const [seguiu, ate] = sequencia(at, t)
          t = ate
          if (!seguiu || r() > 0.3 + F[at].embalo * 0.35 + desespero(at) * 0.2 || F[at].folego < 20) break
          t += 0.06 + r() * 0.12
        }
      }
      if (fim) break
      // the breath between: mostly a beat, sometimes they circle and measure each other
      const x = r()
      const pausa = x < 0.6 ? 0.12 + r() * 0.35 : x < 0.88 ? 0.5 + r() * 0.5 : 1.1 + r() * 0.7
      for (const k of ["a", "b"]) F[k].folego = limitar(F[k].folego + (pausa + 0.5) * (2.6 + (F[k].vida / 100) * 1.6), 0, 100)
      for (const k of ["a", "b"]) F[k].embalo *= 0.92
      if (pausa > 0.5) ev(t + 0.05, "passo", { de: r() < 0.5 ? "a" : "b" })
      t += pausa
    }
    if (fim) break
    // the round's card: 10–9 to whoever dealt more, 10–8 with a knockdown, 10–10 when close
    const dif = dano.a - dano.b
    const cartao = { a: 10, b: 10 }
    if (Math.abs(dif) > 4) cartao[dif > 0 ? "b" : "a"] = 9
    cartao.a -= F.a.quedasNoRound
    cartao.b -= F.b.quedasNoRound
    F.a.pontos += cartao.a
    F.b.pontos += cartao.b
    // an exchange or a count that runs past the bell ends first
    const fimReal = Math.max(final, t + 0.3)
    ev(fimReal, "fimRound", { round, cartao, pontos: { a: F.a.pontos, b: F.b.pontos } })
    // the corner's rest
    for (const k of ["a", "b"]) {
      F[k].folego = limitar(F[k].folego + 45, 0, 100)
      F[k].vida = Math.min(100, F[k].vida + 6)
    }
    inicio = fimReal + intervalo
    if (round === rounds) {
      const v = F.a.pontos === F.b.pontos ? null : F.a.pontos > F.b.pontos ? "a" : "b"
      fim = { vencedor: v, como: v ? "pontos" : "empate", round, t: fimReal + 0.5 }
      ev(fimReal + 0.5, "fim", { vencedor: v, como: fim.como, pontos: { a: F.a.pontos, b: F.b.pontos } })
    }
  }
  return { eventos, ...fim, placar: { a: F.a.pontos, b: F.b.pontos }, estilo: { a: pick(F.a), b: pick(F.b) }, duracao: fim.t }

  function sortear(pares) {
    let x = r() * pares.reduce((s, [, p]) => s + p, 0)
    return (pares.find(([, p]) => (x -= p) < 0) ?? pares[0])[0]
  }

  // one combination of `at`'s: [did it work (may go on), when it's over]
  function sequencia(at, t) {
    const de = outro(at)
    const cansado = F[at].folego < 35
    const lista = COMBOS.map((c) => [c, c.peso * (cansado && c.golpes.length > 1 ? 0.45 : 1) * (c.golpes.includes("upper") ? 0.7 + desespero(at) : 1)])
    const combo = sortear(lista)
    let entrou = 0
    for (let i = 0; i < combo.golpes.length; i++) {
      const res = soco(at, combo.golpes[i], t, { combo: combo.golpes.length, i, ...(combo.clipe ? { seq: combo.clipe } : {}), ...(combo.corpo?.[i] ? { corpo: true } : {}) })
      if (res.resultado === "acerto") entrou++
      if (F[de].vida <= 0) return [false, queda(de, t + 0.25)]
      // a dodge may be punished, which ends the combination
      if (res.resultado === "esquiva" && r() < 0.34 * F[de].agilidade) {
        t += 0.3
        ev(t, "contra", { de })
        const cg = sortear([["direto", 5], ["gancho", 3], ["upper", 2]])
        const c = soco(de, cg, t, { combo: 1, i: 0, contra: true })
        if (F[at].vida <= 0) return [false, queda(at, t + 0.25)]
        return [false, t + GOLPES[cg].dur * (c.critico ? 1.5 : 1)]
      }
      t += (combo.ritmo?.[i] ?? GOLPES[combo.golpes[i]].dur) + (res.critico ? 0.2 : 0)
    }
    return [entrou > 0, t]
  }

  // one punch: who it costs, whether it lands, what it does; its event
  function soco(at, golpe, t, { troca = false, contra = false, ...info }) {
    const de = outro(at)
    const g = GOLPES[golpe]
    F[at].folego = limitar(F[at].folego - g.folego, 0, 100)
    F[at].golpes++
    // defence: block by guard, dodge by agility and stamina; desperation drops the guard, and so does trading
    const guarda = limitar(F[de].guarda * (0.55 + F[de].folego / 220) * (1 - desespero(de) * 0.35) * (troca ? 0.6 : 1) - bonus(de) * 0.3, 0.05, 0.75)
    const esquiva = troca || contra ? 0 : limitar(0.17 * F[de].agilidade * (0.5 + F[de].folego / 200) - bonus(de) * 0.2, 0.03, 0.3)
    const acerto = limitar((g.acerto + (contra ? 0.18 : 0)) * (0.75 + F[at].folego / 400) * (1 + F[at].embalo * 0.15) * (1 + bonus(at)), 0.1, 0.92)
    let resultado
    if (r() < esquiva) resultado = "esquiva"
    else if (r() > acerto) resultado = troca || contra || r() < guarda / (guarda + 0.2) ? "bloqueio" : "esquiva"
    else resultado = r() < guarda * 0.4 ? "bloqueio" : "acerto"
    let d = 0
    let critico = false
    if (resultado === "acerto") {
      critico = r() < 0.025 + (golpe === "upper" || golpe === "gancho" ? 0.04 : 0) + desespero(at) * 0.04 + (contra ? 0.08 : 0)
      d = g.dano * F[at].forca * (0.8 + r() * 0.4) * (contra ? 1.25 : 1) * (1 + desespero(at) * 0.45) * (critico ? 2.4 : 1) * (0.7 + F[at].folego / 330) * escalaDano
      F[de].vida -= d
      F[de].folego = limitar(F[de].folego - d * 0.35, 0, 100)
      F[at].acertos++
      F[at].embalo = limitar(F[at].embalo + 0.12 + (critico ? 0.25 : 0) + (contra ? 0.12 : 0), -1, 1)
      F[de].embalo = limitar(F[de].embalo - 0.1, -1, 1)
      F[de].guarda = limitar(F[de].guarda - 0.015, 0.2, 0.8)
      dano[at] += d
    } else if (resultado === "bloqueio") {
      d = g.dano * 0.1 * escalaDano
      F[de].vida -= d
      F[de].guarda = limitar(F[de].guarda + 0.008, 0.2, 0.8)
      dano[at] += d * 0.5
    } else F[at].embalo = limitar(F[at].embalo - 0.06, -1, 1)
    ev(t, "golpe", { de: at, golpe, resultado, dano: Math.round(d * 10) / 10, critico, ...info, ...(troca ? { troca } : {}), ...(contra ? { contra } : {}) })
    return { resultado, critico }
  }

  // a knockdown: the count, and up (health back a little) or out
  function queda(k, t) {
    F[k].quedas++
    F[k].quedasNoRound++
    ev(t, "queda", { quem: k })
    // up: worse every knockdown, better with stamina; the third in a round ends it
    const chance = F[k].quedasNoRound >= 3 ? 0 : limitar(0.85 - F[k].quedas * 0.22 + F[k].folego / 400 + bonus(k) * 0.5, 0.05, 0.9)
    const levanta = r() < chance
    const ate = levanta ? 4 + Math.floor(r() * 5) : 10
    for (let n = 1; n <= ate; n++) ev(t + 0.9 + n * 0.75, "contagem", { quem: k, n })
    t += 0.9 + ate * 0.75 + 0.4
    if (levanta) {
      F[k].vida = 22 + r() * 14
      F[k].folego = limitar(F[k].folego + 20, 0, 100)
      F[k].embalo = 0
      F[outro(k)].embalo = 0.4
      ev(t, "levanta", { quem: k })
      return t + 1.6
    }
    ev(t, "nocaute", { quem: k })
    fim = { vencedor: outro(k), como: "nocaute", round: eventos.filter((e) => e.tipo === "sino").length, t: t + 0.6 }
    ev(t + 0.6, "fim", { vencedor: outro(k), como: "nocaute" })
    return t
  }
}
const pick = (f) => ({ agressao: Math.round(f.agressao * 100) / 100, forca: Math.round(f.forca * 100) / 100, agilidade: Math.round(f.agilidade * 100) / 100 })

/** How good a fight is to watch: lead changes, knockdowns on both sides, a late end, many landed punches. */
export function drama(luta) {
  let trocas = 0
  let lider = null
  for (const e of luta.eventos) {
    if (e.tipo !== "golpe") continue
    const l = e.vida.a === e.vida.b ? lider : e.vida.a > e.vida.b ? "a" : "b"
    if (lider && l !== lider) trocas++
    lider = l
  }
  const quedas = { a: 0, b: 0 }
  for (const e of luta.eventos) if (e.tipo === "queda") quedas[e.quem]++
  const acertos = luta.eventos.filter((e) => e.tipo === "golpe" && e.resultado === "acerto").length
  const golpes = luta.eventos.filter((e) => e.tipo === "golpe").length
  let n = Math.min(trocas, 6) * 1.2 + (quedas.a && quedas.b ? 4 : 0) + Math.min(quedas.a + quedas.b, 3) * 1.5
  n += luta.como === "nocaute" ? 3 + (luta.round === luta.rounds ? 3 : luta.round > 1 ? 1.5 : -2) : 0
  n += luta.como === "empate" ? -6 : 0
  n += Math.min(acertos / Math.max(1, golpes), 0.6) * 4
  // a fight decided too early is no story
  if (luta.duracao < (luta.rounds - 1) * 30) n -= 6
  return n
}

/**
 * The fight to show: `vencedor` ("a" or "b") drawn first by `chances`, then up to `tentativas` simulations from
 * `semente` with that winner, the one with the best `drama` kept. `quer`: "nocaute" or "pontos" to prefer one ending.
 */
export function escolherLuta({ semente = Date.now(), apoio = { a: 0, b: 0 }, rounds = 3, duracao = 90, intervalo = 6, tentativas = 400, quer = null } = {}) {
  const r = aleatorio(semente)
  const ch = chances(apoio)
  const vencedor = r() < ch.a ? "a" : "b"
  const parte = ch.a // the support's share, as it weighs on each exchange
  let melhor = null
  for (let i = 0; i < tentativas; i++) {
    const s = Math.floor(r() * 2 ** 32)
    const luta = simular(s, { rounds, duracao, intervalo, apoio: parte })
    if (luta.vencedor !== vencedor) continue
    luta.rounds = rounds
    luta.semente = s
    luta.nota = drama(luta) + (quer && luta.como === quer ? 5 : 0)
    if (!melhor || luta.nota > melhor.nota) melhor = luta
  }
  return { ...melhor, chances: ch, sorteio: { semente, vencedor } }
}
