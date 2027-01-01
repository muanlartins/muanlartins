// The cake handed out (festa/aniversario.js; Luan, 2027-01-01: "distribuir o bolo"): the first slice to whoever the
// birthday's person picked, who comes up to the table for it; then everyone, in short lines before it, each taking a
// plate that goes from the cake to their hands and back to their place with it, the cake smaller as it goes.
//
// criarServico({ gente, mundo, som, faiscas, cena, fatia(), cortar(fracao) }) → { comecar(t, { primeiro, servem }),
//   atualizar(t) → { fim, primeiro: when the first one got theirs, or 0 } }
// `fora`: who isn't served (whose birthday it is: they serve); `servem`: the characters behind the table, [{ lado (the line's), boneco }], whose hand goes with each plate.
import * as THREE from "three"

const suave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const NA_MESA = 1.0 // where one stands to be served (the set's z), and the next one
const NA_VEZ = 1.52
const VOO = 0.5

export function criarServico({ gente, mundo, som, faiscas, cena, fatia, cortar }) {
  let s = null
  const giroDaMesa = 0 // the set faces the yard (−z): toward the table is the world's +z
  const mandar = (p, x, z) => {
    p.lugar.volta ??= { x: p.lugar.x, z: p.lugar.z, giro: p.lugar.giro }
    const m = mundo(x, z)
    Object.assign(p.lugar, { x: m.x, z: m.z, giro: giroDaMesa })
  }
  const devolver = (p) => p.lugar?.volta && (Object.assign(p.lugar, p.lugar.volta), (p.lugar.volta = null))
  const chegou = (p) => p.lugar && p.estado === "no_lugar" && !p.andava && Math.hypot(p.lugar.x - p.x, p.lugar.z - p.z) < 0.08

  function comecar(t, { primeiro = null, servem = [], fora = null } = {}) {
    const todos = gente.comLugar()
    // more people, more lines: a party of eighty is served in the time of one of thirty
    const lados = todos.length > 44 ? [0.72, -0.72, 1.4, -1.4] : [0.72, -0.72]
    s = { desde: t, primeiro, entregue: 0, total: Math.max(1, todos.length), servidos: 0, filas: lados.map((x) => ({ x, gente: [] })), voando: [], servem, fora, solto: false }
    const p = primeiro && gente.pessoas.get(primeiro)
    if (p?.lugar?.evento) mandar(p, 0.5, NA_MESA)
    else s.primeiro = null
  }
  // a plate from the cake to their hands
  function entregar(p, t, x, dur = VOO) {
    const g = fatia()
    g.position.copy(mundo(x * 0.3, 0.1, 0.98))
    cena.add(g)
    s.voando.push({ p, g, de: g.position.clone(), t, dur, x })
  }
  function atualizar(t) {
    if (!s) return { fim: true, primeiro: 0 }
    const k = t - s.desde
    for (let i = s.voando.length - 1; i >= 0; i--) {
      const v = s.voando[i], e = Math.min(1, (t - v.t) / v.dur)
      const giro = v.p.giro ?? 0
      const ate = new THREE.Vector3(v.p.x + Math.sin(giro) * 0.3, 0.72, v.p.z + Math.cos(giro) * 0.3)
      v.g.position.lerpVectors(v.de, ate, suave(e))
      v.g.position.y += Math.sin(e * Math.PI) * 0.22
      // whoever serves that side reaches over with it, half the way
      const quem = s.servem.find((q) => Math.sign(q.lado) === Math.sign(v.x)) ?? null
      quem?.boneco?.alcancar(e < 0.6 ? { R: v.g.position } : {})
      if (e < 1) continue
      s.voando.splice(i, 1)
      v.g.removeFromParent()
      if (!v.p.saindo && v.p.lugar) gente.darPrato(v.p, v.g)
      s.servidos++
      som.plim(s.servidos % 7)
      cortar(s.servidos / s.total)
      if (v.primeiro) s.entregue = t
      v.p.servido = s
    }
    // the first one alone, without hurry
    if (s.primeiro && !s.solto) {
      const p = gente.pessoas.get(s.primeiro)
      if (!p?.lugar?.evento) s.solto = true
      else if (!s.indo && (chegou(p) || k > 7)) {
        s.indo = true
        entregar(p, t, 0.5, 1.1)
        s.voando.at(-1).primeiro = true
      } else if (s.entregue && t - s.entregue > 3.4) {
        devolver(p)
        s.solto = true
      }
      return { fim: false, primeiro: s.entregue }
    }
    if (!s.solto) {
      // nobody at the party to take it: said on the screen, then the lines
      if (k < 3.6) return { fim: false, primeiro: 0 }
      s.solto = true
    }
    const faltam = gente.reunidos().filter((p) => p.login !== s.fora && !p.prato && p.servido !== s && !s.filas.some((f) => f.gente.includes(p)) && !s.voando.some((v) => v.p === p))
    for (const f of s.filas) {
      // whoever left the party leaves the line
      f.gente = f.gente.filter((p) => p.lugar?.evento && !p.saindo)
      while (f.gente.length < 2 && faltam.length) {
        let melhor = 0
        const m = mundo(f.x, NA_VEZ)
        faltam.forEach((p, i) => Math.hypot(p.x - m.x, p.z - m.z) < Math.hypot(faltam[melhor].x - m.x, faltam[melhor].z - m.z) && (melhor = i))
        const p = faltam.splice(melhor, 1)[0]
        f.gente.push(p)
        p.naVezDesde = t
      }
      f.gente.forEach((p, i) => mandar(p, f.x + (i ? Math.sign(f.x) * 0.16 : 0), i ? NA_VEZ : NA_MESA))
      const p = f.gente[0]
      if (p && (chegou(p) || t - p.naVezDesde > 9)) {
        if (!p.pegando) p.pegando = t, entregar(p, t, f.x)
        else if (p.prato || t - p.pegando > 1.5) {
          p.pegando = 0
          devolver(p)
          f.gente.shift()
          if (f.gente[0]) f.gente[0].naVezDesde = t
        }
      }
    }
    const fim = !faltam.length && s.filas.every((f) => !f.gente.length) && !s.voando.length
    return { fim, primeiro: s.entregue }
  }
  /** Everyone back to their places, whoever hadn't got theirs served there (the time is up, or the dock went on). */
  function parar() {
    if (!s) return
    for (const v of s.voando) v.g.removeFromParent()
    for (const q of s.servem) q.boneco?.alcancar({})
    for (const p of gente.comLugar()) {
      devolver(p)
      p.pegando = 0
      if (p.login !== s.fora && !p.prato && p.estado === "no_lugar") gente.darPrato(p, fatia())
    }
    cortar(1)
    s = null
  }
  void faiscas
  return { comecar, atualizar, parar }
}
