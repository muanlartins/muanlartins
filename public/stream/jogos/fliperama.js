// The lobby between the live's games (Luan, 2027-01-01: "pra que não caia sempre no primeiro jogo"; "Um fliperama faz
// bastante sentido"): an arcade (scripts/jogos/blender/fliperama.py) with a machine per game, each playing the game itself on
// its screen. Whoever votes on /jogar walks to the machine they picked, so the vote is the crowd; those who haven't
// stand nearer to the camera. The stream closes the vote on the dock: fifteen seconds, the machine with the most people lights
// up alone and its game is called (infra/sala/lobby.mjs decides; this is its clock).
import { limitar, sorte, um } from "./cena3d.js"
import { arco, celulas, enfileirar, melhorCelula } from "./fliperama/maquinas.js"
import { nomeDoJogo } from "./painel.js"
import { criarEtiquetas } from "./plateia.js"
import { criarGrito, el, mostrar } from "./tela.js"

export const ESCALA = 1.95
const MAX = 40
const VOTANDO = [["em_pe", "sorriso"], ["trocar_peso", "sorriso"], ["conversar", "feliz"], ["em_pe", "confiante"], ["trocar_peso", "neutro"]]
const FESTA = [["vibrar", "grito"], ["alegria", "riso"], ["pular_de_alegria", "grito"], ["acenar_alto", "sorriso"]]
// TODO(Luan): rascunho dos textos
const TEXTO = { convite: "Vota no próximo jogo", fecha: "Últimos votos!", empate: "Empatou! Sorteando…", duelo: "Duelo", faltou: "Falta gente pra esse jogo", descanso: "acabou de rolar" }

const TELA_V = "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }"
// a tube's picture: the sheet's frame, its lines, darker at the corners, a flash as it turns on
const TELA_F = `varying vec2 u; uniform sampler2D mapa; uniform float quadro, liga, t, forca;
  void main(){
    vec2 c = u - .5; vec2 p = u + c * dot(c, c) * .10;
    float y = abs(u.y - .5) * 2.;
    vec2 q = clamp(p, .004, .996);
    vec2 cel = vec2(mod(quadro, 4.), 3. - floor(quadro / 4.));
    vec3 cor = texture2D(mapa, (cel + q) / 4.).rgb;
    cor *= .90 + .10 * sin(u.y * 420.);
    cor *= 1. - dot(c, c) * .75;
    cor *= 1.12 * forca;
    vec3 apagada = vec3(.012, .016, .045) + .02 * smoothstep(.9, .2, distance(u, vec2(.25, .85)));
    float abre = step(y, smoothstep(0., .7, liga));
    cor = mix(apagada, cor + (1. - smoothstep(.5, 1., liga)) * .8 * step(.01, liga), abre * step(.01, liga));
    gl_FragColor = vec4(cor, 1.);
    #include <colorspace_fragment>
  }`

