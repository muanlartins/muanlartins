// The Pista da maldade's rules (Luan against every viewer, 2027-01-01; the idea of "me against everyone" is Exp0nja's):
// the track, the runner's body and the viewers' traps. Pure: the page, the tests and the robot that proves a track can
// be passed (robo.js) all run this same code. One cell is one metre; y goes up; a room is LARGO x ALTO cells.
export const LARGO = 16
export const ALTO = 8
export const PASSO = 1 / 120
/** Every trap repeats within this, so the robot can tell one moment from another. */
export const CICLO = 2.4
export const CORPO = { w: 0.42, h: 0.92 }
const V = { corre: 5.2, chao: 60, ar: 34, freia: 52, g: 27, cai: 15, pula: 9.6, solta: 0.45, arranca: 12, arrancaT: 0.15, coiote: 0.09, guarda: 0.11, pico: 0.55, beira: 0.22, molaX: 8, molaY: 11.6, embalo: 0.45, tonto: 0.42 }

// # floor · c a place on the floor · a one in the air (hanging from the rail) · l a cannon's, shooting left, at whoever comes
// The first and the last three columns are always floor, and never a place: nobody is born on a trap.
export const SALAS = {
  largada: [
    "................",
    "................",
    "................",
    "................",
    "......a...a.....",
    "................",
    "....c.c..c..c..l",
    "#####.##.#######",
  ],
  degraus: [
    "................",
    "..........a.....",
    "................",
    ".....a....cc....",
    ".......cc.##..a.",
    "....cc.##.......",
    "....##........l.",
    "###..........###",
  ],
  vaos: [
    "................",
    "................",
    "................",
    "................",
    "....a.a...a.....",
    "................",
    "....c..cc..c...l",
    "###.##.##.##.###",
  ],
  sobrado: [
    "................",
    "........a.......",
    "................",
    "....a....c......",
    "......c.###...a.",
    "...cc.##........",
    "...##....c.c..l.",
    "###.....####.###",
  ],
  ilhas: [
    "................",
    "................",
    ".......a........",
    "....a......a....",
    ".......cc.......",
    "....cc.##.cc....",
    "....##....##..l.",
    "###..........###",
  ],
  gangorra: [
    "................",
    ".......a........",
    "................",
    "................",
    ".......cc.......",
    "....cc.##.cc....",
    "....##....##....",
    "###..........###",
  ],
  ponte: [
    "................",
    "................",
    "................",
    "................",
    "....a..a...a....",
    "................",
    "....cccccccc...l",
    "###.########.###",
  ],
  torre: [
    "................",
    "........a.......",
    "................",
    "........cc......",
    "......c.##......",
    "....c.##...a....",
    "....#.....cc..l.",
    "###.......######",
  ],
  saltos: [
    "................",
    "................",
    "................",
    "................",
    ".....a....a.....",
    "................",
    "....c..cc..c....",
    "###.#..##..#.###",
  ],
  chegada: [
    "................",
    "................",
    "................",
    "................",
    "....a...a..a....",
    "................",
    "....cc.cc.cc.l..",
    "################",
  ],
}
export const ROTEIRO = ["largada", "degraus", "vaos", "ilhas", "sobrado", "chegada"]
/** Another track each game: the first and the last rooms are always the same, the four between are drawn. */
export const sortear = (r = Math.random) => {
  const meio = Object.keys(SALAS).filter((n) => n !== "largada" && n !== "chegada")
  for (let i = meio.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1))
    ;[meio[i], meio[k]] = [meio[k], meio[i]]
  }
  return ["largada", ...meio.slice(0, 4), "chegada"]
}

/** What can be put where: c the floor, a the air, l the cannon. */
export const TIPOS = {
  espinho: { nome: "Espinhos", lugar: "c" },
  falso: { nome: "Piso falso", lugar: "c" },
  mola: { nome: "Mola", lugar: "c" },
  martelo: { nome: "Martelo", lugar: "a" },
  serra: { nome: "Serra", lugar: "a" },
  canhao: { nome: "Canhão", lugar: "l" },
}

