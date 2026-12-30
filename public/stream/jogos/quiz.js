// The quiz on the live (Luan, 2026-12-30: "um kahoot próprio com os personagens da live integrados"): the studio
// (scripts/jogos/blender/quiz.py) with everyone in the room on its bleachers. Each one's answer is kept until the time
// is up; then they jump onto the platform they picked, and the wrong ones' trapdoors open over the pool of foam. A
// number: the four closest guesses take the platforms, and the farthest falls first. The three best end on the podium.
import { limitar, sorte, um } from "./cena3d.js"

export const LETRAS = ["A", "B", "C", "D"]
export const CORES = ["#ffd166", "#ff8a7a", "#5fd6ac", "#85a7ff"]
const NAVY = "#001447"
const APRESENTADOR = "muanlartins"
const MAX_3D = 32
/** The people bigger than life beside the set: their faces are the show. */
export const ESCALA = 1.7
const PONTOS = new Intl.NumberFormat("pt-BR")
const plural = (n, a, b) => `${PONTOS.format(n)} ${n === 1 ? a : b}`
const el = (tag, classe, texto) => {
  const e = document.createElement(tag)
  if (classe) e.className = classe
  if (texto !== undefined) e.textContent = texto
  return e
}
const TOMBOS = ["pular_de_alegria", "vibrar", "alegria", "musculos", "acenar_alto", "bracos_abertos"]

