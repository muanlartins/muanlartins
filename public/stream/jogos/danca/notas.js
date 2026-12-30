// The dance battle's songs, notes and judging (Luan, 2026-12-30: "tipo piano tiles… reagindo aos combos como guitar
// hero"), shared by the phone (/jogar), the screen (danca.js) and the room (infra/sala/danca-notas.mjs links here). Pure.
//
// A song is written once, as its lead melody: the melody is what the player taps, so the notes always are the music
// (musica.js plays it, and its drums and chords strike on these very steps). A bar is 16 steps; a melody's bar is "step:note[+note][:length]", notes in MIDI, a length of
// 4 steps or more is a note to hold, two notes together a double. The lanes follow the melody up and down.

export const FAIXAS = 4
/** How far from the note's time a tap still counts (ms), and what it's worth. */
export const JANELAS = [
  ["perfeito", 55, 300],
  ["bom", 120, 150],
]
export const JANELA = Number(JANELAS[JANELAS.length - 1][1])
/** Held to the end, a long note is worth this again. */
export const SEGURAR = 150
/** The combos that raise the dance a level (and each point after them). */
export const NIVEIS = [10, 25, 50]
export const nivelDe = (combo) => NIVEIS.filter((n) => combo >= n).length
export const vezes = (combo) => 1 + nivelDe(combo) * 0.5

/** The count-in before the song's first step, and what's left after its last for the late notes and votes (ms). */
export const CONTAGEM = 3000
export const SOBRA = 9000

const DISCO = {
  id: "disco",
  nome: "Globo de espelhos",
  bpm: 118,
  // the chords, a bar each: root and quality
  acordes: ["Am", "F", "C", "G"],
  partes: [
    // the count-in: two bars with nothing to tap
    { nome: "entrada", compassos: ["", ""] },
    {
      nome: "a",
      compassos: [
        "0:69 4:72 8:76 12:72", "0:72 4:69 8:72:6", "0:67 4:72 8:76 12:79", "0:74 4:71 8:74:6",
        "0:69 4:72 8:76 12:81", "0:77 4:76 8:72 12:69", "0:79 4:76 8:72 10:74 12:76", "0:74 4:71 8:67:6",
      ],
    },
    {
      nome: "sobe",
      compassos: ["0:69+76 4:72 8:69+76 12:72", "0:65+72 4:69 8:65+72 12:69", "0:69 2:72 4:76 8:69 10:72 12:76", "0:71+79 4:71+79 8:74:7"],
    },
    {
      nome: "refrao",
      compassos: [
        "0:81 4:79 6:76 8:79 12:76", "0:77 4:76 6:72 8:76 12:77", "0:79 4:76 6:72 8:76 10:77 12:79", "0:74 4:71+79 8:74 12:71+79",
        "0:81 4:79 6:76 8:79 12:84", "0:81 4:77 6:76 8:72 12:77", "0:79 2:76 4:72 6:76 8:79 12:76", "0:74 2:76 4:79 8:71+79 12:71+79",
      ],
    },
    { nome: "fim", compassos: ["0:69+81:8", ""] },
  ],
}
const FUNK = {
  id: "funk",
  nome: "Baile do Klein",
  bpm: 130,
  acordes: ["Dm", "Dm", "Bb", "C"],
  partes: [
    { nome: "entrada", compassos: ["", ""] },
    {
      nome: "a",
      compassos: [
        "0:74 4:74 8:77 12:74", "0:72 4:74 8:69:6", "0:70 4:74 8:77 12:74", "0:76 4:72 8:67:6",
        "0:74 4:74 8:77 12:81", "0:79 4:77 8:74 12:69", "0:70 4:74 8:77 12:82", "0:79 4:76 8:72:6",
      ],
    },
    {
      nome: "sobe",
      compassos: ["0:62+74 4:69 8:62+74 12:69", "0:62+74 4:69 8:62+74 12:69", "0:70 2:74 4:77 8:70 10:74 12:77", "0:72+79 4:72+79 8:76:7"],
    },
    {
      nome: "refrao",
      compassos: [
        // the funk beat's own hits: 3 + 3 + 2
        "0:74 3:74 6:77 8:81 11:77", "0:79 3:77 6:74 8:72 11:74", "0:77 3:74 6:70 8:74 11:82", "0:79 3:76 6:72 8:76+84 12:76+84",
        "0:74 3:74 6:77 8:81 11:86 14:81", "0:84 3:81 6:77 8:74 11:77", "0:82 3:77 6:74 8:77 11:82 14:77", "0:79 3:76 6:72 8:76+84 12:76+84",
        "0:74 3:74 6:77 8:81 11:77", "0:79 3:77 6:74 8:72 11:74 14:77",
      ],
    },
    { nome: "fim", compassos: ["0:62+74:8", ""] },
  ],
}
export const MUSICAS = [DISCO, FUNK]
/** The game's song: always the same for the same game, on the phone, the screen and the room. */
export function musicaDe(id) {
  let h = 2166136261
  for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return MUSICAS[((h >>> 13) ^ h) & 1]
}
export const passoDe = (m) => 60 / m.bpm / 4
export const compassosDe = (m) => m.partes.reduce((n, p) => n + p.compassos.length, 0)
export const duracaoDe = (m) => compassosDe(m) * 16 * passoDe(m)

