// The Parabéns (festa.html; Luan, 2026-12-14: "muito bem pensado", for a viewer's birthday, the tournament's champion,
// a followers' milestone, a rank up; and the Réveillon's plan if the 100 viewers don't come before): from the Sala
// dock's Festa tab, everyone in the party gathers round the cake's table in the kitchen (rings of standing spots, the
// nearest first), the candles burn, the tune plays (only the melody, Hill's, in the public domain; no lyrics on screen),
// then the chants, everyone hopping on the beat: "É pique", "É hora", "Rá-tim-bum!", the name three times, confetti
// over the table and the candles out; then everyone back to the party. The drone circles the table meanwhile.
//
// criarParabens({ cena, nav, casa, gente, cam }) → { comecar({ nome, motivo }), atualizar(t, dt), ativo, letreiro():
// what the page writes on the screen now ({ grande, pequeno, fase }) or null }.
import * as THREE from "three"
import { PARABENS } from "./textos.js"

const BATIDA = 0.48 // s per beat of the tune
// Happy Birthday's melody (Mildred and Patty Hill, 1893; public domain): [midi, beats]
const MELODIA = [
  [67, 0.75], [67, 0.25], [69, 1], [67, 1], [72, 1], [71, 2],
  [67, 0.75], [67, 0.25], [69, 1], [67, 1], [74, 1], [72, 2],
  [67, 0.75], [67, 0.25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2],
  [77, 0.75], [77, 0.25], [76, 1], [72, 1], [74, 1], [72, 3],
]
const BAIXO = [[48, 3], [43, 3], [43, 3], [48, 3], [48, 3], [53, 3], [48, 2], [43, 1], [48, 3]] // C G G C C F C G C
const DUR_MELODIA = MELODIA.reduce((a, [, b]) => a + b, 0) * BATIDA
const hz = (m) => 440 * 2 ** ((m - 69) / 12)

// ---------- the sound, made in the page ----------
function criarSom() {
  let ctx = null, mestre = null
  const abrir = () => {
    if (ctx) return ctx
    ctx = new AudioContext()
    mestre = ctx.createGain()
    mestre.gain.value = 0.45
    mestre.connect(ctx.destination)
    return ctx
  }
  function nota(m, quando, dur, { tipo = "triangle", vol = 0.35, brilho = 2400 } = {}) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter()
    o.type = tipo
    o2.type = "sine"
    o.frequency.value = hz(m)
    o2.frequency.value = hz(m) * 2.001
    f.type = "lowpass"
    f.frequency.value = brilho
    const g2 = ctx.createGain()
    g2.gain.value = 0.25
    o.connect(f)
    o2.connect(g2).connect(f)
    f.connect(g).connect(mestre)
    g.gain.setValueAtTime(0, quando)
    g.gain.linearRampToValueAtTime(vol, quando + 0.012)
    g.gain.exponentialRampToValueAtTime(vol * 0.35, quando + Math.min(dur, 0.35))
    g.gain.exponentialRampToValueAtTime(0.0005, quando + dur + 0.25)
    o.start(quando)
    o2.start(quando)
    o.stop(quando + dur + 0.3)
    o2.stop(quando + dur + 0.3)
  }
  let ruido = null
  function palma(quando, vol = 0.5) {
    ruido ??= (() => {
      const b = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate)
      const d = b.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.03))
      return b
    })()
    // a crowd's clap: a few hands a few ms apart
    for (let k = 0; k < 5; k++) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
      s.buffer = ruido
      f.type = "bandpass"
      f.frequency.value = 1100 + Math.random() * 900
      f.Q.value = 0.9
      g.gain.value = vol * (0.5 + Math.random() * 0.5)
      s.connect(f).connect(g).connect(mestre)
      s.start(quando + k * 0.006 + Math.random() * 0.012)
    }
  }
  function bumbo(quando, vol = 0.8) {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(140, quando)
    o.frequency.exponentialRampToValueAtTime(45, quando + 0.18)
    g.gain.setValueAtTime(vol, quando)
    g.gain.exponentialRampToValueAtTime(0.001, quando + 0.3)
    o.connect(g).connect(mestre)
    o.start(quando)
    o.stop(quando + 0.32)
  }
  return {
    // the tune with its bass and a clap on each bar's downbeat; returns its length in s
    melodia(depois = 0.2) {
      if (!abrir()) return 0
      ctx.resume?.()
      let t = ctx.currentTime + depois
      for (const [m, b] of MELODIA) {
        nota(m, t, b * BATIDA * 0.95)
        t += b * BATIDA
      }
      let tb = ctx.currentTime + depois + BATIDA // the bass from the first bar's downbeat (after "Hap-py")
      for (const [m, b] of BAIXO) {
        nota(m, tb, b * BATIDA * 0.9, { tipo: "sine", vol: 0.22, brilho: 900 })
        tb += b * BATIDA
      }
      return DUR_MELODIA + depois
    },
    // a chant's beat: kick and claps
    batida(forte = false) {
      if (!abrir()) return
      const t = ctx.currentTime + 0.01
      bumbo(t, forte ? 1 : 0.7)
      palma(t, forte ? 0.8 : 0.55)
    },
    // the end: a chord and a roll of claps
    final() {
      if (!abrir()) return
      const t = ctx.currentTime + 0.01
      for (const m of [60, 64, 67, 72, 76]) nota(m, t, 1.6, { vol: 0.22 })
      bumbo(t, 1)
      for (let k = 0; k < 14; k++) palma(t + k * 0.09 + Math.random() * 0.04, 0.5 * (1 - k / 16))
    },
  }
}

