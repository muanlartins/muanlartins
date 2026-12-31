// The pizza delivery (festa.html; Luan, 2026-12-14): every Pix brings pizza to the party, with the sender's name.
// Up to R$ 4,99 one box, then one more every R$ 5, ten at most (caixasDe); from R$ 50 a van in place of the motorbike,
// with two delivery guys and ten boxes each. The bike (or the van) comes down the street and stops by the door, the
// delivery guy walks in with the boxes stacked in his arms (the plate over him says whose Pix it is), lays them on
// the kitchen's buffet, the top box of each stack opens, and goes back the way he came; the guests flock to the
// kitchen and come away with a slice. One delivery at a time: the others wait in line.
//
// criarEntrega({ cena, nav, casa, escala, catalogo }) → { pedir({ nome, centavos }), atualizar(t, dt), ativa, fila,
// placas(): what the page labels (the delivery guys and the plate's text), naMesa(): how many boxes are on the buffet }.
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"
import { criarVivo } from "../torcedor3d/vivo.js"
import { receitaPadrao, codigoDe } from "../torcedor3d/receita.js"
import { toon, PAPEL } from "./casa.js"
import { ENTRADA as ENTRADA_VELHA } from "./comodos.js"
import { unificarEsqueleto } from "./otimizar.js"
import { PIZZA } from "./textos.js"

export const caixasDe = (centavos) => Math.max(1, Math.min(10, 1 + Math.floor((centavos ?? 0) / 500)))
export const VAN_DE = 5000

const V = THREE.Vector3
const suave = (x) => x * x * (3 - 2 * x)
const angulo = (a, b, k) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
  if (d < -Math.PI) d += Math.PI * 2
  return a + d * k
}
const VERMELHO = "#c8302b"
const RUA_Z = -7.6 // the vehicle's lane (the Octane is parked on the other side of the door, at x 4.2)
const PARA_X = { moto: 14.2, van: 15.6 }
const CAIXA = { w: 0.42, h: 0.065 }
const MAX_NA_MESA = 20 // past that the oldest are eaten (and any after DURA)

