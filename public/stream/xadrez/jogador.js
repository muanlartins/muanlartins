// One of the two at the table: seated on their stool, eyes on the board, a hand to the chin when they think for long,
// and the hand that makes each move of the real game: it reaches the piece, carries it over the others, puts it down,
// hits the clock and comes back. The reach is vivo.js's (two bones over the seated clip), the trunk leaning for what's far.
import * as THREE from "three"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const limitar = (x, a, b) => Math.min(b, Math.max(a, x))
const suave = (k) => ((k = limitar(k, 0, 1)), k * k * (3 - 2 * k))
const entre = (t, a, b) => limitar((t - a) / (b - a), 0, 1)

/** `s`: -1 the left seat, 1 the right; `b`: their criarVivo; `m`: the seat's mark. */
export function criarJogador({ b, m, s, pecas, mesaY, aoPousar = () => {}, aoBater = () => {} }) {
  let lance = null
  let agora = 0
  let pensa = 0 // seconds on their turn
  let naVez = false
  let humor = { nome: "neutro", ate: 0 }
  let vibra = 0
  let peso = 0, pesoQueixo = 0, curva = 0, giro = 0, desce = 0.25
  const alvo = V(), olhaPara = V(), tmp = V(), cab = V(), ult = V()
  const fase = Math.random() * 10
  const ritmo = 0.85 + Math.random() * 0.2
  let clipe = "sentado_quieto"
  b.raiz.position.set(m.x, m.assento + 0.1, m.z)
  b.raiz.rotation.y = m.giro

  const punho = (p, alto, v) => v.set(p.x + s * 0.045, mesaY + p.y + alto + 0.055, p.z + 0.01)

  /** Follows the move `l` (pecas3d.js's pegar) by hand, in `dur` seconds. */
  function mover(l, dur = 1.5) {
    if (lance) acabar()
    lance = { ...l, t: 0, dur, pousou: false, relogio: dur > 1 }
  }
  /** Whatever the hand was at, done at once. */
  function acabar() {
    if (!lance) return
    if (!lance.pousou) lance.soltar()
    lance = null
  }

  function mexerLance(dt) {
    const L = lance
    L.t += dt
    const k = L.t / L.dur
    const de = L.de, para = L.para
    const P = L.peca
    const alto = P.alto
    // 0–.26 reach · .26–.34 close · .34–.68 carry · .68–.76 let go · then the clock · back
    const vai = suave(entre(k, 0.34, 0.68))
    const longe = de.distanceTo(para)
    const pos = tmp.copy(de).lerp(para, vai)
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
        L.levada.m.rotation.z = Math.sin(Math.PI * q) * 0.5
      }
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
    const fim = L.relogio ? 1.12 : 0.84
    if (k >= fim) { if (L.andaTorre) L.andaTorre.peca.o.position.copy(L.andaTorre.para); lance = null }
    return true
  }

  function atualizar(dt) {
    agora += dt
    const mexendo = lance ? mexerLance(dt) : false
    peso += ((mexendo ? 1 : 0) - peso) * (1 - Math.exp(-dt * (mexendo ? 13 : 6)))
    if (!mexendo) alvo.copy(ult)
    pensa = naVez ? pensa + dt : 0
    const matuta = naVez && pensa > 3.5 && !mexendo && agora > vibra
    pesoQueixo += ((matuta ? 1 : 0) - pesoQueixo) * (1 - Math.exp(-dt * 3.2))
    // leaning: as far as the hand has to go, a little over the board while thinking
    const dist = mexendo ? Math.hypot(alvo.x - m.x, alvo.z - m.z) : 0
    const quer = mexendo ? limitar((dist - 0.42) * 0.85, 0.06, 0.62) : agora < vibra ? -0.08 : matuta ? 0.17 : 0.1
    curva += (quer - curva) * (1 - Math.exp(-dt * (mexendo ? 7 : 3)))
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
    b.olhar(giro, desce, Math.sin(agora * 0.4 + fase) * 0.03 + pesoQueixo * 0.08 * s)
    const maos = { peso: { L: 0, R: 0 } }
    if (peso > 0.01) { maos.R = alvo; maos.peso.R = suave(peso) }
    const diante = V(Math.sin(m.giro), 0, Math.cos(m.giro)), ladoE = V(Math.cos(m.giro), 0, -Math.sin(m.giro))
    if (agora < vibra) {
      const k = suave(Math.min(1, (vibra - agora) / 0.4)), pulo = Math.abs(Math.sin(agora * 7)) * 0.07
      for (const [L, q] of [["L", 1], ["R", -1]]) { maos[L] = cab.clone().addScaledVector(ladoE, q * 0.34).addScaledVector(diante, 0.06).setY(cab.y + 0.34 + pulo); maos.peso[L] = k }
    } else if (pesoQueixo > 0.01) {
      maos.L = cab.clone().addScaledVector(diante, 0.15).addScaledVector(ladoE, 0.1)
      maos.L.y -= 0.13
      maos.peso.L = suave(pesoQueixo)
      maos.poloL = [0.5, -1, 0.35]
    }
    b.alcancar(maos)
    b.emocao(agora < humor.ate ? humor.nome : "neutro")
    b.acao(clipe, { transicao: 0.4 })
    b.atualizar(agora * ritmo + fase)
  }

  return {
    b, s, mover, acabar, atualizar,
    get ocupado() { return !!lance },
    get pensando() { return pensa },
    vez(sim) { if (sim !== naVez) pensa = 0; naVez = sim },
    sentir(nome, seg = 3) { humor = { nome, ate: agora + seg } },
    festejar(seg = 4) { vibra = agora + seg; humor = { nome: "feliz", ate: agora + seg + 2 } },
    cabeca: (v) => b.osso("cabeca", v),
  }
}
