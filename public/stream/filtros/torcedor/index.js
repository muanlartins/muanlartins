// Torcedor: Luan wearing a viewer's 3D character as a mascot's head (2026-12-05; Luan: "um filtro genérico em que eu
// possa escolher o viewer, e aplicar o personagem 3D dele como filtro pra mim"). Any login: whoever elenco.js's
// `exibido` draws for them (since 2026-12-10, as the keyboard's: a character of their own, their creator's recipe or
// their plain default; until then the editor's fan), in December with Santa's hat (vivo.js's `chapeu`).
//
// - Their character (torcedor3d/vivo.js, the same as every 3D scene's) with everything under its neck cut away
//   (`cortar`, arms too), its eyes' level a little over his face's centre, a little bigger than his head so it covers
//   it, turning, nodding and tilting with his face tracker's transform; his own head round it, down to the chin, is
//   painted over with what's behind him (the engine's `apagaCabelo`, as under the cars).
// - Its face plays his: the mouth opens as he talks, the eyes close as he blinks, it smiles as he smiles (read off his
//   face's points against his own resting face, learnt as it goes; personagem.js's expressions, "+fala" the talking).
// - A creator's character's shirt colour painted on his torso (camisa.js, the dock's "Camisa do torcedor", on), his
//   face and hands back over it; a made-to-measure character has none.
// - His hands drawn back over the head too, so a hand in front of his face stays in front.
//
// Who: the Filtros dock's pick (opcoes.torcedor): a login, drawn as `exibido` draws them, or `p:<id>`, one of the
// ready-made characters of any universe (torcedor3d/famosos.js, as the creator lists them; Luan, 2026-12-11); no
// channel points reward (Luan, 2026-12-05). Switching, the head shrinks off and the next one pops on. ?quem=<login or
// p:id> starts with one (tests), ?perfil= another profile API (one
// that lets this page's origin read it), ?torcedor-tam= the head's size (cm from the character's neck to its eyes, 10)
// ?torcedor-centro=x,y,z where its eyes' level sits on his head (cm, from his face's centre; 0,1.5,-6) and
// ?torcedor-corte= how far under its neck it's cut (a part of its neck-to-eyes, 0.3).

import * as THREE from "three"
import { luzes } from "../../torcedor3d/boneco.js"
import { exibido } from "../../torcedor3d/elenco.js"
import { idDoPersonagem, refDoPersonagem } from "../../torcedor3d/famosos.js"
import { carregarKit } from "../../torcedor3d/kit.js"
import { natal as dezembro } from "../../torcedor3d/vestir.js"
import { criarVivo } from "../../torcedor3d/vivo.js"
import { criarCamisa } from "./camisa.js"

export const filtros = [
  {
    id: "torcedor",
    nome: "Torcedor",
    jogo: "Efeitos",
    desenho: "torcedor",
    // The dock shows a box for whom (opcoes.torcedor): a login or a ready-made character, typed with suggestions.
    torcedor: true,
    opcoes: [
      ["camisa", "Camisa do torcedor", true],
      ["apagar", "Apagar meu cabelo", true],
    ],
  },
]

// The profile API through the filters' own server (scripts/servidor_filtros.py): the API answers browsers on the
// site's origins only.
const PERFIL = "/perfil"
// his face (lerRosto's) → the character's expression (personagem.js's EXPR)
const EXPRESSAO = { normal: "neutro", pisca: "piscar", alegre: "sorriso" }
const expressao = (face) => { const [f, fala] = face.split("+"); return `${EXPRESSAO[f] ?? "neutro"}${fala ? "+fala" : ""}` }
// a login as Twitch has them, or a ready-made character as famosos.js names it ("p:<id>")
const limpar = (valor) => {
  const t = String(valor || "").trim()
  if (idDoPersonagem(t)) return t
  return t.replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 25)
}
// (dt and tau in seconds, as the engine hands them.)
const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