const prontas = new Map()
/** The song's notes in time: { t (s), dur (s, 0 a tap), faixas: [0–3], midi: [], parte, passo }. */
export function notasDe(m) {
  if (prontas.has(m.id)) return prontas.get(m.id)
  const s = passoDe(m)
  const notas = []
  let c0 = 0
  let antes = null
  let faixa = 1
  for (const parte of m.partes)
    for (const texto of parte.compassos) {
      for (const ev of texto.split(" ").filter(Boolean)) {
        const [passo, sons, tam] = ev.split(":")
        const midi = sons.split("+").map(Number)
        const alto = midi[midi.length - 1]
        if (antes !== null) {
          const d = alto - antes
          // up is right and down is left, a bigger jump two lanes; at the wall it turns back; the same note stays
          const pulo = d === 0 ? 0 : Math.sign(d) * (Math.abs(d) >= 5 ? 2 : 1)
          faixa += pulo
          if (faixa < 0) faixa = faixa === -1 ? 1 : 2
          if (faixa > 3) faixa = faixa === 4 ? 2 : 1
        }
        antes = alto
        const passos = Number(tam ?? 0)
        notas.push({
          t: (c0 * 16 + Number(passo)) * s,
          dur: passos >= 4 ? passos * s : 0,
          faixas: midi.length > 1 ? (faixa >= 2 ? [faixa - 2, faixa] : [faixa, faixa + 2]) : [faixa],
          midi,
          parte: parte.nome,
          passo: c0 * 16 + Number(passo),
        })
      }
      c0++
    }
  // one entry a lane: a double is two notes at once
  const soltas = notas.flatMap((n) => n.faixas.map((f, k) => ({ t: n.t, dur: n.dur, faixa: f, midi: n.midi[Math.min(k, n.midi.length - 1)], parte: n.parte, passo: n.passo, dupla: n.faixas.length > 1 })))
  prontas.set(m.id, soltas)
  return soltas
}

export const julgar = (dt) => JANELAS.find(([, ate]) => Math.abs(dt) <= ate)?.[0] ?? null

/**
 * The score of what was tapped: `toques` is { [note's index]: [dt in ms, held 0–1] }, up to the note `ate` (the ones
 * after it haven't come yet). Notes in order: a missed one breaks the combo.
 */
export function somar(m, toques, ate = Infinity) {
  const r = { pontos: 0, combo: 0, maior: 0, perfeito: 0, bom: 0, errou: 0, notas: 0, nivel: 0 }
  notasDe(m).forEach((n, i) => {
    if (i >= ate) return
    r.notas++
    const x = toques?.[i]
    const j = x ? julgar(x[0]) : null
    if (!j) {
      r.errou++
      r.combo = 0
      return
    }
    r[j]++
    r.combo++
    r.maior = Math.max(r.maior, r.combo)
    const k = vezes(r.combo)
    r.pontos += Math.round(JANELAS.find(([id]) => id === j)[2] * k)
    if (n.dur) r.pontos += Math.round(SEGURAR * Math.min(1, Math.max(0, x[1] ?? 0)) * k)
  })
  r.nivel = nivelDe(r.combo)
  return r
}
