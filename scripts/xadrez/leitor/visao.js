// What's on the board, from a picture of the chess.com tab. Pure functions over { data, width, height } (an ImageData),
// so the tests run them in Node too.
//
// Nothing here knows chess.com's piece set or board colours: the start position teaches them. Every game begins with
// the 32 pieces on known squares, so `aprender` cuts each piece out of it, and `custos` then says how badly each of the
// 12 pieces (and the empty square) explains a square, whatever its highlight, since a piece is drawn back over the
// square's own background before comparing.

export const PECAS = ["P", "N", "B", "R", "Q", "K", "p", "n", "b", "r", "q", "k"]
export const VAZIA = 12
/** A square is sampled as LADO × LADO points. */
export const LADO = 16

const INICIO = ["rnbqkbnr", "pppppppp", "", "", "", "", "PPPPPPPP", "RNBQKBNR"]

const mediana = (v) => v.sort((a, b) => a - b)[v.length >> 1]

// ---- finding the board ----------------------------------------------------------------------------------------------

/**
 * The 8×8 board in the picture, { x, y, lado } in pixels, or null. Looks for two flat colours, about as common as each
 * other, that alternate as a chequerboard (chess.com's plain boards; a wood or glass texture isn't found). The
 * top-left square is the light one whichever side the player is on.
 */
export function acharTabuleiro({ data, width, height }) {
  const passo = Math.max(1, Math.round(width / 960))
  const w = Math.floor(width / passo)
  const h = Math.floor(height / passo)
  const contagem = new Map()
  const cores = new Uint16Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * passo * width + x * passo) * 4
      const c = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3)
      cores[y * w + x] = c
      contagem.set(c, (contagem.get(c) ?? 0) + 1)
    }
  const minimo = w * h * 0.01
  const comuns = [...contagem].filter(([, n]) => n > minimo).sort((a, b) => b[1] - a[1]).slice(0, 14)
  const perto = (a, b) =>
    Math.abs((a >> 10) - (b >> 10)) <= 1 && Math.abs(((a >> 5) & 31) - ((b >> 5) & 31)) <= 1 && Math.abs((a & 31) - (b & 31)) <= 1
  let melhor = null
  for (let i = 0; i < comuns.length; i++)
    for (let j = i + 1; j < comuns.length; j++) {
      const [a, na] = comuns[i]
      const [b, nb] = comuns[j]
      if (perto(a, b) || na > nb * 4) continue
      const caixa = caixaDe(cores, w, h, (c) => perto(c, a) || perto(c, b))
      if (!caixa) continue
      const t = ajustar(data, width, height, { x: caixa.x * passo, y: caixa.y * passo, lado: caixa.lado * passo }, passo)
      const acertos = alternancia({ data, width, height }, t)
      if (acertos >= 44 && (!melhor || acertos > melhor.acertos || (acertos === melhor.acertos && t.lado > melhor.lado))) melhor = { ...t, acertos }
    }
  return melhor && { x: melhor.x, y: melhor.y, lado: melhor.lado }
}

/** The square box where the two colours fill rows and columns. */
function caixaDe(cores, w, h, eh) {
  const mascara = new Uint8Array(w * h)
  for (let i = 0; i < mascara.length; i++) mascara[i] = eh(cores[i]) ? 1 : 0
  let x0 = 0, x1 = w, y0 = 0, y1 = h
  for (let volta = 0; volta < 3; volta++) {
    const colunas = new Float32Array(w)
    const linhas = new Float32Array(h)
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (mascara[y * w + x]) { colunas[x]++; linhas[y]++ }
    ;[x0, x1] = trecho(colunas, 0.35)
    ;[y0, y1] = trecho(linhas, 0.35)
  }
  const largura = x1 - x0
  const altura = y1 - y0
  if (largura < 120 || Math.abs(largura - altura) > largura * 0.03) return null
  return { x: x0, y: y0, lado: Math.max(largura, altura) }
}

