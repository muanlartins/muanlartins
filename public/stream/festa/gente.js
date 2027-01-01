// The party's guests (festa.html): each viewer in the chat a character living by themselves in the house. They come in
// through the front door, pick a place (casa.js's lugares: a seat on the sofa with a controller, a side of the
// ping-pong table, the dance floor, the pool), walk there by the grid (nav.js), stay a while doing that place's thing,
// and go somewhere else; whoever leaves the chat walks out of the door. Nothing they do comes from the chat (Luan,
// 2026-12-14: "padronizado e aleatório"), but a line in it shows over their head where they are.
//
// What moves them costs nothing; what costs is their pose (vivo.js's atualizar, the skeleton) and their outline, so the
// page says each frame how much each one gets (`nivel`: 2 every frame, 1 one frame in three, 0 none, off the camera)
// and whether its outline shows (only near the camera).
import * as THREE from "three"
import { criarVivo, SENTADOS } from "../torcedor3d/vivo.js"
import { copoAmericano, toon, NAVY, PAPEL } from "./casa.js"
import { unificarEsqueleto } from "./otimizar.js"
import { criarForno, LONGE } from "./impostor.js"
import { criarGestos, sorte } from "./gestos.js"
import { medirSentado, poseNoAssento, beiraDoAssento } from "./sentar.js"

const V = THREE.Vector3
const angulo = (a, b, k) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
  if (d < -Math.PI) d += Math.PI * 2
  return a + d * k
}
const suave = (x) => x * x * (3 - 2 * x)
const acaso = (a, b) => a + Math.random() * (b - a)

// how long a place holds them (s); the ping-pong a whole match, the pool a swim
const FICA = { evento: [3600, 3600], pingpong: [50, 90], passinho: [25, 50], boiar: [30, 60], nadar: [30, 50], sentado_jogando: [45, 90], padrao: [25, 60] }
// how much each kind of place draws them (the dance floor and the pool are the party's)
const GOSTO = { passinho: 1.4, boiar: 1.2, nadar: 0.8, pingpong: 1.5, sentado_jogando: 1.4, beber: 1.2, conversar: 1, sinuca: 1.1, pebolim: 1.2 }

