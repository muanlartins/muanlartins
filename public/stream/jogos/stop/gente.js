// Who sits at the newsroom's typewriters (Luan, 2027-01-01: they typed standing). Everyone sits on a typist's chair that
// goes up for the short ones, hips on the seat (measured on their skin, festa/sentar.js); any clip of the kit plays over
// the seated legs, so they cheer, sulk and laugh from the chair. Typing isn't a clip: each desk follows a real typist's
// recording (sons/maquinas.json, scripts/jogos/sons_redacao.py), every strike of the hands, every step and return of the
// carriage at that take's own times, which is also what sounds (som.js); the trunk, the head and the hands' wander are
// a capture's (digitar.json, scripts/jogos/digitar.py).
import { limitar, sorte } from "../cena3d.js"
import { medirSentado } from "../../festa/sentar.js"

export const TOPO = 1.6 // how high over a desk's floor everyone's head comes, sitting
const CURSO = 0.1 // the carriage's way to each side
const ALAVANCA = [0.25, 0.055, -0.13] // the lever's tip, from the carriage's middle
const suave = (k) => ((k = limitar(k)), k * k * (3 - 2 * k))
const agora = () => performance.now() / 1000

/** What the recordings say, ready to ask: at `t` seconds into one, where the carriage is and what each hand does. */
function lerTomada({ dur, teclas, voltas }) {
  const ts = teclas.map((k) => k[0])
  // each key its hand (they mostly alternate) and its place on the keyboard
  let mao = 1
  const onde = teclas.map(([, forca], i) => {
    const acaso = Math.abs(Math.sin(i * 91.7 + 3)) % 1
    if (acaso > 0.24) mao = -mao
    return { mao, forca, x: mao * (0.045 + 0.1 * (Math.abs(Math.sin(i * 47.1)) % 1)), z: -0.045 * Math.floor(3 * (Math.abs(Math.sin(i * 23.3)) % 1)) }
  })
  // how far into its line each key is
  const fins = [...voltas.map((v) => v[0]), 1e9]
  const linha = ts.map((t) => fins.findIndex((f) => t < f))
  const passo = ts.map((t, i) => (i - linha.indexOf(linha[i]) + 1) / linha.filter((l) => l === linha[i]).length)
  const da = { "1": [], "-1": [] }
  onde.forEach((o, i) => da[o.mao].push(i))
  const antesDe = (t) => {
    let a = 0
    let b = ts.length
    while (a < b) {
      const m = (a + b) >> 1
      ts[m] <= t ? (a = m + 1) : (b = m)
    }
    return a - 1
  }
  return {
    dur,
    teclas,
    ver(t) {
      const i = antesDe(t)
      const v = voltas.find(([a, b]) => t > a - 0.4 && t < b + 0.2)
      const volta = v ? { puxa: limitar((t - v[0]) / (v[1] - v[0])), perto: Math.min(suave((t - v[0] + 0.4) / 0.3), suave((v[1] + 0.2 - t) / 0.2)) } : null
      let carro = i < 0 ? 0 : passo[i]
      for (const [, b] of voltas) if (t >= b && (i < 0 || ts[i] < b)) carro = 0
      if (volta && t >= v[0] && t < v[1]) carro *= 1 - suave(volta.puxa)
      const mao = (s) => {
        const meus = da[s]
        let k = meus.findIndex((j) => ts[j] > t)
        if (k < 0) k = meus.length
        const p = meus[k - 1] ?? meus[0]
        const n = meus[k] ?? p
        const falta = ts[n] - t
        const faz = t - ts[p]
        const ida = falta > 0 ? suave(1 - falta / 0.13) : 1
        // down on the key and off it: quick down, a little slower up
        const desce = Math.max(falta > 0 && falta < 0.055 ? 1 - falta / 0.055 : 0, faz >= 0 && faz < 0.11 ? 1 - faz / 0.11 : 0)
        const arma = falta > 0 && falta < 0.16 ? Math.sin(limitar((0.16 - falta) / 0.16) * Math.PI) : 0
        const a = onde[p]
        const b = onde[n]
        return { x: a.x + (b.x - a.x) * ida, z: a.z + (b.z - a.z) * ida, desce: desce * (0.6 + 0.4 * (faz < falta ? a : b).forca), arma }
      }
      return { tecla: i, linha: i < 0 ? 0 : linha[i], carro, volta, E: mao(1), D: mao(-1), vazio: Math.min(i < 0 ? 9 : t - ts[i], (ts[i + 1] ?? dur + 1) - t) }
    },
  }
}

