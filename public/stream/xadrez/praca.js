// The square's side of the Xadrez scene (xadrez.html): the set, the two at the table, whoever is at the live standing
// round them, and the cameras. The page tells it the game (`seguir`), which shot is on (`ir`) and when it's drawn at all
// (`visivel`: while the flat board fills the screen only the position is kept, and the GPU rests).
import * as THREE from "three"
import { criarVivo } from "../torcedor3d/vivo.js"
import { criarDesenho } from "../torcedor3d/personagem.js"
import { ehReceita, exibido, receitaPadraoDe } from "../torcedor3d/elenco.js"
import { torcedorDe } from "../torcedor3d/antigo.js"
import { corDoTime, vestir } from "../torcedor3d/vestir.js"
import { criarPlateia } from "../plateia3d.js"
import { LUZ, montarPraca, sombra } from "./cenario.js"
import { criarClima } from "./clima.js"
import { montarPecas } from "./pecas3d.js"
import { criarJogador } from "./jogador.js"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const suave = (k) => k * k * k * (k * (k * 6 - 15) + 10)
const [W, H] = [1920, 1080]
const ESCALA_J = 1.72 // the two at the table, before evening out their builds (sentar)
const OMBRO = 0.355 // from the hips to the shoulders, in metres: what decides who reaches what
const RODA = 0.84 // the circle, closer than the marks: the table is smaller than the square was laid out for
const ESCALA_P = 1.55 // the circle

