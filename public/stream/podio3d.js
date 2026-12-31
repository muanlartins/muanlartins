// The podium's ceremony (2026-12-18; Luan, through the Oficina: "a cena final, depois que o campeão for declarado,
// com o hino do canal tocando e o pódio aparecendo… as equipes subindo no pódio aos poucos… eu colocando a medalha no
// pescoço dos personagens… para torneio de 1v1, 2v2 ou 3v3"). Its third version, 2026-12-25 ("ainda está extremamente
// artificial… aquele padrão de 3D de qualidade", the Festa's): a square at night modelled and baked in Blender
// (scripts/podio/, podio/cenario.js), people who walk as people do (captured walks along curves, easing in and out,
// each at their own pace), a crowd where nobody follows a common order (plateia3d.js), a director who cuts, and a sound
// desk of its own (podio/som.js) where everything steps back for the narrator.
//
//   abertura   the night over the square, the screen, down over the crowd to the podium; the anthem
//   3º, 2º     the narrator calls the team; the gate opens in their colour, they walk out down the carpet, round to
//              the back of their step and up onto it, and wave
//   suspense   the lights go down, the beams search, a heartbeat, the gate glowing gold
//   1º         the champions run out: fireworks, paper, the roar
//   medalhas   Luan's character (or, when he's on the podium, the master of ceremonies) comes out with the medals'
//              bearer: at each one, the medal over their head as they bend down; the captains get a handshake, the
//              champions' captain the cup
//   final      the whole podium, the cup up, fireworks; the tournament's best come in (campeonato.html)
//
// Everything runs on the ceremony's own clock (`t`, seconds on the air): off the air it holds, and a capture frame by
// frame gets the same scene. 30 frames a second, nothing drawn off the air.
//
// Since 2026-12-28 also a match of two teams (Luan: "pra partidas comuns também… não só torneio com múltiplos times"):
// the same ceremony with the 1st and the 2nd alone, on a podium of two steps, its words the match's or the series'.
import { LUZ, G_SOLIDO, G_DOIS, cruda, metal, montarCenario } from "./podio/cenario.js"
import { criarClima } from "./podio/clima.js"
import { criarPlateia } from "./plateia3d.js"
import { criarPes } from "./torcedor3d/pes.js"

const L = 1920
const A = 1080
// The composition's centre on screen: right of OBS's camera (bottom left, x 40–520 from y 705)
const CENTRO_X = 1215
const LARGURA_UTIL = 1240
const H = 1.6 // a character's height standing, in the scene's units
const E = H / 0.9 // the model's scale for it
const PROF = 1.35 // the podium's depth (scripts/podio/blender/pecas.py)
const FRENTE = PROF / 2
const Z_DEGRAU = FRENTE - 0.36 // where they stand on their step, near its front edge
const Z_ENTREGA = FRENTE + 0.44 // where the medals are given from, on the rug
const VAO = 0.95 // between two people on a step
const PORTAO_Z = -7.8
const METAIS = { 1: "#ffc93c", 2: "#dfe5ee", 3: "#e2965a" }
const KLEIN = "#1f46bd"
const PAPEL = "#f4f5f7"
const ORDEM = [3, 2, 1] // the entrances' and the medals' order
/** What's over, as the narrator and the signs say it: `evento` "torneio" (a bracket), "serie" or "partida" (two teams). */
const DO_EVENTO = { torneio: "do torneio", serie: "da série", partida: "da partida" }
const CONFETE = ["#ffd166", "#f4f5f7", "#e0975a", "#d7dde8", "#85a7ff", "#2f5ad6"]
const params = new URLSearchParams(globalThis.location?.search ?? "")
const ss = Number(params.get("podioss")) || 1 // drawn pixels per shown pixel

const limitar = (x, a, b) => Math.min(b, Math.max(a, x))
const suave = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))
const macio = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * k * (k * (k * 6 - 15) + 10))
const angDif = (de, para) => Math.atan2(Math.sin(para - de), Math.cos(para - de))
const entre = (a, b) => a + Math.random() * (b - a)
const um = (v) => v[Math.floor(Math.random() * v.length)]

/**
 * The narrator's lines, by moment: `abertura`, 3, 2, `suspense`, 1, `medalhas`, `ouro`, `final`. Also what the page
 * asks the narrator for ahead (campeonato.html, while the champions celebrate), so they're ready when they're said.
 * Names as the chat writes them, underscores out: "os nomes costumam ser complexos, mas pode ficar engraçado".
 */
