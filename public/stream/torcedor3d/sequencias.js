// The stand's moves as short films (Luan, 2026-12-29: the live's stand as alive as the podium's, whose crowd plays whole
// clips): a few pictures a move, taken along one of the kit's clips (scripts/criador/ANIMACOES.md: retargeted from real
// takes, never keyed by hand), baked by personagem.js's `fotos` as any pose and played in turn by arquibancada3d.js. Until
// then each move was one or two still pictures taking turns: a clap was two poses, a cheer one frozen frame of a jump.
//
//   SEQUENCIAS[name] = { n, fps, laco, quadro(i) → [action, seconds, expression, turn, arms], folga }
//     laco: it goes round ("volta": there and back); otherwise its last picture holds
//     folga: its arms or its jump leave the bust's frame, so its pictures are baked wider and taller
//   quadroDe(name, ms) → which picture to show `ms` into it; posesDe(name) → its pictures' names ("pula#3")
//
// Data only, so the page, the oven and the site's bundle can all read it.
const suave = (t) => t * t * (3 - 2 * t)
/** A stretch of a clip, `n` pictures from `de` to `ate` seconds (a loop leaves the last out: it's the first again). */
const trecho = (clipe, de, ate, n, exp, giro, laco) => (i) =>
  [clipe, de + ((ate - de) * i) / (laco === true ? n : Math.max(1, n - 1)), typeof exp === "function" ? exp(i) : exp, typeof giro === "function" ? giro(i) : giro]
const filme = (clipe, de, ate, n, { fps = 12, laco = true, exp = "sorriso", giro = 0.22, folga = false } = {}) => ({ n, fps, laco, folga, quadro: trecho(clipe, de, ate, n, exp, giro, laco) })
/** The arms going from one clip's (held at the chest: the lean on a rail's) to another's, the body at rest. */
const bracos = (n, alvo, lado, { fps = 14, exp = () => "sorriso", giro = 0.22, folga = false } = {}) => ({
  n, fps, laco: false, folga,
  quadro: (i) => ["parado", 0, exp(i / (n - 1)), giro, { base: ["debrucado", 0.5], alvo, k: suave(i / (n - 1)), lado }],
})

export const SEQUENCIAS = {
  // --- Cheering ---
  // up and down with both arms, the whole jump (it was its top frame, still)
  pula: filme("comemora", 0, 0.708, 10, { fps: 14, exp: "grito", giro: 0.12, folga: true }),
  // the same jump, once round while it lasts
  gira: filme("comemora", 0, 0.708, 12, { fps: 13, exp: "grito", giro: (i) => 0.12 + (i / 12) * Math.PI * 2, folga: true }),
  danca: filme("danca", 0, 2.88, 26, { fps: 10, exp: (i) => (Math.floor(i / 6) % 2 ? "grito" : "sorriso"), folga: true }),
  acena: filme("dar_tchau", 0, 2.125, 20, { fps: 9.4, exp: "grito", folga: true }),
  // four claps, from one meeting of the hands to another
  palmas: filme("bater_palmas", 0.63, 1.53, 11, { fps: 12.2, exp: "grito", giro: 0.12 }),
  // --- Theirs ---
  triste: filme("triste", 0, 0.31, 5, { fps: 9, laco: false, exp: "triste", giro: 0.3 }),
  maos_na_cabeca: bracos(6, ["reclamar", 1.03], "LR", { fps: 16, exp: () => "triste", folga: true }),
  emburrado: filme("emburrado", 0, 2.5, 8, { fps: 3.2, laco: true, exp: "triste" }),
  // --- Between the moments ---
  conversaD: filme("conversar", 0, 2.92, 14, { fps: 6, exp: (i) => (i % 2 ? "sorriso" : "sorriso+fala"), giro: 0.8 }),
  conversaE: filme("conversar", 0, 2.92, 14, { fps: 6, exp: (i) => (i % 2 ? "sorriso" : "sorriso+fala"), giro: -0.8 }),
  riD: filme("risada", 0.1, 0.9, 6, { fps: 10, laco: "volta", exp: (i) => (i % 2 ? "riso2" : "riso"), giro: 0.6 }),
  riE: filme("risada", 0.1, 0.9, 6, { fps: 10, laco: "volta", exp: (i) => (i % 2 ? "riso2" : "riso"), giro: -0.6 }),
  telefone: filme("no_telefone", 0, 2.92, 14, { fps: 5, exp: (i) => (i < 9 && i % 2 ? "sorriso+fala" : "neutro") }),
  nervoso: { ...bracos(5, ["no_telefone", 0], "R", { exp: () => "triste" }), laco: false },
  dorme: filme("triste", 0.2, 0.38, 6, { fps: 2.6, laco: "volta", exp: "piscar" }),
  espreguica: filme("comemora", 0.06, 0.26, 6, { fps: 5, laco: false, exp: (i) => (i < 2 ? "sorriso" : "gole"), folga: true }),
  olhando: filme("trocar_peso", 1.3, 3.9, 18, { fps: 7, laco: false }),
  anda: filme("andar", 0, 1.333, 10, { fps: 7.5, giro: -1.1 }),
  // --- With a snack ---
  // from the chest to the mouth (its first picture is the snack held)
  morde: bracos(6, ["no_telefone", 0], "R", { exp: (k) => (k > 0.65 ? "gole" : "sorriso") }),
  // a glass raised, as high as a cheer's arm
  brinde: bracos(6, ["comemora", 0.24], "R", { exp: (k) => (k > 0.4 ? "grito" : "sorriso"), folga: true }),
  // the VIP box's opera glasses, in both hands (the look's `veste` has them on): up to the eyes, then following the play
  // from one side to the other
  binoculo: { n: 17, fps: 12, laco: false, quadro: (i) => (i < 6 ? ["parado", 0, "sorriso", 0, { binoculo: suave(i / 5) }] : ["parado", 0, "sorriso", -0.32 + (i - 6) * 0.064, { binoculo: 1 }]) },
  // "valeu": a thumb up
  joia: filme("sim", 0.3, 1.9, 11, { fps: 8, laco: false }),
  nega: filme("nao", 0, 2.5, 14, { fps: 7, laco: false, exp: "triste" }),
}

export const posesDe = (nome) => Array.from({ length: SEQUENCIAS[nome].n }, (_, i) => `${nome}#${i}`)
/** The pose (as personagem.js's POSES) a sequence's picture is, or null for any other name. */
export function poseDaSequencia(p) {
  const [nome, i] = String(p).split("#")
  const s = i === undefined ? null : SEQUENCIAS[nome]
  return s ? s.quadro(Number(i)) : null
}
export const temFolga = (p) => !!SEQUENCIAS[String(p).split("#")[0]]?.folga && String(p).includes("#")
/** Which picture of it shows `ms` in. */
export function quadroDe(nome, ms) {
  const { n, fps, laco } = SEQUENCIAS[nome]
  const i = Math.max(0, Math.floor((ms / 1000) * fps))
  if (laco === true) return i % n
  if (laco === "volta") {
    const v = i % (2 * n - 2)
    return v < n ? v : 2 * n - 2 - v
  }
  return Math.min(n - 1, i)
}
