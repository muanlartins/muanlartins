// The viewers on the balcony, each on their own (Luan, 2027-01-01: "deve ser livre, melhor focada"): nobody has a place.
// They walk where they like near the run, stop at the rail over their own trap when he's coming to it, chat in pairs,
// throw things, and each takes what happens at their own moment.
import { limitar, sorte, um } from "../cena3d.js"

export const TAMANHO = 1.72 // bigger than him: they're farther, and it's their faces people look for
const CHAO = 5.45
const GRADE = -4.0 // at the rail
const FUNDO = -5.35
const SOZINHO = [["trocar_peso", "sorriso"], ["em_pe", "confiante"], ["trocar_peso", "neutro"], ["beber", "sorriso"], ["no_telefone", "neutro"], ["passinho", "sorriso"], ["bater_palmas", "sorriso"], ["acenar_alto", "grito"], ["bracos_abertos", "confiante"]]
const CHAMA = [["chamar_da_grade", "grito"], ["acenar_alto", "grito"], ["bater_palmas", "riso"]]
const REACOES = {
  festa: [["vibrar", "grito"], ["alegria", "riso"], ["musculos", "confiante"], ["pular_de_alegria", "grito"], ["rir", "riso"], ["passinho", "riso"], ["bater_palmas", "riso"]],
  pena: [["inconformado", "triste"], ["reclamar", "triste"], ["emburrado", "triste"], ["nao", "triste"], ["bracos_abertos", "triste"]],
  susto: [["bracos_abertos", "grito2"], ["inconformado", "grito2"], ["reclamar", "grito"]],
}
const curva = (d) => Math.atan2(Math.sin(d), Math.cos(d))

