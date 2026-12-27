// The lavabo, for real (Luan, 2026-12-18, from the Oficina: "levar a pessoa pro banheiro… sentando no vaso, de forma
// caricata e sem nada revelador, como brincadeira", with number 1's and number 2's effects; the dock picks who goes,
// the chat has a command too). Nothing is ever shown: the guest goes in dressed, sits on the closed lid like on any
// seat and everything else is the screen's cartoon (the words, drops, stink lines, flies, the newspaper).
//
// A guest asked for (the chat's !banheiro/!xixi/!cocô, the dock's Banheiro) is taken off the party as the rooms' games
// take theirs (gente.js's `cederLogin`, out of any activity first) and walked here by this module: into the hall's
// line by the lavabo's door (one in at a time), in, turned round and down on the toilet (sentar.js's measured seat,
// as the sofas'), their business (`tipo` 1 or 2), the flush, hands washed at the basin, out the door, and back to the
// party (`devolver`). The dock's "Tirar" cuts it short wherever they are.
//
// The lavabo's measures are scripts/festa/blender/frente.py's (the front lot sits at the world's origin): the toilet
// against its east wall at (19.86, 6.0) facing west, the basin on its back wall at (18.45, 7.86), the door on the
// hall's wall x 17, z 6.55..7.55.
//
// While someone sits, the drone (when it's flying free: never over Luan's own camera or a guest the dock follows)
// circles them; the chat's visits at most once a minute, so a busy line doesn't keep it in the lavabo.
//
// criarBanheiro({ cena, nav, gente, atividades, cam, textos }) → { levar(login, tipo, { painel }), tirar(login),
//   ocupado(login), atualizar(t, dt), desenhar(hud, naTela, t, visivel), estado() }
//   (`visivel(ponto)`: the page's word on whether a point of the world shows, no wall in front, near enough)
import * as THREE from "three"
import { medirSentado, poseNoAssento } from "./sentar.js"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const suave = (k) => {
  k = Math.min(1, Math.max(0, k))
  return k * k * (3 - 2 * k)
}
const acaso = (a, b) => a + Math.random() * (b - a)
function giroAte(de, para, max) {
  let d = para - de
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return de + Math.max(-max, Math.min(max, d))
}

// the seat: the bowl's middle 0.42 m off the wall, its closed lid's top 0.43 m up, the cistern's front 0.235 m behind
const VASO = { x: 19.86 - 0.42, z: 6.0, giro: -Math.PI / 2, sentado: 0.43, encosto: 0.235 }
const DIANTE = [18.85, 6.0] // standing in front of it, back to it once turned
const PORTA = { fora: [16.45, 7.05], dentro: [17.6, 7.05] }
const PIA = { x: 18.45, z: 7.3, giro: 0 } // standing at the basin, facing it (the back wall)
const AGUA_PIA = [18.45, 0.95, 7.62]
// the line along the hall's east wall, the first beside the door, facing it
const FILA = [[16.45, 8.15], [16.45, 8.85], [16.45, 9.55], [16.45, 10.25], [16.45, 10.95]]
const MAX = 1 + FILA.length

// how long each part takes (s)
const SENTA = 0.7
const NEGOCIO = { 1: 10, 2: 22 }
const DESCARGA = 2.2
const LAVA = 2.6
const RITMO = 1.35 // the walk a little brisker than the party's stroll
const CORRE = 4 // m: farther than this from where they're going, they run (it's urgent)

