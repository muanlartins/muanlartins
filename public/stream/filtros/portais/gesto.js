// All distances in picture heights, origin at top left. The webcam faces Luan.
// Only the raw camera's mirroring matters, never a transform on the OBS source.
export const W = 16 / 9
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const meio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

export function dedos(h, indicador = false) {
  if (h.length !== 21) return null
  const esticado = (i) => dist(h[i], h[0]) > 1.12 * dist(h[i - 2], h[0]) &&
    dist(h[i], h[i - 3]) > 1.35 * dist(h[i - 2], h[i - 3])
  if (!esticado(8) || esticado(16) || esticado(20)) return null
  // Trovão always follows the index, even if the middle finger folds mid-lap.
  if (indicador) return h[8]
  return esticado(12) ? meio(h[8], h[12]) : null
}

// Test a lap, not just two nearby endpoints. Reject swipes, reversals and jumps
// between hands. Count signed turns about the centre of the bounding box.
export function volta(path, espelhada = false) {
  if (path.length < 10) return null
  return procurarVolta(path, espelhada, 0)
}

// Extend the bounding box once, from the fingertip backwards. A run-up
// before the lap is common. Avoid copying the trail for each possible start.
function procurarVolta(path, espelhada, ultimoInicio, ate = Infinity) {
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity
  for (let i = path.length - 1; i >= 0; i--) {
    const p = path[i]
    l = Math.min(l, p.x)
    r = Math.max(r, p.x)
    t = Math.min(t, p.y)
    b = Math.max(b, p.y)
    if (i > ultimoInicio || p.t > ate) continue
    const circulo = validarVolta(path, i, espelhada, l, r, t, b)
    if (circulo) return circulo
  }
  return null
}

function validarVolta(path, inicio, espelhada, l, r, t, b) {
  const x = (l + r) / 2, y = (t + b) / 2, raio = (r - l + b - t) / 4
  if (raio < .075 || raio > .49 || Math.min(r - l, b - t) < 1.27 * raio ||
      dist(path[inicio], path.at(-1)) > .69 * raio) return null
  let giro = 0, total = 0
  for (let i = inicio; i < path.length; i++) {
    const p = path[i], a = path[i - 1]
    if (Math.abs(Math.hypot(p.x-x, p.y-y) - raio) > raio * .52) return null
    if (i === inicio) continue
    const ang = Math.atan2((a.x-x)*(p.y-y) - (a.y-y)*(p.x-x), (a.x-x)*(p.x-x) + (a.y-y)*(p.y-y))
    if (Math.abs(ang) > 1.25) return null
    giro += ang
    total += Math.abs(ang)
  }
  if (Math.abs(giro) < 5.62 || Math.abs(giro) < total * .79) return null
  return { x, y, r: raio, horario: espelhada ? giro > 0 : giro < 0 }
}

export function criarGesto({ indicador = false, tolerancia = 205, margem = 0 } = {}) {
  const pontos = []
  let visto = -Infinity, pausa = 0
  function limpar(ate = 0) {
    pontos.length = 0
    pausa = ate
  }
  function expirar(now) {
    if (now - visto > tolerancia || (pontos.length && now - pontos.at(-1).t > 470)) pontos.length = 0
  }
  function ler(maos, now, espelhada) {
    expirar(now)
    if (now < pausa) return
    const fim = pontos.at(-1)
    const ps = maos.map(h => dedos(h, indicador)).filter(Boolean)
    const p = fim ? ps.sort((a, b) => dist(a, fim) - dist(b, fim))[0] : ps[0]
    if (!p || p.x < -margem || p.x > W + margem || p.y < -margem || p.y > 1 + margem) return
    visto = now
    if (fim) {
      const passo = dist(fim, p)
      if (passo < .009) return
      if (passo > (indicador && now-fim.t >= 80 ? .31 : .24)) limpar()
    }
    pontos.push({ ...p, t: now })
    while (pontos.length > 150 || now - pontos[0].t > 3600) pontos.shift()
    // At a low tracker rate eight samples still have to pass all the
    // coverage, direction and continuity checks, including the closing gap.
    const minimo = indicador ? 8 : 10
    if (pontos.length < minimo || now-pontos[0].t < 350) return
    const circulo = procurarVolta(pontos, espelhada, pontos.length-minimo, now-350)
    if (circulo) {
      limpar(now + 430)
      return circulo
    }
  }
  return { pontos, ler, limpar, expirar }
}

// Lock the direction on first contact. The hand can then turn or retreat,
// without the cutting plane flipping when the wrist passes through it.
export function passagem(portais, maos, anterior) {
  if (portais.length !== 2) return null
  const eixo = (a, b, n) => (a.x - b.x) * n.x + (a.y - b.y) * n.y
  const dedos = [4, 8, 12, 16, 20]
  if (anterior && maos.length) {
    const { i, n, h } = anterior, p = portais[i]
    const atual = maos.slice().sort((a, b) => dist(a[0], h[0]) - dist(b[0], h[0]))[0]
    const lateral = { x: -n.y, y: n.x }
    if (dist(atual[0], h[0]) < .24 && Math.abs(eixo(atual[9], p, lateral)) < p.r + .05 &&
        eixo(atual[0], p, n) < .42 && dedos.some(j => eixo(atual[j], p, n) > -p.r))
      return { i, n, h: atual }
  }
  for (const h of maos) {
    for (const [i, p] of portais.entries()) {
      const d = dist(h[0], p)
      if (d < .025 || !dedos.some(j => dist(h[j], p) < p.r * .96)) continue
      const n = { x: (p.x - h[0].x) / d, y: (p.y - h[0].y) / d }
      if (eixo(h[9], h[0], n) > .015) return { i, n, h }
    }
  }
  return null
}
