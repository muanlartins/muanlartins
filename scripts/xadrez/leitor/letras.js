// Where chess.com writes the players and their clocks, and how to hand that to the OCR: the strips right above and
// right below the board, the clock at the right end, lined up with the board's edge. Pure functions.

/** The strips, in pixels of the picture. `escala` is the screen's device pixels per CSS pixel. */
export function faixas({ x, y, lado }, escala, altura) {
  const h = Math.min(Math.round(58 * escala), Math.round(lado * 0.14))
  const faixa = (topo) => {
    const t = Math.max(0, Math.round(topo))
    const f = Math.min(altura, Math.round(topo + h))
    return f - t < 14 ? null : { topo: t, alto: f - t }
  }
  const parte = (f, de, ate) => f && { x: Math.round(x + lado * de), y: f.topo, w: Math.round(lado * (ate - de)), h: f.alto }
  const cima = faixa(y - h)
  const baixo = faixa(y + lado + 1)
  return {
    relogioCima: parte(cima, 0.76, 1), relogioBaixo: parte(baixo, 0.76, 1),
    nomeCima: parte(cima, 0, 0.74), nomeBaixo: parte(baixo, 0, 0.74),
  }
}

/**
 * A cut of the picture as black letters on white, `amplia` times as big, for the OCR: { data, width, height }, or null
 * when there's nothing written. The ground is the commonest colour (for a clock, of its own box).
 */
export function preparar({ data, width }, { x, y, w, h }, amplia = 3, relogio = false) {
  const px = (i, j) => (((y + j) * width + x + i) * 4)
  // the clock's box: the commonest colour near the right end, on the middle line
  const conta = new Map()
  const cinza = (k) => data[k] * 0.3 + data[k + 1] * 0.59 + data[k + 2] * 0.11
  const [c0, c1] = relogio ? [Math.floor(w * 0.55), w - 3] : [0, w]
  const [l0, l1] = relogio ? [Math.floor(h * 0.3), Math.ceil(h * 0.7)] : [0, h]
  for (let j = l0; j < l1; j++) for (let i = c0; i < c1; i++) {
    const g = cinza(px(i, j)) >> 2
    conta.set(g, (conta.get(g) ?? 0) + 1)
  }
  const fundo = ([...conta].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0) * 4 + 2
  const tinta = new Float32Array(w * h)
  let maior = 0
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const d = Math.abs(cinza(px(i, j)) - fundo)
    tinta[j * w + i] = d
    if (j >= l0 && j < l1 && i >= c0 && i < c1) maior = Math.max(maior, d)
  }
  if (maior < 40) return null
  // whatever touches the cut's edge isn't writing (the page around the clock's box, the board)
  if (relogio) {
    const fila = []
    const corte = maior * 0.18
    const apagar = (i, j) => { const k = j * w + i; if (tinta[k] > corte) { tinta[k] = 0; fila.push(k) } }
    for (let i = 0; i < w; i++) { apagar(i, 0); apagar(i, h - 1) }
    for (let j = 0; j < h; j++) { apagar(0, j); apagar(w - 1, j) }
    while (fila.length) {
      const k = fila.pop(), i = k % w, j = (k - i) / w
      if (i) apagar(i - 1, j)
      if (i < w - 1) apagar(i + 1, j)
      if (j) apagar(i, j - 1)
      if (j < h - 1) apagar(i, j + 1)
    }
  }
  const W = w * amplia, H = h * amplia
  const saida = new Uint8ClampedArray(W * H * 4)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const fx = Math.min(w - 1, Math.max(0, (i + 0.5) / amplia - 0.5)), fy = Math.min(h - 1, Math.max(0, (j + 0.5) / amplia - 0.5))
    const a = Math.floor(fx), b = Math.floor(fy), a1 = Math.min(w - 1, a + 1), b1 = Math.min(h - 1, b + 1)
    const u = fx - a, v = fy - b
    const t = (tinta[b * w + a] * (1 - u) + tinta[b * w + a1] * u) * (1 - v) + (tinta[b1 * w + a] * (1 - u) + tinta[b1 * w + a1] * u) * v
    const k = (j * W + i) * 4
    saida[k] = saida[k + 1] = saida[k + 2] = 255 - Math.min(255, (t / maior) * 255)
    saida[k + 3] = 255
  }
  return { data: saida, width: W, height: H }
}

/** "4:59", "0:09.4" or "1:02:03" in ms, or null. */
export function lerRelogio(texto) {
  const m = texto.replace(/\s/g, "").match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,](\d))?$/)
  if (!m || +m[3] > 59) return null
  return ((+(m[1] ?? 0) * 60 + +m[2]) * 60 + +m[3]) * 1000 + +(m[4] ?? 0) * 100
}

/** "fulano (1234)" out of whatever the OCR saw around it: { nome, rating } or null. */
export function lerNome(texto) {
  const m = texto.match(/([A-Za-z0-9_-]{3,25})\s*[([{]\s*(\d{3,4})\s*\??\s*[)\]}]/)
  return m && { nome: m[1], rating: +m[2] }
}
