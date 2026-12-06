// Professor: Luan as the teacher of the "Aula" scene (2026-12-06, Luan: "uma Cena de lousa / filtro de professor pra
// poder dar aula de alguma coisa"; he loved the chalk in his hand). The scene puts it on (the Filtros dock's CENAS),
// and the room behind him is the scene's own: no background here.
//
// - Half-moon reading glasses in gold, low on his nose under his own round ones (oculos.js), lowered from his
//   forehead as it comes on (the dock's "Óculos", on). "Ajeitar os óculos" lets them slip down his nose and pushes
//   them back up.
// - A brown-olive tweed jacket with suede elbow patches, a burgundy knitted vest, a light blue oxford shirt and a navy
//   knit tie, painted on his torso (paleto.js; the dock's "Paletó", on).
// - Chalk dust (the dock's "Pó de giz", on): on the jacket's shoulders, a chalky hand's smear on the lapel, specks in
//   his hair (giz.js, criarPoNoCabelo), and little puffs off the chalk when his hand moves fast.
// - A stick of white chalk held in his hand, between thumb and index finger, whichever hand the tracker sees (giz.js;
//   the dock's "Giz na mão", on); none while no hand is up. "Bater o giz" taps it: a big puff of dust and two knocks.
// The sounds are made here (Web Audio through the page's sfx output), as the Mímico's are: no samples.
// The Santa hat (gorro.js) sits over all of it.

import { criarOculos } from "./oculos.js"
import { criarPaleto } from "./paleto.js"
import { criarGiz, criarPoNoCabelo } from "./giz.js"

