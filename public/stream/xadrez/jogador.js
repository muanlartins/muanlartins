// One of the two at the table, and the hand that makes each move of the real game.
//
// The hips stay on the stool; everything else bends from them. As they sit down their own mesh is measured
// (medirCorpo): how far from the table's edge the belly leaves them, and how far the trunk can lean before the chest or
// the chin touches the top or the pieces. So nobody goes into the table, whatever their build: what the lean can't give,
// the turn of the shoulders does, and then the arm, which stretches a little as a cartoon's.
//
// The hands rest on the table, never on the lap (a hand coming up from there goes through the stone). A move is one path
// of the right hand, a list of stretches (`trechos`): to the piece, over the others, down; what was taken comes away in
// the same hand, to the side of the board; the clock; back. What's held hangs from the fingers, so it never flies alone.
//
// The clip (vivo.js) gives the breathing; here, after it, the bones are posed over it each frame. Cheering is done from
// the stool too, both fists up (the standing clips keep the arms low, and two of them fold over the board), and who lost
// holds their head.
import * as THREE from "three"
import { doisOssos } from "../torcedor3d/bracos.js"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const Q = () => new THREE.Quaternion()
const limitar = (x, a, b) => Math.min(b, Math.max(a, x))
const suave = (k) => ((k = limitar(k, 0, 1)), k * k * k * (k * (k * 6 - 15) + 10)) // as a hand moves: no jerk at either end
const mola = (dt, v) => 1 - Math.exp(-dt * v)
const Y = V(0, 1, 0)
const LONGE = 0.47 // nobody's hips nearer the middle than this: the heads are big, and two noses have to fit over the board

/** Bone `o` turned by `q`, a turn in the world. */
function girarNoMundo(o, q) {
  const pai = o.parent.getWorldQuaternion(Q())
  o.quaternion.premultiply(pai.clone().invert().multiply(q).multiply(pai))
  o.updateMatrixWorld(true)
}

