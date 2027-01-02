// Último de Pé's biscuit on the live: a kitchen table as big as a square (scripts/jogos/blender/cozinha.py), everybody at a
// wooden easel with a biscuit wider than their head, cutting with a needle as their phones do it. The cut is drawn where
// the needle really is; a crack runs across the biscuit as it happens; broken, it falls in pieces, and the trapdoor does
// the rest when the trial is settled.
import { limitar, sorte, um } from "../cena3d.js"
import { el, mostrar } from "../tela.js"
import { criarAlcapoes } from "./alcapao.js"
import { contorno, PONTOS, trinca } from "./formas.js"

const TELA = 384
// TODO(Luan): rascunho
const NOMES = { estrela: "Estrela", coracao: "Coração", gato: "Gato", raio: "Raio" }

export function criarBiscoito(R, set) {
  const { c, som, sons, etiquetas, gritar, ator, corrida, plateia, V } = R
  const { THREE } = c
  const alcapoes = criarAlcapoes({ c, cores: { folha: "#b27a45", borda: "#6b3f1c" } })
  const marca = set.de("biscoito")[0]
  const molde = set.soltos.cavalete
  const mesas = new Map() // login → its easel, biscuit and needle
  const disco = new THREE.CylinderGeometry(marca.r, marca.r, 0.04, 56).rotateX(Math.PI / 2)
  const tampa = new THREE.CircleGeometry(marca.r, 56).translate(0, 0, 0.021)
  const lado = new THREE.MeshBasicMaterial({ color: "#a8641c" })
  const cabo = new THREE.MeshBasicMaterial({ color: "#1f49d8" })
  const ferro = new THREE.MeshBasicMaterial({ color: "#eef1f7" })
  const geoFerro = new THREE.CylinderGeometry(0.011, 0.003, 0.17, 8).translate(0, 0.085, 0)
  const geoCabo = new THREE.CylinderGeometry(0.026, 0.02, 0.17, 12).translate(0, 0.25, 0)
  const q = (v) => TELA / 2 + (v * TELA) / 2

  // ---------- the biscuit's face, drawn ----------
  function massa(g) {
    const m = g.createRadialGradient(q(-0.3), q(-0.35), 10, q(0), q(0), TELA / 2)
    m.addColorStop(0, "#e59a34")
    m.addColorStop(0.86, "#d98a28")
    m.addColorStop(0.9, "#b9691a")
    m.addColorStop(1, "#c97c22")
    g.fillStyle = m
    g.fillRect(0, 0, TELA, TELA)
    // hardened sugar: bubbles, each a dark ring with a glint, and a long shine across
    for (let i = 0; i < 90; i++) {
      const r = Math.sqrt(((i * 7919) % 97) / 97) * 0.93
      const [x, y, k] = [q(Math.cos(i * 2.4) * r), q(Math.sin(i * 2.4) * r), 1 + ((i * 31) % 7) * 0.45]
      g.fillStyle = "rgb(140 72 10 / .28)"
      g.beginPath()
      g.arc(x, y, k, 0, 7)
      g.fill()
      g.fillStyle = "rgb(255 226 160 / .4)"
      g.beginPath()
      g.arc(x - k * 0.3, y - k * 0.3, k * 0.4, 0, 7)
      g.fill()
    }
    g.strokeStyle = "rgb(255 232 176 / .32)"
    g.lineCap = "round"
    g.lineWidth = TELA * 0.035
    g.beginPath()
    g.arc(TELA / 2, TELA / 2, TELA * 0.4, Math.PI * 1.08, Math.PI * 1.42)
    g.stroke()
  }
  const linha = (g, l, fecha) => {
    g.beginPath()
    l.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](q(x), q(y)))
    if (fecha) g.closePath()
    g.stroke()
  }
  function pintar(m) {
    const { g, pontos, feito } = m
    massa(g)
    g.lineJoin = g.lineCap = "round"
    g.strokeStyle = "rgb(122 66 12 / .7)"
    g.lineWidth = TELA * 0.05
    linha(g, pontos, true)
    g.strokeStyle = m.pronto ? "#14308f" : "#2e1503"
    g.lineWidth = TELA * 0.034
    for (let i = 0; i < PONTOS; i++) if (feito[i]) linha(g, [pontos[i], pontos[(i + 1) % PONTOS]])
    for (let k = 0; k < m.trincas; k++) {
      const l = trinca(...pontos[(k * 83 + m.semente) % PONTOS], k + 1)
      g.strokeStyle = "#2e1503"
      g.lineWidth = TELA * 0.022
      linha(g, l)
      g.strokeStyle = "rgb(255 240 200 / .8)"
      g.lineWidth = TELA * 0.006
      linha(g, l.map(([x, y]) => [x + 0.016, y + 0.016]))
    }
    m.mapa.needsUpdate = true
  }
  /** What's cut, up to `k` of it: along from where they were, or anywhere, for a page that came late. */
  function cortar(m, onde, k) {
    const i = onde === null ? m.ultimo : Math.floor(onde * PONTOS) % PONTOS
    if (onde !== null && m.ultimo !== null) {
      const d = ((i - m.ultimo + PONTOS * 1.5) % PONTOS) - PONTOS / 2
      if (Math.abs(d) < 46) for (let s = 0; s <= Math.abs(d); s++) m.feito[(m.ultimo + Math.sign(d) * s + PONTOS) % PONTOS] = 1
    }
    m.ultimo = i ?? 0
    const falta = Math.floor(k * PONTOS) - m.feito.reduce((a, x) => a + x, 0)
    for (let s = 0, n = falta; n > 0 && s < PONTOS; s++) {
      const a = (m.ultimo + (s % 2 ? 1 : -1) * ((s + 1) >> 1) + PONTOS) % PONTOS
      if (!m.feito[a]) (m.feito[a] = 1), n--
    }
    m.corte = k
    pintar(m)
  }

  function mesa(r, forma) {
    const grupo = new THREE.Group()
    const cavalete = new THREE.Mesh(molde.geometry, molde.material)
    cavalete.castShadow = true
    const tela = document.createElement("canvas")
    tela.width = tela.height = TELA
    const mapa = new THREE.CanvasTexture(tela)
    mapa.colorSpace = THREE.SRGBColorSpace
    mapa.anisotropy = 4
    const placa = new THREE.Group()
    placa.position.set(marca.x, marca.y, marca.z)
    placa.rotation.x = marca.rx
    placa.add(new THREE.Mesh(disco, lado), new THREE.Mesh(tampa, new THREE.MeshBasicMaterial({ map: mapa })))
    const agulha = new THREE.Group()
    agulha.add(new THREE.Mesh(geoFerro, ferro), new THREE.Mesh(geoCabo, cabo))
    grupo.add(cavalete, placa)
    c.cena.add(grupo, agulha)
    const m = { grupo, placa, agulha, mapa, g: tela.getContext("2d"), forma, pontos: contorno(forma), feito: new Uint8Array(PONTOS), ultimo: null, corte: 0, trincas: 0, semente: (r.p.numero * 17) % PONTOS, ponta: V(0, 0, 0), onde: 0, mao: 0, corta: false, pronto: false, quebrado: false }
    mesas.set(r.p.login, m)
    atualizar(r, m)
    pintar(m)
    return m
  }
  function tirarMesa(login) {
    const m = mesas.get(login)
    if (!m) return
    mesas.delete(login)
    m.grupo.removeFromParent()
    m.agulha.removeFromParent()
    m.cacos?.forEach((x) => (x.malha.removeFromParent(), x.malha.geometry.dispose()))
    m.placa.children[1].material.dispose()
    m.mapa.dispose()
  }
  /** What the room knows of it, which is less often than the needle goes. */
  function atualizar(r, m) {
    const { p } = r
    let mudou = false
    if (p.corte > m.corte) cortar(m, null, p.corte)
    if (p.trincas > m.trincas) (m.trincas = p.trincas), (mudou = true)
    const pronto = p.tempo !== null && p.tempo !== undefined
    if (pronto && !m.pronto) (m.pronto = true), m.feito.fill(1), (mudou = true)
    if (mudou) pintar(m)
    return mudou
  }

  // ---------- where everybody is ----------
  function lugares(n) {
    const filas = n <= 5 ? 1 : n <= 12 ? 2 : n <= 18 ? 3 : 4
    const cols = Math.ceil(n / filas)
    const vao = cols > 4 ? 1.24 : 1.5
    return Array.from({ length: n }, (_, i) => {
      const f = Math.floor(i / cols)
      const nesta = Math.min(cols, n - f * cols)
      // (each row in the gaps of the one before)
      const meio = f % 2 && nesta === cols ? 0.25 : f && nesta === cols ? -0.25 : 0
      return V(((i % cols) - (nesta - 1) / 2 + (filas > 1 ? (f ? meio : nesta === cols ? -0.25 : 0) : 0)) * vao, 0, 2.3 - f * (filas > 3 ? 1.5 : 1.85))
    })
  }
  let quantos = 0
  function montar(j) {
    const lista = [...corrida.values()].filter((r) => R.esta(r))
    quantos = lista.length
    const onde = lugares(quantos)
    lista.forEach((r, i) => (r.lugar = onde[i]))
    for (const r of lista) r.a && entrar(r, r.a, j)
  }
  function entrar(r, a) {
    if (!r.lugar) r.lugar = V((quantos / 2 + 0.5) * 1.3, 0, 2.3)
    const forma = R.jogo().formas?.[r.p.login]
    a.onde = "cozinha"
    a.solto = false
    a.raiz.visible = true
    a.pos.copy(atras(r, a))
    a.giro = 0
    a.olha(null)
    a.cara("neutro").tocar("em_pe", { de: sorte(0, 2) })
    R.numerar(a, r.p.numero)
    if (!forma) return
    const m = mesas.get(r.p.login) ?? mesa(r, forma)
    m.grupo.position.copy(r.lugar)
    m.grupo.scale.setScalar(porte(a))
    a.antes = (dt, t) => trabalhar(r, a, m, dt, t)
    etiquetas.por(a, r.p.login, { classe: quantos > 8 ? "miuda" : "" })
  }
  /** A short one gets a small stand; everybody is behind theirs, not in it. */
  const porte = (a) => limitar(a.altura / 1.15, 0.66, 1)
  const atras = (r, a) => V(r.lugar.x, 0, r.lugar.z - 0.94 * porte(a))
  const E = V(0, 0, 0)
  const D = V(0, 0, 0)
  const alvo = V(0, 0, 0)
  const P = V(0, 0, 0)
  const CIMA = V(0, 1, 0)
  const DA_MAO = V(-0.07, 0.19, -0.19)
  /** The hands: one steadies the biscuit, the other drives the needle where the phone has it. */
  function trabalhar(r, a, m, dt, t) {
    const livre = m.quebrado || m.pronto || a.onde !== "cozinha" || R.jogo()?.fase !== "recorta"
    m.mao += ((livre ? 0 : 1) - m.mao) * (1 - Math.exp(-dt * 7))
    const [x, y] = m.pontos[Math.floor(m.onde) % PONTOS]
    const treme = m.corta ? 0.006 : 0
    alvo.set(x * marca.r + Math.sin(t * 23 + r.i) * treme, -y * marca.r + Math.sin(t * 31) * treme, 0.03)
    m.placa.localToWorld(alvo)
    m.ponta.lerp(alvo, m.ponta.lengthSq() ? 1 - Math.exp(-dt * 12) : 1)
    m.agulha.visible = m.mao > 0.3 && !m.quebrado
    m.agulha.position.copy(m.ponta)
    // it points at the hand that holds it, as far as that is
    const palma = a.maoD.getWorldPosition(P).sub(m.ponta)
    const longe = palma.length()
    m.agulha.quaternion.setFromUnitVectors(CIMA, palma.normalize())
    m.agulha.scale.set(1, limitar(longe / 0.27, 0.6, 1.9), 1)
    if (m.mao < 0.02) return a.boneco.alcancar({ peso: { L: 0, R: 0 } }), a.boneco.curvar(0)
    D.copy(m.ponta).add(DA_MAO)
    E.set(marca.r * 0.86, marca.r * 0.34, 0.02)
    m.placa.localToWorld(E)
    a.boneco.alcancar({ L: E, R: D, peso: { L: m.mao, R: m.mao }, poloL: [1, -0.6, -0.3], poloR: [1, -0.5, -0.3] })
    a.boneco.curvar(0.42 * m.mao + (m.corta ? Math.sin(t * 1.7 + r.i) * 0.03 : 0))
  }

  function quebrar(r) {
    const m = mesas.get(r.p.login)
    if (!m || m.quebrado) return
    m.quebrado = true
    sons?.quebra()
    const a = ator(r.p.login)
    // five wedges of it, each falling its own way
    const n = 6
    m.cacos = Array.from({ length: n }, (_, i) => {
      const a0 = (i / n) * 6.283 + sorte(-0.2, 0.2)
      const a1 = ((i + 1) / n) * 6.283
      const geo = new THREE.CircleGeometry(marca.r, 10, a0, a1 - a0 - 0.05)
      const malha = new THREE.Mesh(geo, m.placa.children[1].material)
      malha.material.side = THREE.DoubleSide
      malha.position.copy(m.placa.localToWorld(V(0, 0, 0.03)))
      malha.rotation.copy(m.placa.rotation)
      c.cena.add(malha)
      const meio = (a0 + a1) / 2
      return { malha, v: V(Math.cos(meio) * sorte(0.5, 1.2), Math.sin(meio) * 1.1 + 1.3, sorte(0.5, 1.4)), g: V(sorte(-5, 5), sorte(-3, 3), sorte(-5, 5)), meio }
    })
    m.placa.visible = false
    c.estouro(m.placa.getWorldPosition(V(0, 0, 0)), { n: 30, forca: 1.6, cima: 1.8, k: 0.55, vida: 0.8, peso: 7, cores: ["#e39a3a", "#f6bd60", "#bd7322"] })
    if (a) a.cara("grito2").tocar(um(["inconformado", "reclamar"]), { exp: "triste", transicao: 0.2 })
    if (a) etiquetas.por(a, "Quebrou!", { classe: "caiu", seg: 2 })
  }
  function pronto(r) {
    const a = ator(r.p.login)
    if (!a || r.festejou) return
    r.festejou = true
    sons?.passou()
    som?.aplauso(1.6, 0.4)
    etiquetas.por(a, `${r.p.login} recortou!`, { classe: "atravessou" })
    c.confete({ x: a.pos.x, y: 2.2, z: a.pos.z, w: 1, d: 0.6, n: 26 })
    a.cara("grito").tocar(um(["vibrar", "alegria", "pular_de_alegria"]), { de: 0 })
  }

  // ---------- the page's pieces ----------
  const relogio = el("div", "u-relogio cortado")
  R.hud.append(relogio)
  let fecha = null
  let segundo = -1

  // ---------- the shots ----------
  const centro = () => {
    const l = [...corrida.values()].filter((r) => R.esta(r) && r.lugar)
    const xs = l.map((r) => r.lugar.x)
    const zs = l.map((r) => r.lugar.z)
    return l.length ? { x: (Math.min(...xs) + Math.max(...xs)) / 2, largo: Math.max(...xs) - Math.min(...xs), zf: Math.max(...zs), zt: Math.min(...zs), l } : { x: 0, largo: 2, zf: 2.3, zt: 2.3, l }
  }
  /** Everybody and their biscuits, as near as holds them. */
  function todos(mais = 0) {
    const m = centro()
    const d = Math.max(3.1, (m.largo + 1.7) / 2 / (Math.tan((34 * Math.PI) / 360) * 1.777)) + mais
    const fundo = m.zf - m.zt
    return [[m.x, 1.55 + d * 0.13 + fundo * 0.28, m.zf + d], [m.x, 0.58 + fundo * 0.06 + Math.max(0, m.largo - 2) * 0.09, m.zf - 0.5 - fundo * 0.42], 34]
  }
  /** One of them; over the heads in front, for the rows behind. */
  const perto = (r) => {
    const { x, z } = r.lugar
    const h = r.a?.altura ?? 1
    return z > 2.2 ? [[x + 0.5, h * 0.55 + 1, z + 1.1 + h * 0.75], [x, h * 0.6, z - 0.45], 36] : [[x + 0.2, h * 0.5 + 1.25, z + 0.55 + h * 0.5], [x, h * 0.6, z - 0.5], 48]
  }
  const GERAL = [[0.4, 3.3, 9.6], [0, 1.15, -1.5], 34]

  /** Round the table: everybody, then somebody close, whoever has most to tell. */
  async function passear() {
    let ultimo = null
    for (let k = 0; R.jogo()?.fase === "recorta"; k++) {
      const [o, a, f] = todos(0.2)
      c.corte(o, a, f)
      c.desliza([o[0] + (k % 2 ? 0.5 : -0.5), o[1] - 0.12, o[2] - 0.35], a, f, 6, "linear")
      await c.espera(k ? 4.5 : 6)
      if (quantos < 3) continue
      for (let n = 0; n < 2; n++) {
        const l = [...corrida.values()].filter((r) => R.esta(r) && r.lugar && mesas.has(r.p.login) && !mesas.get(r.p.login).pronto && !mesas.get(r.p.login).quebrado && r !== ultimo)
        if (!l.length) break
        const r = l.sort((a, b) => b.p.trincas + mesas.get(b.p.login).corte - a.p.trincas - mesas.get(a.p.login).corte)[Math.random() < 0.6 ? 0 : Math.floor(Math.random() * l.length)]
        ultimo = r
        const [o, a, f] = perto(r)
        c.corte(o, a, f)
        c.desliza([2 * a[0] - o[0], o[1] + 0.05, o[2] - 0.1], a, f - 3, 3.2, "linear")
        await c.espera(3)
      }
    }
  }

  return {
    set,
    nome: "biscoito",
    titulo: "Biscoito",
    // TODO(Luan): rascunho
    regra: "Recorta a forma com a agulha. Três trincas e quebra.",
    lugares: set.de("plateia").map((m) => ({ ...m, nota: Math.abs(m.x) * 0.4 + m.fila * 1.2 })).sort((a, b) => a.nota - b.nota),
    olhar: V(0, 0.7, 2),
    sol: [-6, 9, 5],
    sombras: [{ w: 15, d: 8.6, x: 0, z: 1, y: 0.02, forca: 0.3 }],
    montar, entrar,
    largar(r) {
      tirarMesa(r.p.login)
      r.lugar = null
      r.festejou = false
    },
    limpar() {
      for (const l of [...mesas.keys()]) tirarMesa(l)
      for (const r of corrida.values()) (r.lugar = null), (r.festejou = false)
      alcapoes.limpar()
      mostrar(relogio, false)
      fecha = null
    },
    apresentar() {
      c.corte(...GERAL)
      const [o, a, f] = todos(1.4)
      c.desliza(o, a, f, 4.5)
    },
    pessoa(r, a) {
      const m = mesas.get(r.p.login)
      if (!m && R.jogo().formas?.[r.p.login] && r.lugar) return entrar(r, a)
      if (!m) return
      const antes = m.trincas
      atualizar(r, m)
      if (m.trincas > antes && !r.p.quebrou) {
        sons?.trinca()
        a.cara("grito2")
        c.espera(0.9, { fica: true }).then(() => a.cara("neutro"))
      }
      if (r.p.quebrou) quebrar(r)
      else if (m.pronto) pronto(r)
    },
    recado(m) {
      const r = corrida.get(m.login)
      const x = mesas.get(m.login)
      if (!r || !x || x.quebrado || x.pronto) return
      x.corta = Boolean(m.anda)
      x.visto = c.relogio.t
      if (m.onde !== undefined) {
        x.quer = m.onde * PONTOS
        cortar(x, m.onde, Math.max(x.corte, m.corte ?? 0))
      }
    },
    fases: {
      recorta(j) {
        plateia.humor("atenta")
        montar(j)
        fecha = j.fecha
        segundo = -1
        mostrar(relogio, true)
        sons?.cozinha()
        gritar("Valendo!", "ganhou", 1100)
        passear()
      },
      async quebras(j) {
        fecha = null
        mostrar(relogio, false)
        som?.pararLaco(0.4)
        const r = j.resultado
        for (const l of r.chegaram) corrida.has(l) && pronto(corrida.get(l))
        const [o, a, f] = todos(0.5)
        c.corte(o, a, f)
        if (r.tarde.length) {
          gritar("Acabou o tempo!", "virou", 1600)
          sons?.alarme()
          await c.espera(1)
          for (const l of r.tarde) corrida.has(l) && quebrar(corrida.get(l)), await c.espera(0.12)
        } else gritar(r.fora.length ? "Quem quebrou…" : "Ninguém quebrou!", r.fora.length ? "virou" : "ganhou", 1500)
        await c.espera(1.3)
        const fora = [...r.fora, ...r.tarde].map((l) => corrida.get(l)).filter((x) => x?.a)
        const ritmo = limitar(3.6 / Math.max(1, fora.length), 0.3, 1)
        for (const x of fora) {
          const ac = x.a
          if (fora.length < 5) c.desliza([ac.pos.x * 0.9, 1.9, ac.pos.z + 3.9], [ac.pos.x, 0.5, ac.pos.z + 0.2], 34, 0.3, "sai")
          // their stand goes down first, out of the way
          const g = mesas.get(x.p.login)?.grupo
          if (g) c.anima(0.3, (k) => ((g.position.y = -1.1 * k), k >= 1 && (g.visible = false)), { suave: "entra", fica: true })
          const some = R.eliminar(x, alcapoes, ritmo)
          await c.espera(fora.length < 5 ? 1.5 * ritmo : 0.32)
          if (fora.length < 5) await some
        }
        if (fora.length) som?.oh(0.8)
        await c.espera(fora.length ? 1.1 : 0.8)
        R.seguir()
      },
    },
    /** Who's left, where they stand; and who comes back up. */
    async balanco(j, voltam) {
      const [o, a, f] = todos(0.5)
      c.desliza(o, a, f, 0.8)
      for (const r of voltam) {
        if (!r.a || !r.lugar) continue
        await alcapoes.devolver(r.a, atras(r, r.a), { plateia, som: sons })
      }
    },
    passo(dt, t) {
      for (const m of mesas.values()) {
        if (m.quer !== undefined) {
          const d = ((m.quer - m.onde + PONTOS * 1.5) % PONTOS) - PONTOS / 2
          m.onde = (m.onde + d * (1 - Math.exp(-dt * 5)) + PONTOS) % PONTOS
        }
        if (m.corta && t - (m.visto ?? 0) > 1.5) m.corta = false
        if (m.corta && Math.random() < dt * 7) c.estouro(m.ponta, { n: 1, forca: 0.35, cima: 0.5, k: 0.3, vida: 0.4, peso: 6, cores: ["#f6bd60", "#bd7322"] })
        if (m.corta && Math.random() < dt * 1.4) sons?.risca()
        for (const x of m.cacos ?? []) {
          if (x.malha.position.y < 0.02 && x.v.y < 0) continue
          x.v.y -= 7 * dt
          x.malha.position.addScaledVector(x.v, dt)
          x.malha.rotation.x += x.g.x * dt
          x.malha.rotation.z += x.g.z * dt
          if (x.malha.position.y < 0.02) x.malha.position.y = 0.015 + (x.meio % 1) * 0.004, x.malha.rotation.set(-Math.PI / 2, 0, x.malha.rotation.z)
        }
      }
      if (fecha !== null) {
        const s = Math.max(0, Math.ceil((fecha - performance.now()) / 1000))
        if (s !== segundo) {
          segundo = s
          relogio.textContent = String(s)
          relogio.classList.toggle("acaba", s <= 10)
          if (s <= 10 && s > 0) sons?.tique()
        }
      }
    },
    estado: (j) => {
      const conta = (f) => j.corrida.filter((p) => p.fora === null || p.fora.prova === "biscoito").filter(f).length
      return [
        ["", "Recortando", conta((p) => !p.quebrou && p.tempo === null && p.fora === null)],
        ["passou", "Recortaram", conta((p) => p.tempo !== null && p.fora === null)],
        ["fora", "Quebraram", conta((p) => p.quebrou)],
      ]
    },
    forma: (l) => NOMES[mesas.get(l)?.forma],
  }
}