// `ritmo`: how much faster than the walk clip as made they walk, the clip played as much faster (so nothing slides)
export function criarGente({ cena, nav, casa, escala, entrada, render, natal = false, acelerar = 1, comida = () => false, ritmo = 1 }) {
  const forno = criarForno(render)
  const pessoas = new Map()
  const lugares = casa.lugares.map((l) => ({ ...l, quem: null }))
  const agua = casa.agua
  const naAgua = (x, z) => x > agua.x0 && x < agua.x1 && z > agua.z0 && z < agua.z1

  // ---------- props in the hand ----------
  const MAT_COPO = new THREE.MeshToonMaterial({ color: "#dfe8ff", transparent: true, opacity: 0.85 })
  const MAT_BEBIDA = toon("#3b1d10")
  function novoCopo() {
    const g = new THREE.Group()
    g.add(new THREE.Mesh(copoAmericano(1.5), MAT_COPO))
    const bebida = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.09, 12), MAT_BEBIDA)
    bebida.position.y = -0.015
    g.add(bebida)
    return g
  }
  // a slice of the delivery's pizza (entrega.js), held like the glass
  const MAT_MASSA = toon("#f2c94c"), MAT_BORDA = toon("#d9954a"), MAT_PEPPERONI = toon("#b3362c")
  function novaFatia() {
    const g = new THREE.Group()
    const fatia = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.016, 10, 1, false, -0.35, 0.7), MAT_MASSA)
    fatia.position.z = -0.1
    const borda = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 6, 10, 0.7), MAT_BORDA)
    borda.rotation.x = Math.PI / 2
    borda.rotation.z = Math.PI / 2 - 0.35
    borda.position.z = -0.1
    g.add(fatia, borda)
    for (const [x, z] of [[0, 0.0], [0.025, 0.05], [-0.02, 0.03]]) {
      const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8), MAT_PEPPERONI)
      pp.position.set(x, 0.002, z)
      g.add(pp)
    }
    g.rotation.x = -0.5
    const h = new THREE.Group()
    h.add(g)
    return h
  }
  function novaRaquete() {
    const g = new THREE.Group()
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.015, 18), toon("#c8302b"))
    face.rotation.x = Math.PI / 2
    face.position.y = 0.1
    const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 8), toon("#c99a6b"))
    g.add(face, cabo)
    return g
  }
  function novoTaco() {
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 1.45, 8), toon("#e3c98f"))
    g.geometry.translate(0, 0.45, 0)
    return g
  }

  // ---------- the ping-pong match: a ball between the two at the table ----------
  const pp = casa.pingpong?.mesa // the old house's table (the baked house plays it in jogos.js)
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), toon(PAPEL))
  bola.visible = false
  cena.add(bola)
  const rali = { de: 0, desde: 0, dur: 0.9, parado: 0, toques: 0, erra: 8 }
  function jogarPingPong(t) {
    const [a, b] = lugares.filter((l) => l.acao === "pingpong").map((l) => l.quem)
    const jogando = a && b && a.estado === "no_lugar" && b.estado === "no_lugar" && a.carregado && b.carregado
    bola.visible = !!jogando
    if (!jogando) {
      for (const p of [a, b]) p?.boneco.alcancar({})
      return
    }
    const jogadores = [a, b]
    const xA = pp.x - pp.comp / 2 - 0.25, xB = pp.x + pp.comp / 2 + 0.25
    if (t < rali.parado) {
      bola.position.set(rali.de ? xB - 0.15 : xA + 0.15, 0.95, pp.z)
    } else {
      let k = (t - rali.desde) / rali.dur
      if (k >= 1) {
        rali.toques++
        rali.de = 1 - rali.de
        rali.desde = t
        k = 0
        if (rali.toques >= rali.erra) {
          // a miss: the ball rolls off, a break, a new rally
          rali.toques = 0
          rali.erra = 4 + Math.floor(Math.random() * 10)
          rali.parado = t + 1.6
        }
      }
      const de = rali.de ? xB : xA, para = rali.de ? xA : xB
      const quique = de + (para - de) * 0.72
      let x, y
      if (k < 0.72) {
        const u = k / 0.72
        x = de + (quique - de) * u
        y = 0.98 + (pp.y + 0.035 - 0.98) * u + Math.sin(u * Math.PI) * 0.35
      } else {
        const u = (k - 0.72) / 0.28
        x = quique + (para - quique) * u
        y = pp.y + 0.035 + (0.98 - pp.y - 0.035) * u + Math.sin(u * Math.PI) * 0.18
      }
      bola.position.set(x, y, pp.z + Math.sin(t * 2.3) * 0.25 * Math.sin(k * Math.PI))
    }
    // each one's paddle hand after the ball when it's on their side, else ready in front
    jogadores.forEach((p, i) => {
      const x0 = i === 0 ? xA : xB
      const perto = Math.abs(bola.position.x - x0) < 0.9
      const alvo = perto ? bola.position.clone() : new V(x0 + (i === 0 ? 0.35 : -0.35), 0.95, pp.z + 0.15)
      p.mira ??= alvo.clone()
      p.mira.lerp(alvo, perto ? 0.5 : 0.12)
      p.boneco.alcancar({ R: p.mira })
    })
  }

  // vivo.js puts the root at the hips: standing, the hips' height over the feet (measured once the model is in, so
  // any build stands on the floor); seated, the scene puts the hips on the seat itself
  const caixaTmp = new THREE.Box3()
  function alturaDoQuadril(b) {
    const y0 = b.raiz.position.y
    b.acao("em_pe", { transicao: 0 })
    b.atualizar(0)
    b.raiz.updateMatrixWorld(true)
    caixaTmp.setFromObject(b.raiz, true)
    return y0 - caixaTmp.min.y
  }
  // where a party hat sits, in the head bone's own frame: the crown of the head (its hair and all), upright
  const qTmp = new THREE.Quaternion()
  function topoDaCabeca(b) {
    const osso = b.raiz.getObjectByName("J_Bip_C_Head")
    if (!osso) return null
    const cabeca = osso.getWorldPosition(new V())
    // alturaDoQuadril has just measured the body, standing; December's hat isn't the head's (the party's takes its place)
    const gorro = b.chapeuDaEpoca?.()
    if (gorro) {
      const pai = gorro.parent
      gorro.removeFromParent()
      caixaTmp.setFromObject(b.raiz, true)
      pai.add(gorro)
    }
    const alto = caixaTmp.max.y - cabeca.y
    const onde = osso.worldToLocal(cabeca.clone().add(new V(0, alto * 0.86, 0)))
    return { onde, giro: osso.getWorldQuaternion(qTmp).clone().invert(), escala: (alto * 0.5) / 0.2 / osso.getWorldScale(new V()).y }
  }

  // ---------- one guest ----------
  // `ja`: already at the party (it was going when the scene came on): straight on a place, no walk from the door
  function chegar(login, aparencia, ref, { ja = false } = {}) {
    const b = criarVivo(ref, { escala, cor: aparencia?.cor ?? "", chapeu: natal ? "gorro" : null, contorno: 0.012 })
    b.acao("em_pe", { transicao: 0 })
    cena.add(b.raiz)
    const p = {
      login,
      boneco: b,
      x: entrada.x + acaso(-0.8, 0.8),
      z: entrada.z + acaso(-0.4, 0.4),
      y: 0,
      giro: Math.PI,
      estado: "andando",
      caminho: null,
      lugar: null,
      ate: 0,
      t0: Math.random() * 10,
      clipe: "em_pe",
      nivel: 2,
      contorno: true,
      saindo: false,
      fala: null,
      carregado: false,
      banho: !!aparencia?.banho, // in swimwear: the only ones who go in the water, and they like the pool
    }
    b.raiz.position.set(p.x, 0, p.z)
    b.pronto.then((ok) => {
      if (!ok) return
      unificarEsqueleto(b.raiz)
      p.quadril = alturaDoQuadril(b)
      p.topo = topoDaCabeca(b)
      b.acao(p.clipe, { transicao: 0 })
      p.hq = SENTADOS.has(p.clipe) ? 0 : p.quadril
      p.carregado = true
      // seated before the character came in: now on the seat as measured
      if ((p.estado === "entrando" || p.estado === "no_lugar") && p.lugar && !p.pose) {
        p.pose = poseNoLugar(p, p.lugar)
        if (p.pose && p.estado === "no_lugar") [p.x, p.y, p.z] = [p.pose.x, p.pose.y, p.pose.z]
      }
      p.cascas = []
      b.raiz.traverse((o) => o.isMesh && o.material?.uniforms?.uLargura && p.cascas.push(o))
    })
    pessoas.set(login, p)
    if (ja) {
      const l = escolher(p)
      const c = l && chegadaDe(l)
      if (c) {
        l.quem = p
        p.lugar = l
        p.chegada = c
        ;[p.x, p.z] = c
        p.giro = l.giro
        b.raiz.position.set(p.x, 0, p.z)
        p.caminho = [c]
        p.passo = 0
        p.estado = "andando"
        return p
      }
    }
    irPara(p, escolher(p))
    return p
  }

  // the rooms' life (jogos.js, cozinha.js, quintal.js) takes some guests for its games: their character is the
  // room's to move from then on ("cedido"); the page still knows where they are (names, lines). `preferir` first
  // (whoever is online), in swimwear when `banho`; never anyone the camera sees (they'd jump).
  function ceder(n, { banho = false, preferir = () => false, camera = null } = {}) {
    const livres = [...pessoas.values()].filter((p) => p.estado !== "cedido" && !p.saindo && !p.lugar?.evento && (!banho || p.banho))
    const visto = (p) => p.nivel > 0 && p.carregado
    livres.sort((a, b) => (preferir(b.login) ? 1 : 0) - (preferir(a.login) ? 1 : 0) || (visto(a) ? 1 : 0) - (visto(b) ? 1 : 0) || Math.random() - 0.5)
    const dados = livres.slice(0, n)
    for (const p of dados) {
      soltar(p)
      p.estado = "cedido"
      p.caminho = null
      forno.esconder(p)
      p.boneco.raiz.visible = true
    }
    void camera
    return dados
  }
  // one guest by name (the dock's pick, the chat's queue): theirs to move, as `ceder`; null if they can't be had now
  function cederLogin(login) {
    const p = pessoas.get(login)
    if (!p || p.saindo || p.estado === "cedido" || !p.carregado || p.lugar?.evento) return null
    soltar(p)
    p.estado = "cedido"
    p.caminho = null
    forno.esconder(p)
    p.boneco.raiz.visible = true
    return p
  }
  // a guest a room lets go (another took their place): back at the party from where they stand, off to a place of
  // their own (`quer`: a place they asked for)
  function devolver(login, { quer = null } = {}) {
    const p = pessoas.get(login)
    if (!p || p.estado !== "cedido") return false
    const r = p.boneco.raiz
    const perto = nav.maisPerto(r.position.x, r.position.z, 6) ?? [r.position.x, r.position.z]
    ;[p.x, p.z] = perto
    p.y = 0
    p.giro = new THREE.Euler().setFromQuaternion(r.quaternion, "YXZ").y
    r.rotation.set(0, p.giro, 0)
    p.boneco.alcancar({})
    p.boneco.curvar?.(0)
    p.boneco.olhar?.(0)
    p.clipe = null
    clipe(p, "em_pe", 0.3)
    p.estado = "parado"
    p.ate = 0
    if (quer) p.quer = quer
    irPara(p, escolher(p))
    return true
  }

  // the pizza came: the kitchen calls for a while, and some leave what they're doing for it
  let atracao = null
  function atrair(comodo, segundos) {
    const t = performance.now() / 1000
    atracao = { comodo, ate: t + segundos }
    for (const p of pessoas.values()) {
      if (p.saindo || p.lugar?.comodo === comodo || p.lugar?.acao === "pingpong" || Math.random() > 0.6) continue
      if (p.estado === "no_lugar") p.ate = Math.min(p.ate, t + acaso(0.5, 10))
    }
  }
  const atrai = (l) => (atracao && l.comodo === atracao.comodo && performance.now() / 1000 < atracao.ate ? (l.pizza ? 14 : 5) : 1)

  // the chat's !ir and !danca (festa.html): the next place is one of that room's (or kind's), as soon as they can
  function mandar(login, filtro) {
    const p = pessoas.get(login)
    if (!p || p.saindo || p.estado === "cedido") return false
    const opcoes = lugares.filter((l) => !l.quem && filtro(l) && (p.banho || !l.agua))
    if (!opcoes.length) return false
    p.quer = opcoes[Math.floor(Math.random() * opcoes.length)]
    if (p.estado === "no_lugar" || p.estado === "parado") p.ate = 0
    else if (p.estado === "andando") irPara(p, escolher(p))
    return true
  }
  // the chat's !banho and !roupa: the same person in other clothes, swapped once the new build is in
  function trocar(login, aparencia, ref) {
    const p = pessoas.get(login)
    if (!p || p.saindo) return false
    const b = criarVivo(ref, { escala, cor: aparencia?.cor ?? "", chapeu: natal ? "gorro" : null, contorno: 0.012 })
    b.raiz.visible = false
    cena.add(b.raiz)
    b.pronto.then((ok) => {
      if (!ok || pessoas.get(login) !== p || p.saindo) return b.descartar()
      unificarEsqueleto(b.raiz)
      const quadril = alturaDoQuadril(b)
      p.topo = topoDaCabeca(b)
      p.chapeu = null
      forno.descartar(p)
      p.boneco.descartar()
      p.boneco = b
      p.quadril = quadril
      const c = p.clipe
      p.clipe = null
      clipe(p, c, 0)
      p.cascas = []
      b.raiz.traverse((o) => o.isMesh && o.material?.uniforms?.uLargura && p.cascas.push(o))
      p.contorno = true
      p.banho = !!aparencia?.banho
      // out of the water if they're no longer dressed for it
      if (!p.banho && p.lugar?.agua && p.estado === "no_lugar") p.ate = 0
    })
    return true
  }

  // a celebration's gathering (aniversario.js): standing spots around something, each taken by the nearest, kept until
  // `dispersar`. Whoever is on one stands facing it; the rest of the party carries on as before.
  // A spot with `para` is kept for that login; whoever comes in later takes one still free (escolher).
  let reuniao = false
  const podeNoEvento = (p, s) => s.evento && !s.quem && (!s.para || s.para === p.login)
  function reunir(spots) {
    reuniao = true
    // the first ones first: a small party close to the table, the rest kept for whoever comes in later
    const novos = spots.map((s, i) => ({ id: `evento-${i}`, comodo: s.comodo, x: s.x, z: s.z, giro: s.giro, para: s.para ?? null, acao: "evento", evento: true, quem: null }))
    lugares.push(...novos)
    const cx = novos.reduce((a, s) => a + s.x, 0) / (novos.length || 1), cz = novos.reduce((a, s) => a + s.z, 0) / (novos.length || 1)
    const gente = [...pessoas.values()].filter((p) => !p.saindo && p.estado !== "cedido").sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))
    const livres = new Set(novos.slice(0, gente.length + 1))
    for (const p of gente) {
      let melhor = null, d = Infinity
      for (const s of livres) {
        if (s.para && s.para !== p.login) continue
        const ds = s.para ? -1 : Math.hypot(s.x - p.x, s.z - p.z)
        if (ds < d) {
          d = ds
          melhor = s
        }
      }
      if (!melhor) continue
      livres.delete(melhor)
      p.quer = melhor
      if (p.estado === "no_lugar" || p.estado === "parado") p.ate = 0
      else if (p.estado === "andando" && !p.saindo) irPara(p, escolher(p))
    }
  }
  // whoever is still far from their spot and out of sight, straight onto it (the song is about to start)
  function puxar() {
    const t = performance.now() / 1000
    for (const p of pessoas.values()) {
      if (p.quer?.evento && p.estado === "no_lugar") p.ate = 0
      if (!p.lugar?.evento || p.saindo || !p.carregado || (p.estado !== "andando" && p.estado !== "levantando") || p.nivel > 0) continue
      ;[p.x, p.z] = [p.lugar.x, p.lugar.z]
      p.y = 0
      p.giro = p.lugar.giro
      p.saida = p.chegada
      p.pose = null
      fazer(p, t)
    }
  }
  // what each one at the gathering does there: `qual(p, i)` → a clip (null: standing), with their hands' gesture after
  // a bar when they have one ("em_pe|paz", "passinho|palmas": gestos.js)
  /** Everyone with a place at the gathering, the ones still on their way too. */
  const comLugar = () => [...pessoas.values()].filter((p) => p.lugar?.evento && !p.saindo)
  function fazerTodos(qual) {
    let i = 0
    for (const p of pessoas.values()) {
      if (!p.lugar?.evento) continue
      p.lugar.faz = qual(p, i++)
      if (p.estado === "no_lugar" && !p.andava) clipeDoLugar(p)
    }
  }
  // whose place the birthday moves itself (aniversario.js slides them by the cake)
  let naoAnda = null
  // their spot's clip again, after its `faz` changed
  const refazer = (p) => p.estado === "no_lugar" && clipeDoLugar(p)
  // the whole gathering claps: palmas(t) → the beat's number, its fraction the way through it, a hit on each whole one
  // (null: no clapping). compasso(t), the same: the beat for whoever claps by their own `faz`; canta(t) → 0…1, how open
  // the mouths singing are; rosto, the gathering's face
  let palmas = null, compasso = null, canta = null, rosto = null
  // their hands, their face and the mouth that sings, over the clip `atualizar` just posed
  function gesticular(p, t, dt, ja = false) {
    const b = p.boneco, l = p.lugar
    const la = p.estado === "no_lugar" && l?.evento
    const gesto = la && !p.prato && !p.andava ? (l.faz?.split("|")[1] ?? (palmas && !l.faz ? "palmas" : null)) : null
    if (gesto || p.gestos?.ativo) {
      if (p.gestos?.de !== b) p.gestos = Object.assign(criarGestos(b, p.login), { de: b })
      const g = p.gestos
      if (gesto === "palmas") {
        g.pose(null)
        g.palmas(palmas ?? compasso ?? ((t2) => t2 * (2.6 + sorte(p.login, 20) * 0.9)))
      } else if (gesto) g.posando !== gesto && g.pose(gesto)
      else g.soltar()
      g.aplicar(t, dt, ja)
      b.olhar(0, 0, g.tomba)
    }
    const quer = la ? (gesto && gesto !== "palmas" && rosto ? ["alegre", "alegre", "grito", "pisca"][Math.floor(sorte(p.login, 21) * 4)] : canta && !p.prato && rosto === "alegre" ? (sorte(p.login, 23) < 0.6 ? "canto" : "canto2") : rosto) : null
    if ((p.rosto ?? null) !== quer) b.emocao((p.rosto = quer) ?? "normal")
    const abre = la && canta && !p.prato ? canta(t + sorte(p.login, 22) * 0.12) : 0
    if (abre || p.cantava) b.boca(abre, "AOAA"[Math.floor(t * 2 + p.t0) % 4])
    p.cantava = abre > 0
  }
  // a hat on their head's bone (aniversario.js's party hats): `novo()` makes one, its rim at its origin
  function porChapeu(p, novo) {
    if (p.chapeu || !p.carregado || !p.topo) return
    const osso = p.boneco.raiz.getObjectByName("J_Bip_C_Head")
    if (!osso) return
    p.chapeu = novo()
    p.chapeu.position.copy(p.topo.onde)
    p.chapeu.quaternion.copy(p.topo.giro)
    p.chapeu.scale.setScalar(p.topo.escala)
    osso.add(p.chapeu)
    const gorro = p.boneco.chapeuDaEpoca?.()
    if (gorro) gorro.visible = false
    forno.refazer(p) // its picture again, with it on
  }
  // the same on a character that isn't a guest (Luan's), standing: takes it off again when called
  function chapeuNo(b, chapeu) {
    const osso = b.raiz.getObjectByName("J_Bip_C_Head")
    if (!osso) return null
    b.raiz.updateMatrixWorld(true)
    caixaTmp.setFromObject(b.raiz, true)
    const topo = topoDaCabeca(b)
    chapeu.position.copy(topo.onde)
    chapeu.quaternion.copy(topo.giro).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.raiz.rotation.y))
    chapeu.scale.setScalar(topo.escala)
    osso.add(chapeu)
    const gorro = b.chapeuDaEpoca?.()
    if (gorro) gorro.visible = false
    return () => {
      chapeu.removeFromParent()
      if (gorro) gorro.visible = true
    }
  }
  function tirarChapeus() {
    for (const p of pessoas.values()) {
      if (!p.chapeu) continue
      p.chapeu.removeFromParent()
      p.chapeu = null
      const gorro = p.boneco.chapeuDaEpoca?.()
      if (gorro) gorro.visible = true
      forno.refazer(p)
    }
  }
  // a plate held out in front (the cake's slices); given back when they leave their place (soltar)
  function darPrato(p, objeto) {
    if (p.prato) return
    p.prato = objeto
    p.pratoDesde = performance.now() / 1000 + Math.random() * 2
    cena.add(objeto)
  }

  const tirarDaMao = (k) => (p) => {
    if (!p[k]) return
    cena.remove(p[k])
    p[k] = null
    p.boneco.alcancar({})
  }
  // a glass in the hand (the toast's), where the hand's pose holds it up
  function darCopo(p, objeto) {
    if (p.copo) return
    p.copo = objeto
    cena.add(objeto)
  }

  function dispersar() {
    reuniao = false
    const t = performance.now() / 1000
    for (const p of pessoas.values()) {
      if (p.quer?.evento) p.quer = null
      if (p.lugar?.evento) p.ate = t + acaso(0.5, 8)
    }
    for (let i = lugares.length - 1; i >= 0; i--) if (lugares[i].evento && !lugares[i].quem) lugares.splice(i, 1)
    // the spots still held go once they're left (soltar empties them; a pass at the end of each frame drops them)
    limparEventos = true
  }
  let limparEventos = false
  // who's at the gathering now (on their spot)
  const reunidos = () => [...pessoas.values()].filter((p) => p.lugar?.evento && !p.saindo && p.estado === "no_lugar")
  function pular(p, t, alto = 0.3) {
    p.pulo = t
    p.puloAlto = alto
  }

  function escolher(p) {
    if (p.quer) {
      const q = p.quer
      p.quer = null
      if (!q.quem && (p.banho || !q.agua)) return q
    }
    if (reuniao) {
      const s = lugares.filter((l) => podeNoEvento(p, l)).sort((a, b) => (b.para ? 1 : 0) - (a.para ? 1 : 0) || Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]
      if (s) return s
    }
    const livres = lugares.filter((l) => !l.quem && l !== p.lugar && !l.evento && (p.banho || !l.agua) && (!l.pizza || comida()))
    if (!livres.length) return null
    // weighed by taste, the room they're in a little less (they wander); bathers mostly by the pool
    const pesos = livres.map((l) => (GOSTO[l.acao] ?? 1) * (p.lugar && l.comodo === p.lugar.comodo ? 0.5 : 1) * (p.banho && l.comodo === "piscina" ? 3 : 1) * atrai(l))
    let r = Math.random() * pesos.reduce((a, b) => a + b, 0)
    for (let i = 0; i < livres.length; i++) if ((r -= pesos[i]) <= 0) return livres[i]
    return livres[livres.length - 1]
  }

  // where they walk to before taking the place: in front of a seat or a spot, else the nearest free cell
  function chegadaDe(l) {
    // the baked house's seats say where to stand before sitting (their mark's chegar)
    if (l.chegar) return nav.andavel(...l.chegar) ? l.chegar : nav.maisPerto(...l.chegar, 8)
    const fx = Math.sin(l.giro), fz = Math.cos(l.giro)
    for (const [d, s] of [[0.75, 1], [0.7, -1], [1.0, 1], [1.1, -1]]) {
      const x = l.x + fx * d * s, z = l.z + fz * d * s
      if (nav.andavel(x, z)) return [x, z]
    }
    return nav.maisPerto(l.x, l.z, 12)
  }

  function soltar(p) {
    if (p.lugar && p.lugar.quem === p) p.lugar.quem = null
    p.lugar = null
    for (const k of ["copo", "raquete", "taco", "prato"]) {
      if (p[k]) {
        cena.remove(p[k])
        p[k] = null
      }
    }
    p.boneco.alcancar({})
  }

  function irPara(p, l) {
    const de = p.estado === "no_lugar" && p.lugar ? (p.saida ?? [p.x, p.z]) : [p.x, p.z]
    soltar(p)
    if (!l) {
      p.estado = "parado"
      p.ate = performance.now() / 1000 + 5
      return
    }
    l.quem = p
    p.lugar = l
    p.chegada = chegadaDe(l)
    const c = p.chegada && nav.caminho(de[0], de[1], ...p.chegada)
    if (!c) {
      l.quem = null
      p.lugar = null
      p.estado = "parado"
      p.ate = performance.now() / 1000 + 3
      return
    }
    p.caminho = c
    p.passo = 1
    p.estado = "andando"
  }

  function sair(login) {
    const p = pessoas.get(login)
    if (!p || p.saindo || p.estado === "cedido") return
    p.saindo = true
    const de = p.estado === "no_lugar" && p.saida ? p.saida : [p.x, p.z]
    soltar(p)
    p.caminho = nav.caminho(de[0], de[1], entrada.x, entrada.z) ?? [[entrada.x, entrada.z]]
    p.passo = 1
    p.estado = "levantando"
    p.desde = performance.now() / 1000
  }

  // a line from the chat: over their head (the page draws it), a few words said standing or seated
  function falou(login, texto) {
    const p = pessoas.get(login)
    if (!p) return null
    p.fala = { texto, ate: performance.now() / 1000 + Math.min(9, 3.5 + texto.length / 18) }
    return p
  }

  function clipe(p, nome, transicao = 0.35) {
    if (p.clipe === nome) return
    p.clipe = nome
    p.boneco.acao(nome, { transicao })
  }

  const ALVO_V = new V()
  function tomarLugar(p, t) {
    const l = p.lugar
    p.estado = "entrando"
    p.desde = t
    p.de = { x: p.x, z: p.z, y: p.y, giro: p.giro }
    p.saida = p.chegada
    p.pose = poseNoLugar(p, l)
    if (l.sentado !== undefined) clipe(p, p.boneco.tem(l.acao) ? l.acao : "sentado_quieto", 0.5)
    else if (l.agua) clipe(p, "pulo_ar", 0.2)
  }
  // a baked seat (its mark has the backrest): the hips where this look's skin sits on the seat's surface and its back
  // on the backrest (sentar.js), measured once per look and clip; null before the character is in
  function poseNoLugar(p, l) {
    if (l?.sentado === undefined || l.encosto === undefined || !p.carregado) return null
    const acao = p.boneco.tem(l.acao) ? l.acao : "sentado_quieto"
    const med = medirSentado(p.boneco, `${p.login}|${p.banho ? 1 : 0}`, acao)
    l.beira ??= casa.moveis?.length ? beiraDoAssento({ x: l.x, z: l.z, giro: l.giro, sentado: l.sentado }, casa.moveis) : 0
    return poseNoAssento({ x: l.x, z: l.z, giro: l.giro, sentado: l.sentado, encosto: l.encosto, beira: l.beira }, med)
  }
  function fazer(p, t) {
    const l = p.lugar
    p.estado = "no_lugar"
    const [a, b] = FICA[l.acao] ?? FICA.padrao
    p.ate = t + acaso(a, b) / acelerar
    clipeDoLugar(p)
    if (l.copo || l.acao === "beber") {
      p.copo = l.comodo === "cozinha" && comida() && (l.pizza || Math.random() < 0.6) ? novaFatia() : novoCopo()
      cena.add(p.copo)
    }
    if (l.acao === "pingpong") {
      p.raquete = novaRaquete()
      cena.add(p.raquete)
    }
    if (l.acao === "sinuca") {
      p.taco = novoTaco()
      cena.add(p.taco)
    }
    p.ondaAgua = 0
    p.voltaIdx = 1
    if (p.quer) p.ate = t + 1
    if (l.evento && !reuniao) p.ate = t + acaso(0.5, 5)
  }

  function clipeDoLugar(p) {
    const l = p.lugar
    if (!l) return
    if (l.agua) clipe(p, l.acao === "nadar" ? "nadar" : "boiar")
    else if (l.sentado !== undefined) clipe(p, p.boneco.tem(l.acao) ? l.acao : "sentado_quieto")
    else {
      const nome = l.faz?.split("|")[0] ?? { pingpong: "em_pe", pebolim: "em_pe", sinuca: "em_pe", evento: "em_pe" }[l.acao] ?? l.acao
      clipe(p, p.boneco.tem(nome) ? nome : "em_pe")
    }
  }

  const tmp = new V(), tmp2 = new V()
  const esfera = new THREE.Sphere(new V(), 1.3)
  // at most MAX_3D guests in 3D at once, the nearest (by last frame's distance); everyone else their picture, however
  // near: what a frame costs stays under a bound however many crowd in front of the camera
  let MAX_3D = 16
  // the picture is taken again only when the pose's kind changes (standing, seated, in the water, dancing), seated or
  // in the water also for another place; walking keeps its standing picture (bobbing)
  function chaveDaFoto(p) {
    const c = p.clipe
    const gesto = p.estado === "no_lugar" && p.lugar?.evento && !p.prato ? (p.lugar.faz?.split("|")[1] ?? (palmas && !p.lugar.faz ? "palmas" : null)) : null
    if (gesto) return `gesto|${gesto}`
    const tipo = SENTADOS.has(c) ? "sentado" : c === "boiar" || c === "nadar" ? "agua" : c === "passinho" || c === "danca" ? "danca" : c === "comemora" || c === "aceno" || c === "mao_levantada" ? "festeja" : "pe"
    return tipo === "pe" ? "pe" : `${tipo}|${p.lugar?.id ?? ""}`
  }
  function atualizar(t, dt, camera) {
    forno.novoQuadro()
    const vistos = [...pessoas.values()].filter((p) => p.nivel > 0 && p.carregado).sort((a, b) => a.dist - b.dist)
    const cheios = new Set(vistos.slice(0, MAX_3D))
    for (const p of [...pessoas.values()]) {
      const b = p.boneco
      const l = p.lugar
      // their own clock: the walk plays faster with the pace (ritmo), whatever they do after carries on from it
      p.relogio = (p.relogio ?? p.t0) + dt * (p.estado === "andando" ? ritmo : 1)
      if (p.estado === "cedido") {
        // the room moves them: the page only needs where they are
        p.x = b.raiz.position.x
        p.z = b.raiz.position.z
        p.y = b.raiz.position.y - (p.quadril ?? 0)
        tmp.set(p.x, p.y + 0.8, p.z)
        p.dist = camera.position.distanceTo(tmp)
        esfera.center.copy(tmp)
        const visto = camera.userData.frustum?.intersectsSphere(esfera) ?? true
        p.nivel = visto ? 2 : 0
        // like everyone: in 3D only near and among the nearest, else their picture, out of sight nothing
        const longe = p.carregado && visto && (p.dist > LONGE || !cheios.has(p)) && forno.mostrar(p, camera, `cedido|${p.login}`, null)
        if (!longe) forno.esconder(p)
        b.raiz.visible = !p.carregado || (visto && !longe)
        continue
      }
      // ---------- moving ----------
      if (p.estado === "andando") {
        // called to a celebration from far: at a run
        const corre = !p.saindo && l?.evento && p.caminho.length - p.passo > 0 && Math.hypot(l.x - p.x, l.z - p.z) > 3.5 && b.tem("correr")
        const vel = corre ? b.passada("correr", { noChao: true }) || 2.6 : (b.passada?.("andar") || 1.1) * ritmo
        const alvo = p.caminho[p.passo]
        if (!alvo) {
          if (p.saindo) {
            forno.refazer(p)
            b.descartar()
            pessoas.delete(p.login)
            continue
          }
          if (l) tomarLugar(p, t)
          else p.estado = "parado"
        } else {
          const dx = alvo[0] - p.x, dz = alvo[1] - p.z
          const d = Math.hypot(dx, dz)
          const passo = vel * dt
          if (d <= passo) {
            p.x = alvo[0]
            p.z = alvo[1]
            p.passo++
          } else {
            p.x += (dx / d) * passo
            p.z += (dz / d) * passo
          }
          // a little room between walkers (they come in together through the same door)
          for (const o of pessoas.values()) {
            if (o === p || o.estado === "no_lugar") continue
            const ox = p.x - o.x, oz = p.z - o.z
            const d2 = ox * ox + oz * oz
            if (d2 > 0.36 || d2 < 1e-6) continue
            const k = ((0.6 - Math.sqrt(d2)) / 0.6) * dt * 1.2
            const nx = p.x + ox * k, nz = p.z + oz * k
            if (nav.andavel(nx, nz)) {
              p.x = nx
              p.z = nz
            }
          }
          p.giro = angulo(p.giro, Math.atan2(dx, dz), Math.min(1, dt * 8))
          clipe(p, corre ? "correr" : "andar", 0.25)
        }
      } else if (p.estado === "levantando") {
        // out of a seat or the pool, back to where they came in
        const k = Math.min(1, (t - p.desde) / 0.6)
        if (k >= 1) {
          p.estado = "andando"
          p.y = 0
        } else p.y *= 1 - k
        clipe(p, "em_pe", 0.4)
      } else if (p.estado === "entrando") {
        const dur = l.agua ? 0.9 : 0.6
        const k = Math.min(1, (t - p.desde) / dur)
        const e = suave(k)
        let yAlvo = p.pose ? p.pose.y : l.sentado ?? l.y ?? 0
        if (l.agua) yAlvo = agua.fundo + 0.05
        const ax = p.pose ? p.pose.x : l.x, az = p.pose ? p.pose.z : l.z
        p.x = p.de.x + (ax - p.de.x) * e
        p.z = p.de.z + (az - p.de.z) * e
        p.y = p.de.y + (yAlvo - p.de.y) * e + (l.agua ? Math.sin(k * Math.PI) * 0.6 : 0)
        p.giro = angulo(p.de.giro, l.giro, e)
        if (k >= 1) fazer(p, t)
      } else if (p.estado === "no_lugar") {
        // at a gathering whose spot moved (the picture's rows): a few steps to it, at a hurried walk
        // (`rota`, points to go by first: round the cake's table)
        while (l.rota?.length && Math.hypot(l.rota[0][0] - p.x, l.rota[0][1] - p.z) < 0.15) l.rota.shift()
        const [lx, lz] = l.rota?.[0] ?? [l.x, l.z]
        const passos = l.evento ? Math.hypot(lx - p.x, lz - p.z) : 0
        if (passos > 0.04 && (p.login !== naoAnda || l.rota?.length)) {
          const vel = (b.passada?.("andar") || 1.1) * ritmo * 1.6, k = Math.min(1, (vel * dt) / passos)
          p.giro = angulo(p.giro, Math.atan2(lx - p.x, lz - p.z), Math.min(1, dt * 9))
          p.x += (lx - p.x) * k
          p.z += (lz - p.z) * k
          clipe(p, "andar", 0.2)
          p.relogio += dt * (ritmo * 1.6 - 1)
          p.andava = true
        } else if (p.andava) {
          p.andava = false
          clipeDoLugar(p)
        }
        if (l.evento && !p.andava) p.giro = angulo(p.giro, l.giro, Math.min(1, dt * 6))
        if (l.acao === "nadar" && l.volta) {
          // laps between the two ends
          const alvo = l.volta[p.voltaIdx % 2]
          const dx = alvo[0] - p.x, dz = alvo[1] - p.z
          const d = Math.hypot(dx, dz)
          const v = 0.9 * dt
          if (d < v) p.voltaIdx++
          else {
            p.x += (dx / d) * v
            p.z += (dz / d) * v
            p.giro = angulo(p.giro, Math.atan2(dx, dz), Math.min(1, dt * 3))
          }
        }
        if (t > p.ate) {
          // up, and somewhere else
          const proximo = escolher(p)
          if (l.agua || l.sentado !== undefined) {
            p.estado = "levantando"
            p.desde = t
            const c = proximo ? nav.caminho(...(p.saida ?? [p.x, p.z]), ...(chegadaDe(proximo) ?? [p.x, p.z])) : null
            soltar(p)
            if (proximo && c) {
              proximo.quem = p
              p.lugar = proximo
              p.chegada = chegadaDe(proximo)
              p.caminho = [[p.x, p.z], ...c]
              p.passo = 1
            } else {
              p.caminho = [[p.x, p.z], p.saida ?? [p.x, p.z]]
              p.passo = 1
            }
          } else irPara(p, proximo)
        }
      } else if (p.estado === "parado") {
        clipe(p, "em_pe")
        if (t > p.ate) {
          const l2 = escolher(p)
          if (l2) irPara(p, l2)
          else {
            // nowhere free: a stroll to anywhere in the yard or a room, a look around, again
            const c = casa.lugares[Math.floor(Math.random() * casa.lugares.length)]
            const alvo = nav.maisPerto(c.x + acaso(-2, 2), c.z + acaso(-2, 2), 10)
            const cam = alvo && nav.caminho(p.x, p.z, ...alvo)
            if (cam) {
              p.caminho = cam
              p.passo = 1
              p.estado = "andando"
            }
            p.ate = t + acaso(4, 9)
          }
        }
      }

      // in the water: the head over it (the clip's own height measured once the model is in)
      if (l?.agua && p.estado === "no_lugar" && p.carregado) {
        if (b.osso("cabeca", tmp)) {
          const falta = agua.nivel + 0.22 - tmp.y
          p.y += falta * Math.min(1, dt * 3)
        }
      }

      const hqAlvo = SENTADOS.has(p.clipe) ? 0 : (p.quadril ?? 0)
      p.hq = (p.hq ?? hqAlvo) + (hqAlvo - (p.hq ?? hqAlvo)) * Math.min(1, dt * 6)
      // a hop (the Parabéns' "é pique"): half a second up and down over whatever they're doing
      const pulo = p.pulo && t - p.pulo < 0.45 ? Math.sin(((t - p.pulo) / 0.45) * Math.PI) * (p.puloAlto ?? 0.3) : 0
      b.raiz.position.set(p.x, p.y + p.hq + pulo, p.z)
      // all three: whoever measured them on a seat (sentar.js, quintal.js) put the turn back as a quaternion, which
      // reads as (π, y, π) past a quarter turn, and `y` alone over that turned them to face backwards
      b.raiz.rotation.set(0, p.giro, 0)

      // ---------- how much of them to draw ----------
      tmp.set(p.x, p.y + 0.8, p.z)
      const dist = camera.position.distanceTo(tmp)
      esfera.center.copy(tmp)
      const visto = camera.userData.frustum?.intersectsSphere(esfera) ?? true
      p.dist = dist
      p.nivel = !visto ? 0 : dist < 14 ? 2 : 1
      const contorno = p.nivel === 2 && dist < 8
      if (p.cascas && contorno !== p.contorno) {
        for (const c of p.cascas) c.visible = contorno
        p.contorno = contorno
      }
      // far: its picture (impostor.js) in place of the 3D character, its props out of sight
      const longe = p.carregado && p.nivel > 0 && (dist > LONGE || !cheios.has(p)) && forno.mostrar(p, camera, chaveDaFoto(p), () => (b.atualizar(p.relogio, { pronta: true }), gesticular(p, t, dt, true)))
      if (longe && p.estado === "andando") p.impostor.malha.position.y += Math.abs(Math.sin((t + p.t0) * 7)) * 0.05
      if (!longe) forno.esconder(p)
      for (const k of ["copo", "raquete", "taco", "prato"]) if (p[k]) p[k].visible = !longe && p.nivel > 0
      // visible until it's in: vivo.js outlines only the parts it sees visible as it loads
      b.raiz.visible = !p.carregado || (p.nivel > 0 && !longe)
      if (longe) continue
      if (p.nivel === 2 || (p.nivel === 1 && (p.quadro = (p.quadro ?? 0) + 1) % 3 === 0)) {
        // the seated talk while their line is up; standing, the talk clip
        if (p.fala && t < p.fala.ate && p.estado === "no_lugar") {
          if (l.sentado !== undefined && b.tem("sentado_falando")) clipe(p, "sentado_falando")
          else if (l.acao === "em_pe" || l.acao === "beber" || (l.evento && !l.faz)) clipe(p, "conversar")
        } else if (p.fala && t >= p.fala.ate) {
          p.fala = null
          if (p.estado === "no_lugar") clipeDoLugar(p)
        }
        // the plate out in front in one hand, the other to the mouth now and then
        if (p.prato) {
          const s = Math.sin(p.giro), c = Math.cos(p.giro)
          const peito = (b.osso("cabeca", tmp)?.y ?? 1) - 0.3
          p.maoPrato ??= new V()
          p.maoPrato.set(p.x + s * 0.3 - c * 0.12, peito, p.z + c * 0.3 + s * 0.12)
          const k = Math.max(0, Math.sin((t - p.pratoDesde) * 1.6 + p.t0)) ** 3
          p.maoBoca ??= new V()
          p.maoBoca.set(p.x + s * (0.3 - 0.08 * k), peito + 0.04 + 0.2 * k, p.z + c * (0.3 - 0.08 * k))
          b.alcancar({ R: p.maoPrato, L: p.maoBoca })
        }
        b.atualizar(p.relogio)
        gesticular(p, t, p.nivel === 2 ? dt : dt * 3)
      }

      // props follow the hand (drawn upright: a glass, a paddle face to the ball, the cue down at the table)
      if (p.nivel === 2) {
        if (p.copo && b.pegada("R", tmp)) {
          const esq = b.pegada("L", tmp2)
          const mao = esq && tmp2.y > tmp.y + 0.05 ? tmp2 : tmp
          p.copo.position.copy(mao)
        }
        if (p.prato && b.pegada("R", tmp)) {
          p.prato.position.set(tmp.x, tmp.y + 0.03, tmp.z)
          p.prato.rotation.y = p.giro + Math.PI
        }
        if (p.raquete && b.pegada("R", tmp)) {
          p.raquete.position.copy(tmp)
          p.raquete.lookAt(bola.position.x, tmp.y + 0.3, bola.position.z)
        }
        if (p.taco && b.pegada("R", tmp)) {
          p.taco.position.copy(tmp)
          p.taco.lookAt(l.x + Math.sin(l.giro) * 2, 0.4, l.z + Math.cos(l.giro) * 2)
          p.taco.rotateX(Math.PI / 2)
        }
      }
    }
    if (limparEventos) {
      for (let i = lugares.length - 1; i >= 0; i--) if (lugares[i].evento && !lugares[i].quem) lugares.splice(i, 1)
      limparEventos = lugares.some((l) => l.evento)
    }
    jogarPingPong(t)
    // the foosball's rods move while both its players are at it
    if (casa.pebolim) casa.pebolim.jogando = lugares.filter((l) => l.acao === "pebolim").every((l) => l.quem?.estado === "no_lugar")
  }

  return { pessoas, lugares, chegar, sair, falou, atualizar, bola, atrair, mandar, trocar, reunir, dispersar, reunidos, comLugar, pular, puxar, refazer, set palmas(f) { palmas = f }, set compasso(f) { compasso = f }, set canta(f) { canta = f }, set rosto(r) { rosto = r }, set naoAnda(l) { naoAnda = l }, fazerTodos, porChapeu, chapeuNo, tirarChapeus, darPrato, tirarPrato: tirarDaMao("prato"), darCopo, tirarCopo: tirarDaMao("copo"), ceder, cederLogin, devolver, em3D: (n = 16) => (MAX_3D = n) }
}
