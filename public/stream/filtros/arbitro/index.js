// Árbitro: Luan as the referee of the viewers' tournament (2026-12-18, Luan from the Oficina: a referee's filter for the
// Campeonato that takes turns with the Narrador, the cards raised from the panel, football's things brought into Rocket
// League). The Filtros dock picks it like the Narrador; a card (arbitro.html: a demolition's, or the Pareamento dock's)
// brings it on as a visit, whatever filter was on, and the dock's choice comes back after it.
//
// - The black and white striped shirt, its black collar and cuffs, the badge and the whistle on its cord (camisa.js;
//   the dock's "Camisa listrada", on), and the black cap with white piping (bone.js; "Boné", on). Until 2026-12-29 it
//   was a plain black shirt, which didn't read as a referee (Luan: "sem graça").
// - The cards, three ways: the dock's buttons (or the referee's keys, F9 and F11), or **his own hand** raised over
//   his forehead, beside his head, as if it held one (mao.js; the dock's "Cartão na mão", on): the picture's right the red, the left the
//   yellow. The card sits in the raised hand, or beside his face without one (cartao.js).
// - A card raised by hand counts in the match (the dock's "Cartão na mão vale na partida", on): with the Campeonato on
//   the air the Filtros dock hears it (the "filtros:arbitro" channel) and passes it to arbitro.html, which whistles
//   and shows it; anywhere else the whistle is this filter's (apito.js).

import { apitar } from "./apito.js"
import { criarBone } from "./bone.js"
import { criarCamisa } from "./camisa.js"
import { criarCartao } from "./cartao.js"
import { cartaoNaMao, criarMao } from "./mao.js"

export const filtros = [
  {
    id: "arbitro",
    nome: "Árbitro",
    jogo: "Efeitos",
    desenho: "arbitro",
    acoes: [
      ["amarelo", "", "Cartão amarelo"],
      ["vermelho", "", "Cartão vermelho"],
      ["apito", "", "Apitar"],
    ],
    teclas: { a: "amarelo", v: "vermelho", p: "apito" },
    opcoes: [
      ["camisa", "Camisa listrada", true],
      ["boneArbitro", "Boné", true],
      ["cartaoNaMao", "Cartão na mão", true],
      ["cartaoVale", "Cartão na mão vale na partida", true],
    ],
    gestos: [["Cartão", "Erga a mão fechada acima da testa, ao lado da cabeça, e segure: à direita da tela é vermelho, à esquerda é amarelo"]],
  },
]

const CORES = { amarelo: "#ffd23f", vermelho: "#ff3b30" }
const SEGURA = 3.6 // seconds the card stays up

