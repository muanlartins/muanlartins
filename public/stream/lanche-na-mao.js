// Luan's own snack in the Aula's break (Luan, 2026-12-12: "eu ganhando um lanche identificado pela minha mão, com
// alguma aleatoriedade e raridade também"), on the camera filters (filtros.html), over any filter: while the break is
// on (the Sala dock starts it, the Efeitos dock passes it on as "muanlartins-merenda" { ativo, desde, ate }) and he's
// in the Aula, the snack merenda.js draws for him (`sortearLanche("muanlartins", desde)`, the same the dock shows; he
// never forgets his) sits in his real hand, the higher one the hand tracker sees, sized by his knuckles, tilted with
// his hand, popping in when a hand comes up and shrinking away when none is seen. Brought to his mouth, it's bitten:
// a crunch (a straw's slurp for a drink), crumbs, and it gets smaller. Drawn after the cut-out, so the room's
// background doesn't take what sticks out of his hand.
import { construirLanche, sortearLanche, LANCHE } from "./merenda.js"

const LOGIN = "muanlartins"
// how much bigger than his knuckles' width an apple is (a caricature's, as the class's)
const TAMANHO = 1.3
// how each faces the camera: a quarter turn by default, the sandwich's triangle (and its filling at the edge) to the front
const GIRO = { sanduiche: -0.55 }
const MACA = 0.09 // an apple's width in merenda.js's units

