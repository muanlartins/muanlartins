// Torcedor: Luan wearing a viewer's 3D fan as a mascot's head (2026-12-05; Luan: "um filtro genérico em que eu possa
// escolher o viewer, e aplicar o personagem 3D dele como filtro pra mim"). Any login: the fan they saved on /perfil,
// or the one their login draws when they never did (the stand's), in December with Santa's hat (vestir.js).
//
// - Their head (torcedor3d/boneco.js, the same model as the stand's) in place of his, a little bigger than his so it
//   covers it, turning, nodding and tilting with his face tracker's transform; his own head round it, down to the chin,
//   is painted over with what's behind him (the engine's `apagaCabelo`, as under the cars).
// - Its face plays his: the mouth opens as he talks, the eyes close as he blinks, it smiles as he smiles (read off his
//   face's points against his own resting face, learnt as it goes); boneco.js's faces, each drawn once and kept.
// - Their shirt painted on his torso (camisa.js, the dock's "Camisa do torcedor", on), his face and hands back over it.
// - His hands drawn back over the head too, so a hand in front of his face stays in front.
//
// Who: the Filtros dock's login (opcoes.torcedor), or a viewer's channel points ("Luan vira você", the Efeitos dock):
// a visit { filtro: "torcedor", acao: "vira", login, ate } puts that viewer's head on until `ate`, then the dock's
// choice comes back. Switching people, the head shrinks off and the next one pops on. ?quem=<login> starts with one
// (tests), ?perfil= another profile API (one that lets this page's origin read it), ?torcedor-tam= the head's size (cm per fan unit, 13.5) and
// ?torcedor-centro=x,y,z its centre on his head (cm, from his face's centre; 0,0.6,-7.5).

import * as THREE from "three"
import { criarBoneco, luzes, pintarCamisa } from "../../torcedor3d/boneco.js"
import { torcedorDe } from "../../torcedor3d/antigo.js"
import { natal as dezembro, vestir } from "../../torcedor3d/vestir.js"
import { criarCamisa } from "./camisa.js"