// ---------- the boxes ----------
function texturaTampa() {
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const g = c.getContext("2d")
  g.fillStyle = "#d9b382"
  g.fillRect(0, 0, 256, 256)
  g.fillStyle = VERMELHO
  g.beginPath()
  g.arc(128, 128, 84, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = PAPEL
  g.font = "700 46px 'Space Grotesk', sans-serif"
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText("PIZZA", 128, 132)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
function texturaPizza() {
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const g = c.getContext("2d")
  g.fillStyle = "#d9b382"
  g.fillRect(0, 0, 256, 256)
  g.fillStyle = "#e0a44a"
  g.beginPath()
  g.arc(128, 128, 116, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = "#f2c94c"
  g.beginPath()
  g.arc(128, 128, 100, 0, Math.PI * 2)
  g.fill()
  // pepperoni, the same on every pizza
  let s = 7
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  g.fillStyle = "#b3362c"
  for (let i = 0; i < 11; i++) {
    const a = r() * Math.PI * 2, d = 20 + r() * 66
    g.beginPath()
    g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 11, 0, Math.PI * 2)
    g.fill()
  }
  g.strokeStyle = "rgba(120,60,20,0.55)"
  g.lineWidth = 3
  for (let i = 0; i < 4; i++) {
    g.beginPath()
    g.moveTo(128 + Math.cos((i * Math.PI) / 4) * 100, 128 + Math.sin((i * Math.PI) / 4) * 100)
    g.lineTo(128 - Math.cos((i * Math.PI) / 4) * 100, 128 - Math.sin((i * Math.PI) / 4) * 100)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// a box: its body, and its lid on a hinge at the back (open shows the pizza)
function fabricaDeCaixas() {
  const corpo = new THREE.BoxGeometry(CAIXA.w, CAIXA.h * 0.8, CAIXA.w)
  corpo.translate(0, (CAIXA.h * 0.8) / 2, 0)
  const tampaG = new THREE.BoxGeometry(CAIXA.w, CAIXA.h * 0.2, CAIXA.w)
  tampaG.translate(0, (CAIXA.h * 0.2) / 2, CAIXA.w / 2)
  const papelao = toon("#d9b382")
  const tampaM = [papelao, papelao, new THREE.MeshToonMaterial({ map: texturaTampa() }), papelao, papelao, papelao]
  const dentro = new THREE.Mesh(new THREE.PlaneGeometry(CAIXA.w * 0.94, CAIXA.w * 0.94), new THREE.MeshToonMaterial({ map: texturaPizza() }))
  dentro.rotation.x = -Math.PI / 2
  dentro.position.y = CAIXA.h * 0.8 + 0.002
  return () => {
    const g = new THREE.Group()
    g.add(new THREE.Mesh(corpo, papelao))
    const dobra = new THREE.Group()
    dobra.position.set(0, CAIXA.h * 0.8, -CAIXA.w / 2)
    dobra.add(new THREE.Mesh(tampaG, tampaM))
    g.add(dobra)
    g.userData.tampa = dobra
    g.userData.pizza = dentro.clone()
    g.userData.pizza.visible = false
    g.add(g.userData.pizza)
    return g
  }
}

// ---------- the vehicles, from boxes and cylinders ----------
function roda(r, l) {
  const g = new THREE.Group()
  const pneu = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 18), toon("#1b1f2c"))
  pneu.rotation.z = Math.PI / 2
  const aro = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, l + 0.01, 12), toon("#b9c0cc"))
  aro.rotation.z = Math.PI / 2
  g.add(pneu, aro)
  return g
}
function placaLateral(texto, w, h, fundo, tinta) {
  const c = document.createElement("canvas")
  c.width = 512
  c.height = Math.round((512 * h) / w)
  const g = c.getContext("2d")
  g.fillStyle = fundo
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = tinta
  g.font = `700 ${Math.round(c.height * 0.55)}px 'Space Grotesk', sans-serif`
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText(texto, c.width / 2, c.height / 2 + 4)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }))
}
// the motorbike, facing -x (it comes from the east): its seat's height for the rider
function criarMoto() {
  const g = new THREE.Group()
  const corpo = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.32, 0.34, 3, 0.1), toon(VERMELHO))
  corpo.position.set(0, 0.52, 0)
  const banco = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.1, 0.3, 2, 0.04), toon("#1b1f2c"))
  banco.position.set(0.12, 0.72, 0)
  const garfo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), toon("#b9c0cc"))
  garfo.position.set(-0.5, 0.62, 0)
  garfo.rotation.z = -0.35
  const guidao = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8), toon("#1b1f2c"))
  guidao.rotation.x = Math.PI / 2
  guidao.position.set(-0.62, 0.96, 0)
  const farol = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff5c8" }))
  farol.position.set(-0.68, 0.86, 0)
  const bau = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.42, 0.48, 2, 0.04), toon(VERMELHO))
  bau.position.set(0.55, 0.98, 0)
  for (const s of [-1, 1]) {
    const p = placaLateral("PIZZA", 0.44, 0.16, VERMELHO, PAPEL)
    p.position.set(0.55, 1.0, s * 0.245)
    if (s < 0) p.rotation.y = Math.PI
    g.add(p)
  }
  const r1 = roda(0.26, 0.12), r2 = roda(0.26, 0.12)
  r1.rotation.y = r2.rotation.y = Math.PI / 2
  r1.position.set(-0.55, 0.26, 0)
  r2.position.set(0.5, 0.26, 0)
  g.add(corpo, banco, garfo, guidao, farol, bau, r1, r2)
  g.userData = { rodas: [r1, r2], raio: 0.26, banco: new V(0.12, 0.77, 0), guidao: [new V(-0.6, 0.98, 0.27), new V(-0.6, 0.98, -0.27)] }
  return g
}
function criarVan() {
  const g = new THREE.Group()
  const branco = toon(PAPEL)
  const corpo = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.9, 1.9, 3, 0.18), branco)
  corpo.position.set(0.3, 1.35, 0)
  const capo = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.9, 1.85, 3, 0.16), branco)
  capo.position.set(-2.15, 0.85, 0)
  const vidro = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 1.7), toon("#1b2a55"))
  vidro.position.set(-1.81, 1.75, 0)
  vidro.rotation.z = -0.25
  const faixa = new THREE.Mesh(new THREE.BoxGeometry(4.22, 0.22, 1.92), toon(VERMELHO))
  faixa.position.set(0.3, 0.75, 0)
  g.add(corpo, capo, vidro, faixa)
  for (const s of [-1, 1]) {
    const p = placaLateral("PIZZA", 2.6, 0.8, PAPEL, VERMELHO)
    p.position.set(0.6, 1.55, s * 0.96)
    if (s < 0) p.rotation.y = Math.PI
    g.add(p)
  }
  const rodas = []
  for (const x of [-1.7, 1.5])
    for (const s of [-1, 1]) {
      const r = roda(0.38, 0.24)
      r.rotation.y = Math.PI / 2
      r.position.set(x, 0.38, s * 0.86)
      g.add(r)
      rodas.push(r)
    }
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff5c8" }))
    f.position.set(-2.6, 0.95, s * 0.65)
    g.add(f)
  }
  g.userData = { rodas, raio: 0.38 }
  return g
}