export async function montar({ c, som, hud, sala }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const set = await c.cenario("fliperama")
  c.sombras({ w: 19, d: 12, z: 1.8, y: 0.012, forca: 0.5, luz: [-2.5, 8, 6], alcance: 9.5 })
  // the whole room: as near as `n` machines let it be
  let larga = null
  const larguraDe = (n) => {
    const z = Math.min(13.4, Math.max(10.6, 1.6 * n + 0.3))
    return [[0, 3.1 + z * 0.085, z], [0, 1.78, 0], 34]
  }
  c.corte(...(larga = larguraDe(8)))
  const marca = Object.fromEntries(set.marcas.filter((m) => m.nome !== "frente").map((m) => [m.nome, m]))
  const fonte = getComputedStyle(document.body).fontFamily
  await document.fonts?.ready

  // ---------- the machines ----------
  const mancha = (() => {
    const t = document.createElement("canvas")
    t.width = t.height = 128
    const g = t.getContext("2d")
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64)
    r.addColorStop(0, "rgba(255,255,255,1)")
    r.addColorStop(0.5, "rgba(255,255,255,0.45)")
    r.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(t)
  })()
  const geoTela = new THREE.PlaneGeometry(marca.tela.w, marca.tela.h)
  const geoLetreiro = new THREE.PlaneGeometry(marca.letreiro.w, marca.letreiro.h)
  const geoChao = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  /** A name as the sign has it: as big as fits, in one line or two. */
  function escrever(g, texto, w, h, max) {
    const palavras = texto.split(" ")
    let linhas = [texto]
    let maior = 0
    for (let k = 0; k < palavras.length; k++) {
      const l = k ? [palavras.slice(0, k).join(" "), palavras.slice(k).join(" ")] : [texto]
      g.font = `700 100px ${fonte}`
      const t = Math.min(max, (h / l.length) * 0.98, (100 * w) / Math.max(...l.map((x) => g.measureText(x).width)))
      if (t > maior) [maior, linhas] = [t, l]
    }
    g.font = `700 ${maior}px ${fonte}`
    g.textAlign = "center"
    g.textBaseline = "middle"
    return linhas.map((x, i) => [x, (i - (linhas.length - 1) / 2) * maior * 0.94, maior])
  }
  function letreiro({ id, cor, luz }) {
    const t = document.createElement("canvas")
    t.width = 1024
    t.height = Math.round((1024 * marca.letreiro.h) / marca.letreiro.w)
    const g = t.getContext("2d")
    const [w, h] = [t.width, t.height]
    const claro = new THREE.Color(luz).getHSL({}).l > 0.5
    g.fillStyle = luz
    g.fillRect(0, 0, w, h)
    g.fillStyle = cor
    g.globalAlpha = 0.9
    for (let k = -1; k < 9; k++) if (k < 1 || k > 6) g.beginPath(), g.moveTo(k * 130, h), g.lineTo(k * 130 + 70, h), g.lineTo(k * 130 + 70 + h, 0), g.lineTo(k * 130 + h, 0), g.fill()
    g.globalAlpha = 1
    for (const [x, y] of escrever(g, nomeDoJogo(id), w - 90, h - 24, 190)) {
      g.lineJoin = "round"
      g.lineWidth = 26
      g.strokeStyle = claro ? "#0b1440" : "#fff6dc"
      g.strokeText(x, w / 2, h / 2 + y + 6)
      g.fillStyle = claro ? "#ffffff" : luz
      g.fillText(x, w / 2, h / 2 + y + 6)
    }
    const m = new THREE.CanvasTexture(t)
    m.colorSpace = THREE.SRGBColorSpace
    m.anisotropy = 8
    return m
  }
  /** The screen's sheet with only the name on it: for a game not filmed yet, and until the film comes. */
  function cartaz({ id, cor }) {
    const t = document.createElement("canvas")
    t.width = 1280
    t.height = 960
    const g = t.getContext("2d")
    for (let k = 0; k < 16; k++) {
      g.save()
      g.translate((k % 4) * 320, Math.floor(k / 4) * 240)
      g.fillStyle = cor
      g.fillRect(0, 0, 320, 240)
      g.fillStyle = "rgba(0,0,40,0.55)"
      g.fillRect(0, 0, 320, 240)
      g.fillStyle = "#ffffff"
      for (const [x, y] of escrever(g, nomeDoJogo(id), 280, 190, 70)) g.fillText(x, 160, 120 + y + Math.sin((k / 16) * 6.28) * 8)
      g.restore()
    }
    const m = new THREE.CanvasTexture(t)
    m.colorSpace = THREE.SRGBColorSpace
    return m
  }
  const maquinas = new Map() // id → machine
  let lobby = null
  let indo = false // into a machine's screen: what is said from now on is of the next vote
  let vencendo = null
  function construir(dados) {
    const grupo = new THREE.Group()
    const corpo = new THREE.Mesh(set.soltos.corpo.geometry, set.soltos.corpo.material.clone())
    const pecas = new THREE.Mesh(set.soltos.pecas.geometry, set.soltos.pecas.material.clone())
    const tela = new THREE.Mesh(geoTela, new THREE.ShaderMaterial({ vertexShader: TELA_V, fragmentShader: TELA_F, uniforms: { mapa: { value: cartaz(dados) }, quadro: { value: 0 }, liga: { value: 0 }, t: { value: 0 }, forca: { value: 1 } } }))
    tela.position.set(marca.tela.x, marca.tela.y, marca.tela.z)
    tela.rotation.x = -marca.tela.lean
    new THREE.TextureLoader().load(new URL(`./fliperama/${dados.id}.webp`, import.meta.url).href, (t) => {
      t.colorSpace = THREE.SRGBColorSpace
      t.generateMipmaps = false
      t.minFilter = THREE.LinearFilter
      tela.material.uniforms.mapa.value.dispose()
      tela.material.uniforms.mapa.value = t
    }, undefined, () => {})
    const nome = new THREE.Mesh(geoLetreiro, new THREE.MeshBasicMaterial({ map: letreiro(dados) }))
    nome.position.set(marca.letreiro.x, marca.letreiro.y, marca.letreiro.z)
    const sombra = new THREE.Mesh(geoChao, new THREE.MeshBasicMaterial({ map: mancha, color: "#02041c", transparent: true, opacity: 0.85, depthWrite: false }))
    sombra.scale.set(2.1, 1, 1.9)
    sombra.position.set(0, 0.011, 0.05)
    const brilho = new THREE.Mesh(geoChao, new THREE.MeshBasicMaterial({ map: mancha, color: dados.cor, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }))
    brilho.scale.set(2.3, 1, 2.6)
    brilho.position.set(0, 0.014, 1.5)
    grupo.add(corpo, pecas, tela, nome, sombra, brilho)
    c.cena.add(grupo)
    const conta = el("div", "fl-conta cortado")
    contas.append(conta)
    return { ...dados, grupo, corpo, pecas, tela, nome, brilho, conta, base: new THREE.Color(dados.cor), luz3d: 0, quer: 1, fase: sorte(0, 16), x: 0, z: 0, giro: 0, n: 0 }
  }
  function derrubar(m) {
    m.grupo.removeFromParent()
    for (const o of m.grupo.children) for (const t of [o.material.map, o.material.uniforms?.mapa.value]) if (t && t !== mancha && t !== set.soltos.corpo.material.map) t.dispose()
    for (const o of m.grupo.children) o.material.dispose()
    m.conta.remove()
  }
  const contas = el("div", "fl-contas")
  hud.append(contas)
  let vistas = ""
  let pronta = false // (whoever is here as it opens is already at their place)
  let focada = null // the machine the camera is on
  function arrumar(ids) {
    const lista = enfileirar(ids)
    const chave = lista.map((m) => m.id).join()
    if (chave === vistas) return
    vistas = chave
    for (const [id, m] of maquinas) if (!ids.includes(id)) derrubar(m), maquinas.delete(id)
    const lugares = arco(lista.length)
    larga = larguraDe(lista.length)
    if (!focada && !vencendo) pronta ? c.desliza(...larga, 1.2) : c.corte(...larga)
    lista.forEach((d, i) => {
      const nova = !maquinas.has(d.id)
      if (nova) maquinas.set(d.id, construir(d))
      const m = maquinas.get(d.id)
      Object.assign(m, lugares[i])
      m.grupo.position.set(m.x, 0, m.z)
      m.grupo.rotation.y = m.giro
    })
  }
  const daFrente = (m, d, y) => V(m.x + Math.sin(m.giro) * d, y, m.z + Math.cos(m.giro) * d)

  // ---------- the page over it ----------
  const gritar = criarGrito(hud)
  const etiquetas = criarEtiquetas({ c, hud })
  const convite = el("div", "fl-convite cortado")
  const resumo = el("p", "fl-resumo")
  const texto = el("div")
  texto.append(el("p", "t", TEXTO.convite), el("p", "e", "muanlartins.com.br/jogar"), resumo)
  convite.append(Object.assign(new Image(), { src: "jogos/qr.svg", alt: "" }), texto)
  const relogio = el("div", "fl-relogio cortado")
  const segundos = el("b")
  relogio.append(el("span", "", TEXTO.fecha), segundos)
  const quem = el("div", "fl-quem cortado")
  hud.append(convite, relogio, quem)
  mostrar(convite, true)

  // ---------- the people ----------
  const grade = celulas()
  const pessoas = new Map() // login → { voto, celula, a, rota }
  const noAr = () => c.relogio.t
  const livres = () => {
    const t = new Set([...pessoas.values()].map((p) => p.celula))
    return grade.filter((x) => !t.has(x))
  }
  const giroDe = (p) => {
    const m = maquinas.get(p.voto)
    // three in four turn round to the camera; the rest watch their machine
    return m && p.olhaTela ? Math.atan2(m.x - p.celula.x, m.z - p.celula.z) : limitar(-p.celula.x * 0.06, -0.5, 0.5) + p.torto
  }
  function animar(p, lista = VOTANDO) {
    const [clipe, exp] = um(lista)
    p.a.cara(exp).tocar(clipe, { de: sorte(0, 2), vel: sorte(0.88, 1.12), transicao: 0.45 })
    p.vida = noAr() + sorte(3.5, 9)
    if (lista === VOTANDO) p.olhaTela = p.voto && Math.random() < 0.22
  }
  function assentar(p) {
    p.rota = null
    Object.assign(p.a.pos, { x: p.celula.x, y: 0, z: p.celula.z })
    p.a.giro = giroDe(p)
    animar(p)
  }
  async function chegar(login) {
    const p = { login, voto: null, celula: null, a: null, rota: null, vida: 0, torto: sorte(-0.16, 0.16) }
    pessoas.set(login, p)
    p.voto = votos()[login] ?? null
    p.celula = melhorCelula(livres(), maquinas.get(p.voto))
    const a = await c.pessoa(login)
    if (pessoas.get(login) !== p) return
    if (!a) return pessoas.delete(login)
    p.a = a
    p.anda = (a.boneco.passada?.("andar") || 0) * ESCALA || 1
    p.trota = (a.boneco.passada?.("trote") || 0) * ESCALA || 2
    // for the lobby's own marks (photo, labels)
    a.lugar = p.celula
    if (!pronta) assentar(p)
    else {
      const s = p.celula.x < 0 ? -1 : 1
      a.pos.set(s * 6.2, 0, 7.4)
      a.giro = -s * 1.5
      ir(p)
      som?.pop(pessoas.size)
    }
    a.raiz.visible = true
    nomear(p)
  }
  /** On foot to their place; a long way, at a trot. */
  function ir(p, { festa = false } = {}) {
    const de = p.a.pos
    const longe = Math.hypot(p.celula.x - de.x, p.celula.z - de.z)
    if (longe < 0.1) return assentar(p)
    const trote = longe > 3.2
    p.rota = { v: 0, max: trote ? p.trota * 1.05 : p.anda * 1.3, nominal: trote ? p.trota : p.anda, festa, parado: 0 }
    p.a.cara("feliz").tocar(trote ? "trote" : "andar", { de: sorte(0, 1), transicao: 0.25 })
  }
  function andar(p, dt) {
    const { a, rota: r, celula } = p
    const dx = celula.x - a.pos.x
    const dz = celula.z - a.pos.z
    const falta = Math.hypot(dx, dz)
    if (falta < 0.05) {
      p.rota = null
      p.chegouEm = noAr()
      a.pos.set(celula.x, 0, celula.z)
      a.vel = 1
      if (r.festa) {
        p.olhaTela = false
        a.cara("grito").tocar(um(["pular_de_alegria", "vibrar"]), { uma: true, depois: "em_pe", transicao: 0.2 })
        p.vida = noAr() + 3
      } else animar(p)
      return
    }
    // round whoever is in the way
    let fx = dx / falta
    let fz = dz / falta
    if (falta > 0.7)
      for (const q of pessoas.values()) {
        if (q === p || !q.a) continue
        const ex = a.pos.x - q.a.pos.x
        const ez = a.pos.z - q.a.pos.z
        const d = Math.hypot(ex, ez)
        if (d > 0.95 || d < 0.01 || (ex * fx + ez * fz) / d > 0.3) continue
        const f = ((0.95 - d) / 0.95) * 1.7
        const lado = ex * fz - ez * fx < 0 ? -1 : 1 // past them on the side already theirs
        fx += (ex / d) * f * 0.5 + fz * lado * f
        fz += (ez / d) * f * 0.5 - fx * lado * f
      }
    const n = Math.hypot(fx, fz) || 1
    const alvo = Math.min(r.max, Math.sqrt(2 * 3.2 * falta) + 0.1)
    r.v += limitar(alvo - r.v, -8 * dt, 4 * dt)
    const passo = Math.min(falta, r.v * dt)
    a.pos.x += (fx / n) * passo
    a.pos.z = Math.max(a.pos.z + (fz / n) * passo, -1.45)
    a.vel = limitar(r.v / r.nominal, 0.5, 1.5)
    girar(a, Math.atan2(fx, fz), dt, 9)
  }
  function girar(a, para, dt, k = 5) {
    const d = Math.atan2(Math.sin(para - a.giro), Math.cos(para - a.giro))
    a.giro += d * (1 - Math.exp(-dt * k))
  }
  const nomear = (p, sim = !p.voto) => p.a && etiquetas.por(p.a, sim ? p.login : null, { classe: p.voto ? "votou" : "miuda" })
  c.aCada((dt, t) => {
    for (const p of pessoas.values()) {
      if (!p.a) continue
      if (p.rota) andar(p, dt)
      else {
        girar(p.a, giroDe(p), dt)
        if (t > p.vida && !p.a.uma) animar(p, vencendo && p.voto === vencendo ? FESTA : VOTANDO)
      }
      // the name of who has just voted goes with them to their machine, and a moment there
      if (p.etiqueta && !p.rota && t > p.chegouEm + 2.5 && focada !== p.voto) (p.etiqueta = false), nomear(p, false)
    }
  })

  // ---------- the vote ----------
  let fecho = 0
  let vistoFecha = false
  const votos = () => lobby?.votos ?? {}
  function votacao(l) {
    if (!l || indo) return
    lobby = l
    arrumar([...new Set([...l.opcoes, ...(l.ultimo && !l.fora.includes(l.ultimo) ? [l.ultimo] : [])])])
    const conta = {}
    for (const j of Object.values(l.votos)) conta[j] = (conta[j] ?? 0) + 1
    const maior = Math.max(0, ...Object.values(conta))
    for (const m of maquinas.values()) {
      const vale = l.opcoes.includes(m.id)
      const n = conta[m.id] ?? 0
      if (n !== m.n || vale !== m.vale) {
        m.conta.textContent = !vale ? TEXTO.descanso : n || ""
        m.conta.classList.toggle("descanso", !vale)
        if (n > m.n && pronta) m.conta.animate([{ scale: 1.5 }, { scale: 1 }], { duration: 350, easing: "cubic-bezier(.2,.8,.2,1)" })
      }
      Object.assign(m, { n, vale })
      m.conta.classList.toggle("frente", n > 0 && n === maior)
      if (!vencendo) m.quer = vale ? 1 : 0
    }
    for (const p of pessoas.values()) {
      const agora = l.votos[p.login] ?? null
      if (agora === p.voto) continue
      p.voto = agora
      const antes = p.celula
      p.celula = null
      p.celula = melhorCelula(livres(), maquinas.get(agora)) ?? antes
      if (!p.a) continue
      p.a.lugar = p.celula
      if (agora) {
        p.etiqueta = true
        som?.ficha()
      }
      nomear(p, true)
      ir(p, { festa: Boolean(agora) })
    }
    resumir()
    // ---------- its clock ----------
    clearTimeout(fecho)
    const fechando = l.fecha && !l.vencedor
    mostrar(relogio, Boolean(fechando))
    if (fechando) {
      if (!vistoFecha) voltarALarga(1.4), som?.rufo(1)
      fecho = setTimeout(() => sala.votacao("apurar"), Math.max(0, l.fecha - performance.now()) + 250)
    }
    vistoFecha = Boolean(fechando)
    if (l.vencedor && l.vencedor !== vencendo) vencer(l)
    else if (!l.vencedor && vencendo) soltar()
  }
  function resumir() {
    const n = pessoas.size
    const v = Object.keys(votos()).filter((x) => pessoas.has(x)).length
    resumo.textContent = !n ? "Chega mais!" : v ? `${v} de ${n} ${v === 1 ? "votou" : "votaram"}` : `${n} na sala`
  }
  let ultimoSeg = null
  c.aCada(() => {
    if (!vistoFecha || !lobby?.fecha) return void (ultimoSeg = null)
    const s = Math.max(0, Math.ceil((lobby.fecha - performance.now()) / 1000))
    if (s === ultimoSeg) return
    ultimoSeg = s
    segundos.textContent = s
    relogio.classList.toggle("fim", s <= 5)
    if (s <= 5 && s > 0) som?.tique(true)
  })

  /** The winner: between those tied the light jumps about first; then it's alone lit, its people celebrate, and its game is called. */
  async function vencer(l) {
    vencendo = l.vencedor
    const m = maquinas.get(l.vencedor)
    const esta = () => vencendo === l.vencedor && lobby?.vez === l.vez
    c.fase()
    mostrar(convite, false)
    const so = (id) => maquinas.forEach((x) => (x.quer = x.id === id ? 1.15 : 0.16))
    if (l.empate?.length > 1) {
      gritar(TEXTO.empate, "", 2600)
      const n = 12
      for (let k = 0; k < n && esta(); k++) {
        // it ends on the one drawn
        const i = (l.empate.indexOf(l.vencedor) - (n - 1 - k) + n * l.empate.length) % l.empate.length
        so(l.empate[i])
        som?.tique(k === n - 1)
        await c.espera(0.1 + (k / n) ** 2 * 0.36)
      }
    }
    if (!esta()) return
    so(l.vencedor)
    som?.fanfarra()
    for (const p of pessoas.values()) if (p.a && p.voto === l.vencedor && !p.rota) animar(p, FESTA)
    if (m) {
      c.desliza(daFrente(m, 7, 2.6), daFrente(m, 0.3, 1.28), 32, 1.5)
      c.confete({ x: m.x, y: 3.6, z: m.z + 1.6, w: 5, d: 2.5, n: 170, cores: [m.cor, m.luz, "#f4f5f7", "#ffd166"] })
    }
    gritar(nomeDoJogo(l.vencedor), "", 2900)
    if (l.duelo?.length === 2) {
      quem.replaceChildren(el("span", "", TEXTO.duelo), el("b", "", `${l.duelo[0]} × ${l.duelo[1]}`))
      mostrar(quem, true)
    }
    await c.espera(4.2)
    if (esta() && l.duelo && l.duelo.length < 2) return gritar(TEXTO.faltou, "", 4000) // the stream picks the two on the dock
    if (esta()) sala.novo(l.vencedor, l.duelo ?? [], l.vencedor === "quiz" ? { conjunto: l.conjunto } : {})
  }
  function soltar() {
    vencendo = null
    for (const m of maquinas.values()) m.quer = m.vale ? 1 : 0
    mostrar(convite, true)
    mostrar(quem, false)
    voltarALarga(1.2)
  }

  // ---------- the camera: the whole room, then a machine at a time with whoever picked it ----------
  let proximo = 9
  let fila = []
  function focar(id) {
    const antes = focada
    focada = id
    for (const p of pessoas.values()) if (p.a && p.voto && (p.voto === id || p.voto === antes)) nomear(p, p.voto === id || Boolean(p.etiqueta))
    contas.classList.toggle("perto", Boolean(id))
  }
  function voltarALarga(seg = 1.8) {
    focar(null)
    c.desliza(...larga, seg)
    proximo = noAr() + seg + 9
  }
  function passear() {
    if (vencendo || vistoFecha) return
    if (!focada && !fila.length) {
      const com = [...maquinas.values()].filter((m) => m.vale && m.n)
      // the two or three with the most people; nobody voted yet: a look at what there is
      fila = com.length ? com.sort((a, b) => b.n - a.n).slice(0, 3).map((m) => m.id) : [...maquinas.values()].filter((m) => m.vale).sort(() => Math.random() - 0.5).slice(0, 2).map((m) => m.id)
      fila.sort((a, b) => maquinas.get(a).x - maquinas.get(b).x)
    }
    const m = maquinas.get(fila.shift())
    if (!m) return voltarALarga()
    focar(m.id)
    c.desliza(daFrente(m, 6.1, 2.5), daFrente(m, 0.4, 1.38), 31, 1.7)
    proximo = noAr() + 1.7 + 4.6
  }
  c.aCada((dt, t) => {
    if (t > proximo && !indo) passear()
    // into the screen: nobody's head in the way
    if (indo) for (const a of c.atores()) if (Math.hypot(a.pos.x - c.camera.position.x, a.pos.z - c.camera.position.z) < 2.4) a.raiz.visible = false
    for (const m of maquinas.values()) {
      m.luz3d += (m.quer - m.luz3d) * (1 - Math.exp(-dt * (m.quer > m.luz3d ? 5 : 8)))
      const l = m.luz3d
      const u = m.tela.material.uniforms
      u.liga.value = limitar((l - 0.2) * 1.4)
      u.forca.value = Math.max(0.35, l)
      u.quadro.value = Math.floor((m.fase + t * 5) % 16)
      const k = 0.34 + 0.66 * l
      m.corpo.material.color.copy(m.base).multiplyScalar(k * 1.1)
      m.pecas.material.color.setScalar(k)
      m.nome.material.color.setScalar(0.13 + 0.92 * l)
      m.brilho.material.opacity = 0.5 * l * (0.92 + 0.08 * Math.sin(t * 2 + m.fase))
    }
    if (vencendo) for (const x of set.mats.values()) x.color?.setScalar(x.color.r + (0.5 - x.color.r) * (1 - Math.exp(-dt * 4)))
    else for (const x of set.mats.values()) x.color?.setScalar(x.color.r + (1 - x.color.r) * (1 - Math.exp(-dt * 4)))
  })
  c.depois(() => {
    for (const m of maquinas.values()) {
      const sim = m.conta.textContent !== "" && !indo
      m.conta.style.visibility = sim ? "" : "hidden"
      if (!sim) continue
      const p = c.naTela(daFrente(m, 0.3, 2.86))
      // (up close the sign's top is out of the picture: the count stays in it)
      m.conta.style.transform = `translate(${p.x.toFixed(1)}px, ${Math.max(p.y, 84).toFixed(1)}px) translate(-50%, -100%)`
    }
  })

  if (som) {
    const { tom, chiado, nota, agora } = som
    /** A coin down the slot: a vote. */
    som.ficha ??= () => {
      const t = agora()
      tom(nota(83), t, 0.08, { tipo: "square", ganho: 0.07, corte: 5200 })
      tom(nota(88), t + 0.075, 0.42, { tipo: "square", ganho: 0.07, corte: 5200, eco: 0.3 })
    }
    som.entrada ??= () => {
      const t = agora()
      chiado(t, 0.9, { freq: 300, ate: 6000, tipo: "bandpass", q: 1.2, ganho: 0.28, ataque: 0.6 })
      for (let i = 0; i < 9; i++) tom(nota(60 + i * 4), t + i * 0.07, 0.12, { tipo: "square", ganho: 0.05, corte: 4200 })
    }
  }
  c.espera(3, { fica: true }).then(() => (pronta = true))
  return {
    votacao,
    gente(lista) {
      const quer = lista.slice(0, MAX)
      for (const l of [...pessoas.keys()]) if (!quer.includes(l)) pessoas.delete(l), c.sair(l)
      for (const l of quer) if (!pessoas.has(l)) chegar(l)
      resumir()
    },
    mudou() {},
    vazio() {},
    /** A game was called: into its machine's screen, and the scene changes there. */
    async partir(nome) {
      const m = maquinas.get(nome)
      if (!m) return
      indo = true
      vencendo ??= nome
      c.fase()
      focar(null)
      etiquetas.limpar()
      for (const e of [convite, relogio, quem]) mostrar(e, false)
      gritar("")
      maquinas.forEach((x) => (x.quer = x === m ? 1.1 : 0.16))
      som?.entrada()
      c.desliza(daFrente(m, 0.95, marca.tela.y + 0.1), daFrente(m, 0.2, marca.tela.y), 34, 1.15, "entra")
      await c.espera(1.1)
    },
    descartar() {
      clearTimeout(fecho)
      hud.replaceChildren()
    },
    espiar: () => ({ pessoas, maquinas }), // (for the tests: window.__jogos.cena.espiar())
  }
}