export function montar(roteiro = ROTEIRO) {
  const solidos = new Set()
  const lugares = []
  roteiro.forEach((nome, s) =>
    SALAS[nome].forEach((linha, i) =>
      [...linha].forEach((q, cx) => {
        const x = s * LARGO + cx
        const y = ALTO - 1 - i
        if (q === "#") solidos.add(x * 64 + y)
        else if (q !== ".") lugares.push({ id: `${s}-${cx}-${y}`, sala: s, tipo: q, x, y })
      }),
    ),
  )
  return { roteiro, solidos, lugares, largo: roteiro.length * LARGO, armadilhas: [] }
}
export const serve = (lugar, tipo) => TIPOS[tipo].lugar.includes(lugar.tipo)
/** The track with one more trap (the same one if it doesn't fit there). `fase`: where in the cycle it starts; `lado`: which way a spring throws. */
export function por(pista, { lugar, tipo, dono, fase = 0, lado = -1, rodada }) {
  const l = pista.lugares.find((l) => l.id === lugar)
  if (!l || !serve(l, tipo) || pista.armadilhas.some((a) => a.lugar === lugar)) return pista
  return { ...pista, armadilhas: [...pista.armadilhas, { lugar, tipo, dono, fase, sala: l.sala, x: l.x + 0.5, y: l.y, lado: l.tipo === "l" ? -1 : Math.sign(lado) || -1, ...(rodada !== undefined && { rodada }) }] }
}

// ---------- where each trap is at a moment ----------
export const BRACO = 1.9
const volta = (a, t) => (((t + a.fase) % CICLO) + CICLO) % CICLO
/** Spikes: 0 in, 1 out; they show their tips for a while before coming. */
export function espinho(a, t) {
  const v = volta(a, t)
  if (v < 1.0) return 0
  if (v < 1.35) return 0.22
  if (v < 1.42) return 0.22 + ((v - 1.35) / 0.07) * 0.78
  return v < 2.2 ? 1 : 1 - (v - 2.2) / 0.2
}
export const angulo = (a, t) => 1.15 * Math.sin((volta(a, t) / CICLO) * Math.PI * 2)
/** The hammer's head: it hangs from the top of its cell. */
export const martelo = (a, t) => ({ x: a.x + Math.sin(angulo(a, t)) * BRACO, y: a.y + 1 - Math.cos(angulo(a, t)) * BRACO, r: 0.36 })
export const serra = (a, t) => ({ x: a.x, y: a.y - 0.75 + 1.25 * Math.cos((volta(a, t) / CICLO) * Math.PI * 2), r: 0.42 })
export const ALCANCE = 9
/** The cannon's ball, or null while it loads. */
export function bala(a, t) {
  const v = volta(a, t) - 0.5
  if (v < 0) return null
  const d = 0.6 + v * 5
  return d > ALCANCE ? null : { x: a.x + a.lado * d, y: a.y + 0.42, r: 0.2 }
}

// ---------- what they throw from the balcony ----------
/** A tomato { id, dono, x, y, t }: thrown at `t` at a point of the floor, where its mark shows until it lands. */
export const VOO = 1.15
export const DE_CIMA = 6.3
export const SUJA = 0.5 // how near it has to burst
export const voando = (o, t) => t >= o.t && t < o.t + VOO
/** The floor under column `x`, as seen from above (null: the pool). */
export function pisoEm(pista, x, de = ALTO) {
  for (let y = Math.min(ALTO - 1, Math.floor(de)); y >= 0; y--) if (pista.solidos.has(Math.floor(x) * 64 + y)) return y + 1
  return null
}

// ---------- the runner ----------
export const nascer = (sala = 0) => ({ x: sala * LARGO + 1.2, y: 1, vx: 0, vy: 0, chao: true, coiote: 0, guarda: 0, pulando: false, arranco: 0, arrancos: 1, olha: 1, sala, morto: null, fim: false, culpa: null, empurrao: null, embalo: 0, tonto: 0, pisados: {} })

const ajuda = (j, dono, t) => (j.empurrao && j.empurrao.dono !== dono && t - j.empurrao.t < EMPURRA ? { tipo: j.empurrao.tipo, dono: j.empurrao.dono } : null)
const bate = (j, c, folga) => {
  const px = Math.min(j.x + CORPO.w / 2, Math.max(j.x - CORPO.w / 2, c.x)) - c.x
  const py = Math.min(j.y + CORPO.h, Math.max(j.y, c.y)) - c.y
  const r = c.r - 0.05 + folga
  return px * px + py * py < r * r
}
export const CEDE = 0.3
export const falsoDe = (pista, cx, cy) => pista.armadilhas.find((a) => a.tipo === "falso" && a.x === cx + 0.5 && a.y === cy + 1)
function firme(pista, j, cx, cy, t) {
  if (cx < 0) return true
  if (!pista.solidos.has(cx * 64 + cy)) return false
  const f = falsoDe(pista, cx, cy)
  return !f || j.pisados[f.lugar] === undefined || t - j.pisados[f.lugar] < CEDE
}

