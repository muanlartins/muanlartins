// The podium's ceremony (2026-12-18; Luan, through the Oficina: "a cena final, depois que o campeão for declarado,
// com o hino do canal tocando e o pódio aparecendo… as equipes subindo no pódio aos poucos… um momento de receber a
// grande recompensa… eu colocando a medalha no pescoço dos personagens de primeiro, segundo e terceiro lugar… para
// torneio de 1v1, 2v2 ou 3v3"). Reworked the same day after his first look: the teams walk in from a gate at the back
// as they're announced, as in a real ceremony; the narrator (Galvão, scripts/narrador.py) announces them; a crowd
// in the stands watches, cheers and throws paper; a lower, finer podium; better medals; and the one giving them walks
// along the front of the podium while each one bends down to receive theirs ("como em qualquer lugar").
//
//   abertura   the arena lit, the anthem, the camera coming down over the crowd to the podium
//   3º, 2º     the narrator calls the team, the gate opens in light and smoke, they walk out down the carpet, round to
//              the back of their step and up onto it, and wave; the crowd claps
//   suspense   the lights dim, two beams search, a heartbeat, the gate glowing gold
//   1º         the champions run out, a flash, fireworks, paper from the sky and the stands, the stadium's roar
//   medalhas   Luan's character (or, when he's on the podium, the master of ceremonies) comes out with the medals'
//              bearer and her cushion; at each one: takes the medal, lifts the ribbon over their head as they bend
//              down, a handshake, and they cheer
//   final      the whole podium, the champions' cup, fireworks; the tournament's best come in (campeonato.html)
//
// Four layers in `caixa`: the sky (a 2D canvas behind: the fireworks), the 3D, the names (HTML over each head) and
// a flash in front. 30 frames a second while on the air, nothing drawn off it. The page passes the sounds (`som`) and
// the narrator's voice (`voz`), so OBS's monitoring takes them as the rest of the scene's.

const L = 1920
const A = 1080
// The composition's centre on screen: right of OBS's camera (bottom left, x 40–520 from y 705)
const CENTRO_X = 1215
const LARGURA_UTIL = 1280
const H = 1.6 // a character's height standing, in the scene's units
const ALTURAS = { 1: 0.5, 2: 0.34, 3: 0.22 }
const PROF = 1.3
const FRENTE = PROF / 2
const Z_DEGRAU = FRENTE - 0.34 // where they stand on their step, near its front edge
const Z_ENTREGA = FRENTE + 0.42 // where the medals are given from, on the floor
const VAO = 0.95 // between two people on a step
const PAREDE_Z = -6.2
const PORTAO_Z = -5.95
const PORTAO_L = 2.6
const PORTAO_A = 3.0
const METAIS = { 1: "#ffc93c", 2: "#dfe5ee", 3: "#d98a4e" }
const KLEIN = "#002fa7"
const CLARO = "#85a7ff"
const PAPEL = "#f4f5f7"
const ORDEM = [3, 2, 1] // the entrances' and the medals' order
const CONFETE = ["#ffd166", "#f4f5f7", "#e0975a", "#d7dde8", "#85a7ff", "#002fa7"]
const ss = Number(new URLSearchParams(globalThis.location?.search ?? "").get("podioss")) || 1 // drawn pixels per shown pixel

const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const suave = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))
const saida = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3
const angDif = (de, para) => Math.atan2(Math.sin(para - de), Math.cos(para - de))

/**
 * The narrator's lines, by moment: `abertura`, 3, 2, `suspense`, 1, `medalhas`, `ouro`, `final`. Also what the page
 * asks the narrator for ahead (campeonato.html, while the champions celebrate), so they're ready when they're said.
 * Names as the chat writes them, underscores out: "os nomes costumam ser complexos, mas pode ficar engraçado".
 */