export async function criar(m) {
  const { THREE } = m
  const camisa = criarCamisa(m)
  const cartao = criarCartao(m)
  // ?bone=<key>:<value>,… fits the cap (bone.js's PADRAO)
  const ajuste = Object.fromEntries((m.q.get("bone") || "").split(",").map((kv) => kv.split(":")).filter(([k, v]) => k && Number.isFinite(Number(v))).map(([k, v]) => [k, Number(v)]))
  const bone = criarBone(m, ajuste)
  const mao = criarMao(m)
  // Built ahead, in the background: a scene drawn for the first time hides the frame until its shaders are ready
  // (filtros.html's `noQuadro`), and the first card of a live would have taken the shirt off him.
  const orto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  for (const cena of [camisa.mesh, cartao.mesh]) m.renderer.compileAsync(cena, orto).catch(() => {})
  const canal = new BroadcastChannel("filtros:arbitro")
  const st = {
    on: false, desde: 0, camisa: 0, bone: 0,
    opts: { camisa: true, boneArbitro: true, cartaoNaMao: true, cartaoVale: true, naPartida: false },
    cartao: null, cartaoDesde: 0, solta: 0, // when it started going (0: it's up)
    daMao: false, lugar: null, // { x, y, cima, meia }, eased
  }
  const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
  function erguer(cor, now, daMao) {
    Object.assign(st, { cartao: cor, cartaoDesde: now, solta: 0, daMao, lugar: null })
    cartao.U.uCor.value.set(CORES[cor])
  }
  /** Where it is now: in a raised hand (`h`), or beside his face. */
  function lugarDo(h) {
    if (h) return cartaoNaMao(m, h)
    const f = m.faceBox(), up = m.uniforms.uFaceUp.value, asp = m.W / m.H
    const lado = f.w * asp * 1.35
    return { x: Math.min(0.9, f.c.x + lado / asp), y: f.c.y + f.h * 0.3, cima: [up.x - 0.1, up.y], meia: f.h * 0.46 }
  }
  /** Any hand up in the picture, for a card called from the dock or a key. */
  function maoNoAlto() {
    const f = m.faceBox()
    return m.lastHands.find((h) => m.toScreen(h[9].x, h[9].y)[1] > f.c.y - f.h * 0.6) ?? null
  }

  return {
    ligar() {
      if (st.on) return
      st.on = true
      st.desde = performance.now()
      st.camisa = st.bone = 0
      mao.limpar()
    },
    desligar() {
      st.on = false
      st.cartao = null
      camisa.colocar(0, 0)
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
    },
    acao(id, now, extra) {
      // the match's cards (F9, F11 in the Campeonato) are whistled by arbitro.html
      if (!m.deVisita || extra?.som) apitar(m.sfx, id)
      if (CORES[id]) erguer(id, now, false)
    },
    ocupado: () => st.cartao !== null,
    pronto: () => true,
    get gorro() {
      return st.opts.boneArbitro ? false : undefined
    },
    get porCima() {
      return st.opts.camisa || st.cartao !== null
    },
    quer: () => ({ rosto: true, maos: !!st.opts.camisa || st.opts.cartaoNaMao || st.cartao !== null, corpo: !!st.opts.camisa, tronco: !!st.opts.camisa }),
    atualizar(now, dt) {
      const t = (now - st.desde) / 1000
      st.camisa = st.opts.camisa ? Math.min(1, Math.max(st.camisa, t / 0.8)) : aprox(st.camisa, 0, dt, 0.1)
      if (!st.opts.camisa && st.camisa < 0.01) st.camisa = 0
      st.bone = st.opts.boneArbitro && bone.pronto ? Math.min(1, st.bone + dt / 0.55) : Math.max(0, st.bone - dt / 0.2)

      // his own hand: not while a card came for him by key (its visit, or its few seconds)
      const g = st.opts.cartaoNaMao && !m.deVisita && (st.daMao || !st.cartao) ? mao.ler(now) : null
      if (g && !st.cartao) erguer(g.cor, now, true)
      if (g?.valeu) {
        const vale = st.opts.naPartida && st.opts.cartaoVale
        if (vale) canal.postMessage({ acao: g.cor, id: `mao-${Date.now()}` })
        else apitar(m.sfx, g.cor)
      }
      let apito = 0
      if (st.cartao) {
        const c = (now - st.cartaoDesde) / 1000
        if (!st.solta && (st.daMao ? !g : c > SEGURA)) st.solta = now
        const sai = st.solta ? Math.min(1, (now - st.solta) / 220) : 0
        const k = Math.min(1, c / 0.3)
        const naMao = st.daMao ? (g?.h ?? null) : maoNoAlto()
        const alvo = lugarDo(naMao)
        cartao.U.uNaMao.value = naMao || st.daMao ? 1 : 0
        // held still through a blink of the tracker, never jumping to his face from his hand
        if (!st.lugar) st.lugar = alvo
        else if (!st.daMao || g?.h) {
          const l = st.lugar, j = 1 - Math.exp(-dt / 0.035)
          for (const e of ["x", "y", "meia"]) l[e] += (alvo[e] - l[e]) * j
          l.cima = [l.cima[0] + (alvo.cima[0] - l.cima[0]) * j, l.cima[1] + (alvo.cima[1] - l.cima[1]) * j]
        }
        const l = st.lugar, n = Math.hypot(...l.cima) || 1
        l.y = Math.min(l.y, 0.98 - l.meia) // whole inside the picture, his hand high as it is
        const treme = 0.07 * Math.sin(c * 13) * Math.max(0, 1 - c / 1.1)
        const cx = l.cima[0] / n + treme, cy = l.cima[1] / n
        cartao.U.uCima.value.set(cx, cy).normalize()
        cartao.U.uMeio.value.set(l.x, l.y - 0.12 * sai * sai - 0.10 * (1 - k) ** 2)
        cartao.U.uMeia.value = l.meia * (0.6 + 0.4 * k + 0.12 * Math.sin(k * Math.PI)) * (1 - 0.5 * sai)
        cartao.U.uAbre.value = Math.sin(((k * (1 - sai)) * Math.PI) / 2)
        cartao.U.uBrilho.value = Math.max(0, 1 - c / 1.6) * Math.min(1, c / 0.12) * (1 - sai)
        apito = Math.max(0, 1 - c / 2.5)
        if (sai >= 1) Object.assign(st, { cartao: null, daMao: false })
      }
      camisa.colocar(st.camisa, apito)
    },
    desenhar(fase, R) {
      if (fase === "atras") {
        if (st.camisa > 0 && m.faceLm) {
          R.renderer.render(camisa.mesh, R.ortho)
          R.maosPorCima()
        }
        return
      }
      if (fase === "segurado" && st.bone > 0 && m.cabeca) {
        bone.colocar(m.cabeca, st.bone)
        R.renderer.clearDepth()
        R.renderer.render(bone.scene, R.headCam)
        R.maosPorCima()
        return
      }
      const aquecendo = performance.now() - st.desde < 1500 // out of the picture: its first draw is with the shirt's
      if (fase === "frente" && aquecendo && !st.cartao) {
        cartao.U.uMeio.value.set(-9, -9)
        cartao.U.uBrilho.value = 0
        R.renderer.render(cartao.mesh, R.ortho)
      }
      if (fase === "frente" && st.cartao && st.lugar) {
        R.renderer.render(cartao.mesh, R.ortho)
      }
    },
    hud: () => `camisa ${st.camisa.toFixed(2)} · boné ${st.bone.toFixed(2)}${st.cartao ? ` · cartão ${st.cartao}${st.daMao ? " na mão" : ""}` : ""}`,
    get estado() {
      return { arbitro: { get camisa() { return st.camisa }, get cartao() { return st.cartao }, st, mao, bone } }
    },
  }
}
