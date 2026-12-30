// A boxer's (and the referee's) body over the clips (ringue.html; Luan, 2026-12-25: "o caminhar deles é esquisito… as
// luvas entram nos personagens é ruim… o juiz faz um caminhar buggado"). The clips (movimentos.json, CMU's boxing
// takes) say how a trunk and arms move; this file makes them agree with the ring they are in, after the clip is posed:
//
// - FEET: each foot is planted on the canvas and stays there. When the body has moved or turned away from it, it takes
//   a step (one foot at a time, an arc, the heel first), and the leg follows by two-bone IK. So a fighter shuffles and
//   circles, and never slides. Going far is the walk clip instead, at the speed its own feet ask for.
// - GLOVES: a glove is a ball. Every head and trunk is measured on the model's own skin (an ellipsoid on the bone), and
//   the gloves are pushed out of all of them, his own and the other's: they touch, they never go in.
// - HITS: the head and the trunk are on springs: a punch gives them a push in its own direction, over the clip.
import * as THREE from "three"
import { doisOssos } from "../torcedor3d/bracos.js"

const V = () => new THREE.Vector3()
const Y = new THREE.Vector3(0, 1, 0)
const limitar = (x, a, b) => Math.min(b, Math.max(a, x))
const suave = (k) => k * k * (3 - 2 * k)
export const angulo = (d) => Math.atan2(Math.sin(d), Math.cos(d))

/** The ellipsoid round the skin that `ossos` carry, in the first one's space: { osso, centro, raios }. */
function elipsoide(corpo, principal, ossos, corte = 0.04) {
  const pts = []
  const p = V()
  corpo.updateMatrixWorld(true)
  const inv = principal.matrixWorld.clone().invert()
  corpo.traverse((o) => {
    if (!o.isSkinnedMesh || !o.visible || o.renderOrder === -1) return
    const ids = o.skeleton.bones.map((b) => ossos.has(b.name))
    const { skinIndex: si, skinWeight: sw, position } = o.geometry.attributes
    const passo = Math.max(1, Math.floor(position.count / 2500))
    for (let i = 0; i < position.count; i += passo) {
      let w = 0
      for (let k = 0; k < 4; k++) if (ids[si.getComponent(i, k)]) w += sw.getComponent(i, k)
      if (w < 0.6) continue
      o.getVertexPosition(i, p)
      pts.push(p.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv))
    }
  })
  if (pts.length < 20) return null
  const centro = V()
  const raios = V()
  for (const e of ["x", "y", "z"]) {
    const v = pts.map((q) => q[e]).sort((a, b) => a - b)
    const a = v[Math.floor(v.length * corte)]
    const b = v[Math.floor(v.length * (1 - corte))]
    centro[e] = (a + b) / 2
    raios[e] = ((b - a) / 2) * 1.04
  }
  return { osso: principal, centro, raios }
}