/**
 * One step of PASSO seconds at the run's time `t`. `e`: { dx: -1..1, pulo: held, pulou: pressed now, arrancou: pressed now }.
 * Changes `j`; returns what happened ("pulo", "pouso", "arranco", "mola", "cede", "sala", "morte", "fim").
 * `folga`: how much wider every danger is, for the robot, who must leave a person some room. `tomates`: what's in the
 * air; they never kill, they leave him dizzy for a moment.
 * A death by one viewer's trap within EMPURRA of another's spring or tomato has that other's assist (`morto.ajuda`).
 */
export const EMPURRA = 1.9
export function passo(pista, j, e, t, folga = 0, tomates = null) {
  const ev = []
  if (j.morto || j.fim) return ev
  const dt = PASSO
  j.embalo = Math.max(0, j.embalo - dt)
  if (j.tonto > 0) (j.tonto -= dt), (e = { dx: 0, pulo: false, pulou: false, arrancou: false })
  if (tomates)
    for (const o of tomates) {
      if (t < o.t + VOO || t - dt >= o.t + VOO || Math.abs(o.x - j.x) > SUJA + CORPO.w / 2 || Math.abs(o.y - j.y) > 0.75) continue
      j.tonto = V.tonto
      j.vx = (Math.sign(j.x - o.x) || -j.olha) * 3.2
      j.vy = 4.2
      j.chao = j.pulando = false
      j.coiote = j.arranco = 0
      j.culpa = { tipo: "tomate", dono: o.dono, lugar: null }
      j.empurrao = { tipo: "tomate", dono: o.dono, t }
      ev.push("tomate")
      e = { dx: 0, pulo: false, pulou: false, arrancou: false }
    }
  j.coiote = j.chao ? V.coiote : j.coiote - dt
  j.guarda = e.pulou ? V.guarda : j.guarda - dt
  if (e.dx) j.olha = Math.sign(e.dx)
  if (e.arrancou && j.arrancos > 0 && j.arranco <= 0) {
    j.arrancos = 0
    j.arranco = V.arrancaT
    j.pulando = false
    ev.push("arranco")
  }
  if (j.arranco > 0) {
    j.arranco -= dt
    j.vx = j.olha * V.arranca
    j.vy = 0
    if (j.arranco <= 0) j.vx = j.olha * V.corre
  } else {
    const quer = e.dx * V.corre
    const a = (Math.abs(e.dx) < 0.1 ? V.freia : V.chao) * (j.chao ? 1 : V.ar / V.chao) * (j.embalo > 0 || j.tonto > 0 ? 0.18 : 1) * dt
    j.vx += Math.min(a, Math.max(-a, quer - j.vx))
    // lighter at the top of a held jump: time to aim the landing
    j.vy = Math.max(-V.cai, j.vy - V.g * (e.pulo && Math.abs(j.vy) < 1.7 && !j.chao ? V.pico : 1) * dt)
    if (j.pulando && !e.pulo && j.vy > 0) (j.vy *= V.solta), (j.pulando = false)
  }
  if (j.guarda > 0 && j.coiote > 0) {
    j.vy = V.pula
    j.guarda = j.coiote = 0
    j.arranco = 0
    j.pulando = true
    j.chao = false
    ev.push("pulo")
  }
  // sideways, then up and down, against the cells
  const m = CORPO.w / 2
  const E = 1e-4
  const coluna = (cx) => {
    for (let cy = Math.floor(j.y + E); cy <= Math.floor(j.y + CORPO.h - E); cy++) if (firme(pista, j, cx, cy, t)) return true
    return false
  }
  // a toe short of the edge still gets up
  const beira = (cx) => {
    const alto = Math.floor(j.y) + 1
    if (j.vy > 0.5 || j.chao || alto - j.y > V.beira || firme(pista, j, cx, alto, t) || !firme(pista, j, cx, alto - 1, t)) return
    j.y = alto + 1e-3
    j.vy = Math.min(0, j.vy)
  }
  j.x += j.vx * dt
  if (j.vx > 0) beira(Math.floor(j.x + m))
  else if (j.vx < 0) beira(Math.floor(j.x - m))
  if (j.vx > 0 && coluna(Math.floor(j.x + m))) (j.x = Math.floor(j.x + m) - m - E), (j.vx = 0), (j.arranco = 0)
  else if (j.vx < 0 && coluna(Math.floor(j.x - m))) (j.x = Math.floor(j.x - m) + 1 + m + E), (j.vx = 0), (j.arranco = 0)
  const antes = j.chao
  j.y += j.vy * dt
  j.chao = false
  const de = Math.floor(j.x - m + E)
  const ate = Math.floor(j.x + m - E)
  if (j.vy <= 0) {
    const cy = Math.floor(j.y)
    for (let cx = de; cx <= ate; cx++)
      if (firme(pista, j, cx, cy, t) && j.y > cy + 0.6) {
        j.chao = true
        const f = falsoDe(pista, cx, cy)
        if (f && j.pisados[f.lugar] === undefined) (j.pisados = { ...j.pisados, [f.lugar]: t }), (j.culpa = f), ev.push("cede")
      }
    if (j.chao) {
      j.y = cy + 1
      j.vy = 0
      if (j.arranco <= 0) j.arrancos = 1
      j.pulando = false
      if (!antes) ev.push("pouso")
    }
  } else {
    const cy = Math.floor(j.y + CORPO.h)
    for (let cx = de; cx <= ate; cx++) if (firme(pista, j, cx, cy, t)) (j.y = cy - CORPO.h - E), (j.vy = 0)
  }
  // what the viewers left
  for (const a of pista.armadilhas) {
    if (Math.abs(a.x - j.x) > ALCANCE + 1) continue
    let pegou = false
    if (a.tipo === "espinho") pegou = espinho(a, t) > 0.5 && Math.abs(a.x - j.x) < 0.38 + m - 0.08 + folga && j.y < a.y + 0.42 + folga && j.y > a.y - 0.5
    else if (a.tipo === "martelo") pegou = bate(j, martelo(a, t), folga)
    else if (a.tipo === "serra") pegou = bate(j, serra(a, t), folga)
    else if (a.tipo === "canhao") {
      const b = bala(a, t)
      pegou = Boolean(b) && bate(j, b, folga)
    } else if (a.tipo === "mola" && j.chao && Math.abs(a.x - j.x) < 0.45) {
      // it throws him the way it points, and for a moment he can't help it
      j.y += 0.02
      j.vy = V.molaY
      j.vx = a.lado * V.molaX
      j.embalo = V.embalo
      j.empurrao = { tipo: "mola", dono: a.dono, t }
      j.chao = false
      j.coiote = j.arranco = 0
      j.pulando = false
      j.culpa = a
      ev.push("mola")
    }
    if (pegou) {
      j.morto = { como: a.tipo, dono: a.dono, lugar: a.lugar, ajuda: ajuda(j, a.dono, t) }
      ev.push("morte")
      return ev
    }
  }
  if (j.chao && !ev.includes("cede") && !(j.culpa?.tipo === "falso" && t - (j.pisados[j.culpa.lugar] ?? -9) < 1.2)) j.culpa = null
  if (j.y < -2) {
    // a fall is whoever's made him fall: the false floor, the spring; with nobody to blame, his own
    j.morto = { como: "queda", por: j.culpa?.tipo ?? null, dono: j.culpa?.dono ?? null, lugar: j.culpa?.lugar ?? null, ajuda: j.culpa ? ajuda(j, j.culpa.dono, t) : null }
    ev.push("morte")
    return ev
  }
  const s = Math.floor(j.x / LARGO)
  if (s > j.sala && j.chao) (j.sala = s), ev.push("sala")
  if (j.x > pista.largo - 1.6 && j.chao) (j.fim = true), ev.push("fim")
  return ev
}