export const filtros = [
  {
    id: "torcedor",
    nome: "Torcedor",
    jogo: "Efeitos",
    desenho: "torcedor",
    // The dock shows a box for the login (opcoes.torcedor) and the latest picked.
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
const FACES = ["normal", "pisca", "alegre", "normal+fala", "pisca+fala", "alegre+fala"]
const limpar = (login) => String(login || "").trim().replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 25)
// (dt and tau in seconds, as the engine hands them.)
const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

export async function criar(m) {
  const API = m.q.get("perfil") || PERFIL
  const K = Number(m.q.get("torcedor-tam") || 13.5)
  const CENTRO = (m.q.get("torcedor-centro") || "0,0.6,-7.5").split(",").map(Number)
  const natal = m.q.has("natal") ? m.q.get("natal") !== "0" : dezembro()

  const cena = new THREE.Scene()
  luzes(cena)
  const camisa = criarCamisa(m)

  const st = {
    on: false,
    opts: { camisa: true, apagar: true },
    doca: limpar(m.q.get("quem")),
    visita: null, // { login, ate }
    atual: null, // { login, grupo, boneco, amt, rostos, face, camisa, golaC }
    saindo: [],
    pedido: null, // the login being loaded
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

  /** Who should be on: the visit's viewer while it lasts, else the dock's (nobody while a visit waits for its viewer). */
  const quem = () => (st.visita && Date.now() < st.visita.ate ? st.visita.login : m.deVisita ? "" : st.doca)

  async function carregar(login) {
    st.pedido = login
    st.erro = ""
    let a = null
    try {
      a = await aparenciaDe(login)
    } catch (e) {
      // Without the profile API, the fan their login draws.
      st.erro = `perfil: ${e?.message || e}`
      m.fail("torcedor", st.erro)
    }
    if (st.pedido !== login) return
    const look = vestir(torcedorDe(a, login), { natal })
    const boneco = criarBoneco(look, { qualidade: 1, traco: 0.04 })
    boneco.pose("parado")
    // Only the head: off the bust, its own tilt undone (it follows his).
    const cab = boneco.cabeca
    boneco.raiz.remove(cab)
    cab.rotation.set(0, 0, 0)
    const grupo = new THREE.Group()
    grupo.matrixAutoUpdate = false
    grupo.add(cab)
    grupo.visible = false
    cena.add(grupo)
    let tex = null
    try {
      tex = pintarCamisa(look, 1)
    } catch (e) {
      m.fail("torcedor: camisa", e?.message || e)
    }
    if (st.atual) st.saindo.push(st.atual)
    st.atual = { login, grupo, boneco, amt: 0, rostos: 1, face: "normal", camisa: tex, golaC: look.gola === "nada" ? null : look.golaC }
    camisa.vestir(tex, st.atual.golaC)
    st.camisaAmt = 0
    st.pedido = null
  }

  function soltar(x) {
    cena.remove(x.grupo)
    x.boneco.descartar?.()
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
  function colocar(x) {
    const cab = m.cabeca
    x.grupo.visible = !!cab && x.amt > 0.001
    if (!x.grupo.visible) return
    const k = K * Math.max(0.001, m.easeOutBack(Math.min(1, x.amt)))
    local.compose(centro, semGiro, escala.set(k, k, k))
    x.grupo.matrix.multiplyMatrices(cab, local)
    x.grupo.matrixWorldNeedsUpdate = true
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
      st.visita = null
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
    acao(id, now, extra) {
      if (id !== "vira") return
      const login = limpar(extra?.login)
      if (!login) return
      st.visita = { login, ate: extra?.ate || Date.now() + 45000 }
    },
    ocupado: () => !!st.visita && Date.now() < st.visita.ate,
    // His face and hands back over the shirt (and the hands over the head), and the keep the erasing needs.
    get porCima() {
      return true
    },
    get apagaCabelo() {
      return st.opts.apagar ? Math.min(1, st.atual?.amt ?? 0) : 0
    },
    quer: () => ({ rosto: true, maos: true, corpo: true, tronco: !!st.opts.camisa, ombros: st.opts.camisa ? "sempre" : false }),
    atualizar(now, dt) {
      if (!st.on) return
      const alvo = quem()
      if (st.visita && Date.now() >= st.visita.ate) st.visita = null
      // A new person: load them (the one on stays until they're ready, then shrinks off).
      if (alvo && st.atual?.login !== alvo && st.pedido !== alvo) carregar(alvo)
      if (!alvo && st.atual) {
        st.saindo.push(st.atual)
        st.atual = null
      }
      const x = st.atual
      if (x) {
        // Pops on once the one before is gone, or at once.
        if (!st.saindo.length) x.amt = Math.min(1, x.amt + dt / 0.45)
        // Every face drawn ahead, one a frame, so none costs a frame on the air.
        if (x.rostos < FACES.length) x.boneco.emocao(FACES[x.rostos++])
        const face = lerRosto(dt)
        if (face !== x.face) x.boneco.emocao((x.face = face))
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
      `torcedor ${st.atual?.login || "—"}${st.pedido ? ` (carregando ${st.pedido})` : ""}${st.visita ? ` · visita até ${new Date(st.visita.ate).toLocaleTimeString("pt-BR")}` : ""} · rosto ${st.rosto.face} (boca ${st.rosto.abre.toFixed(3)}) · camisa ${st.camisaAmt.toFixed(2)}${st.erro ? ` · ${st.erro}` : ""}`,
    get estado() {
      const r = st.rosto
      return { torcedor: { login: st.atual?.login || null, amt: st.atual?.amt ?? 0, face: r.face, camisa: st.camisaAmt, carregando: st.pedido, medidas: { boca: r.abre, olho: r.olho, olhoBase: r.olhoBase, sorriso: r.sorriso, sorrisoBase: r.sorrisoBase } } }
    },
  }
}
