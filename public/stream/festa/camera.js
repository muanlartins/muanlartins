// The party's camera (festa.html), two ways of looking:
// - **atrás** (third person): behind Luan's character as he walks, an arm from his shoulders turned by `giro` and
//   tilted by `inclina`, following his back by itself while he walks forward; the walls between it and him fade
//   (the dollhouse has no ceiling, so nothing else gets in the way);
// - **drone**: when he lets go of the controls, it tours the party by itself in long slow shots (a push in, a crane, an
//   orbit), each one gliding into the next, never a cut (Luan, 2026-12-11, the Podcast's: "aveludados, como quem dá
//   zoom e sai"); a line from someone in the chat calls a shot on them.
// Both write only `camera.position` and where it looks; `atualizar` blends between them over a second and a half.
import * as THREE from "three"

const V = THREE.Vector3
const suave = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
const angulo = (a, b, k) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
  if (d < -Math.PI) d += Math.PI * 2
  return a + d * k
}

// `planos`: the drone's shots (the house's own; the old greybox's below by default); `corte`: the baked house's walls
// in section (casa_assada.js), told where the camera looks each frame
// `alguem()`: someone for a shot of their own every other shot (the page's pick: whoever is in the chat now), or null
export function criarCamera(camera, { paredes, comodos, planos = null, corte = null, alguem = null }) {
  const raio = new THREE.Raycaster()
  const estado = {
    modo: "atras",
    giro: Math.PI, // where the arm points from him (π: the camera at his -z, looking +z)
    inclina: 0.32,
    distancia: 4.6,
    seguirCostas: true,
  }
  const olhoAtras = new V(), alvoAtras = new V()
  const olhoDrone = new V(), alvoDrone = new V()
  const olho = new V(), alvo = new V()
  let mistura = 0 // 0 atrás, 1 drone
  let plano = null
  let pedido = null // a shot asked for (someone talking)
  let ultimoPedido = -1e9 // a busy chat cuts to who talks at most every 15 s, so the house still gets its shots
  let seguido = null // someone the dock picked to follow (Luan, 2026-12-17: "achar uma pessoa específica… pro drone seguir ela fixamente")

  // ---------- behind him ----------
  function atras(dt, jogador) {
    // it swings round behind him only as much as he walks away from it: walking towards it (S) or sideways (A, D) it
    // stays put, so the keys keep meaning the same on the screen (it spun round and round as he came towards it)
    if (estado.seguirCostas && jogador.andando) {
      const longe = Math.max(0, -Math.cos(jogador.giro - estado.giro))
      estado.giro = angulo(estado.giro, jogador.giro + Math.PI, Math.min(1, dt * 1.6 * longe * longe))
    }
    const ombro = new V(jogador.x, jogador.y + 1.25, jogador.z)
    const d = estado.distancia
    const c = Math.cos(estado.inclina)
    olhoAtras.set(ombro.x + Math.sin(estado.giro) * c * d, ombro.y + Math.sin(estado.inclina) * d, ombro.z + Math.cos(estado.giro) * c * d)
    alvoAtras.copy(ombro).add(new V(0, 0.15, 0))
  }

  // ---------- the drone's shots ----------
  // Each shot: from where to where the camera moves (a slow dolly), what it looks at, how long. Picked from a room's
  // list in turn; `quem` follows someone (a line in the chat), orbiting them.
  const PLANOS = [
    { nome: "pista", de: [19.5, 5.5, 37], para: [19.5, 3.2, 31.5], olha: [19.5, 0.8, 25], dur: 11 },
    { nome: "piscina", de: [-3, 4.5, 31], para: [1, 3.2, 30], olha: [6, 0, 24], dur: 11 },
    { nome: "piscina-alto", de: [6, 9, 15.5], para: [6, 7.5, 18.5], olha: [6, 0, 24], dur: 10 },
    { nome: "cozinha", de: [13, 3.6, 7.6], para: [14.2, 2.6, 7.6], olha: [18, 1.0, 4.4], dur: 10 },
    { nome: "sala", de: [10.5, 3.3, 7.5], para: [9, 2.4, 6.6], olha: [3.5, 1, 4], dur: 10 },
    { nome: "jogos", de: [11.5, 4.2, 15.5], para: [10.2, 3.3, 14.4], olha: [4.5, 0.8, 11.5], dur: 11 },
    { nome: "pingpong", de: [3.3, 2.3, 13.4], para: [3.3, 2.0, 12.6], olha: [3.3, 1.0, 10.6], dur: 9 },
    { nome: "varanda", de: [21, 3.6, 18], para: [20, 2.8, 16.5], olha: [18, 0.9, 11.5], dur: 10 },
    { nome: "casa", de: [12, 22, 40], para: [12, 18, 33], olha: [12, 0, 16], dur: 12 },
  ]
  const LISTA = planos ?? PLANOS
  let indice = 0
  let vez = 0
  function proximoPlano(t, jogador) {
    if (pedido) {
      const p = pedido
      pedido = null
      vez = 0 // it was the people's turn: a house shot next
      const a = Math.random() * Math.PI * 2
      return { nome: `quem:${p.login}`, quem: p, a, dur: 7, desde: t }
    }
    // every other shot, someone the page picks (whoever is online), then the house's own shots in turn
    if (alguem && (vez++ % 2 === 1)) {
      const p = alguem()
      if (p) return { nome: `quem:${p.login}`, quem: p, a: Math.random() * Math.PI * 2, dur: 8, desde: t }
    }
    const pl = LISTA[indice++ % LISTA.length]
    void jogador
    return { ...pl, desde: t }
  }
  function drone(t, dt, jogador) {
    if (seguido && (seguido.saindo || seguido.estado === undefined)) seguido = null
    // following someone: one slow circle round them for as long as the dock wants (a celebration still comes first)
    if (seguido && !estado.evento && plano?.quem !== seguido) {
      plano = { nome: `seguindo:${seguido.login}`, quem: seguido, seguindo: true, a: Math.random() * Math.PI * 2, dur: 1e9, desde: t, vindoDe: plano ? { olho: olhoDrone.clone(), alvo: alvoDrone.clone() } : null }
    }
    if (!seguido && plano?.seguindo) plano.dur = 0
    // a celebration (estado.evento: { centro, raio, altura }): one slow circle round it, until it's over
    if (estado.evento && !plano?.evento) plano = { nome: "evento", evento: estado.evento, desde: t, dur: 1e9, a0: Math.PI * 1.15, vindoDe: { olho: olhoDrone.clone(), alvo: alvoDrone.clone() } }
    if (!estado.evento && plano?.evento) plano.dur = 0
    if (!plano || t - plano.desde > plano.dur) {
      const anterior = plano
      plano = proximoPlano(t, jogador)
      plano.vindoDe = anterior ? { olho: olhoDrone.clone(), alvo: alvoDrone.clone() } : null
    }
    const k = Math.min(1, (t - plano.desde) / plano.dur)
    const o = new V(), a = new V()
    if (plano.evento) {
      const ev = plano.evento
      const ang = plano.a0 + (t - plano.desde) * 0.05
      o.set(ev.centro[0] + Math.sin(ang) * ev.raio, ev.altura, ev.centro[2] + Math.cos(ang) * ev.raio)
      a.fromArray(ev.centro)
    } else if (plano.quem) {
      const p = plano.quem
      const ang = plano.seguindo ? plano.a + (t - plano.desde) * 0.12 : plano.a + k * 0.6
      const r = plano.seguindo ? 3.2 : 2.6
      o.set(p.x + Math.sin(ang) * r, Math.max(1.3, p.y + (plano.seguindo ? 2 : 1.7)), p.z + Math.cos(ang) * r)
      a.set(p.x, p.y + 0.95, p.z)
    } else {
      o.fromArray(plano.de).lerp(new V().fromArray(plano.para), suave(k))
      a.fromArray(plano.olha)
    }
    // glide from the last shot over the first 2.5 s
    if (plano.vindoDe) {
      const g = suave(Math.min(1, (t - plano.desde) / 2.5))
      o.lerpVectors(plano.vindoDe.olho, o, g)
      a.lerpVectors(plano.vindoDe.alvo, a, g)
    }
    olhoDrone.copy(o)
    alvoDrone.copy(a)
    void dt
  }

  // ---------- the walls between the eye and him fade ----------
  const opacidades = new Map()
  function desbotar(dt, para) {
    const alvos = new Set()
    const dir = new V().subVectors(para, camera.position)
    const d = dir.length()
    raio.set(camera.position, dir.normalize())
    raio.far = d
    for (const h of raio.intersectObjects(paredes, false)) alvos.add(h.object)
    for (const p of paredes) {
      const quer = alvos.has(p) ? 0.18 : 1
      const atual = p.userData.opacidade
      const novo = atual + (quer - atual) * Math.min(1, dt * 8)
      if (Math.abs(novo - atual) < 0.002) continue
      p.userData.opacidade = novo
      p.material.opacity = novo
      p.material.depthWrite = novo > 0.95
      // what hangs on it (a picture, its frame) fades with it
      p.traverse((o) => {
        if (o === p || !o.material) return
        o.material.opacity = novo
        o.material.depthWrite = novo > 0.95
      })
    }
    void opacidades
  }

  return {
    estado,
    get modo() {
      return estado.modo
    },
    set modo(m) {
      if (m === estado.modo) return
      estado.modo = m
      if (m === "drone") plano = null
    },
    /** The drone stays on `p` (a guest of gente.js) until seguir(null). */
    seguir(p) {
      seguido = p ?? null
    },
    get seguido() {
      return seguido
    },
    focar(p) {
      if (estado.evento || seguido) return
      const agora = performance.now() / 1000
      if (agora - ultimoPedido < 15) return
      ultimoPedido = agora
      pedido = p
      // a house shot still shows at least 6 s of itself
      if (plano && !plano.quem) plano.dur = Math.min(plano.dur, Math.max(6, agora - plano.desde + 1.5))
    },
    get alvo() {
      return alvo
    },
    get plano() {
      return plano?.nome ?? null
    },
    atualizar(t, dt, jogador) {
      atras(dt, jogador)
      if (estado.modo === "drone" || mistura > 0) drone(t, dt, jogador)
      mistura += (estado.modo === "drone" ? 1 : -1) * dt / 1.5
      mistura = Math.max(0, Math.min(1, mistura))
      const m = suave(mistura)
      olho.lerpVectors(olhoAtras, olhoDrone, m)
      alvo.lerpVectors(alvoAtras, alvoDrone, m)
      // a fixed eye (?ver=, to look at a corner of the house)
      if (estado.fixo) {
        olho.fromArray(estado.fixo.slice(0, 3))
        alvo.fromArray(estado.fixo.slice(3, 6))
        camera.userData.iniciada = false
      }
      // the first frame: no glide from nowhere
      if (!camera.userData.iniciada) {
        camera.position.copy(olho)
        camera.userData.iniciada = true
      }
      camera.position.lerp(olho, Math.min(1, dt * (m > 0.5 ? 6 : 10)))
      camera.lookAt(alvo)
      camera.updateMatrixWorld()
      const fr = (camera.userData.frustum ??= new THREE.Frustum())
      fr.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      if (paredes.length) desbotar(dt, m > 0.5 ? alvoDrone : alvoAtras)
      corte?.atualizar(camera, alvo, dt)
    },
    comodos,
  }
}
