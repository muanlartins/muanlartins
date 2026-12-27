// The Claudinhos of the Oficina: each one a creator's character (Klein Toon, receita.js) in the workshop's
// overalls, the colour of its bench on its shirt, walking round the room (oficina/sala.js) to the station that matches
// what its session is doing, and doing it there with the kit's moves (retargeted from Quaternius' CC0 library,
// scripts/criador/movimentos.json; never animated by hand).
//
// An original character: warm terracotta and cream, spiky hair, workshop goggles and a headset (it talks to Luan),
// never anyone's logo.
import * as THREE from "three"
import { criarVivo } from "../torcedor3d/vivo.js"
import { codigoDe } from "../torcedor3d/receita.js"
import { ANEL } from "./sala.js"

const escurecer = (hex, k) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")

/**
 * Each bench's Claudinho has a look of its own besides its colour (Luan, 2026-12-14: "a customização que pode ser
 * um pouco mais variada"): its hair, skin, build and one or two things a workshop's people wear. `null` is the host's.
 */
export const VISUAIS = [
  { cabelo: ["cabelo-cachos", "#4a2a1a"], pele: "#c98b62", corpo: { cheinho: 0.35, altura: 0.9 }, extras: { chapeu: ["bone", "#f0eee6", "#1f2430"] } },
  { cabelo: ["cabelo-coque", "#2b1d16"], pele: "#f1c7a3", corpo: { feminino: 0.7, altura: 0.92 }, extras: { oculos: ["oculos-redondos", "#1f2430", "#1f2430"] } },
  { cabelo: ["cabelo-black", "#1a1210"], pele: "#8a5a3c", corpo: { forte: 0.4, altura: 1 }, extras: { oculos: ["oculos-de-oficina", "#ffd23f", "#1f2430"] } },
  { cabelo: ["cabelo-rabo", "#c8863a"], pele: "#f6d5b8", corpo: { feminino: 0.6, altura: 0.88 }, extras: { chapeu: ["gorro-caido", "#7bd389", "#3d3929"] } },
  { cabelo: ["cabelo-curto-com-risca", "#3b2418"], pele: "#e0a982", corpo: { cheinho: 0.1, altura: 0.97 }, extras: { pescoco: ["lenco-pescoco", "#ffd166", "#ffd166"], oculos: ["oculos-retangulares", "#1f2430", "#1f2430"] } },
  { cabelo: ["cabelo-trancas-contas", "#241712"], pele: "#a86f4c", corpo: { feminino: 0.8, altura: 0.9 }, extras: { costas: ["mochila", "#85a7ff", "#3d3929"] } },
]
const visualDe = (i) => (i === null || i === undefined ? null : VISUAIS[((i % VISUAIS.length) + VISUAIS.length) % VISUAIS.length])

/** The Claudinho's recipe, its overalls in `cor` (the bench's), so each bench's Claudinho reads apart; `visual` its look. */
export function receitaDoClaudinho(cor = "#d97757", visual = null) {
  const vis = visualDe(visual)
  const extras = Object.fromEntries(Object.entries(vis?.extras ?? {}).map(([slot, [id, a, b]]) => [slot, { id, cores: [a, b] }]))
  return codigoDe({
    v: 1,
    pele: vis?.pele ?? "#f1c7a3",
    corpo: { feminino: 0.25, forte: 0, cheinho: 0.15, altura: 0.95, cabeca: 1, barriga: 0, quadril: 0, pernas: 0, compacto: 0.6, ...vis?.corpo },
    rosto: {
      olhos: "redondo", iris: "grande", sobrancelha: "arqueada", cilios: "nenhum", nariz: "ponto", boca: "sorriso", marcas: ["rubor"],
      corOlhos: "#3b2418", corSobrancelha: "#8a3a22", olhosTam: 0.25, narizTam: 0, queixo: -0.2, bochecha: 0.3,
    },
    pecas: {
      cabelo: vis ? { id: vis.cabelo[0], cores: [vis.cabelo[1], escurecer(vis.cabelo[1], 0.75)] } : { id: "cabelo-espetado", cores: ["#d97757", "#b5553a"] },
      cima: { id: "camiseta", cores: ["#f0eee6", "#f0eee6"] },
      peito: { id: "jardineira-de-oficina", cores: [cor, escurecer(cor, 0.8)] },
      baixo: { id: "calca", cores: ["#3d3929", "#3d3929"] },
      pes: { id: "tenis", cores: ["#f0eee6", "#c96442"] },
      // the headset is the host's: it's the one that talks with Luan
      ...(vis ? {} : { orelhas: { id: "fone-microfone", cores: ["#1f2430", "#d97757"] } }),
      ...extras,
    },
    livre: [],
  })
}