export function criarBanheiro({ cena, nav, gente, atividades, cam, textos }) {
  const T = textos
  const fila = [] // the guests here, in order: [0] the one in the lavabo (or on the way), the rest in line
  const nuvens = [] // number 2's stink left at the door after them: { ate }
  let agora = 0

  // ---------- the newspaper (number 2's read) ----------
  const jornal = (() => {
    const c = document.createElement("canvas")
    c.width = 512
    c.height = 360
    const g = c.getContext("2d")
    g.fillStyle = "#f4efe2"
    g.fillRect(0, 0, 512, 360)
    g.fillStyle = "#1a1a1a"
    g.font = "900 46px Georgia, serif"
    g.textAlign = "center"
    g.fillText(T.jornal, 256, 62)
    g.fillRect(24, 78, 464, 4)
    g.font = "700 30px Georgia, serif"
    g.fillText(T.manchete, 256, 124)
    g.fillStyle = "#555"
    for (let col = 0; col < 3; col++)
      for (let l = 0; l < 9; l++) g.fillRect(28 + col * 156, 150 + l * 22, 136 - (l % 3 === 2 ? 40 : 0), 8)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.46), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }))
    m.visible = false
    cena.add(m)
    return m
  })()

  const tmp = V(), cab = V(), quad = V(), frente = V(), lado = V()

  // ---------- walking (their character is ours while they're here) ----------
  function caminho(de, para) {
    const c = nav.caminho(de[0], de[1], para[0], para[1])
    return c ?? [de, para]
  }
  function andar(e, pontos, depois) {
    e.caminho = pontos
    e.passo = 1
    e.depois = depois
    e.fase = "andando"
    clipe(e, "andar", 0.2)
  }
  function clipe(e, nome, transicao = 0.3) {
    if (!e.p.boneco.tem(nome)) nome = "em_pe"
    if (e.clipe === nome) return
    e.clipe = nome
    e.p.boneco.acao(nome, { transicao })
  }
  const onde = (e) => [e.x, e.z]

  // where someone in line stands, or the way in for the first
  function encaminhar(e, i) {
    if (i === 0) {
      e.alvoFila = null
      andar(e, [...caminho(onde(e), PORTA.fora), PORTA.dentro, DIANTE], () => {
        e.fase = "virando"
        e.desde = agora
      })
    } else {
      const spot = FILA[i - 1]
      if (e.alvoFila === i) return
      e.alvoFila = i
      andar(e, caminho(onde(e), spot), () => {
        e.fase = "fila"
        e.desde = agora
        e.giroAlvo = Math.atan2(PORTA.fora[0] - spot[0], PORTA.fora[1] - spot[1])
      })
    }
  }

  // ---------- the chat and the dock ----------
  // { entrou } in now, { vez: n } nth in line, { ja } already here, { lotado } no room, null if they can't come now
  function levar(login, tipo = 0, { painel = false } = {}) {
    const ja = fila.find((e) => e.login === login)
    if (ja) return { ja: true }
    if (fila.length >= MAX) return { lotado: true }
    const p0 = gente.pessoas.get(login)
    if (!p0?.carregado || p0.saindo) return null
    atividades?.liberar(login)
    const p = gente.cederLogin(login)
    if (!p) return null
    const r = p.boneco.raiz
    const e = {
      login,
      p,
      tipo: tipo === 1 || tipo === 2 ? tipo : Math.random() < 0.55 ? 1 : 2,
      painel,
      x: r.position.x,
      z: r.position.z,
      y: 0,
      giro: new THREE.Euler().setFromQuaternion(r.quaternion, "YXZ").y,
      giroAlvo: null,
      fase: "parado",
      desde: agora,
      clipe: null,
      caminho: null,
      passo: 0,
      relogio: Math.random() * 10,
    }
    p.boneco.alcancar({})
    p.boneco.curvar?.(0)
    fila.push(e)
    encaminhar(e, fila.length - 1)
    return fila.length === 1 ? { entrou: true, tipo: e.tipo } : { vez: fila.length - 1, tipo: e.tipo }
  }
  // the dock's "Tirar": out of the line, or out of the lavabo (washing up on the way if they're seated)
  function tirar(login) {
    const i = fila.findIndex((e) => e.login === login)
    if (i < 0) return false
    const e = fila[i]
    if (i > 0 || e.fase === "andando" || e.fase === "virando") return soltar(e), true
    if (e.fase === "sentado" || e.fase === "sentando") {
      e.fim = agora // straight to the flush
      return true
    }
    return true
  }
  const ocupado = (login) => fila.some((e) => e.login === login)

  // back to the party from where they stand; the next in line goes in, the rest step up
  function soltar(e) {
    const i = fila.indexOf(e)
    if (i < 0) return
    fila.splice(i, 1)
    e.p.boneco.alcancar({})
    e.p.boneco.emocao?.("normal")
    if (e === donoDoJornal) {
      jornal.visible = false
      donoDoJornal = null
    }
    gente.devolver(e.login)
    // whoever was in line (standing or still on the way to their spot) steps up; the first goes in
    fila.forEach((o, k) => {
      if (o.alvoFila == null) return
      if (k === 0) encaminhar(o, 0)
      else if (o.alvoFila !== k) encaminhar(o, k)
    })
  }
  let donoDoJornal = null
  let ultimaVisita = -1e9

  // ---------- each frame ----------
  function atualizar(t, dt) {
    agora = t
    for (let i = nuvens.length - 1; i >= 0; i--) if (t > nuvens[i].ate) nuvens.splice(i, 1)
    for (const e of [...fila]) {
      // someone the room no longer has (they left the party): forget them
      if (gente.pessoas.get(e.login) !== e.p || e.p.estado !== "cedido") {
        const i = fila.indexOf(e)
        if (i >= 0) fila.splice(i, 1)
        continue
      }
      passo(e, t, dt)
    }
  }

  function passo(e, t, dt) {
    const b = e.p.boneco
    const q = e.p.quadril ?? 0.8
    let raizY = q
    let tremor = 0
    const k = t - e.desde
    if (e.fase === "andando") {
      const alvo = e.caminho[e.passo]
      if (!alvo) {
        const f = e.depois
        e.depois = null
        clipe(e, "em_pe")
        f?.()
      } else {
        const dx = alvo[0] - e.x, dz = alvo[1] - e.z
        const d = Math.hypot(dx, dz)
        // what's left of the way: far, a run
        let falta = d
        for (let i = e.passo + 1; i < e.caminho.length; i++) falta += Math.hypot(e.caminho[i][0] - e.caminho[i - 1][0], e.caminho[i][1] - e.caminho[i - 1][1])
        const passo = falta > CORRE && b.tem("correr") ? "correr" : "andar"
        clipe(e, passo, 0.25)
        const vel = (b.passada(passo) || 0.5) * b.raiz.scale.x * (passo === "andar" ? RITMO : 1) * dt
        if (d <= vel) {
          e.x = alvo[0]
          e.z = alvo[1]
          e.passo++
        } else {
          e.x += (dx / d) * vel
          e.z += (dz / d) * vel
        }
        if (d > 0.01) e.giro = giroAte(e.giro, Math.atan2(dx, dz), dt * 8)
      }
    } else if (e.fase === "fila") {
      // waiting: number 1's hop from foot to foot (the dance everyone knows), number 2's grim stillness
      clipe(e, e.tipo === 1 && Math.floor((k + e.relogio) / 3) % 2 === 0 ? "passinho" : "em_pe")
      if (e.giroAlvo != null) e.giro = giroAte(e.giro, e.giroAlvo, dt * 4)
      if (e.tipo === 2) tremor = Math.sin(t * 40) * 0.006
    } else if (e.fase === "virando") {
      clipe(e, "em_pe")
      e.giro = giroAte(e.giro, VASO.giro, dt * 6)
      if (Math.abs(e.giro - VASO.giro) < 0.05 || k > 1.2) {
        e.fase = "sentando"
        e.desde = t
        e.de = { x: e.x, z: e.z }
        const med = medirSentado(b, `${e.login}|${e.p.banho ? 1 : 0}`, "sentado_quieto")
        e.pose = poseNoAssento(VASO, med)
        b.acao("sentado_quieto", { transicao: 0.5 })
        e.clipe = "sentado_quieto"
      }
    } else if (e.fase === "sentando") {
      const s = suave(k / SENTA)
      e.x = e.de.x + (e.pose.x - e.de.x) * s
      e.z = e.de.z + (e.pose.z - e.de.z) * s
      e.giro = giroAte(e.giro, VASO.giro, dt * 6)
      raizY = q + (e.pose.y - q) * s
      if (k >= SENTA) {
        e.fase = "sentado"
        e.desde = t
        e.fim = t + NEGOCIO[e.tipo] * acaso(0.9, 1.15)
        e.efeito = { comeco: t }
        // the drone comes to look (only if it's free: never over a shot Luan asked for)
        if (cam?.modo === "drone" && !cam.seguido && (e.painel || t - ultimaVisita > 60)) {
          cam.seguir(e.p)
          e.seguido = true
          ultimaVisita = t
        }
      }
    } else if (e.fase === "sentado") {
      raizY = e.pose.y
      e.x = e.pose.x
      e.z = e.pose.z
      e.giro = VASO.giro
      if (e.tipo === 2) {
        // the strain, the PLOFT, then the paper
        const forca = k > 1.2 && k < 6.5
        tremor = forca ? Math.sin(t * 55) * 0.012 : 0
        b.emocao?.(forca ? "grito" : k >= 6.5 ? "alegre" : "normal")
        if (k >= 6.5 && !e.efeito.ploft) e.efeito.ploft = t
        if (k >= 7.5 && t < e.fim - 1.5) segurarJornal(e)
        else if (donoDoJornal === e) largarJornal(e)
      } else {
        b.emocao?.(k > NEGOCIO[1] * 0.68 ? "alegre" : "normal")
        if (k > NEGOCIO[1] * 0.68 && !e.efeito.alivio) e.efeito.alivio = t
      }
      if (t >= e.fim) {
        if (donoDoJornal === e) largarJornal(e)
        // the drone stays for the flush, then back to its rounds
        if (e.seguido) setTimeout(() => cam.seguido === e.p && cam.seguir(null), 2500)
        b.emocao?.("normal")
        e.fase = "levantando"
        e.desde = t
        e.descarga = t
        e.de = { x: e.x, z: e.z }
        clipe(e, "em_pe", 0.4)
      }
    } else if (e.fase === "levantando") {
      const s = suave(k / 0.6)
      raizY = e.pose.y + (q - e.pose.y) * s
      e.x = e.de.x + (DIANTE[0] - e.de.x) * s
      e.z = e.de.z + (DIANTE[1] - e.de.z) * s
      if (k >= Math.max(0.6, DESCARGA - 0.4)) andar(e, [onde(e), [PIA.x, PIA.z]], () => {
        e.fase = "lavando"
        e.desde = agora
      })
    } else if (e.fase === "lavando") {
      clipe(e, "em_pe")
      e.giro = giroAte(e.giro, PIA.giro, dt * 6)
      // hands under the tap, rubbing
      const esfrega = Math.sin(t * 14) * 0.05
      lado.set(Math.cos(e.giro), 0, -Math.sin(e.giro))
      const a = V(...AGUA_PIA).addScaledVector(lado, 0.08 + esfrega).add(V(0, 0.02, -0.12))
      const c = V(...AGUA_PIA).addScaledVector(lado, -0.08 - esfrega).add(V(0, 0.02, -0.12))
      b.alcancar({ L: a, R: c })
      if (k >= LAVA) {
        b.alcancar({})
        if (e.tipo === 2) nuvens.push({ ate: agora + 14 })
        andar(e, [onde(e), PORTA.dentro, PORTA.fora], () => soltar(e))
      }
    } else clipe(e, "em_pe")

    e.relogio += dt
    b.raiz.position.set(e.x + tremor, raizY, e.z)
    b.raiz.rotation.set(0, e.giro, 0)
    b.atualizar(e.relogio)
    if (donoDoJornal === e) posicionarJornal(e)
  }

  // ---------- the newspaper in both hands, open at the chest ----------
  function segurarJornal(e) {
    if (donoDoJornal && donoDoJornal !== e) return
    donoDoJornal = e
    jornal.visible = true
  }
  function largarJornal(e) {
    if (donoDoJornal !== e) return
    donoDoJornal = null
    jornal.visible = false
    e.p.boneco.alcancar({})
  }
  function posicionarJornal(e) {
    const b = e.p.boneco
    if (!b.osso("cabeca", cab) || !b.osso("quadril", quad)) return
    frente.set(Math.sin(e.giro), 0, Math.cos(e.giro))
    lado.set(Math.cos(e.giro), 0, -Math.sin(e.giro))
    // a page turned now and then: the paper dips and comes back
    const virar = Math.max(0, Math.sin((agora - e.desde) * 0.9)) ** 8 * 0.08
    tmp.copy(quad).lerp(cab, 0.78).addScaledVector(frente, 0.36)
    tmp.y -= virar
    jornal.position.copy(tmp)
    // the front page out, to whoever looks at them (the reader behind it, as in the cartoons)
    jornal.lookAt(tmp.x + frente.x, tmp.y + 0.1, tmp.z + frente.z)
    b.alcancar({ L: tmp.clone().addScaledVector(lado, 0.29), R: tmp.clone().addScaledVector(lado, -0.29) })
  }

  // ---------- the screen's cartoon (festa.html's hud, after the names) ----------
  const pos = {}
  const vistos = new Map() // a point's key → { sim, ate }: whether it shows, asked again every quarter second
  function ve(chave, ponto, visivel, t) {
    const v = vistos.get(chave)
    if (v && t < v.ate) return v.sim
    const sim = visivel(ponto)
    vistos.set(chave, { sim, ate: t + 0.25 })
    return sim
  }
  function desenhar(hud, naTela, t, visivel = () => true) {
    if (!fila.length && !nuvens.length) return
    hud.save()
    hud.textAlign = "center"
    hud.textBaseline = "middle"
    // the door's sign while anyone is in, with how many wait
    const dentro = fila[0]
    const placa = V(16.9, 2.45, 7.05)
    if (dentro && dentro.fase !== "andando" && ve("placa", placa, visivel, t)) {
      naTela(placa, pos)
      if (!pos.atras) {
        const txt = fila.length > 1 ? `${T.ocupado} · ${T.naFila(fila.length - 1)}` : T.ocupado
        hud.font = "700 22px 'Space Grotesk', sans-serif"
        const w = hud.measureText(txt).width + 30
        hud.fillStyle = "#d63a3a"
        hud.beginPath()
        hud.roundRect(pos.x - w / 2, pos.y - 18, w, 36, 8)
        hud.fill()
        hud.fillStyle = "#fff"
        hud.fillText(txt, pos.x, pos.y + 1)
      }
    }
    let vistoDentro = false
    for (const e of fila) {
      const b = e.p.boneco
      if (!b.osso("cabeca", cab)) continue
      if (!ve(e.login, V(e.x, cab.y, e.z), visivel, t)) continue
      if (e === dentro) vistoDentro = true
      // their number over the name, and the line's queue dance's urgency
      naTela(V(e.x, cab.y + 0.78, e.z), pos)
      if (pos.atras) continue
      selo(hud, pos.x, pos.y, e.tipo, e.fase === "fila" ? Math.sin(t * 9) * 3 : 0)
      if (e.fase === "sentado") efeitos(hud, naTela, e, t)
      if (e.fase === "levantando" && e.descarga) descarga(hud, naTela, t - e.descarga)
      if (e.fase === "lavando") gotas(hud, naTela, t)
    }
    if (vistoDentro && dentro.fase === "sentado" && dentro.tipo === 2 && dentro.efeito.ploft) fedor(hud, naTela, t, [VASO.x + 0.15, VASO.z], 1)
    if (nuvens.length && ve("porta", V(PORTA.fora[0], 1.2, PORTA.fora[1]), visivel, t)) for (const n of nuvens) fedor(hud, naTela, t, PORTA.fora, Math.min(1, (n.ate - t) / 4))
    hud.restore()
  }

  // a round badge: a drop for number 1, a swirl for number 2
  function selo(hud, x, y, tipo, balanco) {
    const r = 24
    hud.save()
    hud.translate(x + balanco, y)
    hud.fillStyle = tipo === 1 ? "#ffd84a" : "#8a5a2b"
    hud.strokeStyle = "#0b1b3a"
    hud.lineWidth = 3
    hud.beginPath()
    hud.arc(0, 0, r, 0, Math.PI * 2)
    hud.fill()
    hud.stroke()
    hud.fillStyle = tipo === 1 ? "#0b1b3a" : "#fff"
    hud.font = "800 20px 'Space Grotesk', sans-serif"
    hud.fillText(tipo === 1 ? T.n1 : T.n2, 0, 1)
    hud.restore()
  }

  // the business: number 1's PSSSS with a fine spray of drops and the relief; number 2's strain, its PLOFT and flies
  function efeitos(hud, naTela, e, t) {
    const k = t - e.desde
    naTela(V(e.x, e.pose.y + 0.1, e.z), pos)
    const bx = pos.x, by = pos.y
    if (e.tipo === 1) {
      if (k > 1.2 && k < NEGOCIO[1] * 0.68) {
        // the long hiss beside them, its letters wobbling, and little splashes of the bowl's water by the lid
        const txt = "P" + "S".repeat(4 + (Math.floor(k * 4) % 4))
        hud.font = "italic 800 30px 'Space Grotesk', sans-serif"
        hud.fillStyle = "#ffe066"
        hud.strokeStyle = "#0b1b3a"
        hud.lineWidth = 5
        const x = bx + 130, y = by - 70 + Math.sin(t * 7) * 4
        hud.strokeText(txt, x, y)
        hud.fillText(txt, x, y)
        for (let i = 0; i < 4; i++) {
          const f = ((t * 1.4 + i / 4) % 1)
          const lado = i % 2 ? 1 : -1
          gota(hud, bx + lado * (50 + f * 30), by + 30 - Math.sin(f * Math.PI) * 36, 6, "#8fd4ff", 1 - f)
        }
      }
      if (e.efeito.alivio) {
        const a = t - e.efeito.alivio
        if (a < 3) balaoTexto(hud, bx, by - 150 - a * 8, T.alivio, Math.min(1, a / 0.3, (3 - a) / 0.5))
      }
    } else {
      if (k > 1.2 && k < 6.5) {
        // the strain: sweat drops flying off the head, a "hnnng" growing
        if (e.p.boneco.osso("cabeca", cab)) {
          naTela(cab, pos)
          for (let i = 0; i < 3; i++) {
            const f = ((t * 1.3 + i / 3) % 1)
            const lado = i % 2 ? 1 : -1
            gota(hud, pos.x + lado * (40 + f * 40), pos.y - 30 - Math.sin(f * Math.PI) * 30, 7, "#8fd4ff", 1 - f)
          }
          hud.font = `italic 800 ${22 + (k - 1.2) * 3}px 'Space Grotesk', sans-serif`
          hud.fillStyle = "#fff"
          hud.strokeStyle = "#0b1b3a"
          hud.lineWidth = 5
          const txt = T.forca + "N".repeat(1 + Math.floor((k - 1.2) * 1.2)) + "G"
          hud.strokeText(txt, pos.x + 120, pos.y - 70)
          hud.fillText(txt, pos.x + 120, pos.y - 70)
        }
      }
      if (e.efeito.ploft) {
        const a = t - e.efeito.ploft
        if (a < 1.6) estouro(hud, bx + 70, by - 40, T.ploft, a)
      }
    }
  }

  // the flush: a blue whirl over the toilet and its word
  function descarga(hud, naTela, a) {
    if (a > DESCARGA) return
    naTela(V(VASO.x + 0.3, 0.85, VASO.z), pos)
    if (pos.atras) return
    const al = Math.min(1, a / 0.2, (DESCARGA - a) / 0.4)
    hud.save()
    hud.globalAlpha = al
    hud.strokeStyle = "#5ec8ff"
    hud.lineWidth = 5
    hud.beginPath()
    for (let i = 0; i < 60; i++) {
      const ang = i * 0.35 + a * 12
      const r = 4 + i * 0.9
      const x = pos.x + Math.cos(ang) * r, y = pos.y + Math.sin(ang) * r * 0.45
      if (i) hud.lineTo(x, y)
      else hud.moveTo(x, y)
    }
    hud.stroke()
    hud.font = "italic 900 34px 'Space Grotesk', sans-serif"
    hud.fillStyle = "#e9f7ff"
    hud.strokeStyle = "#0b1b3a"
    hud.lineWidth = 6
    hud.strokeText(T.descarga, pos.x, pos.y - 70 - a * 10)
    hud.fillText(T.descarga, pos.x, pos.y - 70 - a * 10)
    hud.restore()
  }

  function gotas(hud, naTela, t) {
    naTela(V(...AGUA_PIA), pos)
    if (pos.atras) return
    for (let i = 0; i < 4; i++) {
      const f = ((t * 2 + i / 4) % 1)
      gota(hud, pos.x + Math.sin(i * 1.7 + t) * 16, pos.y - 30 + f * 40, 6, "#8fd4ff", 1 - f)
    }
  }

  // number 2's air: green wavy lines rising (through the roof: it's a cartoon) and three flies looping round
  function fedor(hud, naTela, t, [x, z], forca) {
    if (forca <= 0) return
    naTela(V(x, 1.0, z), pos)
    if (pos.atras) return
    const x0 = pos.x, y0 = pos.y
    naTela(V(x, 2.0, z), pos)
    const alto = Math.max(60, y0 - pos.y)
    hud.save()
    hud.lineCap = "round"
    for (let i = 0; i < 3; i++) {
      const f = ((t * 0.35 + i / 3) % 1)
      hud.globalAlpha = forca * Math.sin(f * Math.PI) * 0.9
      hud.strokeStyle = "#7bc043"
      hud.lineWidth = 6
      hud.beginPath()
      for (let s = 0; s <= 20; s++) {
        const yy = y0 - f * alto * 1.4 - s * 4
        const xx = x0 + (i - 1) * 34 + Math.sin(s * 0.5 + t * 3 + i) * 10
        if (s) hud.lineTo(xx, yy)
        else hud.moveTo(xx, yy)
      }
      hud.stroke()
    }
    hud.globalAlpha = forca
    for (let i = 0; i < 3; i++) {
      const ang = t * (2.4 + i * 0.7) + i * 2.1
      const fx = x0 + Math.cos(ang) * (46 + i * 12), fy = y0 - alto * 0.8 + Math.sin(ang * 1.3) * 26
      mosca(hud, fx, fy, t + i)
    }
    hud.restore()
  }

  function mosca(hud, x, y, t) {
    const asa = Math.abs(Math.sin(t * 40)) * 5 + 3
    hud.fillStyle = "rgba(230, 240, 255, 0.85)"
    hud.beginPath()
    hud.ellipse(x - 4, y - 5, 4, asa, -0.5, 0, Math.PI * 2)
    hud.ellipse(x + 4, y - 5, 4, asa, 0.5, 0, Math.PI * 2)
    hud.fill()
    hud.fillStyle = "#1b1b1b"
    hud.beginPath()
    hud.arc(x, y, 5, 0, Math.PI * 2)
    hud.fill()
  }

  function gota(hud, x, y, r, cor, alfa) {
    hud.save()
    hud.globalAlpha *= Math.max(0, alfa)
    hud.fillStyle = cor
    hud.beginPath()
    hud.moveTo(x, y - r * 1.8)
    hud.quadraticCurveTo(x + r, y - r * 0.2, x, y + r)
    hud.quadraticCurveTo(x - r, y - r * 0.2, x, y - r * 1.8)
    hud.fill()
    hud.restore()
  }

  // a comic book burst with its word, popping in and fading
  function estouro(hud, x, y, txt, a) {
    const s = a < 0.15 ? suave(a / 0.15) * 1.25 : 1.25 - Math.min(0.25, (a - 0.15) * 1.5)
    hud.save()
    hud.globalAlpha = Math.min(1, (1.6 - a) / 0.4)
    hud.translate(x, y)
    hud.rotate(-0.12)
    hud.scale(s, s)
    hud.fillStyle = "#ffd84a"
    hud.strokeStyle = "#0b1b3a"
    hud.lineWidth = 4
    hud.beginPath()
    for (let i = 0; i < 24; i++) {
      const r = i % 2 ? 44 : 70
      const ang = (i / 24) * Math.PI * 2
      if (i) hud.lineTo(Math.cos(ang) * r * 1.4, Math.sin(ang) * r)
      else hud.moveTo(Math.cos(ang) * r * 1.4, Math.sin(ang) * r)
    }
    hud.closePath()
    hud.fill()
    hud.stroke()
    hud.font = "italic 900 36px 'Space Grotesk', sans-serif"
    hud.fillStyle = "#8a3b12"
    hud.fillText(txt, 0, 2)
    hud.restore()
  }

  function balaoTexto(hud, x, y, txt, alfa) {
    hud.save()
    hud.globalAlpha = Math.max(0, alfa)
    hud.font = "italic 700 28px 'Space Grotesk', sans-serif"
    const w = hud.measureText(txt).width + 36
    hud.fillStyle = "#fff"
    hud.strokeStyle = "#0b1b3a"
    hud.lineWidth = 3
    hud.beginPath()
    hud.roundRect(x - w / 2, y - 24, w, 48, 24)
    hud.fill()
    hud.stroke()
    hud.fillStyle = "#0b1b3a"
    hud.fillText(txt, x, y + 1)
    hud.restore()
  }

  // for the dock: who's in, what for and since when, and the line
  function estado() {
    return fila.map((e, i) => ({ login: e.login, tipo: e.tipo, dentro: i === 0, fase: e.fase, painel: e.painel }))
  }

  return { levar, tirar, ocupado, atualizar, desenhar, estado }
}
