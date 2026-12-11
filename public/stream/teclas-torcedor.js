// The channel's character behind the keyboard (teclas.js with `torcedor`; Luan's idea, 2026-11-28, from a reel of an
// avatar typing on an input overlay): since 2026-12-10 the channel's own 3D character, whatever elenco.js's `exibido`
// draws for it (its made-to-measure one, its recipe, or its plain default), live in three.js between the box's two
// layers, so the keys' letters and the pressed rings always sit over the arms. The bust is cut a little under the box's
// top edge (vivo.js's cortar; the arms go on over the keys, 1.3 times their size so they reach them, as a caricature's, the mouse's 1.6 so it bends instead of reaching out thin,
// vivo.js's bracosMaiores); the left hand taps the newest key held, the right one holds the
// mouse, which slides with the real one (vivo.js's alcancar); the head follows the mouse and glances at the hand; on
// our goal (the Partidas dock's "muanlartins-torcida" event) it celebrates, on theirs the face falls. A change of
// character on /perfil shows within 15 minutes, live. teclas.js's ?quem=<login> draws someone else's, to try it.
// Needs the page's import map for "three" and "three/addons/", as torcida.html's.
import * as THREE from "three"
import { criarDesenho } from "./torcedor3d/personagem.js"
import { criarVivo } from "./torcedor3d/vivo.js"
import { exibido } from "./torcedor3d/elenco.js"
import { natal as dezembro } from "./torcedor3d/vestir.js"

const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
const lim = (v, m) => Math.max(-m, Math.min(m, v))

/**
 * Draws the fan on `canvas`, which covers the box's view `vb` (its SVG units, 1 unit a pixel before any scaling).
 * `alvo` is where the left hand taps each key, `casa` where it rests, `mouse` the mouse's place in the box (its left
 * edge, middle and height) and `porMouse(transform)` moves the mouse's two SVG groups as it slides. `estado` is
 * teclas.js's live state (teclas, botoes, ultima). Returns { mover(dx, dy), roda(lado) } for teclas.js to feed.
 */