// ---------- walking round the corridor ----------
const PERIMETRO = 2 * (ANEL.x1 - ANEL.x0 + ANEL.z1 - ANEL.z0)
/** Where a point on the corridor's rectangle is along it (0 at the back-left corner, going clockwise seen from above). */
function aoLongo(p) {
  const w = ANEL.x1 - ANEL.x0
  const d = ANEL.z1 - ANEL.z0
  const dist = [Math.abs(p.z - ANEL.z0), Math.abs(p.x - ANEL.x1), Math.abs(p.z - ANEL.z1), Math.abs(p.x - ANEL.x0)]
  const lado = dist.indexOf(Math.min(...dist))
  if (lado === 0) return THREE.MathUtils.clamp(p.x - ANEL.x0, 0, w)
  if (lado === 1) return w + THREE.MathUtils.clamp(p.z - ANEL.z0, 0, d)
  if (lado === 2) return w + d + THREE.MathUtils.clamp(ANEL.x1 - p.x, 0, w)
  return 2 * w + d + THREE.MathUtils.clamp(ANEL.z1 - p.z, 0, d)
}
function pontoEm(s) {
  const w = ANEL.x1 - ANEL.x0
  const d = ANEL.z1 - ANEL.z0
  s = ((s % PERIMETRO) + PERIMETRO) % PERIMETRO
  if (s <= w) return new THREE.Vector3(ANEL.x0 + s, 0, ANEL.z0)
  if (s <= w + d) return new THREE.Vector3(ANEL.x1, 0, ANEL.z0 + s - w)
  if (s <= 2 * w + d) return new THREE.Vector3(ANEL.x1 - (s - w - d), 0, ANEL.z1)
  return new THREE.Vector3(ANEL.x0, 0, ANEL.z1 - (s - 2 * w - d))
}
const naBorda = (p) => Math.abs(p.z - ANEL.z0) < 0.6 || Math.abs(p.z - ANEL.z1) < 0.6 || Math.abs(p.x - ANEL.x0) < 0.6 || Math.abs(p.x - ANEL.x1) < 0.6
/** From one place to another: out of the first by its way, round the corridor the short way, in by the other's. */
export function caminho(de, para) {
  const saida = [...(de.via ?? [])]
  const entrada = [...(para.via ?? [])].reverse()
  const pts = [...saida]
  const a = saida.at(-1)
  const b = entrada[0]
  if (a && b && naBorda(a) && naBorda(b)) {
    const sa = aoLongo(a)
    const sb = aoLongo(b)
    let delta = sb - sa
    if (delta > PERIMETRO / 2) delta -= PERIMETRO
    if (delta < -PERIMETRO / 2) delta += PERIMETRO
    const w = ANEL.x1 - ANEL.x0
    const d = ANEL.z1 - ANEL.z0
    const cantos = [0, w, w + d, 2 * w + d]
    const passa = cantos
      .flatMap((c) => [c, c + PERIMETRO, c - PERIMETRO])
      .filter((c) => (delta > 0 ? c > sa + 0.1 && c < sa + delta - 0.1 : c < sa - 0.1 && c > sa + delta + 0.1))
      .sort((x, y) => (delta > 0 ? x - y : y - x))
    for (const c of passa) pts.push(pontoEm(c))
  }
  pts.push(...entrada, (para.chegada ?? para.pos).clone().setY(0))
  return pts
}

const VELOCIDADE = 14 // scene units a second, in case the walk's stride can't be measured
// the walk played this much faster than the clip, and the Claudinho moves as much faster, so no foot slides (Luan,
// 2026-12-14: they were slow going round the room)
const PRESSA = 1.6

/**
 * A Claudinho in the room: `irPara(lugar, { clipe, sentado })` walks there and does `clipe`; `fazer(clipe, s)` plays
 * a move for `s` seconds where it is; `mao(on)` raises a hand (calling Luan); `atualizar(t, dt)`.
 */
