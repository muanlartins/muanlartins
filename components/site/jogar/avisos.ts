"use client"

import { useEffect } from "react"

/*
 * What the page itself says out loud. The live's own sound arrives seconds late, so everything there is to react to
 * sounds here: being called, the round opening, the western duel's signal.
 */

/** One context for the page: silent until a touch or a key (iPhone and Chrome), which "Quero jogar" and "Tô pronto" are. */
let audio: AudioContext | null = null
export function abrirAudio() {
  audio ??= new AudioContext({ latencyHint: "interactive" })
  void audio.resume()
  return audio
}

/** [Hz, start, length, volume, shape] of each note. */
type Nota = [number, number, number, number, OscillatorType]
const SONS = {
  chamado: [0, 0.75].flatMap((t): Nota[] => [[659, t, 0.16, 0.35, "triangle"], [880, t + 0.13, 0.16, 0.35, "triangle"], [1175, t + 0.26, 0.4, 0.4, "triangle"]]),
  vale: [[880, 0, 0.12, 0.3, "triangle"], [1319, 0.09, 0.25, 0.3, "triangle"]],
  certo: [[784, 0, 0.12, 0.3, "triangle"], [1047, 0.08, 0.12, 0.3, "triangle"], [1319, 0.16, 0.12, 0.3, "triangle"], [1568, 0.24, 0.35, 0.35, "triangle"]],
  tique: [[1300, 0, 0.04, 0.18, "square"]],
  bum: [[110, 0, 0.7, 0.9, "sawtooth"], [70, 0, 0.9, 1, "square"], [44, 0.02, 1.1, 1, "sine"]],
  passou: [[523, 0, 0.12, 0.3, "triangle"], [659, 0.1, 0.12, 0.3, "triangle"], [784, 0.2, 0.12, 0.3, "triangle"], [1047, 0.3, 0.5, 0.4, "triangle"]],
  virou: [[196, 0, 0.35, 0.5, "sawtooth"], [185, 0, 0.35, 0.4, "square"]],
  caiu: [[330, 0, 0.18, 0.5, "sawtooth"], [247, 0.16, 0.18, 0.5, "sawtooth"], [131, 0.32, 0.6, 0.7, "sawtooth"]],
  trinca: [[2400, 0, 0.03, 0.5, "square"], [1500, 0.02, 0.05, 0.5, "sawtooth"], [240, 0.03, 0.16, 0.6, "triangle"]],
  stop: [[988, 0, 0.1, 0.5, "square"], [988, 0.14, 0.1, 0.5, "square"], [1319, 0.28, 0.45, 0.5, "square"]],
  sinal: [[1568, 0, 0.7, 0.5, "square"], [2093, 0, 0.7, 0.35, "square"], [784, 0, 0.5, 0.5, "sawtooth"]],
} satisfies Record<string, Nota[]>

/** Plays one now, if a touch has already let the page sound; never queued for later, when it would lie. */
export function tocar(nome: keyof typeof SONS) {
  if (audio?.state !== "running") return
  for (const [hz, em, dura, volume, forma] of SONS[nome]) {
    const o = audio.createOscillator()
    const g = audio.createGain()
    const t = audio.currentTime + em
    o.type = forma
    o.frequency.value = hz
    g.gain.setValueAtTime(volume * 0.5, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dura)
    o.connect(g).connect(audio.destination)
    o.start(t)
    o.stop(t + dura)
  }
}

/** The cat's song, a note a syllable: this game's own tune. */
const CANTO = [587, 587, 698, 698, 587, 523, 587, 698, 880]
export function cantar(i: number) {
  if (audio?.state !== "running") return
  const t = audio.currentTime
  for (const [hz, volume, forma] of [[CANTO[i], 0.2, "triangle"], [CANTO[i] * 2, 0.05, "sine"]] as const) {
    const o = audio.createOscillator()
    const g = audio.createGain()
    o.type = forma
    o.frequency.value = hz
    g.gain.setValueAtTime(volume, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + (i === 8 ? 0.5 : 0.3))
    o.connect(g).connect(audio.destination)
    o.start(t)
    o.stop(t + 0.55)
  }
}

/** Any touch or key on the page lets it sound from then on. */
export function useSomLiberado() {
  useEffect(() => {
    const abrir = () => void abrirAudio()
    for (const e of ["pointerup", "keydown"]) addEventListener(e, abrir)
    return () => {
      for (const e of ["pointerup", "keydown"]) removeEventListener(e, abrir)
    }
  }, [])
}

/** The tab's title takes turns with `texto` while it's set: whoever is on another tab, watching the live, sees it move. */
export function useTituloPiscando(texto: string | null) {
  useEffect(() => {
    if (!texto) return
    const era = document.title
    let liga = true
    document.title = texto
    const volta = setInterval(() => (document.title = (liga = !liga) ? texto : era), 1000)
    return () => {
      clearInterval(volta)
      document.title = era
    }
  }, [texto])
}
