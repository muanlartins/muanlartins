// The drawing's canvas, the same on every phone (components/site/jogar/desenho-screen.tsx) and on the live's easel
// (desenho.js), so everyone sees the same picture. It's painted from the artist's batches (infra/sala/sala.mjs, `traco`):
//   { i, n, c, e, p: [x, y, …] }  more points of stroke `n`, in colour `c` and thickness `e`
//   { i, b: [x, y], c }           the bucket
//   { i, d: 1 }                   undo · { i, l: 1 } a clean canvas
// `i` counts the batches. The network may swap two, so one that comes late has the picture painted again in order.
// Points are whole numbers on LARGURA × ALTURA, which is the canvas's real size too: the bucket floods the same pixels.

export const LARGURA = 1000
export const ALTURA = 750
export const CORES = ["#14182b", "#8a90a8", "#ffffff", "#e23b3b", "#ff8a2b", "#ffd02e", "#35b35a", "#3fc6e0", "#2456e6", "#8a45d6", "#ff7ab8", "#8a5430", "#ffd3ab"]
export const NOMES = ["preto", "cinza", "branco (borracha)", "vermelho", "laranja", "amarelo", "verde", "azul-claro", "azul", "roxo", "rosa", "marrom", "pele"]
export const BRANCO = 2
export const GROSSURAS = [5, 12, 26, 56]

export function criarTela(canvas) {
  canvas.width = LARGURA
  canvas.height = ALTURA
  const g = canvas.getContext("2d", { willReadFrequently: true })
  g.lineCap = g.lineJoin = "round"
  let lotes = []
  let feitos = []

  const papel = () => ((g.fillStyle = "#ffffff"), g.fillRect(0, 0, LARGURA, ALTURA))
  /** A stroke from its point `de` on: curves through the middles, so it's the same however it was cut in batches. */
  function riscar({ c, e, p }, de = 0) {
    g.strokeStyle = g.fillStyle = CORES[c] ?? CORES[0]
    g.lineWidth = GROSSURAS[e] ?? GROSSURAS[1]
    const n = p.length / 2
    if (n === 1) {
      g.beginPath()
      g.arc(p[0], p[1], g.lineWidth / 2, 0, 7)
      return g.fill()
    }
    const meio = (k) => (k <= 0 ? [p[0], p[1]] : [(p[2 * k - 2] + p[2 * k]) / 2, (p[2 * k - 1] + p[2 * k + 1]) / 2])
    g.beginPath()
    g.moveTo(...meio(Math.max(0, de - 1)))
    for (let k = Math.max(1, de); k < n; k++) g.quadraticCurveTo(p[2 * k - 2], p[2 * k - 1], ...meio(k))
    g.lineTo(p[2 * n - 2], p[2 * n - 1])
    g.stroke()
  }
  function encher({ b: [x0, y0], c }) {
    const img = g.getImageData(0, 0, LARGURA, ALTURA)
    const px = img.data
    const cor = [1, 3, 5].map((k) => parseInt(CORES[c].slice(k, k + 2), 16))
    const o = 4 * (y0 * LARGURA + x0)
    const de = [px[o], px[o + 1], px[o + 2]]
    if (de.every((v, k) => Math.abs(v - cor[k]) < 3)) return
    const visto = new Uint8Array(LARGURA * ALTURA)
    const igual = (i) => !visto[i] && Math.abs(px[4 * i] - de[0]) + Math.abs(px[4 * i + 1] - de[1]) + Math.abs(px[4 * i + 2] - de[2]) < 150
    const pinta = (i) => ((visto[i] = 1), (px[4 * i] = cor[0]), (px[4 * i + 1] = cor[1]), (px[4 * i + 2] = cor[2]))
    const pilha = [y0 * LARGURA + x0]
    while (pilha.length) {
      const i = pilha.pop()
      if (!igual(i)) continue
      const y = Math.floor(i / LARGURA)
      let a = i
      while (a > y * LARGURA && igual(a - 1)) a--
      let b = i
      while (b < (y + 1) * LARGURA - 1 && igual(b + 1)) b++
      for (let k = a; k <= b; k++) pinta(k)
      for (const d of [-LARGURA, LARGURA]) {
        if (y + d / LARGURA < 0 || y + d / LARGURA >= ALTURA) continue
        for (let k = a; k <= b; k++) if (igual(k + d) && (k === a || !igual(k + d - 1))) pilha.push(k + d)
      }
    }
    // a pixel more all round: the line's soft edge would stay as a pale rim
    const borda = []
    for (let i = LARGURA; i < visto.length - LARGURA; i++) if (!visto[i] && (visto[i - 1] || visto[i + 1] || visto[i - LARGURA] || visto[i + LARGURA])) borda.push(i)
    for (const i of borda) for (let k = 0; k < 3; k++) px[4 * i + k] = (px[4 * i + k] + cor[k]) >> 1
    g.putImageData(img, 0, 0)
  }
  const pintar = (f) => (f.l ? papel() : f.b ? encher(f) : riscar(f))
  const repintar = () => (papel(), feitos.forEach(pintar))

  function aplicar(l, ver = true) {
    if (l.d) {
      feitos.pop()
      return ver && repintar()
    }
    if (l.p) {
      const u = feitos.at(-1)
      const mesmo = u?.p && u.n === l.n
      const de = mesmo ? u.p.length / 2 : 0
      if (mesmo) u.p.push(...l.p)
      else feitos.push({ n: l.n, c: l.c, e: l.e, p: [...l.p] })
      return ver && riscar(feitos.at(-1), de)
    }
    feitos.push(l)
    if (ver) pintar(l)
  }
  const bom = (l) => {
    if (!l || !Number.isInteger(l.i)) return false
    if (l.d || l.l) return true
    const dentro = (x, k) => Number.isInteger(x) && x >= 0 && x < (k % 2 ? ALTURA : LARGURA)
    if (!Number.isInteger(l.c) || !CORES[l.c]) return false
    return l.b ? l.b.length === 2 && l.b.every(dentro) : Array.isArray(l.p) && l.p.length >= 2 && l.p.length % 2 === 0 && l.p.every(dentro)
  }
  papel()
  return {
    canvas,
    /** One more batch. */
    por(l) {
      if (!bom(l) || lotes.some((x) => x.i === l.i)) return
      const atrasado = lotes.length && l.i < lotes.at(-1).i
      lotes.push(l)
      if (!atrasado) return aplicar(l)
      this.tudo(lotes)
    },
    /** The whole picture, from all its batches. */
    tudo(todos) {
      lotes = todos.filter(bom).sort((a, b) => a.i - b.i)
      feitos = []
      lotes.forEach((l) => aplicar(l, false))
      repintar()
    },
    limpar: () => ((lotes = []), (feitos = []), papel()),
    /** What the artist's phone goes on from. */
    proximo: () => ({ i: (lotes.at(-1)?.i ?? -1) + 1, n: Math.max(-1, ...lotes.map((l) => l.n ?? -1)) + 1 }),
    get vazia() {
      return !feitos.length
    },
    /** Where the last stroke is now: the live's artist follows it with the brush. */
    ponta: () => feitos.at(-1)?.p?.slice(-2) ?? null,
  }
}
