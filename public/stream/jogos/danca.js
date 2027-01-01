// The dance battle on the live (Luan, 2026-12-30: "tipo piano tiles… reagindo aos combos como guitar hero enquanto o
// boneco dança lá no palco", "como uma disputa de OSU"): the club (scripts/jogos/blender/pista.py), the two dancers in
// the middle on real captures (scripts/jogos/movimentos.json) locked to the song's beat, and each one's lanes at the
// sides as they play them on their phones. The screen runs DEMORA beats behind the phones, so every note's fate is known by
// the time it crosses the line here.
import { limitar, sorte, um } from "./cena3d.js"
import { criarMusica } from "./danca/musica.js"
import { relogioDe } from "./danca/relogio.js"
import { duracaoDe, JANELA, julgar, musicaDe, nivelDe, notasDe, passoDe, SOBRA, somar } from "./danca/notas.js"
import { emPe } from "../torcedor3d/vivo.js"
import { juntarMovimentos } from "../torcedor3d/kit.js"

export const ESCALA = 1.7
/** In beats, never in ms: the phones and the screen heard together (a dancer with the live open, the test page) stay in time. */
const DEMORA = 2
/** The phones on the test page beside it (infra/sala/local/servidor.mjs): they play the song, so the screen doesn't. */
const AO_LADO = (new URLSearchParams(location.search).get("celulares") ?? "").split(",")
const DJ = "muanlartins"
const MAX_PLATEIA = 24
const CORES = ["#ffd166", "#ff8a7a", "#5fd6ac", "#85a7ff"]
const LADO = ["#ff6fae", "#6f9bff"]
const NAVY = "#001447"
// what each level of the combo dances; the first step is where everyone starts
const DANCAS = [
  ["urso", "remada", "galinha"],
  ["twist", "egipcia", "lambada"],
  ["repolho", "nuca", "mergulho"],
  ["salsa_giro", "repolho", "twist"],
]
// reaching a combo: a number of its own, once
const NUMEROS = { 25: ["pirueta", "chutao"], 50: ["quebrada", "cabeca"], 75: ["pirueta", "chutao"], 100: ["quebrada", "cabeca"] }
const QUEDA = 1.5
const PONTOS = new Intl.NumberFormat("pt-BR")
const el = (tag, classe, texto) => {
  const e = document.createElement(tag)
  if (classe) e.className = classe
  if (texto !== undefined) e.textContent = texto
  return e
}