export async function montar({ c, som, hud, sala, atraso, auto }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const set = await c.cenario("quiz")
  c.cena.background = new THREE.Color("#060d2e")
  c.sombras({ w: 13, d: 5, z: 3.6 })

  // ---------- the big screen: a canvas, written on by each phase ----------
  const mt = set.de("tela")[0]
  const tela = document.createElement("canvas")
  tela.width = 1520
  tela.height = Math.round((1520 * mt.h) / mt.w)
  const g = tela.getContext("2d")
  const texTela = new THREE.CanvasTexture(tela)
  texTela.colorSpace = THREE.SRGBColorSpace
  texTela.anisotropy = 8
  const planoTela = new THREE.Mesh(new THREE.PlaneGeometry(mt.w, mt.h), new THREE.MeshBasicMaterial({ map: texTela, toneMapped: false }))
  planoTela.position.set(mt.x, mt.y, mt.z)
  c.cena.add(planoTela)
  const fonte = (px, peso = 700) => (g.font = `${peso} ${px}px "Space Grotesk", sans-serif`)
  function linhas(texto, largura) {
    const out = []
    let l = ""
    for (const p of texto.split(" ")) {
      if (l && g.measureText(`${l} ${p}`).width > largura) {
        out.push(l)
        l = p
      } else l = l ? `${l} ${p}` : p
    }
    return [...out, l]
  }
  let imagem = null
  function pintar({ grande = "", pequeno = "", fundo = "#0b2fa8", cor = "#f4f5f7", foto = false, alto = 250 } = {}) {
    const { width: w, height: h } = tela
    g.fillStyle = fundo
    g.fillRect(0, 0, w, h)
    g.strokeStyle = "rgba(133,167,255,.2)"
    g.lineWidth = 2
    for (let x = -h; x < w + h; x += 76) {
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x + h, h)
      g.moveTo(x, h)
      g.lineTo(x + h, 0)
      g.stroke()
    }
    if (foto && imagem) {
      const k = Math.max(w / imagem.width, h / imagem.height) < 1.6 * Math.min(w / imagem.width, h / imagem.height) ? Math.max(w / imagem.width, h / imagem.height) : Math.min(w / imagem.width, h / imagem.height)
      g.drawImage(imagem, (w - imagem.width * k) / 2, (h - imagem.height * k) / 2, imagem.width * k, imagem.height * k)
    } else {
      g.textAlign = "center"
      g.textBaseline = "middle"
      g.fillStyle = cor
      let px = alto
      let ls
      do {
        fonte(px)
        ls = linhas(grande, w - 160)
      } while ((ls.length * px * 1.05 > h - (pequeno ? 250 : 70) || ls.some((l) => g.measureText(l).width > w - 120)) && (px -= 8) > 40)
      const y0 = h / 2 - ((ls.length - 1) * px * 1.05) / 2 - (pequeno ? 90 : 0)
      ls.forEach((l, i) => g.fillText(l, w / 2, y0 + i * px * 1.05))
      if (pequeno) {
        fonte(54, 600)
        g.fillText(pequeno, w / 2, h - 158)
      }
    }
    texTela.needsUpdate = true
  }

  // ---------- the platforms ----------
  const LARG = 2.34
  const FUNDO = 1.72
  const plataformas = set.de("plataforma").sort((a, b) => a.i - b.i).map((m, i) => {
    const grupo = new THREE.Group()
    grupo.position.set(m.x, m.y, m.z)
    const corpo = set.soltos.plataforma.clone()
    corpo.position.set(0, 0, 0)
    grupo.add(corpo)
    const base = set.soltos.plataforma.userData
    const folhas = ["folha_e", "folha_d"].map((n) => {
      const f = set.soltos[n].clone()
      const u = set.soltos[n].userData
      f.position.set(u.px - base.px, u.py - base.py, u.pz - base.pz)
      grupo.add(f)
      return f
    })
    const cv = document.createElement("canvas")
    cv.width = 760
    cv.height = 168
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    const placa = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.43), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
    placa.position.set(0, -0.44, FUNDO / 2 + 0.12)
    grupo.add(placa)
    const fita = new THREE.Mesh(new THREE.BoxGeometry(LARG - 0.06, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: CORES[i] }))
    fita.position.set(0, -0.06, FUNDO / 2 + 0.012)
    grupo.add(fita)
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(LARG - 0.2, FUNDO - 0.2).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: "#020a30", opacity: 0.4 }))
    chao.position.y = 0.012
    chao.receiveShadow = true
    grupo.add(chao)
    c.cena.add(grupo)
    return { i, x0: m.x, y0: m.y, grupo, folhas, cv, tex, placa, fita, chao, aberta: 0, gente: [], quer: m.y }
  })
  function rotular(p, texto, { cor = CORES[p.i], conta = null, apagada = false } = {}) {
    const x = p.cv.getContext("2d")
    const { width: w, height: h } = p.cv
    x.clearRect(0, 0, w, h)
    x.fillStyle = apagada ? "#26376f" : cor
    x.beginPath()
    x.moveTo(26, 0)
    x.lineTo(w, 0)
    x.lineTo(w, h - 26)
    x.lineTo(w - 26, h)
    x.lineTo(0, h)
    x.lineTo(0, 26)
    x.fill()
    x.fillStyle = apagada ? "#8fa3dc" : NAVY
    x.textBaseline = "middle"
    let px = 124
    do x.font = `700 ${px}px "Space Grotesk", sans-serif`
    while (x.measureText(texto).width > (conta === null ? w - 80 : w - 330) && (px -= 6) > 30)
    x.textAlign = conta === null ? "center" : "left"
    x.fillText(texto, conta === null ? w / 2 : 44, h / 2 + 6)
    if (conta !== null) {
      x.textAlign = "right"
      x.font = '700 96px "Space Grotesk", sans-serif'
      x.fillText(String(conta), w - 44, h / 2 + 5)
    }
    p.tex.needsUpdate = true
    p.fita.material.color.set(apagada ? "#26376f" : cor)
  }
  const altura = (p) => p.grupo.position.y
  c.aCada((dt) => {
    for (const p of plataformas) {
      p.folhas[0].rotation.z = -p.aberta * 1.5
      p.folhas[1].rotation.z = p.aberta * 1.5
      p.chao.visible = p.aberta < 0.05
      p.grupo.position.y += (p.quer - p.grupo.position.y) * (1 - Math.exp(-dt * 4))
      p.grupo.position.x += ((p.x ?? p.x0) - p.grupo.position.x) * (1 - Math.exp(-dt * 4))
    }
  })
  async function abrir(p) {
    som?.alcapao()
    c.treme(0.35)
    await c.anima(0.32, (k) => (p.aberta = k), { suave: "quica", fica: true })
  }
  const fechar = (p) => c.anima(0.5, (k) => (p.aberta = Math.min(p.aberta, 1 - k)), { fica: true })

  // ---------- the bleachers and the people ----------
  // every other place, the rows in a chequer: at this size they'd stand in each other
  const filas = Map.groupBy(set.de("lugar"), (l) => l.fila)
  const lugares = [...filas.values()].flatMap((f) => f.sort((a, b) => a.x - b.x).filter((l, i) => i % 2 === l.fila % 2)).sort((a, b) => Math.abs(a.x) * 0.75 + a.fila * 1.1 - Math.abs(b.x) * 0.75 - b.fila * 1.1)
  const ocupado = new Map() // login → place
  const olharDaVez = V(0, 2, 8)
  const marca = (() => {
    const cv = document.createElement("canvas")
    cv.width = cv.height = 128
    const x = cv.getContext("2d")
    x.fillStyle = "#ffd166"
    x.beginPath()
    x.arc(64, 64, 58, 0, 7)
    x.fill()
    x.strokeStyle = NAVY
    x.lineWidth = 15
    x.lineCap = x.lineJoin = "round"
    x.beginPath()
    x.moveTo(36, 66)
    x.lineTo(56, 87)
    x.lineTo(92, 44)
    x.stroke()
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.SRGBColorSpace
    return new THREE.SpriteMaterial({ map: t, depthTest: false })
  })()
  const etiquetas = el("div", "etiquetas")
  hud.append(etiquetas)
  const ETIQ = new Map()
  /** A name over somebody's head for `seg` seconds (Infinity until told otherwise), or `null` to take it off. */
  function etiqueta(a, texto, { seg = Infinity, classe = "" } = {}) {
    let e = ETIQ.get(a)
    if (texto === null) {
      e?.el.remove()
      return ETIQ.delete(a)
    }
    if (!e) {
      e = { el: el("div", "etiqueta") }
      etiquetas.append(e.el)
      ETIQ.set(a, e)
    }
    e.el.textContent = texto
    e.el.className = `etiqueta ${classe}`
    e.w = e.h = null
    e.ate = c.relogio.t + seg
  }
  c.depois(() => {
    const postas = []
    for (const [a, e] of [...ETIQ].sort(([a], [b]) => b.pos.z - a.pos.z)) {
      if (c.relogio.t > e.ate || !a.raiz.visible) {
        e.el.remove()
        ETIQ.delete(a)
        continue
      }
      const p = c.naTela([a.pos.x, a.pos.y + a.altura + 0.05, a.pos.z])
      // never over another name: it climbs until it has room
      e.w ??= e.el.offsetWidth
      e.h ??= e.el.offsetHeight
      let y = p.y
      for (let k = 0; k < 8; k++) {
        const o = postas.find((o) => Math.abs(o.x - p.x) < (o.w + e.w) / 2 + 4 && Math.abs(o.y - y) < (o.h + e.h) / 2 + 2)
        if (!o) break
        y = o.y - (o.h + e.h) / 2 - 3
      }
      postas.push({ x: p.x, y, w: e.w, h: e.h })
      e.el.style.transform = `translate(${p.x}px, ${y}px) translate(-50%, -100%)`
    }
  })
  const emCasa = (a) => V(a.lugar.x, a.lugar.y, a.lugar.z)
  function sossegar(a) {
    a.onde = "casa"
    a.pos.copy(emCasa(a))
    a.giro = a.lugar.giro
    a.solto = false
    a.cara("neutro").tocar("em_pe", { de: sorte(0, 3), vel: sorte(0.85, 1.1), transicao: 0.4 })
    a.vida = c.relogio.t + sorte(2, 8)
    a.olha(olharDaVez)
  }
  c.aCada((dt, t) => {
    for (const a of atores()) {
      if (a.visto) a.visto.position.set(a.pos.x, a.pos.y + a.altura + 0.24 + Math.sin(t * 3 + a.pos.x) * 0.02, a.pos.z)
      if (a.onde !== "casa" || t < a.vida || a.uma) continue
      const [clipe, exp] = um([["trocar_peso", "neutro"], ["em_pe", "sorriso"], ["conversar", "sorriso"], ["trocar_peso", "sorriso"], ["em_pe", "neutro"], ["chamar_da_grade", "sorriso"]])
      a.cara(exp).tocar(clipe, { de: sorte(0, 2), vel: sorte(0.85, 1.1), transicao: 0.5 })
      a.vida = t + sorte(4, 10)
    }
  })
  const atores = () => [...ocupado.keys()].map((l) => c.gente.get(l)?.ator).filter((a) => a?.lugar)
  const ator = (l) => {
    const a = c.gente.get(l)?.ator
    return a?.lugar ? a : null
  }
  async function chegar(login) {
    const livre = lugares.find((l) => ![...ocupado.values()].includes(l))
    if (!livre || ocupado.size >= MAX_3D) return
    ocupado.set(login, livre)
    const a = await c.pessoa(login)
    if (!a) return ocupado.delete(login)
    if (!ocupado.has(login)) return c.sair(login)
    a.lugar = livre
    sossegar(a)
    a.raiz.visible = true
    const y = livre.y
    c.anima(0.55, (k) => (a.pos.y = y + (1 - k) * 1.6), { suave: "quica", fica: true })
    a.cara("feliz").tocar("acenar", { uma: true, depois: "em_pe" })
    etiqueta(a, login, { seg: 3.5 })
    som?.pop(ocupado.size)
  }
  function gente(lista) {
    const quer = new Set(lista.filter((l) => l !== APRESENTADOR))
    for (const l of [...ocupado.keys()])
      if (!quer.has(l) && ator(l)?.onde === "casa") {
        etiqueta(ator(l), null)
        ator(l).visto?.removeFromParent()
        ocupado.delete(l)
        c.sair(l)
      }
    for (const l of quer) if (!ocupado.has(l)) chegar(l)
    if (contaEl) contaEl.textContent = plural(quer.size, "pessoa na sala", "pessoas na sala")
  }
  function visto(a, sim) {
    if (sim && !a.visto) {
      a.visto = new THREE.Sprite(marca)
      a.visto.renderOrder = 5
      c.cena.add(a.visto)
      const s = a.visto
      c.anima(0.3, (k) => s.scale.setScalar(0.26 * k + 0.001), { suave: "mola", fica: true })
      if (a.onde === "casa") a.cara("feliz").tocar("sim", { uma: true, depois: "em_pe", vel: 1.2 })
      som?.pop(Math.floor(Math.random() * 5))
    } else if (!sim && a.visto) {
      a.visto.removeFromParent()
      a.visto = null
    }
  }

  // the host, at the lectern
  const ma = set.de("apresentador")[0]
  const pulpito = set.soltos.pulpito
  c.cena.add(pulpito)
  let host = null
  c.pessoa(APRESENTADOR).then((a) => {
    if (!a) return
    host = a
    a.pos.set(ma.x, ma.y, ma.z)
    a.giro = ma.giro
    a.raiz.visible = true
    a.cara("sorriso").tocar("em_pe")
  })
  const falar = (clipe = "conversar", exp = "sorriso", seg = 0) => {
    if (!host) return
    host.cara(exp).tocar(clipe, seg ? {} : { uma: true, depois: "em_pe" })
    if (seg) c.espera(seg).then(() => host.cara("sorriso").tocar("em_pe"))
  }

  // ---------- jumping about ----------
  async function pular(a, para, { giro = 0, alto = 1.1, dur = 0.72, atraso = 0 } = {}) {
    await c.espera(atraso)
    a.onde = "ar"
    visto(a, false)
    a.tocar("pulo_sobe", { uma: true, vel: 1.6, transicao: 0.12 })
    a.cara("grito")
    await c.espera(0.2)
    const de = a.pos.clone()
    const g0 = a.giro
    a.solto = true
    a.tocar("pulo_ar", { transicao: 0.12 })
    await c.anima(dur, (k) => {
      a.pos.lerpVectors(de, para, k)
      a.pos.y += Math.sin(k * Math.PI) * alto
      a.giro = g0 + (giro - g0) * k
    }, { suave: "linear" })
    a.solto = false
    a.tocar("pulo_pousa", { uma: true, vel: 1.4, transicao: 0.08, depois: "em_pe" })
    a.cara("feliz")
  }
  /** Where each of `n` stands on a platform: the front row first, never on the leaves' seam. */
  function pontos(n) {
    const porFila = n <= 3 ? 3 : n <= 8 ? 4 : 5
    const passo = Math.min(0.72, 1.98 / porFila)
    return Array.from({ length: n }, (_, i) => {
      const f = Math.floor(i / porFila)
      const nesta = Math.min(porFila, n - f * porFila)
      return V((i % porFila - (nesta - 1) / 2) * passo + (f % 2 ? passo * 0.18 : 0), 0, 0.42 - f * 0.42)
    })
  }
  async function cair(a, atraso) {
    await c.espera(atraso)
    a.onde = "queda"
    etiqueta(a, null)
    a.solto = true
    a.cara("grito").tocar("pulo_ar", { transicao: 0.1 })
    const y0 = a.pos.y
    const fim = -0.85 + sorte(-0.06, 0.05)
    const dur = Math.sqrt((2 * (y0 - fim)) / 9.5)
    await c.anima(dur, (k) => (a.pos.y = y0 + (fim - y0) * k), { suave: (k) => k * k })
    c.estouro(V(a.pos.x, 0.12, a.pos.z), { n: 16, forca: 1.6, cima: 3.2, k: 1.5, cores: ["#2f62f5", "#e9eefc", "#8fb0ff", "#ffcf5c"] })
    som?.espuma(0.3)
    a.solto = false
    await c.anima(0.5, (k) => (a.pos.y = fim + Math.sin(k * Math.PI) * 0.12), { suave: "sai" })
    a.cara("triste").tocar(um(["nao", "inconformado", "reclamar"]), { transicao: 0.3 })
  }

  // ---------- the page's own pieces ----------
  const topo = el("div", "q-topo cortado")
  const qNum = el("span", "q-num")
  const qTexto = el("p", "q-texto")
  const qTempo = el("div", "q-tempo")
  topo.append(qNum, qTexto, qTempo)
  const opcoes = el("div", "q-opcoes")
  const chamada = el("div", "q-chamada cortado")
  let contaEl = null
  const placar = el("div", "q-placar")
  hud.append(topo, opcoes, chamada, placar)
  const mostrar = (e, sim) => e.classList.toggle("vai", sim)
  function limpar() {
    for (const e of [topo, opcoes, chamada, placar]) mostrar(e, false)
  }
  function porPlacar(j, { ganhos = {} } = {}) {
    placar.replaceChildren(el("h2", "", "Placar"))
    const l = el("ol")
    const antes = new Map(j.ranking.map((x) => [x.login, x.pontos - (ganhos[x.login] ?? 0)]))
    const ordemAntes = [...antes].sort((a, b) => b[1] - a[1]).map(([n]) => n)
    j.ranking.slice(0, 7).forEach((x, i) => {
      const li = el("li")
      const sobe = ordemAntes.indexOf(x.login) - i
      li.append(el("b", "", `${x.lugar}º`), el("span", "n", x.login), el("span", "p", PONTOS.format(x.pontos)))
      if (j.seq?.[x.login] >= 2) li.querySelector(".n").append(el("i", "s", `${j.seq[x.login]} seguidas`))
      li.style.animationDelay = `${i * 70}ms`
      if (sobe > 0 && j.rodada > 1) li.classList.add("subiu")
      l.append(li)
    })
    placar.append(l)
  }

  // ---------- the shots ----------
  const LARGA = [[0, 2.6, 9.7], [0, 2.8, -1.2], 40]
  const PALCO = [[0, 2.9, 9.0], [0, 2.2, -0.6], 40]
  const PLATEIA = [[0, 3.2, 5.6], [0, 1.95, -3], 40]
  const HOST = [[-5.9, 1.75, 3.5], [-6.85, 1.42, 0.8], 34]

  // ---------- the music: a groove that tightens with the clock ----------
  let aperto = 0
  const BAIXO = [40, 40, 43, 45, 40, 40, 47, 45]
  const batida = (p, t, s, em) => {
    const b = p % 16
    const comp = Math.floor(p / 16)
    if (b % 4 === 0) som.bumbo(t, em, 0.5)
    if (b === 4 || b === 12) som.caixa(t, em, 0.16 + aperto * 0.06)
    if (b % 2 === 0 || aperto > 0.5) som.prato(t, em, b % 4 === 2 ? 0.08 : 0.035)
    if ([0, 3, 6, 10, 14].includes(b)) som.tom(som.nota(BAIXO[comp % 8] - 0 + (b === 14 ? 7 : 0)), t, s * 2.2, { tipo: "sawtooth", ganho: 0.16, corte: 420, em })
    if ([0, 3, 6, 8, 11, 14].includes(b)) som.pluck([64, 67, 71, 74, 71, 67][[0, 3, 6, 8, 11, 14].indexOf(b)] + (comp % 4 === 3 ? 2 : 0) + (aperto > 0.7 ? 12 : 0), t, em, 0.075 + aperto * 0.04)
  }
  const tocarFundo = (bpm = 108, ganho = 0.55) => som?.laco(`quiz${bpm}`, { bpm, batida, ganho })

  // ---------- a picture, or a silhouette ----------
  let sombraDe = null
  async function prepararPergunta(p) {
    imagem = null
    sombraDe?.volta()
    sombraDe = null
    if (p.imagem) {
      const i = new Image()
      i.crossOrigin = "anonymous"
      i.src = p.imagem
      imagem = await i.decode().then(() => i, () => null)
      if (!imagem) console.warn("Jogos: a imagem não abriu", p.imagem)
    }
  }
  /** Somebody's character as a black shape before the big screen, and then in the light. */
  async function silhueta(login) {
    const chave = `silhueta:${login}`
    c.looks.set(chave, c.looks.get(login) ?? (await import("../destaque/quem.js").then((m) => m.quemE(login, api ? { api } : {}))))
    const a = await c.pessoa(chave)
    if (!a) return null
    const k = (mt.h * 0.84) / a.altura
    a.pos.set(0, mt.y - mt.h / 2 + 0.3, mt.z + 0.75)
    a.quadril *= k
    a.chao = 0
    a.raiz.scale.setScalar(k)
    a.raiz.visible = true
    a.solto = true
    a.luz = 0.015
    a.tocar("trocar_peso")
    return { mostrar: () => (c.anima(0.5, (k) => (a.luz = Math.max(0.015, k)), { fica: true }), a.tocar("acenar", { uma: true, depois: "em_pe" }), a.cara("feliz")), volta: () => c.sair(chave) }
  }
  const api = ["localhost", "127.0.0.1"].includes(location.hostname) ? "/api" : null

  // ---------- each phase ----------
  let relogio = 0
  let certaNaTela = false
  function arrumar() {
    clearInterval(relogio)
    plataformas.forEach((p) => {
      p.gente = []
      p.quer = p.y0
      p.x = p.x0
      if (p.aberta) fechar(p)
      rotular(p, LETRAS[p.i])
      p.grupo.visible = true
    })
    for (const a of atores()) {
      visto(a, false)
      if (a.onde !== "casa") sossegar(a)
      if (ETIQ.has(a)) etiqueta(a, null)
    }
  }
  const escrever = (j) => {
    qNum.textContent = `${j.rodada}/${j.total}`
    qTexto.textContent = j.pergunta.texto
    topo.classList.toggle("longa", j.pergunta.texto.length > 70)
    qTempo.textContent = ""
  }
  function porOpcoes(j) {
    opcoes.replaceChildren(
      ...(j.pergunta.opcoes ?? []).map((o, i) => {
        const d = el("div", "q-opcao cortado")
        d.style.setProperty("--cor", CORES[i])
        d.style.animationDelay = `${i * 130}ms`
        d.append(el("b", "", LETRAS[i]), el("span", "", o))
        return d
      }),
    )
    opcoes.classList.toggle("duas", j.pergunta.opcoes?.length === 2)
  }

  const FASES = {
    chamada(j) {
      arrumar()
      limpar()
      chamada.replaceChildren(el("p", "t", j.titulo), Object.assign(new Image(), { src: "jogos/qr.svg", alt: "" }), el("p", "e", "muanlartins.com.br/jogar"), (contaEl = el("p", "c")))
      contaEl.textContent = plural([...ocupado.keys()].length, "pessoa na sala", "pessoas na sala")
      mostrar(chamada, true)
      pintar({ grande: j.titulo, pequeno: plural(j.total, "pergunta", "perguntas") })
      c.corte([-1.6, 3.0, 10.2], [-1.6, 2.5, -1.2], 40)
      c.desliza([-1.4, 2.9, 9.2], [-1.6, 2.5, -1.2], 40, 14, "linear")
      tocarFundo(100, 0.45)
      c.espera(1.5).then(() => falar("acenar", "feliz"))
    },
    async leitura(j) {
      arrumar()
      limpar()
      certaNaTela = false
      escrever(j)
      som?.passa()
      aperto = 0
      pintar({ grande: j.rodada === j.total && j.total > 1 ? "Última pergunta" : `Pergunta ${j.rodada}`, pequeno: j.pergunta.dobro ? "Vale o dobro" : `de ${j.total}`, fundo: j.pergunta.dobro ? "#ffd166" : undefined, cor: j.pergunta.dobro ? NAVY : undefined })
      c.corte(...HOST)
      c.desliza([-5.6, 1.8, 3.9], [-6.75, 1.45, 0.8], 34, 2.4, "sai")
      falar("conversar", "sorriso", 2.2)
      const pronta = prepararPergunta(j.pergunta)
      tocarFundo(112, 0.5)
      await c.espera(j.pergunta.dobro ? 2.4 : 1.7)
      mostrar(topo, true)
      c.corte(...LARGA)
      c.desliza([0, 2.6, 9.4], LARGA[1], 40, 6, "linear")
      await pronta
      if (imagem) pintar({ foto: true })
      if (j.pergunta.quem) {
        pintar({ grande: "", fundo: "#ffd166" })
        sombraDe = await silhueta(j.pergunta.quem)
      }
      // time to read it out loud
      await c.espera(1.4 + Math.min(4.5, j.pergunta.texto.length * 0.045))
      sala.acao("sinal")
    },
    escolha(j) {
      limpar()
      escrever(j)
      mostrar(topo, true)
      porOpcoes(j)
      mostrar(opcoes, true)
      const n = j.pergunta.opcoes?.length ?? 0
      plataformas.forEach((p, i) => {
        p.grupo.visible = j.pergunta.tipo === "numero" || i < n
        p.x = n && n < 4 ? (i - (n - 1) / 2) * 2.9 : p.x0
        rotular(p, j.pergunta.tipo === "numero" ? "?" : LETRAS[i])
      })
      som?.certo()
      c.desliza(...LARGA, 1.2)
      const livre = !imagem && !j.pergunta.quem
      let ultimo = -1
      const tique = () => {
        const s = Math.max(0, Math.ceil((j.fecha - performance.now()) / 1000))
        if (s === ultimo) return
        ultimo = s
        qTempo.textContent = s
        qTempo.classList.toggle("fim", s <= 5)
        aperto = limitar(1 - s / 10)
        if (s <= 5 && s > 0) som?.tique(true)
        if (livre) pintar({ grande: String(s), pequeno: `${prontos.size} de ${Math.max(prontos.size, ocupado.size)} responderam`, alto: 290, cor: s <= 5 ? "#ffd166" : "#f4f5f7" })
        if (s === 6) c.desliza([0, 2.6, 8.9], [0, 2.75, -1.2], 40, 6, "linear")
      }
      tique()
      relogio = setInterval(tique, 100)
      agendarFecho(Math.max(0, j.fecha - performance.now()) + 700)
      responderam(j)
    },
    async revelada(j) {
      clearInterval(relogio)
      clearTimeout(fecho)
      limpar()
      escrever(j)
      mostrar(topo, true)
      for (const l of j.prontos) if (ator(l)) visto(ator(l), true)
      if (j.pergunta.tipo === "numero") await revelarNumero(j)
      else await revelarOpcoes(j)
      const { certa, ganhos, acertou } = j.resultado
      const venceram = Object.keys(acertou).filter((l) => acertou[l])
      falar(venceram.length ? "vibrar" : "inconformado", venceram.length ? "feliz" : "triste", 2.5)
      await c.espera(2.6)
      porPlacar(j, { ganhos })
      mostrar(placar, true)
      som?.passa(0.12)
      if (certa !== undefined) c.desliza([-1.2, 3.0, 8.6], [1.0, 1.7, -0.8], 38, 2)
      await c.espera(1.2 + atraso)
      sala.acao("mostrar")
    },
    async placar(j) {
      porPlacar(j, { ganhos: j.resultado?.ganhos })
      mostrar(placar, true)
      await c.espera(4.5)
      if (auto()) sala.acao("comecar")
    },
    async fim(j) {
      arrumar()
      limpar()
      const top = j.ranking.slice(0, 3)
      pintar({ grande: "Pódio", alto: 260 })
      som?.pararLaco()
      c.corte([0, 3.2, 9.4], [0, 1.9, -0.5], 36)
      c.desliza([0, 2.7, 7.4], [0, 1.75, -0.3], 36, 7, "linear")
      // the platforms on their pistons: second, first, third
      const [fora, p2, p1, p3] = plataformas
      fora.quer = -1.4
      Object.assign(p2, { x: -2.6, quer: 1.05 })
      Object.assign(p1, { x: 0, quer: 1.62 })
      Object.assign(p3, { x: 2.6, quer: 0.72 })
      const casas = [p1, p2, p3]
      const ouro = ["#ffd166", "#d5ddf2", "#e0a070"]
      casas.forEach((p, i) => (rotular(p, top[i] ? `${top[i].lugar}º` : "", { cor: ouro[i], apagada: !top[i] }), (p.grupo.visible = true)))
      await c.espera(1.2)
      for (const i of [2, 1, 0]) {
        const x = top[i]
        if (!x) continue
        som?.rufo(i ? 1.1 : 2.2)
        await c.espera(i ? 1.1 : 2.2)
        const p = casas[i]
        const a = ator(x.login)
        rotular(p, `${x.lugar}º  ${PONTOS.format(x.pontos)}`, { cor: ouro[i] })
        if (a) {
          await pular(a, V(p.x, p.quer, 0.25), { alto: 1.3, dur: 0.8 })
          a.onde = "podio"
          etiqueta(a, x.login, { classe: `lugar l${i + 1}` })
          a.cara("feliz").tocar(i ? um(["acenar_alto", "musculos"]) : "vibrar", { transicao: 0.2 })
        }
        som?.aplauso(i ? 2.5 : 7, 0.8)
        if (i) c.confete({ x: p.x, y: 4.5, w: 2, n: 50 })
      }
      if (top[0]) {
        pintar({ grande: top[0].login, pequeno: `ganhou com ${PONTOS.format(top[0].pontos)} pontos`, fundo: "#ffd166", cor: NAVY })
        som?.fanfarra()
        som?.delirio(8, 0.7)
        c.treme(0.5)
        for (const a of atores()) if (a.onde === "casa") c.espera(sorte(0, 1.2)).then(() => a.cara("feliz").tocar(um(TOMBOS)))
        falar("vibrar", "feliz", 5)
        for (let k = 0; k < 4; k++) {
          c.confete({ y: 5, w: 9, d: 4, n: 170 })
          await c.espera(1.3)
        }
        const a = ator(top[0].login)
        if (a) {
          c.corte([0.6, 2.5, 3.6], [0, 2.25, 0], 34)
          c.desliza([-0.6, 2.4, 3.3], [0, 2.25, 0], 34, 5, "linear")
          a.tocar("musculos", { transicao: 0.3 })
          await c.espera(4)
          c.desliza([1.9, 2.7, 9.4], [1.9, 2.5, -1], 40, 2.5)
        }
      }
      porPlacar(j)
      await c.espera(1.5)
      if (j.ranking.length > 3) mostrar(placar, true)
      tocarFundo(100, 0.4)
      await c.espera(20)
      sala.acao("encerrar")
    },
  }

  async function subir(grupos) {
    // onto the platforms, a few at a time
    let k = 0
    const pulos = []
    for (const p of grupos) {
      const quem = p.gente.map(ator).filter(Boolean).slice(0, 12)
      const ps = pontos(quem.length)
      quem.forEach((a, i) => {
        const para = V((p.x ?? p.x0) + ps[i].x, p.quer, ps[i].z)
        pulos.push(
          pular(a, para, { atraso: 0.1 + k++ * 0.07, dur: 0.75 + sorte(0, 0.15) }).then(() => {
            a.onde = "plataforma"
            som?.pop(k % 5)
            etiqueta(a, a.login, { classe: "miuda" })
          }),
        )
      })
    }
    await Promise.all(pulos)
  }

  async function revelarOpcoes(j) {
    const { certa, valores, ganhos } = j.resultado
    const n = j.pergunta.opcoes.length
    const vale = plataformas.slice(0, n)
    vale.forEach((p, i) => {
      p.grupo.visible = true
      p.x = n < 4 ? (i - (n - 1) / 2) * 2.9 : p.x0
      p.gente = Object.keys(valores).filter((l) => valores[l] === i)
    })
    plataformas.slice(n).forEach((p) => (p.grupo.visible = false))
    porOpcoes(j)
    opcoes.classList.add("parada")
    mostrar(opcoes, true)
    c.desliza(...PALCO, 0.9)
    som?.passa()
    if (!sombraDe) pintar({ grande: "Tempo!", alto: 280 })
    await subir(vale)
    vale.forEach((p) => rotular(p, LETRAS[p.i], { conta: p.gente.length }))
    await c.espera(0.7)
    // the wrong ones, from the emptiest to the fullest: whoever is with the crowd suffers the longest
    const erradas = vale.filter((p) => p.i !== certa).sort((a, b) => a.gente.length - b.gente.length)
    if (!sombraDe && !imagem) pintar({ grande: "?", alto: 420, cor: "#ffd166" })
    som?.abaixa(6, 0.15)
    for (const p of erradas) {
      const com = p.gente.some(ator)
      const seg = com ? 1.5 : 0.5
      if (com) {
        som?.rufo(seg)
        for (const o of vale) if (!o.aberta) for (const l of o.gente) ator(l)?.cara("susto")
      }
      await c.espera(seg)
      const caidos = p.gente.map(ator).filter((a) => a?.onde === "plataforma")
      caidos.forEach((a, i) => cair(a, 0.1 + i * 0.05))
      rotular(p, LETRAS[p.i], { conta: p.gente.length, apagada: true })
      opcoes.children[p.i]?.classList.add("errada")
      if (com) som?.susto(0.7)
      await abrir(p)
      await c.espera(com ? 0.9 : 0.1)
    }
    const p = vale[certa]
    opcoes.children[certa]?.classList.add("certa")
    if (!sombraDe) pintar({ grande: j.pergunta.opcoes[certa], fundo: "#0a6b48" })
    sombraDe?.mostrar()
    rotular(p, j.pergunta.opcoes[certa], { conta: p.gente.length })
    // long enough to read it below, then the picture is theirs
    await c.espera(sombraDe ? 1.6 : 0.7)
    festejar(p, ganhos)
  }

  async function revelarNumero(j) {
    const { certa, valores, ganhos } = j.resultado
    const grupos = new Map()
    for (const [l, v] of Object.entries(valores)) grupos.set(v, [...(grupos.get(v) ?? []), l])
    const perto = [...grupos.keys()].sort((a, b) => Math.abs(a - certa) - Math.abs(b - certa)).slice(0, 4)
    // side by side by the number, not by who's right
    const ordem = [...perto].sort((a, b) => a - b)
    const n = ordem.length
    plataformas.forEach((p, i) => {
      p.grupo.visible = i < n
      p.x = (i - (n - 1) / 2) * (n < 4 ? 2.9 : 2.64)
      p.valor = ordem[i]
      p.gente = grupos.get(ordem[i]) ?? []
      rotular(p, PONTOS.format(ordem[i] ?? 0))
    })
    const vale = plataformas.slice(0, n)
    for (const a of atores()) visto(a, false)
    c.desliza(...PALCO, 0.9)
    som?.passa()
    pintar({ grande: n ? "Os mais perto" : "Ninguém respondeu", alto: 190 })
    await subir(vale)
    await c.espera(0.8)
    pintar({ grande: "?", alto: 420, cor: "#ffd166" })
    som?.abaixa(7, 0.15)
    const menor = Math.abs((perto[0] ?? 0) - certa)
    for (const p of [...vale].sort((a, b) => Math.abs(b.valor - certa) - Math.abs(a.valor - certa))) {
      if (Math.abs(p.valor - certa) === menor) continue
      som?.rufo(1.2)
      await c.espera(1.2)
      p.gente.map(ator).filter((a) => a?.onde === "plataforma").forEach((a, i) => cair(a, 0.1 + i * 0.05))
      rotular(p, PONTOS.format(p.valor), { apagada: true })
      som?.susto(0.6)
      await abrir(p)
      await c.espera(0.6)
    }
    pintar({ grande: PONTOS.format(certa), pequeno: menor === 0 && n ? "Na mosca!" : "", fundo: "#0a6b48", alto: 330 })
    vale.filter((p) => Math.abs(p.valor - certa) === menor).forEach((p) => festejar(p, ganhos))
  }

  function festejar(p, ganhos) {
    if (certaNaTela) return
    const quem = p.gente.map(ator).filter((a) => a?.onde === "plataforma")
    for (const e of [topo, opcoes]) mostrar(e, false)
    som?.certo()
    c.treme(0.3)
    p.fita.material.color.set("#ffffff")
    if (!quem.length) return void som?.errado()
    som?.aplauso(3.5, 0.75)
    som?.rugido(3, 0.45)
    c.confete({ x: p.x ?? p.x0, y: altura(p) + 2.6, w: 2.4, d: 1.4, n: 90 })
    const x = p.x ?? p.x0
    c.desliza([x * 0.72, 2.45, 5.9], [x * 0.94, 1.75, 0], 36, 0.9)
    quem.forEach((a, i) => {
      c.espera(sorte(0, 0.35)).then(() => {
        a.cara("feliz").tocar(um(TOMBOS), { transicao: 0.2 })
        etiqueta(a, `${a.login} +${PONTOS.format(ganhos[a.login] ?? 0)}`, { classe: "ganho" })
      })
    })
    for (const a of atores()) if (a.onde === "casa") c.espera(sorte(0, 0.8)).then(() => a.onde === "casa" && a.cara("sorriso").tocar(um(["vibrar", "alegria", "em_pe"])))
  }

  // ---------- who has answered ----------
  let prontos = new Set()
  let fecho = 0
  function agendarFecho(ms) {
    clearTimeout(fecho)
    fecho = setTimeout(() => sala.acao("fechar"), ms)
  }
  function responderam(j) {
    const novos = new Set(j.prontos)
    for (const l of novos) if (!prontos.has(l) && ator(l)) visto(ator(l), true)
    prontos = novos
    // everyone has: no reason to wait for the clock
    const sala_ = sala.estado.gente.filter((l) => l !== APRESENTADOR)
    if (j.fase === "escolha" && sala_.length && sala_.every((l) => novos.has(l))) agendarFecho(900)
  }

  let vista = ""
  return {
    mudou(j) {
      const agora = `${j.id}:${j.rodada}:${j.fase}`
      if (agora === vista) return void (j.fase === "escolha" && responderam(j))
      vista = agora
      c.fase()
      if (j.fase === "escolha" || j.fase === "leitura") prontos = new Set()
      if (j.fase === "placar") return FASES.placar(j)
      FASES[j.fase]?.(j)
    },
    gente,
    /** The room open with no game: the studio waiting. */
    vazio() {
      vista = ""
      c.fase()
      arrumar()
      limpar()
      chamada.replaceChildren(el("p", "t", "Entra pra jogar"), Object.assign(new Image(), { src: "jogos/qr.svg", alt: "" }), el("p", "e", "muanlartins.com.br/jogar"), (contaEl = el("p", "c")))
      contaEl.textContent = plural([...ocupado.keys()].length, "pessoa na sala", "pessoas na sala")
      mostrar(chamada, true)
      pintar({ grande: "Quiz da live", alto: 210 })
      c.corte([-1.6, 3.0, 10.2], [-1.6, 2.5, -1.2], 40)
      tocarFundo(100, 0.4)
    },
    apresentador: () => host,
    descartar() {
      clearInterval(relogio)
      clearTimeout(fecho)
      som?.pararLaco()
      hud.replaceChildren()
    },
  }
}