/** The longest run over `parte` of the peak, its gaps (a highlighted square, a rank of pieces) up to 2% forgiven. */
function trecho(v, parte) {
  const ordenado = Float32Array.from(v).sort()
  const corte = ordenado[Math.floor(v.length * 0.97)] * parte
  const folga = Math.ceil(v.length * 0.01)
  let melhor = [0, 0], inicio = -1, ultimo = -1
  for (let i = 0; i < v.length; i++) {
    if (v[i] < corte || !v[i]) continue
    if (inicio < 0 || i - ultimo > folga) inicio = i
    ultimo = i
    if (ultimo + 1 - inicio > melhor[1] - melhor[0]) melhor = [inicio, ultimo + 1]
  }
  return melhor
}

/** The box moved and resized by a few pixels to where the squares' edges fall best. */
function ajustar(data, width, height, t, passo) {
  const lum = (x, y) => {
    const i = (Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))) * 4
    return data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11
  }
  // the seven inner lines, in the middle four ranks (or files), which the start position leaves empty
  const forca = (inicio, lado, outro, vertical) => {
    let soma = 0
    for (let k = 1; k < 8; k++) {
      const p = Math.round(inicio + (lado * k) / 8)
      for (let m = 0; m < 32; m++) {
        const q = Math.round(outro + (lado * (m + 0.5)) / 32)
        soma += vertical ? Math.abs(lum(p, q) - lum(p - 1, q)) : Math.abs(lum(q, p) - lum(q, p - 1))
      }
    }
    return soma
  }
  let melhor = t, valor = -1
  const alcance = passo + 2
  for (let dl = -alcance; dl <= alcance; dl++) {
    const lado = t.lado + dl
    let bx = t.x, fx = -1, by = t.y, fy = -1
    for (let d = -alcance; d <= alcance; d++) {
      const f = forca(t.x + d, lado, t.y, true)
      const g = forca(t.y + d, lado, t.x, false)
      if (f > fx) { fx = f; bx = t.x + d }
      if (g > fy) { fy = g; by = t.y + d }
    }
    if (fx + fy > valor) { valor = fx + fy; melhor = { x: bx, y: by, lado } }
  }
  return fracionar(lum, melhor)
}

/** The same box to a fraction of a pixel: where each inner line crosses from one colour to the other, in a straight line. */
function fracionar(lum, t) {
  const eixo = (inicio, outro, vertical) => {
    const pontos = []
    for (let k = 1; k < 8; k++) {
      const p = Math.round(inicio + (t.lado * k) / 8)
      const achados = []
      for (let m = 0; m < 64; m++) {
        const q = Math.round(outro + (t.lado * (m + 0.5)) / 64)
        const v = [-3, -2, -1, 0, 1, 2].map((d) => (vertical ? lum(p + d, q) : lum(q, p + d)))
        // a clean crossing between two flat colours: flat on both ends, far apart
        if (Math.abs(v[0] - v[1]) > 3 || Math.abs(v[4] - v[5]) > 3 || Math.abs(v[0] - v[5]) < 20) continue
        achados.push(p - 2 + v.slice(1, 5).reduce((s, c) => s + (c - v[5]) / (v[0] - v[5]), 0))
      }
      if (achados.length > 5) pontos.push([k / 8, mediana(achados)])
    }
    if (pontos.length < 4) return null
    const mx = pontos.reduce((s, [x]) => s + x, 0) / pontos.length, my = pontos.reduce((s, [, y]) => s + y, 0) / pontos.length
    const lado = pontos.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0) / pontos.reduce((s, [x]) => s + (x - mx) ** 2, 0)
    return { inicio: my - lado * mx, lado }
  }
  const h = eixo(t.x, t.y, true), v = eixo(t.y, t.x, false)
  if (!h || !v || Math.abs(h.lado - v.lado) > 2 || Math.abs(h.lado - t.lado) > 4) return t
  return { x: h.inicio, y: v.inicio, lado: (h.lado + v.lado) / 2 }
}