export const filtros = [
  {
    id: "professor",
    nome: "Professor",
    jogo: "Efeitos",
    desenho: "professor",
    acoes: [
      ["bater", "", "Bater o giz"],
      ["ajeitar", "", "Ajeitar os óculos"],
    ],
    opcoes: [
      ["oculos", "Óculos", true],
      ["paleto", "Paletó", true],
      ["po", "Pó de giz", true],
      ["giz", "Giz na mão", true],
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

// ---------- the sounds ----------
function ruido(ctx) {
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return b
}
// Two knocks of chalk on the board's wood: a dry click with a short body, the second softer.
function somBater(ctx, saida) {
  const t0 = ctx.currentTime + 0.01
  for (const [dt, g] of [[0, 0.32], [0.17, 0.22]]) {
    const t = t0 + dt
    const s = ctx.createBufferSource()
    s.buffer = ruido(ctx)
    const bp = ctx.createBiquadFilter()
    bp.type = "bandpass"
    bp.frequency.value = 2600
    bp.Q.value = 1.4
    const gn = ctx.createGain()
    gn.gain.setValueAtTime(g, t)
    gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
    s.connect(bp).connect(gn).connect(saida)
    s.start(t)
    s.stop(t + 0.06)
    const o = ctx.createOscillator()
    o.type = "sine"
    o.frequency.setValueAtTime(420, t)
    o.frequency.exponentialRampToValueAtTime(260, t + 0.06)
    const og = ctx.createGain()
    og.gain.setValueAtTime(g * 0.5, t)
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
    o.connect(og).connect(saida)
    o.start(t)
    o.stop(t + 0.1)
  }
  // The dust leaving in a soft breath.
  const t = t0 + 0.2
  const s = ctx.createBufferSource()
  s.buffer = ruido(ctx)
  const lp = ctx.createBiquadFilter()
  lp.type = "bandpass"
  lp.frequency.setValueAtTime(1800, t)
  lp.frequency.exponentialRampToValueAtTime(700, t + 0.6)
  lp.Q.value = 0.6
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.05, t + 0.08)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7)
  s.connect(lp).connect(g).connect(saida)
  s.start(t)
  s.stop(t + 0.75)
}
// The glasses pushed back up: a tiny metal tick.
function somOculos(ctx, saida) {
  const t = ctx.currentTime + 0.01
  const o = ctx.createOscillator()
  o.type = "triangle"
  o.frequency.value = 3400
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.03, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
  o.connect(g).connect(saida)
  o.start(t)
  o.stop(t + 0.06)
}

export async function criar(m) {
  const { THREE } = m
  const oculos = criarOculos(THREE, m.roomEnv(), ajusteDe(m.q, "oculos"))
  const paleto = criarPaleto(m)
  const giz = criarGiz(m)
  const cabelo = criarPoNoCabelo(m)
  const vp = new THREE.Vector4()

  const st = {
    on: false,
    desde: 0,
    opts: { oculos: true, paleto: true, po: true, giz: true },
    oculos: 0,
    paleto: 0,
    po: 0,
    ajeitar: -1e9, // when "Ajeitar os óculos" started
    tocou: false,
    now: 0,
    dt: 0,
  }
  const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))
  const somLigado = () => !!(m.sfx?.ctx && m.sfx.on)

  // How far the glasses have slipped down his nose: down in 0.35 s, a beat there, pushed back up in 0.18 s.
  function escorrega(now) {
    const t = (now - st.ajeitar) / 1000
    if (t < 0 || t > 1.2) return 0
    if (t < 0.35) return m.ease(t / 0.35)
    if (t < 0.95) return 1
    return 1 - m.ease(Math.min(1, (t - 0.95) / 0.18))
  }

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
      giz.limpar()
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
    },
    acao(id, now) {
      if (id === "bater") {
        giz.bater()
        if (somLigado()) somBater(m.sfx.ctx, m.sfx.saida)
      } else if (id === "ajeitar") {
        st.ajeitar = now
        st.tocou = false
      }
    },
    // The clothes are painted on his body, and the chalk is held in his hand: the engine draws his face and hands
    // back over them.
    get porCima() {
      return st.opts.paleto || st.opts.giz
    },
    quer: () => ({
      rosto: true,
      maos: !!(st.opts.paleto || st.opts.giz),
      corpo: !!(st.opts.paleto || st.opts.po),
      tronco: !!st.opts.paleto,
    }),
    ocupado: () => performance.now() - st.ajeitar < 1200,
    atualizar(now, dt) {
      const t = (now - st.desde) / 1000
      st.oculos = st.opts.oculos ? Math.min(1, Math.max(st.oculos, t / 0.65)) : aprox(st.oculos, 0, dt, 0.08)
      st.paleto = st.opts.paleto ? Math.min(1, Math.max(st.paleto, t / 0.8)) : aprox(st.paleto, 0, dt, 0.1)
      // The dust settles once the jacket is on.
      st.po = st.opts.po ? Math.min(1, Math.max(st.po, (t - 0.6) / 0.8)) : aprox(st.po, 0, dt, 0.15)
      for (const k of ["oculos", "paleto", "po"]) if (!st.opts[k] && st[k] < 0.01) st[k] = 0
      paleto.colocar(st.paleto, st.po)
      cabelo.U.uPoK.value = st.po
      giz.atualizar(now, dt, st.on && st.opts.giz, st.opts.po)
      if (!st.tocou && now - st.ajeitar > 950 && now - st.ajeitar < 1300) {
        st.tocou = true
        if (somLigado()) somOculos(m.sfx.ctx, m.sfx.saida)
      }
      st.now = now
      st.dt = dt
    },
    desenhar(fase, R) {
      if (fase === "atras") {
        if (st.paleto > 0 && m.faceLm) R.renderer.render(paleto.mesh, R.ortho)
        if (st.po > 0 && m.faceLm) R.renderer.render(cabelo.mesh, R.ortho)
        if (st.paleto > 0 && m.faceLm) R.maosPorCima()
        return
      }
      if (fase !== "segurado") return
      R.renderer.getCurrentViewport(vp)
      // The chalk, then his hand back over it: only what pokes out of his fingers shows.
      if (giz.visivel) giz.desenhar(R, vp, "bastao")
      if (giz.graos) giz.desenhar(R, vp, "po")
      const cabeca = m.cabeca
      if (!cabeca) return
      oculos.colocar(cabeca, st.opts.oculos ? st.oculos : st.oculos > 0 ? 1 : 0, escorrega(st.now))
      oculos.oculos.visible = st.oculos > 0
      if (!oculos.oculos.visible) return
      R.renderer.clearDepth()
      R.renderer.render(oculos.scene, R.headCam)
    },
    hud: () => `óculos ${st.oculos.toFixed(2)} · paletó ${st.paleto.toFixed(2)} · pó ${st.po.toFixed(2)} · giz ${giz.visivel ? "na mão" : "—"} (${giz.graos} grãos)\n${giz.info}`,
    get estado() {
      return { professor: { oculos: st.oculos, paleto: st.paleto, po: st.po, giz: giz.visivel, graos: giz.graos } }
    },
  }
}
