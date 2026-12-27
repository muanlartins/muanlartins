// Juiz: Luan as the Supreme Judge of the "Tribunal" scene (2026-12-18, Luan: "na cena de juíz, fazer um filtro digno
// para um supremo juíz da corte (eu)"). The scene puts it on (the Filtros dock's CENAS), and the court behind him is
// the scene's own: no background here.
//
// - A full-bottomed powdered wig (peruca.js), dropped onto his head as it comes on with a puff of powder (the dock's
//   "Peruca", on). It's drawn after the cut-out (`depoisRecorte`): in the Tribunal he's cut out of the camera and
//   whatever is off his body goes with the background, which would take the wig's curls beyond his own hair.
// - The black silk robe with its gold edging, a white wing collar and a lace jabot (toga.js; the dock's "Toga e
//   jabô", on), and the chain of office with the Σ medallion over it (the dock's "Colar", on).
// - "Sacudir o pó": the wig hops on his head and a cloud of powder comes off it.
// The Santa hat stays off while the wig is on: the wig is the hat.

import { criarPeruca } from "./peruca.js"
import { criarToga } from "./toga.js"

export const filtros = [
  {
    id: "juiz",
    nome: "Juiz",
    jogo: "Efeitos",
    desenho: "juiz",
    acoes: [["po", "", "Sacudir o pó"]],
    teclas: { p: "po" },
    opcoes: [
      ["peruca", "Peruca", true],
      ["toga", "Toga e jabô", true],
      ["colar", "Colar", true],
    ],
  },
]

// ?<nome>=<key>:<value>,… as numbers (the pieces' fitting).
function ajusteDe(q, nome) {
  return Object.fromEntries(
    (q.get(nome) || "")
      .split(",")
      .map((kv) => kv.split(":"))
      .filter(([k, v]) => k && v !== undefined && Number.isFinite(Number(v)))
      .map(([k, v]) => [k, Number(v)]),
  )
}

export async function criar(m) {
  const { THREE } = m
  const peruca = criarPeruca(THREE, m.roomEnv(), ajusteDe(m.q, "peruca"))
  const toga = criarToga(m)
  const vp = new THREE.Vector4()

  const st = {
    on: false,
    desde: 0,
    opts: { peruca: true, toga: true, colar: true },
    peruca: 0,
    toga: 0,
    colar: 0,
    soprou: false,
    pulo: -1, // the shake's start (performance.now()), or -1
    pulou: 0,
    dt: 0,
  }
  const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

  return {
    ligar() {
      if (st.on) return
      st.on = true
      st.desde = performance.now()
      st.peruca = st.toga = st.colar = 0
      st.soprou = false
      st.pulo = -1
    },
    desligar() {
      st.on = false
      toga.colocar(0, 0)
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
    },
    acao(id, now) {
      if (id !== "po" || !st.opts.peruca || st.pulo >= 0) return
      st.pulo = now
      st.pulou = 0
    },
    ocupado: () => st.pulo >= 0,
    pronto: () => true,
    get gorro() {
      return st.opts.peruca ? false : undefined
    },
    // The robe is painted on his body: the engine draws his face and hands back over it.
    get porCima() {
      return st.opts.toga
    },
    quer: () => ({ rosto: true, maos: !!st.opts.toga, corpo: !!st.opts.toga, tronco: !!st.opts.toga }),
    atualizar(now, dt) {
      const t = (now - st.desde) / 1000
      // The wig falls onto his head over 0.55 s; the robe comes down from his neck; the chain after it.
      st.peruca = st.opts.peruca ? Math.min(1, Math.max(st.peruca, t / 0.55)) : aprox(st.peruca, 0, dt, 0.08)
      st.toga = st.opts.toga ? Math.min(1, Math.max(st.toga, (t - 0.2) / 0.8)) : aprox(st.toga, 0, dt, 0.1)
      st.colar = st.opts.colar ? Math.min(1, Math.max(st.colar, (t - 0.9) / 0.5)) : aprox(st.colar, 0, dt, 0.1)
      for (const k of ["peruca", "toga", "colar"]) if (!st.opts[k] && st[k] < 0.01) st[k] = 0
      toga.colocar(st.toga, st.colar)
      // The landing's puff, once, as the wig touches down.
      if (!st.soprou && st.opts.peruca && st.peruca >= 0.7) {
        st.soprou = true
        peruca.soprar(0.8)
      }
      // The shake: a hop of 0.45 s, the powder as it comes down, then again a smaller one.
      if (st.pulo >= 0) {
        const p = (now - st.pulo) / 1000
        if (st.pulou === 0 && p > 0.2) {
          st.pulou = 1
          peruca.soprar(1)
        }
        if (st.pulou === 1 && p > 0.65) {
          st.pulou = 2
          peruca.soprar(0.5)
        }
        if (p > 0.9) st.pulo = -1
      }
      st.dt = dt
    },
    desenhar(fase, R) {
      if (fase === "atras") {
        if (st.toga > 0 && m.faceLm) {
          R.renderer.render(toga.mesh, R.ortho)
          R.maosPorCima()
        }
        return
      }
      if (fase !== "depoisRecorte") return
      const cabeca = m.cabeca
      const temPo = peruca.moverPo(st.dt)
      if (!cabeca || (st.peruca <= 0 && !temPo)) return
      let pulo = 0
      if (st.pulo >= 0) {
        const p = (performance.now() - st.pulo) / 1000
        pulo = p < 0.45 ? p / 0.45 : p < 0.9 ? 0.5 * ((p - 0.45) / 0.45) : 0
      }
      R.renderer.getCurrentViewport(vp)
      peruca.colocar(cabeca, st.opts.peruca ? st.peruca : st.peruca > 0 ? 1 : 0, pulo, vp.w ? vp.w * (9 / 16) : 720)
      peruca.peruca.visible = st.peruca > 0 || temPo
      R.renderer.clearDepth()
      R.renderer.render(peruca.scene, R.headCam)
    },
    hud: () => `peruca ${st.peruca.toFixed(2)} · toga ${st.toga.toFixed(2)} · colar ${st.colar.toFixed(2)}${st.pulo >= 0 ? " · sacudindo" : ""}`,
    get estado() {
      return { juiz: { peruca: st.peruca, toga: st.toga, colar: st.colar } }
    },
  }
}