export async function criar(m) {
  const API = m.q.get("perfil") || PERFIL
  const TAM = Number(m.q.get("torcedor-tam") || 10)
  const CENTRO = (m.q.get("torcedor-centro") || "0,1.5,-6").split(",").map(Number)
  // how far under the neck's bone it's cut, as a part of the neck-to-eyes: 0.6 until 2026-12-11, when the creator's
  // chibi heads, bigger, left a bib of their top under the chin; 0.3 keeps the collar's rim over the painted shirt
  const CORTE = Number(m.q.get("torcedor-corte") ?? 0.3)
  const natal = m.q.has("natal") ? m.q.get("natal") !== "0" : dezembro()

  const cena = new THREE.Scene()
  luzes(cena)
  const camisa = criarCamisa(m)

  const st = {
    on: false,
    opts: { camisa: true, apagar: true },
    doca: limpar(m.q.get("quem")),
    atual: null, // { alvo (a login or p:<id>), grupo, vivo, k, queixo, amt, face, camisa }
    saindo: [],
    pedido: null, // the login or character being loaded
    falhou: null, // { alvo, em }: the last pick that didn't load
    erro: "",
    camisaAmt: 0,
    rosto: { olhoBase: 0.28, sorrisoBase: 0, fala: false, pisca: false, alegre: false, abre: 0, face: "normal" },
  }
  const aparencias = new Map() // login → aparencia (null: they never saved one)

  async function aparenciaDe(login) {
    if (aparencias.has(login)) return aparencias.get(login)
    const r = await fetch(`${API}/torcedores?logins=${encodeURIComponent(login)}`, { signal: AbortSignal.timeout(6000) })
    if (!r.ok) throw new Error(`perfil ${r.status}`)
    const a = (await r.json())[login] ?? null
    aparencias.set(login, a)
    return a
  }


  // Whom to draw for a pick: a ready-made character's recipe, or the login's character as every screen draws it.
  async function refDe(alvo) {
    if (idDoPersonagem(alvo)) {
      const kit = await carregarKit()
      const ref = refDoPersonagem(alvo, kit.catalogo)
      if (!ref) throw new Error(`personagem ${alvo.slice(2)} não está no kit`)
      return ref
    }
    let a = null
    try {
      a = await aparenciaDe(alvo)
    } catch (e) {
      // Without the profile API, the character their login draws.
      st.erro = `perfil: ${e?.message || e}`
      m.fail("torcedor", st.erro)
    }
    return exibido(a, alvo)
  }

  // A pick that failed waits 15 s before it's tried again (atualizar asks every frame).
  function falhou(alvo) {
    st.pedido = null
    st.falhou = { alvo, em: performance.now() }
  }
  const esperando = (alvo) => st.falhou?.alvo === alvo && performance.now() - st.falhou.em < 15000

  async function carregar(alvo) {
    st.pedido = alvo
    st.erro = ""
    let ref = null
    try {
      ref = await refDe(alvo)
    } catch (e) {
      if (st.pedido === alvo) {
        st.erro = String(e?.message || e)
        m.fail("torcedor", st.erro)
        falhou(alvo)
      }
      return
    }
    if (st.pedido !== alvo) return
    // in metres (escala 1), no outline shell (it would show under the cut): the toon's own lines draw it
    const vivo = criarVivo(ref, { escala: 1, chapeu: natal ? "gorro" : null, contorno: 0 })
    if (!(await vivo.pronto) || st.pedido !== alvo) {
      vivo.descartar()
      if (st.pedido === alvo) {
        st.erro = "personagem não carregou"
        m.fail("torcedor", st.erro)
        falhou(alvo)
      }
      return
    }
    vivo.acao("parado")
    vivo.atualizar(0)
    // its eyes' level inside the head (between the eyes, as deep as the head's bone) goes on the anchor; the neck
    // to the eyes, its size
    vivo.raiz.updateMatrixWorld(true)
    const osso = (n) => vivo.raiz.getObjectByName(n)?.getWorldPosition(new THREE.Vector3())
    const cabeca = osso("J_Bip_C_Head"), pescoco = osso("J_Bip_C_Neck")
    const olhos = [osso("J_Adj_L_FaceEye"), osso("J_Adj_R_FaceEye")]
    if (!cabeca || !pescoco || olhos.some((o) => !o)) {
      vivo.descartar()
      st.erro = "personagem sem ossos da cabeça"
      m.fail("torcedor", st.erro)
      falhou(alvo)
      return
    }
    const olhoY = (olhos[0].y + olhos[1].y) / 2
    const ancora = new THREE.Vector3(cabeca.x, olhoY, cabeca.z)
    const ajuste = new THREE.Group()
    ajuste.position.copy(ancora).multiplyScalar(-1)
    ajuste.add(vivo.raiz)
    const grupo = new THREE.Group()
    grupo.matrixAutoUpdate = false
    grupo.add(ajuste)
    grupo.visible = false
    cena.add(grupo)
    // the cut a little under the neck's bone, so its neck fills his down into the shirt's collar (his head is painted
    // over down to his chin) and its shoulders stay out
    const queixo = new THREE.Vector3(cabeca.x, pescoco.y - (olhoY - pescoco.y) * CORTE, cabeca.z).sub(ancora)
    // a creator's character's shirt, as its colour (a made-to-measure one has no map of it)
    const cor = vivo.receita?.pecas?.cima?.cores?.[0]
    let tex = null
    if (cor) {
      const c = document.createElement("canvas")
      c.width = c.height = 8
      const g = c.getContext("2d")
      g.fillStyle = cor
      g.fillRect(0, 0, 8, 8)
      tex = new THREE.CanvasTexture(c)
      tex.colorSpace = THREE.SRGBColorSpace
    }
    if (st.atual) st.saindo.push(st.atual)
    st.atual = { alvo, grupo, vivo, k: TAM / Math.max(1e-3, olhoY - pescoco.y), queixo, amt: 0, face: "normal", camisa: tex }
    vivo.emocao("neutro")
    camisa.vestir(tex, null)
    st.camisaAmt = 0
    st.pedido = null
  }

  function soltar(x) {
    cena.remove(x.grupo)
    x.vivo.descartar?.()
    x.camisa?.dispose?.()
  }

  // ---------- his face, read off the tracker's points ----------
  const P = (i) => m.faceLm[i]
  function dist(i, j, asp) {
    const a = P(i), b = P(j)
    return Math.hypot((a.x - b.x) * asp, a.y - b.y)
  }
  function lerRosto(dt) {
    const r = st.rosto
    if (!m.faceLm || !m.headSeen) return r.face
    const asp = (m.video?.videoWidth || 16) / (m.video?.videoHeight || 9)
    const altura = dist(10, 152, asp) || 1
    const largura = dist(234, 454, asp) || 1
    // The mouth: the inner lips apart, as a part of the face's height.
    const abre = dist(13, 14, asp) / altura
    r.abre = abre
    r.fala = r.fala ? abre > 0.028 : abre > 0.042
    // The eyes: lid to lid over corner to corner, against his own open eyes (learnt while they're open).
    const olho = (dist(159, 145, asp) / (dist(33, 133, asp) || 1) + dist(386, 374, asp) / (dist(362, 263, asp) || 1)) / 2
    if (olho > r.olhoBase * 0.7) r.olhoBase = aprox(r.olhoBase, olho, dt, 3)
    r.olho = olho
    r.pisca = r.pisca ? olho < r.olhoBase * 0.62 : olho < r.olhoBase * 0.48
    // The smile: the mouth's corners apart over the face's width, against his resting mouth: the narrowest it has been
    // lately (it follows a narrower mouth within a second and a wider one only over a minute, so a long smile or a
    // talk doesn't become the rest). Talking widens it too, so it takes more then.
    const sorriso = dist(61, 291, asp) / largura
    r.sorriso = sorriso
    if (!r.sorrisoBase) r.sorrisoBase = sorriso
    r.sorrisoBase = aprox(r.sorrisoBase, sorriso, dt, sorriso < r.sorrisoBase ? 0.8 : 60)
    const q = sorriso / r.sorrisoBase
    r.alegre = r.alegre ? q > 1.08 : q > (r.fala ? 1.2 : 1.13)
    r.face = `${r.pisca ? "pisca" : r.alegre ? "alegre" : "normal"}${r.fala ? "+fala" : ""}`
    return r.face
  }

  const local = new THREE.Matrix4()
  const escala = new THREE.Vector3()
  const centro = new THREE.Vector3(...CENTRO)
  const semGiro = new THREE.Quaternion()
  const plano = new THREE.Plane()
  const cima = new THREE.Vector3(), ponto = new THREE.Vector3()
  function colocar(x) {
    const cab = m.cabeca
    x.grupo.visible = !!cab && x.amt > 0.001
    if (!x.grupo.visible) return
    const k = x.k * Math.max(0.001, m.easeOutBack(Math.min(1, x.amt)))
    local.compose(centro, semGiro, escala.set(k, k, k))
    x.grupo.matrix.multiplyMatrices(cab, local)
    x.grupo.matrixWorldNeedsUpdate = true
    // under the chin cut away, across the head's own up
    cima.set(0, 1, 0).transformDirection(x.grupo.matrix)
    ponto.copy(x.queixo).applyMatrix4(x.grupo.matrix)
    x.vivo.cortar(plano.setFromNormalAndCoplanarPoint(cima, ponto), { bracos: false })
  }

  return {
    gorro: false,
    ligar() {
      if (st.on) return
      st.on = true
      st.camisaAmt = 0
    },
    desligar() {
      st.on = false
      for (const x of [st.atual, ...st.saindo]) if (x) soltar(x)
      st.atual = null
      st.saindo = []
      st.pedido = null
      camisa.colocar(0)
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
      if (typeof o.torcedor === "string") st.doca = limpar(o.torcedor)
    },
    // His face and hands back over the shirt (and the hands over the head), and the keep the erasing needs.
    get porCima() {
      return true
    },
    get apagaCabelo() {
      return st.opts.apagar ? Math.min(1, st.atual?.amt ?? 0) : 0
    },
    // The shoulders for the shirt at the engine's ~15 a second (they ride his head between answers), as the Papai
    // Noel's coat: every frame kept the body's tracker running flat out.
    quer: () => ({ rosto: true, maos: true, corpo: true, tronco: !!st.opts.camisa, ombros: !!st.opts.camisa }),
    atualizar(now, dt) {
      if (!st.on) return
      const alvo = st.doca
      // A new person: load them (the one on stays until they're ready, then shrinks off).
      if (alvo && st.atual?.alvo !== alvo && st.pedido !== alvo && !esperando(alvo)) carregar(alvo)
      if (!alvo && st.atual) {
        st.saindo.push(st.atual)
        st.atual = null
      }
      const x = st.atual
      if (x) {
        // Pops on once the one before is gone, or at once.
        if (!st.saindo.length) x.amt = Math.min(1, x.amt + dt / 0.45)
        const face = lerRosto(dt)
        if (face !== x.face) x.vivo.emocao(expressao((x.face = face)))
        colocar(x)
      }
      for (const s of st.saindo) {
        s.amt -= dt / 0.22
        colocar(s)
      }
      for (const s of st.saindo.filter((s) => s.amt <= 0)) soltar(s)
      st.saindo = st.saindo.filter((s) => s.amt > 0)
      // The shirt comes on with the head, from the neck down.
      const vestida = st.opts.camisa && x && x.amt > 0.5
      st.camisaAmt = vestida ? Math.min(1, st.camisaAmt + dt / 0.7) : Math.max(0, st.camisaAmt - dt / 0.2)
      camisa.colocar(st.camisaAmt)
    },
    desenhar(fase, R) {
      if (fase === "atras") {
        if (st.camisaAmt > 0 && m.faceLm) {
          R.renderer.render(camisa.mesh, R.ortho)
          R.maosPorCima()
        }
        return
      }
      if (fase !== "segurado") return
      if (!m.cabeca || !(st.atual?.grupo.visible || st.saindo.some((s) => s.grupo.visible))) return
      R.renderer.clearDepth()
      R.renderer.render(cena, R.headCam)
      R.maosPorCima()
    },
    hud: () =>
      `torcedor ${st.atual?.alvo || "—"}${st.pedido ? ` (carregando ${st.pedido})` : ""} · rosto ${st.rosto.face} (boca ${st.rosto.abre.toFixed(3)}) · camisa ${st.camisaAmt.toFixed(2)}${st.erro ? ` · ${st.erro}` : ""}`,
    get estado() {
      const r = st.rosto
      return { torcedor: { alvo: st.atual?.alvo || null, amt: st.atual?.amt ?? 0, face: r.face, camisa: st.camisaAmt, carregando: st.pedido, medidas: { boca: r.abre, olho: r.olho, olhoBase: r.olhoBase, sorriso: r.sorriso, sorrisoBase: r.sorrisoBase } } }
    },
  }
}