/** `s`: -1 the left seat, 1 the right; `b`: their criarVivo, loaded; `mesa`: { y, x, z, grosso } the top and half its sides. */
export function criarJogador({ b, assento, s, pecas, mesa, aoPousar = () => {}, aoBater = () => {} }) {
  const osso = (n) => b.raiz.getObjectByName(`J_Bip_${n}`)
  const O = { quadril: osso("C_Hips"), coluna: ["C_Spine", "C_Chest", "C_UpperChest"].map(osso).filter(Boolean), pescoco: osso("C_Neck"), cabeca: osso("C_Head") }
  const LADOS = {}
  for (const l of ["L", "R"]) {
    LADOS[l] = {
      braco: osso(`${l}_UpperArm`), ante: osso(`${l}_LowerArm`), mao: osso(`${l}_Hand`), ind: osso(`${l}_Index1`), min: osso(`${l}_Little1`), med: osso(`${l}_Middle1`),
      dedos: ["Index", "Middle", "Ring", "Little"].map((d) => [1, 2, 3].map((k) => osso(`${l}_${d}${k}`)).filter(Boolean)), dedao: [2, 3].map((k) => osso(`${l}_Thumb${k}`)).filter(Boolean),
      coxa: osso(`${l}_UpperLeg`), canela: osso(`${l}_LowerLeg`), pe: osso(`${l}_Foot`), dedo: osso(`${l}_ToeBase`),
      peso: 1, aperto: 0.2, p: V(), d: V(0, 0, 1), sinal: l === "L" ? 1 : -1, // the model's left is its +x
    }
  }
  for (const L of Object.values(LADOS)) L.p0 = [L.ante.position.clone(), L.mao.position.clone()]
  // the fingers as the model is bound, straight: each frame starts from them, not from the clip's half fist
  const esqueleto = (() => { let k = null; b.raiz.traverse((o) => { if (o.isSkinnedMesh && !k && o.skeleton.bones.includes(LADOS.R.mao)) k = o.skeleton }); return k })()
  const presa = (o) => { const i = esqueleto?.bones.indexOf(o) ?? -1; return i < 0 ? null : esqueleto.boneInverses[i].clone().invert() }
  for (const l of ["L", "R"]) {
    const L = LADOS[l]
    L.retos = []
    for (const o of ["Thumb", "Index", "Middle", "Ring", "Little"].flatMap((d) => [1, 2, 3].map((k) => osso(`${l}_${d}${k}`)))) {
      const m = o && presa(o), p = o && presa(o.parent)
      if (m && p) L.retos.push([o, Q().setFromRotationMatrix(p.invert().multiply(m))])
    }
    // the pads of the two that hold, a little past their last joint
    for (const [nome, d] of [["polegar", "Thumb"], ["indicador", "Index"]]) {
      const [a, m, f] = [1, 2, 3].map((k) => osso(`${l}_${d}${k}`))
      if (!a || !m || !f) continue
      const ponta = new THREE.Object3D()
      ponta.position.copy(f.position).multiplyScalar(0.45)
      f.add(ponta)
      L[nome] = { a, m, f, ponta }
    }
    L.pinca = 0
    L.raio = 0.02
    L.lados = 0
  }
  const GIRO = -s * (Math.PI / 2)
  const frente = V(-s, 0, 0), esquerda = V(0, 0, s) // the body's, in the world
  b.raiz.rotation.y = GIRO
  b.acao("sentado_quieto", { transicao: 0 })
  b.atualizar(0)
  b.raiz.updateMatrixWorld(true)
  const senta = { pernas: {}, quadril: O.quadril.getWorldQuaternion(Q()) }
  for (const l of ["L", "R"]) senta.pernas[l] = ["coxa", "canela", "pe", "dedo"].map((n) => LADOS[l][n]).filter(Boolean).map((o) => [o, o.quaternion.clone()])

  // ---------- the trunk ----------
  /** The spine bent `dobra` forward, turned `torce` to the left and tipped `tomba` to the left, over the clip; the head kept up by the neck. */
  function dobrar(dobra, torce, tomba, cabecaDesce, cabecaGira) {
    const n = O.coluna.length
    const q = Q().setFromAxisAngle(Y, torce / n).multiply(Q().setFromAxisAngle(esquerda, dobra / n)).multiply(Q().setFromAxisAngle(frente, -tomba / n))
    for (const o of O.coluna) girarNoMundo(o, q)
    const sobra = Q().setFromAxisAngle(Y, (cabecaGira - torce) / 2).multiply(Q().setFromAxisAngle(esquerda.clone().applyAxisAngle(Y, cabecaGira), (cabecaDesce - dobra) / 2)).multiply(Q().setFromAxisAngle(frente, (tomba * 0.7) / 2))
    for (const o of [O.pescoco, O.cabeca]) if (o) girarNoMundo(o, sobra)
  }

  // ---------- the measures ----------
  const corpo = medirCorpo()
  function pontosDoCorpo() {
    const r = []
    const feitas = new Set()
    b.raiz.updateMatrixWorld(true)
    b.raiz.traverse((o) => {
      const g = o.geometry
      if (!o.isMesh || !o.visible || !g?.attributes.position || feitas.has(g)) return
      feitas.add(g)
      const n = g.attributes.position.count, passo = Math.max(1, Math.floor(n / 900))
      for (let i = 0; i < n; i += passo) {
        let nome = ""
        if (o.isSkinnedMesh) {
          let w = -1
          for (let k = 0; k < 4; k++) { const q = g.attributes.skinWeight.getComponent(i, k); if (q > w) { w = q; nome = o.skeleton.bones[g.attributes.skinIndex.getComponent(i, k)].name } }
        } else for (let q = o.parent; q && q !== b.raiz && !nome; q = q.parent) if (/J_Bip/.test(q.name)) nome = q.name
        if (/Arm|Hand|Index|Middle|Ring|Little|Thumb|Shoulder/.test(nome)) continue
        const v = o.getVertexPosition(i, V()).applyMatrix4(o.matrixWorld)
        r.push({ v, cabeca: /Head/.test(nome), perna: /Leg|Foot|Toe/.test(nome), coxa: /UpperLeg|Hips/.test(nome) })
      }
    })
    return r
  }
  function medirCorpo() {
    b.raiz.rotation.y = GIRO
    const comp = (a, c) => a.getWorldPosition(V()).distanceTo(c.getWorldPosition(V()))
    b.raiz.position.set(0, 0, 0)
    b.raiz.updateMatrixWorld(true)
    const ancas = (v) => v.dot(frente)
    const parado = pontosDoCorpo()
    // where they sit: the lowest of the hips and thighs over the stool
    const baixo = Math.min(...parado.filter((p) => p.coxa && ancas(p.v) < 0.04 && ancas(p.v) > -0.1).map((p) => p.v.y))
    const quadrilY = assento - limitar(baixo, -0.2, -0.05) - 0.015
    const topo = mesa.y - quadrilY // the table's top, from the hips
    const tronco = (pts, de, ate) => Math.max(0.05, ...pts.filter((p) => !p.perna && p.v.y > de && p.v.y < ate).map((p) => ancas(p.v)))
    const folga = tronco(parado, topo - mesa.grosso - 0.01, topo + 0.02) + 0.02 // from the hips to the table's edge
    const ombro = [], rostoF = [], guarda = [...O.coluna, O.pescoco, O.cabeca].filter(Boolean).map((o) => [o, o.quaternion.clone()])
    let maxima = 0
    for (let k = 0; k <= 11; k++) {
      const a = k * 0.1
      for (const [o, q] of guarda) o.quaternion.copy(q)
      b.raiz.updateMatrixWorld(true)
      dobrar(a, 0, 0, 0.25, 0)
      const o = LADOS.R.braco.getWorldPosition(V())
      ombro.push({ f: ancas(o), y: o.y + quadrilY, l: Math.abs(o.dot(esquerda)) })
      // the chest over the edge has to clear the stone, and over the board, the pieces
      const pts = pontosDoCorpo()
      const bate = pts.some((p) => !p.perna && ((ancas(p.v) > folga - 0.004 && p.v.y < topo + 0.012) || (ancas(p.v) > folga + 0.06 && p.v.y < topo + pecas.ALTURA)))
      if (bate && k > 1) break
      maxima = a
      rostoF.push(Math.max(...pts.filter((p) => p.cabeca).map((p) => ancas(p.v))))
    }
    for (const [o, q] of guarda) o.quaternion.copy(q)
    const altoDaCabeca = (O.cabeca?.getWorldPosition(V()).y ?? 0.4) + 0.06
    const rostoMeio = Math.max(0.1, ...parado.filter((p) => p.cabeca && Math.abs(p.v.y - altoDaCabeca) < 0.03 && p.v.dot(frente) > 0).map((p) => Math.abs(p.v.dot(esquerda))))
    const R = LADOS.R
    return { quadrilY, folga, maxima, ombro, rostoF, rosto: rostoMeio, palma: comp(R.mao, R.med), braco: comp(R.braco, R.ante) + comp(R.ante, R.mao), mao: comp(R.mao, R.med) * 1.45, tornozelo: R.pe.getWorldPosition(V()).y - Math.min(...parado.map((p) => p.v.y)) }
  }
  const X = Math.max(mesa.x + corpo.folga, LONGE) // the hips, from the table's centre
  b.raiz.position.set(s * X, corpo.quadrilY, 0)
  const ombroEm = (a) => {
    const k = limitar(a / 0.1, 0, corpo.ombro.length - 1), i = Math.min(corpo.ombro.length - 2, Math.floor(k)), t = k - i
    const [p, q] = [corpo.ombro[Math.max(0, i)], corpo.ombro[Math.max(0, i) + 1] ?? corpo.ombro[0]]
    return { f: p.f + (q.f - p.f) * t, y: p.y + (q.y - p.y) * t, l: p.l + (q.l - p.l) * t }
  }

  // ---------- the hands ----------
  /** Which way the hand points to hold something at `p`: out along the arm, tipped down; turned inwards to take a knight by its sides. */
  function mira(p, lados = 0) {
    const f = (p.x - s * X) * -s - 0.05, l = p.z * s + 0.09
    const a = limitar(Math.atan2(l, Math.max(0.12, f)) * 0.6, -0.5, 0.7) + 0.15 + lados * 0.4
    return V().addScaledVector(frente, Math.cos(a)).addScaledVector(esquerda, Math.sin(a)).multiplyScalar(0.84).setY(-0.54).normalize()
  }
  /** The wrist, for the hand pointing `d` to have `p` at its fingertips (`pinca` 0) or between thumb and forefinger (1). */
  function punhoDe(p, d, pinca, sinal) {
    const reto = p.clone().addScaledVector(d, -corpo.mao)
    if (pinca < 0.001) return reto
    const t = V().crossVectors(Y, d).normalize().multiplyScalar(-sinal) // to the thumb's side
    const palma = V().crossVectors(d, t).multiplyScalar(sinal)
    if (palma.y > 0) palma.negate()
    return reto.lerp(p.clone().addScaledVector(d, -1.16 * corpo.palma).addScaledVector(t, -0.36 * corpo.palma).addScaledVector(palma, -0.8 * corpo.palma), pinca)
  }
  const noMundo = (f, y, l) => V(s * X, y, 0).addScaledVector(frente, f).addScaledVector(esquerda, l)
  const descanso = (l, abre = 0.135) => ({
    p: noMundo(corpo.folga + 0.025 + 0.35 * corpo.mao, mesa.y + 0.048, LADOS[l].sinal * (abre - 0.05)),
    d: V().copy(esquerda).multiplyScalar(-LADOS[l].sinal * 0.8).addScaledVector(frente, 0.55).setY(-0.12).normalize(),
  })
  for (const l of ["L", "R"]) { const r = descanso(l); LADOS[l].p.copy(r.p); LADOS[l].d.copy(r.d) }

  /** How far the face comes over the table, leaning `a`. */
  const rostoEm = (a) => a < 0 ? corpo.rostoF[0] + 0.28 * a : corpo.rostoF[limitar(Math.round(a / 0.1), 0, corpo.rostoF.length - 1)]
  /** The most they can lean now: their own body's limit, and the other's head. */
  function teto() {
    const o = api.outro
    if (!o) return corpo.maxima
    let a = corpo.maxima
    while (a > 0.1 && X - rostoEm(a) + o.face < 0.03) a -= 0.05
    return a
  }

  /** Where the trunk goes for the right hand's fingers to be at `p`, pointing `d`. */
  function corpoPara(p, d, pinca = 1) {
    const punho = punhoDe(p, d, pinca, LADOS.R.sinal)
    const f = (punho.x - s * X) * -s, l = punho.z * s // ahead, and to the left
    const torce = limitar(0.25 * Math.max(0, f - corpo.folga - 0.1) / 0.2 + (l + 0.09) * 1.1, -0.3, 0.75)
    const tomba = limitar((l + 0.1) * 0.55, -0.22, 0.22)
    let dobra = 0.1
    const ate = teto()
    for (; dobra < ate; dobra += 0.04) {
      const o = ombroEm(dobra)
      // the right shoulder comes round with the turn
      const of = o.f + o.l * Math.sin(torce), ol = -o.l * Math.cos(torce) + tomba * 0.3
      if (Math.hypot(f - of, punho.y - o.y, l - ol) < corpo.braco * 0.95) break
    }
    return { dobra: Math.min(dobra, ate), torce, tomba }
  }

  const qa = Q(), qb = Q()
  function porMao(L) {
    const { braco, ante, mao } = L
    if (L.peso < 0.01) return
    const guarda = L.peso < 0.99 ? [braco, ante, mao].map((o) => o.quaternion.clone()) : null
    ante.position.copy(L.p0[0])
    mao.position.copy(L.p0[1])
    braco.updateWorldMatrix(true, true)
    const punho = punhoDe(L.p, L.d, L.pinca, L.sinal)
    const falta = braco.getWorldPosition(V()).distanceTo(punho) / (corpo.braco * 0.985)
    LADOS[L.sinal > 0 ? "L" : "R"].estica = falta
    // longer, never thicker: the forearm and the hand slide away along their bones, and the skin with them
    const k = limitar(1 + (falta - 1) * L.peso, 1, 1.7)
    ante.position.multiplyScalar(k)
    mao.position.multiplyScalar(k)
    // the elbow out to its side; level with the hand when reaching over the board, lower at rest
    const alto = limitar((L.p.y - mesa.y - 0.05) / 0.1, 0, 1)
    const polo = V().addScaledVector(esquerda, L.sinal).addScaledVector(Y, -0.55 + 0.5 * alto - 1.2 * (L.abaixa ?? 0)).addScaledVector(frente, -0.45)
    doisOssos(braco, ante, mao, punho, polo)
    // the hand, palm down, along `d`
    if (L.med && L.ind && L.min) {
      const em = mao.getWorldPosition(V())
      const d0 = L.med.getWorldPosition(V()).sub(em).normalize()
      const l0 = L.ind.getWorldPosition(V()).sub(L.min.getWorldPosition(V()))
      l0.addScaledVector(d0, -l0.dot(d0)).normalize()
      const l1 = V().crossVectors(Y, L.d).normalize().multiplyScalar(-L.sinal)
      qa.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d0, l0, V().crossVectors(d0, l0)))
      qb.setFromRotationMatrix(new THREE.Matrix4().makeBasis(L.d.clone(), l1, V().crossVectors(L.d, l1)))
      girarNoMundo(mao, qb.multiply(qa.invert()))
      const eixo = V().crossVectors(Y, L.d).normalize()
      for (const [o, q] of L.retos) o.quaternion.copy(q)
      mao.updateMatrixWorld(true)
      L.dedos.forEach((dedo, i) => {
        // holding, the other three stay open over the piece, each a little more bent than the one before
        const dobra = L.aperto * 0.75 * (1 - L.pinca) + (0.02 + 0.07 * i) * L.pinca
        for (const o of dedo) girarNoMundo(o, Q().setFromAxisAngle(eixo, dobra))
      })
      for (const o of L.dedao) girarNoMundo(o, Q().setFromAxisAngle(L.d, L.sinal * L.aperto * 0.35 * (1 - L.pinca)))
      if (L.pinca > 0.01) pincar(L, l1)
    }
    if (guarda) [braco, ante, mao].forEach((o, i) => { o.quaternion.copy(guarda[i].slerp(qa.copy(o.quaternion), L.peso)) })
    braco.updateMatrixWorld(true)
  }

  /** Thumb and forefinger to the two sides of what's at L.p, `raio` from its middle: one behind it, the other in front. */
  function pincar(L, doPolegar) {
    if (!L.polegar || !L.indicador) return
    const h = L.d.clone().setY(0).normalize(), t = doPolegar.clone().setY(0).normalize()
    const k = 0.45 + 0.75 * L.lados // how far round to the thumb's side: a knight is held across
    const eixo = h.multiplyScalar(Math.cos(k)).addScaledVector(t, -Math.sin(k)).normalize()
    const almofada = L.raio + corpo.palma * 0.1
    for (const [D, lado, polo] of [[L.indicador, 1, V().copy(Y).addScaledVector(eixo, 0.9)], [L.polegar, -1, V().copy(t).addScaledVector(eixo, -0.8).addScaledVector(Y, 0.2)]]) {
      const ossos = [D.a, D.m, D.f], de = ossos.map((o) => o.quaternion.clone())
      // the last joint a little bent, then the other two as an arm
      girarNoMundo(D.f, Q().setFromAxisAngle(V().crossVectors(Y, eixo).normalize(), lado * 0.35))
      doisOssos(D.a, D.m, D.ponta, L.p.clone().addScaledVector(eixo, lado * almofada), polo)
      if (L.pinca < 0.99) {
        ossos.forEach((o, i) => o.quaternion.copy(de[i].slerp(o.quaternion, L.pinca)))
        D.a.updateMatrixWorld(true)
      }
    }
  }

  function porPernas() {
    for (const l of ["L", "R"]) {
      const L = LADOS[l]
      if (!L.coxa || !L.canela || !L.pe) continue
      const de = L.pe.getWorldPosition(V()), pe = L.pe.getWorldQuaternion(Q())
      // the feet on the ground, in front of the table's foot
      const f = Math.min((de.x - s * X) * -s, X - 0.25)
      doisOssos(L.coxa, L.canela, L.pe, noMundo(f, corpo.tornozelo + 0.004, L.sinal * 0.085), V().copy(frente).addScaledVector(Y, 0.5).addScaledVector(esquerda, L.sinal * 0.15))
      girarNoMundo(L.pe, pe.multiply(L.pe.getWorldQuaternion(Q()).invert()))
    }
  }

  // ---------- a move ----------
  const SOLTOS = ["aperto", "pinca", "raio", "lados"] // what goes from one stretch to the next besides the place
  let lance = null
  const noDedo = (p, casa) => V(casa.x, mesa.y + 0.004 + (casa.y || 0) + p.pega.y, casa.z)
  /** A move (pecas3d.js, `pegar`). The draughts' (jogos/damas/pecas.js) may also have `paradas`, where the piece touches
   *  down on its way, the last of them `para`, and `levadas` [{ peca, lugar, guardar }], all it took. */
  function mover(l, dur = 1.35) {
    if (lance) acabar()
    const R = LADOS.R, P = l.peca
    const T = []
    const ate = (p, seg, o = {}) => T.push({ p, seg, d: mira(p, o.lados), arco: 0, aperto: 0.35, pinca: 0, raio: 0.02, lados: 0, ...o })
    const ABRE = 0.011 // the fingers' clearance as they come down on it and as they let go
    const em = (peca, aberta = 0) => ({ pinca: 1, raio: peca.pega.r + aberta * ABRE, lados: peca.pega.lados })
    const espaco = (a, c) => 0.30 + Math.min(0.22, a.distanceTo(c) * 0.5)
    const pegar = (peca, de) => ate(noDedo(peca, de), espaco(R.p, noDedo(peca, de)) + 0.06, { arco: 0.06, ...em(peca, 1) })
    const levar = (peca, de, para, fim, paradas = []) => {
      ate(noDedo(peca, de), 0.09, em(peca))
      for (const p of paradas) {
        ate(noDedo(peca, p), espaco(de, p), { arco: 0.05 + Math.min(0.09, de.distanceTo(p) * 0.6), ...em(peca), leva: peca, fim: () => aoPousar(false) })
        de = p
      }
      ate(noDedo(peca, para), espaco(de, para), { arco: 0.05 + Math.min(0.09, de.distanceTo(para) * 0.6), ...em(peca), leva: peca, fim })
      ate(noDedo(peca, para), 0.07, em(peca, 1))
    }
    pegar(P, l.de)
    const levadas = l.levadas ?? (l.levada ? [{ peca: l.levada, lugar: l.lugar, guardar: () => l.guardar() }] : [])
    levar(P, l.de, l.para, () => { l.pousar(); aoPousar(levadas.length > 0) }, l.paradas?.slice(0, -1))
    let mao = l.para
    for (const { peca: c, lugar, guardar } of levadas) {
      // what was there comes away in the same hand (en passant: from the square beside)
      const de = c.o.position.clone()
      ate(noDedo(c, de), 0.1 + (de.distanceTo(mao) > 0.01 ? 0.12 : 0), { arco: 0.02, ...em(c, 1) })
      ate(noDedo(c, de), 0.07, em(c))
      ate(noDedo(c, lugar), espaco(de, lugar), { arco: 0.08, ...em(c), leva: c, encolhe: true, fim: guardar })
      ate(noDedo(c, lugar), 0.06, em(c, 1))
      mao = lugar
    }
    if (l.torre) {
      pegar(l.torre.peca, l.torre.de)
      levar(l.torre.peca, l.torre.de, l.torre.para, () => { l.torre.peca.o.position.copy(l.torre.para); l.torre.fim?.(); aoPousar(false) })
    }
    if (dur > 0.75) {
      const bt = pecas.botao(s)
      ate(V(bt.x, bt.y + 0.06, bt.z), espaco(l.para, bt) + 0.02, { arco: 0.05, aperto: 0.15 })
      ate(V(bt.x, bt.y + 0.016, bt.z), 0.06, { aperto: 0.1, fim: aoBater })
      ate(V(bt.x, bt.y + 0.06, bt.z), 0.1, { aperto: 0.1 })
    }
    const r = descanso("R")
    ate(r.p, 0.5, { d: r.d, arco: 0.05, aperto: 0.2 })
    // as fast as the game is going
    lance = { ...l, T, i: 0, t: 0, v: Math.max(1 / limitar(dur / 1.35, 0.5, 1), T.reduce((n, t) => n + t.seg, 0) / (dur * 1.6)), deP: R.p.clone(), deD: R.d.clone(), de: Object.fromEntries(SOLTOS.map((n) => [n, R[n]])) }
    lance.corpo = corpoPara(T[0].p, T[0].d, T[0].pinca)
  }
  /** Whatever the hand was at, done at once. */
  function acabar() {
    if (!lance) return
    const L = lance
    lance = null
    for (const t of L.T.slice(L.i)) if (t.fim !== aoBater) t.fim?.()
  }
  function andar(dt) {
    const L = lance, R = LADOS.R
    L.t += dt * L.v
    while (L.t >= L.T[L.i].seg) {
      const t = L.T[L.i]
      L.t -= t.seg
      R.p.copy(t.p)
      R.d.copy(t.d)
      for (const n of SOLTOS) R[n] = L.de[n] = t[n]
      L.deP.copy(t.p); L.deD.copy(t.d)
      t.fim?.()
      if (++L.i >= L.T.length) { lance = null; return }
    }
    const t = L.T[L.i], k = suave(L.t / t.seg)
    R.p.copy(L.deP).lerp(t.p, k)
    // up first and down last: over the other pieces, not through them
    R.p.y += t.arco * Math.pow(Math.sin(Math.PI * k), 0.7)
    R.d.copy(L.deD).lerp(t.d, k).normalize()
    for (const n of SOLTOS) R[n] = L.de[n] + (t[n] - L.de[n]) * k
    if (t.leva) {
      t.leva.o.position.set(R.p.x, R.p.y - mesa.y - 0.004 - t.leva.pega.y * (t.encolhe ? 1 - 0.38 * k : 1), R.p.z)
      t.leva.m.rotation.z = s * 0.16 * Math.sin(Math.PI * k)
      if (t.encolhe) pecas.encolher(t.leva, k)
    }
  }

  // ---------- each frame ----------
  let agora = Math.random() * 20, pensa = 0, naVez = false, triste = 0
  let humor = { nome: "neutro", ate: 0 }, festa = 0, festeja = 0
  const jeito = { dobra: 0.12, torce: 0, tomba: 0, desce: 0.3, gira: 0 }
  const olha = V(0, mesa.y, 0), cab = V(), ritmo = 0.85 + Math.random() * 0.2
  let pesoFesta = 0, pesoTriste = 0

  function atualizar(dt) {
    agora += dt
    if (festa && !lance) { festeja = agora + festa; humor = { nome: "sorriso", ate: festeja + 3 }; festa = 0; triste = 0 }
    if (lance) andar(dt)
    const emFesta = agora < festeja
    pesoFesta += ((emFesta ? 1 : 0) - pesoFesta) * mola(dt, emFesta ? 8 : 4)
    const sofre = agora < triste && !lance
    pesoTriste += ((sofre ? 1 : 0) - pesoTriste) * mola(dt, 3.5)
    pensa = naVez ? pensa + dt : 0
    const matuta = naVez && pensa > 3 && !lance

    // what the trunk does: after the hand, or over the board as they think, or back in the seat
    const R = LADOS.R
    let quer = { dobra: 0.12, torce: 0, tomba: 0 }
    if (lance) quer = corpoPara(R.p, R.d, R.pinca)
    else if (api.outro?.ocupado) quer.dobra = 0.05 - 0.33 * limitar((api.outro.maoEm.x * s + 0.02) / 0.1, 0, 1) // out of the way of whoever reaches over
    else if (agora < triste) quer.dobra = Math.min(0.26, corpo.maxima)
    else if (matuta) quer = { dobra: Math.min(0.3, corpo.maxima) + Math.sin(agora * 0.35) * 0.03, torce: Math.sin(agora * 0.23) * 0.07, tomba: Math.sin(agora * 0.19 + 1) * 0.05 }
    else quer = { dobra: 0.12 + Math.sin(agora * 0.3) * 0.02, torce: Math.sin(agora * 0.21) * 0.05, tomba: Math.sin(agora * 0.17) * 0.03 }
    for (const n of ["dobra", "torce", "tomba"]) jeito[n] += (quer[n] * (1 - pesoFesta) + pesoFesta * ({ dobra: -0.1 + Math.abs(Math.sin(agora * 5.2)) * 0.07, torce: 0.35 + Math.sin(agora * 1.3) * 0.15, tomba: Math.sin(agora * 2.6) * 0.09 })[n] - jeito[n]) * mola(dt, lance || emFesta ? 11 : api.outro?.ocupado ? 8 : 3.5)

    // the eyes: the hand as it moves, the other's hand, the board, now and then whoever is across
    if (lance) olha.copy(R.p)
    else if (emFesta) olha.set(-s * 0.1, mesa.y + 0.75, 1.4)
    else if (agora < triste) olha.set(s * 0.12, mesa.y, 0)
    else if (api.outro?.ocupado) olha.copy(api.outro.maoEm)
    else if (Math.sin(agora * 0.31) > (naVez ? 0.94 : 0.6)) olha.set(-s * X, mesa.y + 0.5, 0)
    else olha.set(Math.sin(agora * 0.5) * 0.14, mesa.y, Math.cos(agora * 0.37) * 0.12)
    O.cabeca.getWorldPosition(cab)
    const f = (olha.x - cab.x) * -s, l = (olha.z - cab.z) * s
    const gira = limitar(Math.atan2(l, Math.max(0.05, f)), -0.85, 0.85)
    const desce = limitar(Math.atan2(cab.y + 0.1 - olha.y, Math.hypot(f, l)) * 0.62, -0.3, agora < triste ? 0.55 : 0.42)
    jeito.gira += (gira - jeito.gira) * mola(dt, 5)
    jeito.desce += (desce - jeito.desce) * mola(dt, 5)

    b.emocao(emFesta && Math.sin(agora * 2.1) > -0.3 ? "grito" : agora < humor.ate ? humor.nome : "neutro")
    b.acao("sentado_quieto", { transicao: 0.35 })
    posar(agora * ritmo, dt)
  }

  /** The clip at `t`, on the stool, with the trunk, the legs and the hands over it. */
  function posar(t, dt) {
    b.atualizar(t)
    b.raiz.updateMatrixWorld(true)
    // whatever the clip, the hips and legs are the stool's
    girarNoMundo(O.quadril, senta.quadril.clone().multiply(O.quadril.getWorldQuaternion(Q()).invert()))
    const h = O.quadril.getWorldPosition(V())
    const fora = b.raiz.position.clone().sub(h)
    fora.y += Math.abs(Math.sin(agora * 5.2)) * 0.022 * pesoFesta
    O.quadril.position.add(O.quadril.parent.worldToLocal(h.clone().add(fora)).sub(O.quadril.parent.worldToLocal(h.clone())))
    for (const p of Object.values(senta.pernas)) for (const [o, q] of p) o.quaternion.copy(q)
    O.quadril.updateMatrixWorld(true)
    porPernas()
    dobrar(jeito.dobra, jeito.torce, jeito.tomba, jeito.desce, jeito.gira)
    for (const l of ["L", "R"]) {
      const L = LADOS[l], r = descanso(l)
      // the right hand is the move's while there is one; each one else where it rests, cheers or holds the head
      if (!lance) { // back to rest from wherever a move cut short left it
        L.p.lerp(r.p, mola(dt, 7))
        L.d.lerp(r.d, mola(dt, 7)).normalize()
        L.aperto += (0.2 - L.aperto) * mola(dt, 7)
        L.pinca -= L.pinca * mola(dt, 7)
      }
      const p = L.p.clone()
      if (l === "L" || !lance) p.addScaledVector(Y, Math.max(0, Math.sin(agora * 0.9 + (l === "R" ? 2 : 0))) * 0.004)
      const d = L.d.clone()
      let aperto = L.aperto
      if (pesoFesta > 0.01) {
        const o = L.braco.getWorldPosition(V()), bate = Math.sin(agora * 5.2 + (l === "L" ? 0.5 : 0)) * 0.045
        p.lerp(o.addScaledVector(esquerda, L.sinal * 0.13).addScaledVector(frente, 0.07).addScaledVector(Y, corpo.braco * 0.98 + corpo.mao * 0.7 + bate), pesoFesta)
        d.lerp(V().copy(esquerda).multiplyScalar(-L.sinal * 0.2).addScaledVector(frente, 0.3).setY(0.93), pesoFesta).normalize()
        aperto += (1.5 - aperto) * pesoFesta
      }
      if (pesoTriste > 0.01) {
        const c = O.cabeca.getWorldPosition(V())
        p.lerp(c.addScaledVector(esquerda, L.sinal * corpo.rosto * 0.72).addScaledVector(frente, corpo.rosto * 0.45).addScaledVector(Y, 0.16), pesoTriste)
        d.lerp(V().copy(esquerda).multiplyScalar(-L.sinal * 0.45).addScaledVector(frente, -0.3).setY(0.85), pesoTriste).normalize()
      }
      porMao({ ...L, p, d, aperto, pinca: L.pinca * (1 - Math.max(pesoFesta, pesoTriste)), abaixa: pesoTriste })
    }
  }

  const api = {
    b, s, mover, acabar, atualizar, corpo, lados: LADOS, outro: null,
    get ocupado() { return !!lance },
    /** From the middle of the table to the nearest of their face. */
    get face() { return X - rostoEm(jeito.dobra) },
    get maoEm() { return LADOS.R.p },
    get pensando() { return pensa },
    get festejando() { return agora < festeja },
    vez(sim) { if (sim !== naVez) pensa = 0; naVez = sim; if (sim) triste = festeja = 0 },
    sentir(nome, seg = 3) { humor = { nome, ate: agora + seg }; if (nome === "triste") triste = agora + seg },
    festejar(seg = 4) { festa = seg },
    cabeca: (v) => b.osso("cabeca", v),
  }
  return api
}