/**
 * Where a spring sends whoever steps on it and keeps still: { pontos: [[x, y]…], parceiros: the other traps it throws
 * him into at some moment of the cycle }. It hardly kills alone: this is what shows whose trap it works with.
 */
export function arco(pista, a) {
  const pontos = []
  const parceiros = new Map()
  const sem = { dx: 0, pulo: false, pulou: false, arrancou: false }
  for (let t0 = 0; t0 < CICLO; t0 += 0.2) {
    const j = { ...nascer(a.sala), x: a.x, y: a.y }
    for (let i = 0; i < 1.6 / PASSO && !j.morto; i++) {
      const ev = passo(pista, j, sem, t0 + i * PASSO)
      if (!t0 && i % 6 === 0) pontos.push([j.x, j.y + CORPO.h / 2])
      if (i > 20 && ev.includes("pouso")) break
    }
    if (j.morto && j.morto.como !== "queda" && j.morto.lugar !== a.lugar) parceiros.set(j.morto.lugar, pista.armadilhas.find((b) => b.lugar === j.morto.lugar))
    if (j.morto?.como === "queda" && !parceiros.has("queda")) parceiros.set("queda", null)
  }
  return { pontos, parceiros: [...parceiros.values()].filter(Boolean), cai: parceiros.has("queda") }
}