export function criarTorcida({ c, retratos, largo }) {
  const V = (x, y, z) => new c.THREE.Vector3(x, y, z)
  const todos = new Map()
  const agora = () => c.relogio.t
  let alvo = { x: 1, y: 1 }
  let pose = false // the camera is on somebody: nobody walks across it
  const foco = V(0, 1, 0)

  function tocar(p, [clipe, exp], seg) {
    p.a.cara(exp).tocar(clipe, { de: sorte(0, 1), vel: sorte(0.92, 1.1), transicao: 0.28 })
    p.ate = agora() + seg
  }
  /** A free spot near `x`: no two people on the same one. */
  function vaga(p, x, z) {
    for (let k = 0; k < 9; k++) {
      const q = limitar(x + (k ? (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.55 : 0), 0.4, largo - 0.4)
      if (![...todos.values()].some((o) => o !== p && Math.abs(o.x - q) < 0.95 && Math.abs(o.z - z) < 0.75)) return q
    }
    return limitar(x + sorte(-2, 2), 0.4, largo - 0.4)
  }
  /** Somewhere around him that nobody has: the emptiest of a few draws. */
  function folga(p, de = -6, ate = 6.5) {
    let melhor = null
    for (let k = 0; k < 7; k++) {
      const x = limitar(alvo.x + sorte(de, ate), 0.4, largo - 0.4)
      let perto = 9
      for (const o of todos.values()) if (o !== p) perto = Math.min(perto, Math.abs(o.x - x))
      if (!melhor || perto > melhor.perto) melhor = { x, perto }
    }
    return melhor.x
  }
  function ir(p, x, z, depois = null) {
    p.z = z
    p.x = vaga(p, x, z)
    p.depois = depois
    p.anda = true
    p.par = null
  }
  const vira = (p) => Math.atan2((alvo.x - p.a.pos.x) * 0.3, 7)
  function decidir(p, armadilhas) {
    const { a } = p
    // what they left on the track, when he's about to get there
    const minha = armadilhas.filter((m) => m.dono === a.login && m.x - alvo.x > -0.5 && m.x - alvo.x < 7).sort((m, n) => m.x - n.x)[0]
    if (minha && p.viu !== `${minha.lugar}|${p.vida}`) {
      p.viu = `${minha.lugar}|${p.vida}`
      return ir(p, minha.x, GRADE, () => (a.olha(V(minha.x, minha.y, 0)), tocar(p, um(CHAMA), sorte(2.2, 3.6))))
    }
    const r = Math.random()
    if (r < 0.24) {
      const o = [...todos.values()].filter((o) => o !== p && !o.anda && !o.par && !o.presa && Math.abs(o.a.pos.x - a.pos.x) < 3.5).sort((m, n) => Math.abs(m.a.pos.x - a.pos.x) - Math.abs(n.a.pos.x - a.pos.x))[0]
      if (o) {
        const lado = a.pos.x < o.a.pos.x ? -1 : 1
        const seg = sorte(2.6, 5)
        o.ate = agora() + seg + 1.5
        return ir(p, o.a.pos.x + lado * 0.95, o.a.pos.z, () => {
          if (o.anda || o.presa) return
          for (const [q, w, s] of [[p, o, -lado], [o, p, lado]]) {
            q.par = w
            q.quer = s * 1.15
            q.a.olha(V(w.a.pos.x, CHAO + 1, w.a.pos.z))
            tocar(q, q === p ? ["conversar", "sorriso"] : um([["rir", "riso"], ["sim", "sorriso"], ["conversar", "sorriso"]]), seg)
          }
        })
      }
    }
    if (r < 0.68 || Math.abs(a.pos.x - alvo.x) > 6) return ir(p, folga(p), Math.random() < 0.6 ? GRADE - sorte(0, 0.25) : sorte(FUNDO, GRADE - 0.5))
    a.olha(foco)
    p.quer = null
    tocar(p, um(SOZINHO), sorte(2.5, 6.5))
  }

  return {
    todos,
    por(a, i) {
      a.raiz.scale.setScalar(TAMANHO)
      a.quadrilDele ??= a.quadril
      a.quadril = a.quadrilDele * TAMANHO
      a.luz = 1
      // (nobody sees their shadow up there; whoever goes down to run has one again)
      a.raiz.traverse((o) => o.castShadow && (o.userData.faz = true))
      c.semSombra(a)
      a.pos.set(sorte(1, 12), CHAO, sorte(FUNDO, GRADE))
      const p = { a, i, x: a.pos.x, z: a.pos.z, anda: false, ate: 0, vida: 0, quer: null, par: null, depois: null, presa: false, passo: sorte(0.86, 1.3) }
      todos.set(a.login, p)
      retratos.por(a, i)
      a.olha(foco)
      tocar(p, um(SOZINHO), sorte(0.5, 3))
    },
    /** Out of the balcony, as it was built (to run). */
    tirar(login) {
      const p = todos.get(login)
      if (!p) return null
      todos.delete(login)
      retratos.tirar(p.i)
      p.a.semSombra = false
      p.a.raiz.traverse((o) => (o.castShadow = Boolean(o.userData.faz)))
      p.a.raiz.scale.setScalar(1)
      p.a.quadril = p.a.quadrilDele
      p.a.olha(null)
      return p
    },
    /** All of them at once to where he is (a cut hides it). */
    juntar(x) {
      pose = false
      for (const p of todos.values()) {
        p.presa = p.anda = false
        p.par = p.depois = p.quer = null
        p.vida++
        if (Math.abs(p.a.pos.x - x) > 9) {
          p.z = Math.random() < 0.6 ? GRADE : sorte(FUNDO, GRADE - 0.5)
          alvo.x = x
          p.x = vaga(p, folga(p), p.z)
          p.a.pos.set(p.x, CHAO, p.z)
        }
        p.a.giro = vira(p)
        p.a.olha(foco)
        tocar(p, um(SOZINHO), sorte(0.3, 3))
      }
    },
    reagir(tipo, { so = null, menos = null, parte = 1 } = {}) {
      for (const p of todos.values()) {
        if ((so && p.a.login !== so) || p.a.login === menos || p.presa || Math.random() > parte) continue
        const faz = () => {
          if (p.presa || pose || (p.anda && Math.abs(p.a.pos.x - alvo.x) > 8)) return
          p.anda = false
          p.par = p.depois = p.quer = null
          p.x = p.a.pos.x
          p.z = p.a.pos.z
          p.a.olha(foco)
          tocar(p, um(REACOES[tipo]), sorte(1.3, 2.8))
        }
        so ? faz() : c.espera(sorte(0, 0.55), { fica: true }).then(faz)
      }
    },
    /** Two (or one) at the rail for a close look, the rest out of the picture's way. → where the camera looks. */
    posar(login, junto = null) {
      const p = todos.get(login)
      const q = junto && todos.get(junto)
      if (!p) return null
      const x = limitar(Math.round(p.a.pos.x - 0.5) + 0.5, 1.5, largo - 1.5)
      const poe = (p, dx, lista) => {
        Object.assign(p, { presa: true, anda: false, x: x + dx, z: GRADE, par: null, depois: null, quer: -dx * 0.5 })
        p.a.pos.set(p.x, CHAO, p.z)
        p.a.giro = p.quer
        p.a.olha(V(x, CHAO + 1, 3))
        tocar(p, um(lista), 9)
      }
      const jeitos = [["vibrar", "grito"], ["alegria", "riso"], ["musculos", "confiante"], ["bater_palmas", "riso"]]
      poe(p, q ? -0.55 : 0, jeitos)
      if (q) poe(q, 0.62, [["bater_palmas", "riso"], ["alegria", "riso"], ["vibrar", "grito"]])
      // the others: to the sides, cheering where they stand
      pose = true
      let n = 0
      for (const o of todos.values()) {
        if (o.presa) continue
        o.anda = false
        o.par = o.depois = o.quer = null
        const perto = 1.55 + (q ? 0.6 : 0)
        if (Math.abs(o.a.pos.x - x) < perto) o.a.pos.x = limitar(x + (n++ % 2 ? 1 : -1) * (perto + sorte(0.1, 1.6)), 0.4, largo - 0.4)
        o.x = o.a.pos.x
        o.z = o.a.pos.z
        tocar(o, um(REACOES.festa), 9)
      }
      return { x, y: CHAO, z: GRADE }
    },
    /** Where `login`'s hand is now, about: a thing already thrown leaves from it. */
    mao(login, x) {
      const p = todos.get(login)
      const perto = p && Math.abs(p.a.pos.x - x) < 9
      return perto ? V(p.a.pos.x + 0.25, CHAO + 1.25, p.a.pos.z + 0.3) : V(limitar(x + sorte(-2, 2), 0.4, largo - 0.4), CHAO + 1.25, GRADE)
    },
    /** Winds up and throws; → the moment's point over the rail it leaves from, or null if they can't now. */
    async atirar(login, x) {
      const p = todos.get(login)
      if (!p || p.presa || Math.abs(p.a.pos.x - x) > 9) return null
      Object.assign(p, { anda: false, par: null, depois: null, x: p.a.pos.x, z: p.a.pos.z, quer: Math.atan2(x - p.a.pos.x, 4.5) })
      p.a.olha(V(x, 1, 0))
      p.a.cara("grito").tocar("arremessar", { uma: true, vel: 1.5, transicao: 0.12, depois: "em_pe" })
      p.ate = agora() + 1.6
      await c.espera(0.34, { fica: true })
      return V(p.a.pos.x + 0.25, CHAO + 1.25, p.a.pos.z + 0.3)
    },
    quadro(dt, { x, y, vx = 0, armadilhas }) {
      // they look where he is, and go where he's about to be
      alvo = { x: limitar(x + vx * 0.55, 0, largo), y }
      foco.set(x, y + 0.6, 0)
      for (const p of todos.values()) {
        const { a } = p
        // left far behind, and out of the picture: they come in running from its edge
        const atras = x - a.pos.x
        if (!p.presa && !pose && Math.abs(atras) > 10.5) {
          a.pos.x = limitar(x - Math.sign(atras) * sorte(8.8, 10.4), 0, largo)
          ir(p, folga(p), Math.random() < 0.6 ? GRADE : sorte(FUNDO, GRADE - 0.5))
        }
        if (p.anda) {
          const dx = p.x - a.pos.x
          const dz = p.z - a.pos.z
          const d = Math.hypot(dx, dz)
          const longe = Math.abs(a.pos.x - alvo.x) > 5 && Math.abs(vx) > 1
          const v = (longe || d > 7 ? 9 : d > 2.2 ? 3.6 : 1.5) * p.passo
          const clipe = v > 5 ? "correr" : v > 2.2 ? "trote" : "andar"
          if (a.clipe !== clipe) a.cara(v > 5 ? "grito" : "sorriso").tocar(clipe, { vel: clipe === "andar" ? 1.15 : clipe === "correr" ? 1.3 : 1, transicao: 0.2 }), a.olha(null)
          // where they were going is behind by now: on to somewhere near him
          if (longe && (p.x - alvo.x) * Math.sign(vx) < -5) ir(p, folga(p, -2), p.z)
          else if (d < v * dt + 0.02) {
            a.pos.x = p.x
            a.pos.z = p.z
            p.anda = false
            a.olha(foco)
            p.quer = null
            const f = p.depois
            p.depois = null
            f ? f() : tocar(p, um(SOZINHO), sorte(1.5, 5))
          } else {
            a.pos.x += (dx / d) * v * dt
            a.pos.z += (dz / d) * v * dt
            a.giro += curva(Math.atan2(dx, dz) - a.giro) * (1 - Math.exp(-dt * 12))
          }
          continue
        }
        a.giro += curva((p.quer ?? vira(p)) - a.giro) * (1 - Math.exp(-dt * 7))
        if (p.presa || pose) continue
        // he got away from them, or the moment is over
        if (Math.abs(a.pos.x - alvo.x) > 6) ir(p, folga(p, -3), Math.random() < 0.6 ? GRADE : sorte(FUNDO, GRADE - 0.5))
        else if (agora() > p.ate) decidir(p, armadilhas)
      }
    },
  }
}