// ---------- confetti over the table ----------
function criarConfete(cena) {
  const N = 360
  const geo = new THREE.PlaneGeometry(0.08, 0.12)
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
  const malha = new THREE.InstancedMesh(geo, mat, N)
  malha.frustumCulled = false
  malha.visible = false
  const cores = ["#ffd166", "#85a7ff", "#f4f5f7", "#c8302b", "#5fbf6a", "#ff8ac2"].map((c) => new THREE.Color(c))
  const ps = Array.from({ length: N }, (_, i) => {
    malha.setColorAt(i, cores[i % cores.length])
    return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() }
  })
  cena.add(malha)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), um = new THREE.Vector3(1, 1, 1)
  let desde = -1
  return {
    estourar(x, y, z, t) {
      desde = t
      malha.visible = true
      for (const c of ps) {
        c.p.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4)
        const a = Math.random() * Math.PI * 2, s = 1.2 + Math.random() * 2.2
        c.v.set(Math.cos(a) * s, 4.5 + Math.random() * 3, Math.sin(a) * s)
        c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
        c.w.set(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4)
      }
    },
    atualizar(t, dt) {
      if (desde < 0) return
      if (t - desde > 7) {
        malha.visible = false
        desde = -1
        return
      }
      ps.forEach((c, i) => {
        if (c.p.y > 0.02) {
          c.v.y -= 9.8 * dt
          // the air: falling slows to a flutter
          c.v.multiplyScalar(1 - dt * 2.2)
          if (c.v.y < -0.9) c.v.y = -0.9
          c.p.addScaledVector(c.v, dt)
          c.p.x += Math.sin(t * 3 + i) * dt * 0.3
          c.r.x += c.w.x * dt
          c.r.y += c.w.y * dt
          c.r.z += c.w.z * dt
        } else c.p.y = 0.02
        m.compose(c.p, q.setFromEuler(c.r), um)
        malha.setMatrixAt(i, m)
      })
      malha.instanceMatrix.needsUpdate = true
    },
  }
}

