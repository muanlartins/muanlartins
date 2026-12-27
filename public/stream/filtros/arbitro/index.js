// Árbitro: Luan as the referee of the viewers' tournament (2026-12-18, Luan from the Oficina: a referee's filter for the
// Campeonato that takes turns with the Narrador, the cards raised from the panel, football's things brought into Rocket
// League). The Filtros dock picks it like the Narrador; a card (arbitro.html: a demolition's, or the Pareamento dock's)
// brings it on as a visit, whatever filter was on, and the dock's choice comes back after it.
//
// - The referee's black shirt with its white collar and piping, the badge on the chest and the whistle on its cord
//   (camisa.js; the dock's "Camisa de árbitro", on).
// - "Cartão amarelo" and "Cartão vermelho": the card shot up beside his face with a burst of light, held up a few
//   seconds, the whistle swinging; then down (cartao.js). The whistle itself is arbitro.html's, over the match.

import { criarCamisa } from "./camisa.js"
import { criarCartao } from "./cartao.js"

export const filtros = [
  {
    id: "arbitro",
    nome: "Árbitro",
    jogo: "Efeitos",
    desenho: "arbitro",
    acoes: [
      ["amarelo", "", "Cartão amarelo"],
      ["vermelho", "", "Cartão vermelho"],
    ],
    teclas: { a: "amarelo", v: "vermelho" },
    opcoes: [["camisa", "Camisa de árbitro", true]],
  },
]

const CORES = { amarelo: "#ffd23f", vermelho: "#ff3b30" }
const SEGURA = 3.6 // seconds the card stays up

export async function criar(m) {
  const { THREE } = m
  const camisa = criarCamisa(m)
  const cartao = criarCartao(m)
  const st = { on: false, desde: 0, opts: { camisa: true }, camisa: 0, cartao: null, cartaoDesde: 0 }
  const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
  const sobe = (t) => {
    // up fast with an overshoot, held with a little shake, down
    if (t < 0) return 0
    if (t < 0.32) {
      const k = t / 0.32
      return 1 + 0.12 * Math.sin(k * Math.PI) - (1 - k) ** 3
    }
    if (t < SEGURA) return 1
    return Math.max(0, 1 - ((t - SEGURA) / 0.35) ** 2)
  }

  return {
    ligar() {
      if (st.on) return
      st.on = true
      st.desde = performance.now()
      st.camisa = 0
    },
    desligar() {
      st.on = false
      st.cartao = null
      camisa.colocar(0, 0)
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
    },
    acao(id, now) {
      if (!CORES[id]) return
      st.cartao = id
      st.cartaoDesde = now
      cartao.U.uCor.value.set(CORES[id])
    },
    ocupado: () => st.cartao !== null,
    pronto: () => true,
    get porCima() {
      return st.opts.camisa
    },
    quer: () => ({ rosto: true, maos: !!st.opts.camisa, corpo: !!st.opts.camisa, tronco: !!st.opts.camisa }),
    atualizar(now, dt) {
      const t = (now - st.desde) / 1000
      st.camisa = st.opts.camisa ? Math.min(1, Math.max(st.camisa, t / 0.8)) : aprox(st.camisa, 0, dt, 0.1)
      if (!st.opts.camisa && st.camisa < 0.01) st.camisa = 0
      let apito = 0
      if (st.cartao) {
        const c = (now - st.cartaoDesde) / 1000
        const s = sobe(c)
        cartao.U.uSobe.value = s
        cartao.U.uBrilho.value = Math.max(0, 1 - c / 1.6) * Math.min(1, c / 0.15)
        cartao.U.uGiro.value = -0.18 + 0.06 * Math.sin(c * 11) * Math.max(0, 1 - c / 1.2)
        apito = Math.max(0, 1 - c / 2.5)
        if (c > SEGURA + 0.4) st.cartao = null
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
      if (fase === "frente" && st.cartao && m.faceLm) R.renderer.render(cartao.mesh, R.ortho)
    },
    hud: () => `camisa ${st.camisa.toFixed(2)}${st.cartao ? ` · cartão ${st.cartao}` : ""}`,
    get estado() {
      return { arbitro: { camisa: st.camisa, cartao: st.cartao } }
    },
  }
}