export async function criarGente({ c, set, mesas }) {
  const { THREE } = c
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
  const ler = (f) => fetch(new URL(f, import.meta.url)).then((r) => r.json())
  const [maquinas, captura] = await Promise.all([ler("./sons/maquinas.json"), ler("./digitar.json")])
  const nomes = Object.keys(maquinas)
  const tomadas = Object.fromEntries(nomes.map((n) => [n, lerTomada(maquinas[n])]))

  // ---------- the loose pieces: each desk's own ----------
  const postos = new Map()
  for (const m of mesas) {
    const peca = (nome, x, y, z) => {
      const o = set.soltos[nome].clone()
      o.position.set(x, y, z)
      c.cena.add(o)
      return o
    }
    const carro = peca(`carro${m.i % 2}`, m.x - CURSO, m.tampo + 0.2, m.mz - 0.02)
    const folha = peca("folha", m.x - CURSO, m.tampo + 0.2, m.mz + 0.002)
    const cadeira = peca("cadeira", m.x, m.y + 0.46, m.z)
    cadeira.castShadow = true
    folha.scale.y = 0.34
    postos.set(m.i, { m, carro, folha, cadeira, x: 0, linhas: 0, linha: 0, assento: 0.46, recuo: 0, tomba: 0, giro: 0 })
  }
  const meio = V()
  const q = new THREE.Quaternion()
  const capturado = (t, k) => {
    const n = captura.quadros.length
    const f = (t * captura.fps) % n
    const a = captura.quadros[Math.floor(f)]
    const b = captura.quadros[(Math.floor(f) + 1) % n]
    return a[k] + (b[k] - a[k]) * (f % 1)
  }

  /** The seated body, once per look: how high the head comes over the hips, where the seat meets them, the legs' turn. */
  function medir(a) {
    if (a.corpo) return a.corpo
    const b = a.boneco
    const m = medirSentado(b, a.login)
    b.acao("sentado_quieto", { transicao: 0 })
    b.atualizar(0, { pronta: true })
    b.raiz.updateMatrixWorld(true)
    b.raiz.traverse((o) => o.isSkinnedMesh && o.skeleton.update())
    const topo = new THREE.Box3().setFromObject(b.raiz, true).max.y - b.raiz.position.y
    const pernas = []
    let quadril = null
    b.raiz.traverse((o) => {
      if (!o.isBone) return
      if (o.name === "J_Bip_C_Hips") quadril = o
      if (/^J_Bip_[LR]_(UpperLeg|LowerLeg|Foot|ToeBase)$/.test(o.name)) pernas.push([o, o.quaternion.clone()])
    })
    // the hips no higher than the thighs fit under the desk, no lower than the chair goes
    const alto = limitar(TOPO - topo, 0.5, 0.655)
    return (a.corpo = { topo, alto, assento: alto + limitar(m.nadega, -0.15, -0.09) + 0.012, pernas, quadril, giroQuadril: quadril.quaternion.clone() })
  }
  const P = V()
  /** Over whatever clip plays: the seated legs, the hips where the scene has them. */
  function sentarPernas(a) {
    const k = a.pernas
    if (k < 0.002) return
    const { pernas, quadril, giroQuadril } = a.corpo
    for (const [o, r] of pernas) o.quaternion.slerp(r, k)
    quadril.quaternion.slerp(giroQuadril, k)
    quadril.parent.updateWorldMatrix(true, false)
    quadril.position.lerp(quadril.parent.worldToLocal(P.copy(a.raiz.position)), k)
  }

  const mE = V()
  const mD = V()
  /** Runs before the pose, every frame they have a desk. */
  function viver(a, dt) {
    const p = a.posto
    const b = a.boneco
    const m = p.m
    const indo = a.onde === "indo"
    const vai = (de, para, v) => de + (para - de) * (1 - Math.exp(-dt * v))
    if (indo) {
      const falta = Math.hypot(a.pos.x - m.x, a.pos.z - p.z0)
      a.pernas = suave(((a.longe ||= falta || 1) - falta) / a.longe * 2.2 - 1.2)
    } else a.pernas = vai(a.pernas, a.dePe ? 0 : 1, a.dePe ? 11 : 9)
    const bate = a.onde === "mesa" && a.digitando
    a.digita = vai(a.digita, bate ? 1 : 0, bate ? 7 : 12)
    a.folga = vai(a.folga, a.pronto && !a.digitando && !a.dePe ? 1 : 0, 4)
    if (!indo) {
      // from the seat to their feet: the root between the seated hips and the standing ones
      const dePe = a.raiz.position.y
      a.raiz.position.y = dePe + (m.y + a.corpo.alto - dePe) * a.pernas
      a.raiz.position.z = p.z0 - 0.1 * a.folga
      a.raiz.rotation.x = -0.13 * a.folga
    }
    const u = agora() + a.fase
    const cap = (k, peso = 1) => capturado(u, k) * peso * a.digita
    let inclina = 0.02
    let olha = 0
    let pausa = 0
    if (a.digita > 0.01) {
      const v = a.tomada.ver(a.tau())
      pausa = a.pensa = vai(a.pensa, v.vazio > 0.28 && !v.volta ? 1 : 0, 6)
      const puxa = v.volta?.perto ?? 0
      for (const [alvo, h, s] of [[mE, v.E, 1], [mD, v.D, -1]])
        alvo.set(
          m.x + h.x + cap(s > 0 ? 6 : 9, 0.1),
          m.tampo + 0.15 + 0.03 * h.arma - 0.05 * h.desce + 0.02 * pausa + cap(s > 0 ? 7 : 10, 0.06),
          m.mz - 0.25 + h.z + cap(s > 0 ? 8 : 11, 0.05),
        )
      // the left hand takes the lever and pushes the carriage home
      if (puxa > 0) mE.lerp(meio.copy(p.carro.position).add(P.set(ALAVANCA[0] + 0.03, ALAVANCA[1] + 0.02, ALAVANCA[2] - 0.06)), puxa)
      b.alcancar({ L: mE, R: mD, peso: { L: a.digita, R: a.digita }, poloL: [0.9, -0.8, -0.5], poloR: [0.9, -0.8, -0.5] })
      // eyes on the keys through a burst, up to the sheet (or off into the air) when the hands stop, along with the lever
      inclina = 0.03 - 0.13 * pausa - 0.04 * puxa // (barely down: the eyeshade would hide the face)
      olha = 0.16 * puxa + pausa * 0.22 * Math.sin(Math.floor(u / 3) * 7.1)
      // the carriage, a step a key
      p.x = vai(p.x, v.carro, v.volta ? 40 : 55)
      if (v.linha !== p.linha) (p.linha = v.linha), p.linhas++
      if (v.tecla !== p.tecla) (p.tecla = v.tecla), (p.bate = 1)
    } else b.alcancar({ peso: { L: 0, R: 0 } })
    b.curvar(0.05 * a.digita + cap(0) - 0.05 * pausa * a.digita - 0.1 * a.folga)
    b.olhar(a.cabeca + cap(3) + cap(2, 0.5) + olha * a.digita, inclina * a.digita + cap(4, 0.35) - 0.04 * a.folga, cap(5) + cap(1, 0.5))
    p.giro = vai(p.giro, a.cabeca * 0.25 + cap(2, 0.5), 5)
    a.raiz.rotation.y = a.giro + p.giro * a.pernas
  }

  c.aCada((dt) => {
    const k = (v) => 1 - Math.exp(-dt * v)
    for (const p of postos.values()) {
      const a = p.dono
      const sentado = a?.onde === "mesa"
      p.assento += ((sentado ? a.corpo.assento : 0.46) - p.assento) * k(a?.onde === "indo" ? 7 : 12)
      p.recuo += ((sentado && a.dePe ? 0.3 : 0) - p.recuo) * k(9)
      p.cadeira.position.set(p.m.x, p.m.y + p.assento, p.m.z - p.recuo)
      p.cadeira.rotation.set(sentado ? -0.13 * a.folga : 0, sentado ? p.giro : 0, 0)
      p.bate = Math.max(0, (p.bate ?? 0) - dt * 14)
      p.carro.position.x = p.m.x - CURSO + 2 * CURSO * p.x
      p.carro.position.y = p.m.tampo + 0.2 + 0.006 * p.bate
      p.folha.position.copy(p.carro.position).add(P.set(0, 0, 0.022))
      const alta = 0.34 + 0.1 * Math.min(4, p.linhas)
      p.folha.scale.y += (alta - p.folha.scale.y) * k(10)
      p.folha.rotation.x = 0.03 * p.bate
    }
  })

  return {
    /** Their desk from now on; the jump to it is the scene's, to `destino`. */
    dar(a, m) {
      const p = postos.get(m.i)
      medir(a)
      p.dono = a
      p.z0 = m.mz - 0.53
      p.linhas = p.linha = 0
      const nome = nomes[m.i % nomes.length]
      Object.assign(a, { posto: p, maquina: nome, tomada: tomadas[nome], pernas: 0, digita: 0, folga: 0, pensa: 0, longe: 0, dePe: false, pronto: false, digitando: false, fase: sorte(0, 60), onde: "indo" })
      a.tau = () => (((agora() - a.comeco) % a.tomada.dur) + a.tomada.dur) % a.tomada.dur
      a.boneco.sobreAPose(() => sentarPernas(a))
      a.antes = (dt) => viver(a, dt)
      a.ossos = () => assentarMaos(a)
      return V(m.x, m.y + a.corpo.alto - a.quadril, p.z0)
    },
    /** They landed: from here the chair has them. */
    sentou(a) {
      a.pos.y = a.posto.m.y
      a.onde = "mesa"
      a.pernas = 1
    },
    /** Off the desk, free to jump from where they are. */
    soltar(a) {
      const p = a.posto
      if (!p) return
      if (a.onde === "mesa") a.pos.y = a.raiz.position.y - a.quadril
      if (p.dono === a) p.dono = null
      Object.assign(a, { posto: null, antes: null, ossos: null, digitando: false, pronto: false, dePe: false })
      a.raiz.rotation.x = 0
      a.boneco.sobreAPose(null)
      a.boneco.curvar(0)
      a.boneco.alcancar({ peso: { L: 0, R: 0 } })
    },
    /** From somewhere in the take where a burst starts, so nobody opens with a pause. */
    digitar(a, sim = true) {
      if (sim && !a.digitando) {
        const ts = a.tomada.teclas
        const comecos = ts.flatMap(([t], i) => (i && t - ts[i - 1][0] > 0.28 && (ts[i + 4]?.[0] ?? 1e9) - t < 1 ? [t] : []))
        a.comeco = agora() - comecos[Math.floor(Math.random() * comecos.length)] + 0.12
        a.posto.x = a.tomada.ver(a.tau()).carro
        a.posto.linha = a.tomada.ver(a.tau()).linha
      }
      a.digitando = sim
      if (sim) a.pronto = false
    },
    /** A clean sheet in every machine. */
    folhas: () => postos.forEach((p) => (p.linhas = 0)),
    /** The height of their face over the set's floor. */
    rosto: (a) => a.posto.m.y + a.corpo.alto + (a.dePe ? a.altura - a.corpo.topo - a.corpo.alto : 0) + a.corpo.topo * 0.68,
  }

  /** On the keys the hands lie flat over them, fingers ahead, whatever the clip's wrists do. */
  function assentarMaos(a) {
    if (a.digita < 0.02) return
    for (const [mao, s] of [[a.maoE, 1], [a.maoD, -1]]) {
      const dedo = mao?.children.find((o) => o.isBone && /Middle1$/.test(o.name))
      const indice = mao?.children.find((o) => o.isBone && /Index1$/.test(o.name))
      const minimo = mao?.children.find((o) => o.isBone && /Little1$/.test(o.name))
      if (!dedo || !indice || !minimo) continue
      mao.updateWorldMatrix(true, true)
      const O = mao.getWorldPosition(V())
      const frente = dedo.getWorldPosition(V()).sub(O).normalize()
      const lado = indice.getWorldPosition(V()).sub(minimo.getWorldPosition(V())).normalize()
      const cima = V().crossVectors(frente, lado).multiplyScalar(-s).normalize()
      const de = new THREE.Matrix4().makeBasis(V().crossVectors(cima, frente), cima, frente)
      const f = V(-s * 0.18, -0.28, 1).normalize()
      const c0 = V(0, 1, 0.28).addScaledVector(f, -V(0, 1, 0.28).dot(f)).normalize()
      const para = new THREE.Matrix4().makeBasis(V().crossVectors(c0, f), c0, f)
      const gira = new THREE.Quaternion().setFromRotationMatrix(para.multiply(de.transpose()))
      const mundo = mao.getWorldQuaternion(q).clone()
      const alvo = gira.multiply(mundo)
      mundo.slerp(alvo, a.digita)
      mao.quaternion.copy(mao.parent.getWorldQuaternion(q).invert().multiply(mundo))
      mao.updateMatrixWorld(true)
    }
  }
}