export function criarCorpo(boneco, { chao = 0, raioLuva = 0 } = {}) {
  const raiz = boneco.raiz
  const o = {}
  raiz.traverse((x) => { if (x.isBone && !o[x.name]) o[x.name] = x })
  const osso = (n) => o[`J_Bip_${n}`]
  const escalaMundo = osso("C_Hips").getWorldScale(V()).x
  // the shapes others can't enter
  const cabeca = elipsoide(raiz, osso("C_Head"), new Set(["J_Bip_C_Head"]), 0.06)
  const tronco = elipsoide(raiz, osso("C_Chest"), new Set(["J_Bip_C_Spine", "J_Bip_C_Chest", "J_Bip_C_UpperChest", "J_Bip_C_Hips"]), 0.03)
  const solidos = [cabeca, tronco].filter(Boolean)
  const pernas = {}
  const bracos = {}
  const quat = (x) => x.getWorldQuaternion(new THREE.Quaternion())
  const pos = (x, v = V()) => x.getWorldPosition(v)
  const giroInv = new THREE.Quaternion().setFromAxisAngle(Y, -raiz.rotation.y)
  for (const S of ["L", "R"]) {
    const [coxa, canela, pe] = ["UpperLeg", "LowerLeg", "Foot"].map((n) => osso(`${S}_${n}`))
    const ponta = osso(`${S}_ToeBase`)
    const p = pos(pe)
    pernas[S] = {
      coxa, canela, pe, ponta,
      tornozelo: p.y - (raiz.position.y - boneco.quadrilAlto), // the ankle over the floor, standing
      repouso: giroInv.clone().multiply(quat(pe)), // the foot flat, in the body's own turn
      em: p.clone(), giro: raiz.rotation.y, passo: null, alto: 0,
    }
    const [braco, antebraco, mao] = ["UpperArm", "LowerArm", "Hand"].map((n) => osso(`${S}_${n}`))
    bracos[S] = { braco, antebraco, mao, comprido: pos(braco).distanceTo(pos(antebraco)) + pos(antebraco).distanceTo(pos(mao)), centro: V(), alvo: null, peso: 0 }
  }
  const compridoPerna = pos(pernas.L.coxa).distanceTo(pos(pernas.L.canela)) + pos(pernas.L.canela).distanceTo(pos(pernas.L.pe))
  // the stance, in the body's space (x its left, z ahead)
  const base = { L: [0.075, 0.095], R: [-0.095, -0.1] }
  let firmeza = 0 // 0: the clip's legs; 1: the planted feet
  const giroTronco = { y: 0, x: 0, z: 0 } // what the scene adds to the trunk: a punch's twist, a sway
  const molas = { cab: { a: V(), v: V() }, tr: { a: V(), v: V() } } // turns about world axes, radians

  const corpo = {
    boneco, raiz, cabeca, tronco, solidos, pernas, bracos, chao, mundo: escalaMundo,
    velocidade: V(),
    alcance: bracos.L.comprido,
    /** Which stance the feet keep: "luta" (left foot ahead), "quadro" (square: the referee). */
    postura(nome) {
      if (nome === "quadro") Object.assign(base, { L: [0.085, 0.015], R: [-0.085, -0.015] })
      else Object.assign(base, { L: [0.075, 0.095], R: [-0.095, -0.1] })
    },
    /** The feet put where the body is, at once (a cut). */
    plantar() {
      for (const S of ["L", "R"]) {
        pernas[S].em.copy(ideal(S))
        pernas[S].giro = raiz.rotation.y
        pernas[S].passo = null
        pernas[S].alto = 0
      }
    },
    /** A push from a hit: `dir` (world, where the punch goes), `forca` ~1; the head turns away, the trunk gives. */
    empurrao(dir, forca, { corpo: noCorpo = false, sobe = 0 } = {}) {
      const eixo = V().crossVectors(Y, dir).normalize() // tips the head along dir
      const m = noCorpo ? molas.tr : molas.cab
      m.v.addScaledVector(eixo, (noCorpo ? 4.6 : 8.5) * forca)
      if (!noCorpo) {
        m.v.addScaledVector(eixo, sobe * 5 * forca)
        molas.tr.v.addScaledVector(eixo, 3 * forca)
      }
    },
    /** The trunk turned over the clip: `y` to its left, `x` forward, `z` to its right side (radians). */
    tronquear(y = 0, x = 0, z = 0) {
      Object.assign(giroTronco, { y, x, z })
    },
    /** A turn of the head about the vertical from a hook. */
    torcer(k) {
      molas.cab.v.y += k
    },
    /**
     * After the clip is posed: the springs, then the legs. `firme`: the feet planted (fighting, standing), or the
     * clip's own legs (walking, falling, sitting).
     */
    pernasEm(dt, firme) {
      for (const [m, rig, atr] of [[molas.cab, 190, 15], [molas.tr, 120, 14]]) {
        // small steps, so slow motion and a slow frame give the same spring
        for (let r = dt; r > 0; r -= 0.008) {
          const h = Math.min(r, 0.008)
          m.v.addScaledVector(m.a, -rig * h).multiplyScalar(Math.exp(-atr * h))
          m.a.addScaledVector(m.v, h)
        }
        m.a.clampLength(0, 0.75)
      }
      if (giroTronco.y || giroTronco.x || giroTronco.z) {
        const g = raiz.rotation.y
        const t = V().set(Math.cos(g) * giroTronco.x + Math.sin(g) * giroTronco.z, giroTronco.y, -Math.sin(g) * giroTronco.x + Math.cos(g) * giroTronco.z)
        girarNoMundo(osso("C_Spine"), t, 0.5)
        girarNoMundo(osso("C_Chest"), t, 0.5)
        // the eyes stay on him while the shoulders turn
        girarNoMundo(osso("C_Neck"), V().set(0, -giroTronco.y, 0), 0.7)
      }
      girarNoMundo(osso("C_Chest"), molas.tr.a, 1)
      girarNoMundo(osso("C_Neck"), molas.cab.a, 0.45)
      girarNoMundo(osso("C_Head"), molas.cab.a, 0.55)
      const antes = firmeza
      firmeza = limitar(firmeza + (firme ? 1 : -1) * dt * 7, 0, 1)
      raiz.updateMatrixWorld(true)
      if (firme && antes === 0)
        for (const S of ["L", "R"]) {
          // from the clip's feet where they are now
          const p = pernas[S]
          pos(p.pe, p.em).y = chaoDe()
          p.giro = raiz.rotation.y
          p.passo = null
        }
      if (firmeza <= 0) return
      if (firme) passos(dt)
      const k = suave(firmeza)
      for (const S of ["L", "R"]) {
        const p = pernas[S]
        const doClipe = quat(p.pe)
        const alvo = p.em.clone()
        alvo.y = chaoDe() + p.tornozelo + p.alto
        // the back heel comes up when the leg can't reach flat
        const quadril = pos(p.coxa)
        const falta = quadril.distanceTo(alvo) - compridoPerna * 0.985
        let calcanhar = p.passo ? 0.35 * Math.sin(p.passo.k * Math.PI) : 0
        if (falta > 0) {
          alvo.y += Math.min(falta * 1.4, 0.05)
          calcanhar = Math.max(calcanhar, limitar(falta * 9, 0, 0.7))
        }
        alvo.lerpVectors(pos(p.pe), alvo, k)
        const g = p.giro + (S === "L" ? 0.18 : -0.3)
        const polo = V().set(Math.sin(g), 0.05, Math.cos(g))
        doisOssos(p.coxa, p.canela, p.pe, alvo, polo)
        const q = new THREE.Quaternion().setFromAxisAngle(Y, g).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), calcanhar)).multiply(p.repouso)
        const pai = p.pe.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
        p.pe.quaternion.copy(pai.multiply(doClipe.slerp(q, k)))
        p.pe.updateMatrixWorld(true)
      }
    },
    /** Where glove `S`'s middle is as posed. */
    luvaEm(S, v = V()) {
      const b = bracos[S]
      const m = pos(b.mao, v)
      const d = m.clone().sub(pos(b.antebraco)).normalize()
      return m.addScaledVector(d, raioLuva * 0.75)
    },
    /** Glove `S` drawn to `alvo` (world, or null) by `peso` 0..1 this frame. */
    mirar(S, alvo, peso) {
      bracos[S].alvo = alvo
      bracos[S].peso = alvo ? peso : 0
    },
    /** The arms, last: the target blended over the clip, then out of every solid of `corpos`. Returns the deepest entry left (m). */
    bracosEm(corpos, { alto = false, bolas = [], dt = 0 } = {}) {
      let pior = 0
      for (const S of ["L", "R"]) {
        const b = bracos[S]
        const c = corpo.luvaEm(S)
        const quer = b.alvo && b.peso > 0 ? c.clone().lerp(b.alvo, b.peso) : c.clone()
        // a guard covers the face: pushed out of a wide head it must come forward, never up onto it
        if (!alto && !b.alvo && cabeca) {
          const teto = corpo.centroDe(cabeca).y - 0.01
          if (quer.y > teto) quer.y = teto
        }
        // a glove pushed aside eases back to its guard once nothing pushes it
        const livre = quer.clone()
        if (dt && b.desvio) quer.addScaledVector(b.desvio, Math.exp(-dt * 16) * (1 - b.peso))
        for (let n = 0; n < 6; n++) {
          // two gloves can't share a place either
          for (const o of [...bolas, S === "R" ? bracos.L.centro : null]) {
            if (!o) continue
            const v = quer.clone().sub(o)
            const l = v.length()
            if (l < raioLuva * 1.9 && l > 1e-4) quer.addScaledVector(v, (raioLuva * 1.9 - l) / l)
          }
          // the bodies last: they win
          for (const x of corpos) for (const s of x.solidos) empurrarPraFora(s, quer, raioLuva)
        }
        if (dt) (b.desvio ??= V()).subVectors(quer, livre).clampLength(0, 0.2)
        if (quer.distanceToSquared(c) > 1e-7) {
          // the elbow bends where the clip has it, never into the trunk
          const A = pos(b.braco)
          const B = pos(b.antebraco)
          const polo = B.sub(A).add(V().set(0, -0.06, 0))
          for (let n = 0; n < 3; n++) {
            const ate = quer.clone().sub(corpo.luvaEm(S)).add(pos(b.mao))
            doisOssos(b.braco, b.antebraco, b.mao, ate, polo)
          }
        }
        corpo.luvaEm(S, b.centro)
        for (const x of corpos) for (const s of x.solidos) pior = Math.max(pior, dentro(s, b.centro, raioLuva))
      }
      return pior
    },
    /** The point of the head's skin towards `dir` (world), into a new vector, `folga` off it. */
    pele(solido, dir, folga = 0) {
      const s = solido
      s.osso.updateWorldMatrix(true, false)
      const local = dir.clone().normalize().applyQuaternion(quat(s.osso).invert())
      const n = local.clone().divide(s.raios).length()
      const p = s.centro.clone().addScaledVector(local, 1 / n).applyMatrix4(s.osso.matrixWorld)
      return p.addScaledVector(dir.clone().normalize(), folga)
    },
    centroDe(solido) {
      solido.osso.updateWorldMatrix(true, false)
      return solido.centro.clone().applyMatrix4(solido.osso.matrixWorld)
    },
    /** How far under the floor the lowest of the body is (a fallen one: the clip lies him by his hips), or 0. */
    afundado() {
      let baixo = Infinity
      for (const s of solidos) {
        // an ellipsoid's reach straight down
        const y = V().set(0, 1, 0).applyQuaternion(quat(s.osso).invert())
        baixo = Math.min(baixo, corpo.centroDe(s).y - y.multiply(s.raios).length() * mundo)
      }
      for (const S of ["L", "R"]) {
        for (const x of [pernas[S].canela, pernas[S].pe]) baixo = Math.min(baixo, pos(x).y - 0.035)
        baixo = Math.min(baixo, corpo.luvaEm(S).y - raioLuva)
      }
      return Math.max(0, chaoDe() - baixo)
    },
    ombro: (S) => pos(bracos[S].braco),
    get andando() {
      return Boolean(pernas.L.passo || pernas.R.passo)
    },
  }
  const chaoDe = () => corpo.chao

  function ideal(S) {
    const [x, z] = base[S]
    const g = raiz.rotation.y
    return V().set(raiz.position.x + Math.cos(g) * x + Math.sin(g) * z, chaoDe(), raiz.position.z - Math.sin(g) * x + Math.cos(g) * z)
  }
  // the speed the steps go by, eased: a special's push would throw the landing place far in one frame
  const velDoPasso = V()
  function passos(dt) {
    const vel = velDoPasso.lerp(corpo.velocidade, 1 - Math.exp(-dt * 22)).clampLength(0, 1.6)
    const rapido = Math.min(1, vel.length() / 0.8)
    for (const S of ["L", "R"]) {
      const p = pernas[S]
      if (!p.passo) continue
      p.passo.k = Math.min(1, p.passo.k + dt / p.passo.dur)
      const k = suave(p.passo.k)
      // the landing place follows the body while the foot is in the air
      const ate = ideal(S).addScaledVector(vel, p.passo.dur * 0.55)
      p.em.lerpVectors(p.passo.de, ate, k)
      p.giro = p.passo.giro + angulo(raiz.rotation.y - p.passo.giro) * k
      p.alto = Math.sin(p.passo.k * Math.PI) * p.passo.arco
      if (p.passo.k >= 1) {
        p.passo = null
        p.alto = 0
      }
    }
    if (pernas.L.passo || pernas.R.passo) return
    // whichever foot is further from where it should be, past what a stance forgives
    let quem = null
    let maior = 0.045 + 0.02 * rapido
    for (const S of ["L", "R"]) {
      const p = pernas[S]
      const d = ideal(S).addScaledVector(vel, 0.08).distanceTo(p.em) + Math.abs(angulo(raiz.rotation.y - p.giro)) * 0.12
      if (d > maior) {
        maior = d
        quem = S
      }
    }
    if (quem) {
      const p = pernas[quem]
      p.passo = { k: 0, de: p.em.clone(), giro: p.giro, dur: Math.max(0.2 - 0.09 * rapido, Math.min(0.24, maior * 0.75)), arco: 0.018 + Math.min(0.03, maior * 0.16) }
    }
  }
  function girarNoMundo(x, v, k) {
    const a = v.length() * k
    if (!x || a < 1e-4) return
    const q = new THREE.Quaternion().setFromAxisAngle(v.clone().normalize(), a)
    const pai = x.parent.getWorldQuaternion(new THREE.Quaternion())
    x.quaternion.premultiply(pai.clone().invert().multiply(q).multiply(pai))
    x.updateMatrixWorld(true)
  }
  const mundo = escalaMundo
  function normal(s, p, folga) {
    s.osso.updateWorldMatrix(true, false)
    const l = s.osso.worldToLocal(p.clone()).sub(s.centro)
    const r = s.raios.clone().addScalar(folga / mundo)
    return { l, r, n: l.clone().divide(r).length() }
  }
  function empurrarPraFora(s, p, folga) {
    const { l, r, n } = normal(s, p, folga)
    if (n >= 1) return
    if (n < 1e-3) l.set(0, 0, r.z)
    else l.multiplyScalar(1 / n)
    p.copy(s.osso.localToWorld(l.add(s.centro)))
  }
  function dentro(s, p, folga) {
    const { l, n } = normal(s, p, folga)
    return n >= 1 ? 0 : l.length() * (1 / Math.max(n, 1e-3) - 1) * mundo
  }
  return corpo
}

