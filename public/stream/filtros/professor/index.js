// Professor: Luan as the teacher of the "Aula" scene (2026-12-06, Luan: "uma Cena de lousa / filtro de professor pra
// poder dar aula de alguma coisa"). The scene puts it on (the Filtros dock's CENAS),
// and the room behind him is the scene's own: no background here.
//
// - Half-moon reading glasses in gold, low on his nose under his own round ones (oculos.js), lowered from his
//   forehead as it comes on (the dock's "Óculos", on).
// - A brown-olive tweed jacket with suede elbow patches, a burgundy knitted vest, a light blue oxford shirt and a navy
//   knit tie, painted on his torso (paleto.js; the dock's "Paletó", on).
// - Chalk dust (the dock's "Pó de giz", on): on the jacket's shoulders, a chalky hand's smear on the lapel and specks
//   in his hair (giz.js).
// A stick of chalk in his hand, with "Bater o giz" and "Ajeitar os óculos", came out after his first try (2026-12-06:
// the hand tracker kept losing the hand that held it).
// The Santa hat (gorro.js) sits over all of it.

import { criarOculos } from "./oculos.js"
import { criarPaleto } from "./paleto.js"
import { criarPoNoCabelo } from "./giz.js"

export const filtros = [
  {
    id: "professor",
    nome: "Professor",
    jogo: "Efeitos",
    desenho: "professor",
    opcoes: [
      ["oculos", "Óculos", true],
      ["paleto", "Paletó", true],
      ["po", "Pó de giz", true],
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
  const oculos = criarOculos(THREE, m.roomEnv(), ajusteDe(m.q, "oculos"))
  const paleto = criarPaleto(m)
  const cabelo = criarPoNoCabelo(m)

  const st = {
    on: false,
    desde: 0,
    opts: { oculos: true, paleto: true, po: true },
    oculos: 0,
    paleto: 0,
    po: 0,
  }
  const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

  return {
    ligar() {
      if (st.on) return
      st.on = true
      st.desde = performance.now()
      st.oculos = st.paleto = st.po = 0
    },
    desligar() {
      st.on = false
      paleto.colocar(0, 0)
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
    },
    // The clothes are painted on his body: the engine draws his face and hands back over them.
    get porCima() {
      return st.opts.paleto
    },
    quer: () => ({
      rosto: true,
      maos: !!st.opts.paleto,
      corpo: !!(st.opts.paleto || st.opts.po),
      tronco: !!st.opts.paleto,
    }),
    atualizar(now, dt) {
      const t = (now - st.desde) / 1000
      st.oculos = st.opts.oculos ? Math.min(1, Math.max(st.oculos, t / 0.65)) : aprox(st.oculos, 0, dt, 0.08)
      st.paleto = st.opts.paleto ? Math.min(1, Math.max(st.paleto, t / 0.8)) : aprox(st.paleto, 0, dt, 0.1)
      // The dust settles once the jacket is on.
      st.po = st.opts.po ? Math.min(1, Math.max(st.po, (t - 0.6) / 0.8)) : aprox(st.po, 0, dt, 0.15)
      for (const k of ["oculos", "paleto", "po"]) if (!st.opts[k] && st[k] < 0.01) st[k] = 0
      paleto.colocar(st.paleto, st.po)
      cabelo.U.uPoK.value = st.po
    },
    desenhar(fase, R) {
      if (fase === "atras") {
        if (st.paleto > 0 && m.faceLm) R.renderer.render(paleto.mesh, R.ortho)
        if (st.po > 0 && m.faceLm) R.renderer.render(cabelo.mesh, R.ortho)
        if (st.paleto > 0 && m.faceLm) R.maosPorCima()
        return
      }
      if (fase !== "segurado") return
      const cabeca = m.cabeca
      if (!cabeca) return
      oculos.colocar(cabeca, st.opts.oculos ? st.oculos : st.oculos > 0 ? 1 : 0)
      oculos.oculos.visible = st.oculos > 0
      if (!oculos.oculos.visible) return
      R.renderer.clearDepth()
      R.renderer.render(oculos.scene, R.headCam)
    },
    hud: () => `óculos ${st.oculos.toFixed(2)} · paletó ${st.paleto.toFixed(2)} · pó ${st.po.toFixed(2)}`,
    get estado() {
      return { professor: { oculos: st.oculos, paleto: st.paleto, po: st.po } }
    },
  }
}