// ---------- the delivery guy: a plain character in the shop's red cap and T-shirt ----------
function receitaDoEntregador(semente, catalogo) {
  const r = receitaPadrao(`entregador|${semente}`, catalogo)
  const tem = (id) => (catalogo?.pecas ?? []).some((p) => p.id === id)
  r.pecas = { ...r.pecas }
  if (tem("camiseta")) r.pecas.cima = { id: "camiseta", cores: [VERMELHO, VERMELHO, PAPEL] }
  if (tem("bone")) r.pecas.chapeu = { id: "bone", cores: [VERMELHO, PAPEL] }
  delete r.pecas.cabelo // under the cap
  return codigoDe(r)
}

export function criarEntrega({ cena, nav, casa, escala, catalogo, aoEntregar = () => {} }) {
  const ENTRADA = casa.entrada ?? ENTRADA_VELHA
  const novaCaixa = fabricaDeCaixas()
  const buffet = casa.pizza // { x, z, y, comp, frente, giro }
  const fila = []
  const naMesa = [] // the boxes laid on the buffet, oldest first
  let ativa = null

  // where the n-th box on the buffet goes: five stacks along it, four high
  const COLUNAS = 5
  function lugarNaMesa(i) {
    const col = i % COLUNAS, alt = Math.floor(i / COLUNAS) % 4
    const ao = -buffet.comp / 2 + CAIXA.w / 2 + (col * (buffet.comp - CAIXA.w)) / (COLUNAS - 1)
    // along the buffet (the old house's ran along z; casa_assada.js gives its axis)
    const [ex, ez] = buffet.eixo ?? [0, 1]
    return new V(buffet.x + (buffet.eixo ? 0 : 0.02) + ex * ao, buffet.y + alt * CAIXA.h, buffet.z + ez * ao)
  }

  function pedir({ nome, centavos }) {
    fila.push({ nome: String(nome || "Anônimo").slice(0, 28), centavos: Number(centavos) || 0 })
  }

  async function comecar(pedido, t) {
    const van = pedido.centavos >= VAN_DE
    const veiculo = van ? criarVan() : criarMoto()
    veiculo.position.set(42, 0, RUA_Z)
    cena.add(veiculo)
    const cat = await catalogo
    const quantos = van ? 2 : 1
    const caixas = van ? 10 : caixasDe(pedido.centavos)
    const entregadores = []
    for (let k = 0; k < quantos; k++) {
      const b = criarVivo(receitaDoEntregador(`${pedido.nome}|${k}`, cat), { escala, cor: VERMELHO, contorno: 0.012 })
      b.acao(van ? "em_pe" : "sentado_quieto", { transicao: 0 })
      b.raiz.visible = false
      cena.add(b.raiz)
      const pilha = new THREE.Group()
      for (let i = 0; i < caixas; i++) {
        const c = novaCaixa()
        c.position.y = i * CAIXA.h
        c.rotation.y = (Math.random() - 0.5) * 0.12
        pilha.add(c)
      }
      pilha.visible = false
      cena.add(pilha)
      entregadores.push({ login: `entregador-${k}`, boneco: b, pilha, x: 0, y: 0, z: 0, giro: -Math.PI / 2, relogio: Math.random() * 3, quadril: 1, carregado: false })
      b.pronto.then((ok) => {
        if (!ok) return
        unificarEsqueleto(b.raiz)
        const y0 = b.raiz.position.y
        b.acao("em_pe", { transicao: 0 })
        b.atualizar(0)
        b.raiz.updateMatrixWorld(true)
        entregadores[k].quadril = y0 - new THREE.Box3().setFromObject(b.raiz, true).min.y
        b.acao(van ? "em_pe" : "sentado_quieto", { transicao: 0 })
        entregadores[k].carregado = true
      })
    }
    ativa = { ...pedido, van, veiculo, entregadores, caixas, fase: "chegando", desde: t, de: 42, para: PARA_X[van ? "van" : "moto"] }
  }

  // the way in: off the street to the door (off the grid), then the grid to the buffet's front
  function caminhoAte(e, k) {
    const porta = nav.maisPerto(ENTRADA.x + 0.4 * k, ENTRADA.z, 6)
    const frente = nav.maisPerto(buffet.frente[0], buffet.frente[1] + (k ? 0.9 : 0) - (ativa.van ? 0.45 : 0), 8)
    const resto = porta && frente ? nav.caminho(...porta, ...frente) : null
    return [[e.x, e.z], [e.x - 0.4, -5.2], ...(resto ?? [porta ?? [ENTRADA.x, ENTRADA.z]])]
  }

  function andar(e, dt, ritmo) {
    const alvo = e.caminho[e.passo]
    if (!alvo) return true
    const dx = alvo[0] - e.x, dz = alvo[1] - e.z
    const d = Math.hypot(dx, dz)
    const passo = (e.boneco.passada("andar") || 1.1) * ritmo * dt
    if (d <= passo) {
      e.x = alvo[0]
      e.z = alvo[1]
      e.passo++
    } else {
      e.x += (dx / d) * passo
      e.z += (dz / d) * passo
    }
    if (d > 0.01) e.giro = angulo(e.giro, Math.atan2(dx, dz), Math.min(1, dt * 8))
    return false
  }

  const frente = new V(), lado = new V(), mao = new V(), mao2 = new V()
  // the stack in his arms: in front of his chest, a hand on each side of its lowest box
  function segurar(e) {
    const b = e.boneco
    const fx = Math.sin(e.giro), fz = Math.cos(e.giro)
    frente.set(fx, 0, fz)
    lado.set(fz, 0, -fx)
    const base = e.y + e.quadril * 0.95
    e.pilha.position.set(e.x + fx * 0.3, base, e.z + fz * 0.3)
    e.pilha.rotation.y = e.giro
    mao.copy(e.pilha.position).addScaledVector(lado, CAIXA.w / 2 + 0.01).add(new V(0, 0.03, 0))
    mao2.copy(e.pilha.position).addScaledVector(lado, -CAIXA.w / 2 - 0.01).add(new V(0, 0.03, 0))
    b.alcancar({ L: mao.clone(), R: mao2.clone() })
  }

  function colocar(e, b) {
    b.raiz.position.set(e.x, e.y + (e.sentado ? 0 : e.quadril), e.z)
    b.raiz.rotation.set(0, e.giro, 0)
  }

  const DURA = 8 * 60 // s on the buffet before they're eaten up
  function atualizar(t, dt) {
    if (naMesa.length && naMesa[0] && t - naMesa[0].userData.em > DURA && ativa?.fase !== "entregando") {
      cena.remove(naMesa.shift())
      naMesa.forEach((c, i) => c?.position.copy(lugarNaMesa(i)))
      abrirTopos()
    }
    if (!ativa) {
      if (fila.length) comecar(fila.shift(), t)
      return
    }
    const a = ativa
    const v = a.veiculo
    const k = t - a.desde
    // the wheels turn with the way
    const girarRodas = (dx) => {
      for (const r of v.userData.rodas) for (const c of r.children) c.rotation.x += dx / v.userData.raio
    }
    if (a.fase === "chegando") {
      const dur = 4.5
      const u = Math.min(1, k / dur)
      const x0 = v.position.x
      v.position.x = a.de + (a.para - a.de) * (1 - (1 - u) ** 2)
      girarRodas(x0 - v.position.x)
      for (const e of a.entregadores) {
        if (a.van) continue
        // on the bike's seat, hands on the handlebar
        e.sentado = true
        e.x = v.position.x + 0.1
        e.z = RUA_Z
        e.y = v.userData.banco.y
        e.giro = -Math.PI / 2
        e.boneco.raiz.visible = e.carregado
        const g = v.userData.guidao
        e.boneco.alcancar({ L: g[1].clone().add(v.position), R: g[0].clone().add(v.position) })
      }
      if (u >= 1 && a.entregadores.every((e) => e.carregado)) {
        a.fase = "descendo"
        a.desde = t
        a.entregadores.forEach((e, i) => {
          e.sentado = false
          e.y = 0
          e.x = v.position.x + (a.van ? 2.6 : 0.2) + i * 0.3
          e.z = RUA_Z + (a.van ? 1.25 + i * 0.5 : 0.75)
          e.giro = 0
          e.boneco.raiz.visible = true
          e.boneco.acao("em_pe", { transicao: 0.3 })
          e.pilha.visible = true
          e.caminho = caminhoAte(e, i)
          e.passo = 1
        })
      }
    } else if (a.fase === "descendo") {
      if (k > (a.van ? 1.2 : 0.7)) {
        a.fase = "indo"
        a.desde = t
        for (const e of a.entregadores) e.boneco.acao("andar", { transicao: 0.25 })
      }
    } else if (a.fase === "indo") {
      let todos = true
      for (const e of a.entregadores) {
        if (e.chegou) continue
        // the second one a little behind
        if (e !== a.entregadores[0] && t - a.desde < 1.2) {
          todos = false
          continue
        }
        if (andar(e, dt, 1.35)) {
          e.chegou = true
          e.boneco.acao("em_pe", { transicao: 0.3 })
        } else todos = false
      }
      if (todos) {
        a.fase = "entregando"
        a.desde = t
        // room on the buffet: the oldest boxes were eaten, the rest close up
        const chegam = a.caixas * a.entregadores.length
        while (naMesa.length && naMesa.length + chegam > MAX_NA_MESA) cena.remove(naMesa.shift())
        naMesa.forEach((c, i) => c.position.copy(lugarNaMesa(i)))
        for (const e of a.entregadores) {
          e.de = e.pilha.position.clone()
          e.primeira = naMesa.length
          for (let i = 0; i < a.caixas; i++) naMesa.push(null) // their places, kept
        }
      }
    } else if (a.fase === "entregando") {
      // turned to the buffet, the stack goes down onto it box by box
      const u = Math.min(1, k / 1.6)
      for (const e of a.entregadores) {
        e.giro = angulo(e.giro, buffet.giro, Math.min(1, dt * 6))
        const caixas = e.pilha.children
        caixas.forEach((c, i) => {
          const destino = lugarNaMesa(e.primeira + i)
          const ui = suave(Math.min(1, Math.max(0, (u * caixas.length - i * 0.6) / 1.2)))
          const origem = e.de.clone().add(new V(0, i * CAIXA.h, 0))
          c.userData.mundo = origem.lerp(destino, ui).add(new V(0, Math.sin(ui * Math.PI) * 0.12, 0))
        })
      }
      if (u >= 1) {
        for (const e of a.entregadores) {
          // the boxes are the buffet's now
          for (const [i, c] of [...e.pilha.children].entries()) {
            e.pilha.remove(c)
            const p = lugarNaMesa(e.primeira + i)
            c.position.copy(p)
            c.rotation.y = -Math.PI / 2 + (Math.random() - 0.5) * 0.15 // the hinge to the wall, the lid opening up against it
            cena.add(c)
            naMesa[e.primeira + i] = c
            c.userData.em = t
          }
          e.pilha.visible = false
          e.boneco.alcancar({})
          e.caminho = [[e.x, e.z], ...(nav.caminho(e.x, e.z, ...(nav.maisPerto(ENTRADA.x, ENTRADA.z, 6) ?? [ENTRADA.x, ENTRADA.z])) ?? []).slice(1), [v.position.x + 0.3, RUA_Z + 0.8]]
          e.passo = 1
          e.boneco.acao("andar", { transicao: 0.3 })
        }
        // the top box of each stack opens
        abrirTopos()
        aoEntregar(a)
        a.fase = "voltando"
        a.desde = t
        a.entregue = t
      }
    } else if (a.fase === "voltando") {
      let todos = true
      for (const e of a.entregadores) {
        if (e.voltou) continue
        if (andar(e, dt, 1.5)) {
          e.voltou = true
          e.boneco.raiz.visible = false
        } else todos = false
      }
      if (todos) {
        a.fase = "partindo"
        a.desde = t
      }
    } else if (a.fase === "partindo") {
      const u = Math.min(1, k / 4)
      const x0 = v.position.x
      v.position.x = a.para - (a.para + 14) * u * u
      girarRodas(x0 - v.position.x)
      if (!a.van) {
        const e = a.entregadores[0]
        e.sentado = true
        e.boneco.raiz.visible = true
        e.boneco.acao("sentado_quieto", { transicao: 0 })
        e.x = v.position.x + 0.1
        e.z = RUA_Z
        e.y = v.userData.banco.y
        e.giro = -Math.PI / 2
        const g = v.userData.guidao
        e.boneco.alcancar({ L: g[1].clone().add(v.position), R: g[0].clone().add(v.position) })
      }
      if (u >= 1) {
        cena.remove(v)
        for (const e of a.entregadores) {
          e.boneco.descartar?.()
          cena.remove(e.boneco.raiz)
          cena.remove(e.pilha)
        }
        ativa = null
        return
      }
    }
    // pose the delivery guys
    for (const e of a.entregadores) {
      const b = e.boneco
      if (!e.carregado) continue
      const andando = (a.fase === "indo" && !e.chegou) || (a.fase === "voltando" && !e.voltou)
      e.relogio += dt * (andando ? (a.fase === "indo" ? 1.35 : 1.5) : 1)
      colocar(e, b)
      if (e.pilha.visible && a.fase !== "entregando") segurar(e)
      if (a.fase === "entregando") {
        // the boxes fly from his arms onto the buffet; his hands follow the lowest still moving
        e.pilha.position.set(0, 0, 0)
        e.pilha.rotation.set(0, 0, 0)
        for (const c of e.pilha.children) if (c.userData.mundo) c.position.copy(c.userData.mundo)
        const frenteMesa = lugarNaMesa(e.primeira).add(new V(-0.15, 0.05, 0))
        b.alcancar({ L: frenteMesa.clone().add(new V(0, 0, 0.22)), R: frenteMesa.clone().add(new V(0, 0, -0.22)) })
      }
      b.atualizar(e.relogio)
    }
  }

  function abrirTopos() {
    const topos = new Map()
    naMesa.forEach((c, i) => c && topos.set(i % COLUNAS, c))
    for (const c of naMesa) if (c) c.userData.aberta = false
    for (const c of topos.values()) c.userData.aberta = true
    for (const c of naMesa) {
      if (!c) continue
      c.userData.tampa.rotation.x = c.userData.aberta ? -1.9 : 0
      c.userData.pizza.visible = c.userData.aberta
    }
  }

  return {
    pedir,
    atualizar,
    get ativa() {
      return ativa
    },
    get fila() {
      return fila.length
    },
    naMesa: () => naMesa.filter(Boolean).length,
    // what the page labels: each delivery guy out of the vehicle, with the plate's text
    placas() {
      if (!ativa || ["chegando", "partindo"].includes(ativa.fase)) return []
      return ativa.entregadores.filter((e) => e.carregado && e.boneco.raiz.visible).map((e) => ({ e, texto: PIZZA.de.replace("{nome}", ativa.nome) }))
    },
  }
}
