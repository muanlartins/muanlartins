// Hands that clap and pose for a picture, on any guest (Luan, 2026-12-31: the clapping "bem em detalhes", and the
// photo's raised arms with "a palma… com a orientação correta" and "diferentes estilos"). The arm, the way the palm
// faces and every finger are set by the jokenpô's hand (jogos/jokenpo/mao.js) over whatever clip is playing.
//
// criarGestos(boneco, semente) → { palmas(fn), pose(id), soltar(), aplicar(t, dt, ja) }: `palmas` with the clap's beat
// (fn(t) → the beat's number, a hit on each whole one), `pose` one of POSES' keys; `aplicar` each frame after the clip.
// `semente` (their login) makes each one's own: how high they clap, which hand is on top, how wide, which side poses.
// Directions are the body's: out to that hand's side, up, forward.
import * as THREE from "three"
import { criarMao } from "../jogos/jokenpo/mao.js"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const DEDOS = {
  // a clapping hand: fingers together, a little cupped
  concha: { curva: [0.1, 0.1, 0.12, 0.16], abre: [0.04, 0, -0.04, -0.08], polegar: -0.1 },
  aberta: { curva: [0, -0.02, 0, 0.02], abre: [0.2, 0.06, -0.1, -0.28], polegar: -0.4 },
  paz: { curva: [-0.04, -0.02, 1, 1], abre: [0.3, -0.26, 0, 0], polegar: 1 },
  punho: { curva: [1, 1, 1, 1], abre: [0, 0, 0, 0], polegar: 1 },
  joinha: { curva: [1, 1, 1, 1], abre: [0, 0, 0, 0], polegar: -0.6 },
  hangloose: { curva: [1, 1, 1, -0.05], abre: [0, 0, 0, -0.4], polegar: -0.7 },
  // round a glass
  copo: { curva: [0.55, 0.6, 0.62, 0.66], abre: [0.05, 0, -0.04, -0.08], polegar: 0.5 },
  relaxada: { curva: [0.25, 0.3, 0.36, 0.42], abre: [0.05, 0, -0.04, -0.08], polegar: 0.2 },
}

// The photo's poses: per hand, where the wrist goes from its shoulder ([out, up, forward], in arm's lengths), where
// its fingers point and its thumb (which is what turns the palm: fingers up and the thumb towards the head, the palm
// faces ahead), the fingers, and the elbow. `A` is the side each one picks; without `B` the other arm keeps the
// clip's. `tomba` tips the head towards A, `mexe` sways the hand.
// `brinde` isn't one for the picture: the toast's glass held up (aniversario.js).
const PRA_FRENTE = { frente: [0.12, 1, 0.05], cima: [-1, 0.1, 0] } // the palm to the camera
export const POSES = {
  paz: { A: { onde: [0.62, 0.5, 0.45], ...PRA_FRENTE, dedos: "paz" }, tomba: 0.12 },
  paz_dupla: { A: { onde: [0.62, 0.42, 0.5], ...PRA_FRENTE, dedos: "paz" }, B: { onde: [0.62, 0.42, 0.5], ...PRA_FRENTE, dedos: "paz" } },
  palma: { A: { onde: [0.58, 0.78, 0.2], ...PRA_FRENTE, dedos: "aberta" }, mexe: 0.16 },
  palmas_no_alto: { A: { onde: [0.6, 0.78, 0.15], ...PRA_FRENTE, dedos: "aberta" }, B: { onde: [0.6, 0.78, 0.15], ...PRA_FRENTE, dedos: "aberta" }, mexe: 0.08 },
  punho: { A: { onde: [0.45, 0.88, 0.1], ...PRA_FRENTE, dedos: "punho" }, mexe: 0.05 },
  punhos: { A: { onde: [0.6, 0.76, 0.15], ...PRA_FRENTE, dedos: "punho" }, B: { onde: [0.6, 0.76, 0.15], ...PRA_FRENTE, dedos: "punho" }, mexe: 0.05 },
  joinha: { A: { onde: [0.35, 0.05, 0.8], frente: [-0.75, 0.05, 0.6], cima: [0, 1, 0], dedos: "joinha" }, tomba: 0.08 },
  hangloose: { A: { onde: [0.6, 0.5, 0.4], ...PRA_FRENTE, dedos: "hangloose" }, tomba: 0.14, mexe: 0.12 },
  paz_e_palma: { A: { onde: [0.62, 0.45, 0.45], ...PRA_FRENTE, dedos: "paz" }, B: { onde: [0.6, 0.78, 0.15], ...PRA_FRENTE, dedos: "aberta" }, mexe: 0.06 },
}
POSES.brinde = { lado: "R", A: { onde: [0.66, 0.46, 0.46], frente: [-0.35, 0.15, 1], cima: [0, 1, 0], dedos: "copo" }, tomba: 0.06, mexe: 0.05 }
export const LISTA_DE_POSES = Object.keys(POSES)

/** 0…1 from a word, always the same for the same one (`n`: another draw of it). */
export function sorte(palavra, n = 0) {
  let h = 2166136261 ^ (n * 374761393)
  for (const c of String(palavra)) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}

/** How far apart the hands are through a beat (0 the hit, 1 the widest): out quick, a moment there, and faster into the hit. */
export function abertura(f) {
  f -= Math.floor(f)
  return f < 0.5 ? Math.sin((f / 0.5) * (Math.PI / 2)) : 1 - ((f - 0.5) / 0.5) ** 2.2
}

