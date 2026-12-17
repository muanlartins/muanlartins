// Sitting on a seat, measured on the skin (festa; Luan, 2026-12-14: the guests sank into the sofa, the bench and the
// armchair, "afundados dentro dos elementos"). The characters' root is their hips bone; seated, their butt is ~0.09–0.13
// below it and their back ~0.08–0.25 behind it (a backpack, a cape), different for each look. So each character is
// measured once in its seated pose (its skinned vertices) and placed by the seat's real surface and backrest, which
// scripts/festa/blender/base.py's medir_assentos writes into the seat's mark (`sentado`, `encosto`).
import * as THREE from "three"
import { criarSonda } from "./sonda.js"

const medidas = new Map()
const MACIO = 0.015 // a cushion gives a little under anyone

// The seated skin of `b` in its root's space: `nadega`, how far under the hips the skin it sits on is (negative), and
// `costas`, how far behind the hips its back goes (positive). Poses it in `clipe` to measure, keyed by `chave` (the look).
export function medirSentado(b, chave, clipe = "sentado_quieto") {
  const k = `${chave}|${clipe}`
  if (medidas.has(k)) return medidas.get(k)
  b.acao(clipe, { transicao: 0 })
  b.atualizar(0, { pronta: true })
  const raiz = b.raiz
  const salvo = raiz.matrix.clone()
  raiz.position.set(0, 0, 0)
  raiz.rotation.set(0, 0, 0)
  raiz.updateMatrixWorld(true)
  // the skin reads the bones' matrices of the last draw: take them from this pose
  raiz.traverse((m) => { if (m.isSkinnedMesh) m.skeleton.update() })
  const v = new THREE.Vector3()
  // the knee, for how far forward the thigh goes
  let joelho = 0.25
  raiz.traverse((o) => {
    if (o.isBone && /LowerLeg/.test(o.name)) joelho = Math.min(joelho, Math.max(0.1, o.getWorldPosition(v).z))
  })
  const assento = [], costas = []
  raiz.traverse((m) => {
    if (!m.isSkinnedMesh || !m.visible) return
    const pos = m.geometry.attributes.position
    for (let i = 0; i < pos.count; i += 2) {
      m.getVertexPosition(i, v)
      v.applyMatrix4(m.matrixWorld)
      if (v.z > -0.2 && v.z < joelho * 0.55 && v.y < 0.15) assento.push(v.y)
      // the trunk's lower back only, where the backrest is met (the seat's rays at 0.18–0.34 over it): the arms hang
      // at the sides a little behind and kept everyone 0.35 m off the backrest
      if (v.y > 0.05 && v.y < 0.3 && Math.abs(v.x) < 0.14) costas.push(v.z)
    }
  })
  raiz.matrix.copy(salvo)
  raiz.matrix.decompose(raiz.position, raiz.quaternion, raiz.scale)
  raiz.updateMatrixWorld(true)
  assento.sort((a, b) => a - b)
  costas.sort((a, b) => a - b)
  const r = {
    nadega: assento.length ? assento[Math.floor(assento.length * 0.01)] : -0.11,
    costas: costas.length ? -costas[Math.floor(costas.length * 0.01)] : 0.1,
    joelho, // the knee bone, in front of the hips
  }
  medidas.set(k, r)
  return r
}

// Where the root goes on a seat: its mark's point (x, z), facing `giro` (0 = +z), the surface `sentado` and the
// backrest `encosto` metres behind the point (0: none). The back rests on the backrest when it's close enough to
// reach with the thighs still on the seat; with none, the hips stay over the point.
export function poseNoAssento(seat, medida) {
  const fx = Math.sin(seat.giro), fz = Math.cos(seat.giro)
  const y = seat.sentado - medida.nadega - MACIO
  let recuo = 0
  if (seat.encosto > 0) recuo = Math.max(-0.12, Math.min(0.4, seat.encosto - medida.costas))
  // a seat deeper than the thighs (the Mole): the knees stay at its front edge, or the shins go through the cushion
  if (seat.beira != null) recuo = Math.min(recuo, medida.joelho - seat.beira + 0.03)
  return { x: seat.x - fx * recuo, y, z: seat.z - fz * recuo }
}