/**
 * How someone goes somewhere on the canvas: near, in short steps facing what they watch (the feet above do them); far,
 * the walk, turned to where they go, at the speed its own steps ask for. The speed eases in and out, and the change
 * between the two has slack, so nobody dithers at the edge.
 */
export function criarAndar({ passada, longe = 0.75, perto = 0.3, passoMax = 0.62, acel = 3.2 }) {
  const vel = V()
  let andando = false
  return {
    vel,
    get andando() {
      return andando
    },
    parar() {
      vel.set(0, 0, 0)
      andando = false
    },
    /** Moves `pos` to `destino`; returns { giro: the turn it asks for, andando, chegou, ritmo: the walk clip's speed }. */
    ir(pos, destino, olhar, giro, dt, { correr = 1, soPassos = false, acel: a = acel } = {}) {
      const d = destino.clone().sub(pos).setY(0)
      const n = d.length()
      if (!andando && n > longe && !soPassos) andando = true
      else if (andando && (n < perto || soPassos)) andando = false
      const max = andando ? passada * correr : passoMax
      // braking in time: v² = 2·a·d
      const quer = Math.min(max, Math.sqrt(2 * a * 0.55 * Math.max(0, n - 0.015)))
      const alvo = n > 0.015 ? d.normalize().multiplyScalar(quer) : d.set(0, 0, 0)
      let giroQuer = Math.atan2(olhar.x - pos.x, olhar.z - pos.z)
      if (andando) {
        giroQuer = Math.atan2(destino.x - pos.x, destino.z - pos.z)
        // a walk goes where the body faces: it turns first
        alvo.multiplyScalar(limitar(Math.cos(angulo(giroQuer - giro)), 0.1, 1))
      }
      const dv = alvo.sub(vel)
      const m = a * dt
      if (dv.length() > m) dv.setLength(m)
      vel.add(dv)
      pos.addScaledVector(vel, dt)
      return { giro: giroQuer, andando, chegou: n < 0.05, ritmo: andando ? limitar(vel.length() / passada, 0.25, 1.6) : 1 }
    },
  }
}