export function criarGestos(boneco, semente = "") {
  const s = (n) => sorte(semente, n)
  const maos = {}
  let pronto = false
  // how this one claps
  const jeito = {
    alto: [-0.42, -0.3, -0.16][Math.floor(s(1) * 3)] + s(2) * 0.08, // from the shoulders, in arm's lengths
    frente: 0.66 + s(3) * 0.1,
    largo: 0.3 + s(4) * 0.22, // each hand's way out
    cruza: (s(5) < 0.5 ? -1 : 1) * (0.35 + s(13) * 0.4), // how much one hand's fingers cross over the other's, and which
    deitada: 0.7 + s(6) * 0.7, // how much the fingers point ahead rather than up
    parada: s(7) < 0.35 ? 0.35 : 1, // some hit one hand on the other, which hardly moves
    atraso: (s(8) - 0.5) * 0.07, // seconds off the beat
    dominante: s(9) < 0.5 ? "L" : "R",
  }
  let querPalmas = null, querPose = null
  const peso = { L: 0, R: 0 }
  const ultimo = { L: null, R: null } // what each hand was doing, for as long as it takes to let go
  const cimaDoMundo = V(0, 1, 0)

  function nascer() {
    pronto = true
    for (const L of ["L", "R"]) maos[L] = criarMao({ raiz: boneco.raiz }, L)
  }
  const lados = () => {
    const g = boneco.raiz.rotation.y
    return { frente: V(Math.sin(g), 0, Math.cos(g)), L: V(Math.cos(g), 0, -Math.sin(g)), R: V(-Math.cos(g), 0, Math.sin(g)) }
  }

  /** What hand `L` does now: { alvo, frente, cima, polo, dedos } in the world, or null. */
  function gesto(L, t, d) {
    const mao = maos[L]
    const fora = d[L], alcance = mao.alcance()
    const mundo = ([x, y, z]) => V().addScaledVector(fora, x).addScaledVector(cimaDoMundo, y).addScaledVector(d.frente, z)
    if (querPose) {
      const p = POSES[querPose.id]
      const h = p[L === querPose.lado ? "A" : "B"]
      if (!h) return null
      const balanca = (p.mexe ?? 0) * Math.sin(t * querPose.ritmo + querPose.fase + (L === "L" ? 0 : 0.6))
      const onde = [h.onde[0] + balanca * 0.5, h.onde[1], h.onde[2]]
      const n = Math.hypot(...onde)
      const alvo = mao.ombro().addScaledVector(mundo(onde), (alcance * Math.min(0.97, n)) / n)
      return { alvo, frente: mundo([h.frente[0] + balanca, h.frente[1], h.frente[2]]), cima: mundo(h.cima), polo: mundo(h.polo ?? [0.7, -0.7, -0.2]), dedos: h.dedos }
    }
    if (querPalmas) {
      const abre = abertura(querPalmas(t + jeito.atraso)) * jeito.largo * (L === jeito.dominante ? 1 : jeito.parada)
      const meio = maos.L.ombro().add(maos.R.ombro()).multiplyScalar(0.5)
      // the wrists never meet: the palms do, half a hand's thickness each side
      const alvo = meio
        .addScaledVector(d.frente, alcance * (jeito.frente - abre * 0.12))
        .addScaledVector(cimaDoMundo, alcance * (jeito.alto - abre * 0.25))
        .addScaledVector(fora, alcance * (0.075 + abre))
      // one hand's fingers up, the other's ahead: they cross on the palm, as a clap does (side by side it's a prayer)
      const deitada = jeito.deitada + (L === "L" ? 1 : -1) * jeito.cruza
      return { alvo, frente: mundo([abre * 0.5 - 0.1, 1, deitada]), cima: mundo([abre * 0.5, deitada, -1]), polo: mundo([0.75, -1, -0.15]), dedos: "concha" }
    }
    return null
  }

  return {
    palmas(fn) {
      querPalmas = fn
    },
    /** A pose by its name, on `lado` (their own when left out). */
    pose(id, lado = POSES[id]?.lado ?? (s(10) < 0.4 ? "L" : "R")) {
      querPose = POSES[id] ? { id, lado, ritmo: 3 + s(11) * 2, fase: s(12) * 6 } : null
    },
    soltar() {
      querPalmas = querPose = null
    },
    get ativo() {
      return !!(querPalmas || querPose || peso.L > 0.001 || peso.R > 0.001)
    },
    get posando() {
      return querPose?.id ?? null
    },
    /** How far the head tips towards its left shoulder with the pose (vivo.js's olhar). */
    get tomba() {
      if (!querPose) return 0
      const p = POSES[querPose.id]
      return (p.tomba ?? 0) * (querPose.lado === "L" ? 1 : -1) * peso[querPose.lado]
    },
    /** Each frame, after the clip's pose; `ja` puts the hands straight there (a picture being taken). */
    aplicar(t, dt, ja = false) {
      if (!this.ativo) return
      if (!pronto) nascer()
      if (!maos.L || !maos.R) return
      const d = lados()
      for (const L of ["L", "R"]) {
        const g = gesto(L, t, d)
        const alvo = g ? 1 : 0
        peso[L] = ja ? alvo : peso[L] + (alvo - peso[L]) * Math.min(1, dt * 9)
        if (!g && peso[L] < 0.01) peso[L] = 0
        const m = maos[L], e = m.estado
        if (g) {
          e.alvo.copy(g.alvo)
          e.frente.copy(g.frente).normalize()
          e.cima.copy(g.cima).normalize()
          e.polo.copy(g.polo)
          if (ultimo[L] !== g.dedos || ja) m.fazer(DEDOS[g.dedos], ja || ultimo[L] === null)
          ultimo[L] = g.dedos
        } else if (peso[L] === 0) ultimo[L] = null
        e.peso = peso[L] * peso[L] * (3 - 2 * peso[L])
        m.aplicar(dt)
      }
    },
  }
}