export async function criarPraca({ tela, api, carregamento, segurar, sons = {} }) {
  const desenho = criarDesenho(tela, { hdr: true })
  const acender = segurar(desenho.renderer)
  desenho.renderer.setPixelRatio(1)
  desenho.renderer.setSize(W, H, false)
  const cena = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(34, W / H, 0.12, 180)
  carregamento.passo("Montando a praça", 0.15)
  const praca = await montarPraca()
  cena.add(praca.grupo)
  const mMesa = praca.marcas.find((m) => m.tipo === "mesa")
  const cadeiras = praca.marcas.filter((m) => m.tipo === "jogador").sort((a, b) => a.x - b.x)
  const pecas = await montarPecas(mMesa)
  cena.add(pecas.grupo)
  pecas.montar("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR", "w") // set up, waiting for a game
  const mesa = { y: mMesa.y - 0.004, x: mMesa.meia_x, z: mMesa.meia_z, grosso: mMesa.espessura }
  const clima = criarClima(desenho, W, H)
  carregamento.passo("Arrumando as peças", 0.4)

  // ---------- the people ----------
  const looks = new Map()
  async function verLooks(logins) {
    const faltam = [...new Set(logins)].filter((l) => l && !looks.has(l)).slice(0, 25)
    if (!faltam.length) return
    const r = await fetch(`${api}/torcedores?logins=${faltam.join(",")}`, { signal: AbortSignal.timeout(6000) }).then((x) => (x.ok ? x.json() : null), () => null)
    if (r) for (const l of faltam) looks.set(l, r[l] ?? null)
  }
  function vivo(quem, escala, contorno = 0) {
    const ap = looks.get(quem.login) ?? null
    const visto = quem.login ? vestir(torcedorDe(ap, quem.login), { natal: false }) : null
    const ref = quem.login ? exibido(ap, quem.login) : receitaPadraoDe(quem.semente)
    const b = criarVivo(ref, { escala, cor: !visto ? "" : ehReceita(ref) ? corDoTime(visto) : visto.cor, contorno })
    b.raiz.visible = false
    cena.add(b.raiz)
    return b
  }
  const jogadores = { e: null, d: null }
  async function sentar(lado, quem) {
    const chave = quem.login || quem.semente
    if (jogadores[lado]?.chave === chave) return
    if (quem.login) await verLooks([quem.login])
    const m = cadeiras[lado === "e" ? 0 : 1]
    const b = vivo(quem, ESCALA_J)
    const ok = await b.pronto
    if (!ok) return b.descartar()
    b.acao("sentado_quieto", { transicao: 0 })
    b.atualizar(0)
    b.raiz.updateMatrixWorld(true)
    const alturaDe = (n) => b.raiz.getObjectByName(n).getWorldPosition(V()).y
    b.raiz.scale.setScalar(Math.min(1.14, Math.max(0.97, OMBRO / (alturaDe("J_Bip_R_UpperArm") - alturaDe("J_Bip_C_Hips")))))
    const velho = jogadores[lado]
    const s = lado === "e" ? -1 : 1
    const j = criarJogador({ b, assento: m.assento, s, pecas, mesa, aoPousar: sons.peca, aoBater: sons.relogio })
    velho?.acabar()
    velho?.b.descartar()
    b.raiz.visible = true
    j.chave = chave
    jogadores[lado] = j
    if (jogadores.e && jogadores.d) { jogadores.e.outro = jogadores.d; jogadores.d.outro = jogadores.e }
    carregamento.chegou(quem.nome ?? quem.login)
  }
  const plateia = criarPlateia({ cena, escala: ESCALA_P })
  plateia.olharPara(V(0, 0.9, 0))
  const lugares = praca.marcas.filter((m) => m.tipo === "plateia").sort((a, b) => a.fila - b.fila || Math.abs(a.x) - Math.abs(b.x))
  const naRoda = new Map() // login → { f, sombra }
  let chegando = Promise.resolve()
  function chamar(logins) {
    chegando = chegando.then(async () => {
      const novos = [...new Set(logins)].filter((l) => l && !naRoda.has(l) && l !== jogadores.d?.chave && l !== jogadores.e?.chave)
      if (!novos.length) return
      await verLooks(novos)
      for (const login of novos) {
        const L = lugares.find((x) => ![...naRoda.values()].some((n) => n.L === x))
        if (!L) return
        const reg = { L, f: null }
        naRoda.set(login, reg)
        const b = vivo({ login }, ESCALA_P)
        if (!(await b.pronto)) { b.descartar(); naRoda.delete(login); continue }
        b.acao(b.tem("em_pe") ? "em_pe" : "parado", { transicao: 0 })
        b.atualizar(0)
        b.raiz.updateMatrixWorld(true)
        const cx = new THREE.Box3().setFromObject(b.raiz, true)
        const quadril = b.raiz.getWorldPosition(V()).y - cx.min.y
        b.raiz.visible = true
        const jx = Math.sin(L.x * 91.7 + L.z * 37.1)
        const lugar = { x: L.x * RODA + jx * 0.06, y: 0, z: L.z * RODA + Math.cos(L.x * 53) * 0.07, giro: L.giro + jx * 0.12, fila: 0 }
        reg.f = plateia.adicionar({ boneco: b, quadril, pronto: true }, lugar)
        const so = sombra(0.24, 1.5, 0.4)
        so.position.set(lugar.x, 0.004, lugar.z)
        cena.add(so)
        reg.sombra = so
        carregamento.chegou(login)
      }
    }).catch((e) => console.warn("roda", e))
    return chegando
  }

  // ---------- the cameras ----------
  const PLANOS = {
    cima: () => ({ de: V(0.02, 1.62, 0.92), para: V(0, mMesa.y - 0.015, 0.03), fov: 30, abre: 0 }),
    mesa: () => ({ de: V(0.36, 1.36, 1.5), para: V(0, mMesa.y + 0.14, -0.02), fov: 36, abre: 0.5, anda: V(-0.36, 0.04, 0.06) }),
    praca: () => ({ de: V(0.3, 1.5, 3.0), para: V(0, 0.86, -0.2), fov: 31, abre: 0.12, anda: V(-0.5, 0.03, -0.35) }),
    // from over the board, level with the face of whoever is thinking, which fills the frame over the names
    rosto: () => {
      const s = quemPensa() === "e" ? -1 : 1
      return { de: V(-s * 0.3, 1.0, 0.72), para: V(s * 0.5, 1.0, -0.02), fov: 36, abre: 0.9, anda: V(s * 0.14, 0, -0.04), cabeca: s }
    },
  }
  let plano = PLANOS.praca(), nome = "praca", desde = 0, viagem = null, relogio = 0
  const cam = { de: plano.de.clone(), para: plano.para.clone(), fov: plano.fov, abre: plano.abre }
  function ir(qual, seg = 1.6) {
    nome = qual
    plano = PLANOS[qual]()
    desde = relogio
    viagem = seg > 0 ? { de: cam.de.clone(), para: cam.para.clone(), fov: cam.fov, abre: cam.abre, t: 0, seg } : null
  }
  const olho = V()
  function filmar(dt) {
    const k = Math.min(1, (relogio - desde) / 14)
    const de = plano.de.clone(), para = plano.para.clone()
    if (plano.anda) de.addScaledVector(plano.anda, k * (2 - k))
    de.x += Math.sin(relogio * 0.37) * 0.008
    de.y += Math.sin(relogio * 0.51) * 0.006
    // the face shot follows the head, slowly
    const quem = plano.cabeca && jogadores[plano.cabeca < 0 ? "e" : "d"]?.cabeca(olho)
    if (quem) {
      plano.segue = plano.segue ? plano.segue.lerp(olho, 1 - Math.exp(-dt * 2)) : olho.clone()
      para.set(plano.segue.x, plano.segue.y - 0.02, plano.segue.z)
      de.y = Math.max(0.98, plano.segue.y - 0.16) + (de.y - plano.de.y)
    }
    let q = 1
    if (viagem) {
      viagem.t += dt
      q = suave(Math.min(1, viagem.t / viagem.seg))
    }
    const v = viagem ?? plano
    cam.de.copy(v.de).lerp(de, viagem ? q : 1)
    if (!viagem) cam.de.copy(de)
    cam.para.copy(v.para).lerp(para, q)
    cam.fov = v.fov + (plano.fov - v.fov) * q
    cam.abre = v.abre + (plano.abre - v.abre) * q
    if (viagem && viagem.t >= viagem.seg) viagem = null
    camera.position.copy(cam.de)
    camera.lookAt(cam.para)
    camera.fov = cam.fov
    camera.updateProjectionMatrix()
  }

  // ---------- the game ----------
  let estado = null, chave = "", feitos = 0, pendente = null, acabou = false
  const ladoDe = (cor) => (cor === estado?.minhaCor ? "e" : "d")
  const quemPensa = () => (estado ? ladoDe(estado.vez) : "e")
  const soltarTudo = () => {
    for (const j of Object.values(jogadores)) j?.acabar()
    if (pendente) { pecas.pegar(pendente)?.soltar(); pendente = null }
  }
  function naMao(l, dur) {
    const j = jogadores[ladoDe(l.cor)]
    const p = pecas.pegar(l)
    if (!p) return refazer()
    j ? j.mover(p, dur) : p.soltar()
  }
  function refazer() {
    pendente = null
    for (const j of Object.values(jogadores)) j?.acabar()
    pecas.montar(estado.fen, estado.minhaCor, estado.lances.filter((l) => l.captura))
  }
  /** The bridge's game. `pela_mao`: its last move is carried by hand, `espera` seconds from now (a camera on its way). */
  let esperar = 0
  function seguir(novo, { pelaMao = true, espera = 0 } = {}) {
    estado = novo
    if (!novo.fen) return
    const k = `${novo.partida}|${novo.inicioFen}|${novo.minhaCor}`
    const novos = novo.lances.length - feitos
    if (k !== chave || novos < 0 || novos > 4) {
      chave = k
      refazer()
    } else if (novos) {
      soltarTudo()
      const lista = novo.lances.slice(feitos)
      for (const l of lista.slice(0, -1)) pecas.pegar(l)?.soltar() ?? refazer()
      const l = lista.at(-1)
      if (!pelaMao) pecas.pegar(l)?.soltar() ?? refazer()
      else if (espera) { pendente = l; esperar = espera }
      else naMao(l, duracao())
      sentir(l)
    }
    feitos = novo.lances.length
    for (const c of ["w", "b"]) jogadores[ladoDe(c)]?.vez(novo.fase === "jogando" && novo.vez === c)
    if (novo.fase === "fim" && !acabou) terminar()
    acabou = novo.fase === "fim"
  }
  let ultimoLance = 0
  function duracao() {
    // as fast as the game is going
    const desdeO = relogio - ultimoLance
    ultimoLance = relogio
    return Math.min(1.5, Math.max(0.6, desdeO * 0.8))
  }
  const VALE = { p: 1, n: 3, b: 3, r: 5, q: 9 }
  function sentir(l) {
    const quem = jogadores[ladoDe(l.cor)], outro = jogadores[ladoDe(l.cor === "w" ? "b" : "w")]
    const vale = VALE[l.captura] ?? 0
    const atraso = pendente ? esperar * 1000 + 900 : 700
    setTimeout(() => {
      if (vale >= 5 || estado.xeque) {
        outro?.sentir("surpresa", 2.5)
        quem?.sentir("sorriso", 3)
        plateia.evento(null, vale >= 9 ? 1 : 0.7, vale >= 9 ? "festa" : "palmas")
        sons.reacao?.(vale >= 9 ? "susto" : "oh")
      } else if (vale) plateia.evento(null, 0.35, "suspense")
    }, atraso)
  }
  function terminar() {
    const v = estado.resultado?.vencedor
    setTimeout(() => {
      if (v) {
        jogadores[ladoDe(v)]?.festejar(6)
        jogadores[ladoDe(v === "w" ? "b" : "w")]?.sentir("triste", 9)
      }
      plateia.evento(null, 1, "festa")
      sons.reacao?.("aplauso")
    }, pendente ? esperar * 1000 + 1200 : 900)
  }

  // ---------- each frame ----------
  let visivel = true, antes = performance.now(), noite = 0, noiteAlvo = 0, suspense = 0
  const projetar = (v) => { v.project(camera); return { x: (v.x + 1) * W * 0.5, y: (1 - v.y) * H * 0.5, atras: v.z > 1 } }
  function quadro(agora, ar) {
    const dt = Math.min(0.05, (agora - antes) / 1000)
    antes = agora
    if (!ar || !visivel) return false
    relogio += dt
    LUZ.uT.value = relogio
    noite += (noiteAlvo - noite) * (1 - Math.exp(-dt * 1.2))
    LUZ.uNoite.value = Math.abs(noite - noiteAlvo) < 0.002 ? noiteAlvo : noite
    if (pendente && (esperar -= dt) <= 0) { const l = pendente; pendente = null; naMao(l, 1.35) }
    for (const j of Object.values(jogadores)) j?.atualizar(dt)
    // a long think holds the circle too
    const pensa = jogadores[quemPensa()]?.pensando ?? 0
    if (pensa > 12 && relogio - suspense > 9) { suspense = relogio; plateia.evento(null, 0.5, "suspense") }
    filmar(dt)
    plateia.enquadrar(camera, H)
    plateia.atualizar(relogio, dt)
    const foco = camera.position.distanceTo(nome === "praca" ? V(0, 1, -0.3) : cam.para)
    clima.desenhar(cena, camera, relogio, { foco, abre: cam.abre })
    return true
  }
  const passo = (agora) => quadro(agora, true)

  return {
    mesa: { x: mesa.x, z: mesa.z, topo: mesa.y, baixo: mesa.y - mesa.grosso, bancoX: Math.abs(cadeiras[0].x), bancoR: cadeiras[0].raio, bancoY: cadeiras[0].assento },
    sentar, chamar, seguir, ir, quadro, passo, projetar, plateia, jogadores, naRoda, camera, cena, pecas,
    marcar: pecas.marcar,
    aquecer: () => acender([cena, camera]),
    noite(sim, ja = false) { noiteAlvo = sim ? 1 : 0; if (ja) noite = noiteAlvo },
    get plano() { return nome },
    get visivel() { return visivel },
    set visivel(sim) { if (!sim) soltarTudo(); visivel = sim },
    get info() { return desenho.renderer.info },
    /** One picture from anywhere, for the tests. */
    fotografar(de, para, fov) { camera.position.copy(de); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(para); clima.desenhar(cena, camera, relogio, { foco: de.distanceTo(para), abre: 0 }) },
    reagir(tipo) { plateia.evento(null, 1, tipo) },
    cabeca(login, v) { const f = naRoda.get(login)?.f; return f ? f.p.boneco.osso("cabeca", v) : Object.values(jogadores).find((j) => j?.chave === login)?.cabeca(v) ?? null },
  }
}
