// Bells made with the page's audio (no recording): Papai Noel's sleigh bells and the Elfo's jingle bell. Each strike
// is a few small bells' inharmonic partials (a little sphere's) at a random pitch and a short high rattle.
//
//   sinos(ctx, saida)          // the sleigh's: a shake every ~0.12 s for a couple of seconds
//   guizo(ctx, saida, forca)   // one jingle bell shaken once, louder with a harder shake (0..1)

const PARCIAIS = [[1, 1, 0.22], [2.76, 0.5, 0.14], [5.4, 0.25, 0.09], [8.93, 0.12, 0.06]]

function ruidoCurto(ctx) {
  const b = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.08), ctx.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.012))
  return b
}

// One bell struck at `at`, at `f0`, this loud.
function toque(ctx, out, at, f0, ganho, dur = 1) {
  for (const [mult, g, d] of PARCIAIS) {
    const o = ctx.createOscillator()
    o.type = "sine"
    o.frequency.value = f0 * mult
    const e = ctx.createGain()
    e.gain.setValueAtTime(0, at)
    e.gain.linearRampToValueAtTime(ganho * g, at + 0.003)
    e.gain.exponentialRampToValueAtTime(0.0001, at + d * dur)
    o.connect(e).connect(out)
    o.start(at)
    o.stop(at + d * dur + 0.02)
  }
}

function chocalho(ctx, out, at, ganho, ruido) {
  const s = ctx.createBufferSource()
  s.buffer = ruido
  const hp = ctx.createBiquadFilter()
  hp.type = "highpass"
  hp.frequency.value = 6000
  const e = ctx.createGain()
  e.gain.value = ganho
  s.connect(hp).connect(e).connect(out)
  s.start(at)
}

function saidaDe(ctx, saida, volume) {
  if (ctx.state === "suspended") ctx.resume()
  const out = ctx.createGain()
  out.gain.value = volume
  out.connect(saida)
  return out
}

export function sinos(ctx, saida, segundos = 2.4) {
  const out = saidaDe(ctx, saida, 0.55)
  const t0 = ctx.currentTime + 0.02
  const ruido = ruidoCurto(ctx)
  for (let t = 0; t < segundos; t += 0.1 + Math.random() * 0.05) {
    const forca = (t < 0.15 ? 0.7 : 1) * (1 - 0.6 * (t / segundos) ** 2)
    for (let k = 0; k < 3 + Math.floor(Math.random() * 3); k++) toque(ctx, out, t0 + t + Math.random() * 0.03, 2300 + Math.random() * 1500, 0.045 * forca)
    chocalho(ctx, out, t0 + t, 0.16 * forca, ruido)
  }
}

// One bell, so one pitch (a touch of drift): its clapper hits once or twice as it swings.
let ruidoGuizo = null
export function guizo(ctx, saida, forca = 1, f0 = 3100) {
  const out = saidaDe(ctx, saida, 0.6)
  ruidoGuizo ||= ruidoCurto(ctx)
  const t0 = ctx.currentTime + 0.01
  const f = Math.max(0.15, Math.min(1, forca))
  const vezes = f > 0.6 ? 3 : f > 0.3 ? 2 : 1
  for (let k = 0; k < vezes; k++) {
    const at = t0 + k * (0.035 + Math.random() * 0.03)
    const g = 0.07 * f * (k ? 0.55 : 1)
    toque(ctx, out, at, f0 * (0.985 + Math.random() * 0.03), g, 1.6)
    chocalho(ctx, out, at, 0.12 * f * (k ? 0.6 : 1), ruidoGuizo)
  }
}