export async function montar({ c, som, hud, sala, atraso, foto }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const [set, passos] = await Promise.all([
    c.cenario("pista"),
    fetch(new URL("./danca/passos.json", import.meta.url)).then((r) => r.json()),
    juntarMovimentos(new URL("./danca/passos.glb", import.meta.url).href).then(emPe),
  ])
  c.cena.background = new THREE.Color("#070a26")
  const pista = set.de("pista")[0]
  c.sombras({ w: pista.w + 0.6, d: pista.d + 0.6, y: pista.y + 0.02, forca: 0.45, luz: [1.2, 7.5, 3.6], alcance: 6 })
  const tmp = new THREE.Object3D()
  const cor = new THREE.Color()
  const luzDe = (o = {}) => new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, ...o })

  // ---------- the state of the song ----------
  let jogo = null
  let musica = null
  let notas = []
  let total = 0
  const relogio = som && relogioDe(som.ctx)
  let inicio = 0 // the same step on the context's clock
  let zero = 0 // the song's first step, on performance.now()'s clock
  let banda = null
  let mede = null
  const espectro = new Uint8Array(64)
  /** The song's time as this screen plays it (seconds), or a free clock when there's none. */
  const tempo = () => (jogo?.fase === "tocando" ? (banda && relogio.pronto ? relogio.emCtx() - inicio : (performance.now() - zero) / 1000) : null)
  let livre = 0 // beats, off a song: the lobby's groove
  let bpm = 112
  let batida = 0 // the beat now, a real number
  let fogo = 0 // 0–1: how hot the floor is (both dancers' combos)
  let vantagem = 0 // −1 the first's floor … 1 the second's
  const pulso = (b = batida) => Math.exp(-(((b % 1) + 1) % 1) * 5)

  // ---------- the floor of light ----------
  const NX = 16
  const NZ = 9
  const lado = pista.w / NX
  const fundo = pista.d / NZ
  const ladrilhos = new THREE.InstancedMesh(new THREE.PlaneGeometry(lado - 0.045, fundo - 0.045).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false }), NX * NZ)
  for (let i = 0; i < NX * NZ; i++) {
    tmp.position.set(pista.x - pista.w / 2 + ((i % NX) + 0.5) * lado, pista.y + 0.009, pista.z - pista.d / 2 + (Math.floor(i / NX) + 0.5) * fundo)
    tmp.updateMatrix()
    ladrilhos.setMatrixAt(i, tmp.matrix)
    ladrilhos.setColorAt(i, cor.set("#10205f"))
  }
  const base = new THREE.Mesh(new THREE.PlaneGeometry(pista.w, pista.d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#050a26" }))
  base.position.set(pista.x, pista.y + 0.003, pista.z)
  c.cena.add(base, ladrilhos)
  const brasa = new Float32Array(NX * NZ) // what each tile still has of a dancer's hit
  const brasaCor = Array.from({ length: NX * NZ }, () => new THREE.Color())
  const vista = Array.from({ length: NX * NZ }, () => new THREE.Color("#10205f"))
  const LCOR = LADO.map((x) => new THREE.Color(x))
  const LFRACA = LADO.map((x) => new THREE.Color(x).multiplyScalar(0.07))
  const PAPEL = new THREE.Color("#f4f5f7")
  function chao(dt) {
    const b = Math.floor(batida)
    const p = pulso()
    const divisa = (NX / 2 + vantagem * 4.5) | 0
    for (let i = 0; i < NX * NZ; i++) {
      const x = i % NX
      const z = Math.floor(i / NX)
      const de = x < divisa ? 0 : 1
      let k
      if (fogo < 0.25) k = (x + z + b) % 2 ? 0.1 : 0.42 * p + 0.12
      else if (fogo < 0.6) k = (x + z + b * 2) % 4 < 2 ? 0.16 : 0.3 + 0.55 * p
      else {
        // rings going out from each one's feet
        const cx = de ? NX * 0.642 : NX * 0.358
        const d = Math.hypot(x + 0.5 - cx, (z + 0.5 - NZ * 0.63) * 1.1)
        k = 0.12 + 0.9 * Math.max(0, Math.cos((d - batida * 2.2) * 1.3)) ** 3
      }
      cor.copy(LFRACA[de]).lerp(LCOR[de], limitar(k))
      brasa[i] *= Math.exp(-dt * 5)
      if (brasa[i] > 0.02) cor.lerp(brasaCor[i], limitar(brasa[i]))
      vista[i].lerp(cor, 1 - Math.exp(-dt * 16))
      ladrilhos.setColorAt(i, vista[i])
    }
    ladrilhos.instanceColor.needsUpdate = true
  }
  /** A hit lights the lane's column of tiles before the dancer. */
  function acender(k, faixa, forte) {
    const x0 = (k ? NX * 0.642 : NX * 0.358) - 2
    for (let z = 4; z < NZ; z++) {
      const i = z * NX + Math.floor(x0 + faixa)
      brasa[i] = forte ? 1.2 : 0.7
      brasaCor[i].set(CORES[faixa]).lerp(PAPEL, forte ? 0.25 : 0)
    }
  }

  // ---------- the wall of bars ----------
  const mb = set.de("barras")[0]
  const NB = 30
  const NL = 14
  const barras = new THREE.InstancedMesh(new THREE.PlaneGeometry((mb.w / NB) * 0.72, (mb.h / NL) * 0.62), new THREE.MeshBasicMaterial({ toneMapped: false }), NB * NL)
  for (let i = 0; i < NB * NL; i++) {
    tmp.position.set(mb.x - mb.w / 2 + ((i % NB) + 0.5) * (mb.w / NB), mb.y + (Math.floor(i / NB) + 0.5) * (mb.h / NL), mb.z)
    tmp.updateMatrix()
    barras.setMatrixAt(i, tmp.matrix)
    barras.setColorAt(i, cor.set("#0d1744"))
  }
  c.cena.add(barras)
  const nivelB = new Float32Array(NB)
  const APAGADA = new THREE.Color("#121c55")
  function parede(dt) {
    if (mede) mede.getByteFrequencyData(espectro)
    for (let x = 0; x < NB; x++) {
      const m = Math.abs(x - (NB - 1) / 2) / (NB / 2)
      const doSom = mede ? (espectro[Math.floor(2 + (1 - m) * 26)] / 255) ** 1.5 : 0
      const quer = Math.max(doSom, (0.12 + 0.3 * pulso()) * (1 - m * 0.5) * (0.7 + 0.3 * Math.sin(x * 2.1 + batida * 3)))
      nivelB[x] += (quer - nivelB[x]) * (1 - Math.exp(-dt * (quer > nivelB[x] ? 30 : 7)))
      for (let y = 0; y < NL; y++) {
        const acesa = y < nivelB[x] * NL
        cor.copy(acesa ? LCOR[x < NB / 2 ? 0 : 1] : APAGADA)
        if (acesa) cor.lerp(PAPEL, y / NL)
        barras.setColorAt(y * NB + x, cor)
      }
    }
    barras.instanceColor.needsUpdate = true
  }

  // ---------- the mirror ball and its spots ----------
  const mg = set.de("globo")[0]
  const globo = new THREE.Group()
  globo.position.set(mg.x, mg.y, mg.z)
  const R = 0.46
  const espelhos = []
  for (let a = -8; a <= 8; a++) {
    const lat = (a / 8.6) * (Math.PI / 2)
    const n = Math.max(4, Math.round(Math.cos(lat) * 34))
    for (let i = 0; i < n; i++) espelhos.push([lat, (i / n) * Math.PI * 2])
  }
  const vidro = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.078, 0.078), new THREE.MeshBasicMaterial({ toneMapped: false }), espelhos.length)
  const normais = espelhos.map(([lat, lon], i) => {
    const n = V(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon))
    tmp.position.copy(n).multiplyScalar(R)
    tmp.lookAt(n.clone().multiplyScalar(3))
    tmp.updateMatrix()
    vidro.setMatrixAt(i, tmp.matrix)
    return n
  })
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2), new THREE.MeshBasicMaterial({ color: "#5a6796" }))
  haste.position.y = 1.4
  globo.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 24, 16), new THREE.MeshBasicMaterial({ color: "#0c1440" })), vidro, haste)
  c.cena.add(globo)
  const NP = 90
  const pintas = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.17), luzDe({ opacity: 0.5 }), NP)
  pintas.frustumCulled = false
  const raios = Array.from({ length: NP }, () => ({ lat: sorte(-1.2, 0.5), lon: sorte(0, Math.PI * 2), cor: new THREE.Color(um(["#ffffff", "#ffd1e6", "#cfdcff", "#fff0c8"])) }))
  raios.forEach((r, i) => pintas.setColorAt(i, r.cor))
  c.cena.add(pintas)
  const FOCOS = [V(0.5, 0.5, 1).normalize(), V(-0.7, 0.35, 0.8).normalize(), V(0.1, -0.4, 1).normalize()]
  function girarGlobo(dt) {
    globo.rotation.y += dt * (0.35 + fogo * 0.5)
    const g = globo.rotation.y
    const cg = Math.cos(g)
    const sg = Math.sin(g)
    normais.forEach((n, i) => {
      const x = n.x * cg + n.z * sg
      const z = -n.x * sg + n.z * cg
      let b = 0.16 + 0.12 * Math.sin(i * 12.9)
      for (const f of FOCOS) b += Math.max(0, x * f.x + n.y * f.y + z * f.z) ** 24 * 1.5
      cor.setRGB(b * 0.85, b * 0.9, b * 1.15)
      vidro.setColorAt(i, cor)
    })
    vidro.instanceColor.needsUpdate = true
    raios.forEach((r, i) => {
      const a = r.lon + g
      const d = V(Math.cos(r.lat) * Math.sin(a), Math.sin(r.lat), Math.cos(r.lat) * Math.cos(a))
      // where it lands: the floor, or the back wall
      const chaoT = d.y < 0 ? (0.03 - mg.y) / d.y : Infinity
      const paredeT = d.z < 0 ? (-6.42 - mg.z) / d.z : Infinity
      const t = Math.min(chaoT, paredeT)
      if (!(t < 14)) tmp.scale.setScalar(0)
      else {
        tmp.position.set(mg.x + d.x * t, mg.y + d.y * t, mg.z + d.z * t)
        tmp.scale.setScalar(1)
        tmp.rotation.set(chaoT < paredeT ? -Math.PI / 2 : 0, 0, Math.PI / 4)
        if (chaoT < paredeT && Math.abs(tmp.position.x) < pista.w / 2 && Math.abs(tmp.position.z) < pista.d / 2) tmp.position.y = pista.y + 0.03
      }
      tmp.updateMatrix()
      pintas.setMatrixAt(i, tmp.matrix)
    })
    tmp.scale.setScalar(1)
    tmp.rotation.set(0, 0, 0)
    pintas.instanceMatrix.needsUpdate = true
  }

  // ---------- the moving heads ----------
  const ALTO = 7
  const coneG = new THREE.CylinderGeometry(0.1, 0.72, ALTO, 24, 1, true).translate(0, -ALTO / 2, 0)
  {
    const p = coneG.attributes.position
    const a = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) a.fill(limitar(1 + p.getY(i) / ALTO) ** 1.8, i * 3, i * 3 + 3)
    coneG.setAttribute("color", new THREE.BufferAttribute(a, 3))
  }
  const canhoes = set.de("canhao").map((m, i) => {
    const g = new THREE.Group()
    g.position.set(m.x, m.y, m.z)
    const corpo = set.soltos.refletor.clone()
    corpo.position.set(0, 0, 0)
    const feixe = new THREE.Mesh(coneG, luzDe({ vertexColors: true, side: THREE.DoubleSide, opacity: 0.2 }))
    g.add(corpo, feixe)
    c.cena.add(g)
    return { g, feixe, m, i, alvo: V(0, 0, 0) }
  })
  let foco = null // a dancer everything points at
  const PARA_BAIXO = V(0, -1, 0)
  function canhoesVao(dt) {
    for (const k of canhoes) {
      const s = k.m.x < 0 ? 0 : 1
      const quer = foco ? V(foco.pos.x + sorte(-0.05, 0.05), 1.2, foco.pos.z) : V(k.m.x * 0.5 + Math.sin(batida * 0.39 + k.i * 1.7) * 2.6, 0.2, Math.cos(batida * 0.31 + k.i * 2.3) * 1.8 + (k.m.fila ? -0.4 : 0.4))
      k.alvo.lerp(quer, 1 - Math.exp(-dt * 4))
      k.g.quaternion.setFromUnitVectors(PARA_BAIXO, k.alvo.clone().sub(k.g.position).normalize())
      k.feixe.material.color.copy(foco ? PAPEL : LCOR[(s + Math.abs(Math.floor(batida / 4)) * (k.i % 2)) % 2])
      k.feixe.material.opacity = (foco ? (k.m.fila ? 0.05 : 0.025) : 0.07 + fogo * 0.1) * (0.55 + 0.45 * pulso(batida + (k.i % 2) * 0.5))
    }
  }

  // ---------- the people ----------
  const bandaDe = (n) => {
    // a step's loop, on the beat: which moment of the clip the beat now is
    const p = passos[n]
    return ((((batida % p.batidas) + p.batidas) % p.batidas) / p.batidas) * p.dur + p.fase
  }
  /** The clip `n` from here on, held to the beat. */
  function dancar(a, n, { transicao = 0.28, exp = null } = {}) {
    a.passo = n
    a.numero = null
    a.tocar(n, { vel: 0, transicao, exp })
  }
  c.aCada(() => {
    for (const a of c.atores()) if (a.passo && a.clipe === a.passo) a.t = bandaDe(a.passo) % passos[a.passo].dur
  })
  const lugares = set.de("lugar").sort((a, b) => a.fila - b.fila || Math.abs(a.z + 0.4) - Math.abs(b.z + 0.4))
  const ocupado = new Map()
  let animo = "espera" // what the crowd does: espera, danca, festa
  function animar(a, t) {
    const d = animo === "espera" ? 0.35 : animo === "danca" ? 0.8 : 0.25
    if (Math.random() < d) return dancar(a, um(animo === "danca" && fogo > 0.5 ? ["twist", "nuca", "repolho", "urso"] : ["urso", "remada", "urso"]), { transicao: 0.5, exp: um(["sorriso", "grito", "riso2"]) })
    a.passo = null
    a.tocar(animo === "espera" ? um(["em_pe", "trocar_peso", "conversar"]) : um(["vibrar", "alegria", "acenar_alto", "pular_de_alegria"]), { vel: sorte(0.9, 1.1), transicao: 0.4, exp: um(["sorriso", "grito"]) })
    a.vida = t + sorte(3, 8)
  }
  c.aCada((dt, t) => {
    for (const l of ocupado.keys()) {
      const a = c.gente.get(l)?.ator
      if (a?.lugar && t > a.vida && !a.uma) {
        animar(a, t)
        a.vida = t + sorte(4, 9)
      }
    }
  })
  async function chegar(login) {
    const livreL = lugares.find((l) => ![...ocupado.values()].includes(l))
    if (!livreL || ocupado.size >= MAX_PLATEIA) return
    ocupado.set(login, livreL)
    const a = await c.pessoa(login)
    if (!a || !ocupado.has(login)) return void ocupado.delete(login)
    a.lugar = livreL
    a.pos.set(livreL.x, livreL.y, livreL.z)
    a.giro = Math.atan2(-livreL.x, 0.6 - livreL.z)
    a.vida = 0
    a.raiz.visible = true
    c.anima(0.5, (k) => (a.pos.y = livreL.y + (1 - k) * 1.4), { suave: "quica", fica: true })
    som?.pop(ocupado.size)
  }
  const dupla = [null, null] // the two actors
  let nomes = []
  let dj = null
  const md = set.de("dj")[0]
  const naPista = set.de("danca").sort((a, b) => a.i - b.i)
  naPista.forEach((m) => (m.x = Math.sign(m.x) * 1.02)) // close together: the lanes take the screen's sides
  function gente(lista) {
    const quer = new Set(lista.filter((l) => l !== DJ && !nomes.includes(l)))
    for (const l of [...ocupado.keys()])
      if (!quer.has(l)) {
        ocupado.delete(l)
        if (!nomes.includes(l)) c.sair(l)
      }
    for (const l of quer) if (!ocupado.has(l) && !c.gente.has(l)) chegar(l)
  }
  async function porDj() {
    if (dj || nomes.includes(DJ)) return
    const a = await c.pessoa(DJ)
    if (!a || nomes.includes(DJ)) return
    dj = a
    a.pos.set(md.x, md.y + 0.42, md.z)
    a.giro = 0
    a.raiz.visible = true
    dancar(a, "remada", { exp: "confiante" })
  }
  async function escalar(quem) {
    if (nomes.join() === quem.join()) return
    for (const [k, l] of nomes.entries())
      if (!quem.includes(l)) {
        c.sair(l)
        dupla[k] = null
      }
    nomes = [...quem]
    if (quem.includes(DJ)) dj = null
    for (const l of quem) {
      ocupado.delete(l)
      const a = c.gente.get(l)?.ator
      if (a) a.lugar = null
    }
    gente(sala.estado.gente)
    await Promise.all(
      quem.map(async (l, k) => {
        const a = await c.pessoa(l)
        if (!a || nomes[k] !== l) return
        dupla[k] = a
        const m = naPista[k]
        a.lugar = null
        a.pos.set(m.x, m.y, m.z)
        a.giro = k ? -0.22 : 0.22
        a.raiz.visible = true
        a.nivel = 0
        a.parado = false
        a.numero = a.quer = null
        a.rente = false
        c.anima(0.6, (q) => (a.pos.y = m.y + (1 - q) * 1.8), { suave: "quica", fica: true })
        dancar(a, "urso", { exp: "confiante" })
        c.estouro(V(m.x, m.y + 0.05, m.z), { n: 26, forca: 2.2, cima: 1.6, cores: [LADO[k], "#f4f5f7"], k: 0.8 })
      }),
    )
  }

  // ---------- each one's lanes ----------
  const W = 344
  const H = 690
  const pistas = [0, 1].map((k) => {
    const caixa = el("div", `d-pista lado${k}`)
    const cv = document.createElement("canvas")
    cv.width = W
    cv.height = H
    const sobre = el("div", "d-combo")
    caixa.append(cv, sobre)
    hud.append(caixa)
    return { caixa, g: cv.getContext("2d"), sobre, k, vistas: 0, toques: {}, ate: 0, efeitos: [], conta: null, pontos: 0, quente: [0, 0, 0, 0], erros: 0 }
  })
  const corte = (g, x, y, w, h, k) => {
    g.beginPath()
    g.moveTo(x + k, y)
    g.lineTo(x + w, y)
    g.lineTo(x + w, y + h - k)
    g.lineTo(x + w - k, y + h)
    g.lineTo(x, y + h)
    g.lineTo(x, y + k)
    g.closePath()
  }
  function pintarPista(p, t) {
    const { g } = p
    const linha = H - 74
    const lw = W / 4
    const visto = t + (relogio?.quadro ?? 0) // where the song will be when this frame shows
    const y = (q) => linha - ((q - visto) / QUEDA) * linha
    g.clearRect(0, 0, W, H)
    for (let f = 0; f < 4; f++) {
      g.fillStyle = f % 2 ? "rgba(0,14,54,.86)" : "rgba(0,20,71,.86)"
      g.fillRect(f * lw, 0, lw, H)
      if (p.quente[f] > 0.02) {
        const gr = g.createLinearGradient(0, linha, 0, linha - H * 0.55)
        gr.addColorStop(0, CORES[f] + Math.round(limitar(p.quente[f]) * 150).toString(16).padStart(2, "0"))
        gr.addColorStop(1, CORES[f] + "00")
        g.fillStyle = gr
        g.fillRect(f * lw, 0, lw, linha)
      }
    }
    const b1 = 60 / musica.bpm
    for (let b = Math.ceil(t / b1); b * b1 < t + QUEDA; b++) {
      g.fillStyle = b % 4 ? "rgba(244,245,247,.09)" : "rgba(244,245,247,.28)"
      g.fillRect(0, y(b * b1), W, b % 4 ? 1 : 2)
    }
    for (let f = 0; f < 4; f++) {
      g.fillStyle = NAVY
      corte(g, f * lw + 4, linha - 21, lw - 8, 42, 11)
      g.fill()
      g.lineWidth = 3
      g.strokeStyle = CORES[f]
      g.stroke()
    }
    for (let i = Math.max(0, p.vistas - 10); i < notas.length && notas[i].t < t + QUEDA + 0.1; i++) {
      const n = notas[i]
      const x = n.faixa * lw + 6
      const toque = p.toques[i]
      const passou = i < p.vistas
      const presa = passou && toque && n.dur && t < n.t + n.dur && (toque[1] === 0 || t < n.t + n.dur * toque[1])
      if (n.dur) {
        const baixo = presa ? linha : y(n.t)
        const cima = y(n.t + n.dur)
        if (cima < H && baixo > cima && (presa || !passou || !toque)) {
          g.fillStyle = CORES[n.faixa] + (presa ? "e0" : passou ? "33" : "88")
          g.fillRect(x + lw * 0.24, cima, lw - 12 - lw * 0.48, baixo - cima)
        }
        if (presa) p.quente[n.faixa] = 1
      }
      if (passou && toque && !presa) continue
      const yy = presa ? linha : y(n.t)
      if (yy > H + 20) continue
      g.globalAlpha = passou && !presa ? 0.3 : 1
      g.fillStyle = CORES[n.faixa]
      corte(g, x, yy - 15, lw - 12, 30, 9)
      g.fill()
      g.fillStyle = "rgba(255,255,255,.5)"
      g.fillRect(x + 11, yy - 12, lw - 34, 3)
      g.globalAlpha = 1
    }
    const agora = performance.now()
    p.efeitos = p.efeitos.filter((e) => agora - e.em < 600)
    for (const e of p.efeitos) {
      const k = (agora - e.em) / 600
      const x = (e.faixa + 0.5) * lw
      if (e.tipo !== "errou") {
        g.globalAlpha = (1 - k) ** 2
        g.strokeStyle = CORES[e.faixa]
        g.lineWidth = 6 * (1 - k)
        const r = 22 + k * 62
        g.beginPath()
        for (let a = 0; a < 4; a++) g.lineTo(x + Math.cos((a * Math.PI) / 2) * r, linha + Math.sin((a * Math.PI) / 2) * r)
        g.closePath()
        g.stroke()
      }
      g.globalAlpha = 1 - k * k
      g.fillStyle = e.tipo === "perfeito" ? "#ffd166" : e.tipo === "bom" ? "#f4f5f7" : "#ff9c90"
      g.font = '700 21px "Space Grotesk", sans-serif'
      g.textAlign = "center"
      g.fillText({ perfeito: "Perfeito", bom: "Bom", errou: "Errou" }[e.tipo], limitar(x, 46, W - 46), linha - 38 - k * 26)
      g.globalAlpha = 1
    }
  }

  // ---------- the plates and the rest of the page ----------
  const placas = [0, 1].map((k) => {
    const e = el("div", `d-placa cortado lado${k}`)
    const nome = el("span", "n")
    const pontos = el("span", "p", "0")
    e.append(nome, pontos)
    return { e, nome, pontos }
  })
  const rodape = el("div", "d-rodape")
  rodape.append(...placas.map((p) => p.e))
  const topo = el("div", "d-topo cortado")
  const tTexto = el("p", "")
  const tVotos = el("p", "v")
  const tempoEl = el("i", "")
  topo.append(tTexto, tVotos, tempoEl)
  const grande = el("div", "d-grande")
  const chamada = el("div", "q-chamada cortado")
  const final = el("div", "d-final")
  hud.append(topo, rodape, grande, chamada, final)
  const mostrar = (e, sim) => e.classList.toggle("vai", sim)
  function limpar() {
    for (const e of [topo, rodape, chamada, final, ...pistas.map((p) => p.caixa)]) mostrar(e, false)
    grande.textContent = ""
  }
  function gritar(texto, classe = "") {
    grande.className = `d-grande ${classe}`
    grande.textContent = texto
    grande.getAnimations().forEach((a) => a.cancel())
    grande.animate([{ opacity: 0, transform: "scale(1.7)" }, { opacity: 1, transform: "none", offset: 0.22 }, { opacity: 1, offset: 0.72 }, { opacity: 0, transform: "scale(0.94)" }], { duration: 950, fill: "both", easing: "cubic-bezier(.2,.8,.2,1)" })
  }
  function convidar(titulo) {
    chamada.replaceChildren(el("p", "t", titulo), Object.assign(new Image(), { src: "jogos/qr.svg", alt: "" }), el("p", "e", "muanlartins.com.br/jogar"))
    mostrar(chamada, true)
  }

  // ---------- the shots ----------
  const LARGA = [[0, 1.8, 5.55], [0, 1.2, 0], 33]
  const CONVITE = [[-0.75, 1.85, 5.9], [-0.75, 1.2, 0], 33] // the invitation takes the left
  function filmar(nome, k = 0, dur = 2) {
    const s = k ? 1 : -1
    const planos = {
      larga: LARGA,
      convite: CONVITE,
      baixa: [[s * 0.8, 0.75, 5.1], [0, 1.3, 0], 35],
      alta: [[s * 0.5, 2.9, 5.3], [0, 0.98, 0.1], 34],
      um: [[s * 0.75, 1.5, 4.7], [s * 0.95, 1.25, 0.5], 33],
      dj: [[0.9, 2.6, 2.6], [0, 2.2, -3.4], 34],
    }
    const p = planos[nome]
    if (!dur) return c.corte(...p)
    c.desliza(...p, dur)
  }

  // ---------- the song on the air ----------
  let plano = -1
  let numeroAte = -1
  function levantar(k, combo) {
    const a = dupla[k]
    const nv = nivelDe(combo)
    if (!a) return
    a.nivel = nv
    som?.passa(0.25)
    c.treme(0.4 + nv * 0.2)
    c.confete({ x: a.pos.x, y: a.pos.y + 2.4, w: 1.8, d: 1, n: 40 + nv * 50, cores: [LADO[k], "#ffd166", "#f4f5f7"] })
    c.estouro(V(a.pos.x, a.pos.y + 0.05, a.pos.z), { n: 30, forca: 3, cima: 2, cores: [LADO[k], "#ffd166"], k: 0.8 })
    if (nv >= 2) som?.rugido(2.2, 0.35)
    a.quer = NUMEROS[combo] ? um(NUMEROS[combo]) : null
    pistas[k].sobre.getAnimations().forEach((x) => x.cancel())
    pistas[k].sobre.animate([{ transform: "scale(1.9)" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" })
    if (a.quer && performance.now() > numeroAte) {
      numeroAte = performance.now() + 6000
      foco = a
      filmar("um", k, 0.7)
      c.espera(5).then(() => {
        foco = null
        plano = -1
      })
    }
  }
  /** At each new beat: what the dancers do next. */
  function noTempo(b) {
    for (const [k, a] of dupla.entries()) {
      if (!a) continue
      const p = pistas[k]
      const cansou = p.erros >= 4
      if (a.numero) {
        if (b < a.numero.fim) continue
        a.numero = null
        a.rente = false
        dancar(a, um(DANCAS[a.nivel ?? 0]), { transicao: 0.35 })
      }
      if (a.quer && b % 2 === 0) {
        const n = a.quer
        a.quer = null
        const dur = passos[n].dur
        const batidas = Math.max(4, Math.round((dur * musica.bpm) / 60 / 2) * 2)
        a.passo = null
        a.rente = n === "cabeca" || n === "quebrada"
        a.numero = { nome: n, fim: b + batidas }
        a.tocar(n, { uma: true, vel: dur / ((batidas * 60) / musica.bpm), transicao: 0.2, exp: "grito" })
        continue
      }
      if (cansou && !a.parado) {
        a.parado = true
        a.passo = null
        a.tocar(um(["inconformado", "nao"]), { transicao: 0.25, exp: "triste" })
      } else if (!cansou && a.parado) {
        a.parado = false
        dancar(a, um(DANCAS[0]), { exp: "confiante" })
      } else if (!cansou && b % 8 === 0) {
        const opcoes = DANCAS[a.nivel ?? 0].filter((n) => n !== a.passo && n !== dupla[1 - k]?.passo)
        dancar(a, um(opcoes.length ? opcoes : DANCAS[a.nivel ?? 0]), { exp: ["confiante", "sorriso", "grito", "riso"][a.nivel ?? 0] })
      }
    }
    // the operator: a new shot every four bars, unless a number has it
    const seg = Math.floor(b / 16)
    if (b >= 0 && seg !== plano && !foco) {
      plano = seg
      filmar(["larga", "baixa", "larga", "alta"][seg % 4], Math.floor(seg / 2) % 2, seg ? 3.2 : 1.4)
    }
  }
  let ultimaBatida = -99
  function tocando(dt) {
    const t = tempo()
    if (t === null) return
    if (t < 0) {
      const n = Math.ceil(-t)
      if (n <= 3 && tocando.n !== n) {
        tocando.n = n
        gritar(String(n), "conta")
        som?.tique(true)
      }
    } else if (tocando.n !== 0) {
      tocando.n = 0
      gritar("Dança!", "vai-la")
      som?.rugido(2.5, 0.4)
      animo = "danca"
    }
    for (const p of pistas) {
      for (let f = 0; f < 4; f++) p.quente[f] *= Math.exp(-dt * 7)
      let mudou = false
      // a note is shown once it's known: tapped at its own moment, or gone by (a phone that vanished: after 2.5 s)
      while (p.vistas < notas.length) {
        const n = notas[p.vistas]
        const toque = p.toques[p.vistas]
        if (toque ? t < n.t + toque[0] / 1000 : t < n.t + JANELA / 1000 || (p.ate <= p.vistas && t < n.t + 2.5)) break
        const tipo = toque ? julgar(toque[0]) : null
        const i = p.vistas++
        mudou = true
        p.efeitos.push({ faixa: n.faixa, em: performance.now(), tipo: tipo ?? "errou" })
        const a = dupla[p.k]
        if (tipo) {
          p.quente[n.faixa] = 1
          acender(p.k, n.faixa, tipo === "perfeito")
          if (pistas[1 - p.k].leu !== i) banda?.lead(i, true)
          p.leu = i
          p.erros = 0
        } else {
          p.erros++
          // a stumble: the body gives, the dance goes on
          if (a && !a.numero) {
            c.anima(0.5, (_, q) => (a.raiz.rotation.z = Math.sin(q * Math.PI * 2) * 0.13 * (1 - q)), { suave: "linear", fica: true })
            if (p.erros === 1) {
              a.cara("grito2")
              c.espera(0.8, { fica: true }).then(() => !a.parado && a.cara("confiante"))
            }
          }
          if (p.conta?.combo >= 10) som?.oh(0.5)
        }
        p.conta = somar(musica, p.toques, p.vistas)
        const nv = nivelDe(p.conta.combo)
        if (tipo && (p.conta.combo === 10 || NUMEROS[p.conta.combo])) levantar(p.k, p.conta.combo)
        if (a && !tipo) a.nivel = nv
      }
      if (mudou || (p.conta && p.vistas)) p.conta = mudou ? p.conta : p.conta
      p.pontos += ((p.conta?.pontos ?? 0) - p.pontos) * (1 - Math.exp(-dt * 10))
      placas[p.k].pontos.textContent = PONTOS.format(Math.round(p.pontos))
      const combo = p.conta?.combo ?? 0
      const txt = combo >= 5 ? `${combo}×` : ""
      if (p.sobre.textContent !== txt) p.sobre.textContent = txt
      p.sobre.dataset.nivel = nivelDe(combo)
      pintarPista(p, t)
    }
    const [x, y] = pistas.map((p) => p.pontos)
    vantagem += ((x + y > 500 ? (x - y) / Math.max(4000, x + y) : 0) * 1.6 - vantagem) * (1 - Math.exp(-dt * 2))
    vantagem = limitar(vantagem, -1, 1)
    placas.forEach((p, k) => p.e.classList.toggle("frente", Math.abs(x - y) > 200 && (k ? y > x : x > y)))
    const quente = pistas.reduce((s, p) => s + Math.min(1, (p.conta?.combo ?? 0) / 50), 0) / 2
    fogo += (quente - fogo) * (1 - Math.exp(-dt * 1.5))
    tempoEl.style.transform = `scaleX(${limitar(t / total)})`
    if (t > total && !tocando.fim) {
      tocando.fim = true
      encerrarMusica()
    }
  }
  function encerrarMusica() {
    for (const p of pistas) mostrar(p.caixa, false)
    c.fase()
    foco = null
    filmar("larga", 0, 1.6)
    tTexto.textContent = "Últimos votos: quem dançou melhor?"
    som?.aplauso(6, 0.8)
    som?.rugido(3, 0.5)
    animo = "festa"
    for (const a of c.atores()) a.vida = 0
    dupla.forEach((a) => {
      if (!a) return
      a.passo = a.numero = null
      a.rente = false
      a.tocar("reverencia", { uma: true, depois: () => a.tocar("em_pe", { transicao: 0.4 }), exp: "sorriso" })
    })
    c.confete({ y: 4.2, w: 7, d: 3, n: 160 })
  }
  c.aCada((dt) => {
    const t = tempo()
    if (t !== null && musica) batida = t / (passoDe(musica) * 4)
    else {
      livre += (dt * bpm) / 60
      batida = livre
    }
    const b = Math.floor(batida)
    if (b !== ultimaBatida) {
      ultimaBatida = b
      if (t !== null && t < total) noTempo(b)
    }
    tocando(dt)
    chao(dt)
    parede(dt)
    girarGlobo(dt)
    canhoesVao(dt)
  })

  // ---------- the lobby's groove ----------
  const FUNDO = [45, 45, 48, 43]
  const groove = (p, t, s, em) => {
    const b = p % 16
    const r = FUNDO[Math.floor(p / 16) % 4]
    if (b % 4 === 0) som.bumbo(t, em, 0.5)
    if (b === 4 || b === 12) som.caixa(t, em, 0.13)
    if (b % 4 === 2) som.prato(t, em, 0.07, 0.09)
    if (b % 2 === 0) som.tom(som.nota(r - 12 + (b % 4 === 2 ? 12 : 0)), t, s * 1.7, { tipo: "sawtooth", ganho: 0.15, corte: 480, em })
    if (b === 3 || b === 6 || b === 11) for (const n of [12, 15, 19]) som.tom(som.nota(r + n), t, s * 1.3, { tipo: "sawtooth", ganho: 0.035, corte: 2400, em, eco: 0.2 })
  }
  function fundo_(ganho = 0.45) {
    bpm = 112
    som?.laco("danca", { bpm, batida: groove, ganho })
  }
  function pararBanda(some) {
    banda?.parar(some)
    banda = null
  }

  // ---------- the phases ----------
  const PRONTO = ["Pronto", "Chamando…"]
  function prontos(j) {
    j.lutadores.forEach((l, k) => {
      placas[k].nome.textContent = l
      placas[k].pontos.textContent = j.fase === "chamada" ? PRONTO[j.prontos[k] ? 0 : 1] : PONTOS.format(Math.round(pistas[k].pontos))
      placas[k].e.classList.toggle("pronto", j.fase === "chamada" && j.prontos[k])
    })
  }
  let fecho = 0
  const FASES = {
    chamada(j) {
      pararBanda(0.4)
      limpar()
      animo = "espera"
      fogo = vantagem = 0
      escalar(j.lutadores)
      porDj()
      convidar("Batalha de dança! Entra pra votar")
      mostrar(rodape, true)
      prontos(j)
      filmar("dj", 0, 0)
      filmar("convite", 0, 3)
      fundo_()
    },
    async tocando(j) {
      limpar()
      escalar(j.lutadores)
      porDj()
      som?.pararLaco(0.6)
      musica = musicaDe(j.id)
      notas = notasDe(musica)
      total = duracaoDe(musica)
      zero = j.fecha - SOBRA - total * 1000 + (DEMORA * 60000) / musica.bpm
      tocando.n = null
      tocando.fim = false
      plano = -1
      foco = null
      fogo = vantagem = 0
      for (const p of pistas) Object.assign(p, { vistas: 0, toques: j.toques[p.k].toques, ate: j.toques[p.k].ate, efeitos: [], conta: null, pontos: 0, erros: 0 })
      const t = (performance.now() - zero) / 1000
      // a page reloaded in the middle: what already went by counts, without its fireworks
      for (const p of pistas) {
        while (p.vistas < notas.length && notas[p.vistas].t < t - 0.2) p.vistas++
        p.conta = somar(musica, p.toques, p.vistas)
        p.pontos = p.conta.pontos
      }
      if (som && t < total) {
        pararBanda(0.1)
        if (!mede) {
          mede = som.ctx.createAnalyser()
          mede.fftSize = 128
          mede.smoothingTimeConstant = 0.6
          mede.connect(som.musica)
        }
        inicio = relogio.pronto ? relogio.emCtx(zero) : som.ctx.currentTime + (zero - performance.now()) / 1000
        banda = criarMusica({ ctx: som.ctx, destino: mede, musica, inicio, melodia: 0.75, volume: j.lutadores.some((l) => AO_LADO.includes(l)) ? 0 : 1 })
      }
      for (const p of pistas) mostrar(p.caixa, t < total)
      mostrar(rodape, true)
      mostrar(topo, true)
      tTexto.textContent = "Vota no seu favorito: muanlartins.com.br/jogar"
      prontos(j)
      filmar("dj", 0, 0)
      filmar("larga", 0, 2.6)
      clearTimeout(fecho)
      // the last notes and votes are on their way
      fecho = setTimeout(() => sala.acao("fechar"), Math.max(0, j.fecha - performance.now() + 700))
    },
    async revelada(j) {
      pararBanda(0.5)
      limpar()
      escalar(j.lutadores)
      const r = j.resultado
      animo = "espera"
      for (const a of c.atores()) a.vida = 0
      filmar("larga", 0, 1)
      final.replaceChildren(...j.lutadores.map((l, k) => cartao(l, r.placar[k], r.votos[k], k)))
      mostrar(final, true)
      dupla.forEach((a) => a && ((a.passo = null), a.tocar("trocar_peso", { exp: "neutro" })))
      const seg = som?.rufo(2.6) ?? 2.6
      const [ca, cb] = [...final.children]
      const alto = Math.max(1, r.placar[0].pontos, r.placar[1].pontos)
      await c.anima(seg, (k) => {
        ;[ca, cb].forEach((e, i) => {
          const v = r.placar[i].pontos * Math.min(1, k * 1.02)
          e.querySelector(".p").textContent = PONTOS.format(Math.round(v))
          e.querySelector(".b i").style.transform = `scaleX(${v / alto})`
        })
        foco = dupla[Math.floor(k * 9) % 2]
      }, { suave: "sai" })
      ;[ca, cb].forEach((e, i) => (e.querySelector(".p").textContent = PONTOS.format(r.placar[i].pontos)))
      vencer(j)
      await c.espera(6 + atraso)
      sala.acao("mostrar")
    },
    fim(j) {
      if (!final.children.length) FASES.refazer(j)
      vencer(j, true)
      const conta = j.resultado.vencedor
      c.espera(2.6).then(() => foto?.({ gente: j.lutadores.map((login, k) => ({ a: dupla[k], login, lugar: conta === null || conta === k ? 1 : 2 })) }))
      // the party over, the phones go back to waiting for the next call
      clearTimeout(fecho)
      fecho = setTimeout(() => sala.acao("encerrar"), 14000)
    },
    refazer(j) {
      limpar()
      escalar(j.lutadores)
      final.replaceChildren(...j.lutadores.map((l, k) => cartao(l, j.resultado.placar[k], j.resultado.votos[k], k)))
      mostrar(final, true)
    },
  }
  function cartao(login, p, votos, k) {
    const e = el("div", `d-cartao cortado lado${k}`)
    const b = el("div", "b")
    b.append(el("i"))
    e.append(el("p", "n", login), el("p", "p", PONTOS.format(p.pontos)), b, el("p", "d", `${p.perfeito + p.bom} de ${p.notas} notas · maior combo: ${p.maior}`), el("p", "v", `${votos} ${votos === 1 ? "voto" : "votos"} do público`))
    return e
  }
  let vencido = ""
  function vencer(j, denovo = false) {
    const r = j.resultado
    const v = r.vencedor
    for (const [k, e] of [...final.children].entries()) {
      e.classList.toggle("ganhou", v === k)
      e.classList.toggle("perdeu", v !== null && v !== k)
      if (r.favorito === k && !e.querySelector(".f")) e.append(el("p", "f", "Favorito do público"))
    }
    if (vencido === j.id && denovo) return
    vencido = j.id
    animo = "festa"
    for (const a of c.atores()) if (a.lugar) a.vida = c.relogio.t + sorte(0, 0.5)
    if (v === null) {
      foco = null
      gritar("Empate!")
      som?.aplauso(5, 0.8)
      dupla.forEach((a) => a && dancar(a, "urso", { exp: "sorriso" }))
      return
    }
    const a = dupla[v]
    const o = dupla[1 - v]
    foco = a
    gritar(`${j.lutadores[v]} ganhou!`, "ganhou")
    som?.fanfarra()
    som?.delirio(8, 0.6)
    c.treme(0.7)
    if (!a) return
    fogo = 1
    vantagem = v ? -1 : 1
    const s = v ? 1 : -1
    c.desliza([s * 0.1, 1.6, 5.5], [s * 0.14, 1.0, 0.4], 34, 1.4)
    for (let i = 0; i < 4; i++) c.espera(i * 1.1).then(() => c.confete({ x: a.pos.x, y: 4.2, w: 4, d: 2, n: 110 }))
    a.passo = null
    a.tocar("pular_de_alegria", { uma: true, depois: () => dancar(a, um(["twist", "nuca", "repolho"]), { exp: "riso" }), exp: "grito" })
    if (o) {
      o.passo = null
      o.tocar("inconformado", { uma: true, exp: "triste", depois: () => o.tocar("em_pe", { exp: "sorriso" }) })
    }
    fundo_(0.6)
  }

  let visto = ""
  return {
    mudou(j) {
      jogo = j
      const agora = `${j.id}:${j.rodada}:${j.fase}`
      if (j.fase === "tocando") {
        for (const p of pistas) {
          p.toques = j.toques[p.k].toques
          p.ate = j.toques[p.k].ate
        }
        tVotos.textContent = j.votos ? `${j.votos} ${j.votos === 1 ? "voto" : "votos"}` : ""
      }
      if (agora === visto) return void (j.fase === "chamada" && prontos(j))
      visto = agora
      c.fase()
      foco = null
      FASES[j.fase]?.(j)
    },
    gente,
    /** The room open with no game: the floor waiting. */
    vazio() {
      visto = ""
      jogo = null
      c.fase()
      clearTimeout(fecho)
      pararBanda(0.4)
      limpar()
      foco = null
      fogo = vantagem = 0
      animo = "espera"
      escalar([])
      porDj()
      convidar("Entra pra jogar")
      c.corte(...CONVITE)
      fundo_()
    },
    apresentador: () => dj,
    descartar() {
      clearTimeout(fecho)
      pararBanda(0.2)
      som?.pararLaco()
      hud.replaceChildren()
    },
  }
}
