// Where the demolition is in the replay (2026-12-29, Luan couldn't make out the VAR's plays): the clip is whoever was
// being watched, so the hit is often a few pixels far off, lost in a 500 px corner that closed in on the middle. The
// game draws every default demolition as a ball of white-yellow fire that wasn't there a moment before: it's found on
// small frames (L × A) as the brightest new fire, then followed from frame to frame so the slow motion closes in on it.

export const L = 192, A = 108
/**
 * The samples, in seconds from the demolition's mark. The mark is OBS's save less the dock's wait; measured on 24 clips
 * of 2026-12-29, the fire shows between 0 and 0.15 s after it in nearly all, so the hit is only looked for in COMECO.
 */
export const TEMPOS = Array.from({ length: 9 }, (_, i) => -0.3 + i * 0.15)
const COMECO = [-0.05, 0.35]

/** `fonte` (a video) small on `g`, by halves: in one go a far explosion falls between the pixels. */
export function reduzir(fonte, g, meio) {
  meio.canvas.width = L * 3
  meio.canvas.height = A * 3
  meio.drawImage(fonte, 0, 0, L * 3, A * 3)
  g.imageSmoothingQuality = "high"
  g.drawImage(meio.canvas, 0, 0, L, A)
  return g.getImageData(0, 0, L, A).data
}

/** How much each pixel is the explosion's fire (0..1). The HUD's strips (the score, the boost) never are. */
function fogo(px) {
  const f = new Float32Array(L * A)
  for (let y = 0; y < A; y++) {
    for (let x = 0; x < L; x++) {
      if (y < A * 0.09 || (y > A * 0.76 && (x > L * 0.82 || x < L * 0.25)) || y > A * 0.94) continue
      const i = (y * L + x) * 4, r = px[i], g = px[i + 1], b = px[i + 2]
      if (r < 215 || g < 165 || b < 70 || r - b < 35 || g > r + 6) continue
      f[y * L + x] = Math.min(1, (r - 205) / 40) * Math.min(1, (g - 165) / 60) * Math.min(1, (r - b) / 70) * Math.min(1, (b - 60) / 50) // pale at its heart: a boost pad picked up is pure yellow
    }
  }
  return f
}
/** Sums over squares of `2r+1`, by an integral image. */
function quadrados(f, r) {
  const s = new Float32Array((L + 1) * (A + 1)), out = new Float32Array(L * A)
  for (let y = 0; y < A; y++) for (let x = 0, linha = 0; x < L; x++) s[(y + 1) * (L + 1) + x + 1] = s[y * (L + 1) + x + 1] + (linha += f[y * L + x])
  for (let y = 0; y < A; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(A, y + r + 1)
    for (let x = 0; x < L; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(L, x + r + 1)
      out[y * L + x] = s[y1 * (L + 1) + x1] - s[y0 * (L + 1) + x1] - s[y1 * (L + 1) + x0] + s[y0 * (L + 1) + x0]
    }
  }
  return out
}
/** The best fire of a frame: { x, y (0..1), raio (of the width), nota }. `base`: what burned there before; `perto` ({ x, y }): by it. */
function melhor(f, base, perto = null) {
  let nota = 0, em = -1
  const novo = new Float32Array(L * A)
  for (let i = 0; i < f.length; i++) novo[i] = base ? Math.max(0, f[i] - Math.min(1, base[i] * 0.4)) : f[i]
  // near and far explosions weigh alike enough: the sum over three sizes, each by its side
  for (const r of [2, 6, 14]) {
    const s = quadrados(novo, r)
    for (let i = 0; i < s.length; i++) {
      let n = s[i] / (2 * r + 1)
      if (perto) n *= Math.exp(-((((i % L) / L - perto.x) ** 2 + ((Math.floor(i / L) / A - perto.y) * 0.5625) ** 2) / 0.03))
      if (n > nota) {
        nota = n
        em = i
      }
    }
  }
  if (em < 0) return null
  // its middle and its size, from the fire round the peak
  let r = 6, x = em % L, y = Math.floor(em / L), soma = 0
  for (let volta = 0; volta < 6; volta++) {
    let sx = 0, sy = 0, n = 0
    for (let j = Math.max(0, Math.round(y - r)); j <= Math.min(A - 1, y + r); j++)
      for (let i = Math.max(0, Math.round(x - r)); i <= Math.min(L - 1, x + r); i++) {
        const v = novo[j * L + i]
        sx += v * i
        sy += v * j
        n += v
      }
    if (n <= 0) break
    soma = n
    x = sx / n
    y = sy / n
    r = Math.min(60, Math.max(5, Math.sqrt(n) * 1.2))
  }
  return { x: (x + 0.5) / L, y: (y + 0.5) / A, raio: Math.sqrt(soma / Math.PI) / L, nota }
}

const NOTA = 2.8 // a far explosion's; less is a lamp the camera turned to
/**
 * The explosion's way through the replay, from the frames at TEMPOS (RGBA, L × A each): [{ t, x, y, raio }], the first
 * the hit itself (the fire that came out of nothing), or null when there's none worth it (a shop's own explosion, the
 * hit off the screen).
 */
export function acharExplosao(quadros, minimo = NOTA) {
  const fogos = quadros.map((q) => q && fogo(q))
  let k = -1, inicio = null
  for (let i = 1; i < fogos.length; i++) {
    if (!fogos[i] || !fogos[i - 1] || TEMPOS[i] < COMECO[0] || TEMPOS[i] > COMECO[1]) continue
    const base = quadrados(fogos[i - 1], 6), p = melhor(fogos[i], base)
    // an explosion burns on, and grows; a glint is gone by the next one
    // (one much bigger in the next frame is that frame's)
    if (p) p.nota = (p.nota + 2 * Math.min(p.nota * 3, (fogos[i + 1] && melhor(fogos[i + 1], base, p)?.nota) || 0)) / 2
    if (p && (!inicio || p.nota > inicio.nota * 1.15)) {
      inicio = p
      k = i
    }
  }
  if (!inicio || inicio.nota < minimo) return null
  const via = [{ t: TEMPOS[k], ...inicio }]
  let p = inicio
  for (let i = k + 1; i < fogos.length; i++) {
    const q = fogos[i] && melhor(fogos[i], null, p)
    if (!q || q.nota < minimo * 0.35 || Math.hypot(q.x - p.x, (q.y - p.y) * 0.5625) > 0.2) break
    p = q
    via.push({ t: TEMPOS[i], ...q })
  }
  return via
}

/** Where to look at `t` seconds from the hit, along `via`. */
export function noCaminho(via, t) {
  if (t <= via[0].t) return via[0]
  for (let i = 1; i < via.length; i++) {
    if (t > via[i].t) continue
    const a = via[i - 1], b = via[i], k = (t - a.t) / (b.t - a.t)
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, raio: a.raio + (b.raio - a.raio) * k }
  }
  return via.at(-1)
}