/** When in `clipe` the head is furthest from where it began (s): a dodge's deepest moment. */
export function apice(b, clipe) {
  if (!b.tem(clipe)) return 0
  const dur = b.duracao(clipe)
  b.acao(clipe, { transicao: 0 })
  let melhor = 0
  let longe = 0
  const de = V()
  const v = V()
  for (let i = 0; i <= 20; i++) {
    b.atualizar((dur * 0.998 * i) / 20, { pronta: true })
    b.osso("cabeca", v)
    if (!i) de.copy(v)
    else if (v.distanceTo(de) > longe) {
      longe = v.distanceTo(de)
      melhor = (dur * i) / 20
    }
  }
  return melhor
}

/** The next point on the way from `de` to `ate` going round whoever stands between: [{ pos, raio }]. */
export function contornar(de, ate, obstaculos) {
  const d = ate.clone().sub(de).setY(0)
  const n = d.length()
  if (n < 0.05) return ate
  d.divideScalar(n)
  let melhor = null
  for (const o of obstaculos) {
    const v = o.pos.clone().sub(de).setY(0)
    const ao = v.dot(d)
    if (ao < 0.02 || ao > n - 0.02) continue
    const fora = v.addScaledVector(d, -ao) // from the way to him
    const l = fora.length()
    if (l >= o.raio || (melhor && ao > melhor.ao)) continue
    const lado = l > 0.02 ? fora.multiplyScalar(-1 / l) : new THREE.Vector3(-d.z, 0, d.x)
    melhor = { ao, p: o.pos.clone().addScaledVector(lado, o.raio * 1.12) }
  }
  return melhor ? melhor.p.setY(ate.y) : ate
}