export function falasDoPodio(lugares, { tam = 2, entregaLuan = true } = {}) {
  const fala = (t) => String(t).replace(/_+/g, " ").replace(/\s+/g, " ").trim()
  const lista = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs.at(-1)}`)
  const modo = { 1: "um contra um", 2: "dois contra dois", 3: "três contra três" }[tam] ?? ""
  const times = (n) => lugares.find((l) => l.n === n)?.times ?? []
  const deTimes = (n) => lista(times(n).map((t) => fala(t.nome)))
  // in a 1v1 the team is the person: once is enough
  const gente = (n) => (tam === 1 ? "" : ` ${lista(times(n).flatMap((t) => t.pessoas.map((p) => fala(p.nome))))}!`)
  const donos = tam === 1 ? "o dono da taça" : "os donos da taça"
  return {
    abertura: `Bem, amigos da muanlartins! Chegou a hora mais esperada: a cerimônia do pódio do torneio ${modo}!`,
    3: times(3).length > 1 ? `Em terceiro lugar, dividindo o degrau... ${deTimes(3)}!${gente(3)}` : `Em terceiro lugar... ${deTimes(3)}!${gente(3)}`,
    2: `Com a medalha de prata... ${deTimes(2)}!${gente(2)}`,
    suspense: `E agora, amigo... chegou a hora. Os campeões do torneio ${modo} são...`,
    1: `${deTimes(1)}! É campeão! É campeão!${tam === 1 ? "" : ` ${lista(times(1).flatMap((t) => t.pessoas.map((p) => fala(p.nome))))},`} ${donos}!`,
    medalhas: entregaLuan ? "E pra entregar as medalhas, ele, o dono da casa: Luan!" : "Agora, a entrega das medalhas!",
    ouro: "E agora... o ouro!",
    final: "Haja coração, amigo! Parabéns aos campeões!",
  }
}

/**
 * Plays the ceremony in `caixa` (#tela-podio). `lugares`: [{ n: 1 | 2 | 3, times: [{ nome, pessoas: [{ login, nome,
 * look }] }] }] (3rd may hold two teams: both semifinals' losers); `apresentador`: Luan's look, or null when he's on
 * the podium; `ajudantes`: two looks, the medals' bearer and, without Luan, who gives them; `plateia`: [{ login,
 * look }] for the stands; `mods`: { THREE, criarVivo, criarDesenho }; `som(nome, { n })`: the scene's sounds ("hino",
 * "portao", "impacto", "coracao", "torcida-campeao", "palmas", "festa", "medalha", "fogos"); `voz.falar(texto)`: the
 * narrator says it, resolving with its length in seconds (0 when it isn't ready); `noAr()`: whether to go on (it
 * waits while false); `aoMarco("final")` when the tournament's best may come in; `confete(cores, ms)`. Returns
 * { descartar() } or null without WebGL.
 */
export async function cerimoniaDoPodio(
  caixa,
  { lugares, apresentador, ajudantes = [], plateia = [], mods, som = () => {}, voz = null, noAr = () => true, aoMarco = () => {}, confete = () => {}, titulo = "Pódio", tam = 2 },
) {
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
  const clarao = el("div", "po-flash")
  let desenho
  try {
    desenho = criarDesenho(tela)
  } catch (e) {
    console.warn("pódio: sem WebGL", e)
    return null
  }
  desenho.renderer.setPixelRatio(ss)
  desenho.renderer.setSize(L, A, false)
  caixa.append(escuro, ceu, tela, rotulos, letreiro, clarao)
  const g2 = ceu.getContext("2d")
  // the arena's finer pieces: rounded boxes and a room's reflections on the metals (else plain boxes, flat metals)
  const [extras, ambiente] = await Promise.all([
    import("three/addons/geometries/RoundedBoxGeometry.js").catch(() => ({})),
    import("three/addons/environments/RoomEnvironment.js").catch(() => ({})),
  ])
  const Caixa = (w, h, d, r = 0.03) => (extras.RoundedBoxGeometry ? new extras.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d))

  const estado = { vivo: true, fase: "abertura", acabou: false, quadros: 0 }
  const cena = new THREE.Scene()
  cena.add(new THREE.AmbientLight(0xffffff, 0.7))
  const sol = new THREE.DirectionalLight(0xffffff, 1.9)
  sol.position.set(3, 7, 8)
  cena.add(sol)
  const contra = new THREE.DirectionalLight(0xb8c8ff, 1.0)
  contra.position.set(-4, 5, -6)
  cena.add(contra)
  if (ambiente.RoomEnvironment) {
    const pm = new THREE.PMREMGenerator(desenho.renderer)
    cena.environment = pm.fromScene(new ambiente.RoomEnvironment(), 0.04).texture
    cena.environmentIntensity = 0.55
    pm.dispose()
  }

  // --- Materials and the outline pass ------------------------------------------------------------------------------
  // criarDesenho draws its lines from a G buffer only the characters write; a prop without one would let a
  // character's lines show through it (someone walking behind a step). Every solid prop writes it too (id 0), so
  // it hides what's behind it and gets the same ink line round it.
  const materialG = (lados = THREE.FrontSide) =>
    new THREE.ShaderMaterial({
      uniforms: { uId: { value: 0 } },
      vertexShader: `varying vec3 vN; varying vec3 vW;
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uId; varying vec3 vN; varying vec3 vW;
        void main(){ vec3 n = normalize((viewMatrix * vec4(normalize(vN), 0.0)).xyz); if (!gl_FrontFacing) n = -n;
          gl_FragColor = vec4(n.xy, uId, -(viewMatrix * vec4(vW, 1.0)).z); }`,
      side: lados,
    })
  const G_FRENTE = materialG()
  const G_DOIS = materialG(THREE.DoubleSide)
  const solido = (m, dois = false) => {
    m.userData.g = dois ? G_DOIS : G_FRENTE
    m.userData.cor = m.material
    return m
  }
  const malha = (geo, mat, dois = false) => solido(new THREE.Mesh(geo, mat), dois)
  const basico = (h, extra = {}) => new THREE.MeshBasicMaterial({ color: cor(h), ...extra })
  const padrao = (h, extra = {}) => new THREE.MeshStandardMaterial({ color: cor(h), roughness: 0.55, metalness: 0, ...extra })
  const metal = (h, extra = {}) => new THREE.MeshStandardMaterial({ color: cor(h), roughness: 0.28, metalness: 0.9, ...extra })
  const texturas = []
  const gradiente = (w, h, desenhar) => {
    const c = document.createElement("canvas")
    c.width = w
    c.height = h
    desenhar(c.getContext("2d"), w, h)
    const t = new THREE.CanvasTexture(c)
    t.anisotropy = 8
    texturas.push(t)
    return t
  }
  const fonte = (peso, px) => `${peso} ${px}px "Space Grotesk", sans-serif`

  // --- The steps: where they stand ---------------------------------------------------------------------------------
  const largura = (n) => Math.max(1.7, n * VAO + 0.5)
  const degraus = {}
  for (const n of [2, 1, 3]) {
    const lugar = lugares.find((l) => l.n === n) ?? { n, times: [] }
    const pessoas = lugar.times.flatMap((t, k) => t.pessoas.map((p) => ({ ...p, time: k })))
    degraus[n] = { n, lugar, pessoas, w: largura(pessoas.length), h: ALTURAS[n], x: 0 }
  }
  degraus[2].x = -(degraus[1].w / 2 + degraus[2].w / 2 + 0.04)
  degraus[3].x = degraus[1].w / 2 + degraus[3].w / 2 + 0.04
  const esquerda = degraus[2].x - degraus[2].w / 2
  const direita = degraus[3].x + degraus[3].w / 2
  const meio = (esquerda + direita) / 2
  for (const d of Object.values(degraus)) d.x -= meio
  const metadeLargura = (direita - esquerda) / 2

  // --- The arena ---------------------------------------------------------------------------------------------------
  const chao = malha(
    new THREE.CircleGeometry(16, 96),
    new THREE.MeshStandardMaterial({
      roughness: 0.42,
      metalness: 0.2,
      color: cor("#ffffff"),
      map: gradiente(2048, 2048, (g, w, h) => {
        const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
        r.addColorStop(0, "#0c2470")
        r.addColorStop(0.45, "#061a52")
        r.addColorStop(1, "#010822")
        g.fillStyle = r
        g.fillRect(0, 0, w, h)
        // the brand's lattice, faint, and rings round the podium
        g.strokeStyle = "rgba(133,167,255,0.07)"
        g.lineWidth = 3
        for (let i = -w; i < w * 2; i += 64) {
          g.beginPath()
          g.moveTo(i, 0)
          g.lineTo(i + h, h)
          g.moveTo(i, h)
          g.lineTo(i + h, 0)
          g.stroke()
        }
        g.strokeStyle = "rgba(133,167,255,0.16)"
        for (const k of [0.3, 0.31, 0.62]) {
          g.beginPath()
          g.arc(w / 2, h / 2, (w / 2) * k, 0, Math.PI * 2)
          g.stroke()
        }
      }),
    }),
  )
  chao.rotation.x = -Math.PI / 2
  cena.add(chao)

  // The carpet: from the gate to behind the podium, and across behind it
  const tapeteTex = gradiente(256, 1024, (g, w, h) => {
    g.fillStyle = "#0a2a8a"
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 3) {
      g.fillStyle = `rgba(255,255,255,${0.02 + Math.random() * 0.025})`
      g.fillRect(0, y, w, 1)
    }
    g.fillStyle = "#ffc93c"
    g.fillRect(0, 0, 18, h)
    g.fillRect(w - 18, 0, 18, h)
    g.fillStyle = "#001447"
    g.fillRect(18, 0, 8, h)
    g.fillRect(w - 26, 0, 8, h)
  })
  tapeteTex.wrapT = THREE.RepeatWrapping
  const tapete = (x, z, w, comp, giro = 0) => {
    const t = tapeteTex.clone()
    t.needsUpdate = true
    t.repeat.set(1, comp / 4)
    texturas.push(t)
    const m = malha(new THREE.PlaneGeometry(w, comp), padrao("#ffffff", { map: t, roughness: 0.9 }))
    m.rotation.set(-Math.PI / 2, 0, giro)
    m.position.set(x, 0.006, z)
    cena.add(m)
  }
  const atras = -FRENTE - 0.55
  tapete(0, (PORTAO_Z + atras) / 2, 1.7, atras - PORTAO_Z + 0.4)
  tapete(0, atras, 1.0, metadeLargura * 2 + 1.2, Math.PI / 2)

  // The LED wall at the back, the gate in its middle
  const paredeL = Math.max(20, metadeLargura * 2 + 12)
  const paredeA = 4.6
  const parede = malha(
    new THREE.PlaneGeometry(paredeL, paredeA),
    new THREE.MeshBasicMaterial({
      map: gradiente(4096, Math.round((4096 * paredeA) / paredeL), (g, w, h) => {
        const r = g.createLinearGradient(0, 0, 0, h)
        r.addColorStop(0, "#000e33")
        r.addColorStop(0.7, "#082273")
        r.addColorStop(1, "#04124a")
        g.fillStyle = r
        g.fillRect(0, 0, w, h)
        // its pixels' grid
        g.fillStyle = "rgba(0,0,0,0.18)"
        for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1, h)
        for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1)
        const px = w / paredeL // per unit
        // the marks either side of the gate, and the tournament's name
        g.textAlign = "center"
        g.textBaseline = "middle"
        for (const lado of [-1, 1]) {
          const cx = w / 2 + lado * px * 3.4
          g.font = fonte(800, h * 0.42)
          g.fillStyle = "rgba(133,167,255,0.9)"
          g.shadowColor = "#85a7ff"
          g.shadowBlur = 40
          g.fillText("Σ", cx, h * 0.47)
          g.shadowBlur = 0
          for (let k = 2; k < 5; k++) {
            g.font = fonte(800, h * 0.2)
            g.fillStyle = `rgba(133,167,255,${0.3 / k})`
            g.fillText("Σ", w / 2 + lado * px * (3.4 + k * 2.4), h * 0.47)
          }
        }
        g.fillStyle = "rgba(244,245,247,0.85)"
        g.font = fonte(700, h * 0.06)
        g.fillText("CERIMÔNIA DO PÓDIO", w / 2 + px * 3.4, h * 0.86)
        g.fillText("MUANLARTINS", w / 2 - px * 3.4, h * 0.86)
        // a light line along its foot
        g.fillStyle = "#85a7ff"
        g.fillRect(0, h - 10, w, 10)
      }),
    }),
  )
  parede.position.set(0, paredeA / 2, PAREDE_Z)
  cena.add(parede)

  // The gate: two gold pillars and a lintel with the crest, two doors that swing open, light behind
  const ouroMetal = metal(METAIS[1], { roughness: 0.22 })
  for (const lado of [-1, 1]) {
    const pilar = malha(Caixa(0.36, PORTAO_A + 0.4, 0.36, 0.04), ouroMetal)
    pilar.position.set(lado * (PORTAO_L / 2 + 0.18), (PORTAO_A + 0.4) / 2, PORTAO_Z)
    cena.add(pilar)
  }
  const verga = malha(Caixa(PORTAO_L + 0.9, 0.42, 0.42, 0.05), ouroMetal)
  verga.position.set(0, PORTAO_A + 0.21, PORTAO_Z)
  cena.add(verga)
  const brasao = malha(
    new THREE.CylinderGeometry(0.42, 0.42, 0.08, 48),
    [
      ouroMetal,
      new THREE.MeshStandardMaterial({
        metalness: 0.9,
        roughness: 0.3,
        color: cor(METAIS[1]),
        map: gradiente(256, 256, (g, w) => {
          g.fillStyle = "#ffffff"
          g.fillRect(0, 0, w, w)
          g.fillStyle = "#6a5a30"
          g.font = fonte(800, 170)
          g.textAlign = "center"
          g.textBaseline = "middle"
          g.save()
          g.translate(w / 2, w / 2)
          g.rotate(-Math.PI / 2)
          g.fillText("Σ", 0, 10)
          g.restore()
        }),
      }),
      ouroMetal,
    ],
  )
  brasao.rotation.x = Math.PI / 2
  brasao.position.set(0, PORTAO_A + 0.5, PORTAO_Z + 0.28)
  cena.add(brasao)
  const portaTex = gradiente(256, 600, (g, w, h) => {
    const r = g.createLinearGradient(0, 0, w, 0)
    r.addColorStop(0, "#0b2470")
    r.addColorStop(1, "#05164d")
    g.fillStyle = r
    g.fillRect(0, 0, w, h)
    g.strokeStyle = "#ffc93c"
    g.lineWidth = 6
    g.strokeRect(18, 18, w - 36, h * 0.45 - 18)
    g.strokeRect(18, h * 0.45 + 12, w - 36, h * 0.55 - 30)
  })
  const portas = [-1, 1].map((lado) => {
    const pivo = new THREE.Group()
    pivo.position.set(lado * (PORTAO_L / 2), 0, PORTAO_Z + 0.02)
    const porta = malha(Caixa(PORTAO_L / 2 - 0.02, PORTAO_A, 0.08, 0.02), padrao("#ffffff", { map: portaTex, roughness: 0.4, metalness: 0.3 }))
    porta.position.set(-lado * (PORTAO_L / 4), PORTAO_A / 2, 0)
    pivo.add(porta)
    const puxador = malha(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 12), ouroMetal)
    puxador.position.set(-lado * (PORTAO_L / 2 - 0.16), PORTAO_A * 0.48, 0.08)
    pivo.add(puxador)
    cena.add(pivo)
    return { pivo, lado, aberta: 0, quer: 0 }
  })
  // the light behind the doors, the colour of who's coming
  const luzPortao = new THREE.Mesh(
    new THREE.PlaneGeometry(PORTAO_L * 1.6, PORTAO_A * 1.5),
    new THREE.MeshBasicMaterial({
      map: gradiente(256, 256, (g, w) => {
        const r = g.createRadialGradient(w / 2, w * 0.62, 0, w / 2, w * 0.62, w * 0.6)
        r.addColorStop(0, "rgba(255,255,255,1)")
        r.addColorStop(0.35, "rgba(255,255,255,0.75)")
        r.addColorStop(1, "rgba(255,255,255,0)")
        g.fillStyle = r
        g.fillRect(0, 0, w, w)
      }),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    }),
  )
  luzPortao.position.set(0, PORTAO_A * 0.55, PAREDE_Z + 0.04)
  cena.add(luzPortao)
  // and its spill on the floor out of the gate
  const poçaPortao = new THREE.Mesh(
    new THREE.PlaneGeometry(PORTAO_L * 1.8, 4.5),
    new THREE.MeshBasicMaterial({
      map: gradiente(128, 256, (g, w, h) => {
        const r = g.createLinearGradient(0, 0, 0, h)
        r.addColorStop(0, "rgba(255,255,255,0.8)")
        r.addColorStop(1, "rgba(255,255,255,0)")
        g.fillStyle = r
        g.beginPath()
        g.moveTo(w * 0.3, 0)
        g.lineTo(w * 0.7, 0)
        g.lineTo(w, h)
        g.lineTo(0, h)
        g.fill()
      }),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0,
    }),
  )
  poçaPortao.rotation.x = -Math.PI / 2
  poçaPortao.position.set(0, 0.012, PORTAO_Z + 2.25)
  cena.add(poçaPortao)
  const portao = { luz: 0, quer: 0, cor: new THREE.Color(1, 1, 1) }

  // Smoke out of the gate as it opens
  const fumacaTex = gradiente(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    r.addColorStop(0, "rgba(230,236,255,0.55)")
    r.addColorStop(1, "rgba(230,236,255,0)")
    g.fillStyle = r
    g.fillRect(0, 0, w, w)
  })
  const fumacas = []
  function soltarFumaca(n = 16) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fumacaTex, transparent: true, depthWrite: false, opacity: 0 }))
      s.position.set((Math.random() - 0.5) * PORTAO_L, 0.2 + Math.random() * 0.6, PORTAO_Z + 0.1)
      cena.add(s)
      fumacas.push({ s, vx: (Math.random() - 0.5) * 0.6, vz: 0.5 + Math.random() * 0.8, vida: 0, dur: 3.5 + Math.random() * 2, tam: 0.8 + Math.random() * 0.8 })
    }
  }

  // Banners on poles either side of the gate, waving
  const bandeiraTex = gradiente(256, 640, (g, w, h) => {
    g.fillStyle = KLEIN
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#ffc93c"
    g.fillRect(0, 0, w, 14)
    g.beginPath()
    g.moveTo(0, h * 0.86)
    g.lineTo(w / 2, h)
    g.lineTo(w, h * 0.86)
    g.lineTo(w, h * 0.83)
    g.lineTo(w / 2, h * 0.97)
    g.lineTo(0, h * 0.83)
    g.fill()
    g.fillStyle = PAPEL
    g.font = fonte(800, w * 0.7)
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.fillText("Σ", w / 2, h * 0.42)
  })
  const bandeiras = []
  for (const x of [-(PORTAO_L / 2 + 1.25), PORTAO_L / 2 + 1.25, -(PORTAO_L / 2 + 3.7), PORTAO_L / 2 + 3.7]) {
    const mastro = malha(new THREE.CylinderGeometry(0.03, 0.03, 4.4, 10), ouroMetal)
    mastro.position.set(x, 2.2, PAREDE_Z + 0.5)
    cena.add(mastro)
    const geo = new THREE.PlaneGeometry(0.85, 2.1, 8, 14)
    const m = malha(geo, padrao("#ffffff", { map: bandeiraTex, side: THREE.DoubleSide, roughness: 0.8 }), true)
    m.position.set(x + 0.45, 3.1, PAREDE_Z + 0.5)
    cena.add(m)
    bandeiras.push({ geo, base: Float32Array.from(geo.attributes.position.array), fase: Math.random() * 6 })
  }

  // The truss over the podium, its lamps, and a beam from each onto its step
  const trussY = 5.2
  const truss = malha(Caixa(metadeLargura * 2 + 2.4, 0.22, 0.22, 0.02), metal("#3a4256", { roughness: 0.5 }))
  truss.position.set(0, trussY, -0.4)
  cena.add(truss)
  const fachoMat = (h) =>
    new THREE.ShaderMaterial({
      uniforms: { uCor: { value: cor(h) }, uForca: { value: 0 } },
      vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV;
        void main(){ vY = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uCor; uniform float uForca; varying float vY; varying vec3 vN; varying vec3 vV;
        void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float a = uForca * f * (0.05 + 0.2 * vY);
          gl_FragColor = vec4(uCor * a, a); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  const poolTex = gradiente(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    r.addColorStop(0, "rgba(255,255,255,0.9)")
    r.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = r
    g.fillRect(0, 0, w, w)
  })
  function novoFacho(h, raio) {
    const pivo = new THREE.Group()
    const altura = 6
    const geo = new THREE.CylinderGeometry(0.1, raio, altura, 40, 1, true)
    geo.translate(0, -altura / 2, 0)
    const cone = new THREE.Mesh(geo, fachoMat(h))
    pivo.add(cone)
    const lampada = malha(new THREE.CylinderGeometry(0.13, 0.17, 0.3, 16), metal("#2b3142", { roughness: 0.5 }))
    pivo.add(lampada)
    cena.add(pivo)
    return { pivo, cone, forca: 0, quer: 0 }
  }
  const fachos = []
  for (const d of Object.values(degraus)) {
    const f = novoFacho(METAIS[d.n], d.w * 0.48)
    f.d = d
    f.pivo.position.set(d.x, trussY - 0.25, -0.1)
    const alvo = new THREE.Vector3(d.x, d.h, 0)
    const dir = alvo.clone().sub(f.pivo.position)
    f.cone.scale.y = dir.length() / 6
    f.pivo.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize())
    // its pool of light on the step
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(d.w * 1.2, PROF * 1.1), new THREE.MeshBasicMaterial({ map: poolTex, color: cor(METAIS[d.n]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }))
    pool.rotation.x = -Math.PI / 2
    pool.position.set(d.x, d.h + 0.075, 0)
    cena.add(pool)
    f.pool = pool
    fachos.push(f)
  }
  // the suspense's two white beams, searching
  const buscas = [-1, 1].map((lado) => {
    const f = novoFacho("#e8eeff", 1.1)
    f.pivo.position.set(lado * (metadeLargura + 1.0), trussY - 0.25, -0.4)
    f.lado = lado
    return f
  })

  // --- The podium ---------------------------------------------------------------------------------------------------
  function frente(d) {
    const pxu = 420
    return gradiente(Math.round(d.w * pxu), Math.round(d.h * pxu), (g, w, h) => {
      const r = g.createLinearGradient(0, 0, 0, h)
      r.addColorStop(0, "#102c80")
      r.addColorStop(1, "#04134a")
      g.fillStyle = r
      g.fillRect(0, 0, w, h)
      // a fine metal frame inside the edge
      g.strokeStyle = METAIS[d.n]
      g.lineWidth = Math.max(3, h * 0.02)
      const m = h * 0.1
      g.strokeRect(m, m, w - 2 * m, h - 2 * m)
      const nomes = d.lugar.times.map((t) => t.nome).join(" · ")
      g.textBaseline = "middle"
      // the numeral in a laurel, the names beside it
      const tam = h * 0.62
      g.font = fonte(800, tam)
      const numero = String(d.n)
      const nw = g.measureText(numero).width + tam * 0.34
      let nt = h * 0.2
      g.font = fonte(700, nt)
      while (g.measureText(nomes).width > w - nw - w * 0.18 && nt > 12) g.font = fonte(700, (nt -= 2))
      const total = nw + w * 0.05 + g.measureText(nomes).width
      const x0 = (w - total) / 2
      const cx = x0 + nw / 2
      louro(g, cx, h * 0.52, h * 0.36, METAIS[d.n])
      g.font = fonte(800, tam)
      g.fillStyle = METAIS[d.n]
      g.textAlign = "center"
      g.fillText(numero, cx - tam * 0.06, h * 0.54)
      g.font = fonte(800, tam * 0.36)
      g.fillText("º", cx + tam * 0.26, h * 0.38)
      g.textAlign = "left"
      g.font = fonte(700, nt)
      g.fillStyle = PAPEL
      g.fillText(nomes, x0 + nw + w * 0.05, h * 0.54)
    })
  }
  for (const d of Object.values(degraus)) {
    const grupo = new THREE.Group()
    grupo.position.set(d.x, 0, 0)
    const laca = padrao("#e8ecf4", { roughness: 0.35, metalness: 0.05 })
    const corpo = malha(Caixa(d.w, d.h - 0.04, PROF, 0.03), laca)
    corpo.position.y = (d.h - 0.04) / 2
    grupo.add(corpo)
    // the metal slab on top, a velvet inset in it
    const tampa = malha(Caixa(d.w + 0.05, 0.06, PROF + 0.05, 0.025), metal(METAIS[d.n], { roughness: 0.25 }))
    tampa.position.y = d.h - 0.02
    grupo.add(tampa)
    const veludo = malha(new THREE.PlaneGeometry(d.w - 0.18, PROF - 0.18), padrao(d.n === 1 ? "#0a2a8a" : "#082060", { roughness: 0.95 }))
    veludo.rotation.x = -Math.PI / 2
    veludo.position.y = d.h + 0.012
    grupo.add(veludo)
    // the front: the numeral in its laurel and the team
    const painel = malha(new THREE.PlaneGeometry(d.w - 0.12, d.h - 0.09), new THREE.MeshBasicMaterial({ map: frente(d) }))
    painel.position.set(0, (d.h - 0.04) / 2, FRENTE + 0.004)
    grupo.add(painel)
    // a light along the foot, in its metal
    const pe = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.06, 0.025, PROF + 0.06), basico(METAIS[d.n]))
    pe.position.y = 0.0125
    grupo.add(pe)
    cena.add(grupo)
    d.grupo = grupo
    d.topo = () => d.h
    // where each one stands, in a row across the step, the first drawn (the captain) in the middle
    const n = d.pessoas.length
    const meioI = Math.floor((n - 1) / 2)
    const ordem = [...d.pessoas.keys()]
    const fila = [...ordem.slice(1, meioI + 1), 0, ...ordem.slice(meioI + 1)]
    fila.forEach((i, k) => {
      d.pessoas[i].x = d.x + (k - (n - 1) / 2) * VAO
      d.pessoas[i].z = Z_DEGRAU
    })
  }

  // --- The stands, either side, facing the podium -------------------------------------------------------------------
  const lugaresPlateia = []
  const POR_FILA = 5
  for (const lado of [-1, 1]) {
    const c = new THREE.Vector3(lado * (metadeLargura + 2.5), 0, 1.3)
    const olha = new THREE.Vector3(0, 0, 0.4).sub(c).setY(0).normalize()
    const lateral = new THREE.Vector3(olha.z, 0, -olha.x)
    const grupo = new THREE.Group()
    grupo.position.copy(c)
    grupo.rotation.y = Math.atan2(olha.x, olha.z)
    for (let k = 0; k < 3; k++) {
      const alt = 0.22 + k * 0.36
      const deg = malha(Caixa(POR_FILA * 0.95 + 0.7, alt, 0.9, 0.02), padrao("#0a1d55", { roughness: 0.6 }))
      deg.position.set(0, alt / 2, -k * 0.9)
      grupo.add(deg)
      const led = new THREE.Mesh(new THREE.BoxGeometry(POR_FILA * 0.95 + 0.7, 0.03, 0.02), basico(CLARO))
      led.position.set(0, alt - 0.03, -k * 0.9 + 0.46)
      grupo.add(led)
      for (let i = 0; i < POR_FILA - (k === 2 ? 1 : 0); i++) {
        const desloc = (i - (POR_FILA - (k === 2 ? 1 : 0) - 1) / 2) * 0.95
        const p = c.clone().addScaledVector(lateral, desloc).addScaledVector(olha, -k * 0.9 - 0.05)
        lugaresPlateia.push({ x: p.x, z: p.z, y: alt, giro: Math.atan2(olha.x, olha.z), fila: k, desvio: Math.abs(desloc), lado })
      }
    }
    // a rail in front, its top lit
    const grade = malha(Caixa(POR_FILA * 0.95 + 0.7, 0.05, 0.05, 0.01), metal("#9aa6c4", { roughness: 0.4 }))
    grade.position.set(0, 0.95, 0.55)
    grupo.add(grade)
    for (const x of [-1, 0, 1]) {
      const poste = malha(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 8), metal("#9aa6c4", { roughness: 0.4 }))
      poste.position.set((x * (POR_FILA * 0.95 + 0.6)) / 2, 0.475, 0.55)
      grupo.add(poste)
    }
    cena.add(grupo)
  }
  // fill from the front row's middle out, both sides in turn
  lugaresPlateia.sort((a, b) => a.fila - b.fila || a.desvio - b.desvio || a.lado - b.lado)

  // --- The people ----------------------------------------------------------------------------------------------------
  const atores = []
  const primeira = (v, ...nomes) => nomes.find((x) => x && v?.tem(x)) ?? null
  function novoAtor(look, { login, nome, plateia: daPlateia = false } = {}) {
    const a = { login, nome, v: null, acao: null, desde: 0, x: 0, y: 0, z: 0, giro: 0, giroQuer: null, visivel: false, pedido: null, rota: null, curva: 0, curvaQuer: 0, plateia: daPlateia }
    if (!look?.personagem) {
      a.carregou = Promise.resolve(false)
      return a
    }
    const v = criarVivo(look.personagem, { escala: 1, cor: look.corTime ?? "", chapeu: look.variante, contorno: 0 })
    a.carregou = v.pronto.then((ok) => {
      if (!estado.vivo || !ok) {
        v.descartar()
        return false
      }
      v.acao("em_pe", { transicao: 0 })
      v.atualizar(0)
      v.raiz.updateMatrixWorld(true)
      const medida = new THREE.Box3().setFromObject(v.raiz, true)
      a.escala = H / 0.9
      v.raiz.scale.setScalar(a.escala)
      a.pe = -medida.min.y * a.escala
      v.emocao("sorriso")
      a.parado = primeira(v, "parado", "em_pe")
      a.festa = primeira(v, daPlateia ? "comemora" : "passinho", "comemora")
      a.titulo = primeira(v, look.reacaoTitulo, "champanhe", "comemora")
      a.taca = primeira(v, "erguer_taca", "comemora")
      a.andar = primeira(v, "andar")
      a.correr = primeira(v, "correr", "andar")
      // the walk's own speed, so no foot slides (vivo.js's passada), within a person's
      a.velAndar = Math.min(1.7, Math.max(0.9, (v.passada?.("andar") || 0) * a.escala || 1.25))
      a.velCorrer = a.correr === "correr" ? Math.min(3.6, Math.max(1.9, (v.passada?.("correr") || 0) * a.escala || 2.6)) : a.velAndar * 1.25
      a.v = v
      v.raiz.visible = a.visivel
      cena.add(v.raiz)
      return true
    })
    atores.push(a)
    return a
  }
  for (const d of Object.values(degraus))
    for (const p of d.pessoas) {
      p.ator = novoAtor(p.look, p)
      p.degrau = d
      const r = el("div", "po-nome")
      r.append(el("b", null, p.nome))
      r.style.setProperty("--metal", METAIS[d.n])
      rotulos.append(r)
      p.rotulo = r
    }
  const luan = apresentador ? novoAtor(apresentador, { login: "muanlartins", nome: "Luan" }) : null
  const bandeja = ajudantes[0] ? novoAtor(ajudantes[0], { login: "cerimonial", nome: "Cerimonial" }) : null
  const mestre = luan ?? (ajudantes[1] ? novoAtor(ajudantes[1], { login: "mestre", nome: "Mestre de cerimônia" }) : null)
  // the crowd: a seat each, in order, as many as there are seats
  const torcida = plateia.slice(0, lugaresPlateia.length).map((p, i) => {
    const a = novoAtor(p.look, { login: p.login, nome: p.nome, plateia: true })
    const l = lugaresPlateia[i]
    Object.assign(a, { x: l.x, y: l.y, z: l.z, giro: l.giro, visivel: true, fase: Math.random() * 10 })
    a.carregou.then((ok) => ok && (a.desde = -Math.random() * 6))
    return a
  })
  const foco = new THREE.Vector3(0, 1, 0) // where the crowd looks

  /** What `a` plays from now: a clip once (then `depois`), or looping. */
  function tocar(a, nome, { depois = null, transicao = 0.3 } = {}) {
    if (!a?.v || !nome) return
    a.pedido = { nome, depois, ate: depois ? performance.now() / 1000 + (a.v.duracao(nome) || 2) - transicao : Infinity, transicao }
  }
  /** `a` walks (or runs) through `pontos` ({ x, z, y? }: y eases in over that stretch, a step up), turning as it goes. */
  function irPor(a, pontos, { correndo = false } = {}) {
    if (!a?.v) return Promise.resolve()
    return new Promise((ok) => {
      a.rota = pontos.map((p) => ({ ...p }))
      a.trecho = null
      a.vel = correndo ? a.velCorrer : a.velAndar
      a.aoChegar = ok
      a.vel *= a.ritmo ?? 1
      tocar(a, correndo ? a.correr : a.andar, { transicao: 0.25 })
    })
  }
  /** `a` turns to `giro` in place; resolves once it faces it. */
  async function virar(a, giro) {
    if (!a?.v) return
    a.giroQuer = giro
    while (estado.vivo && Math.abs(angDif(a.giro, giro)) > 0.06) await espera(30)
  }
  const rumoA = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
  const direita3 = (giro, alvo) => alvo.set(-Math.cos(giro), 0, Math.sin(giro)) // the character's right
  const frente3 = (giro, alvo) => alvo.set(Math.sin(giro), 0, Math.cos(giro))

  // --- Medals and their cushion --------------------------------------------------------------------------------------
  // Origin: the ribbon's top, at the neck; the medal hangs under it facing +z. On the cushion it lies face up.
  const rostoTex = gradiente(512, 512, (g, w) => {
    g.fillStyle = "#cfcfcf"
    g.fillRect(0, 0, w, w)
    const c = w / 2
    // the raised field, the laurel round it, the Σ in the middle (white is raised: the map also lights it)
    g.fillStyle = "#e9e9e9"
    g.beginPath()
    g.arc(c, c, w * 0.42, 0, Math.PI * 2)
    g.fill()
    louro(g, c, c * 1.02, w * 0.36, "#ffffff", "#8c8c8c")
    g.fillStyle = "#ffffff"
    g.strokeStyle = "#7a7a7a"
    g.lineWidth = 6
    g.font = fonte(800, w * 0.42)
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.strokeText("Σ", c, c + 6)
    g.fillText("Σ", c, c + 6)
    // its ring of dots
    g.fillStyle = "#9a9a9a"
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2
      g.beginPath()
      g.arc(c + Math.cos(a) * w * 0.46, c + Math.sin(a) * w * 0.46, 4, 0, Math.PI * 2)
      g.fill()
    }
  })
  const costasTex = {}
  const costas = (n) =>
    (costasTex[n] ??= gradiente(512, 512, (g, w) => {
      g.fillStyle = "#e4e4e4"
      g.fillRect(0, 0, w, w)
      g.fillStyle = "#8a8a8a"
      g.textAlign = "center"
      g.textBaseline = "middle"
      g.font = fonte(800, w * 0.3)
      g.fillText(`${n}º`, w / 2, w * 0.44)
      g.font = fonte(700, w * 0.075)
      g.fillText(titulo.toUpperCase(), w / 2, w * 0.68)
    }))
  const fitaTex = gradiente(64, 256, (g, w, h) => {
    g.fillStyle = KLEIN
    g.fillRect(0, 0, w, h)
    g.fillStyle = PAPEL
    g.fillRect(w * 0.14, 0, w * 0.08, h)
    g.fillRect(w * 0.78, 0, w * 0.08, h)
    g.fillStyle = "#ffc93c"
    g.fillRect(w * 0.44, 0, w * 0.12, h)
  })
  const fitaMat = new THREE.MeshStandardMaterial({ map: fitaTex, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.1 })
  const brilhoTex = gradiente(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    r.addColorStop(0, "rgba(255,255,255,1)")
    r.addColorStop(0.2, "rgba(255,240,200,0.6)")
    r.addColorStop(1, "rgba(255,240,200,0)")
    g.fillStyle = r
    g.fillRect(0, 0, w, w)
    g.fillStyle = "rgba(255,255,255,0.95)"
    g.fillRect(w / 2 - 1, 2, 2, w - 4)
    g.fillRect(2, w / 2 - 1, w - 4, 2)
  })
  const RAIO = 0.085
  const PENDE = 0.23 // from the ribbon's top to the medal's centre
  const medalhas = []
  const UP = new THREE.Vector3(0, 1, 0)
  function novaMedalha(n) {
    const grupo = new THREE.Group()
    const corpo = new THREE.Group()
    corpo.position.y = -PENDE
    grupo.add(corpo)
    const mat = metal(METAIS[n], { roughness: 0.3 })
    const borda = malha(new THREE.CylinderGeometry(RAIO, RAIO, 0.02, 48, 1, true), mat, true)
    borda.rotation.x = Math.PI / 2
    corpo.add(borda)
    for (const lado of [1, -1]) {
      const rosto = malha(
        new THREE.CircleGeometry(RAIO, 48),
        new THREE.MeshStandardMaterial({ color: cor(METAIS[n]), metalness: 0.92, roughness: 0.3, map: lado > 0 ? rostoTex : costas(n), bumpMap: lado > 0 ? rostoTex : costas(n), bumpScale: 3 }),
      )
      rosto.position.z = lado * 0.0101
      if (lado < 0) rosto.rotation.y = Math.PI
      corpo.add(rosto)
      const aro = malha(new THREE.TorusGeometry(RAIO - 0.004, 0.0065, 8, 48), mat)
      aro.position.z = lado * 0.01
      corpo.add(aro)
    }
    const argola = malha(new THREE.TorusGeometry(0.016, 0.0045, 8, 20), mat)
    argola.rotation.y = Math.PI / 2
    argola.position.y = RAIO + 0.012
    corpo.add(argola)
    // the ribbon: two strips from the neck's sides down to the ring
    const fitas = [-1, 1].map(() => {
      const f = malha(new THREE.PlaneGeometry(1, 1), fitaMat, true)
      grupo.add(f)
      return f
    })
    const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex, transparent: true, depthTest: false, blending: THREE.AdditiveBlending }))
    brilho.position.set(0.035, -PENDE + 0.03, 0.03)
    brilho.scale.setScalar(0.0001)
    grupo.add(brilho)
    grupo.scale.setScalar(1.45 * (H / 1.6))
    cena.add(grupo)
    const m = { grupo, corpo, fitas, brilho, n, modo: "almofada", abre: 0.085, flare: 0, balanco: 0, desde: 0, onde: new THREE.Vector3(), giro: 0, a: null }
    medalhas.push(m)
    return m
  }
  const t1 = new THREE.Vector3()
  const t2 = new THREE.Vector3()
  const t3 = new THREE.Vector3()
  function formarFita(m, mostrar) {
    m.fitas.forEach((f, i) => {
      f.visible = mostrar
      if (!mostrar) return
      const lado = i ? 1 : -1
      t1.set(lado * m.abre, 0, -0.025) // at the neck
      t2.set(lado * 0.012, -PENDE + RAIO + 0.012, 0.004) // at the ring
      t3.subVectors(t1, t2)
      f.scale.set(0.05, t3.length(), 1)
      f.position.addVectors(t1, t2).multiplyScalar(0.5)
      f.quaternion.setFromUnitVectors(UP, t3.normalize())
    })
  }
  // The cushion the bearer carries: Klein velvet, gold piping and tassels; the medals in rows by place
  const almofada = new THREE.Group()
  {
    const veludo = malha(Caixa(0.74, 0.07, 0.62, 0.03), padrao(KLEIN, { roughness: 0.95 }))
    almofada.add(veludo)
    for (const [x, z] of [[-0.37, -0.31], [0.37, -0.31], [-0.37, 0.31], [0.37, 0.31]]) {
      const borla = malha(new THREE.SphereGeometry(0.025, 10, 8), ouroMetal)
      borla.position.set(x, -0.02, z)
      almofada.add(borla)
    }
    const debrum = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.012, 0.64), metal(METAIS[1]))
    almofada.add(debrum)
  }
  almofada.visible = false
  let mostrarAlmofada = false
  cena.add(almofada)
  // every medal of the ceremony on it from the start: gold at the back, bronze at the front, overlapping as coins
  const naAlmofada = { 1: [], 2: [], 3: [] }
  for (const n of [1, 2, 3]) {
    const quantas = degraus[n].pessoas.length
    for (let i = 0; i < quantas; i++) {
      const m = novaMedalha(n)
      const passo = Math.min(0.2, 0.46 / Math.max(1, quantas))
      m.slot = new THREE.Vector3((i - (quantas - 1) / 2) * passo, 0.05 + i * 0.004, { 1: -0.17, 2: 0, 3: 0.17 }[n])
      m.grupo.visible = false
      naAlmofada[n].push(m)
    }
  }
  const vAux = new THREE.Vector3()
  const vAux2 = new THREE.Vector3()
  const DEITADA = new THREE.Euler(-Math.PI / 2, 0, 0)
  /** Where a medal hangs on `a`: under the neck, a little forward, turned with the body. */
  function noPescoco(a, alvo) {
    const pescoco = a.v?.cabeca()?.parent
    if (!pescoco) return alvo.set(a.x, a.y + H * 0.82, a.z)
    pescoco.getWorldPosition(alvo)
    return alvo.addScaledVector(frente3(a.giro, vAux2), 0.1 * (H / 1.6))
  }

  // --- Paper in the air (3D): thrown from the stands, raining over the podium ---------------------------------------
  const CONF_N = 1400
  const confetes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.05, 0.03), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONF_N)
  confetes.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  confetes.frustumCulled = false
  const confCor = new THREE.Color()
  const conf = Array.from({ length: CONF_N }, (_, i) => {
    confetes.setColorAt(i, confCor.copy(cor(CONFETE[i % CONFETE.length])))
    return { vivo: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), vida: 0, chao: false }
  })
  confetes.instanceColor.needsUpdate = true
  cena.add(confetes)
  let proximoConf = 0
  function soltarConfete(origem, n, { para = null, forca = 4, espalha = 1 } = {}) {
    for (let i = 0; i < n; i++) {
      const c = conf[proximoConf]
      proximoConf = (proximoConf + 1) % CONF_N
      c.vivo = true
      c.chao = false
      c.vida = 9 + Math.random() * 4
      c.p.copy(origem).add(vAux.set((Math.random() - 0.5) * 0.3 * espalha, Math.random() * 0.2, (Math.random() - 0.5) * 0.3 * espalha))
      if (para) c.v.subVectors(para, origem).setY(0).normalize().multiplyScalar(forca * (0.25 + Math.random() * 0.35))
      else c.v.set((Math.random() - 0.5) * forca * 0.5, 0, (Math.random() - 0.5) * forca * 0.5)
      c.v.y = forca * (0.55 + Math.random() * 0.6)
      c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
      c.w.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14)
    }
  }
  function chuvaDeConfete(n) {
    for (let i = 0; i < n; i++) {
      const c = conf[proximoConf]
      proximoConf = (proximoConf + 1) % CONF_N
      c.vivo = true
      c.chao = false
      c.vida = 10 + Math.random() * 5
      c.p.set((Math.random() - 0.5) * (metadeLargura * 2 + 3), 4.2 + Math.random() * 2.5, (Math.random() - 0.4) * 3)
      c.v.set((Math.random() - 0.5) * 0.4, -0.2, (Math.random() - 0.5) * 0.4)
      c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
      c.w.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14)
    }
  }
  const mConf = new THREE.Matrix4()
  const qConf = new THREE.Quaternion()
  const sConf = new THREE.Vector3(1, 1, 1)
  function passoConfete(dt, s) {
    for (let i = 0; i < CONF_N; i++) {
      const c = conf[i]
      if (!c.vivo) {
        mConf.makeScale(0, 0, 0)
        confetes.setMatrixAt(i, mConf)
        continue
      }
      c.vida -= dt
      if (c.vida <= 0) c.vivo = false
      if (!c.chao) {
        c.v.y -= 6 * dt
        // paper: the air holds it, it flutters down
        const arrasto = Math.exp(-dt * (c.v.y < 0 ? 3.2 : 1.2))
        c.v.multiplyScalar(arrasto)
        if (c.v.y < -0.9) c.v.y = -0.9
        c.p.addScaledVector(c.v, dt)
        c.p.x += Math.sin(s * 3 + i) * 0.25 * dt
        c.r.x += c.w.x * dt
        c.r.y += c.w.y * dt
        c.r.z += c.w.z * dt
        if (c.p.y <= 0.008) {
          c.p.y = 0.008 + (i % 7) * 0.0006
          c.chao = true
          c.r.set(-Math.PI / 2, 0, c.r.z)
          c.vida = Math.min(c.vida, 30)
        }
      }
      qConf.setFromEuler(c.r)
      mConf.compose(c.p, qConf, c.vida < 1 ? sConf.setScalar(c.vida) : sConf.setScalar(1))
      confetes.setMatrixAt(i, mConf)
    }
    confetes.instanceMatrix.needsUpdate = true
  }

  // --- Camera, the director ----------------------------------------------------------------------------------------
  const camera = new THREE.PerspectiveCamera(30, L / A, 0.1, 200)
  camera.setViewOffset(L, A, -(CENTRO_X - L / 2), 0, L, A)
  const tanMeia = Math.tan(THREE.MathUtils.degToRad(15))
  const geral = () => {
    const metade = metadeLargura + 1.1
    const dist = (metade * (L / 1400)) / (tanMeia * (L / A)) + FRENTE
    return { pos: [0, 1.4 + dist * 0.2, dist + 0.6], alvo: [0, 0.95, -0.4] }
  }
  const media = (lista) => {
    const ok = lista.filter((a) => a?.v)
    if (!ok.length) return [0, -2]
    return [ok.reduce((s, a) => s + a.x, 0) / ok.length, ok.reduce((s, a) => s + a.z, 0) / ok.length]
  }
  const plano = {
    abertura: () => ({ pos: [0, 9, 20], alvo: [0, 0.6, -2.5] }),
    geral,
    portao: () => ({ pos: [0.3, 2.7, 4.8], alvo: [0, 1.35, PORTAO_Z] }),
    chegada: () => ({ pos: [1.6, 4.4, 6.4], alvo: [0.6, 0.7, -2.4] }),
    suspense: () => ({ pos: [0, 2.3, 7.5], alvo: [0, 1.15, -2.6] }),
    seguir: (lista) => () => {
      const [x, z] = media(lista)
      return { pos: [x * 0.7 + 1.8, 2.0, z + 5.2], alvo: [x, 1.05, z - 0.4] }
    },
    degrau: (n) => {
      const d = degraus[n]
      const dist = Math.max(4.6, ((d.w / 2 + 0.7) * (L / LARGURA_UTIL)) / (tanMeia * (L / A)))
      return { pos: [d.x * 0.85 + 0.5, d.h + 1.55, FRENTE + dist], alvo: [d.x, d.h + 0.95, 0] }
    },
    entrega: (r) => () => {
      const x = (mestre.x + r.x) / 2
      const z = (mestre.z + r.z) / 2
      return { pos: [x + 2.1, 1.85, z + 3.3], alvo: [x - 0.15, 1.3, z - 0.1] }
    },
    plateia: (lado) => () => ({ pos: [lado * 0.6, 1.6, 0.9], alvo: [lado * (metadeLargura + 2.5), 1.2, 1.1] }),
  }
  const cam = { pos: new THREE.Vector3(...plano.abertura().pos), alvo: new THREE.Vector3(...plano.abertura().alvo), quer: plano.abertura, rigidez: 1.2, deriva: 0 }
  const corte = (qual, rigidez = 1.6, seco = false) => {
    cam.quer = qual
    cam.rigidez = rigidez
    if (seco) {
      const q = qual()
      cam.pos.set(...q.pos)
      cam.alvo.set(...q.alvo)
    }
  }

  // --- The sky: fireworks (2D, behind the 3D, above the wall) ----------------------------------------------------------
  const fogos = []
  function foguete(cores = ["#ffd166", "#f4f5f7", "#85a7ff"]) {
    const x = CENTRO_X - LARGURA_UTIL / 2 + Math.random() * LARGURA_UTIL
    const y = 70 + Math.random() * 220
    const c = cores[(Math.random() * cores.length) | 0]
    const n = 70 + ((Math.random() * 40) | 0)
    const v = 4 + Math.random() * 3
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const r = v * (0.7 + Math.random() * 0.3)
      fogos.push({ x, y, vx: Math.cos(a) * r, vy: Math.sin(a) * r, vida: 1, cor: Math.random() < 0.2 ? "#ffffff" : c, px: x, py: y })
    }
  }
  const vProj = new THREE.Vector3()
  function projetar(x, y, z) {
    vProj.set(x, y, z).project(camera)
    return [((vProj.x + 1) / 2) * L, ((1 - vProj.y) / 2) * A, vProj.z]
  }
  let flash = 0
  function desenharCeu(dt) {
    g2.clearRect(0, 0, L, A)
    g2.globalCompositeOperation = "lighter"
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
    g2.globalCompositeOperation = "source-over"
    flash *= Math.exp(-dt * 3.2)
    clarao.style.opacity = flash > 0.01 ? (flash * 0.6).toFixed(3) : "0"
  }

  // --- The frame loop ---------------------------------------------------------------------------------------------
  let ultimo = 0
  let antes = performance.now() / 1000
  const vDir = new THREE.Vector3()
  const vLado = new THREE.Vector3()
  function animarAtor(a, s, dt) {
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
      a.desde = a.desde || s
    }
    // along its route
    if (a.rota?.length) {
      const p = a.rota[0]
      if (!a.trecho) a.trecho = { y0: a.y, len: Math.hypot(p.x - a.x, p.z - a.z) || 1e-4 }
      const dx = p.x - a.x
      const dz = p.z - a.z
      const dist = Math.hypot(dx, dz)
      const rumo = Math.atan2(dx, dz)
      if (dist > 0.02) a.giroQuer = rumo
      const desvio = Math.abs(angDif(a.giro, rumo))
      const vel = a.vel * (dist < 0.02 ? 1 : desvio > 1.3 ? 0.2 : desvio > 0.6 ? 0.6 : 1)
      const passo = Math.min(dist, vel * dt)
      if (dist > 1e-5) {
        a.x += (dx / dist) * passo
        a.z += (dz / dist) * passo
      }
      if (p.y != null) a.y = a.trecho.y0 + (p.y - a.trecho.y0) * suave(1 - Math.max(0, dist - passo) / a.trecho.len)
      if (dist - passo < 0.004) {
        a.x = p.x
        a.z = p.z
        if (p.y != null) a.y = p.y
        a.rota.shift()
        a.trecho = null
        if (!a.rota.length) {
          a.rota = null
          tocar(a, a.parado, { transicao: 0.3 })
          const f = a.aoChegar
          a.aoChegar = null
          f?.()
        }
      }
    }
    if (a.giroQuer != null) {
      const d = angDif(a.giro, a.giroQuer)
      a.giro += Math.sign(d) * Math.min(Math.abs(d), dt * 6.5)
    }
    a.v.raiz.position.set(a.x, a.y + a.pe, a.z)
    a.v.raiz.rotation.y = a.giro
    if (a.olharPara) {
      const ang = angDif(a.giro, Math.atan2(a.olharPara.x - a.x, a.olharPara.z - a.z))
      a.v.olhar(Math.max(-0.9, Math.min(0.9, ang)), a.inclina ?? 0)
    } else a.v.olhar(0, a.inclina ?? 0)
    a.curva += (a.curvaQuer - a.curva) * Math.min(1, dt * 5)
    a.v.curvar?.(a.curva)
    // hands: a wave, a clap, or a target the script set
    const k = H / 1.6
    if (a.aceno) {
      direita3(a.giro, vLado)
      frente3(a.giro, vDir)
      const ida = Math.sin((s - a.aceno) * 8)
      a.v.alcancar({ R: vAux.set(a.x, a.y + 1.42 * k, a.z).addScaledVector(vLado, 0.3 + ida * 0.08).addScaledVector(vDir, 0.12) })
    } else if (a.palmas) {
      direita3(a.giro, vLado)
      frente3(a.giro, vDir)
      const abre = 0.025 + 0.085 * Math.abs(Math.sin((s - a.palmas) * 7.5 + (a.fase ?? 0)))
      const c = vAux.set(a.x, a.y + 1.02 * k, a.z).addScaledVector(vDir, 0.3)
      a.v.alcancar({ L: c.clone().addScaledVector(vLado, -abre), R: c.clone().addScaledVector(vLado, abre) })
    } else a.v.alcancar(a.maos ?? {})
    a.v.atualizar((s - a.desde) * (a.ritmo ?? 1))
  }
  function quadro(agora) {
    if (!estado.vivo) return
    requestAnimationFrame(quadro)
    const fps = estado.acabou ? 24 : 30
    if (agora - ultimo < 1000 / (fps + 1)) return
    ultimo = agora
    const s = agora / 1000
    const dt = Math.min(0.25, s - antes)
    antes = s
    if (!noAr()) return
    estado.quadros++
    // the camera glides to its shot (or drifts slowly in the wide)
    const q = cam.quer()
    const kc = 1 - Math.exp(-dt * cam.rigidez)
    cam.deriva += dt
    const balanco = cam.quer === geral ? Math.sin(cam.deriva * 0.25) * 0.6 : 0
    cam.pos.lerp(vAux.set(q.pos[0] + balanco, q.pos[1], q.pos[2]), kc)
    cam.alvo.lerp(vAux.set(...q.alvo), kc)
    camera.position.copy(cam.pos)
    camera.lookAt(cam.alvo)
    // the gate
    for (const p of portas) {
      p.aberta += (p.quer - p.aberta) * Math.min(1, dt * 2.6)
      p.pivo.rotation.y = -p.lado * 1.75 * suave(p.aberta)
    }
    portao.luz += (portao.quer - portao.luz) * Math.min(1, dt * 2.5)
    luzPortao.material.opacity = portao.luz
    luzPortao.material.color.copy(portao.cor)
    poçaPortao.material.opacity = portao.luz * 0.5
    poçaPortao.material.color.copy(portao.cor)
    for (let i = fumacas.length - 1; i >= 0; i--) {
      const f = fumacas[i]
      f.vida += dt
      const k = f.vida / f.dur
      if (k >= 1) {
        cena.remove(f.s)
        f.s.material.dispose()
        fumacas.splice(i, 1)
        continue
      }
      f.s.position.x += f.vx * dt
      f.s.position.z += f.vz * dt * (1 - k)
      f.s.position.y += 0.05 * dt
      f.s.scale.setScalar(f.tam * (0.6 + k * 1.6))
      f.s.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.3)) * 0.75
    }
    // banners
    for (const b of bandeiras) {
      const pos = b.geo.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = b.base[i * 3] + 0.425
        pos.array[i * 3 + 2] = Math.sin(s * 2.2 + b.fase + x * 4.5 + b.base[i * 3 + 1] * 1.2) * 0.07 * x
      }
      pos.needsUpdate = true
    }
    // the beams
    for (const f of [...fachos, ...buscas]) {
      f.forca += (f.quer - f.forca) * Math.min(1, dt * 3)
      f.cone.material.uniforms.uForca.value = f.forca * (0.9 + 0.1 * Math.sin(s * 2.3 + (f.d?.n ?? f.lado)))
      f.cone.visible = f.forca > 0.01
      if (f.pool) f.pool.material.opacity = Math.min(1, f.forca) * 0.55
    }
    for (const f of buscas) {
      const ax = Math.sin(s * 0.9 * f.lado + f.lado) * 0.55 - f.lado * 0.25
      const az = 0.25 + Math.sin(s * 0.7 + f.lado * 2) * 0.25
      f.pivo.rotation.set(-az, 0, ax)
    }
    // people
    let i = 0
    for (const a of atores) {
      if (!a.v) continue
      a.v.raiz.visible = a.visivel
      if (!a.visivel) continue
      // the crowd at every other frame, in two halves (their looks are their whole cost)
      if (a.plateia) {
        a.olharPara = foco
        if ((estado.quadros + i++) % 2) continue
        animarAtor(a, s, dt * 2)
      } else animarAtor(a, s, dt)
    }
    // the cushion in the bearer's hands, its medals on it
    almofada.visible = mostrarAlmofada && !!bandeja?.v && bandeja.visivel
    if (almofada.visible) {
      frente3(bandeja.giro, vDir)
      direita3(bandeja.giro, vLado)
      almofada.position.set(bandeja.x, bandeja.y + 1.0 * (H / 1.6), bandeja.z).addScaledVector(vDir, 0.42)
      almofada.rotation.y = bandeja.giro
      bandeja.maos = { L: almofada.position.clone().addScaledVector(vLado, -0.33).add(vAux.set(0, -0.03, 0)), R: almofada.position.clone().addScaledVector(vLado, 0.33).add(vAux.set(0, -0.03, 0)) }
    }
    for (const m of medalhas) {
      const g = m.grupo
      if (m.modo === "almofada") {
        g.visible = almofada.visible
        if (!g.visible) continue
        // lying on its back (its centre on the slot), its ribbon tucked under
        g.position.copy(m.slot).applyEuler(almofada.rotation).add(almofada.position)
        g.position.add(vAux.set(0, 0, -PENDE).applyAxisAngle(UP, almofada.rotation.y))
        g.quaternion.setFromEuler(DEITADA).premultiply(qConf.setFromAxisAngle(UP, almofada.rotation.y))
        formarFita(m, false)
      } else if (m.modo === "maos" || m.modo === "ar") {
        // in the hands: held out at the chest by the ribbon's ends, both hands on them
        if (m.modo === "maos" && m.com?.v) {
          const a = m.com
          frente3(a.giro, vDir)
          direita3(a.giro, vLado)
          m.onde.set(a.x, a.y + 1.15 * (H / 1.6), a.z).addScaledVector(vDir, 0.3)
          a.maos = {
            L: m.onde.clone().addScaledVector(vLado, -m.abre - 0.02).add(vAux.set(0, -0.02, 0)),
            R: m.onde.clone().addScaledVector(vLado, m.abre + 0.02).add(vAux.set(0, -0.02, 0)),
          }
        }
        g.visible = true
        g.position.copy(m.onde)
        g.quaternion.setFromAxisAngle(UP, m.giro)
        formarFita(m, true)
      } else if (m.modo === "pescoco") {
        g.visible = m.a.visivel
        noPescoco(m.a, g.position)
        // hanging: it swings a little after it's put on, then now and then as they move
        const t = s - m.desde
        const ba = m.balanco * Math.exp(-t * 1.4) * Math.sin(t * 6.5)
        g.quaternion.setFromAxisAngle(UP, m.a.giro)
        g.rotateX(ba + 0.12 * Math.sin(m.a.curva))
        formarFita(m, true)
      }
      m.flare = Math.max(0, m.flare - dt * 1.4)
      if (m.modo === "pescoco" && Math.random() < dt * 0.2) m.flare = 0.6
      m.brilho.scale.setScalar(0.32 * m.flare + 0.0001)
      m.brilho.material.rotation += dt * 1.2
    }
    passoConfete(dt, s)
    desenho.desenhar(cena, camera, ss, cam.pos.distanceTo(cam.alvo))
    desenharCeu(dt)
    // the names over the heads
    for (const d of Object.values(degraus))
      for (const p of d.pessoas) {
        const a = p.ator
        const mostra = a.v && a.visivel && p.nomeVisivel
        p.rotulo.classList.toggle("on", !!mostra)
        if (!mostra) continue
        const cabeca = a.v?.cabeca()
        const topo = cabeca ? cabeca.getWorldPosition(vAux).y + 0.42 * (H / 1.6) : a.y + H * 1.05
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
  function letreiroDe(sobre, grande, { cor: c = PAPEL, classe = "" } = {}) {
    letreiro.replaceChildren(el("small", null, sobre), el("b", null, grande))
    letreiro.style.setProperty("--cor", c)
    letreiro.className = `po-letreiro ${classe}`
    void letreiro.offsetWidth
    letreiro.classList.add("on")
  }
  const apagarLetreiro = () => letreiro.classList.remove("on")
  const falas = falasDoPodio(lugares, { tam, entregaLuan: !!luan })
  /** The narrator says moment `qual`'s line: its length in seconds (0 without it). */
  const falar = async (qual) => {
    try {
      return (await voz?.falar(falas[qual])) || 0
    } catch {
      return 0
    }
  }
  const esperarTodos = (lista, ms) => Promise.race([Promise.all(lista.map((a) => a?.carregou ?? null)), espera(ms)])
  const plateiaFaz = (o_que, { parte = 1, ms = 0 } = {}) => {
    const s = performance.now() / 1000
    for (const a of torcida) {
      if (!a.v || Math.random() > parte) continue
      if (o_que === "palmas") {
        a.palmas = s
        setTimeout(() => (a.palmas = null), ms || 4000 + Math.random() * 1500)
      } else if (o_que === "festa") {
        a.palmas = null
        setTimeout(() => vivo() && tocar(a, Math.random() < 0.5 ? a.festa : primeira(a.v, "passinho", "comemora"), { depois: a.parado }), Math.random() * 500)
      }
    }
  }
  /** Some of the crowd throw paper at the podium. */
  function plateiaJoga(parte = 0.6, n = 14) {
    const alvo = new THREE.Vector3(0, 1.2, 0)
    for (const a of torcida) {
      if (!a.v || Math.random() > parte) continue
      setTimeout(() => {
        if (!vivo()) return
        tocar(a, a.festa, { depois: a.parado })
        setTimeout(() => vivo() && soltarConfete(new THREE.Vector3(a.x, a.y + 1.5, a.z), n, { para: alvo, forca: 4.2 }), 350)
      }, Math.random() * 900)
    }
  }
  function abrirPortao(h) {
    portao.cor.copy(cor(h)).lerp(new THREE.Color(1, 1, 1), 0.45)
    portao.quer = 1
    for (const p of portas) p.quer = 1
    soltarFumaca()
    som("portao")
  }
  function fecharPortao() {
    portao.quer = 0
    for (const p of portas) p.quer = 0
  }

  /** A team's entrance: out of the gate, down the carpet, round to the back of their step and up onto it. */
  async function entrada(n, { correndo = false } = {}) {
    const d = degraus[n]
    const gente = d.pessoas.map((p) => p.ator)
    foco.set(0, 1.4, PORTAO_Z + 1)
    corte(plano.portao, 2.2)
    const fala = falar(n)
    await Promise.all([esperarTodos(gente, 4500), pausa(n === 1 ? 300 : 1300)])
    if (!vivo()) return
    abrirPortao(METAIS[n])
    // in a line inside the gate, the captain first
    const fila = [...d.pessoas].sort((a, b) => (a === d.pessoas[0] ? -1 : b === d.pessoas[0] ? 1 : 0))
    fila.forEach((p, k) => {
      const a = p.ator
      Object.assign(a, { x: (k % 2 ? 0.35 : -0.35) * Math.min(1, k), z: PAREDE_Z - 0.4 - k * 0.6, y: 0, giro: 0, giroQuer: 0, visivel: true })
    })
    await pausa(500)
    const voltas = fila.map(async (p, k) => {
      await pausa(k * (correndo ? 380 : 650))
      if (!vivo()) return
      const a = p.ator
      const atrasZ = -FRENTE - 0.42
      const corredor = p.x > 0 ? 0.35 : p.x < 0 ? -0.35 : 0
      const rota = [
        { x: corredor * 0.5, z: PORTAO_Z + 1.0 },
        { x: corredor, z: -2.3 },
        { x: p.x, z: atrasZ - 0.4 },
        { x: p.x, z: atrasZ },
        { x: p.x, z: -FRENTE + 0.14, y: d.h }, // the step up
        { x: p.x, z: p.z },
      ]
      await irPor(a, rota, { correndo })
      if (!vivo()) return
      a.giroQuer = -p.x * 0.05
      p.nomeVisivel = true
      a.aceno = performance.now() / 1000
      setTimeout(() => (a.aceno = null), 2200)
    })
    // the camera goes with them down the carpet, then to their step
    await pausa(1500)
    corte(plano.seguir(gente), 1.6)
    foco.set(0, 1.2, -2)
    const durFala = await fala
    await Promise.race([Promise.all(voltas.slice(0, 1)), pausa(9000)])
    corte(() => plano.degrau(n), 1.5)
    await Promise.race([Promise.all(voltas), pausa(9000)])
    if (n !== 1) fecharPortao()
    foco.set(d.x, d.h + 1.2, 0)
    for (const f of fachos) if (f.d === d) f.quer = 1
    som("impacto")
    letreiroDe(`${n}º lugar`, d.lugar.times.map((t) => t.nome).join(" e "), { cor: METAIS[n], classe: n === 1 ? "campeao" : "" })
    som(n === 1 ? "festa" : "palmas")
    plateiaFaz("palmas", { parte: 0.8 })
    await pausa(900)
    for (const [i, p] of d.pessoas.entries())
      setTimeout(() => vivo() && tocar(p.ator, n === 1 && i === 0 ? p.ator.taca ?? p.ator.festa : p.ator.festa, { depois: p.ator.parado }), i * 200)
    return durFala
  }

  /** The medals of step n: the one giving them goes along its front, a medal from the cushion to each. */
  async function entregar(n) {
    const d = degraus[n]
    // the nearest first, then along the step
    const lista = [...d.pessoas].sort((a, b) => Math.abs(a.x - mestre.x) - Math.abs(b.x - mestre.x))
    for (const p of lista) {
      if (!vivo()) return
      const r = p.ator
      const m = naAlmofada[n].shift()
      if (!m) continue
      if (!mestre?.v) {
        await descer(r, m, n)
        continue
      }
      corte(plano.entrega(r), 1.8)
      foco.set(r.x, r.y + 1.2, r.z)
      // to the front of them; the bearer a step back at their side, the cushion held out
      const lado = -1
      await Promise.all([
        irPor(mestre, [{ x: r.x, z: Z_ENTREGA }]),
        bandeja?.v ? irPor(bandeja, [{ x: r.x + lado * 0.78, z: Z_ENTREGA + 0.42 }]) : null,
      ])
      if (!vivo()) return
      if (bandeja?.v) bandeja.giroQuer = rumoA(bandeja, mestre) - 0.5 * lado
      await virar(mestre, bandeja?.v ? rumoA(mestre, bandeja) : Math.PI)
      // takes it: a hand to the cushion, and it's in both hands
      if (bandeja?.v) {
        const pega = m.grupo.position.clone().add(vAux.set(0, 0.03, 0))
        mestre.maos = { R: pega }
        await pausa(420)
      }
      // its face away from whoever will wear it, as it will hang
      m.modo = "maos"
      m.com = mestre
      m.giro = r.giro
      m.abre = 0.13
      await virar(mestre, Math.PI)
      await pausa(150)
      mestre.olharPara = r
      r.olharPara = mestre
      // they bend down to it; the ribbon goes up over their head and down onto the neck
      r.curvaQuer = 0.62
      r.inclina = 0.3
      const inicio = m.onde.clone()
      m.modo = "ar"
      const pescoco = new THREE.Vector3()
      const dur = 1.5
      const desde = performance.now()
      while (vivo()) {
        const k = Math.min(1, (performance.now() - desde) / 1000 / dur)
        noPescoco(r, pescoco)
        const sobe = suave(Math.min(1, k / 0.55))
        const desce = suave(Math.max(0, (k - 0.55) / 0.45))
        const topo = pescoco.clone().add(vAux.set(0, 0.62 * (H / 1.6), 0.12))
        m.onde.lerpVectors(inicio, topo, sobe).lerp(pescoco, desce)
        m.giro = r.giro
        m.abre = 0.13 - 0.045 * desce
        // both hands on the ribbon's ends
        direita3(mestre.giro, vLado)
        mestre.maos = {
          L: m.onde.clone().addScaledVector(vLado, -m.abre - 0.02).add(vAux.set(0, -0.02, 0)),
          R: m.onde.clone().addScaledVector(vLado, m.abre + 0.02).add(vAux.set(0, -0.02, 0)),
        }
        if (k >= 1) break
        await espera(16)
      }
      m.modo = "pescoco"
      m.a = r
      m.desde = performance.now() / 1000
      m.balanco = 0.5
      m.flare = 1.3
      som("medalha", { n })
      mestre.maos = null
      r.curvaQuer = 0
      r.inclina = 0
      await pausa(350)
      // a handshake
      direita3(mestre.giro, vLado)
      const aperto = new THREE.Vector3((mestre.x + r.x) / 2, 0.92 * (H / 1.6) + r.y * 0.5, (mestre.z + r.z) / 2).addScaledVector(vLado, 0.14)
      const desdeA = performance.now()
      while (vivo()) {
        const t = (performance.now() - desdeA) / 1000
        if (t > 0.95) break
        const p2 = aperto.clone().add(vAux.set(0, Math.sin(t * 16) * 0.025 * Math.min(1, t * 3), 0))
        mestre.maos = { R: p2 }
        r.maos = { R: p2 }
        await espera(16)
      }
      mestre.maos = null
      r.maos = null
      r.olharPara = null
      mestre.olharPara = null
      tocar(r, r.titulo ?? r.festa, { depois: r.parado })
      plateiaFaz("palmas", { parte: 0.5, ms: 2500 })
      await pausa(500)
    }
  }
  /** Without anyone to give it: the medal comes down from above onto their neck, spinning. */
  async function descer(r, m, n) {
    m.modo = "ar"
    m.abre = 0.085
    const pescoco = new THREE.Vector3()
    noPescoco(r, pescoco)
    const inicio = pescoco.clone().add(vAux.set(0, 3.2, 0))
    const dur = 1.1
    const desde = performance.now()
    r.curvaQuer = 0.3
    while (vivo()) {
      const k = Math.min(1, (performance.now() - desde) / 1000 / dur)
      noPescoco(r, pescoco)
      m.onde.lerpVectors(inicio, pescoco, saida(k))
      m.giro = r.giro + (1 - saida(k)) * Math.PI * 4
      if (k >= 1) break
      await espera(16)
    }
    m.modo = "pescoco"
    m.a = r
    m.desde = performance.now() / 1000
    m.balanco = 0.4
    m.flare = 1.3
    som("medalha", { n })
    r.curvaQuer = 0
    tocar(r, r.titulo ?? r.festa, { depois: r.parado })
    await pausa(650)
  }

  async function roteiro() {
    await aguardarNoAr()
    if (!vivo()) return
    estado.fase = "abertura"
    escuro.classList.add("on")
    som("hino")
    letreiroDe("Fim do torneio", titulo, { classe: "abertura" })
    corte(plano.abertura, 1, true)
    corte(plano.geral, 0.45)
    foco.set(0, 1, 0)
    for (const f of fachos) f.quer = 0.35
    await esperarTodos(torcida, 2500)
    plateiaFaz("palmas", { parte: 0.6, ms: 5000 })
    const dAbertura = await falar("abertura")
    await pausa(Math.max(4200, dAbertura * 1000 + 300))
    apagarLetreiro()
    for (const f of fachos) f.quer = 0
    for (const n of [3, 2]) {
      estado.fase = `${n}º`
      await entrada(n)
      await pausa(2600)
      apagarLetreiro()
    }
    // the suspense: everything dims, the beams search, a heartbeat, the gate glowing gold
    estado.fase = "suspense"
    for (const f of fachos) f.quer = 0.15
    for (const f of buscas) f.quer = 1.1
    corte(plano.suspense, 0.9)
    foco.set(0, 1.4, PORTAO_Z)
    portao.cor.copy(cor(METAIS[1]))
    portao.quer = 0.35
    som("coracao")
    letreiroDe("E o campeão é…", "", { cor: METAIS[1], classe: "suspense" })
    const dSuspense = await falar("suspense")
    await pausa(Math.max(3400, dSuspense * 1000 + 200))
    for (const f of buscas) f.quer = 0
    flash = 1
    estado.fase = "1º"
    apagarLetreiro()
    // the champions run out to the roar
    som("torcida-campeao")
    confete(["#ffd166", "#f4f5f7", "#e0975a", "#d7dde8"], 7000)
    for (let i = 0; i < 6; i++) setTimeout(() => vivo() && (foguete(), som("fogos")), 300 + i * 650)
    plateiaFaz("festa", { parte: 0.8 })
    setTimeout(() => vivo() && plateiaJoga(0.7, 16), 1200)
    await entrada(1, { correndo: true })
    for (const f of fachos) f.quer = f.d.n === 1 ? 1.2 : 0.7
    chuvaDeConfete(500)
    plateiaJoga(0.5, 12)
    await pausa(3000)
    apagarLetreiro()
    fecharPortao()
    // the medals
    estado.fase = "medalhas"
    await esperarTodos([mestre, bandeja], 3000)
    if (mestre?.v) {
      abrirPortao("#ffffff")
      corte(plano.chegada, 1.4)
      const dMedalhas = falar("medalhas")
      const sai = (a, atraso, lado) => {
        if (!a?.v) return Promise.resolve()
        // a brisk walk: the clip faster with it, so nothing slides
        a.ritmo = 1.3
        Object.assign(a, { x: lado * 0.3, z: PAREDE_Z - 0.4 - atraso * 0.6, y: 0, giro: 0, giroQuer: 0, visivel: true })
        return pausa(atraso * 800).then(() =>
          irPor(a, [
            { x: lado * 0.3, z: PORTAO_Z + 1.0 },
            { x: direita - meio + 0.7 + (lado < 0 ? 0.6 : 0), z: -1.1 },
            { x: direita - meio + 0.5 + (lado < 0 ? 0.6 : 0), z: Z_ENTREGA + (lado < 0 ? 0.5 : 0) },
          ]),
        )
      }
      mostrarAlmofada = true
      await pausa(500)
      const chegadas = [sai(mestre, 0, 1), sai(bandeja, 0.7, -1)]
      letreiroDe("Entrega das medalhas", "", { classe: "medalhas" })
      plateiaFaz("palmas", { parte: 0.7, ms: 5000 })
      som("palmas")
      await dMedalhas
      await Promise.race([Promise.all(chegadas), pausa(14000)])
      fecharPortao()
      apagarLetreiro()
    } else corte(plano.geral, 0.8)
    for (const n of ORDEM) {
      if (!mestre?.v) corte(() => plano.degrau(n), 1.2)
      if (n === 1) {
        const dOuro = await falar("ouro")
        if (dOuro) await pausa(Math.min(1800, dOuro * 1000))
      }
      await entregar(n)
      if (!vivo()) return
      som("palmas")
    }
    // the end: the one who gave them to the front, the whole podium in view, the champions' cup, the fireworks
    estado.fase = "final"
    if (mestre?.v) {
      irPor(mestre, [{ x: 0, z: FRENTE + 1.6 }]).then(() => {
        if (!vivo()) return
        mestre.giroQuer = 0
        tocar(mestre, mestre.festa ?? mestre.parado, { depois: mestre.parado })
      })
      if (bandeja?.v)
        irPor(bandeja, [{ x: direita - meio + 1.1, z: FRENTE + 1.0 }]).then(() => {
          bandeja.giroQuer = -0.9
        })
    }
    corte(plano.geral, 0.7)
    foco.set(0, 1.2, 0)
    flash = 0.5
    som("torcida-campeao")
    som("festa")
    confete(["#ffd166", "#f4f5f7", "#e0975a", "#d7dde8"], 9000)
    chuvaDeConfete(700)
    plateiaJoga(0.9, 16)
    for (const f of fachos) f.quer = 1
    for (const p of degraus[1].pessoas) tocar(p.ator, p === degraus[1].pessoas[0] ? p.ator.taca : p.ator.titulo, { depois: p.ator.parado })
    for (const n of [2, 3]) for (const p of degraus[n].pessoas) tocar(p.ator, p.ator.festa, { depois: p.ator.parado })
    for (let i = 0; i < 10; i++) setTimeout(() => vivo() && (foguete(), som("fogos")), i * 520)
    letreiroDe(titulo, degraus[1].lugar.times.map((t) => t.nome).join(" e "), { cor: METAIS[1], classe: "final" })
    falar("final")
    await pausa(3500)
    aoMarco("final")
    estado.acabou = true
    // and it lives on: someone cheers, the crowd claps or throws paper, a firework
    while (vivo()) {
      await pausa(3500 + Math.random() * 3500)
      const todos = Object.values(degraus).flatMap((d) => d.pessoas)
      const p = todos[(Math.random() * todos.length) | 0]
      if (p?.ator.v) tocar(p.ator, p.ator.festa, { depois: p.ator.parado })
      const sorte = Math.random()
      if (sorte < 0.3) plateiaJoga(0.25, 10)
      else if (sorte < 0.6) plateiaFaz("palmas", { parte: 0.4, ms: 3000 })
      if (Math.random() < 0.4) foguete()
    }
  }
  roteiro().catch((e) => console.warn("pódio", e))

  const api = {
    get fase() {
      return estado.fase
    },
    get quadros() {
      return estado.quadros
    },
    descartar() {
      estado.vivo = false
      for (const a of atores) a.v?.descartar()
      for (const t of texturas) t.dispose()
      desenho.descartar(true)
      for (const e of [ceu, tela, rotulos, letreiro, escuro, clarao]) e.remove()
    },
  }
  window.__podio = api
  return api
}

/** A laurel wreath round (cx, cy): two branches of leaves meeting at the bottom. */
function louro(g, cx, cy, r, cor, traco = null) {
  g.save()
  g.fillStyle = cor
  if (traco) {
    g.strokeStyle = traco
    g.lineWidth = Math.max(1.5, r * 0.025)
  }
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI / 2 + lado * (0.35 + i * 0.27) // from the bottom up the side
      const x = cx + Math.cos(a) * r
      const y = cy + Math.sin(a) * r * 1.02
      g.save()
      g.translate(x, y)
      g.rotate(a + (lado > 0 ? -0.5 : 0.5) + Math.PI / 2)
      g.beginPath()
      g.ellipse(0, 0, r * 0.07, r * 0.17, 0, 0, Math.PI * 2)
      g.fill()
      if (traco) g.stroke()
      g.restore()
    }
  }
  g.restore()
}

function hexA(h, a) {
  const n = parseInt(h.slice(1, 7), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`
}