/** How many of the 64 squares show, in their corners, the colour a chequerboard has there. */
export function alternancia({ data, width, height }, { x, y, lado }) {
  if (x < 0 || y < 0 || x + lado > width + 1 || y + lado > height + 1) return 0
  const casa = lado / 8
  const grupos = [[], []]
  for (let l = 0; l < 8; l++)
    for (let c = 0; c < 8; c++) {
      // the top-right corner: the coordinates are in the others
      const px = Math.min(width - 1, Math.round(x + (c + 0.94) * casa))
      const py = Math.min(height - 1, Math.round(y + (l + 0.06) * casa))
      const i = (py * width + px) * 4
      grupos[(l + c) % 2].push([data[i], data[i + 1], data[i + 2]])
    }
  const centro = grupos.map((g) => [0, 1, 2].map((k) => mediana(g.map((p) => p[k]))))
  const d = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]))
  if (d(centro[0], centro[1]) < 24 || centro[0][0] + centro[0][1] + centro[0][2] < centro[1][0] + centro[1][1] + centro[1][2]) return 0
  return grupos[0].filter((p) => d(p, centro[0]) < 12).length + grupos[1].filter((p) => d(p, centro[1]) < 12).length
}

// ---- the squares ----------------------------------------------------------------------------------------------------

/** The corners where the board writes its ranks and files: no piece reaches them, so they never count. */
const CANTO = Uint8Array.from({ length: LADO * LADO }, (_, k) => {
  const i = k % LADO, j = Math.floor(k / LADO)
  return (i < 3 && j < 4) || (i >= LADO - 3 && j >= LADO - 4) ? 1 : 0
})
const PONTOS = CANTO.filter((c) => !c).length

/** Which pixels make each of the 8 × LADO points along one side, and how much of each: whole areas, so a piece looks the
 * same whatever the board's size (the browser shrinks the shared tab when the computer is busy). */
function pesos(inicio, lado, limite) {
  const casa = lado / 8
  const pontos = []
  for (let c = 0; c < 8; c++) for (let i = 0; i < LADO; i++) {
    const de = inicio + (c + 0.03 + (0.94 * i) / LADO) * casa
    const ate = de + (0.94 * casa) / LADO
    const p = []
    for (let k = Math.floor(de); k < ate; k++) {
      const peso = (Math.min(ate, k + 1) - Math.max(de, k)) / (ate - de)
      if (peso > 0.001) p.push([Math.min(limite - 1, Math.max(0, k)), peso])
    }
    pontos.push(p)
  }
  return pontos
}

/**
 * The 64 squares as the screen has them (left to right, top to bottom), each LADO² RGB points and its background. With
 * the `anteriores` of the same board, a square that hasn't changed is the same object, not read again.
 */
export function amostrar({ data, width, height }, { x, y, lado }, anteriores = null) {
  const colunas = pesos(x, lado, width)
  const linhas = pesos(y, lado, height)
  const casas = []
  for (let l = 0; l < 8; l++)
    for (let c = 0; c < 8; c++) {
      const sinal = new Uint8Array(192)
      for (let k = 0, n = 0; k < 64; k++) {
        const px = Math.round(x + (c + ((k % 8) + 0.5) / 8) * (lado / 8)), py = Math.round(y + (l + ((k >> 3) + 0.5) / 8) * (lado / 8))
        const p = (Math.min(height - 1, py) * width + Math.min(width - 1, px)) * 4
        for (let q = 0; q < 3; q++) sinal[n++] = data[p + q]
      }
      const antes = anteriores?.[l * 8 + c]
      if (antes && antes.sinal.every((v, k) => Math.abs(v - sinal[k]) < 5)) { casas.push(antes); continue }
      const rgb = new Float32Array(LADO * LADO * 3)
      const borda = [[], [], []]
      for (let j = 0; j < LADO; j++)
        for (let i = 0; i < LADO; i++) {
          const k = (j * LADO + i) * 3
          for (const [py, v] of linhas[l * LADO + j]) for (const [px, u] of colunas[c * LADO + i]) {
            const p = (py * width + px) * 4, m = u * v
            rgb[k] += data[p] * m
            rgb[k + 1] += data[p + 1] * m
            rgb[k + 2] += data[p + 2] * m
          }
          if ((j === 0 || i === 0 || i === LADO - 1) && !CANTO[j * LADO + i]) for (let q = 0; q < 3; q++) borda[q].push(rgb[k + q])
        }
      casas.push({ rgb, sinal, fundo: borda.map(mediana), clara: (l + c) % 2 === 0 })
    }
  return casas
}