export function falasDoPodio(lugares, { tam = 2, lados = `${tam}v${tam}`, entregaLuan = true, evento = "torneio" } = {}) {
  const doEvento = DO_EVENTO[evento]
  const fala = (t) => String(t).replace(/_+/g, " ").replace(/\s+/g, " ").trim()
  const lista = (xs) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} e ${xs.at(-1)}`)
  // "2v4" is "dois contra quatro"; a tournament of uneven teams (`lados` "") has no mode to say.
  const modo = lados ? ` ${lados.split("v").map((n) => ["", "um", "dois", "três", "quatro"][n]).join(" contra ")}` : ""
  const times = (n) => lugares.find((l) => l.n === n)?.times ?? []
  const deTimes = (n) => lista(times(n).map((t) => fala(t.nome)))
  // in a 1v1 the team is the person: once is enough
  const gente = (n) => (tam === 1 ? "" : ` ${lista(times(n).flatMap((t) => t.pessoas.map((p) => fala(p.nome))))}!`)
  const donos = tam === 1 ? "o dono da taça" : "os donos da taça"
  return {
    abertura: `Bem, amigos da muanlartins! Chegou a hora mais esperada: a cerimônia do pódio ${doEvento}${modo}!`,
    3: times(3).length > 1 ? `Em terceiro lugar, dividindo o degrau... ${deTimes(3)}!${gente(3)}` : `Em terceiro lugar... ${deTimes(3)}!${gente(3)}`,
    2: `Com a medalha de prata... ${deTimes(2)}!${gente(2)}`,
    suspense: `E agora, amigo... chegou a hora. Os campeões ${doEvento}${modo} são...`,
    1: `${deTimes(1)}! É campeão! É campeão!${tam === 1 ? "" : ` ${lista(times(1).flatMap((t) => t.pessoas.map((p) => fala(p.nome))))},`} ${donos}!`,
    medalhas: entregaLuan ? "E pra entregar as medalhas, o dono da casa: Luan Martins!" : "Agora, a entrega das medalhas!",
    ouro: "E agora, o ouro!",
    final: "Haja coração, amigo! Parabéns aos campeões!",
  }
}

/** How each line is performed (scripts/interpretacao.py's tones). */
export const tomDaFala = (qual) => ({ 1: "campeao", 2: "anuncio", 3: "anuncio" })[qual] ?? qual

/**
 * Plays the ceremony in `caixa` (#tela-podio). `lugares`: [{ n: 1 | 2 | 3, times: [{ nome, pessoas: [{ login, nome,
 * look }] }] }] (3rd may hold two teams: both semifinals' losers; or none, in a match of two teams: `evento`, DO_EVENTO's); `apresentador`: Luan's look, or null when he's on
 * the podium; `ajudantes`: two looks, the medals' bearer and, without Luan, who gives them; `plateia`: [{ login,
 * look }] for the stands (`figurante` ones fill what's left); `mods`: { THREE, criarVivo, criarDesenho };
 * `som(nome, { n })`: the scene's sounds (podio/som.js's); `voz.falar(texto, tom)`: the narrator says it, resolving with
 * its length in seconds (0 when it isn't ready); `noAr()`: whether to go on (it holds while false); `aoMarco("final")`
 * when the tournament's best may come in, `aoMarco("comecou")` as the dark lifts off the square; until then
 * `aoCarregar(0 … 1)` says how much is here, and `liberado()` holds the start (the page's: the narrator's lines). Returns { descartar() } or null without WebGL.
 */
export async function cerimoniaDoPodio(
  caixa,
  { lugares, apresentador, ajudantes = [], plateia = [], mods, som = () => {}, voz = null, noAr = () => true, aoMarco = () => {}, aoCarregar = () => {}, liberado = () => true, titulo = "Pódio", tam = 2, lados = undefined, evento = "torneio" },
) {
  const { THREE, criarVivo, criarDesenho } = mods
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag)
    if (cls) e.className = cls
    if (txt != null) e.textContent = txt
    return e
  }
  const tela = el("canvas", "po-3d")
  const rotulos = el("div", "po-rotulos")
  const letreiro = el("div", "po-letreiro")
  const clarao = el("div", "po-flash")
  const corteEl = el("div", "po-corte")
  let desenho
  try {
    desenho = criarDesenho(tela, { hdr: true })
  } catch (e) {
    console.warn("pódio: sem WebGL", e)
    return null
  }
  desenho.renderer.setPixelRatio(ss)
  desenho.renderer.setSize(L, A, false)
  corteEl.classList.add("on") // dark until the square is there
  caixa.append(tela, rotulos, letreiro, clarao, corteEl)

  const estado = { vivo: true, fase: "abertura", acabou: false, quadros: 0, t: 0, papel: 0, animo: 0.1 }
  const vivo = () => estado.vivo
  const cena = new THREE.Scene()
  const texturas = []
  const pintura = (w, h, desenhar) => {
    const c = document.createElement("canvas")
    c.width = w
    c.height = h
    desenhar(c.getContext("2d"), w, h)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.NoColorSpace
    t.anisotropy = 8
    texturas.push(t)
    return t
  }
  const fonte = (peso, px) => `${peso} ${px}px "Space Grotesk", sans-serif`

  // --- The clock and the script's tools ----------------------------------------------------------------------------
  const agenda = [] // [{ em, fn }]
  const tarefas = new Set() // running every frame: fn(dt) → true when done
  const depois = (seg, fn) => void agenda.push({ em: estado.t + seg, fn })
  const pausa = (seg) => new Promise((ok) => (seg <= 0 ? ok() : depois(seg, ok)))
  /** `fn(k)` every frame, k 0 → 1 over `seg` seconds; resolves at the end. */
  const durante = (seg, fn) =>
    new Promise((ok) => {
      let s = 0
      tarefas.add((dt) => {
        s += dt
        const k = Math.min(1, s / seg)
        fn(k)
        if (k < 1) return false
        ok()
        return true
      })
    })
  const ateQue = (cond) => new Promise((ok) => tarefas.add(() => (cond() ? (ok(), true) : false)))

  // --- The square and the podium ------------------------------------------------------------------------------------
  const pessoasDe = (n) => (lugares.find((l) => l.n === n)?.times ?? []).flatMap((t, k) => t.pessoas.map((p) => ({ ...p, time: k })))
  // a match of two teams has no third step
  const n3 = evento !== "torneio" ? 0 : pessoasDe(3).length > tam ? tam * 2 : tam
  let cenario
  try {
    cenario = await montarCenario({ tam, n3 })
  } catch (e) {
    console.warn("pódio: cenário", e)
    desenho.descartar(true)
    caixa.replaceChildren()
    return null
  }
  if (!estado.vivo) return null
  aoCarregar(0.35)
  cena.add(cenario.grupo)
  const degraus = {}
  for (const n of [1, 2, 3]) {
    if (!cenario.degraus[n]) continue
    const d = { n, lugar: lugares.find((l) => l.n === n) ?? { n, times: [] }, pessoas: pessoasDe(n), ...cenario.degraus[n] }
    degraus[n] = d
    // in a row across the step, the first drawn (the captain) in the middle; nobody quite on the line
    const q = d.pessoas.length
    const meioI = Math.floor((q - 1) / 2)
    // a team of four closes up on a step made for three
    const vao = q > 1 ? Math.min(VAO, (d.w - 0.7) / (q - 1)) : VAO
    const fila = [...d.pessoas.keys()]
    ;[...fila.slice(1, meioI + 1), 0, ...fila.slice(meioI + 1)].slice(0, q).forEach((i, k) => {
      d.pessoas[i].x = d.x + (k - (q - 1) / 2) * vao + entre(-0.04, 0.04)
      d.pessoas[i].z = Z_DEGRAU + entre(-0.06, 0.05)
    })
  }
  const todosNoPodio = Object.values(degraus).flatMap((d) => d.pessoas)
  const ordem = ORDEM.filter((n) => degraus[n]?.pessoas.length)
  const naDireita = degraus[3] ?? degraus[1]
  const direita = naDireita.x + naDireita.w / 2
  const esquerda = degraus[2].x - degraus[2].w / 2
  const metade = Math.max(direita, -(degraus[2].x - degraus[2].w / 2))
  /** The podium's top (or the floor) under (x, z). */
  const chaoEm = (x, z) => {
    if (Math.abs(z) > FRENTE) return 0
    for (const d of Object.values(degraus)) if (Math.abs(x - d.x) < d.w / 2) return d.h
    return 0
  }
  /** The same under a foot: the top's edge and the tread at the back too (scripts/podio/blender/pecas.py's bloco). */
  const chaoDoPe = (x, z) => {
    if (z > FRENTE + 0.05 || z < -FRENTE - 0.42) return 0
    for (const d of Object.values(degraus)) {
      if (Math.abs(x - d.x) > d.w / 2) continue
      if (z > -FRENTE - 0.045) return d.h
      return Math.abs(x - d.x) < Math.min(d.w - 0.3, 2.4) / 2 ? d.h / 2 : 0
    }
    return 0
  }

  // --- The screen over the portal --------------------------------------------------------------------------------------
  const TW = 1152
  const TH = 538
  const painel = { sobre: "", grande: "", cor: "#ffc93c", modo: "titulo", desde: 0 }
  const cTelao = document.createElement("canvas")
  cTelao.width = TW
  cTelao.height = TH
  const gt = cTelao.getContext("2d")
  const texTelao = new THREE.CanvasTexture(cTelao)
  texTelao.colorSpace = THREE.NoColorSpace
  texTelao.flipY = false
  texTelao.anisotropy = 8
  texturas.push(texTelao)
  if (cenario.telao) {
    cenario.telao.material.map = texTelao
    cenario.telao.material.color.setScalar(2.1) // a screen: it shines over the night's light
  }
  function noTelao(sobre, grande, { cor = "#ffc93c", modo = "titulo" } = {}) {
    Object.assign(painel, { sobre, grande, cor, modo, desde: estado.t })
  }
  function pintarTelao() {
    const t = estado.t - painel.desde
    const g = gt
    const r = g.createLinearGradient(0, 0, 0, TH)
    r.addColorStop(0, "#0c2a86")
    r.addColorStop(1, "#061546")
    g.fillStyle = r
    g.fillRect(0, 0, TW, TH)
    // the brand's 45° stripes sliding behind
    g.save()
    g.globalAlpha = painel.modo === "suspense" ? 0.05 : 0.1
    g.strokeStyle = "#85a7ff"
    g.lineWidth = 26
    const passo = 92
    const vai = (estado.t * 26) % passo
    for (let x = -TH - passo; x < TW + passo; x += passo) {
      g.beginPath()
      g.moveTo(x + vai, TH + 20)
      g.lineTo(x + vai + TH, -20)
      g.stroke()
    }
    g.restore()
    const k = macio(t / 0.7)
    g.textAlign = "center"
    g.textBaseline = "middle"
    if (painel.modo === "suspense") {
      const bate = Math.pow(Math.max(0, Math.sin(estado.t * Math.PI * 1.75)), 6)
      g.fillStyle = painel.cor
      g.globalAlpha = 0.65 + 0.35 * bate
      g.font = fonte(700, 330 * (1 + 0.05 * bate))
      g.fillText("?", TW / 2, TH / 2 + 14)
      g.globalAlpha = 1
    } else {
      g.fillStyle = painel.cor
      g.font = fonte(700, 62)
      g.globalAlpha = k
      g.fillText(painel.sobre.toUpperCase(), TW / 2, TH * 0.3 - (1 - k) * 30)
      let px = 170
      g.font = fonte(700, px)
      while (g.measureText(painel.grande).width > TW - 110 && px > 40) g.font = fonte(700, (px -= 6))
      g.fillStyle = PAPEL
      g.fillText(painel.grande, TW / 2, TH * 0.6 + (1 - k) * 40)
      g.globalAlpha = 1
      g.fillStyle = painel.cor
      g.fillRect(TW / 2 - 210 * k, TH * 0.84, 420 * k, 10)
    }
    texTelao.needsUpdate = true
  }

  // --- The beams of the rig --------------------------------------------------------------------------------------------
  const materialFacho = () =>
    new THREE.ShaderMaterial({
      uniforms: { uCor: { value: cruda("#ffe6b8") }, uForca: { value: 0 } },
      vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV;
        void main(){ vY = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uCor; uniform float uForca; varying float vY; varying vec3 vN; varying vec3 vV;
        void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = uForca * f * (0.02 + 0.34 * pow(vY, 2.4)) * smoothstep(0.0, 0.25, vY);
          gl_FragColor = vec4(uCor * a, a); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  const fachos = cenario.marcas
    .filter((m) => m.tipo === "refletor")
    .map((m, i) => {
      const geo = new THREE.CylinderGeometry(0.09, 1.25, 15, 40, 1, true).translate(0, -7.5, 0)
      const cone = new THREE.Mesh(geo, materialFacho())
      cone.position.set(m.x, m.y, m.z)
      cone.renderOrder = 5
      cena.add(cone)
      return { cone, i, lado: Math.sign(m.x), dir: V(0, -1, 0.4).normalize(), forca: 0 }
    })
  let modoFachos = "show"
  const BAIXO = V(0, -1, 0)
  function moverFachos(dt, s) {
    for (const f of fachos) {
      const fase = f.i * 1.7
      const alvo = V()
      let quer = 0.55
      if (modoFachos === "show") alvo.set(f.lado * (0.32 + 0.16 * Math.sin(s * 0.22 + fase)), -0.6 + 0.1 * Math.sin(s * 0.17 + fase), 1)
      else if (modoFachos === "busca") {
        alvo.set(-f.lado * 0.25 + 0.75 * Math.sin(s * 0.85 + fase), -0.85 + 0.25 * Math.sin(s * 0.63 + fase * 2), 1)
        quer = 1.25
      } else if (modoFachos === "festa") {
        alvo.set(f.lado * 0.2 + 0.6 * Math.sin(s * 1.5 + fase), 0.55 + 0.5 * Math.sin(s * 1.1 + fase * 1.3), 1)
        quer = 1.1
      } else quer = 0
      f.dir.lerp(alvo.normalize(), 1 - Math.exp(-dt * 3)).normalize()
      f.cone.quaternion.setFromUnitVectors(BAIXO, f.dir)
      f.forca += (quer - f.forca) * (1 - Math.exp(-dt * 2.2))
      f.cone.material.uniforms.uForca.value = f.forca
      f.cone.visible = f.forca > 0.01
    }
  }

  // --- The people ------------------------------------------------------------------------------------------------------
  const atores = []
  const primeira = (v, ...nomes) => nomes.find((x) => x && v?.tem(x)) ?? null
  /** The kit's pieces come each with a copy of the same skeleton (some 17 a person, each sent to the GPU every pass). */
  function unirEsqueletos(raiz) {
    const vistos = []
    raiz.traverse((o) => {
      if (!o.isSkinnedMesh) return
      const e = o.skeleton
      const igual = vistos.find((v) => v.bones.length === e.bones.length && v.bones.every((b, i) => b === e.bones[i]) && v.boneInverses.every((m, i) => m.elements.every((x, k) => Math.abs(x - e.boneInverses[i].elements[k]) < 1e-5)))
      if (igual) o.skeleton = igual
      else vistos.push(e)
    })
    return vistos.length
  }
  function novoAtor(look, { login, nome, daPlateia = false } = {}) {
    const a = {
      login, nome, daPlateia, v: null, x: 0, y: 0, z: 0, giro: 0, giroQuer: null, visivel: false,
      clipe: null, tc: 0, vel: 1, depois: null, rota: null, curva: 0, curvaQuer: 0, inclina: 0, inclinaQuer: 0,
      olha: 0, chao: 0, maos: {}, mao: { L: null, R: null }, passo: entre(0.94, 1.06), fase: Math.random() * 10,
      livre: false, proxima: 0, humor: "sorriso", fatores: [],
    }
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
      v.raiz.scale.setScalar(E)
      v.atualizar(0, { pronta: true })
      v.raiz.updateMatrixWorld(true)
      a.pe = -new THREE.Box3().setFromObject(v.raiz, true).min.y
      const osso = (n) => v.raiz.getObjectByName(n)
      a.ossos = { pescoco: osso("J_Bip_C_Neck"), peL: osso("J_Bip_L_Foot"), peR: osso("J_Bip_R_Foot") }
      a.esqueletos = unirEsqueletos(v.raiz)
      v.raiz.rotation.order = "YXZ"
      if (!daPlateia && !params.has("sempes")) {
        a.pes = criarPes(v.raiz, { tam: H })
        a.pes?.assentar(-a.pe)
        if (a.pes) v.sobreAPose(() => a.pes.pisar(a.dt ?? 0, { solo: a.y, chao: chaoDoPe }))
      }
      if (!daPlateia) a.peito = medirPeito(v, a)
      a.parado = primeira(v, "trocar_peso", "parado", "em_pe")
      a.andar = Math.random() < 0.65 ? primeira(v, "andar", "andar_solene") : primeira(v, "andar_solene", "andar") // each their own walk
      a.correr = primeira(v, "trote", "correr", a.andar)
      a.festas = ["vibrar", "alegria", "pular_de_alegria", "musculos", "comemora"].filter((c) => v.tem(c))
      a.titulo = primeira(v, look.reacaoTitulo, "vibrar", "comemora")
      // the walk's own speed, so no foot slides (vivo.js's passada)
      // where each clip leaves this body's feet, measured now: later it would jolt a change of clip
      if (!daPlateia) for (const c of new Set([a.parado, a.andar, a.correr, a.titulo, ...a.festas, "acenar", "sim", "em_pe"])) v.chao(c)
      // (nominal: the clip's own on these legs; a short-legged one takes quicker steps, up to a point, to keep up)
      a.nomAndar = (v.passada?.(a.andar) || 0) * E || 1.2
      a.nomCorrer = (v.passada?.(a.correr, { noChao: true }) || 0) * E || 2.4
      a.velAndar = Math.min(limitar(a.nomAndar, 0.95, 1.5), a.nomAndar * 1.45)
      a.velCorrer = Math.min(limitar(a.nomCorrer, 2.3, 3.8), a.nomCorrer * 1.3)
      v.raiz.traverse((o) => {
        const u = o.material?.uniforms
        if (u?.uFator && !a.fatores.some((f) => f.u === u)) a.fatores.push({ u, base: u.uFator.value.clone() })
      })
      v.raiz.visible = a.visivel
      cena.add(v.raiz)
      a.v = v
      tocar(a, a.parado, { transicao: 0, de: entre(0, 3) })
      return true
    })
    atores.push(a)
    return a
  }
  /** How far their chest stands out from the neck where a medal rests, whatever they wear. */
  function medirPeito(v, a) {
    const p = V()
    a.ossos.pescoco?.getWorldPosition(p)
    const raio = new THREE.Raycaster(V(p.x, p.y - CAI, p.z + 2), V(0, 0, -1), 0, 3)
    const toca = raio.intersectObject(v.raiz, true).find((h) => {
      for (let o = h.object; o; o = o.parent) if (!o.visible) return false
      return true
    })
    return limitar(toca ? toca.point.z - p.z : 0.15, 0.06, 0.3) + 0.012
  }
  const CAI = 0.2 // from the neck down to the medal's middle
  for (const d of Object.values(degraus))
    for (const p of d.pessoas) {
      p.ator = novoAtor(p.look, p)
      p.degrau = d
      p.capitao = p === d.pessoas.find((q) => q.time === p.time)
      const r = el("div", "po-nome")
      r.append(el("b", null, p.nome))
      r.style.setProperty("--metal", METAIS[d.n])
      rotulos.append(r)
      p.rotulo = r
    }
  const luan = apresentador ? novoAtor(apresentador, { login: "muanlartins", nome: "Luan" }) : null
  const bandeja = ajudantes[0] ? novoAtor(ajudantes[0], { login: "cerimonial", nome: "Cerimonial" }) : null
  const mestre = luan ?? (ajudantes[1] ? novoAtor(ajudantes[1], { login: "mestre", nome: "Mestre de cerimônia" }) : null)

  // The crowd: the front rows' middle first, both blocks behind the podium, then the wings; each one a life of their own
  const publico = criarPlateia({
    cena,
    escala: E,
    festas: ["vibrar", "alegria", "pular_de_alegria", "acenar_alto", "musculos", "rir", "acenar", "comemora", "passinho"],
    aoReagir(p, tipo) {
      if (estado.papel > 0 && tipo !== "palmas" && Math.random() < estado.papel) {
        const r = p.boneco.raiz.position
        soltarConfete(V(r.x, r.y + H * 0.75, r.z), 9, { para: V(0, 1, 0), forca: 4.4 })
      }
    },
  })
  const assentos = cenario.marcas
    .filter((m) => m.tipo === "plateia")
    .map((m) => ({ ...m, ala: m.bloco.startsWith("ala"), peso: (m.bloco.startsWith("ala") ? 30 : 0) + m.fila * 2.2 + (m.bloco.startsWith("ala") ? 0 : Math.abs(m.x) * 0.7) }))
    .sort((a, b) => a.peso - b.peso)
  // ?captura&semtorcida: only the ceremony's people (scripts/podio/auditoria.mjs)
  const torcida = plateia.slice(0, params.has("semtorcida") ? 0 : assentos.length).map((p, i) => {
    const a = novoAtor(p.look, { login: p.login, nome: p.nome, daPlateia: true })
    const l = assentos[i]
    Object.assign(a, { x: l.x + entre(-0.07, 0.07), y: l.piso, z: l.z + entre(-0.05, 0.05), visivel: true })
    a.carregou.then((ok) => {
      if (!ok || !vivo()) return
      a.v.raiz.visible = true
      a.v.raiz.position.set(a.x, a.y + a.pe, a.z)
      publico.adicionar({ boneco: a.v, quadril: a.pe, pronto: true, login: a.login }, { x: a.x, y: a.y, z: a.z, giro: l.giro + entre(-0.12, 0.12), sentado: false, lado: null, fila: l.fila })
    })
    return a
  })
  // the seats left: the same people in pictures, one draw for them all, so no block is ever empty behind the medals
  Promise.all(torcida.map((a) => a.carregou)).then(() => {
    if (!vivo()) return
    const vazios = assentos.slice(torcida.length).map((l) => ({ x: l.x + entre(-0.07, 0.07), y: l.piso, z: l.z + entre(-0.05, 0.05), giro: l.giro + entre(-0.12, 0.12), lado: null }))
    publico.assarLonge(desenho.renderer, vazios, { luz: { a: "#ffffff", b: "#ffffff", n: "#fff6ea" }, brilho: 0.95, quantos: 18, emPe: true, perto: false, traco: true })
    escuroAntes = -1
  })
  const foco = V(0, 1, 0) // where the crowd looks
  const clima = params.has("semclima") ? null : criarClima({ desenho, w: L * ss, h: A * ss, cena, lugares: assentos.map((l) => ({ x: l.x, y: l.piso, z: l.z, giro: l.giro })), altura: H })
  const sombreiam = new Set()
  const plateiaFaz = (tipo, forca = 0.7) => publico.evento(null, forca, tipo)

  /** What `a` plays from now: a clip once (then `depois`), or looping. */
  function tocar(a, nome, { depois = null, transicao = 0.35, de = 0, vel = 1 } = {}) {
    if (!a?.v || !nome) return
    // the same one again: at rest it just goes on; a gesture starts over, blended from where it is
    if (a.clipe === nome && nome === a.parado) {
      a.vel = vel
      a.depois = depois
      return
    }
    a.v.acao(nome, { transicao, denovo: a.clipe === nome })
    a.clipe = nome
    a.tc = de
    a.vel = vel
    a.dur = a.v.duracao(nome) || 2
    a.depois = depois
    a.troca = transicao
  }
  const largar = (a) => tocar(a, a.parado, { de: entre(0, 3), vel: entre(0.85, 1.05), transicao: 0.45 })

  /** Where a straight line from `p` to `q` would go through the podium (`folga` metres round it). */
  function atravessa(p, q, folga) {
    const [x0, x1, z1] = [esquerda - folga, direita + folga, FRENTE + folga]
    let [de, ate] = [0, 1]
    for (const [o, d, min, max] of [[p.x, q.x - p.x, x0, x1], [p.z, q.z - p.z, -z1 - 0.4, z1]]) {
      if (Math.abs(d) < 1e-6) {
        if (o < min || o > max) return false
        continue
      }
      const [a, b] = [(min - o) / d, (max - o) / d].sort((m, n) => m - n)
      de = Math.max(de, a)
      ate = Math.min(ate, b)
    }
    return ate - de > 0.001
  }
  /** The way round the podium's corners, wherever the straight one goes through it. */
  function contornar(ps) {
    const f = 0.5
    const cantos = [V(esquerda - f, 0, -FRENTE - 0.4 - f), V(esquerda - f, 0, FRENTE + f), V(direita + f, 0, FRENTE + f), V(direita + f, 0, -FRENTE - 0.4 - f)]
    const novo = [ps[0]]
    for (let i = 1; i < ps.length; i++) {
      const [p, q] = [ps[i - 1], ps[i]]
      if (atravessa(p, q, 0.3)) {
        const voltas = []
        for (let c = 0; c < 4; c++) for (const s of [0, 1, -1]) voltas.push(s ? [cantos[c], cantos[(c + s + 4) % 4]] : [cantos[c]])
        const comp = (v) => [p, ...v, q].reduce((t, x, k, l) => (k ? t + x.distanceTo(l[k - 1]) : 0), 0)
        const boa = voltas.filter((v) => [p, ...v, q].every((x, k, l) => !k || !atravessa(l[k - 1], x, 0.3))).sort((x, y) => comp(x) - comp(y))[0]
        if (boa) novo.push(...boa.map((x) => x.clone()))
      }
      novo.push(q)
    }
    return novo
  }
  /**
   * `a` goes through `pontos` ({ x, z }) along a smooth curve, easing in and out, the legs at the pace of the floor.
   * `subir`: [[metres along from the end, height]…], the steps up at the end of it.
   */
  function irPor(a, pontos, { correndo = false, subir = null, chega = null } = {}) {
    if (!a?.v) return Promise.resolve()
    a.livre = false
    const caminho = [V(a.x, 0, a.z), ...pontos.map((p) => V(p.x, 0, p.z))]
    const ps = (subir || a.y > 0.05 ? caminho : contornar(caminho)).filter((p, i, l) => !i || p.distanceTo(l[i - 1]) > 0.04)
    if (ps.length < 2) return Promise.resolve()
    const curva = ps.length > 2 ? new THREE.CatmullRomCurve3(ps, false, "centripetal", 0.5) : new THREE.LineCurve3(ps[0], ps[1])
    curva.arcLengthDivisions = 160
    const comp = curva.getLength()
    const max = (correndo ? a.velCorrer : a.velAndar) * a.passo
    const vai = correndo ? a.correr : a.andar
    return new Promise((ok) => {
      a.rota = { curva, comp, s: 0, v: Math.min(max, a.rota?.v ?? 0), max, ac: correndo ? 3.4 : 2.0, y0: a.y, subir, ok, chega, nominal: correndo ? a.nomCorrer : a.nomAndar }
      if (a.clipe !== vai) tocar(a, vai, { transicao: 0.4, de: entre(0, a.v.duracao(vai) || 1) }) // nobody in step with anybody
    })
  }
  /** Whoever walks ahead, close and slower: 1 the way is clear … 0 wait. */
  function ceder(a, r, dt) {
    let k = 1
    const fx = Math.sin(a.giro)
    const fz = Math.cos(a.giro)
    for (const b of atores) {
      if (b === a || b.daPlateia || !b.rota || !b.visivel || Math.abs(b.y - a.y) > 0.3) continue
      const d = Math.hypot(b.x - a.x, b.z - a.z)
      if (d > 1.05 || d < 0.01) continue
      const nele = ((b.x - a.x) * fx + (b.z - a.z) * fz) / d
      // side by side is company; face to face, the one who came later waits
      if (nele < 0.55 || (Math.cos(a.giro - b.giro) < 0 && atores.indexOf(a) < atores.indexOf(b))) continue
      k = Math.min(k, limitar((d - 0.6) / 0.4, 0, 1))
    }
    r.espera = k < 0.5 ? (r.espera ?? 0) + dt : 0
    return r.espera > 1.6 ? 1 : k
  }
  function andarNaRota(a, dt) {
    const r = a.rota
    const falta = r.comp - r.s
    // no faster than what still stops at the end
    const alvo = Math.min(r.max, Math.sqrt(2 * r.ac * 0.8 * Math.max(0, falta)) + 0.12) * ceder(a, r, dt)
    r.v += limitar(alvo - r.v, -r.ac * 2 * dt, r.ac * dt)
    r.s = Math.min(r.comp, r.s + r.v * dt)
    const k = r.s / r.comp
    const p = r.curva.getPointAt(k)
    const adiante = r.curva.getPointAt(Math.min(1, (r.s + 0.35) / r.comp))
    if (falta > 0.12) a.giroQuer = Math.atan2(adiante.x - p.x, adiante.z - p.z)
    a.x = p.x
    a.z = p.z
    a.vel = limitar(r.v / r.nominal, 0.35, 1.6)
    if (r.subir) {
      let y = r.y0
      for (const [antes, h] of r.subir) y += (h - y) * suave((r.s - (r.comp - antes) + 0.17) / 0.34)
      a.y = y
    }
    if (falta < 0.012) {
      a.rota = null
      largar(a)
      r.ok()
    }
  }
  const virar = (a, giro) => {
    if (!a?.v) return Promise.resolve()
    a.giroQuer = giro
    return ateQue(() => Math.abs(angDif(a.giro, giro)) < 0.08)
  }
  const rumoA = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
  const direitaDe = (a, alvo = V()) => alvo.set(-Math.cos(a.giro), 0, Math.sin(a.giro)) // the character's right
  const frenteDe = (a, alvo = V()) => alvo.set(Math.sin(a.giro), 0, Math.cos(a.giro))
  /** A point by `a`: metres to their right, up from their feet, ahead. */
  const juntoDe = (a, dir, alto, diante) => V(a.x, a.y + alto, a.z).addScaledVector(direitaDe(a), dir).addScaledVector(frenteDe(a), diante)
  const aplaudir = (a, seg) => a?.v && (a.palmas = { ate: estado.t + seg, desde: estado.t, freq: entre(2.2, 3.2), amp: entre(0.05, 0.09), alto: entre(0.74, 0.86) })

  /** On the way in: a wave at one side of the stands, eyes on them, `em` seconds from now. */
  const acenarAndando = (a, em, seg, S = um(["L", "R"])) =>
    depois(em, () => {
      if (!vivo() || !a?.v || !a.rota) return
      a.aceno = { S, desde: estado.t, ate: estado.t + seg, freq: entre(8, 11), alto: entre(1.26, 1.36) }
      a.humor = "alegre"
    })

  /** Whoever stands with nothing to do: weight from leg to leg, a look around, a wave, a clap for the others. */
  function viver(a) {
    if (!a.livre || a.rota || a.depois || estado.t < a.proxima) return
    a.proxima = estado.t + entre(2.2, 6.5)
    const d = Math.random()
    if (a.olharPara && d < 0.7) return
    if (d < 0.35) {
      a.espia = entre(-0.75, 0.75)
      depois(entre(1, 2.4), () => (a.espia = 0))
    } else if (d < 0.5 && a.v.tem("acenar")) {
      a.humor = "alegre"
      tocar(a, "acenar", { depois: a.parado, vel: entre(0.9, 1.1) })
    } else if (d < 0.62) aplaudir(a, entre(1.4, 3))
    else if (d < 0.68 && a.v.tem("sim")) tocar(a, "sim", { depois: a.parado })
    else largar(a)
  }
  const vA = V()
  const vB = V()
  function animar(a, dt) {
    if (a.rota) andarNaRota(a, dt)
    viver(a)
    a.tc += dt * a.vel
    if (a.depois && a.tc >= a.dur - a.troca * a.vel) {
      const d = a.depois
      tocar(a, d, { transicao: 0.45, de: d === a.parado ? entre(0, 3) : 0 })
    }
    if (a.giroQuer != null) {
      const d = angDif(a.giro, a.giroQuer)
      const rapido = a.rota ? 4.2 : 3.1 // where they stand, no faster than their feet can follow
      const quer = limitar(d * 6, -rapido, rapido)
      a.vGiro = (a.vGiro ?? 0) + (quer - (a.vGiro ?? 0)) * (1 - Math.exp(-dt * 12))
      a.giro += a.vGiro * dt
    }
    const v = a.v
    // this body's feet on the floor in every clip, eased across the change of clip
    a.chao += ((v.chao?.(a.clipe) ?? 0) * E - a.chao) * (1 - Math.exp(-dt * 9))
    v.raiz.position.set(a.x, a.y + a.pe - a.chao, a.z)
    // the weight goes where the speed does: into the start, back at the stop, into the bend
    a.dt = dt
    const anda = Math.hypot(a.x - (a.x0 ?? a.x), a.z - (a.z0 ?? a.z))
    if (anda > 0.5) {
      a.pes?.soltar()
      a.va = 0
    }
    const va = anda > 0.5 ? 0 : anda / dt
    const ace = limitar((va - (a.va ?? va)) / dt, -6, 6)
    a.va = va
    a.x0 = a.x
    a.z0 = a.z
    const solta = 1 - Math.exp(-dt * 5)
    a.pende = (a.pende ?? 0) + (limitar(ace * 0.035 + (a.clipe === a.correr ? 0.07 : 0.012) * Math.min(1, va), -0.09, 0.16) - (a.pende ?? 0)) * solta
    a.tomba = (a.tomba ?? 0) + (limitar(-va * (a.vGiro ?? 0) * 0.045, -0.13, 0.13) - (a.tomba ?? 0)) * solta
    v.raiz.rotation.set(a.pende, a.giro, a.tomba)
    let olha = a.espia ?? 0
    if (a.aceno) olha = a.aceno.S === "R" ? -0.65 : 0.65
    else if (a.olharPara) olha = limitar(angDif(a.giro, Math.atan2(a.olharPara.x - a.x, a.olharPara.z - a.z)), -0.95, 0.95)
    else if (a.rota && a.giroQuer != null) olha = limitar(angDif(a.giro, a.giroQuer) * 0.6, -0.5, 0.5)
    a.olha += (olha - a.olha) * (1 - Math.exp(-dt * 4.5))
    a.inclina += (a.inclinaQuer - a.inclina) * (1 - Math.exp(-dt * 5))
    a.curva += (a.curvaQuer - a.curva) * (1 - Math.exp(-dt * 5))
    v.olhar(a.olha, a.inclina)
    v.curvar(a.curva)
    // hands: a clap, or a target the script set; in and out of the clip's own arms without a jump
    if (a.aceno) {
      const w = a.aceno
      const d = w.S === "R" ? 1 : -1
      if (estado.t > w.ate || !a.rota) {
        a.aceno = null
        a.maos = {}
      } else a.maos = { [w.S]: juntoDe(a, d * (0.27 + 0.07 * Math.sin((estado.t - w.desde) * w.freq)), w.alto, 0.1) }
    }
    if (a.palmas) {
      const p = a.palmas
      if (estado.t > p.ate) a.palmas = null
      const bate = 0.5 - 0.5 * Math.cos((estado.t - p.desde) * p.freq * Math.PI * 2)
      const abre = 0.028 + p.amp * 1.25 * bate * (0.85 + 0.15 * Math.sin((estado.t - p.desde) * 1.7))
      a.maos = a.palmas ? { L: juntoDe(a, -abre, p.alto, 0.32), R: juntoDe(a, abre, p.alto, 0.32) } : {}
    }
    const vaiPara = { peso: {}, atras: true }
    for (const S of ["L", "R"]) {
      const alvo = a.maos?.[S] ?? null
      const m = (a.mao[S] ??= { k: 0, p: V() })
      // where it was held goes along with the body while the arm lets go of it
      if (alvo) m.junto = a.v.raiz.worldToLocal(m.p.copy(alvo).clone())
      else if (m.k > 0.01 && m.junto) m.p.copy(a.v.raiz.localToWorld(m.junto.clone()))
      m.k = limitar(m.k + (alvo ? dt : -dt) / 0.34, 0, 1)
      if (m.k > 0.01) {
        vaiPara[S] = m.p
        vaiPara.peso[S] = suave(m.k)
      }
    }
    v.alcancar(vaiPara)
    v.emocao(a.humor)
    v.atualizar(a.depois || a.clipe !== a.parado ? a.tc : a.tc % a.dur)
  }
  function sombraDe(a) {
    const o = a.ossos
    cenario.sombra(a.x, a.y, a.z, 0.42, a.daPlateia || !clima ? 0.42 : 0.2)
    if (a.daPlateia || !o?.peL || !o.peR) return
    for (const p of [o.peL, o.peR]) {
      p.getWorldPosition(vA)
      const alto = Math.max(0, vA.y - a.y - 0.08)
      cenario.sombra(vA.x + Math.sin(a.giro) * 0.05, a.y, vA.z + Math.cos(a.giro) * 0.05, 0.17 + alto * 0.2, 0.62 * Math.max(0, 1 - alto * 3))
    }
  }

  // --- Medals, the cushion, the cup ----------------------------------------------------------------------------------------
  const rostoTex = pintura(512, 512, (g, w) => {
    const c = w / 2
    g.fillStyle = "#8f8f8f"
    g.fillRect(0, 0, w, w)
    const r = g.createRadialGradient(c, c, 0, c, c, w * 0.43)
    r.addColorStop(0, "#dedede")
    r.addColorStop(0.9, "#cfcfcf")
    r.addColorStop(1, "#b0b0b0")
    g.fillStyle = r
    g.beginPath()
    g.arc(c, c, w * 0.425, 0, 7)
    g.fill()
    louro(g, c, c * 1.02, w * 0.34, "#ffffff", "#7c7c7c")
    g.fillStyle = "#ffffff"
    g.strokeStyle = "#6c6c6c"
    g.lineWidth = 9
    g.font = fonte(700, w * 0.42)
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.strokeText("∑", c, c + 4)
    g.fillText("∑", c, c + 4)
    g.fillStyle = "#ffffff"
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2
      g.beginPath()
      g.arc(c + Math.cos(a) * w * 0.46, c + Math.sin(a) * w * 0.46, 5, 0, 7)
      g.fill()
    }
  })
  const costasTex = (n) =>
    pintura(512, 512, (g, w) => {
      g.fillStyle = "#d8d8d8"
      g.fillRect(0, 0, w, w)
      g.fillStyle = "#6a6a6a"
      g.textAlign = "center"
      g.textBaseline = "middle"
      g.font = fonte(700, w * 0.3)
      g.fillText(`${n}º`, w / 2, w * 0.44)
      g.font = fonte(700, w * 0.075)
      g.fillText(titulo.toUpperCase(), w / 2, w * 0.68)
    })
  // satin: the light along the fold, the weave's threads
  const fitaTex = pintura(128, 512, (g, w, h) => {
    g.fillStyle = KLEIN
    g.fillRect(0, 0, w, h)
    g.fillStyle = PAPEL
    g.fillRect(w * 0.13, 0, w * 0.09, h)
    g.fillRect(w * 0.78, 0, w * 0.09, h)
    g.fillStyle = "#ffc93c"
    g.fillRect(w * 0.44, 0, w * 0.12, h)
    const r = g.createLinearGradient(0, 0, w, 0)
    r.addColorStop(0, "rgba(0,8,50,0.35)")
    r.addColorStop(0.35, "rgba(255,255,255,0.22)")
    r.addColorStop(1, "rgba(0,8,50,0.35)")
    g.fillStyle = r
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 4) {
      g.fillStyle = "rgba(0,10,60,0.10)"
      g.fillRect(0, y, w, 1)
    }
  })
  /** Cloth and paint in the scene's light: the picture (or colour) shaded by a key from the front, dimmed with it. */
  const pano = (cor, { mapa = null, dois = false } = {}) =>
    new THREE.ShaderMaterial({
      uniforms: { ...LUZ, uCor: { value: cruda(cor) }, uMapa: { value: mapa } },
      defines: mapa ? { MAPA: "" } : {},
      side: dois ? THREE.DoubleSide : THREE.FrontSide,
      vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uCor; uniform sampler2D uMapa; uniform float uPenumbra; varying vec2 vUv; varying vec3 vN;
        void main(){ vec3 c = uCor;
          #ifdef MAPA
          c *= texture2D(uMapa, vUv).rgb;
          #endif
          vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
          float l = 0.5 + 0.5 * dot(n, normalize(vec3(0.35, 0.75, 0.6)));
          c *= mix(vec3(0.42, 0.46, 0.72), vec3(1.06, 1.03, 0.98), l * l);
          gl_FragColor = vec4(c * mix(1.0, 0.42, uPenumbra), 1.0); }`,
    })
  const solido = (geo, mat, dois = false) => {
    const m = new THREE.Mesh(geo, mat)
    m.userData.g = dois ? G_DOIS : G_SOLIDO
    m.userData.cor = mat
    return m
  }
  const fitaMat = pano("#ffffff", { mapa: fitaTex, dois: true })
  const brilhoTex = pintura(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    r.addColorStop(0, "rgba(255,255,255,1)")
    r.addColorStop(0.18, "rgba(255,240,200,0.55)")
    r.addColorStop(1, "rgba(255,240,200,0)")
    g.fillStyle = r
    g.fillRect(0, 0, w, w)
    g.fillStyle = "rgba(255,255,255,0.95)"
    g.fillRect(w / 2 - 1, 2, 2, w - 4)
    g.fillRect(2, w / 2 - 1, w - 4, 2)
  })
  const RAIO = 0.09
  // the disc turned on a lathe: a rounded rim, a step down to the face
  const perfilMedalha = [[0, 0.007], [RAIO * 0.86, 0.007], [RAIO * 0.9, 0.013], [RAIO * 0.96, 0.0145], [RAIO, 0.009], [RAIO, -0.009], [RAIO * 0.96, -0.0145], [RAIO * 0.9, -0.013], [RAIO * 0.86, -0.007], [0, -0.007]]
  const geoDisco = new THREE.LatheGeometry(perfilMedalha.map(([r, h]) => new THREE.Vector2(r, h)).reverse(), 56).rotateX(Math.PI / 2)
  const geoRosto = new THREE.CircleGeometry(RAIO * 0.875, 48)
  const costasMat = {}
  const rostoMat = {}
  const medalhas = []
  const SEG = 10
  function novaMedalha(n) {
    const grupo = new THREE.Group()
    const corpo = new THREE.Group()
    grupo.add(corpo)
    const mat = metal(METAIS[n], { rugoso: 0.25 })
    corpo.add(solido(geoDisco, mat))
    rostoMat[n] ??= metal(METAIS[n], { rugoso: 0.32, mapa: rostoTex, relevo: 0.012 })
    costasMat[n] ??= metal(METAIS[n], { rugoso: 0.32, mapa: costasTex(n), relevo: 0.008 })
    const frente = solido(geoRosto, rostoMat[n])
    frente.position.z = 0.0076
    const verso = solido(geoRosto, costasMat[n])
    verso.position.z = -0.0076
    verso.rotation.y = Math.PI
    const argola = solido(new THREE.TorusGeometry(0.02, 0.0055, 10, 24), mat)
    argola.rotation.y = Math.PI / 2
    argola.position.y = RAIO + 0.014
    corpo.add(frente, verso, argola)
    const fitas = [-1, 1].map((lado) => {
      const g = new THREE.PlaneGeometry(1, 1, 1, SEG)
      const f = solido(g, fitaMat, true)
      f.frustumCulled = false
      f.userData.lado = lado
      grupo.add(f)
      return f
    })
    const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoTex, transparent: true, depthTest: false, blending: THREE.AdditiveBlending }))
    brilho.scale.setScalar(0.0001)
    corpo.add(brilho)
    brilho.position.set(0.045, 0.045, 0.04)
    cena.add(grupo)
    grupo.visible = false
    const m = { grupo, corpo, fitas, brilho, n, modo: "almofada", abre: 0.1, veste: 0, balanco: 0, flare: 0, desde: 0, onde: V(), giro: 0, a: null }
    medalhas.push(m)
    return m
  }
  const FITA_L = 0.052
  /** The ribbon from the neck (or the hands: `veste` 0) to the medal's ring: a satin strip each side, over the chest. */
  function moldarFita(m, peito) {
    const w = m.veste
    const anel = V(0, -CAI + RAIO + 0.03, peito * w)
    m.corpo.position.set(0, -CAI, peito * w)
    for (const f of m.fitas) {
      const s = f.userData.lado
      const c = new THREE.CatmullRomCurve3([
        V(s * (m.abre * (1 - w) + 0.045 * w), 0.055 * w, -0.075 * w),
        V(s * (m.abre * 0.72 * (1 - w) + 0.095 * w), (-CAI + RAIO) * 0.3 * (1 - w) + 0.03 * w, 0.02 * w),
        V(s * (m.abre * 0.4 * (1 - w) + 0.07 * w), (-CAI + RAIO) * 0.66 * (1 - w) - 0.035 * w, peito * 0.86 * w),
        V(s * 0.008, anel.y, anel.z),
      ])
      const pos = f.geometry.attributes.position
      for (let i = 0; i <= SEG; i++) {
        const k = i / SEG
        const p = c.getPoint(k)
        const t = c.getTangent(k)
        // across the strip: level with the body, turning edge-in towards the ring
        const lado = V(t.y, -t.x, 0).normalize().multiplyScalar((FITA_L / 2) * (1 - 0.45 * Math.max(0, k - 0.75) * 4))
        pos.setXYZ(i * 2, p.x - lado.x, p.y - lado.y, p.z)
        pos.setXYZ(i * 2 + 1, p.x + lado.x, p.y + lado.y, p.z + 0.002)
      }
      pos.needsUpdate = true
      f.geometry.computeVertexNormals()
      f.visible = true
    }
  }
  const ouro = metal(METAIS[1], { rugoso: 0.24 })
  // The cushion: a plump pillow (a box swollen in the middle, dimpled under the rows), gold cord, tassels
  const almofada = new THREE.Group()
  {
    const g = new THREE.BoxGeometry(0.8, 0.11, 0.66, 28, 4, 24)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 0.4
      const z = p.getZ(i) / 0.33
      const cheio = (1 - x ** 4) * (1 - z ** 4)
      p.setY(i, p.getY(i) * (0.28 + 0.85 * Math.sqrt(Math.max(0, cheio))))
      const puxa = 1 - 0.05 * (1 - Math.abs(x * z))
      p.setX(i, p.getX(i) * puxa)
      p.setZ(i, p.getZ(i) * puxa)
    }
    g.computeVertexNormals()
    almofada.add(solido(g, pano(KLEIN)))
    const borda = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([x, z]) => V(x * 0.39 * (x && z ? 1 : 0.955), 0, z * 0.32 * (x && z ? 1 : 0.955)))
    almofada.add(solido(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(borda, true, "centripetal"), 90, 0.011, 8, true), ouro))
    const perfil = [[0, 0], [0.012, -0.004], [0.017, -0.016], [0.01, -0.028], [0.022, -0.04], [0.027, -0.085], [0, -0.088]].map(([r, y]) => new THREE.Vector2(r, y))
    const geoBorla = new THREE.LatheGeometry(perfil.reverse(), 16)
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const b = solido(geoBorla, ouro, true)
      b.position.set(x * 0.395, -0.004, z * 0.325)
      almofada.add(b)
    }
  }
  almofada.visible = false
  let levaAlmofada = false
  cena.add(almofada)
  const naAlmofada = { 1: [], 2: [], 3: [] }
  for (const n of [1, 2, 3]) {
    const q = degraus[n]?.pessoas.length ?? 0
    for (let i = 0; i < q; i++) {
      const m = novaMedalha(n)
      const passo = Math.min(0.225, 0.5 / Math.max(1, q))
      m.lugar = V((i - (q - 1) / 2) * passo, 0.085 + i * 0.006, { 1: -0.2, 2: 0.0, 3: 0.2 }[n])
      naAlmofada[n].push(m)
    }
  }
  // The champions' cup, turned, with its handles
  const taca = new THREE.Group()
  {
    const p = [[0.0, 0.0], [0.105, 0.0], [0.105, 0.05], [0.09, 0.062], [0.05, 0.075], [0.026, 0.1], [0.02, 0.14], [0.036, 0.165], [0.022, 0.19], [0.045, 0.215], [0.1, 0.255], [0.137, 0.32], [0.15, 0.4], [0.165, 0.425], [0.16, 0.432], [0.14, 0.4], [0.12, 0.33], [0.0, 0.25]]
    taca.add(solido(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 48), metal(METAIS[1], { rugoso: 0.14 }), true))
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([V(s * 0.145, 0.385, 0), V(s * 0.215, 0.4, 0), V(s * 0.235, 0.32, 0), V(s * 0.175, 0.25, 0), V(s * 0.09, 0.245, 0)])
      taca.add(solido(new THREE.TubeGeometry(c, 28, 0.0125, 10), ouro))
    }
    taca.visible = false
    cena.add(taca)
  }
  const ERGUIDA = 6 // seconds the cup stays up
  let comTaca = null // { a, modo: "chega" | "alto" | "peito", desde }
  const UP = V(0, 1, 0)
  const qA = new THREE.Quaternion()
  const DEITADA = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))
  const noPescoco = (a, alvo) => {
    if (!a.ossos?.pescoco) return alvo.set(a.x, a.y + H * 0.5, a.z)
    return a.ossos.pescoco.getWorldPosition(alvo)
  }
  function segurar(a, meio, abre, cai = 0) {
    const d = direitaDe(a)
    a.maos = { L: meio.clone().addScaledVector(d, -abre).add(V(0, cai, 0)), R: meio.clone().addScaledVector(d, abre).add(V(0, cai, 0)) }
  }
  function prepararMaos() {
    if (levaAlmofada && bandeja?.v) {
      almofada.position.copy(juntoDe(bandeja, 0, 0.86, 0.46))
      almofada.position.y += Math.abs(Math.sin(bandeja.tc * 5)) * 0.008 * (bandeja.rota ? 1 : 0)
      almofada.rotation.y = bandeja.giro
      segurar(bandeja, almofada.position.clone().addScaledVector(frenteDe(bandeja), -0.08), 0.33, -0.045)
    }
    for (const m of medalhas)
      if (m.modo === "maos" && m.com?.v) {
        m.onde.copy(juntoDe(m.com, 0, 0.98, 0.36))
        m.giro = m.com.giro
        segurar(m.com, m.onde, m.abre, -0.01)
      }
    if (comTaca?.modo === "alto") {
      // up over the head, held by its foot (these arms are short), shaken at the crowd, then back to the chest
      const a = comTaca.a
      const s = estado.t - comTaca.desde
      const k = suave(s / 0.6) * suave((ERGUIDA - s) / 0.6)
      const topo = a.v.cabeca()?.getWorldPosition(V()).y ?? a.y + H * 0.7
      const alto = V(a.x, topo + 0.25 + 0.035 * Math.sin(s * 7) * suave(s - 0.6), a.z).addScaledVector(frenteDe(a), 0.17)
      const p = juntoDe(a, 0, 0.5, 0.33).lerp(alto, k)
      taca.position.copy(p)
      taca.rotation.set(0, a.giro + 0.25 * Math.sin(s * 2.1) * k, 0)
      segurar(a, p.clone().add(V(0, 0.27 - 0.25 * k, 0)), 0.2 - 0.11 * k)
      a.inclinaQuer = -0.22 * k
      if (s > ERGUIDA) {
        comTaca.modo = "peito"
        a.inclinaQuer = 0
        a.humor = "alegre"
      }
    }
    if (comTaca?.modo === "peito") {
      const p = juntoDe(comTaca.a, 0, 0.5, 0.33)
      taca.position.copy(p)
      taca.rotation.set(0, comTaca.a.giro, 0)
      segurar(comTaca.a, p.clone().add(V(0, 0.27, 0)), 0.2)
    }
  }
  function porObjetos(dt) {
    almofada.visible = levaAlmofada && !!bandeja?.v && bandeja.visivel
    for (const m of medalhas) {
      const g = m.grupo
      if (m.modo === "almofada") {
        g.visible = almofada.visible
        if (!g.visible) continue
        qA.setFromAxisAngle(UP, almofada.rotation.y)
        g.position.copy(m.lugar).applyQuaternion(qA).add(almofada.position)
        g.quaternion.copy(qA).multiply(DEITADA)
        m.corpo.position.set(0, 0, 0)
        for (const f of m.fitas) f.visible = false
      } else if (m.modo === "maos" || m.modo === "ar") {
        g.visible = true
        g.position.copy(m.onde)
        g.quaternion.setFromAxisAngle(UP, m.giro)
        moldarFita(m, m.a?.peito ?? 0.15)
      } else {
        g.visible = m.a.visivel
        noPescoco(m.a, g.position)
        // hanging: it swings a little after it's put on, and with whoever moves
        const t = estado.t - m.desde
        const mexe = V().subVectors(g.position, (m.antes ??= g.position.clone()))
        m.antes.copy(g.position)
        m.vb = (m.vb ?? 0) + (-(m.b ?? 0) * 46 - (m.vb ?? 0) * 3.2 + limitar(mexe.y / Math.max(dt, 0.01), -2, 2) * 9) * dt
        m.b = limitar((m.b ?? 0) + m.vb * dt, 0, 0.5)
        g.quaternion.setFromAxisAngle(UP, m.a.giro)
        g.rotateX(-m.b)
        moldarFita(m, m.a.peito + Math.sin(m.a.curva) * 0.05)
        if (t > 1 && Math.random() < dt * 0.12) m.flare = 0.7
      }
      m.flare = Math.max(0, m.flare - dt * 1.3)
      m.brilho.scale.setScalar(0.34 * suave(m.flare) + 0.0001)
      m.brilho.material.rotation += dt * 1.1
    }
    taca.visible = !!comTaca
  }

  // --- Paper in the air -------------------------------------------------------------------------------------------------
  const CONF_N = 1500
  const confetes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.055, 0.034), pano("#ffffff", { dois: true }), CONF_N)
  confetes.material.vertexShader = `varying vec2 vUv; varying vec3 vN; varying vec3 vC; void main(){ vUv = uv; vC = instanceColor; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }`
  confetes.material.fragmentShader = confetes.material.fragmentShader.replace("varying vec2 vUv;", "varying vec2 vUv; varying vec3 vC;").replace("vec3 c = uCor;", "vec3 c = vC;")
  confetes.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  confetes.frustumCulled = false
  const conf = Array.from({ length: CONF_N }, (_, i) => {
    confetes.setColorAt(i, cruda(CONFETE[i % CONFETE.length]))
    confetes.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0))
    return { vivo: false, p: V(), v: V(), r: new THREE.Euler(), w: V(), vida: 0, chao: false }
  })
  cena.add(confetes)
  let proximoConf = 0
  function papel(p, v) {
    const c = conf[proximoConf]
    proximoConf = (proximoConf + 1) % CONF_N
    c.vivo = true
    c.chao = false
    c.vida = entre(12, 22)
    c.p.copy(p)
    c.v.copy(v)
    c.r.set(entre(0, 6), entre(0, 6), entre(0, 6))
    c.w.set(entre(-7, 7), entre(-7, 7), entre(-7, 7))
  }
  function soltarConfete(origem, n, { para, forca = 4 }) {
    for (let i = 0; i < n; i++) {
      const v = V().subVectors(para, origem).setY(0).normalize().multiplyScalar(forca * entre(0.2, 0.62))
      v.x += entre(-0.6, 0.6)
      v.y = forca * entre(0.5, 1.1)
      papel(vA.copy(origem).add(vB.set(entre(-0.15, 0.15), entre(0, 0.2), entre(-0.15, 0.15))), v)
    }
  }
  /** Paper falling from the sky for `seg` seconds. */
  const chuva = (n, seg) => {
    let deve = 0
    durante(seg, () => {
      deve += (n / seg) * estado.dt
      for (; deve >= 1; deve--) papel(vA.set(entre(-1, 1) * (metade + 3), entre(6, 7.5), entre(-4, 4.5)), vB.set(entre(-0.3, 0.3), -0.4, entre(-0.3, 0.3)))
    })
  }
  const mC = new THREE.Matrix4()
  const sC = V(1, 1, 1)
  function passoConfete(dt) {
    let algum = false
    for (let i = 0; i < CONF_N; i++) {
      const c = conf[i]
      if (!c.vivo) continue
      algum = true
      c.vida -= dt
      if (c.vida <= 0) c.vivo = false
      if (!c.chao) {
        c.v.y -= 6 * dt
        c.v.multiplyScalar(Math.exp(-dt * (c.v.y < 0 ? 3.2 : 1.2)))
        c.v.y = Math.max(c.v.y, -0.95)
        c.p.addScaledVector(c.v, dt)
        c.p.x += Math.sin(estado.t * 3 + i) * 0.28 * dt
        c.r.x += c.w.x * dt
        c.r.y += c.w.y * dt
        c.r.z += c.w.z * dt
        const chao = chaoEm(c.p.x, c.p.z) + 0.022
        if (c.p.y <= chao && c.v.y < 0) {
          c.p.y = chao + (i % 7) * 0.0009
          c.chao = true
          c.r.set(-Math.PI / 2 + entre(-0.12, 0.12), 0, c.r.z)
        }
      } else if (c.vida > 1) continue
      sC.setScalar(c.vivo ? Math.min(1, c.vida) : 0)
      confetes.setMatrixAt(i, mC.compose(c.p, qA.setFromEuler(c.r), sC))
    }
    if (algum) confetes.instanceMatrix.needsUpdate = true
  }

  // --- Fireworks over the wall: a rocket climbing, then sparks with their tails, all worked out in the shader --------------------------------------------
  const FOGOS = 12
  const FAISCAS = 120
  const CAUDA = 8 // points along each spark's tail
  const SOBE = 0.75 // seconds the rocket climbs before it opens
  const fogos = Array.from({ length: FOGOS }, () => {
    const g = new THREE.BufferGeometry()
    const total = FAISCAS * CAUDA + 14
    const dir = new Float32Array(total * 3)
    const dado = new Float32Array(total * 3) // along the tail 0…1, its luck, whether it's the rocket's own trail
    let k = 0
    for (let i = 0; i < FAISCAS; i++) {
      const y = 1 - (2 * (i + 0.5)) / FAISCAS
      const r = Math.sqrt(1 - y * y)
      const f = i * 2.39996 + entre(-0.1, 0.1)
      const s = Math.random()
      for (let c = 0; c < CAUDA; c++, k++) {
        dir.set([Math.cos(f) * r, y, Math.sin(f) * r], k * 3)
        dado.set([c / (CAUDA - 1), s, 0], k * 3)
      }
    }
    for (let c = 0; c < 14; c++, k++) dado.set([c / 13, Math.random(), 1], k * 3)
    g.setAttribute("position", new THREE.BufferAttribute(dir, 3))
    g.setAttribute("dado", new THREE.BufferAttribute(dado, 3))
    const m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uT: { value: -1 }, uDe: { value: V() }, uRaio: { value: 6 }, uCor: { value: cruda("#ffd166") }, uCor2: { value: cruda("#ffffff") } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec3 dado; uniform float uT; uniform vec3 uDe; uniform float uRaio; varying float vA; varying float vS; varying float vQ;
          void main(){ float c = dado.x; float s = dado.y; vS = s; vec3 p; float tam;
            if (dado.z > 0.5) {
              // the rocket on its way up, slowing, its trail wavering behind
              float k = clamp(uT / ${SOBE.toFixed(2)} - c * 0.16, 0.0, 1.0); k = 1.0 - (1.0 - k) * (1.0 - k);
              p = uDe - vec3(sin(c * 20.0 + uT * 30.0) * 0.12 * c, (1.0 - k) * 11.0, 0.0);
              vA = uT < ${SOBE.toFixed(2)} ? (1.0 - c) * 0.9 : 0.0; tam = 0.30 * (1.0 - c * 0.6); vQ = 1.0;
            } else {
              float a = uT - ${SOBE.toFixed(2)}; float t = max(0.0, a - c * 0.3);
              float v = uRaio * (0.78 + 0.3 * s);
              p = uDe + position * v * (1.0 - exp(-2.6 * t)); p.y -= 0.85 * t * t;
              float vida = clamp(1.0 - a / (1.75 + s * 0.8), 0.0, 1.0);
              float pisca = a > 1.0 ? 0.45 + 0.55 * step(0.35, fract(a * 9.0 + s * 17.0)) : 1.0;
              // small and dim as it opens, or 120 sparks on one spot are a white ball
              float abre = smoothstep(0.0, 0.3, a);
              vA = a < 0.0 ? 0.0 : (0.12 + 0.88 * abre) * pow(vida, 0.7) * pow(1.0 - c, 1.6) * mix(1.0, pisca, 1.0 - c);
              tam = (0.62 - 0.36 * c) * (0.75 + 0.5 * s) * (0.6 + 0.4 * vida) * (0.45 + 0.55 * abre); vQ = smoothstep(0.35, 0.0, a);
            }
            vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
            gl_PointSize = max(1.5, tam * projectionMatrix[1][1] * ${(A * 0.5 * ss).toFixed(1)} / -mv.z); }`,
        // a hot heart, its colour round it; white as it opens
        fragmentShader: `uniform vec3 uCor; uniform vec3 uCor2; varying float vA; varying float vS; varying float vQ;
          void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(1.0 - r, 0.0), 1.6) * vA; if (a < 0.004) discard;
            vec3 c = mix(mix(uCor, uCor2, step(0.75, vS)), vec3(1.0, 0.97, 0.9), max(vQ, smoothstep(0.5, 0.0, r) * 0.3));
            gl_FragColor = vec4(c * a * 2.5, a); }`,
      }),
    )
    m.frustumCulled = false
    m.visible = false
    cena.add(m)
    return { m, t: 99, abriu: false }
  })
  function foguete() {
    const f = fogos.find((x) => !x.m.visible)
    if (!f) return
    const u = f.m.material.uniforms
    u.uDe.value.set(entre(-17, 17), entre(16, 26), entre(-36, -28))
    u.uRaio.value = entre(6.5, 11)
    u.uCor.value.copy(cruda(um(["#ffb83d", "#ff9a3d", "#5f8bff", "#dfe8ff", "#ff7a5c", "#8fb0ff"])))
    u.uCor2.value.copy(cruda(um(["#ffffff", "#ffe08a", "#a9c4ff"])))
    f.t = 0
    f.abriu = false
    f.m.visible = true
  }
  const salva = (n, passo) => {
    for (let i = 0; i < n; i++) depois(i * passo * entre(0.75, 1.25), foguete)
  }

  // --- Smoke out of the gate ----------------------------------------------------------------------------------------------
  const fumacaTex = pintura(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
    r.addColorStop(0, "rgba(255,255,255,0.26)")
    r.addColorStop(0.5, "rgba(255,255,255,0.16)")
    r.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = r
    g.fillRect(0, 0, w, w)
  })
  const fumacas = []
  function soltarFumaca(cor, n = 18) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fumacaTex, transparent: true, depthWrite: false, opacity: 0, color: cor.clone().lerp(cruda("#ffffff"), 0.55) }))
      s.position.set(entre(-1.1, 1.1), entre(-0.05, 0.15), PORTAO_Z + entre(-0.6, 0.2))
      cena.add(s)
      fumacas.push({ s, vx: entre(-0.35, 0.35), vz: entre(0.4, 1.3), vida: -entre(0, 0.6), dur: entre(3, 5.5), tam: entre(1.0, 2.1) })
    }
  }

  // --- The camera, the director ---------------------------------------------------------------------------------------------
  const camera = new THREE.PerspectiveCamera(30, L / A, 0.1, 220)
  camera.setViewOffset(L, A, -(CENTRO_X - L / 2), 0, L, A)
  const media = (lista) => {
    const ok = lista.filter((a) => a?.v && a.visivel)
    if (!ok.length) return [0, -6]
    return [ok.reduce((s, a) => s + a.x, 0) / ok.length, ok.reduce((s, a) => s + a.z, 0) / ok.length]
  }
  /** The vertical field that shows `largura` metres of the useful width from `dist`. */
  const campo = (largura, dist) => THREE.MathUtils.radToDeg(2 * Math.atan((largura * (L / LARGURA_UTIL)) / 2 / dist / (L / A)))
  // each: seconds since the cut → { pos, alvo, fov }
  const plano = {
    geral: (t) => {
      const dist = 12
      const f = campo(metade * 2 + 1.6, dist)
      const x = Math.sin(t * 0.09 + 0.4) * 1.5
      return { pos: [x, 3.1 - Math.min(0.5, t * 0.03), dist], alvo: [x * 0.12, 1.05, -0.3], fov: Math.max(27, f - Math.min(1.6, t * 0.12)) }
    },
    // the night and the screen, then down over the crowd to the podium
    abertura: (t) => {
      const g = plano.geral(0)
      const k = macio((t - 2.2) / 6.2)
      const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * k)
      return { pos: mix([2.6 - t * 0.12, 3.2, 3.4], g.pos), alvo: mix([0, 6.3, -8], g.alvo), fov: 34 + (g.fov - 34) * k }
    },
    // the same with the podium already full: from behind it
    portaoCheio: (t) => ({ pos: [0.95 - t * 0.06, 1.7, -1.15 - t * 0.12], alvo: [0, 1.55, PORTAO_Z], fov: 41 }),
    portao: (t) => ({ pos: [0.75 - t * 0.05, 1.75, 0.5 - Math.min(1.4, t * 0.22)], alvo: [0, 1.62, PORTAO_Z], fov: 31 }),
    // ahead of them down the carpet, going back as they come
    tapete: (lista, lado = 1) => (t) => {
      const [x, z] = media(lista)
      return { pos: [x * 0.6 + 1.05 * lado, 1.55, Math.min(z + 4.1, 3.6)], alvo: [x, 0.98, z], fov: 30 - Math.min(3, t * 0.6) }
    },
    degrau: (n) => (t) => {
      const d = degraus[n]
      const largura = Math.max(3.2, d.pessoas.length * VAO + 1.5)
      const dist = 6.4
      return { pos: [d.x * 0.8 + 0.9 - t * 0.12, d.h + 1.25, FRENTE + dist], alvo: [d.x, d.h + 0.62, 0], fov: Math.max(21, campo(largura, dist) - Math.min(2, t * 0.3)) }
    },
    suspense: (t) => ({ pos: [0, 1.75, 6.6 - t * 0.45], alvo: [0, 3.55, PORTAO_Z], fov: 39 }),
    // both of them, the bearer ahead on the left and whoever gives the medals clear beside them
    chegada: (t) => {
      const [x, z] = media([mestre])
      return { pos: [x + 1.75, 1.7, Math.min(z + 4.3, 6.2)], alvo: [x - 0.12, 0.95, z + 0.35], fov: 29 - Math.min(2, t * 0.35) }
    },
    // round the podium's corner, from its right
    esquina: () => {
      const { x, z } = mestre
      // a wide step full of people would hide them: from over their heads
      const pos = naDireita.pessoas.length > 2 ? [2.4, 4.3, 4.4] : [direita + 2.9, 2.35, 4.6]
      return { pos, alvo: [x - 0.15, 0.95, z], fov: limitar(campo(3.5, Math.hypot(pos[0] - x, pos[2] - z)), 24, 40) }
    },
    // the two of them from three quarters, in front of the others on the podium: both faces, and nobody between
    entrega: (r) => (t) => {
      const h = r.degrau.h
      const meio = (r.z + Z_ENTREGA) / 2
      return { pos: [r.x + 2.75 - t * 0.05, 1.5 + h * 0.9, Z_ENTREGA + 2.35 + t * 0.03], alvo: [r.x - 0.12, 0.98 + h * 0.8, meio], fov: 36.5 - Math.min(2, t * 0.35) }
    },
    // on the medal, over the shoulder of whoever gave it
    peito: (r) => (t) => ({ pos: [r.x + 0.95 - t * 0.05, r.degrau.h + 1.0, r.z + 3.0], alvo: [r.x, r.degrau.h + 0.78, r.z], fov: 25 - Math.min(2, t * 0.6) }),
    torcida: (lado) => (t) => ({ pos: [lado * (0.9 + t * 0.12), 1.75, -1.25], alvo: [lado * 4.5, 1.55, -5], fov: 40 }),
    ala: (lado) => (t) => ({ pos: [lado * 3.4, 1.7, 3.4 - t * 0.1], alvo: [lado * 9.4, 1.0, 0.3], fov: 32 }),
    // the sky's: from low in front of the podium, the screen with the champions' name and the fireworks round it
    // (further back the wider the podium is, so nobody falls behind OBS's camera or out of the picture)
    ceu: (t) => {
      const k = Math.max(0, metade - 3.2)
      return { pos: [1.7 - t * 0.1 - k * 0.35, 0.95 + k * 0.1, 8.6 + Math.min(3.4, k * 1.5)], alvo: [-Math.min(0.8, k * 0.55) + Math.max(0, k - 1.5) * 0.7, 4.35 - t * 0.05, -4], fov: 47 + Math.min(8, k * 3) }
    },
    taca: (r) => (t) => ({ pos: [r.x - 0.9 + t * 0.12, r.degrau.h + 0.75, r.z + 4.6], alvo: [r.x, r.degrau.h + 1.05, r.z], fov: 30 }),
  }
  const cam = { plano: plano.abertura, desde: 0, de: null, dur: 0, pos: V(), alvo: V(), fov: 30 }
  /** To another shot: a cut, or over `dur` seconds a glide. */
  function corte(p, dur = 0) {
    cam.de = dur ? { pos: cam.pos.clone(), alvo: cam.alvo.clone(), fov: cam.fov } : null
    cam.dur = dur
    cam.plano = p
    const q = p(0)
    const perto = Math.hypot(...q.pos.map((x, i) => x - q.alvo[i]))
    // a long lens on someone close throws what's behind them out of focus; the wides keep it all
    clima?.desfocar(limitar((9.5 - perto) / 4.5, 0, 1) * limitar((44 - q.fov) / 12, 0, 1), !dur)
    if (!dur) for (const q of todosNoPodio) q.rotulo.classList.remove("on")
    cam.desde = estado.t
  }
  function mover(dt) {
    const t = estado.t - cam.desde
    const q = cam.plano(t)
    const novo = !cam.de && t < 0.05
    vA.set(...q.pos)
    vB.set(...q.alvo)
    // a following shot glides after whoever it follows instead of shaking with their every step
    const segue = novo ? 1 : 1 - Math.exp(-dt * 7)
    if (cam.de && t < cam.dur) {
      const k = macio(t / cam.dur)
      cam.pos.lerpVectors(cam.de.pos, vA, k)
      cam.alvo.lerpVectors(cam.de.alvo, vB, k)
      cam.fov = cam.de.fov + (q.fov - cam.de.fov) * k
    } else {
      cam.pos.lerp(vA, segue)
      cam.alvo.lerp(vB, segue)
      cam.fov += (q.fov - cam.fov) * segue
    }
    // a person holds it: a slow breath, barely there
    const s = estado.t
    camera.position.set(cam.pos.x + 0.018 * Math.sin(s * 0.9), cam.pos.y + 0.014 * Math.sin(s * 1.3 + 1), cam.pos.z)
    camera.fov = cam.fov
    camera.updateProjectionMatrix()
    camera.lookAt(cam.alvo.x + 0.012 * Math.sin(s * 0.7 + 2), cam.alvo.y + 0.01 * Math.sin(s * 1.1), cam.alvo.z)
    camera.updateMatrixWorld()
  }

  // --- The frame loop -------------------------------------------------------------------------------------------------------
  let ultimo = 0
  let antes = performance.now()
  let flash = 0
  let custo = 0 // ms a frame takes on the CPU
  let escuroAntes = -1
  const mostraNomes = { quais: () => false }
  const PENUMBRA = new THREE.Color(0.4, 0.45, 0.74)
  const CLARA = new THREE.Color(1, 1, 1)
  const tinta = new THREE.Color()
  function luzNosPersonagens() {
    // the suspense's dark falls on everyone too
    const k = cenario.penumbra
    if (Math.abs(k - escuroAntes) < 0.004) return
    escuroAntes = k
    tinta.copy(CLARA).lerp(PENUMBRA, k)
    for (const a of atores) for (const f of a.fatores) f.u.uFator.value.copy(f.base).multiply(tinta)
    publico.longe?.material.uniforms.uTinta?.value.copy(tinta)
  }
  // The crowd is never still: how warm each part of it has them, and little waves at no regular beat, each reaching some
  const CALOR = { abertura: 0.45, "3º": 0.75, "2º": 0.8, suspense: 0, "1º": 1, medalhas: 0.6, final: 0.9 }
  let proximaOnda = 2.5
  function ondas(dt) {
    const c = CALOR[estado.fase] ?? 0.4
    estado.animo += (c * 0.62 - estado.animo) * (1 - Math.exp(-dt * 0.8))
    if (estado.t < proximaOnda || !c) return
    proximaOnda = estado.t + entre(0.35, 1.1)
    publico.evento(null, 0.1 + 0.26 * c * entre(0.7, 1.3), Math.random() < 0.3 + c * 0.45 ? "festa" : "palmas")
  }
  function quadro(agora) {
    if (!estado.vivo) return
    requestAnimationFrame(quadro)
    if (agora - ultimo < 1000 / 31) return
    ultimo = agora
    const dt = Math.min(0.1, (agora - antes) / 1000)
    antes = agora
    if (!noAr() || dt <= 0) return
    const inicio = performance.now()
    estado.t += dt
    estado.dt = dt
    estado.quadros++
    const s = estado.t
    for (let i = 0; i < agenda.length; i++)
      if (agenda[i].em <= s) {
        const [x] = agenda.splice(i--, 1)
        x.fn()
      }
    for (const f of [...tarefas]) if (f(dt)) tarefas.delete(f)
    cenario.atualizar(dt, s)
    pintarTelao()
    moverFachos(dt, s)
    cenario.sombrasNovas()
    // people: where the hands go first (the cushion, a medal), then everyone, then what they hold
    prepararMaos()
    for (const a of atores) {
      if (!a.v) continue
      if (!a.daPlateia) {
        a.v.raiz.visible = a.visivel
        if (a.visivel) animar(a, dt)
      }
      if (a.visivel) sombraDe(a)
    }
    clima?.seguir(foco, estado.segue ?? 0)
    ondas(dt)
    publico.olharPara(foco)
    publico.atualizar(s, dt, { a: estado.animo, b: estado.animo }, { calma: clima?.desfocado() ? 2 : 1 })
    luzNosPersonagens()
    porObjetos(dt)
    passoConfete(dt)
    for (const f of fogos) {
      if (!f.m.visible) continue
      f.t += dt
      f.m.material.uniforms.uT.value = f.t
      if (!f.abriu && f.t >= SOBE) {
        // it opens: the bang, and its colour on the square
        f.abriu = true
        cenario.clarao(f.m.material.uniforms.uCor.value, 0.2)
        som("fogos")
      }
      if (f.t > SOBE + 2.6) f.m.visible = false
    }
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
      if (k < 0) continue
      f.s.position.x += f.vx * dt
      f.s.position.z += f.vz * dt * (1 - k)
      f.s.position.y += 0.03 * dt
      const tam = f.tam * (0.6 + k * 1.5)
      f.s.scale.set(tam, tam * 0.36, 1) // it hugs the floor: higher, it washed out whoever came through it
      f.s.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.25)) * 0.5
    }
    mover(dt)
    clima?.atualizar(dt, s)
    publico.enquadrar(camera, A)
    if (!estado.cego) {
      const dist = Math.max(2.5, cam.pos.distanceTo(cam.alvo))
      if (clima) {
        sombreiam.clear()
        for (const a of atores) if (!a.daPlateia && a.v && a.visivel) sombreiam.add(a.v.raiz)
        for (const o of [taca, almofada]) sombreiam.add(o)
        clima.desenhar(cena, camera, ss, dist, sombreiam)
      } else desenho.desenhar(cena, camera, ss, dist)
    }
    custo += (performance.now() - inicio - custo) * 0.05
    flash *= Math.exp(-dt * 3.4)
    clarao.style.opacity = flash > 0.01 ? (flash * 0.55).toFixed(3) : "0"
    // the names over the heads
    for (const p of todosNoPodio) {
      const a = p.ator
      const mostra = a.v && a.visivel && !a.rota && a.y > 0.1 && mostraNomes.quais(p)
      p.rotulo.classList.toggle("on", !!mostra)
      if (!mostra) continue
      const c = a.v.cabeca()
      vA.set(a.x, c ? c.getWorldPosition(vA).y + 0.5 : a.y + H, a.z).project(camera)
      const sobe = (p.degrau.pessoas.indexOf(p) % 2) * 34
      p.rotulo.style.transform = `translate(${(((vA.x + 1) / 2) * L).toFixed(1)}px, ${(((1 - vA.y) / 2) * A - sobe).toFixed(1)}px)`
    }
  }

  // --- The script --------------------------------------------------------------------------------------------------------------
  function letreiroDe(sobre, grande, { cor = "#ffc93c", linha = "", classe = "" } = {}) {
    letreiro.replaceChildren(el("small", null, sobre), el("b", null, grande), el("span", null, linha))
    letreiro.style.setProperty("--cor", cor)
    letreiro.className = `po-letreiro ${classe}`
    void letreiro.offsetWidth
    letreiro.classList.add("on")
  }
  const apagarLetreiro = () => letreiro.classList.remove("on")
  const falas = falasDoPodio(lugares, { tam, lados, entregaLuan: !!luan, evento })
  const falar = async (qual) => {
    try {
      return (await voz?.falar(falas[qual], tomDaFala(qual))) || 0
    } catch {
      return 0
    }
  }
  const nomesDe = (d) => d.lugar.times.map((t) => t.nome).join(" e ")
  const gentesDe = (d) => (tam === 1 ? "" : d.pessoas.map((p) => p.nome).join(" · "))
  // characters still coming get a while; whoever doesn't make it goes on without a body
  const esperarTodos = (lista, seg) => {
    let prontos = false
    Promise.all(lista.map((a) => a?.carregou ?? null)).then(() => (prontos = true))
    const ate = estado.t + seg
    return ateQue(() => prontos || estado.t > ate)
  }
  function abrirPortao(cor, luz = 0.6) {
    const c = cruda(cor).lerp(cruda("#ffffff"), 0.3)
    cenario.portao(1, luz, c)
    soltarFumaca(c)
    som("portao")
  }
  const fecharPortao = () => cenario.portao(0, 0)
  const festejar = (a, vezes = 1) => {
    if (!a?.v || !a.festas.length) return
    a.humor = um(["grito", "alegre", "feliz"])
    const clipe = um(a.festas)
    tocar(a, clipe, { depois: a.parado, vel: entre(0.92, 1.12), transicao: 0.3 })
    if (vezes > 1) depois(Math.min(3.2, a.dur) + entre(0.1, 0.8), () => vivo() && !a.rota && festejar(a, vezes - 1))
    else depois(a.dur, () => (a.humor = "sorriso"))
  }

  /** A team's entrance: out of the gate, down the carpet, round to the back of their step and up onto it. */
  async function entrada(n, { correndo = false } = {}) {
    const d = degraus[n]
    const gente = d.pessoas.map((p) => p.ator)
    foco.set(0, 1.2, PORTAO_Z + 1)
    corte(plano.portao)
    const fala = falar(n)
    noTelao(`${n}º lugar`, "", { cor: METAIS[n] })
    await Promise.all([esperarTodos(gente, 5), pausa(correndo ? 0.25 : 1.1)])
    if (!vivo()) return
    abrirPortao(METAIS[n], n === 1 ? 0.8 : 0.55)
    plateiaFaz(n === 1 ? "festa" : "palmas", n === 1 ? 1 : 0.6)
    // in twos inside the passage, the captain ahead
    const fila = [...d.pessoas].sort((a, b) => (b === d.pessoas[0]) - (a === d.pessoas[0]))
    fila.forEach((p, k) => {
      const lado = k === 0 && fila.length % 2 ? 0 : (k + (fila.length % 2)) % 2 ? 0.38 : -0.38
      Object.assign(p.ator, { x: lado, z: PORTAO_Z - 1.5 - Math.floor((k + (fila.length % 2)) / 2) * 1.0 - entre(0, 0.25), y: 0, giro: 0, giroQuer: 0, visivel: true, humor: n === 1 ? "alegre" : "sorriso" })
      p.pista = lado
    })
    await pausa(0.55)
    let chegou = 0
    const voltas = fila.map(async (p, k) => {
      const a = p.ator
      await pausa(k * (correndo ? 0.22 : 0.4))
      if (!vivo()) return
      if (correndo) acenarAndando(a, entre(0.5, 1.2), entre(1.2, 2))
      else {
        acenarAndando(a, entre(1.4, 3.2), entre(1.5, 2.4), k % 2 ? "L" : "R")
        acenarAndando(a, entre(5, 6.2), entre(1.2, 2), k % 2 ? "L" : "R")
      }
      const atras = -FRENTE - 0.95
      // down the carpet to past the last rope (its posts at x ±1.22, z −2.85), then along behind the podium to their place
      const lateral = p.x - p.pista
      const perto = Math.abs(lateral) < 0.7
      await irPor(
        a,
        [{ x: p.pista, z: PORTAO_Z + 1.2 }, { x: p.pista, z: perto ? -3 : -3.3 }, ...(perto ? [] : [{ x: p.pista + Math.sign(lateral) * 0.35, z: -2.42 }, { x: p.x - Math.sign(lateral) * 0.5, z: -1.98 }]), { x: p.x, z: atras }, { x: p.x, z: -FRENTE + 0.1 }, { x: p.x, z: p.z }],
        { correndo, subir: [[p.z + FRENTE + 0.36, d.h / 2], [p.z + FRENTE - 0.06, d.h]] },
      )
      if (!vivo()) return
      chegou++
      a.giroQuer = -p.x * 0.04 + entre(-0.05, 0.05)
      a.livre = true
      a.proxima = estado.t + entre(3, 6)
      const aceno = primeira(a.v, "acenar_alto", "acenar")
      if (n === 1) festejar(a, 2)
      else if (aceno) tocar(a, aceno, { depois: a.parado, vel: entre(0.9, 1.1), transicao: 0.4 })
    })
    // the team's name as they come into the light
    depois(correndo ? 0.7 : 1.6, () => {
      if (!vivo()) return
      noTelao(`${n}º lugar`, nomesDe(d), { cor: METAIS[n] })
    })
    await ateQue(() => gente.every((a) => !a.v) || gente.some((a) => a.v && a.z > -6.9))
    corte(plano.tapete(gente, n === 2 ? -1 : 1))
    // the crowd follows them all the way, and the follow spot
    estado.segue = 1
    const segue = (dt) => {
      const [x, z] = media(gente)
      foco.set(x, 1.3, z)
      return chegou >= gente.length || !vivo()
    }
    tarefas.add(segue)
    await fala
    await ateQue(() => gente.every((a) => !a.v) || gente.some((a) => a.v && a.z > -1.75))
    corte(plano.degrau(n))
    letreiroDe(`${n}º lugar`, nomesDe(d), { cor: METAIS[n], linha: gentesDe(d), classe: n === 1 ? "campeao" : "" })
    som("impacto")
    await Promise.race([Promise.all(voltas), pausa(9)])
    fecharPortao()
    mostraNomes.quais = (p) => p.degrau === d
    som(n === 1 ? "festa" : "palmas")
    plateiaFaz(n === 1 ? "festa" : "palmas", n === 1 ? 1 : 0.8)
    // the ones already up there applaud, those who can bear to
    for (const q of todosNoPodio) if (q.degrau.n > n && q.ator.v && Math.random() < 0.75) depois(entre(0.1, 0.9), () => aplaudir(q.ator, entre(1.8, 3.5)))
  }

  const semMaos = (a) => a && (a.maos = {})
  /** The medals of step n. */
  async function entregar(n) {
    const d = degraus[n]
    const lista = [...d.pessoas].sort((a, b) => b.x - a.x)
    const muitos = todosNoPodio.length > 7
    for (const [i, p] of lista.entries()) {
      if (!vivo()) return
      const r = p.ator
      const m = naAlmofada[n].shift()
      if (!m) continue
      if (!r.v) {
        m.grupo.visible = false
        m.modo = "ar"
        m.onde.set(0, -9, 0)
        continue
      }
      r.degrau = d
      r.livre = false
      if (!mestre?.v) {
        await descer(r, m, n)
        continue
      }
      foco.set(p.x, d.h + 1.1, p.z)
      corte(plano.entrega(r), i === 0 ? 0 : 1.1)
      const lado = -1
      const dela = bandeja?.v ? irPor(bandeja, [{ x: p.x + lado * 0.95, z: Z_ENTREGA + 0.5 }]).then(() => (bandeja.giroQuer = rumoA(bandeja, { x: p.x, z: Z_ENTREGA }))) : null
      await irPor(mestre, [{ x: p.x, z: Z_ENTREGA }])
      if (!vivo()) return
      r.olharPara = mestre
      r.humor = "sorriso"
      if (dela) {
        // turns to the cushion and takes it
        mestre.olharPara = bandeja
        mestre.giroQuer = rumoA(mestre, bandeja) + 0.35
        await Promise.race([dela, pausa(0.5)])
        mestre.maos = { L: m.grupo.position.clone().add(V(0, 0.03, 0)), R: m.grupo.position.clone().add(V(0, 0.03, 0.05)) }
        await pausa(0.28)
      }
      const daqui = m.grupo.position.clone()
      m.a = r
      m.modo = "ar"
      m.abre = 0.13
      m.giro = mestre.giro
      mestre.olharPara = r
      mestre.giroQuer = Math.PI
      await durante(0.38, (k) => {
        m.onde.lerpVectors(daqui.clone().add(V(0, CAI * suave(k), 0)), juntoDe(mestre, 0, 0.98, 0.36), suave(k))
        m.giro = mestre.giro + (Math.PI - 0) * suave(k)
        segurar(mestre, m.onde, m.abre, -0.01)
      })
      // they bend down to it; the ribbon goes over the head and down onto the neck
      r.curvaQuer = 0.5 + d.h * 0.25
      r.inclinaQuer = 0.28
      const inicio = m.onde.clone()
      const pesc = V()
      await durante(0.95, (k) => {
        noPescoco(r, pesc)
        const topo = pesc.clone().add(V(0, 0.66, 0.14))
        m.onde.lerpVectors(inicio, topo, suave(k / 0.55)).lerp(pesc, suave((k - 0.55) / 0.45))
        m.giro = r.giro
        m.veste = suave((k - 0.6) / 0.4)
        m.abre = 0.13 + 0.07 * suave(k / 0.5)
        segurar(mestre, m.onde, m.abre * (1 - 0.35 * m.veste), -0.01)
      })
      Object.assign(m, { modo: "pescoco", a: r, veste: 1, desde: estado.t, b: 0.25, flare: 1 })
      som("medalha", { n })
      semMaos(mestre)
      r.curvaQuer = 0
      r.inclinaQuer = 0
      r.humor = "alegre"
      if (p.capitao && !muitos) {
        // a handshake, looking each other in the eye
        await pausa(0.12)
        const mao = V((mestre.x + r.x) / 2, 0.62 + d.h * 0.55, (mestre.z + r.z) / 2).addScaledVector(direitaDe(mestre), 0.1)
        await durante(0.85, (k) => {
          const q = mao.clone().add(V(0, Math.sin(k * 15) * 0.028 * suave(k * 4) * suave((1 - k) * 4), 0))
          mestre.maos = { R: q }
          r.maos = { R: q.clone().add(V(0, 0.015, 0)) }
        })
        semMaos(mestre)
        semMaos(r)
      } else if (mestre.v.tem("sim")) await pausa(0.25)
      r.olharPara = null
      if (n === 1 && p === d.pessoas[0]) corte(plano.peito(r))
      depois(0.15, () => {
        festejar(r)
        r.livre = true
        r.proxima = estado.t + entre(3, 6)
      })
      if (p.capitao) plateiaFaz("palmas", 0.55)
    }
    if (!vivo()) return
    // the team with their medals
    corte(plano.degrau(n))
    mostraNomes.quais = () => false
    som("palmas")
    plateiaFaz(n === 1 ? "festa" : "palmas", 0.7)
    for (const p of d.pessoas) depois(entre(0, 0.6), () => vivo() && festejar(p.ator))
    // off to the next step meanwhile, so nobody stands with their back to the picture
    const prox = [...(degraus[n - 1]?.pessoas ?? [])].sort((a, b) => b.x - a.x)[0]
    if (prox && mestre?.v) {
      irPor(mestre, [{ x: prox.x, z: Z_ENTREGA + 0.1 }])
      if (bandeja?.v) irPor(bandeja, [{ x: prox.x - 0.95, z: Z_ENTREGA + 0.5 }])
    }
    await pausa(1.9)
  }
  /** Without anyone to give it: the medal comes down from above onto their neck. */
  async function descer(r, m, n) {
    m.modo = "ar"
    m.a = r
    m.veste = 1
    const pesc = V()
    r.curvaQuer = 0.3
    await durante(1.2, (k) => {
      noPescoco(r, pesc)
      const e = 1 - (1 - k) ** 3
      m.onde.copy(pesc).add(V(0, 3 * (1 - e), 0))
      m.giro = r.giro + (1 - e) * Math.PI * 4
    })
    Object.assign(m, { modo: "pescoco", desde: estado.t, b: 0.3, flare: 1 })
    som("medalha", { n })
    r.curvaQuer = 0
    r.livre = true
    festejar(r)
    await pausa(0.5)
  }
  /** The cup, from the master's hands to the champions' captain's, and up. */
  async function entregarTaca() {
    const p = degraus[1].pessoas[0]
    const r = p?.ator
    if (!r?.v) return
    r.degrau = degraus[1]
    r.livre = false
    const colo = (a) => juntoDe(a, 0, 0.5, 0.33)
    if (mestre?.v) {
      // a look at the crowd while the cup is fetched
      plateiaFaz("festa", 1)
      await pausa(0.45) // the first of them are already up when the camera gets there
      corte(plano.torcida(1))
      if (bandeja?.v) {
        // out of the picture, the bearer's already in their place for the end
        bandeja.rota = null
        Object.assign(bandeja, { x: direita + 0.75, z: FRENTE + 0.8, giro: -0.45, giroQuer: -0.45 })
        largar(bandeja)
      }
      comTaca = { a: mestre, modo: "peito" }
      const chega = irPor(mestre, [{ x: p.x, z: Z_ENTREGA }])
      await Promise.all([pausa(1.8), Promise.race([chega, pausa(3)])])
      mestre.giroQuer = Math.PI
      mestre.giro = Math.PI
      mestre.olharPara = r
      r.olharPara = mestre
      largar(r)
      corte(plano.entrega(r))
      await pausa(0.45)
      comTaca.modo = "passa"
      r.curvaQuer = 0.3
      await durante(0.95, (k) => {
        const de = colo(mestre)
        const q = de.lerp(colo(r), suave(k)).add(V(0, 0.1 * Math.sin(Math.PI * k), 0))
        taca.position.copy(q)
        taca.rotation.y = r.giro
        const alca = q.clone().add(V(0, 0.27, 0))
        if (k < 0.7) segurar(mestre, alca, 0.2)
        else semMaos(mestre)
        if (k > 0.35) segurar(r, alca, 0.2)
      })
      r.curvaQuer = 0
      r.olharPara = null
      mestre.olharPara = null
      irPor(mestre, [{ x: -metade - 0.45, z: FRENTE + 0.9 }]).then(() => {
        mestre.giroQuer = 0.55
        mestre.livre = true
        aplaudir(mestre, 6)
      })
    }
    comTaca = { a: r, modo: "peito" }
    r.humor = "grito"
    await pausa(0.35)
    cenario.clarao(cruda(METAIS[1]), 0.35)
    corte(plano.taca(r))
    await pausa(0.4)
    Object.assign(comTaca, { modo: "alto", desde: estado.t })
  }

  async function suspense() {
    // the suspense
    estado.fase = "suspense"
    clima?.noite(1)
    clima?.celulares(1)
    estado.segue = 0
    cenario.escurecer(1)
    modoFachos = "busca"
    corte(plano.suspense)
    foco.set(0, 1.4, PORTAO_Z)
    cenario.portao(0.06, 1.5, cruda(METAIS[1]))
    plateiaFaz("suspense", 1)
    noTelao("", "", { modo: "suspense" })
    som("coracao")
    depois(2.9, () => som("coracao"))
    const dSuspense = await falar("suspense")
    await pausa(Math.max(3.8, dSuspense + 0.25))
  }
  async function campeoes() {
    // the champions run out to the roar
    estado.fase = "1º"
    clima?.noite(0)
    clima?.celulares(0)
    clima?.flashes(1)
    depois(9, () => clima?.flashes(0.25))
    flash = 1
    cenario.escurecer(0)
    cenario.clarao(cruda(METAIS[1]), 0.6)
    modoFachos = "festa"
    estado.papel = 0.5
    estado.animo = 1
    som("torcida-campeao")
    salva(8, 0.62)
    plateiaFaz("festa", 1)
    chuva(420, 7)
    await entrada(1, { correndo: true })
    estado.animo = 0.9
    chuva(260, 5)
    salva(3, 0.9)
    await pausa(3.6)
    apagarLetreiro()
    mostraNomes.quais = () => false
    estado.papel = 0
    modoFachos = "show"
  }
  async function medalhasTodas() {
    // the medals
    estado.fase = "medalhas"
    estado.segue = 1
    await esperarTodos([mestre, bandeja], 3)
    if (mestre?.v) {
      corte(plano.portaoCheio)
      foco.set(0, 1.2, PORTAO_Z + 1)
      abrirPortao("#ffe3b0", 0.5)
      const dMedalhas = falar("medalhas")
      Object.assign(mestre, { passo: 1.14, x: 0.36, z: PORTAO_Z - 0.7, y: 0, giro: 0, giroQuer: 0, visivel: true, humor: "alegre" })
      if (bandeja?.v) Object.assign(bandeja, { passo: 1.14, x: -0.36, z: PORTAO_Z - 0.35, y: 0, giro: 0, giroQuer: 0, visivel: true })
      levaAlmofada = true
      await pausa(0.5)
      const volta = direita + 0.95
      const rota = (dx, dz) => [{ x: dx > 0.1 ? -0.36 : 0.36, z: PORTAO_Z + 1.4 }, { x: dx > 0.1 ? -0.1 : 0.4, z: -3.4 }, { x: 1.15 + dx * 0.4, z: -2.3 - dx * 0.2 }, { x: volta * 0.66 + dx * 0.5, z: -2.05 - dx * 0.6 }, { x: volta + dx, z: -0.7 }, { x: volta - 0.15 + dx, z: Z_ENTREGA + dz }]
      // the bearer half a step ahead, on the outside of the bend: at the podium they're already past the first medal
      void [bandeja?.v ? irPor(bandeja, rota(0.42, 0.62)) : null, pausa(0.55).then(() => irPor(mestre, rota(-0.02, 0)))]
      plateiaFaz("palmas", 0.8)
      som("palmas-longas")
      acenarAndando(mestre, 1.3, 2.4, "R")
      acenarAndando(mestre, 5.2, 1.8, "L")
      await ateQue(() => mestre.z > -6.4)
      corte(plano.chegada)
      tarefas.add(() => (foco.set(mestre.x, 1.2, mestre.z), estado.fase !== "medalhas" || naAlmofada[ordem[0]].length < degraus[ordem[0]].pessoas.length))
      letreiroDe("Entrega das medalhas", luan ? "Luan" : "Mestre de cerimônia", { classe: "medalhas" })
      depois(2.6, () => mestre.v && (mestre.espia = 0.5))
      depois(3.8, () => (mestre.espia = 0))
      for (const p of todosNoPodio) if (p.ator.v && Math.random() < 0.6) depois(entre(0.5, 2.5), () => aplaudir(p.ator, entre(2, 4)))
      await dMedalhas
      await ateQue(() => mestre.z > -4.3)
      corte(plano.esquina)
      await Promise.race([ateQue(() => mestre.z > Z_ENTREGA - 0.55), pausa(12)])
      fecharPortao()
      apagarLetreiro()
    }
    if (mestre?.v && !degraus[3]) {
      // two steps: the 2nd is past the champions', so the camera walks along with them until they're nearly there
      const x = Math.max(...degraus[ordem[0]].pessoas.map((p) => p.x))
      irPor(mestre, [{ x, z: Z_ENTREGA }])
      if (bandeja?.v) irPor(bandeja, [{ x: x - 0.95, z: Z_ENTREGA + 0.5 }])
      await Promise.race([ateQue(() => mestre.x < x + 0.9), pausa(6)])
      if (!vivo()) return
    }
    for (const n of ordem) {
      if (!mestre?.v) corte(plano.degrau(n), 1)
      if (n === 1) {
        foco.set(0, 1.4, 0)
        const dOuro = falar("ouro")
        plateiaFaz("suspense", 0.7)
        await Promise.race([dOuro, pausa(1.4)])
      }
      await entregar(n)
      if (!vivo()) return
    }
  }
  // ?captura&fase=1º: straight to that part, everything before it as if it had been (trying things out)
  const FASES = ["abertura", "3º", "2º", "suspense", "1º", "medalhas", "final"]
  const primeiraFase = params.has("captura") ? Math.max(0, FASES.indexOf(params.get("fase"))) : 0
  const passou = (fase) => FASES.indexOf(fase) < primeiraFase
  function noDegrau(n) {
    for (const p of degraus[n].pessoas) Object.assign(p.ator, { x: p.x, y: degraus[n].h, z: p.z, giro: 0, giroQuer: 0, visivel: true, livre: true, humor: "sorriso" })
  }
  async function roteiro() {
    estado.fase = "abertura"
    noTelao(titulo, "Pódio")
    corte(plano.abertura)
    modoFachos = "show"
    // the first frames compile everything, behind the dark
    // whoever is on the podium, the front of the stands and whoever gives the medals, then the page's go-ahead
    const primeiros = [...todosNoPodio.map((p) => p.ator), ...torcida.slice(0, 24), luan].filter(Boolean)
    let aqui = 0
    for (const a of primeiros) a.carregou?.then(() => vivo() && aoCarregar(0.35 + (0.65 * ++aqui) / primeiros.length))
    await esperarTodos(primeiros, 12)
    aoCarregar(1)
    await ateQue(liberado)
    await pausa(0.3)
    if (!vivo()) return
    estado.t += 0
    cam.desde = estado.t
    corteEl.classList.remove("on")
    aoMarco("comecou")
    som("fundo")
    som("hino")
    if (primeiraFase) await esperarTodos(todosNoPodio.map((p) => p.ator).concat(mestre, bandeja), 9)
    foco.set(0, 1.3, 1)
    if (!passou("abertura")) {
    depois(2.4, () => plateiaFaz("palmas", 0.55))
    depois(3.1, () => letreiroDe(`Fim ${DO_EVENTO[evento]}`, "Cerimônia do pódio", { classe: "abertura", linha: titulo }))
    await pausa(1.2)
    const dAbertura = await falar("abertura")
    await pausa(Math.max(7.6, dAbertura + 0.4))
    apagarLetreiro()
    }
    for (const n of ordem.filter((x) => x > 1)) {
      if (passou(`${n}º`)) {
        noDegrau(n)
        continue
      }
      estado.fase = `${n}º`
      await entrada(n)
      if (!vivo()) return
      await pausa(3.2)
      apagarLetreiro()
      mostraNomes.quais = () => false
      // a look at the stands between one team and the next
      plateiaFaz("festa", 0.95)
      corte(plano.torcida(n === 3 ? 1 : -1))
      await pausa(1.9)
    }
    if (!passou("suspense")) await suspense()
    if (!vivo()) return
    if (passou("1º")) noDegrau(1)
    else await campeoes()
    if (!vivo()) return
    if (passou("medalhas")) {
      for (const p of todosNoPodio) Object.assign(naAlmofada[p.degrau.n].shift(), { modo: "pescoco", a: p.ator, veste: 1, desde: estado.t })
      for (const a of [mestre, bandeja]) if (a) Object.assign(a, { x: a === mestre ? 0.6 : -0.6, z: Z_ENTREGA + 0.4, visivel: true, giro: Math.PI })
      levaAlmofada = true
    } else await medalhasTodas()
    if (!vivo()) return
    // the end: the cup up, whoever gave the medals to the front of it all, the fireworks
    estado.fase = "final"
    clima?.flashes(1)
    foco.set(0, 1.5, 0)
    estado.animo = 0.6
    plateiaFaz("palmas", 0.9)
    await entregarTaca()
    if (!vivo()) return
    estado.papel = 0.6
    estado.animo = 1
    modoFachos = "festa"
    som("torcida-campeao")
    plateiaFaz("festa", 1)
    chuva(700, 8)
    salva(6, 0.55)
    for (const p of todosNoPodio) if (p !== degraus[1].pessoas[0]) depois(entre(0, 1.2), () => festejar(p.ator, p.degrau.n === 1 ? 3 : 1))
    noTelao(tam === 1 ? "Campeão" : "Campeões", nomesDe(degraus[1]), { cor: METAIS[1] })
    letreiroDe(tam === 1 ? "Campeão" : "Campeões", nomesDe(degraus[1]), { cor: METAIS[1], classe: "campeao", linha: gentesDe(degraus[1]) })
    const dFinal = falar("final")
    await pausa(3.4)
    apagarLetreiro()
    salva(9, 0.36)
    await pausa(0.3)
    corte(plano.ceu)
    await pausa(3.4)
    corte(plano.geralFinal, 3.4)
    await pausa(2.6)
    await dFinal
    await pausa(0.8)
    aoMarco("final")
    mostraNomes.quais = () => true
    estado.acabou = true
    estado.papel = 0.12
    modoFachos = "show"
    // and it lives on: a cheer here and there, the crowd clapping, a firework
    while (vivo()) {
      await pausa(entre(3, 7))
      const p = um(todosNoPodio)
      if (p?.ator.livre) festejar(p.ator)
      const d = Math.random()
      if (d < 0.35) plateiaFaz("festa", entre(0.4, 0.8))
      else if (d < 0.7) plateiaFaz("palmas", entre(0.4, 0.8))
      if (Math.random() < 0.45) salva(1 + Math.floor(Math.random() * 3), 0.5)
    }
  }
  // the end's wide: the podium in the picture's upper two thirds (the tournament's best come in under it)
  // and centred on the picture, the camera's corner being under it by then
  plano.geralFinal = (t) => {
    const dist = 11.4
    const largura = metade * 2 + 2.6 - Math.min(0.7, t * 0.05)
    const fov = Math.max(26, THREE.MathUtils.radToDeg(2 * Math.atan(((largura * L) / 1640 / 2 / dist) * (A / L))))
    const k = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * dist
    const x = Math.sin(t * 0.09) * 0.9
    return { pos: [x, 2.7, dist], alvo: [((CENTRO_X - 1010) / A) * 2 * k + x * 0.1, 1.15 - 0.3 * k, -0.3], fov }
  }

  requestAnimationFrame(quadro)
  roteiro().catch((e) => console.warn("pódio", e))

  const api = {
    get fase() {
      return estado.fase
    },
    get quadros() {
      return estado.quadros
    },
    // for trying a shot out: scripts/podio/foto.mjs
    ...(params.has("captura") ? { cena, camera, plano, corte, estado, degraus, cenario, desenho, mestre, bandeja, publico, THREE, atores, custo: () => `${custo.toFixed(1)} ms, ${desenho.renderer.info.render.triangles} tri` } : {}),
    descartar() {
      estado.vivo = false
      agenda.length = 0
      tarefas.clear()
      for (const a of atores) a.v?.descartar()
      for (const t of texturas) t.dispose()
      cenario.descartar()
      clima?.descartar()
      desenho.descartar(true)
      for (const e of [tela, rotulos, letreiro, clarao, corteEl]) e.remove()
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