// The way down and up: the kit's `sentar` and `levantar` (Quaternius' Sitting_Enter and _Exit, retargeted) are standing
// moves (vivo.js's DE_PE: the root stays at the standing hips' height and the clip lowers the body), and `sentar` ends,
// at ~0.9 s, in the seated idle's own pose: the hips 0.30 under and 0.22 behind the standing root, the feet where they
// were. So the root stands where the hips will end up on the measured seat (poseNoAssento) minus that offset, and goes up
// or down only as fast as the clip's hips do: the feet stay planted, the seat is met exactly, and the cut to the seated
// idle shows nothing. Measured once per look like the seated skin.
const curvas = new Map()
export function medirTransicao(b, chave, clipe) {
  const k = `${chave}|${clipe}`
  if (curvas.has(k)) return curvas.get(k)
  const raiz = b.raiz
  const salvo = raiz.matrix.clone()
  raiz.position.set(0, 0, 0)
  raiz.rotation.set(0, 0, 0)
  const v = new THREE.Vector3()
  let quadril = null
  raiz.traverse((o) => { if (o.isBone && /Hips$/.test(o.name)) quadril = o })
  // standing: the root's height with the feet on the floor
  b.acao("em_pe", { transicao: 0 })
  b.atualizar(0, { pronta: true })
  raiz.updateMatrixWorld(true)
  const dePe = -new THREE.Box3().setFromObject(raiz, true).min.y
  const dur = b.duracao(clipe) || 1
  b.acao(clipe, { transicao: 0 })
  const amostras = []
  for (let i = 0; i <= 24; i++) {
    const t = (dur * 0.97 * i) / 24
    b.atualizar(t, { pronta: true })
    raiz.updateMatrixWorld(true)
    quadril.getWorldPosition(v)
    amostras.push([t, v.y, v.z])
  }
  raiz.matrix.copy(salvo)
  raiz.matrix.decompose(raiz.position, raiz.quaternion, raiz.scale)
  raiz.updateMatrixWorld(true)
  // where the move is done: the hips lowest (sitting down) or highest (standing up), and still from there on
  const ys = amostras.map((a) => a[1])
  const alvo = clipe === "sentar" ? Math.min(...ys) : Math.max(...ys)
  const fim = amostras.find((a) => Math.abs(a[1] - alvo) < 0.004)[0]
  const r = { dur, fim, dePe, amostras, baixo: clipe === "sentar" ? amostras.find((a) => a[0] === fim) : amostras[0] }
  curvas.set(k, r)
  return r
}

function naCurva(c, t) {
  const a = c.amostras
  if (t <= a[0][0]) return a[0]
  for (let i = 1; i < a.length; i++) {
    if (t <= a[i][0]) {
      const k = (t - a[i - 1][0]) / (a[i][0] - a[i - 1][0])
      return [t, a[i - 1][1] + (a[i][1] - a[i - 1][1]) * k, a[i - 1][2] + (a[i][2] - a[i - 1][2]) * k]
    }
  }
  return a[a.length - 1]
}

// The root at `t` seconds into `sentar` or `levantar` (`c` its medirTransicao) for the seated hips `alvo` (poseNoAssento)
// facing `giro`: over the hips' spot minus the clip's low offset, its height from standing (feet on the floor) to the
// seat's, as far along as the clip's own hips are between up and down.
export function raizNaTransicao(c, alvo, giro, t) {
  const [, by, bz] = c.baixo
  const fx = Math.sin(giro), fz = Math.cos(giro)
  const x = alvo.x - fx * bz, z = alvo.z - fz * bz
  const yBaixo = alvo.y - by // the root that puts the low hips on the seat
  const ys = c.amostras.map((a) => a[1])
  const alto = Math.max(...ys), baixo = Math.min(...ys)
  const k = alto - baixo > 1e-3 ? (alto - naCurva(c, t)[1]) / (alto - baixo) : 1
  return { x, y: c.dePe + (yBaixo - c.dePe) * k, z }
}

// How far in front of the mark the seat's front edge is: rays straight down, stepping forward from the mark, until one
// no longer lands on the seat (within 6 cm of its surface). A deep lounge chair (the Mole) has it far out, so the way
// down there ends on the edge and the guest then slides back into the chair (`deslize`).
// The rays are sonda.js's (built once per list of meshes): three.js's tried every triangle of a room's furniture.
const sondas = new WeakMap()
export function beiraDoAssento(seat, malhas) {
  if (!sondas.has(malhas)) sondas.set(malhas, criarSonda(malhas))
  const sonda = sondas.get(malhas)
  const fx = Math.sin(seat.giro), fz = Math.cos(seat.giro)
  for (let d = 0; d <= 0.8; d += 0.02) {
    const y = sonda.abaixo(seat.x + fx * d, seat.z + fz * d, seat.sentado + 0.3)
    // nothing under it, a drop, or something well over the seat (a stool's counter, a table's top): the edge
    if (y === null || y < seat.sentado - 0.06 || y > seat.sentado + 0.12) return d
  }
  return 0.8
}

// Where the hips land at the end of `sentar` (and leave from in `levantar`): the seated pose itself when the feet, about
// -bz in front of the hips, already clear the seat's edge; else that far forward, on the edge. `extra` is the slide.
export function pousoNoAssento(c, alvo, giro, beira, recuo) {
  const extra = Math.max(0, beira + recuo + 0.04 + c.baixo[2])
  const fx = Math.sin(giro), fz = Math.cos(giro)
  return { x: alvo.x + fx * extra, y: alvo.y, z: alvo.z + fz * extra, extra }
}