/** A piece cut out of its square: its colour and how opaque it is at each point, guessed from one picture. */
function recortar({ rgb, fundo }) {
  const n = LADO * LADO
  const d = new Float32Array(n)
  for (let i = 0; i < n; i++)
    d[i] = CANTO[i] ? 0 : Math.max(Math.abs(rgb[i * 3] - fundo[0]), Math.abs(rgb[i * 3 + 1] - fundo[1]), Math.abs(rgb[i * 3 + 2] - fundo[2]))
  // what the background can't reach from the edges is inside the piece, even where the two colours are alike
  const fora = new Uint8Array(n)
  const fila = []
  const entrar = (i) => { if (!fora[i] && d[i] < 14) { fora[i] = 1; fila.push(i) } }
  const vizinhos = (i) => {
    const c = i % LADO
    return [c ? i - 1 : -1, c < LADO - 1 ? i + 1 : -1, i - LADO, i + LADO].filter((v) => v >= 0 && v < n)
  }
  for (let i = 0; i < LADO; i++) { entrar(i); entrar(i * LADO); entrar(i * LADO + LADO - 1); entrar(n - LADO + i) }
  while (fila.length) vizinhos(fila.pop()).forEach(entrar)
  const cor = Float32Array.from(rgb)
  const alfa = Float32Array.from(d, (v, i) => (fora[i] ? 0 : 1))
  // the points on the rim are part piece, part square: as much piece as they've gone towards the next one inwards
  for (let i = 0; i < n; i++) {
    if (fora[i] || !vizinhos(i).some((v) => fora[v])) continue
    const dentro = vizinhos(i).filter((v) => !fora[v]).sort((a, b) => d[b] - d[a])[0]
    if (dentro === undefined || d[dentro] <= d[i]) continue
    alfa[i] = d[i] / d[dentro]
    for (let q = 0; q < 3; q++) cor[i * 3 + q] = rgb[dentro * 3 + q]
  }
  return { rgb: Array.from(cor, Math.round), alfa: Array.from(alfa, (a) => Math.round(a * 100) / 100) }
}

/** The same, exactly, from the piece standing on a light and on a dark square. */
function separar(a, b) {
  const rgb = [], alfa = []
  const contraste = [0, 1, 2].reduce((s, q) => s + Math.abs(a.fundo[q] - b.fundo[q]), 0)
  for (let i = 0; i < LADO * LADO; i++) {
    let passa = 0
    for (let q = 0; q < 3; q++) passa += (a.rgb[i * 3 + q] - b.rgb[i * 3 + q]) * Math.sign(a.fundo[q] - b.fundo[q])
    const o = CANTO[i] ? 0 : Math.min(1, Math.max(0, 1 - passa / contraste))
    alfa.push(Math.round(o * 100) / 100)
    for (let q = 0; q < 3; q++) {
      const c = o < 0.05 ? 0 : (a.rgb[i * 3 + q] + b.rgb[i * 3 + q] - (1 - o) * (a.fundo[q] + b.fundo[q])) / (2 * o)
      rgb.push(Math.round(Math.min(255, Math.max(0, c))))
    }
  }
  return { rgb, alfa }
}

const ocupacao = ({ rgb, fundo }) => {
  let n = 0
  for (let i = 0; i < rgb.length; i += 3)
    if (!CANTO[i / 3] && Math.max(Math.abs(rgb[i] - fundo[0]), Math.abs(rgb[i + 1] - fundo[1]), Math.abs(rgb[i + 2] - fundo[2])) > 20) n++
  return n / (LADO * LADO)
}
const brilho = (casas) => {
  let soma = 0, peso = 0
  for (const casa of casas) {
    const { rgb, alfa } = recortar(casa)
    for (let i = 0; i < alfa.length; i++) { soma += alfa[i] * (rgb[i * 3] + rgb[i * 3 + 1] + rgb[i * 3 + 2]); peso += alfa[i] }
  }
  return peso ? soma / peso / 3 : 0
}