export function criarClaudinho(cena, { cor, escala, lugarInicial, visual = null }) {
  const v = criarVivo(receitaDoClaudinho(cor, visual), { escala, contorno: escala * 0.005 })
  let relogio = 0
  cena.add(v.raiz)
  v.raiz.position.copy(lugarInicial.pos)
  v.raiz.rotation.y = lugarInicial.giro
  let onde = lugarInicial
  let rota = []
  let alvo = { lugar: lugarInicial, clipe: "em_pe", sentado: false }
  let passo = VELOCIDADE
  let momento = null // { clipe, ate }
  let maoLevantada = false
  let carregado = false
  let quadril = 0 // the hips' height standing (vivo.js puts the root at the hips), measured once it's in
  v.raiz.visible = false
  const alto = new THREE.Vector3()
  v.pronto.then((ok) => {
    if (!ok) return
    const p = v.passada("andar")
    if (p > 0.5) passo = p * 1.15 * PRESSA
    const y0 = v.raiz.position.y
    v.acao("em_pe", { transicao: 0 })
    v.atualizar(0)
    v.raiz.updateMatrixWorld(true)
    quadril = y0 - new THREE.Box3().setFromObject(v.raiz, true).min.y
    carregado = true
    v.acao(alvo.sentado && !rota.length ? alvo.clipe : rota.length ? "andar" : alvo.clipe, { transicao: 0 })
  })
  const giroPara = (de, para) => Math.atan2(para.x - de.x, para.z - de.z)
  function virar(alvoGiro, dt, rapidez = 8) {
    let d = alvoGiro - v.raiz.rotation.y
    d = Math.atan2(Math.sin(d), Math.cos(d))
    v.raiz.rotation.y += d * Math.min(1, dt * rapidez)
  }
  return {
    v,
    get lugar() {
      return alvo.lugar
    },
    get carregado() {
      return carregado
    },
    get andando() {
      return rota.length > 0
    },
    irPara(lugar, { clipe = "em_pe", sentado = false } = {}) {
      if (lugar === alvo.lugar) {
        if (clipe !== alvo.clipe) {
          alvo = { lugar, clipe, sentado }
          if (!rota.length && !momento) v.acao(clipe, { transicao: 0.35 })
        }
        return
      }
      const de = rota.length ? { pos: v.raiz.position.clone(), via: [] } : onde
      rota = caminho(de, lugar)
      // leaving a seat: up and off the stool, on the floor beside it
      if (alvo.sentado) v.raiz.position.copy(alvo.lugar.chegada ?? alvo.lugar.pos).setY(0)
      alvo = { lugar, clipe, sentado }
      momento = null
      v.acao("andar", { transicao: 0.25 })
    },
    /** A move for `s` seconds where it is, then back to what it was doing. */
    fazer(clipe, s) {
      if (rota.length) return
      momento = { clipe, ate: performance.now() + s * 1000 }
      v.acao(clipe, { transicao: 0.25 })
    },
    mao(on) {
      maoLevantada = on
      if (!on) v.alcancar({})
    },
    atualizar(t, dt) {
      if (rota.length) {
        const p = v.raiz.position
        const prox = rota[0]
        const d = Math.hypot(prox.x - p.x, prox.z - p.z)
        const anda = passo * dt
        if (d <= anda) {
          p.set(prox.x, 0, prox.z)
          rota.shift()
          if (!rota.length) {
            onde = alvo.lugar
            if (alvo.sentado) p.copy(alvo.lugar.pos)
            v.acao(alvo.clipe, { transicao: 0.35 })
          }
        } else {
          p.x += ((prox.x - p.x) / d) * anda
          p.z += ((prox.z - p.z) / d) * anda
          virar(giroPara(p, prox), dt)
        }
      } else {
        const g = alvo.lugar.olhar ? giroPara(v.raiz.position, alvo.lugar.olhar) : alvo.lugar.giro
        virar(g, dt, 5)
        if (momento && performance.now() > momento.ate) {
          momento = null
          v.acao(alvo.clipe, { transicao: 0.3 })
        }
      }
      if (maoLevantada && !rota.length && v.osso("cabeca", alto)) {
        // the right hand up over the head, waving a little
        const lado = new THREE.Vector3(-Math.cos(v.raiz.rotation.y), 0, Math.sin(v.raiz.rotation.y))
        alto.addScaledVector(lado, escala * 0.18 + Math.sin(t * 7) * escala * 0.05).add(new THREE.Vector3(0, escala * 0.32, 0))
        v.alcancar({ R: alto })
      }
      // standing (or walking) the hips at their height over the floor; seated, on the seat
      v.raiz.position.y = !rota.length && alvo.sentado ? alvo.lugar.pos.y : quadril
      relogio += (dt || 0) * (rota.length ? PRESSA : 1)
      v.atualizar(relogio)
    },
    descartar() {
      cena.remove(v.raiz)
      v.descartar()
    },
  }
}
