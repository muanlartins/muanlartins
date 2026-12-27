// The voice filters (2026-12-11, Luan: "filtros de voz que sejam engraçados", simple changes of pitch and the like,
// not only AI's): every voice is a set of the 16 parameters of scripts/vozes/vozes.c, the VST 2 effect OBS's
// "Voz" filter loads on the Microfone (brand/twitch/obs.py, VOICE). The Filtros dock sends the one picked as the
// filter's chunk_data and turns it on; scripts/vozes/amostras.mjs renders each over a stretch of a live, to hear them.
//
// A parameter left out is at its neutral value (off). `real` is vozes.c's mapping from the 0..1 the host keeps; keep
// both the same, in the same order.

export const PARAMETROS = [
  // [key, neutral value, value -> 0..1]
  ["tom", 0, (x) => (x + 12) / 24], // semitones
  ["formante", 0, (x) => (x + 12) / 24], // semitones; the same as tom moves the voice like a tape sped up
  ["robo", 0, (x) => x], // 0..1, a buzz at 187.5 Hz in the place of his pitch
  ["anel_hz", 0, (x) => x / 300], // ring modulation's frequency
  ["anel_mix", 0, (x) => x],
  ["grave_hz", 20, (x) => Math.log(x / 20) / Math.log(100)], // high-pass, 20..2000 Hz
  ["agudo_hz", 20000, (x) => Math.log(x / 500) / Math.log(40)], // low-pass, 500..20000 Hz
  ["saturacao", 0, (x) => x],
  ["eco_ms", 0, (x) => x / 1000],
  ["eco_retorno", 0, (x) => x / 0.9],
  ["eco_mix", 0, (x) => x],
  ["sala", 0, (x) => x], // the room's size
  ["sala_mix", 0, (x) => x],
  ["vibrato", 0, (x) => x / 3], // semitones
  ["vibrato_hz", 0, (x) => x / 12],
  ["ganho", 0, (x) => (x + 24) / 36], // dB, after the level match to his own voice
]

// The voices, in the dock's order. `filtro`: the camera filters that bring it (the dock's "Voz do filtro").
export const VOZES = [
  { id: "fina", nome: "Voz fina", p: { tom: 5, formante: 3 } },
  { id: "esquilo", nome: "Esquilo", p: { tom: 9, formante: 9 } },
  { id: "gigante", nome: "Gigante", filtro: ["john"], p: { tom: -5, formante: -4, saturacao: 0.05, sala: 0.5, sala_mix: 0.12 } },
  { id: "demonio", nome: "Demônio", p: { tom: -9, formante: -5, saturacao: 0.35, sala: 0.7, sala_mix: 0.2 } },
  { id: "robo", nome: "Robô", p: { robo: 1, anel_hz: 50, anel_mix: 0.35, grave_hz: 120, agudo_hz: 7000 } },
  {
    id: "estadio",
    nome: "Estádio",
    p: { grave_hz: 450, agudo_hz: 4500, saturacao: 0.3, eco_ms: 260, eco_retorno: 0.35, eco_mix: 0.4, sala: 0.85, sala_mix: 0.35 },
  },
  { id: "telefone", nome: "Telefone", p: { grave_hz: 400, agudo_hz: 3300, saturacao: 0.25 } },
  { id: "caverna", nome: "Caverna", p: { grave_hz: 80, eco_ms: 420, eco_retorno: 0.5, eco_mix: 0.45, sala: 0.92, sala_mix: 0.45 } },
  {
    id: "fantasma",
    nome: "Fantasma",
    p: { tom: -1, vibrato: 0.5, vibrato_hz: 4, agudo_hz: 6000, eco_ms: 300, eco_retorno: 0.4, eco_mix: 0.3, sala: 0.95, sala_mix: 0.6 },
  },
  { id: "velhinho", nome: "Velhinho", p: { tom: 1.5, formante: 1, vibrato: 0.6, vibrato_hz: 7, grave_hz: 150, agudo_hz: 6000, saturacao: 0.1 } },
  { id: "elfo", nome: "Elfo", filtro: ["elfo"], p: { tom: 6, formante: 5 } },
  { id: "noel", nome: "Papai Noel", filtro: ["papai-noel"], p: { tom: -3, formante: -2, sala: 0.6, sala_mix: 0.15 } },
  { id: "grinch", nome: "Grinch", filtro: ["grinch"], p: { tom: -3, formante: -1.5, saturacao: 0.35 } },
]

export const vozDe = (id) => VOZES.find((v) => v.id === id)
// The voice a camera filter brings, or none.
export const vozDoFiltro = (filtro) => VOZES.find((v) => v.filtro?.includes(filtro)) || null

// The 16 values as the host keeps them, 0..1.
export function normalizados(voz) {
  return PARAMETROS.map(([chave, neutro, normal]) => Math.min(1, Math.max(0, normal(voz.p[chave] ?? neutro))))
}

// OBS's VST filter keeps a plug-in without chunks as its parameters, float32 little-endian, in base64
// (obs-vst's VSTPlugin::getChunk); it applies them on every settings update, with no chunk_hash.
export function chunk(voz) {
  const bytes = new Uint8Array(new Float32Array(normalizados(voz)).buffer)
  return btoa(String.fromCharCode(...bytes))
}
