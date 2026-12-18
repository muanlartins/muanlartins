// The podium's ceremony (2026-12-18; Luan, through the Oficina: "a cena final, depois que o campeão for declarado,
// com o hino do canal tocando e o pódio aparecendo… as equipes subindo no pódio aos poucos… um momento de receber a
// grande recompensa… eu colocando a medalha no pescoço dos personagens de primeiro, segundo e terceiro lugar… para
// torneio de 1v1, 2v2 ou 3v3"). One 3D scene, as the champions' stage (vivo.js, criarDesenho's outline):
//
//   abertura   the stadium dark, "Pódio", the anthem starting, the camera coming down over an empty stage
//   3º, 2º     each step rising out of the floor with its team on it, a beam in its metal, the camera on it
//   suspense   the lights out, the beams searching, a heartbeat
//   1º         the tallest step in gold, a flash, fireworks, paper, the stadium's roar
//   medalhas   Luan's own character walks in, hops onto each step and puts each one's medal round their neck
//              (bronze, silver, gold), the camera following him; each one celebrates as it goes on
//   final      everyone on the podium, the champions' captain lifting the cup, fireworks, the whole podium in view,
//              then the tournament's best (campeonato.html's .po-destaques) and the scene living on
//
// Without Luan's character (it won't load, or he's on the podium himself) the medals come down from above on their
// ribbons. Three layers in `caixa`: the sky (a 2D canvas: the beams, the fireworks), the 3D, and the names (HTML
// over each head, following the camera). All of it at 30 frames a second, 20 once it's over. The page passes the
// sounds (`som`), so OBS's monitoring and "Abaixa na voz" take them as the rest of the scene's.

const L = 1920
const A = 1080
// The composition's centre on screen: right of OBS's camera (bottom left, x 40–520 from y 705), so the podium's
// left step never goes under it.
const CENTRO_X = 1215
const LARGURA_UTIL = 1280
const H = 1.6 // a character's height standing (a grown-up's build), in the scene's units
const ALTURAS = { 1: 1.05, 2: 0.72, 3: 0.46 }
const PROFUNDIDADE = 1.5
const VAO = 1.0 // between two people on a step
const METAIS = { 1: "#ffd166", 2: "#d7dde8", 3: "#e0975a" }
const ESCUROS = { 1: "#7a5a12", 2: "#5d6678", 3: "#6e3b17" }
const NAVY = "#001447"
const KLEIN = "#002fa7"
const ORDEM = [3, 2, 1] // the reveal's and the medals' order
const ss = Number(new URLSearchParams(location.search).get("podioss")) || 1 // drawn pixels per shown pixel

const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const suave = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))
const saida = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3
// a little past and back (a step settling)
const mola = (k) => {
  k = Math.min(1, Math.max(0, k))
  return 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2
}

/**
 * Plays the ceremony in `caixa` (#tela-podio). `lugares`: [{ n: 1 | 2 | 3, times: [{ nome, pessoas: [{ login,
 * nome, look }] }] }] (3rd may hold two teams: both semifinals' losers); `apresentador`: Luan's look or null;
 * `mods`: { THREE, criarVivo, criarDesenho }; `som(nome)`: the scene's sounds ("hino", "transicao", "impacto",
 * "coracao", "torcida-campeao", "medalha", "fogos", "subida"); `noAr()`: whether to go on (it waits while false);
 * `aoMarco(nome)`: "final" when the destaques may come in; `confete(cores, ms)`. Returns { descartar() } or null
 * without WebGL.
 */