export function criarLancheNaMao(THREE, { mudo = false } = {}) {
  const cena = new THREE.Scene()
  cena.add(new THREE.HemisphereLight(0xffffff, 0x8a93b5, 1.6))
  const sol = new THREE.DirectionalLight(0xfff2e6, 1.8)
  sol.position.set(30, 60, 80)
  cena.add(sol)
  const raiz = new THREE.Group()
  cena.add(raiz)
  let merenda = { ativo: false }
  let id = null
  let obj = null
  let mostra = 0 // 0..1, its pop in and out
  let vistoEm = -1e9
  let comido = 0
  let pertoDaBoca = false
  const alvo = new THREE.Vector3()
  const pos = new THREE.Vector3()
  let giro = 0
  let escala = 1
  let audio = null

  function trocar(novo) {
    if (novo === id) return
    if (obj) {
      raiz.remove(obj.grupo)
      obj.descartar()
      obj = null
    }
    id = novo
    comido = 0
    if (id) {
      obj = construirLanche(THREE, id, { linha: 0.003 })
      raiz.add(obj.grupo)
    }
  }

  function som(beber) {
    if (mudo) return
    try {
      audio ??= new AudioContext()
      if (audio.state !== "running") audio.resume()
      const t = audio.currentTime + 0.01
      const ruido = audio.createBuffer(1, audio.sampleRate * 0.6, audio.sampleRate)
      const d = ruido.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      const vezes = beber ? [0] : [0, 0.05, 0.1, 0.16]
      for (const dt of vezes) {
        const src = audio.createBufferSource()
        src.buffer = ruido
        const f = audio.createBiquadFilter()
        f.type = "bandpass"
        f.frequency.setValueAtTime(beber ? 500 : 1800 + Math.random() * 1500, t + dt)
        if (beber) f.frequency.exponentialRampToValueAtTime(1500, t + 0.5)
        f.Q.value = beber ? 4 : 1.2
        const g = audio.createGain()
        const dur = beber ? 0.5 : 0.06
        g.gain.setValueAtTime(0, t + dt)
        g.gain.linearRampToValueAtTime(0.18, t + dt + (beber ? 0.05 : 0.005))
        g.gain.exponentialRampToValueAtTime(0.001, t + dt + dur)
        src.connect(f).connect(g).connect(audio.destination)
        src.start(t + dt)
        src.stop(t + dt + dur + 0.05)
      }
    } catch {
      // no sound: it's only a bite
    }
  }

  return {
    cena,
    /** The break as the Efeitos dock passes it on. */
    estado(m) {
      merenda = m?.ativo && Number(m.ate) > Date.now() && m.desde ? m : { ativo: false }
    },
    /** Whether the hands must be tracked: the break on and him in the Aula. */
    quer(naAula) {
      if (merenda.ativo && Date.now() > merenda.ate) merenda = { ativo: false }
      return merenda.ativo && naAula
    },
    get visivel() {
      return Boolean(obj) && mostra > 0.01
    },
    /**
     * Each frame. `maos`: the hand tracker's hands (21 points each, the video's coordinates), `boca`: his mouth on the
     * box (0..1, y up) or null, `toScreen(x, y)`: the video's point on the box, `at3(u, v, dz)`: a box point in the 3D
     * camera at his face's depth, `dz` cm nearer.
     */
    atualizar(now, dt, { naAula, maos, boca, toScreen, at3 }) {
      const ativo = this.quer(naAula)
      if (ativo) trocar(sortearLanche(LOGIN, merenda.desde, { ninguemEsquece: true }).id)
      // the higher hand (the one lifted), as the hand's middle a little towards the fingers
      let mao = null
      if (ativo)
        for (const h of maos ?? []) {
          const [u, v] = toScreen((h[0].x + h[9].x * 2) / 3, (h[0].y + h[9].y * 2) / 3)
          if (!mao || v > mao.v) mao = { h, u, v }
        }
      if (mao) {
        vistoEm = now
        const [ax, ay] = toScreen(mao.h[5].x, mao.h[5].y)
        const [bx, by] = toScreen(mao.h[17].x, mao.h[17].y)
        const a3 = at3(ax, ay, 8), b3 = at3(bx, by, 8)
        const largura = Math.max(3, a3.distanceTo(b3))
        alvo.copy(at3(mao.u, mao.v, 10))
        const [px, py] = toScreen(mao.h[0].x, mao.h[0].y)
        const [qx, qy] = toScreen(mao.h[9].x, mao.h[9].y)
        // the hand's roll: wrist to middle knuckle, upright when it points up
        const g = Math.atan2(qy - py, qx - px) - Math.PI / 2
        const s = (largura * TAMANHO) / MACA
        if (mostra < 0.05) {
          pos.copy(alvo)
          giro = g
          escala = s
        }
        pos.lerp(alvo, 1 - Math.exp(-dt * 25))
        giro += (Math.atan2(Math.sin(g - giro), Math.cos(g - giro)) * (1 - Math.exp(-dt * 12)))
        escala += (s - escala) * (1 - Math.exp(-dt * 8))
        // a bite when the hand comes to his mouth (again after it's gone away)
        if (boca) {
          const perto = Math.hypot(mao.u - boca.x, mao.v - boca.y) < boca.raio
          if (perto && !pertoDaBoca && obj && mostra > 0.6) {
            const beber = LANCHE[id]?.tipo === "beber"
            if (!beber) {
              comido = Math.min(0.9, comido + 0.12)
              obj.comer(comido)
            }
            som(beber)
          }
          if (perto) pertoDaBoca = true
          else if (Math.hypot(mao.u - boca.x, mao.v - boca.y) > boca.raio * 1.8) pertoDaBoca = false
        }
      }
      const quer = ativo && now - vistoEm < 500 ? 1 : 0
      mostra += (quer - mostra) * (1 - Math.exp(-dt * (quer ? 9 : 6)))
      if (!ativo && mostra < 0.01) trocar(null)
      if (!obj) return
      // a little overshoot as it pops in
      const k = mostra < 1 ? mostra * (1 + 0.25 * Math.sin(mostra * Math.PI)) : 1
      raiz.position.copy(pos)
      raiz.rotation.set(0, GIRO[id] ?? 0.35, Math.max(-0.9, Math.min(0.9, giro)))
      raiz.scale.setScalar(Math.max(0.0001, escala * k))
    },
  }
}
