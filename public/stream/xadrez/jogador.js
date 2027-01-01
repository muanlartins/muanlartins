// One of the two at the table: seated on their stool, eyes on the board, leaning over it when they think for long, and
// the hand that makes each move of the real game: it reaches the piece, carries it over the others, puts it down, hits
// the clock and comes back, the other hand clearing what's taken. The reach is vivo.js's (two bones over the clip): the
// trunk leans for what's far, and past the middle of the board they get up off the stool and bend over the table, as
// people do. A piece only leaves its square once the hand is on it (the arms are short: it flew across by itself).
import * as THREE from "three"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const limitar = (x, a, b) => Math.min(b, Math.max(a, x))
const suave = (k) => ((k = limitar(k, 0, 1)), k * k * (3 - 2 * k))
const entre = (t, a, b) => limitar((t - a) / (b - a), 0, 1)

/** `s`: -1 the left seat, 1 the right; `b`: their criarVivo; `m`: the seat's mark. */
export function criarJogador({ b, m, s, pecas, mesaY, quadril = 0.66, aoPousar = () => {}, aoBater = () => {} }) {
  let lance = null
  let agora = 0
  let pensa = 0 // seconds on their turn
  let naVez = false
  let humor = { nome: "neutro", ate: 0 }
  let vibra = 0
  let festa = 0 // seconds of cheering, once the hand is done
  let peso = 0, ergue = 0, fundo = 0, pesoE = 0, curva = 0, giro = 0, desce = 0.25
  const alvo = V(), alvoE = V(), palma = V(), falta = V(), olhaPara = V(), tmp = V(), cab = V(), ult = V()
  const fase = Math.random() * 10
  const ritmo = 0.85 + Math.random() * 0.2
  let clipe = "sentado_quieto"
  const SENTA = V(s * 0.72, m.assento + 0.1, 0), DE_PE = V(s * 0.5, quadril + 0.07, 0), LONGE = V(s * 0.42, quadril + 0.19, 0)
  b.raiz.position.copy(SENTA)
  b.raiz.rotation.y = m.giro
  // the hands, turned towards what they hold once the arms have reached (the clip leaves them as they lie on the lap)
  const maos3d = {}
  b.raiz.traverse((o) => { const l = /J_Bip_([LR])_Hand$/.exec(o.name)?.[1]; if (l) maos3d[l] = { mao: o, dedo: o.children.find((c) => /Middle1$/.test(c.name)) } })
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), vA = V(), vB = V()
  function apontar(lado, x, y, z, k) {
    const { mao, dedo } = maos3d[lado] ?? {}
    if (!dedo || k < 0.02) return
    mao.updateWorldMatrix(true, true)
    const daMao = mao.getWorldPosition(vA)
    const ate = vB.set(x, y, z).sub(daMao).normalize()
    const agoraVai = dedo.getWorldPosition(V()).sub(daMao).normalize()
    qA.setFromUnitVectors(agoraVai, ate)
    mao.parent.getWorldQuaternion(qB)
    // the world's turn, in the forearm's space
    qA.premultiply(qB.clone().invert()).multiply(qB)
    mao.quaternion.slerp(qA.multiply(mao.quaternion), k)
    mao.updateMatrixWorld(true)
  }

  const punho = (p, alto, v) => v.set(p.x + s * 0.062, mesaY + p.y + alto + 0.05, p.z)

  /** Follows the move `l` (pecas3d.js's pegar) by hand, in `dur` seconds. */
  function mover(l, dur = 1.5) {
    if (lance) acabar()
    lance = { ...l, t: 0, dur, espera: 0, pousou: false, relogio: dur > 1 }
  }
  /** Whatever the hand was at, done at once. */
  function acabar() {
    if (!lance) return
    if (!lance.pousou) lance.soltar()
    lance = null
  }

  function mexerLance(dt) {
    const L = lance
    // the hand still on its way to the piece, or to its square, holds the move (half a second at most)
    const k0 = L.t / L.dur, chega = (k0 > 0.24 && k0 < 0.3) || (k0 > 0.62 && k0 < 0.68)
    if (chega && L.espera < 0.5 && b.pegada("R", palma) && palma.distanceTo(tmp.set(alvo.x - s * 0.05, alvo.y - 0.05, alvo.z)) > 0.06) L.espera += dt
    else {
      L.t += dt
      if (!chega) L.espera = 0
    }
    const k = L.t / L.dur
    const de = L.de, para = L.para
    const P = L.peca
    const alto = P.alto
    // 0–.26 reach · .26–.34 close · .34–.68 carry · .68–.76 let go · then the clock · back
    const vai = suave(entre(k, 0.34, 0.68))
    const longe = de.distanceTo(para)
    const pos = L.pos ??= V()
    pos.copy(de).lerp(para, vai)
    pos.y = Math.sin(Math.PI * entre(k, 0.3, 0.72)) * (0.1 + longe * 0.16)
    if (k >= 0.3 && !L.pousou) P.o.position.copy(pos)
    punho(pos, alto, alvo)
    if (k < 0.3) alvo.y += 0.07 * (1 - suave(entre(k, 0.1, 0.28)))
    if (k > 0.72) alvo.y += 0.08 * suave(entre(k, 0.72, 0.84))
    if (L.levada) {
      const q = suave(entre(k, 0.46, 0.72))
      if (q > 0 && !L.pousou) {
        L.origem ??= L.levada.o.position.clone()
        L.levada.o.position.copy(L.origem).lerp(L.lugar, q)
        L.levada.o.position.y = Math.sin(Math.PI * q) * 0.14
        L.levada.m.rotation.z = Math.sin(Math.PI * q) * 0.35
      }
      if (!L.pousou) punho(L.levada.o.position, L.levada.alto, alvoE)
    }
    if (k >= 0.7 && !L.pousou) {
      L.pousou = true
      if (L.levada) L.levada.m.rotation.z = 0
      const t = L.torre
      const t0 = t && t.peca.o.position.clone()
      L.soltar()
      if (t) { t.peca.o.position.copy(t0); L.andaTorre = { peca: t.peca, de: t0, para: t.para } }
      aoPousar(!!L.levada)
    }
    if (L.andaTorre) {
      const q = suave(entre(k, 0.72, 0.9))
      L.andaTorre.peca.o.position.copy(L.andaTorre.de).lerp(L.andaTorre.para, q)
      L.andaTorre.peca.o.position.y = Math.sin(Math.PI * q) * 0.05
    }
    if (L.relogio && k > 0.84) {
      const q = suave(entre(k, 0.84, 1.0)), bt = pecas.botao(s)
      alvo.lerp(tmp.set(bt.x + s * 0.03, bt.y + 0.06 + 0.06 * (1 - suave(entre(k, 1.0, 1.05))), bt.z + 0.03), q)
      if (k >= 1.05 && !L.bateu) { L.bateu = true; aoBater() }
    }
    ult.copy(alvo)
    olhaPara.copy(alvo)
    L.maoE = L.levada && k > 0.26 && k < 0.72
    const fim = L.relogio ? 1.12 : 0.84
    if (k >= fim) { if (L.andaTorre) L.andaTorre.peca.o.position.copy(L.andaTorre.para); lance = null }
    return true
  }

  function atualizar(dt) {
    agora += dt
    if (festa && !lance) { vibra = agora + festa; humor = { nome: "feliz", ate: vibra + 2 }; festa = 0 }
    const mexendo = lance ? mexerLance(dt) : false
    peso += ((mexendo ? 1 : 0) - peso) * (1 - Math.exp(-dt * (mexendo ? 13 : 6)))
    if (!mexendo) alvo.copy(ult)
    pensa = naVez ? pensa + dt : 0
    const matuta = naVez && pensa > 3.5 && !mexendo && agora > vibra
    pesoE += ((mexendo && lance?.maoE ? 1 : 0) - pesoE) * (1 - Math.exp(-dt * 9))
    // how far the hand goes, from the stool: leaning first, then up off it
    const dist = mexendo ? Math.hypot(alvo.x - SENTA.x, alvo.z * 0.9) : 0
    const sobe = mexendo ? suave(entre(dist, 0.47, 0.66)) : 0
    ergue += (sobe - ergue) * (1 - Math.exp(-dt * (sobe > ergue ? 9 : 5)))
    const quer = mexendo ? limitar((dist - 0.3) * 1.7, 0.08, 0.8) + sobe * 0.15 + suave(entre(dist, 0.7, 1.0)) * 0.3 : agora < vibra ? -0.08 : matuta ? 0.2 : 0.1
    curva += (quer - curva) * (1 - Math.exp(-dt * (mexendo ? 9 : 4)))
    fundo += ((mexendo ? suave(entre(dist, 0.7, 1.0)) : 0) - fundo) * (1 - Math.exp(-dt * 8))
    b.raiz.position.lerpVectors(SENTA, DE_PE, ergue).lerp(LONGE, fundo * ergue)
    b.raiz.position.z += alvo.z * 0.6 * ergue
    // what the arm still misses, the body gives: nobody's arms are the same
    if (mexendo && peso > 0.6 && b.pegada("R", palma)) {
      falta.x += (alvo.x - s * 0.05 - palma.x) * Math.min(1, dt * 5)
      falta.z += (alvo.z - palma.z) * Math.min(1, dt * 5)
      falta.clampLength(0, 0.24)
    } else falta.multiplyScalar(Math.exp(-dt * 5))
    b.raiz.position.add(falta)
    b.bracosMaiores(1 + (0.16 + 0.14 * fundo) * Math.max(peso, pesoE))
    clipe = sobe > 0.25 && b.tem("em_pe") ? "em_pe" : "sentado_quieto"
    b.curvar(curva)
    if (!mexendo) {
      // the board mostly; now and then whoever is across
      const espia = Math.sin(agora * 0.31 + fase) > (naVez ? 0.93 : 0.55)
      espia ? olhaPara.set(-m.x, 1.25, m.z) : olhaPara.set(Math.sin(agora * 0.5 + fase) * 0.16, mesaY, Math.cos(agora * 0.37 + fase) * 0.14)
    }
    if (agora < vibra) olhaPara.set(-s * 0.2, 1.5, 1.6)
    b.osso("cabeca", cab) ?? cab.set(m.x, m.assento + 0.8, m.z)
    let a = Math.atan2(olhaPara.x - cab.x, olhaPara.z - cab.z) - m.giro
    a = Math.atan2(Math.sin(a), Math.cos(a))
    const queda = Math.atan2(cab.y - olhaPara.y, Math.hypot(olhaPara.x - cab.x, olhaPara.z - cab.z)) - curva * 0.8
    giro += (limitar(a, -0.9, 0.9) - giro) * (1 - Math.exp(-dt * 4))
    desce += (limitar(queda, -0.25, 0.3) * 0.7 - desce) * (1 - Math.exp(-dt * 4))
    b.olhar(giro, desce, Math.sin(agora * 0.4 + fase) * 0.03 )
    const maos = { peso: { L: 0, R: 0 } }
    if (peso > 0.01) { maos.R = alvo; maos.peso.R = suave(peso) }
    const diante = V(Math.sin(m.giro), 0, Math.cos(m.giro)), ladoE = V(Math.cos(m.giro), 0, -Math.sin(m.giro))
    if (agora < vibra) {
      const k = suave(Math.min(1, (vibra - agora) / 0.4)), pulo = Math.abs(Math.sin(agora * 7)) * 0.07
      for (const [L, q] of [["L", 1], ["R", -1]]) { maos[L] = cab.clone().addScaledVector(ladoE, q * 0.34).addScaledVector(diante, 0.06).setY(cab.y + 0.34 + pulo); maos.peso[L] = k }
    } else if (pesoE > 0.01) {
      maos.L = alvoE
      maos.peso.L = suave(pesoE)
    }
    b.alcancar(maos)
    b.emocao(agora < humor.ate ? humor.nome : "neutro")
    b.acao(clipe, { transicao: 0.3 })
    b.atualizar(agora * ritmo + fase)
    if (agora > vibra) {
      apontar("R", alvo.x - s * 0.06, alvo.y - 0.07, alvo.z, suave(peso))
      apontar("L", alvoE.x - s * 0.06, alvoE.y - 0.07, alvoE.z, suave(pesoE))
    }
  }

  return {
    b, s, mover, acabar, atualizar,
    get ocupado() { return !!lance },
    get pensando() { return pensa },
    vez(sim) { if (sim !== naVez) pensa = 0; naVez = sim },
    sentir(nome, seg = 3) { humor = { nome, ate: agora + seg } },
    festejar(seg = 4) { festa = seg },
    cabeca: (v) => b.osso("cabeca", v),
  }
}