export async function cerimoniaDoPodio(caixa, { lugares, apresentador, mods, som = () => {}, noAr = () => true, aoMarco = () => {}, confete = () => {}, titulo = "Pódio" }) {
  const { THREE, criarVivo, criarDesenho } = mods
  const cor = (h) => new THREE.Color().setHex(parseInt(h.slice(1), 16), THREE.LinearSRGBColorSpace)
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag)
    if (cls) e.className = cls
    if (txt != null) e.textContent = txt
    return e
  }
  const ceu = el("canvas", "po-ceu")
  ceu.width = L
  ceu.height = A
  const tela = el("canvas", "po-3d")
  const rotulos = el("div", "po-rotulos")
  const letreiro = el("div", "po-letreiro")
  const escuro = el("div", "po-escuro")
  let desenho
  try {
    desenho = criarDesenho(tela)
  } catch (e) {
    console.warn("pódio: sem WebGL", e)
    return null
  }
  desenho.renderer.setPixelRatio(ss)
  desenho.renderer.setSize(L, A, false)
  caixa.append(escuro, ceu, tela, rotulos, letreiro)
  const g2 = ceu.getContext("2d")

  const estado = { vivo: true, t0: performance.now() / 1000, fase: "abertura", acabou: false }
  const cena = new THREE.Scene()
  cena.add(new THREE.AmbientLight(0xffffff, 1.4))
  const sol = new THREE.DirectionalLight(0xffffff, 1.6)
  sol.position.set(-3, 8, 6)
  cena.add(sol)

  // --- The stage: an opaque disc (the steps rise out of it), its rim lit -------------------------------------------
  const gradiente = (w, h, desenhar) => {
    const c = document.createElement("canvas")
    c.width = w
    c.height = h
    desenhar(c.getContext("2d"), w, h)
    const t = new THREE.CanvasTexture(c)
    t.anisotropy = 4
    return t
  }
  const chao = new THREE.Mesh(
    new THREE.CircleGeometry(11, 96),
    new THREE.MeshBasicMaterial({
      map: gradiente(1024, 1024, (g, w, h) => {
        const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
        r.addColorStop(0, "#0b2a78")
        r.addColorStop(0.55, "#051d5c")
        r.addColorStop(0.93, "#021242")
        r.addColorStop(0.96, "#2a59d6")
        r.addColorStop(1, "#021242")
        g.fillStyle = r
        g.fillRect(0, 0, w, h)
        // the brand's lattice, faint
        g.strokeStyle = "rgba(133,167,255,0.08)"
        g.lineWidth = 2
        for (let i = -w; i < w * 2; i += 48) {
          g.beginPath()
          g.moveTo(i, 0)
          g.lineTo(i + h, h)
          g.moveTo(i, h)
          g.lineTo(i + h, 0)
          g.stroke()
        }
      }),
    }),
  )
  chao.rotation.x = -Math.PI / 2
  cena.add(chao)

  // --- The steps -----------------------------------------------------------------------------------------------------
  const largura = (n) => Math.max(1.9, n * VAO + 0.55)
  const degraus = {}
  for (const n of [2, 1, 3]) {
    const lugar = lugares.find((l) => l.n === n) ?? { n, times: [] }
    const pessoas = lugar.times.flatMap((t, k) => t.pessoas.map((p) => ({ ...p, time: k })))
    degraus[n] = { n, lugar, pessoas, w: largura(pessoas.length), h: ALTURAS[n], x: 0, sobe: null, alto: -ALTURAS[n] - 0.05 }
  }
  {
    // side by side, the 1st in the middle: 2nd on its left, 3rd on its right
    const d = degraus
    d[1].x = 0
    d[2].x = -(d[1].w / 2 + d[2].w / 2)
    d[3].x = d[1].w / 2 + d[3].w / 2
  }
  const esquerda = degraus[2].x - degraus[2].w / 2
  const direita = degraus[3].x + degraus[3].w / 2
  const meio = (esquerda + direita) / 2
  for (const d of Object.values(degraus)) d.x -= meio

  function frente(d) {
    const pxu = 220
    return gradiente(Math.round(d.w * pxu), Math.round(d.h * pxu), (g, w, h) => {
      const r = g.createLinearGradient(0, 0, 0, h)
      r.addColorStop(0, ESCUROS[d.n])
      r.addColorStop(1, "#000c2e")
      g.fillStyle = r
      g.fillRect(0, 0, w, h)
      // the brand's cut at 45° on the top corners, in the metal
      g.fillStyle = METAIS[d.n]
      g.fillRect(0, 0, w, Math.max(6, h * 0.05))
      const nomes = d.lugar.times.map((t) => t.nome).join(" · ")
      g.fillStyle = METAIS[d.n]
      g.textBaseline = "middle"
      const alta = d.h >= 0.6
      if (alta) {
        const tam = h * 0.5
        g.font = `800 ${tam}px "Space Grotesk", sans-serif`
        g.textAlign = "center"
        g.fillText(String(d.n), w / 2 - tam * 0.12, h * 0.42)
        g.font = `800 ${tam * 0.4}px "Space Grotesk", sans-serif`
        g.fillText("º", w / 2 + tam * 0.3, h * 0.32)
        let nt = h * 0.13
        g.font = `700 ${nt}px "Space Grotesk", sans-serif`
        while (g.measureText(nomes).width > w * 0.9 && nt > 12) g.font = `700 ${(nt -= 2)}px "Space Grotesk", sans-serif`
        g.fillStyle = "#f4f5f7"
        g.fillText(nomes, w / 2, h * 0.8)
      } else {
        const tam = h * 0.66
        g.font = `800 ${tam}px "Space Grotesk", sans-serif`
        g.textAlign = "left"
        const numero = `${d.n}º`
        const nw = g.measureText(numero).width
        let nt = h * 0.24
        g.font = `700 ${nt}px "Space Grotesk", sans-serif`
        while (g.measureText(nomes).width > w - nw - w * 0.16 && nt > 12) g.font = `700 ${(nt -= 2)}px "Space Grotesk", sans-serif`
        const total = nw + w * 0.05 + g.measureText(nomes).width
        const x0 = (w - total) / 2
        g.font = `800 ${tam}px "Space Grotesk", sans-serif`
        g.fillStyle = METAIS[d.n]
        g.fillText(numero, x0, h * 0.56)
        g.font = `700 ${nt}px "Space Grotesk", sans-serif`
        g.fillStyle = "#f4f5f7"
        g.fillText(nomes, x0 + nw + w * 0.05, h * 0.56)
      }
    })
  }
  for (const d of Object.values(degraus)) {
    const lado = new THREE.MeshBasicMaterial({ color: cor(ESCUROS[d.n]) })
    const topo = new THREE.MeshBasicMaterial({ color: cor(METAIS[d.n]) })
    const fundo = new THREE.MeshBasicMaterial({ color: cor("#000c2e") })
    const caixaG = new THREE.BoxGeometry(d.w - 0.02, d.h, PROFUNDIDADE)
    const m = new THREE.Mesh(caixaG, [lado, lado, topo, fundo, new THREE.MeshBasicMaterial({ map: frente(d) }), fundo])
    // a thin glowing edge on the top's front
    const friso = new THREE.Mesh(new THREE.BoxGeometry(d.w - 0.02, 0.035, 0.035), new THREE.MeshBasicMaterial({ color: cor("#ffffff") }))
    friso.position.set(0, d.h / 2, PROFUNDIDADE / 2)
    m.add(friso)
    d.malha = m
    m.position.set(d.x, d.alto, 0)
    cena.add(m)
    // where it will rise: its outline glowing on the floor, its number in it, from the opening on
    const marca = new THREE.Mesh(
      new THREE.PlaneGeometry(d.w + 0.2, PROFUNDIDADE + 0.2),
      new THREE.MeshBasicMaterial({
        map: gradiente(512, Math.round((512 * (PROFUNDIDADE + 0.2)) / (d.w + 0.2)), (g, w, h) => {
          g.strokeStyle = METAIS[d.n]
          g.shadowColor = METAIS[d.n]
          g.shadowBlur = 18
          g.lineWidth = 8
          g.strokeRect(14, 14, w - 28, h - 28)
          g.fillStyle = hexA(METAIS[d.n], 0.12)
          g.fillRect(14, 14, w - 28, h - 28)
          g.shadowBlur = 0
          g.fillStyle = hexA(METAIS[d.n], 0.55)
          g.font = `800 ${h * 0.55}px "Space Grotesk", sans-serif`
          g.textAlign = "center"
          g.textBaseline = "middle"
          g.fillText(String(d.n), w / 2, h / 2 + h * 0.04)
        }),
        transparent: true,
        depthWrite: false,
      }),
    )
    marca.rotation.x = -Math.PI / 2
    marca.position.set(d.x, 0.012, 0)
    marca.material.opacity = 0
    cena.add(marca)
    d.marca = marca
    d.topo = () => d.malha.position.y + d.h / 2
    // where each one stands, in a row across the step, the first drawn (the captain) in the middle
    const n = d.pessoas.length
    const ordem = [...d.pessoas.keys()]
    const meioI = Math.floor((n - 1) / 2)
    const fila = [...ordem.slice(1, meioI + 1), 0, ...ordem.slice(meioI + 1)]
    fila.forEach((i, k) => {
      d.pessoas[i].x = d.x + (k - (n - 1) / 2) * VAO
      d.pessoas[i].z = -0.18
    })
  }

  // --- The people ----------------------------------------------------------------------------------------------------
  const atores = []
  const primeira = (v, ...nomes) => nomes.find((x) => x && v.tem(x)) ?? null
  function novoAtor(look, { login, nome }) {
    const a = { login, nome, v: null, acao: null, desde: 0, x: 0, y: 0, z: 0, giro: 0, visivel: false, pedido: null, pronto: false }
    if (!look?.personagem) return a
    const v = criarVivo(look.personagem, { escala: 1, cor: look.corTime ?? "", chapeu: look.variante, contorno: 0 })
    a.carregou = v.pronto.then((ok) => {
      if (!estado.vivo) return v.descartar()
      if (!ok) return v.descartar()
      v.acao("em_pe", { transicao: 0 })
      v.atualizar(0)
      v.raiz.updateMatrixWorld(true)
      const medida = new THREE.Box3().setFromObject(v.raiz, true)
      a.escala = H / 0.9
      v.raiz.scale.setScalar(a.escala)
      a.pe = -medida.min.y * a.escala
      v.emocao("sorriso")
      a.parado = primeira(v, "parado", "em_pe")
      a.festa = primeira(v, "comemora", "passinho")
      a.titulo = primeira(v, look.reacaoTitulo, "champanhe", "comemora")
      a.taca = primeira(v, "erguer_taca", "comemora")
      a.v = v
      a.pronto = true
      v.raiz.visible = a.visivel
      cena.add(v.raiz)
    })
    atores.push(a)
    return a
  }
  for (const d of Object.values(degraus))
    for (const p of d.pessoas) {
      p.ator = novoAtor(p.look, p)
      p.ator.x = p.x
      p.ator.z = p.z
      p.ator.giro = -p.x * 0.05
      p.degrau = d
      const r = el("div", "po-nome")
      r.append(el("b", null, p.nome))
      r.style.setProperty("--metal", METAIS[d.n])
      rotulos.append(r)
      p.rotulo = r
    }
  const luan = apresentador ? novoAtor(apresentador, { login: "muanlartins", nome: "Luan" }) : null
  if (luan) {
    luan.x = direita - meio + 3.0
    luan.z = 1.6
  }

  /** What `a` plays from now: a clip once (then `depois`), or looping. */
  function tocar(a, nome, { depois = null, transicao = 0.3 } = {}) {
    if (!a.v || !nome) return
    a.pedido = { nome, depois, ate: depois ? performance.now() / 1000 + (a.v.duracao(nome) || 2) - transicao : Infinity, transicao }
  }

  // --- Medals --------------------------------------------------------------------------------------------------------
  const texturasMedalha = {}
  function texturaMedalha(n) {
    return (texturasMedalha[n] ??= gradiente(256, 256, (g, w, h) => {
      const r = g.createRadialGradient(w * 0.38, h * 0.35, 10, w / 2, h / 2, w / 2)
      r.addColorStop(0, "#ffffff")
      r.addColorStop(0.35, METAIS[n])
      r.addColorStop(1, ESCUROS[n])
      g.fillStyle = r
      g.beginPath()
      g.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = ESCUROS[n]
      g.lineWidth = 14
      g.beginPath()
      g.arc(w / 2, h / 2, w / 2 - 22, 0, Math.PI * 2)
      g.stroke()
      g.fillStyle = ESCUROS[n]
      g.font = `800 150px "Space Grotesk", sans-serif`
      g.textAlign = "center"
      g.textBaseline = "middle"
      // the cap's UVs lie across the disc as it hangs: the glyph turned to stand upright
      g.save()
      g.translate(w / 2, h / 2)
      g.rotate(-Math.PI / 2)
      g.fillText("Σ", 0, 8)
      g.restore()
    }))
  }
  const fitaCor = cor(KLEIN)
  function novaMedalha(n) {
    const grupo = new THREE.Group()
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 40), [
      new THREE.MeshBasicMaterial({ color: cor(ESCUROS[n]) }),
      new THREE.MeshBasicMaterial({ map: texturaMedalha(n) }),
      new THREE.MeshBasicMaterial({ color: cor(ESCUROS[n]) }),
    ])
    disco.rotation.x = Math.PI / 2
    disco.position.set(0, -0.3, 0.03)
    grupo.add(disco)
    // the ribbon: two bands from behind the neck down to the medal, in Klein with a white stripe
    for (const lado of [-1, 1]) {
      const fita = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.36), new THREE.MeshBasicMaterial({ color: fitaCor, side: THREE.DoubleSide }))
      fita.position.set(lado * 0.075, -0.15, 0)
      fita.rotation.z = lado * 0.42
      const risca = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 0.36), new THREE.MeshBasicMaterial({ color: cor("#f4f5f7"), side: THREE.DoubleSide }))
      risca.position.z = 0.002
      fita.add(risca)
      grupo.add(fita)
    }
    // its glint, a soft star that flares on as it's given and now and then after
    const brilho = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: gradiente(128, 128, (g, w) => {
          const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
          r.addColorStop(0, "rgba(255,255,255,1)")
          r.addColorStop(0.25, "rgba(255,240,200,0.6)")
          r.addColorStop(1, "rgba(255,240,200,0)")
          g.fillStyle = r
          g.fillRect(0, 0, w, w)
          g.fillStyle = "rgba(255,255,255,0.9)"
          g.fillRect(w / 2 - 1, 4, 2, w - 8)
          g.fillRect(4, w / 2 - 1, w - 8, 2)
        }),
        transparent: true,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    )
    brilho.position.set(0.05, -0.26, 0.08)
    brilho.scale.setScalar(0)
    grupo.add(brilho)
    grupo.userData = { brilho, disco, flare: 0 }
    grupo.scale.setScalar(H / 1.6)
    cena.add(grupo)
    // a medal in the air has a place of its own until someone wears it
    medalhas.push({ grupo, a: null, onde: new THREE.Vector3(0, -50, 0) })
    return grupo
  }
  const v3 = new THREE.Vector3()
  const v3b = new THREE.Vector3()
  /** Where a medal hangs on `a`: under the neck, a little forward, turned with the body. */
  function noPescoco(a, alvo) {
    // the head's parent is the neck; its world place by its own chain (vivo.js's osso() would update the whole body)
    const pescoco = a.v?.cabeca()?.parent
    if (!pescoco) return alvo.set(a.x, (a.preso ? a.preso.topo() : a.y) + H * 0.55, a.z)
    pescoco.getWorldPosition(alvo)
    return alvo.add(v3b.set(Math.sin(a.giro), 0, Math.cos(a.giro)).multiplyScalar(0.1 * (H / 1.6)))
  }

  // --- Camera, the director ----------------------------------------------------------------------------------------
  const camera = new THREE.PerspectiveCamera(30, L / A, 0.1, 200)
  camera.setViewOffset(L, A, -(CENTRO_X - L / 2), 0, L, A)
  const tanMeia = Math.tan(THREE.MathUtils.degToRad(15))
  // the whole podium in view, inside LARGURA_UTIL px, its floor a little over the camera's plate
  const geral = () => {
    const metade = (direita - esquerda) / 2 + 0.6
    const dist = (metade * (L / 1480)) / (tanMeia * (L / A)) + PROFUNDIDADE / 2
    return { pos: [0, 1.1 + dist * 0.17, dist], alvo: [0, 1.05, 0] }
  }
  const plano = {
    abertura: () => {
      const g = geral()
      return { pos: [0, g.pos[1] + 5, g.pos[2] + 6], alvo: [0, 0.6, 0] }
    },
    geral,
    degrau: (n) => {
      const d = degraus[n]
      const dist = Math.max(5.4, ((d.w / 2 + 0.75) * (L / LARGURA_UTIL)) / (tanMeia * (L / A)))
      return { pos: [d.x * 0.9, d.h + 1.5, dist], alvo: [d.x, d.h + 0.95, 0] }
    },
    apresentador: () => ({ pos: [luan.x + 1.4, luan.y + 1.9, luan.z + 5.6], alvo: [luan.x - 0.2, luan.y + 0.95, luan.z - 0.5] }),
  }
  const cam = { pos: new THREE.Vector3(...plano.abertura().pos), alvo: new THREE.Vector3(...plano.abertura().alvo), quer: plano.abertura, rigidez: 1.2, deriva: 0 }
  const corte = (qual, rigidez = 1.6) => {
    cam.quer = qual
    cam.rigidez = rigidez
  }

  // --- The sky: beams and fireworks (2D, behind the 3D) --------------------------------------------------------------
  const fachos = Object.values(degraus).map((d) => ({ d, forca: 0, quer: 0, cor: METAIS[d.n] }))
  const buscas = { forca: 0, quer: 0 } // the suspense's two white beams searching
  const fogos = []
  let flash = 0
  function foguete(cores = ["#ffd166", "#f4f5f7", "#85a7ff"]) {
    const x = CENTRO_X - LARGURA_UTIL / 2 + Math.random() * LARGURA_UTIL
    const y = 90 + Math.random() * 300
    const c = cores[(Math.random() * cores.length) | 0]
    const n = 70 + ((Math.random() * 40) | 0)
    const v = 4 + Math.random() * 3
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const r = v * (0.7 + Math.random() * 0.3)
      fogos.push({ x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r, vida: 1, cor: Math.random() < 0.2 ? "#ffffff" : c, px: x, py: y })
    }
  }
  function projetar(x, y, z) {
    v3.set(x, y, z).project(camera)
    return [((v3.x + 1) / 2) * L, ((1 - v3.y) / 2) * A, v3.z]
  }
  function desenharCeu(dt) {
    g2.clearRect(0, 0, L, A)
    g2.globalCompositeOperation = "lighter"
    const t = performance.now() / 1000
    for (const f of fachos) {
      f.forca += (f.quer - f.forca) * Math.min(1, dt * 3)
      if (f.forca < 0.01) continue
      const d = f.d
      const [bx, by] = projetar(d.x, d.topo(), -0.2)
      const [ex] = projetar(d.x + d.w / 2, d.topo(), -0.2)
      const meia = Math.max(60, ex - bx) * 1.05
      const topoX = bx + (d.x < -0.1 ? -120 : d.x > 0.1 ? 120 : 0)
      const g = g2.createLinearGradient(0, -40, 0, by)
      const k = f.forca * (0.85 + 0.15 * Math.sin(t * 2.1 + d.n))
      g.addColorStop(0, `${f.cor}00`)
      g.addColorStop(0.25, hexA(f.cor, 0.1 * k))
      g.addColorStop(1, hexA(f.cor, 0.42 * k))
      g2.fillStyle = g
      g2.beginPath()
      g2.moveTo(topoX - 26, -40)
      g2.lineTo(topoX + 26, -40)
      g2.lineTo(bx + meia, by)
      g2.lineTo(bx - meia, by)
      g2.fill()
      // its pool of light on the step
      const pool = g2.createRadialGradient(bx, by, 0, bx, by, meia * 1.1)
      pool.addColorStop(0, hexA(f.cor, 0.38 * k))
      pool.addColorStop(1, hexA(f.cor, 0))
      g2.fillStyle = pool
      g2.save()
      g2.translate(bx, by)
      g2.scale(1, 0.28)
      g2.translate(-bx, -by)
      g2.beginPath()
      g2.arc(bx, by, meia * 1.1, 0, Math.PI * 2)
      g2.fill()
      g2.restore()
    }
    buscas.forca += (buscas.quer - buscas.forca) * Math.min(1, dt * 3)
    if (buscas.forca > 0.01) {
      for (const lado of [-1, 1]) {
        const x0 = CENTRO_X + lado * 760
        const alvoX = CENTRO_X + Math.sin(t * 1.3 * lado + lado) * 420
        const alvoY = 640 + Math.sin(t * 0.9 + lado) * 40
        const g = g2.createLinearGradient(x0, -40, alvoX, alvoY)
        g.addColorStop(0, "rgba(244,245,247,0)")
        g.addColorStop(1, `rgba(244,245,247,${0.3 * buscas.forca})`)
        g2.fillStyle = g
        g2.beginPath()
        g2.moveTo(x0 - 20, -40)
        g2.lineTo(x0 + 20, -40)
        g2.lineTo(alvoX + 110, alvoY)
        g2.lineTo(alvoX - 110, alvoY)
        g2.fill()
      }
    }
    for (let i = fogos.length - 1; i >= 0; i--) {
      const p = fogos[i]
      p.px = p.x
      p.py = p.y
      p.vx *= 0.965
      p.vy = p.vy * 0.965 + 0.07
      p.x += p.vx * dt * 60
      p.y += p.vy * dt * 60
      p.vida -= dt * 0.55
      if (p.vida <= 0) {
        fogos.splice(i, 1)
        continue
      }
      g2.strokeStyle = hexA(p.cor, Math.min(1, p.vida * 1.3))
      g2.lineWidth = 3
      g2.beginPath()
      g2.moveTo(p.px - p.vx * 2, p.py - p.vy * 2)
      g2.lineTo(p.x, p.y)
      g2.stroke()
    }
    if (flash > 0.01) {
      g2.fillStyle = `rgba(255,236,190,${flash * 0.55})`
      g2.fillRect(0, 0, L, A)
      flash *= Math.exp(-dt * 3.5)
    }
    g2.globalCompositeOperation = "source-over"
  }

  // --- The frame loop ---------------------------------------------------------------------------------------------
  let ultimo = 0
  let antes = performance.now() / 1000
  const medalhas = [] // { grupo, a: who wears it (or null), onde: Vector3 while it's in the air }
  function quadro(agora) {
    if (!estado.vivo) return
    requestAnimationFrame(quadro)
    const fps = estado.acabou ? 20 : 30
    if (agora - ultimo < 1000 / (fps + 1)) return
    ultimo = agora
    const s = agora / 1000
    const dt = Math.min(0.25, s - antes)
    antes = s
    estado.quadros = (estado.quadros ?? 0) + 1
    // the camera glides to its shot (or drifts slowly in the wide)
    const q = cam.quer()
    const k = 1 - Math.exp(-dt * cam.rigidez)
    cam.deriva += dt
    const balanco = cam.quer === geral ? Math.sin(cam.deriva * 0.25) * 0.6 : 0
    cam.pos.lerp(v3.set(q.pos[0] + balanco, q.pos[1], q.pos[2]), k)
    cam.alvo.lerp(v3.set(...q.alvo), k)
    camera.position.copy(cam.pos)
    camera.lookAt(cam.alvo)
    // the steps, and their marks on the floor
    for (const d of Object.values(degraus)) {
      const quer = d.sobe ? 0 : estado.fase === "suspense" && d.n === 1 ? 0.6 + 0.4 * Math.sin(s * 7) : estado.fase === "suspense" ? 0.25 : 0.85
      d.marca.material.opacity += (quer - d.marca.material.opacity) * Math.min(1, dt * 4)
      if (d.sobe) {
        const kk = (s - d.sobe.desde) / d.sobe.dur
        d.malha.position.y = -d.h / 2 - 0.05 + (d.h + 0.05) * mola(kk)
      }
    }
    // the people
    for (const a of atores) {
      if (!a.v) continue
      a.v.raiz.visible = a.visivel
      if (!a.visivel) continue
      if (a.pedido) {
        const p = a.pedido
        a.pedido = null
        if (p.nome !== a.acao) {
          a.v.acao(p.nome, { transicao: a.acao ? p.transicao : 0 })
          a.acao = p.nome
          a.desde = s
        }
        a.ate = p.ate
        a.depois = p.depois
      }
      if (a.depois && s >= a.ate) {
        const d = a.depois
        a.depois = null
        a.v.acao(d, { transicao: 0.35 })
        a.acao = d
        a.desde = s
      }
      if (!a.acao) {
        a.v.acao(a.parado, { transicao: 0 })
        a.acao = a.parado
        a.desde = s
      }
      a.v.raiz.position.set(a.x, (a.preso ? a.preso.topo() : a.y) + a.pe, a.z)
      a.v.raiz.rotation.y = a.giro
      if (a.olharPara) {
        const ang = Math.atan2(a.olharPara.x - a.x, a.olharPara.z - a.z) - a.giro
        a.v.olhar(Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(ang), Math.cos(ang)))), a.inclina ?? 0)
      } else a.v.olhar(0, 0)
      a.v.alcancar(a.maos ?? {})
      a.v.atualizar(s - a.desde)
    }
    for (const m of medalhas) {
      const u = m.grupo.userData
      if (m.a) {
        noPescoco(m.a, m.grupo.position)
        m.grupo.rotation.set(0, m.a.giro, 0)
      } else if (m.onde) m.grupo.position.copy(m.onde)
      u.flare = Math.max(0, u.flare - dt * 1.4)
      // a glint now and then once it's on
      if (m.a && Math.random() < dt * 0.25) u.flare = 0.7
      u.brilho.scale.setScalar(0.55 * u.flare + 0.0001)
      u.brilho.material.rotation += dt * 1.2
    }
    const t1 = performance.now()
    desenho.desenhar(cena, camera, ss, cam.pos.distanceTo(cam.alvo))
    const t2 = performance.now()
    estado.ms = estado.ms ?? { anim: 0, gl: 0 }
    estado.ms.anim = estado.ms.anim * 0.95 + (t1 - agora) * 0.05
    estado.ms.gl = estado.ms.gl * 0.95 + (t2 - t1) * 0.05
    desenharCeu(dt)
    // the names over the heads
    for (const d of Object.values(degraus))
      for (const p of d.pessoas) {
        const a = p.ator
        const mostra = a.visivel && p.nomeVisivel
        p.rotulo.classList.toggle("on", !!mostra)
        if (!mostra) continue
        // after the drawing, the bones' matrices are this frame's
        const cabeca = a.v?.cabeca()
        const topo = cabeca ? cabeca.getWorldPosition(v3b).y + 0.42 * (H / 1.6) : a.preso.topo() + H * 1.05
        const [x, y] = projetar(a.x, topo, a.z)
        p.rotulo.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
      }
  }
  requestAnimationFrame(quadro)

  // --- The script ----------------------------------------------------------------------------------------------------
  const vivo = () => estado.vivo
  async function aguardarNoAr() {
    while (estado.vivo && !noAr()) await espera(250)
  }
  /** `ms` of the ceremony's own time (a pause while off the air holds it). */
  async function pausa(ms) {
    const fim = performance.now() + ms
    while (estado.vivo && performance.now() < fim) {
      await espera(Math.min(100, fim - performance.now()))
      if (!noAr()) {
        const parou = performance.now()
        await aguardarNoAr()
        return pausa(fim - parou)
      }
    }
  }
  function letreiroDe(sobre, grande, { cor: c = "#f4f5f7", classe = "" } = {}) {
    letreiro.replaceChildren(el("small", null, sobre), el("b", null, grande))
    letreiro.style.setProperty("--cor", c)
    letreiro.className = `po-letreiro ${classe}`
    void letreiro.offsetWidth
    letreiro.classList.add("on")
  }
  const apagarLetreiro = () => letreiro.classList.remove("on")
  const esperarPessoas = (d, ms) => Promise.race([Promise.all(d.pessoas.map((p) => p.ator.carregou ?? null)), espera(ms)])

  async function subir(n) {
    const d = degraus[n]
    corte(() => plano.degrau(n), 2.6)
    await Promise.all([esperarPessoas(d, 4500), pausa(1100)])
    if (!vivo()) return
    const fachoD = fachos.find((f) => f.d === d)
    fachoD.quer = 1
    som("subida")
    d.sobe = { desde: performance.now() / 1000, dur: 1.6 }
    for (const p of d.pessoas) {
      const a = p.ator
      a.preso = d
      a.visivel = true
      a.giro = -p.x * 0.05
    }
    const nomes = d.lugar.times.map((t) => t.nome).join(" e ")
    await pausa(900)
    som("impacto")
    letreiroDe(`${n}º lugar`, nomes, { cor: METAIS[n], classe: n === 1 ? "campeao" : "" })
    await pausa(500)
    for (const [i, p] of d.pessoas.entries()) {
      p.nomeVisivel = true
      setTimeout(() => vivo() && tocar(p.ator, n === 1 ? (p.ator.taca && i === 0 ? p.ator.taca : p.ator.festa) : p.ator.festa, { depois: p.ator.parado }), i * 180)
    }
  }

  async function entregar(n) {
    const d = degraus[n]
    const sobre = d.h
    const frenteZ = 0.46
    const chaoZ = 1.35
    for (const [i, p] of d.pessoas.entries()) {
      if (!vivo()) return
      const r = p.ator
      const medalha = novaMedalha(n)
      if (luan?.v) {
        const lado = p.x >= d.x ? 1 : -1
        const fimX = r.x + lado * 0.5
        if (i === 0) {
          // walk on the floor to the step's front, then hop up onto it
          await andar(luan, fimX, chaoZ, 0, medalha)
          await pular(luan, fimX, frenteZ, sobre, medalha)
        } else await andar(luan, fimX, frenteZ, sobre, medalha)
        await colocar(luan, r, medalha, n)
      } else await descer(r, medalha, n)
    }
    if (luan?.v) {
      const ultimoX = luan.x
      await pular(luan, ultimoX, chaoZ, 0, null)
    }
  }

  /** `a` walks to (x, z) at height y (the floor or a step's top), holding `medalha` out in front. */
  async function andar(a, x, z, y, medalha) {
    const dx = x - a.x
    const dz = z - a.z
    const dist = Math.hypot(dx, dz)
    if (dist < 0.02) return
    const vel = 2.3
    const dur = Math.max(0.3, dist / vel)
    const x0 = a.x
    const z0 = a.z
    a.y = y
    a.giro = Math.atan2(dx, dz)
    tocar(a, primeira(a.v, "andar"), { transicao: 0.2 })
    const desde = performance.now()
    while (vivo()) {
      const k = Math.min(1, (performance.now() - desde) / 1000 / dur)
      a.x = x0 + dx * k
      a.z = z0 + dz * k
      segurar(a, medalha)
      if (k >= 1) break
      await espera(16)
    }
    tocar(a, a.parado, { transicao: 0.25 })
  }
  function segurar(a, medalha) {
    if (!medalha) return
    a.v.pegada("R", v3)
    medalhas.find((m) => m.grupo === medalha).onde.copy(v3).add(v3b.set(0, 0.32 * (H / 1.6), 0))
    medalha.rotation.set(0, a.giro, 0)
  }
  /** A hop from where `a` is to (x, z) at height y: up (or down), the jump's own clips. */
  async function pular(a, x, z, y, medalha) {
    const x0 = a.x
    const z0 = a.z
    const y0 = a.y
    const dur = 0.75 + Math.abs(y - y0) * 0.25
    const alto = Math.max(y, y0) + 0.55
    a.giro = Math.atan2(x - x0, z - z0) || a.giro
    tocar(a, primeira(a.v, "pulo_sobe", "pulo_ar"), { transicao: 0.12 })
    await pausa(160)
    if (y > y0) som("pulo")
    const desde = performance.now()
    let pousou = false
    while (vivo()) {
      const k = Math.min(1, (performance.now() - desde) / 1000 / dur)
      a.x = x0 + (x - x0) * k
      a.z = z0 + (z - z0) * k
      // a parabola through the top
      const subida = alto - y0
      const descida = alto - y
      const t1 = Math.sqrt(subida) / (Math.sqrt(subida) + Math.sqrt(descida))
      a.y = k < t1 ? alto - subida * (1 - k / t1) ** 2 : alto - descida * ((k - t1) / (1 - t1)) ** 2
      if (!pousou && k > 0.25) {
        pousou = true
        tocar(a, primeira(a.v, "pulo_ar", "pulo_sobe"), { transicao: 0.15 })
      }
      if (medalha) segurar(a, medalha)
      if (k >= 1) break
      await espera(16)
    }
    a.y = y
    tocar(a, primeira(a.v, "pulo_pousa") ?? a.parado, { depois: a.parado, transicao: 0.1 })
    await pausa(380)
  }
  /** `a` turns to `r`, lifts the medal over their head and puts it round their neck; `r` bows a little, then cheers. */
  async function colocar(a, r, medalha, n) {
    a.giro = Math.atan2(r.x - a.x, r.z - a.z)
    r.olharPara = a
    a.olharPara = r
    r.inclina = 0
    const m = medalhas.find((x) => x.grupo === medalha)
    const inicio = m.onde.clone()
    const pescoco = new THREE.Vector3()
    const dur = 1.25
    const desde = performance.now()
    while (vivo()) {
      const k = Math.min(1, (performance.now() - desde) / 1000 / dur)
      noPescoco(r, pescoco)
      // up over the head, then down onto the neck
      const e = suave(k)
      m.onde.lerpVectors(inicio, pescoco, e)
      m.onde.y += Math.sin(Math.PI * e) * 0.55 * (H / 1.6)
      medalha.rotation.set(0, a.giro + Math.PI * (1 - e) * 0 + (r.giro - a.giro) * e, 0)
      // both hands on the ribbon, either side of it
      const lado = v3b.set(Math.cos(a.giro), 0, -Math.sin(a.giro)).multiplyScalar(0.12)
      a.maos = { L: m.onde.clone().add(lado).add(new THREE.Vector3(0, 0.08, 0)), R: m.onde.clone().sub(lado).add(new THREE.Vector3(0, 0.08, 0)) }
      r.inclina = 0.35 * Math.sin(Math.PI * Math.min(1, k * 1.1))
      if (k >= 1) break
      await espera(16)
    }
    m.a = r
    m.onde = null
    medalha.userData.flare = 1.4
    a.maos = null
    som("medalha", { n })
    r.inclina = 0
    await pausa(250)
    tocar(r, n === 1 ? r.titulo ?? r.festa : r.festa, { depois: r.parado })
    // a pat: a little step back, and the one beside comes next
    a.olharPara = null
    await pausa(700)
    r.olharPara = null
  }
  /** Without Luan: the medal comes down from above onto their neck, spinning. */
  async function descer(r, medalha, n) {
    const m = medalhas.find((x) => x.grupo === medalha)
    const pescoco = new THREE.Vector3()
    noPescoco(r, pescoco)
    const inicio = pescoco.clone().add(new THREE.Vector3(0, 3.2, 0))
    m.onde.copy(inicio)
    const dur = 1.1
    const desde = performance.now()
    while (vivo()) {
      const k = Math.min(1, (performance.now() - desde) / 1000 / dur)
      noPescoco(r, pescoco)
      m.onde.lerpVectors(inicio, pescoco, saida(k))
      medalha.rotation.set(0, r.giro + (1 - saida(k)) * Math.PI * 4, 0)
      r.inclina = 0.3 * suave(k)
      if (k >= 1) break
      await espera(16)
    }
    m.a = r
    m.onde = null
    medalha.userData.flare = 1.4
    som("medalha", { n })
    r.inclina = 0
    tocar(r, n === 1 ? r.titulo ?? r.festa : r.festa, { depois: r.parado })
    await pausa(650)
  }
  async function roteiro() {
    await aguardarNoAr()
    if (!vivo()) return
    estado.fase = "abertura"
    escuro.classList.add("on")
    buscas.quer = 0.8
    som("hino")
    letreiroDe("Fim do torneio", titulo, { classe: "abertura" })
    corte(plano.geral, 0.55)
    await pausa(2600)
    apagarLetreiro()
    buscas.quer = 0
    for (const n of [3, 2]) {
      estado.fase = `${n}º`
      await subir(n)
      await pausa(4200)
      apagarLetreiro()
      await pausa(300)
    }
    // the suspense: everything dims, the beams search, a heartbeat
    estado.fase = "suspense"
    for (const f of fachos) f.quer = 0.25
    buscas.quer = 1
    corte(() => {
      const d = degraus[1]
      return { pos: [d.x, d.h + 1.4, 9.5], alvo: [d.x, d.h + 0.5, 0] }
    }, 0.8)
    som("coracao")
    letreiroDe("E o campeão é…", "", { cor: METAIS[1], classe: "suspense" })
    await pausa(3400)
    buscas.quer = 0
    flash = 1
    estado.fase = "1º"
    await subir(1)
    for (const f of fachos) f.quer = f.d.n === 1 ? 1.25 : 0.7
    som("torcida-campeao")
    confete(["#ffd166", "#f4f5f7", "#e0975a", "#d7dde8"], 7000)
    for (let i = 0; i < 6; i++) setTimeout(() => vivo() && (foguete(), som("fogos")), 300 + i * 650)
    await pausa(5200)
    apagarLetreiro()
    // the medals
    estado.fase = "medalhas"
    if (luan) {
      await Promise.race([luan.carregou, espera(3000)])
      if (luan.v) {
        luan.visivel = true
        luan.y = 0
        letreiroDe("Entrega das medalhas", "", { classe: "medalhas" })
        corte(plano.apresentador, 1.4)
        await pausa(400)
      }
    } else corte(plano.geral, 0.8)
    for (const n of ORDEM) {
      if (!luan?.v) corte(() => plano.degrau(n), 1.2)
      await entregar(n)
      if (!vivo()) return
      apagarLetreiro()
    }
    // the end: Luan to the front, the whole podium in view, the champions' cup, the fireworks
    estado.fase = "final"
    if (luan?.v) {
      await andar(luan, degraus[1].x + degraus[1].w / 2 + 0.1, 1.55, 0, null)
      luan.giro = -0.55
      tocar(luan, luan.festa ?? luan.parado, { depois: luan.parado })
    }
    corte(plano.geral, 0.7)
    flash = 0.5
    som("torcida-campeao")
    confete(["#ffd166", "#f4f5f7", "#e0975a", "#d7dde8"], 9000)
    for (const f of fachos) f.quer = 1
    for (const p of degraus[1].pessoas) tocar(p.ator, p === degraus[1].pessoas[0] ? p.ator.taca : p.ator.titulo, { depois: p.ator.parado })
    for (const n of [2, 3]) for (const p of degraus[n].pessoas) tocar(p.ator, p.ator.festa, { depois: p.ator.parado })
    for (let i = 0; i < 10; i++) setTimeout(() => vivo() && (foguete(), som("fogos")), i * 520)
    letreiroDe(titulo, degraus[1].lugar.times.map((t) => t.nome).join(" e "), { cor: METAIS[1], classe: "final" })
    await pausa(3500)
    aoMarco("final")
    estado.acabou = true
    // and it lives on: now and then someone cheers, a firework, a medal's glint
    while (vivo()) {
      await pausa(4000 + Math.random() * 4000)
      const todos = Object.values(degraus).flatMap((d) => d.pessoas)
      const p = todos[(Math.random() * todos.length) | 0]
      if (p?.ator.v) tocar(p.ator, p.ator.festa, { depois: p.ator.parado })
      if (Math.random() < 0.5) foguete()
    }
  }
  roteiro().catch((e) => console.warn("pódio", e))

  const api = {
    get fase() {
      return estado.fase
    },
    get ms() {
      return estado.ms
    },
    get quadros() {
      return estado.quadros ?? 0
    },
    descartar() {
      estado.vivo = false
      for (const a of atores) a.v?.descartar()
      desenho.descartar(true)
      for (const e of [ceu, tela, rotulos, letreiro, escuro]) e.remove()
    },
  }
  window.__podio = api
  return api
}

function hexA(h, a) {
  const n = parseInt(h.slice(1, 7), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`
}
