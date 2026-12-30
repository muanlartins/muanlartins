// The names over the tactics table's cars (Luan, 2026-12-30: with the cars bunched up they piled over each other): each
// plate keeps clear of the other plates and of every car, tied to its own by a line, and slides there instead of
// jumping. `resolver` is the plain rule, tested by scripts/analise/nomes.test.mjs; `criarNomes` draws them.
const CARRO = { l: 46, a: 30 } // half of what a car takes on screen
const LIMITES = { x0: 24, y0: 116, x1: 1896, y1: 1056 }

/**
 * Moves each plate (`x`, `y` its centre; `w`, `h`; `cx`, `cy` its car) until none covers another nor a car. They start
 * from where they were, so a still picture stays still. `bola` { x, y } is kept clear too.
 */
export function resolver(placas, limites = LIMITES, bola = null) {
  const separar = (dx, dy, mx, my) => {
    const fx = mx - Math.abs(dx), fy = my - Math.abs(dy)
    if (fx <= 0 || fy <= 0) return null
    // plates are wide: up or down is nearly always the short way out
    return fy <= fx ? [0, (dy < 0 ? -1 : 1) * fy] : [(dx < 0 ? -1 : 1) * fx, 0]
  }
  const VOLTAS = 160, fixos = placas.map((c) => ({ x: c.cx, y: c.cy })).concat(bola ?? [])
  for (let volta = 0; volta < VOLTAS; volta++) {
    // first home (right over its car) and off the cars; the last rounds only part the plates, which matters most
    const casa = volta < 40 ? 0.08 : 0, carros = volta < 90 ? 1 : 0
    let mexeu = false
    placas.forEach((p, i) => {
      if (casa) {
        p.x += (p.cx - p.x) * casa
        p.y += (p.cy - 66 - p.y) * casa
      }
      if (carros) for (const c of fixos) {
        const e = separar(p.x - c.x, p.y - c.y || -1, p.w / 2 + CARRO.l, p.h / 2 + CARRO.a)
        if (e) { p.x += e[0] * 0.6; p.y += e[1] * 0.6; mexeu = true }
      }
      for (let j = i + 1; j < placas.length; j++) {
        const q = placas[j]
        const e = separar(p.x - q.x || 0.01, p.y - q.y || (i % 2 ? 1 : -1), (p.w + q.w) / 2 + 8, (p.h + q.h) / 2 + 6)
        if (e) { p.x += e[0] / 2; p.y += e[1] / 2; q.x -= e[0] / 2; q.y -= e[1] / 2; mexeu = true }
      }
      p.x = Math.min(limites.x1 - p.w / 2, Math.max(limites.x0 + p.w / 2, p.x))
      p.y = Math.min(limites.y1 - p.h / 2, Math.max(limites.y0 + p.h / 2, p.y))
    })
    if (!mexeu && volta >= 40) break
  }
  return placas
}

/** The plates in `caixa` (a div over the canvas) and their lines in `linhas` (an SVG <g>). */
export function criarNomes(caixa, linhas) {
  let itens = []
  const NS = "http://www.w3.org/2000/svg"
  return {
    /** `lista` [{ nome, cor, foco }], in the replay's order. */
    por(lista) {
      itens = lista.map((d) => {
        const el = document.createElement("div"), cara = document.createElement("canvas"), nome = document.createElement("span")
        el.style.setProperty("--c", d.cor)
        cara.width = cara.height = 64
        cara.hidden = true
        nome.textContent = d.nome
        el.append(cara, nome)
        const linha = document.createElementNS(NS, "line")
        linha.setAttribute("stroke", d.cor)
        return { el, cara, nome, linha, w: 0, h: 0, x: null, y: 0, vx: null, vy: 0, a: 0 }
      })
      caixa.replaceChildren(...itens.map((i) => i.el))
      linhas.replaceChildren(...itens.map((i) => i.linha))
    },
    nomear(n, nome) {
      if (!itens[n]) return
      itens[n].nome.textContent = nome
      itens[n].w = 0
    },
    /** Their head (bolinha.js's disco) before the name. */
    cara(n, disco) {
      const i = itens[n]
      if (!i) return
      const g = i.cara.getContext("2d")
      g.clearRect(0, 0, 64, 64)
      i.cara.hidden = !disco
      if (disco) g.drawImage(disco, 0, 0, 64, 64)
      i.w = 0
    },
    focar(n) {
      itens.forEach((i, k) => i.el.classList.toggle("foco", k === n))
    },
    /** Each frame: `carros` [{ x, y, vivo, forca }] in the order of `por` (px; `forca` 0…1 how strongly it shows). */
    atualizar(carros, dt, bola = null) {
      const vivas = []
      itens.forEach((i, n) => {
        const c = carros[n], sim = !!c?.vivo
        i.a += ((sim ? (c.forca ?? 1) : 0) - i.a) * Math.min(1, dt * 9)
        i.el.style.opacity = i.linha.style.opacity = i.a < 0.02 ? 0 : i.a
        if (!sim) return void (i.x = i.a < 0.02 ? null : i.x)
        if (!i.w) { i.w = i.el.offsetWidth; i.h = i.el.offsetHeight }
        const novo = i.x === null
        if (novo) { i.x = c.x; i.y = c.y - 66 }
        i.cx = c.x
        i.cy = c.y
        i.novo = novo
        vivas.push(i)
      })
      resolver(vivas, LIMITES, bola)
      const k = 1 - Math.exp(-dt / 0.07)
      for (const i of vivas) {
        if (i.novo || i.vx === null) { i.vx = i.x; i.vy = i.y }
        i.vx += (i.x - i.vx) * k
        i.vy += (i.y - i.vy) * k
        i.el.style.transform = `translate(${i.vx - i.w / 2}px, ${i.vy - i.h / 2}px)`
        // from the plate's nearest edge to the car
        const x1 = Math.min(i.vx + i.w / 2 - 8, Math.max(i.vx - i.w / 2 + 8, i.cx)), y1 = i.cy > i.vy ? i.vy + i.h / 2 : i.vy - i.h / 2
        for (const [a, v] of [["x1", x1], ["y1", y1], ["x2", i.cx], ["y2", i.cy - Math.sign(i.cy - y1) * 10]]) i.linha.setAttribute(a, v.toFixed(1))
      }
    },
  }
}