export async function torcedorNasTeclas({ el, canvas, vb, borda, alvo, casa, mouse: M, porMouse, estado, login, api, demo }) {
  // Whom to draw: the channel's appearance (the profile API's), kept in the source's storage and drawn at once, read
  // again behind it and every 15 minutes: when the character changed, the new one comes in live.
  const CHAVE = `teclas:torcedor:${login}`
  const ler = () =>
    fetch(`${api}/torcedores?logins=${encodeURIComponent(login)}`, { signal: AbortSignal.timeout(6000) })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((todos) => {
        const a = todos[login] ?? null
        try { localStorage.setItem(CHAVE, JSON.stringify(a)) } catch {}
        return a
      })
  let guardada
  try { guardada = JSON.parse(localStorage.getItem(CHAVE) ?? "undefined") } catch {}
  const lendo = ler().catch(() => undefined)
  const aparencia = guardada !== undefined ? guardada : ((await lendo) ?? null)
  const natal = new URLSearchParams(location.search).has("natal") || dezembro()

  // The box's units are the world's (x right, y up = the box's -y, z towards the viewer), seen by a long lens a touch
  // from above, so the plane z = 0 is the box as drawn.
  const desenho = criarDesenho(canvas)
  const cena = new THREE.Scene()
  // a made-to-measure character's December hat is lit by the scene (vivo.js's chapeu); the toon itself ignores lights
  cena.add(new THREE.HemisphereLight(0xffffff, 0x8d9ef2, 2.4))
  const centro = { x: vb.x + vb.w / 2, y: vb.y + vb.h / 2 }
  const FOV = 12, TILT = 0.1
  const D = vb.h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  const camera = new THREE.PerspectiveCamera(FOV, vb.w / vb.h, D * 0.2, D * 3)
  camera.position.set(centro.x, -centro.y + D * Math.sin(TILT), D * Math.cos(TILT))
  camera.lookAt(centro.x, -centro.y, 0)
  camera.updateMatrixWorld()
  const raio = new THREE.Ray()
  /** A point of the box (its SVG units) on the scene's plane z = `z`. */
  function noMundo(sx, sy, z, out = new THREE.Vector3()) {
    out.set(((sx - vb.x) / vb.w) * 2 - 1, -(((sy - vb.y) / vb.h) * 2 - 1), 0.5).unproject(camera)
    raio.origin.copy(camera.position)
    raio.direction.copy(out).sub(camera.position).normalize()
    return raio.at((z - raio.origin.z) / raio.direction.z, out)
  }
  // the bust cut along the box's top edge, a line across the screen; the arms go on over the keys
  const cima = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
  // (a little under it, in the pane's top margin over the keys, so the shoulders show)
  const corte = new THREE.Plane().setFromNormalAndCoplanarPoint(cima, noMundo(centro.x, borda + 14, 0))

  // The character: its head over the gap between the keys and the mouse, the neck a little over the box's edge, the head
  // 108 units high (80 px in the column, as the old fan), `S` is box units per metre of it, `base` where its root goes.
  const CABECA = 108, FAN_X = M.mx - 41
  let v = null, S = 1, base = new THREE.Vector3(), atual = null, rostoAgora = ""
  async function trazer(id) {
    const novo = criarVivo(id, { escala: 1, chapeu: natal ? "gorro" : null, contorno: 0 })
    if (!(await novo.pronto)) return novo.descartar()
    novo.acao("parado")
    novo.atualizar(0)
    novo.raiz.updateMatrixWorld(true)
    const topo = new THREE.Box3().setFromObject(novo.raiz, true).max.y
    const pescoco = novo.osso("pescoco", new THREE.Vector3())
    const cabeca = novo.osso("cabeca", new THREE.Vector3())
    if (!pescoco || !cabeca) return novo.descartar()
    S = CABECA / Math.max(0.05, topo - pescoco.y)
    novo.raiz.scale.setScalar(S)
    base.set(FAN_X - cabeca.x * S, -(borda - 8) - pescoco.y * S, 0)
    novo.raiz.position.copy(base)
    novo.raiz.updateMatrixWorld(true)
    novo.cortar(corte)
    novo.bracosMaiores(1.3, 1.6)
    v?.descartar()
    cena.add(novo.raiz)
    v = novo
    atual = id
    rostoAgora = ""
  }
  const quem = (a) => exibido(a, login)
  await trazer(quem(aparencia))
  lendo.then((a) => a !== undefined && quem(a) !== atual && trazer(quem(a)))
  setInterval(() => ler().then((a) => quem(a) !== atual && trazer(quem(a))).catch(() => {}), 15 * 60 * 1000)

  // The canvas's pixels follow its size on screen (the page's scale and the box's).
  let largura = 0, altura = 0, razao = 1
  function medir() {
    const r = canvas.getBoundingClientRect()
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height))
    if (w === largura && h === altura) return
    largura = w
    altura = h
    razao = Math.min(2, devicePixelRatio || 1)
    desenho.renderer.setPixelRatio(razao)
    desenho.renderer.setSize(w, h, false)
  }

  // the hands' depth (box units): in front of the chest over the keys, a little further in to press
  const zMao = (perto) => S * (perto ? 0.19 : 0.26)
  const mao = { x: casa.x, y: casa.y, perto: 0 }
  const mouse = { x: 0, y: 0, vx: 0, vy: 0 }
  const cabeca = { x: 0, y: 0 }
  const olhar = { y: 0, ate: 0 }
  let pulo = 0, inclina = 0
  let piscaEm = performance.now() + 2500
  let ultimoToque = 0, tAntes = performance.now(), vistoEm = 0, medidoEm = 0
  let gol = { tipo: null, ate: 0 }
  const w1 = new THREE.Vector3(), w2 = new THREE.Vector3()
  const rosto = (e) => {
    if (e !== rostoAgora) v?.emocao((rostoAgora = e))
  }

  addEventListener("muanlartins-torcida", ({ detail }) => {
    if (detail?.tipo === "gol") gol = { tipo: detail.nosso ? "gol" : "contra", ate: performance.now() + 2800 }
  })
  if (demo) {
    let n = 0
    setInterval(() => dispatchEvent(new CustomEvent("muanlartins-torcida", { detail: { tipo: "gol", nosso: ++n % 3 !== 0 } })), 16000)
  }

  function quadro(t) {
    const dt = Math.max(0, Math.min(64, t - tAntes))
    tAntes = t
    const comemora = gol.tipo === "gol" && t < gol.ate
    const lamenta = gol.tipo === "contra" && t < gol.ate

    // The left hand: to the newest key held, else back to rest; it comes forward to press.
    const segura = estado.ultima && estado.teclas.has(estado.ultima) && alvo[estado.ultima]
      ? estado.ultima
      : [...estado.teclas].filter((x) => alvo[x]).pop()
    if (segura) ultimoToque = t
    const destino = segura ? alvo[segura] : t - ultimoToque < 450 ? mao : casa
    mao.x = aprox(mao.x, destino.x, dt, segura ? 45 : 160)
    mao.y = aprox(mao.y, destino.y, dt, segura ? 45 : 160)
    const perto = !!segura && Math.hypot(destino.x - mao.x, destino.y - mao.y) < 6
    mao.perto = aprox(mao.perto, perto ? 1 : 0, dt, 40)

    // The mouse slides with the real one and settles back to the middle.
    mouse.x *= Math.exp(-dt / 220)
    mouse.y *= Math.exp(-dt / 220)
    mouse.vx *= Math.exp(-dt / 90)
    mouse.vy *= Math.exp(-dt / 90)
    const giro = mouse.x * 0.7
    porMouse(`translate(${M.mx + mouse.x} ${mouse.y}) rotate(${giro} ${M.meio} ${M.alt * 0.6})`)

    if (v) {
      // The body leans towards a far key; it hops on Space, and keeps hopping on our goal.
      inclina = aprox(inclina, lamenta ? 0 : lim((mao.x - casa.x) * 0.3, 40), dt, 120)
      const salto = comemora ? 16 * Math.abs(Math.sin(t / 140)) : estado.teclas.has("SPACE") ? 7 : 0
      pulo = aprox(pulo, salto, dt, comemora ? 30 : estado.teclas.has("SPACE") ? 40 : 110)
      v.raiz.position.set(base.x + inclina, base.y + pulo, base.z)

      // Arms: on our goal its own celebration; otherwise to the key and to the mouse.
      v.acao(comemora ? "comemora" : "parado")
      if (comemora) v.alcancar({})
      else {
        const rad = (giro * Math.PI) / 180
        const dy = M.alt * 0.06
        const clique = estado.botoes.has("L") || estado.botoes.has("R")
        const px = M.mx + mouse.x + M.meio - dy * Math.sin(rad)
        const py = mouse.y + M.alt * 0.6 + dy * Math.cos(rad) - (clique ? 6 : 0)
        // the model's right hand (R) is on the viewer's left: it types; its left holds the mouse
        v.alcancar({
          R: noMundo(mao.x, mao.y, THREE.MathUtils.lerp(zMao(false), zMao(true), mao.perto), w1).clone(),
          L: noMundo(px, py, zMao(clique), w2).clone(),
        })
      }

      // The head follows the mouse, glances at the hand while typing, flicks with the wheel; hangs on their goal.
      let gy = lim(mouse.vx * 0.02, 0.35), gx = 0.14 + lim(mouse.vy * 0.015, 0.12)
      if (segura && Math.abs(mouse.vx) < 2) { gy = -0.22; gx = 0.2 }
      if (t < olhar.ate) gx = 0.14 + olhar.y * 0.12
      if (lamenta) { gx = 0.38; gy = 0 }
      if (comemora) { gx = -0.12; gy = 0 }
      cabeca.x = aprox(cabeca.x, gx, dt, 70)
      cabeca.y = aprox(cabeca.y, gy, dt, 70)
      v.olhar(cabeca.y, cabeca.x)

      // Faces: happy on a goal or a jump, sad on theirs, a blink now and then.
      if (t > piscaEm + 130) piscaEm = t + 2200 + Math.random() * 3300
      const pisca = t > piscaEm && t < piscaEm + 130
      rosto(lamenta ? "triste" : comemora || estado.teclas.has("SPACE") ? "alegre" : pisca ? "pisca" : "normal")
      v.atualizar(t / 1000)
    }

    if (t - medidoEm > 1000) { medir(); medidoEm = t }
    desenho.desenhar(cena, camera, razao, D)
  }

  // Drawn only while the box shows (a game in front) and for its fade out; otherwise a glance four times a second.
  function laco(t) {
    if (el.classList.contains("visivel")) vistoEm = t
    if (t - vistoEm < 800) {
      quadro(t)
      requestAnimationFrame(laco)
    } else {
      tAntes = t
      setTimeout(() => requestAnimationFrame(laco), 250)
    }
  }
  medir()
  requestAnimationFrame(laco)
  el.classList.add("com-torcedor")

  return {
    /** The real mouse moved by (dx, dy) in its own counts (Raw Input, so about 1/1000 inch each at 1000 DPI). */
    mover(dx, dy) {
      mouse.x = lim(mouse.x + dx * 0.05, 16)
      mouse.y = lim(mouse.y + dy * 0.05, 10)
      mouse.vx = aprox(mouse.vx, dx * 0.3, 33, 40)
      mouse.vy = aprox(mouse.vy, dy * 0.3, 33, 40)
    },
    roda(lado) {
      olhar.y = lado === "cima" ? -1 : 1
      olhar.ate = performance.now() + 260
    },
  }
}