/** Does it look like a game about to start (two full ranks on each side, nothing between)? No pieces known yet. */
export function pareceInicio(casas) {
  return casas.every((casa, i) => {
    const o = ocupacao(casa)
    return i < 16 || i >= 48 ? o > 0.12 : o < 0.05
  })
}

/**
 * The pieces, learned from the start position: { brancasEmbaixo, pecas: { P: { rgb, alfa }, … } }, or null if this isn't
 * it. The lighter army is White. A piece that stands on both colours (all but kings and queens) is told
 * from its square exactly; the others by their outline.
 */
export function aprender(casas) {
  if (!pareceInicio(casas)) return null
  const emCima = brilho(casas.slice(0, 16))
  const embaixo = brilho(casas.slice(48))
  if (Math.abs(emCima - embaixo) < 25) return null
  const brancasEmbaixo = embaixo > emCima
  const vistas = {}
  for (let i = 0; i < 64; i++) {
    const p = INICIO[Math.floor(i / 8)][i % 8]
    const casa = casas[brancasEmbaixo ? i : 63 - i]
    if (p) (vistas[p] ??= {})[casa.clara ? "clara" : "escura"] ??= casa
  }
  const pecas = {}
  for (const p of PECAS) {
    const { clara, escura } = vistas[p]
    pecas[p] = clara && escura ? separar(clara, escura) : recortar(clara ?? escura)
  }
  // a start position explains itself well; anything else with 32 pieces (a variant, a wrong box) doesn't
  const modelo = { brancasEmbaixo, pecas }
  const c = custos(casas, modelo)
  for (let i = 0; i < 64; i++) {
    const p = INICIO[Math.floor(i / 8)][i % 8]
    const esperado = p ? PECAS.indexOf(p) : VAZIA
    const linha = c[brancasEmbaixo ? i : 63 - i]
    if (linha[esperado] > Math.min(...linha) + 3) return null
  }
  return modelo
}

/** For each square on the screen, how far it is from each of the 12 pieces and from empty (VAZIA), 0 to 255. */
export function custos(casas, modelo) {
  const { pecas } = modelo
  return casas.map((casa) => {
    if (casa.custos?.modelo === modelo) return casa.custos.linha
    const { rgb, fundo } = casa
    const linha = new Float32Array(13)
    const n = LADO * LADO
    PECAS.forEach((p, k) => {
      const m = pecas[p]
      let soma = 0
      for (let i = 0; i < n; i++) {
        if (CANTO[i]) continue
        const a = m.alfa[i]
        for (let q = 0; q < 3; q++) soma += Math.abs(a * m.rgb[i * 3 + q] + (1 - a) * fundo[q] - rgb[i * 3 + q])
      }
      linha[k] = soma / (PONTOS * 3)
    })
    let soma = 0
    for (let i = 0; i < n; i++) if (!CANTO[i]) for (let q = 0; q < 3; q++) soma += Math.abs(fundo[q] - rgb[i * 3 + q])
    linha[VAZIA] = soma / (PONTOS * 3)
    casa.custos = { modelo, linha }
    return linha
  })
}

/** The costs by chess square (a8 first, h1 last) instead of by where they are on the screen. */
export const doLadoDasBrancas = (c, brancasEmbaixo) => (brancasEmbaixo ? c : [...c].reverse())

/**
 * Whose piece made the last move, from the two highlighted squares (one left empty, one with the piece): "w" | "b", or
 * null when the board doesn't show it. `lances` is custos(casas).
 */
export function ultimoAMover(casas, lances) {
  const cor = (clara) => [0, 1, 2].map((q) => mediana(casas.filter((c) => c.clara === clara).map((c) => c.fundo[q])))
  const normal = { true: cor(true), false: cor(false) }
  const acesas = casas.map((c, i) => [c, i]).filter(([c]) => Math.max(...c.fundo.map((v, q) => Math.abs(v - normal[c.clara][q]))) > 25).map(([, i]) => i)
  if (acesas.length !== 2) return null
  const pecas = acesas.map((i) => lances[i].indexOf(Math.min(...lances[i]))).filter((p) => p !== VAZIA)
  return pecas.length === 1 ? (pecas[0] < 6 ? "w" : "b") : null
}