export function criarParabens({ cena, nav, casa, gente, cam }) {
  const som = criarSom()
  const confete = criarConfete(cena)
  const mesa = casa.mesa
  let ativo = null
  // the head of the table (Luan's spot) and the room the rings stay in: the old house's west end and kitchen unless
  // the house says (casa_assada.js)
  const CABECEIRA = mesa.cabeceira ?? { x: mesa.x - mesa.w / 2 - 0.65, z: mesa.z, giro: Math.PI / 2 }
  const LIM = mesa.limites ?? [12.3, 0.3, 23.7, 7.7]

  // the standing spots: rings round the table, 0.62 m apart, facing it, only where one can stand
  // the inner ring fills first, the last one partly used spread evenly round the table
  function spots(n) {
    const lista = []
    for (let anel = 0; anel < 4 && lista.length < n; anel++) {
      const doAnel = []
      const ax = mesa.w / 2 + 0.75 + anel * 0.7, az = mesa.d / 2 + 0.75 + anel * 0.7
      const perimetro = Math.PI * (3 * (ax + az) - Math.sqrt((3 * ax + az) * (ax + 3 * az)))
      const n = Math.floor(perimetro / 0.62)
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + anel * 0.3
        const x = mesa.x + Math.cos(a) * ax, z = mesa.z + Math.sin(a) * az
        // the head of the table is Luan's
        if (anel === 0 && Math.hypot(x - CABECEIRA.x, z - CABECEIRA.z) < 0.55) continue
        if (!nav.andavel(x, z) || x < LIM[0] || x > LIM[2] || z < LIM[1] || z > LIM[3]) continue
        doAnel.push({ comodo: mesa.comodo ?? "cozinha", x, z, giro: Math.atan2(mesa.x - x, mesa.z - z) })
      }
      const falta = n - lista.length
      if (doAnel.length <= falta) lista.push(...doAnel)
      else for (let i = 0; i < falta; i++) lista.push(doAnel[Math.floor((i * doAnel.length) / falta)])
    }
    return lista
  }

  function comecar({ nome, motivo = "" }, t) {
    if (ativo) return
    ativo = { nome: String(nome || "").slice(0, 32), motivo: String(motivo || "").slice(0, 60), fase: "juntando", desde: t, batidas: 0 }
    gente.reunir(spots([...gente.pessoas.values()].filter((p) => !p.saindo).length))
    for (const v of casa.velas) v.visible = true
    cam.estado.evento = { centro: [mesa.x, 0.6, mesa.z], raio: 4.4, altura: 5.2 }
    cam.modo = "drone"
  }

  // the chants: [fase, beats, text], each beat a hop of everyone (alternating halves, all on the last)
  const GRITOS = [
    ["pique", 5, PARABENS.pique],
    ["hora", 5, PARABENS.hora],
    ["ratimbum", 3, PARABENS.ratimbum],
    ["nome", 3, null],
  ]
  function atualizar(t, dt) {
    confete.atualizar(t, dt)
    if (!ativo) return
    const a = ativo
    const k = t - a.desde
    const reunidos = gente.reunidos()
    if (a.fase === "juntando") {
      const indo = [...gente.pessoas.values()].filter((p) => p.quer?.evento || (p.lugar?.evento && p.estado !== "no_lugar")).length
      // most of them there, or 35 s: the tune
      if ((k > 6 && indo <= Math.max(1, reunidos.length * 0.15)) || k > 35) {
        a.fase = "cantando"
        a.desde = t
        a.dur = som.melodia()
      }
    } else if (a.fase === "cantando") {
      // swaying on the beat
      const beat = Math.floor(k / (BATIDA * 3))
      if (beat !== a.batidas) {
        a.batidas = beat
        reunidos.forEach((p, i) => (i + beat) % 4 === 0 && gente.pular(p, t, 0.12))
      }
      if (k > a.dur + 0.3) {
        a.fase = "pique"
        a.desde = t
        a.batidas = -1
        a.grito = 0
      }
    } else if (a.fase === "fim") {
      if (k > 6) {
        gente.dispersar()
        cam.estado.evento = null
        // the candles lit again a little later (another cake, another party)
        setTimeout(() => casa.velas.forEach((v) => (v.visible = true)), 20000)
        ativo = null
      }
    } else {
      // the chants, one beat every 0.62 s
      const [, batidas] = GRITOS[a.grito]
      const b = Math.floor(k / 0.62)
      if (b !== a.batidas && b < batidas) {
        a.batidas = b
        const ultimo = b === batidas - 1
        som.batida(ultimo)
        reunidos.forEach((p, i) => (ultimo || (i + b) % 2 === 0) && gente.pular(p, t + Math.random() * 0.06, ultimo ? 0.38 : 0.24))
        if (GRITOS[a.grito][0] === "ratimbum" && ultimo) {
          confete.estourar(mesa.x, mesa.y + 0.9, mesa.z, t)
          for (const v of casa.velas) v.visible = false
          som.final()
        }
      }
      if (b >= batidas + 1) {
        a.grito++
        a.desde = t
        a.batidas = -1
        if (a.grito >= GRITOS.length) {
          a.fase = "fim"
          a.desde = t
        } else a.fase = GRITOS[a.grito][0]
      }
    }
  }

  return {
    comecar,
    atualizar,
    CABECEIRA,
    get ativo() {
      return ativo
    },
    // what the page writes now: the title all along, the chant's words on its beats
    letreiro() {
      if (!ativo) return null
      const a = ativo
      const titulo = PARABENS.titulo.replace("{nome}", a.nome)
      if (a.fase === "juntando") return { titulo, motivo: a.motivo, grande: PARABENS.juntando, fase: a.fase }
      if (a.fase === "cantando") return { titulo, motivo: a.motivo, grande: PARABENS.cantando, fase: a.fase }
      if (a.fase === "fim") return { titulo, motivo: a.motivo, grande: null, fase: a.fase }
      const [fase, , texto] = GRITOS[a.grito] ?? []
      if (!fase || a.batidas < 0) return { titulo, motivo: a.motivo, grande: null, fase }
      const palavra = fase === "nome" ? a.nome.toUpperCase() : texto
      return { titulo, motivo: a.motivo, grande: palavra, fase, pulso: (performance.now() / 1000 - a.desde) % 0.62 }
    },
  }
}
