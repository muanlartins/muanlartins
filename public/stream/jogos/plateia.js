// What the games where the whole room plays share (bomba.js, desenho.js): everyone who's here on the set's own places,
// living a little on their own, called down to play and sent back with a jump, and the labels over people's heads.
import { sorte, um } from "./cena3d.js"
import { el } from "./tela.js"

const HUMORES = {
  espera: [["em_pe", "sorriso"], ["trocar_peso", "neutro"], ["conversar", "sorriso"], ["trocar_peso", "sorriso"], ["em_pe", "neutro"]],
  atenta: [["em_pe", "neutro"], ["trocar_peso", "confiante"], ["em_pe", "sorriso"], ["conversar", "sorriso"]],
  tensa: [["em_pe", "grito2"], ["trocar_peso", "triste"], ["em_pe", "neutro"]],
  festa: [["vibrar", "grito"], ["alegria", "riso"], ["acenar_alto", "sorriso"], ["pular_de_alegria", "grito"], ["rir", "riso"]],
}

/**
 * `lugares`: the marks, best first. An actor's `onde` is "casa" at their place, anything else while a scene has them.
 * { gente(lista), ator(login), mudar(a, serve, opts), humor(nome, ja), tirar(a), casa(a), pular(a, para, opts), ocupado }
 */
export function criarPlateia({ c, som, lugares, max = 24, olhar, aoChegar = () => {} }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const ocupado = new Map() // login → place, theirs even while they play
  const tomados = new Set() // built again by the scene, in other clothes: not in the crowd meanwhile
  let humor = "espera"
  const ator = (l) => {
    const a = c.gente.get(l)?.ator
    return a?.lugar ? a : null
  }
  const atores = () => [...ocupado.keys()].map(ator).filter(Boolean)
  function animar(a) {
    const [clipe, exp] = um(HUMORES[humor])
    a.cara(exp).tocar(clipe, { de: sorte(0, 2), vel: sorte(0.85, 1.12), transicao: 0.45 })
    a.vida = c.relogio.t + sorte(3.5, 9)
  }
  c.aCada((dt, t) => {
    for (const a of atores()) if (a.onde === "casa" && t > a.vida && !a.uma) animar(a)
  })
  function sossegar(a) {
    a.onde = "casa"
    a.solto = a.rente = false
    a.pos.set(a.lugar.x, a.lugar.y, a.lugar.z)
    a.giro = a.lugar.giro
    a.olha(olhar)
    a.vida = 0
  }
  async function chegar(login) {
    const livre = lugares.find((l) => ![...ocupado.values()].includes(l))
    if (!livre || ocupado.size >= max) return
    ocupado.set(login, livre)
    const a = await c.pessoa(login)
    if (!a) return ocupado.delete(login)
    if (!ocupado.has(login)) return c.sair(login)
    a.lugar = livre
    sossegar(a)
    a.raiz.visible = true
    if (!aoChegar(a)) {
      c.anima(0.55, (k) => a.onde === "casa" && (a.pos.y = livre.y + (1 - k) * 1.3), { suave: "quica", fica: true })
      a.cara("feliz").tocar("acenar", { uma: true, depois: "em_pe" })
    }
    som?.pop(ocupado.size)
  }
  /** A jump from where they are to `para`. */
  async function pular(a, para, { giro = 0, alto = 1, dur = 0.7, atraso = 0, cara = "feliz" } = {}) {
    if (atraso) await c.espera(atraso, { fica: true })
    const vez = (a.salto = (a.salto ?? 0) + 1)
    a.solto = true
    a.cara("grito").tocar("pulo_ar", { transicao: 0.12 })
    const de = a.pos.clone()
    const g0 = a.giro
    await c.anima(dur, (k) => {
      if (vez !== a.salto) return
      a.pos.lerpVectors(de, para, k)
      a.pos.y += Math.sin(k * Math.PI) * alto
      a.giro = g0 + (giro - g0) * k
    }, { suave: "linear", fica: true })
    if (vez !== a.salto) return false
    a.solto = false
    a.cara(cara).tocar("pulo_pousa", { uma: true, vel: 1.4, transicao: 0.08, depois: "em_pe" })
    return true
  }
  return {
    ocupado, ator, atores, pular,
    /** Off the crowd and built again (another outfit: the scene's `c.vestir` decides): the actor, for the scene to place. */
    async tomar(login) {
      tomados.add(login)
      ocupado.delete(login)
      c.sair(login)
      const a = await c.pessoa(login)
      return tomados.has(login) ? a : null
    },
    /** Everyone taken goes back but `menos`. */
    devolverTodos(aqui, menos = null) {
      for (const l of [...tomados]) if (l !== menos) this.devolver(l, aqui.includes(l))
    },
    /** The other way: into the crowd in the crowd's clothes, if they're still here. */
    devolver(login, aqui = true) {
      if (!tomados.delete(login)) return
      c.sair(login)
      if (aqui) chegar(login)
    },
    /** Whoever is in `ficam` (they play) stays even off the list. */
    gente(lista, ficam = []) {
      const quer = new Set([...ficam, ...lista])
      for (const l of [...ocupado.keys()]) if (!quer.has(l)) ocupado.delete(l), c.sair(l)
      for (const l of quer) if (!ocupado.has(l) && !tomados.has(l)) chegar(l)
    },
    humor(nome, ja = 0.6) {
      humor = nome
      for (const a of atores()) if (a.onde === "casa") a.vida = c.relogio.t + sorte(0, ja)
    },
    /** To another free place, one that `serve`s (it's given the place), if there is one. */
    async mudar(a, serve, opts = {}) {
      const livre = a.onde === "casa" && lugares.find((l) => serve(l) && ![...ocupado.values()].includes(l))
      if (!livre) return
      ocupado.set(a.login, (a.lugar = livre))
      a.onde = "indo"
      if (await pular(a, V(livre.x, livre.y, livre.z), { giro: livre.giro, ...opts })) if (a.onde === "indo") sossegar(a)
    },
    /** Other places for everybody (another set): whoever is at home is at the new one at once. */
    mudarLugares(novos) {
      lugares = novos
      let i = 0
      for (const l of ocupado.keys()) {
        ocupado.set(l, novos[i % novos.length])
        const a = c.gente.get(l)?.ator
        if (a) a.lugar = novos[i % novos.length]
        if (a?.onde === "casa") sossegar(a)
        i++
      }
    },
    /** At their own place at once, without the jump: the camera isn't looking. */
    emCasa(a) {
      a.salto = (a.salto ?? 0) + 1
      sossegar(a)
    },
    /** Back to their own place. */
    async casa(a, opts = {}) {
      if (a.onde === "casa") return
      a.onde = "indo"
      if (await pular(a, V(a.lugar.x, a.lugar.y, a.lugar.z), { giro: a.lugar.giro, ...opts })) if (a.onde === "indo") sossegar(a)
    },
  }
}

/**
 * Labels over people's heads, never one over another: por(a, content, { seg, classe }) with a text or an element,
 * por(a, null) takes it off. `chave` keeps several apart (a name, what they said).
 */
export function criarEtiquetas({ c, hud, sobe = 0.05 }) {
  const caixa = el("div", "etiquetas")
  hud.append(caixa)
  const todas = new Map()
  function por(a, conteudo, { seg = Infinity, classe = "", chave = "nome", peso = 0, em = null } = {}) {
    const id = `${a.login}|${chave}`
    let e = todas.get(id)
    if (conteudo === null) return e?.e.remove(), void todas.delete(id)
    if (!e) {
      e = { a, e: el("div"), peso }
      caixa.append(e.e)
      todas.set(id, e)
    }
    e.a = a
    e.em = em // somewhere of its own (a desk's front), not over their head
    e.e.replaceChildren(conteudo)
    e.e.className = `etiqueta ${classe}`
    e.w = e.h = null
    e.ate = c.relogio.t + seg
  }
  c.depois(() => {
    const postas = []
    // the nearest first, a name before what's said over it
    for (const [id, e] of [...todas].sort(([, p], [, q]) => p.peso - q.peso || q.a.pos.z - p.a.pos.z)) {
      const { a } = e
      if (c.relogio.t > e.ate || !a.raiz.visible) {
        e.e.remove()
        todas.delete(id)
        continue
      }
      const p = c.naTela(e.em ?? [a.pos.x, a.pos.y + a.altura + sobe, a.pos.z])
      e.w ??= e.e.offsetWidth
      e.h ??= e.e.offsetHeight
      const x = Math.min(1910 - e.w / 2, Math.max(10 + e.w / 2, p.x))
      let y = p.y
      for (let k = 0; k < 10; k++) {
        const o = postas.find((o) => Math.abs(o.x - x) < (o.w + e.w) / 2 + 4 && Math.abs(o.y - y) < (o.h + e.h) / 2 + 2)
        if (!o) break
        y = o.y - (o.h + e.h) / 2 - 3
      }
      postas.push({ x, y, w: e.w, h: e.h })
      const fora = p.x < -60 || p.x > 1980 || !p.frente
      e.e.style.visibility = fora ? "hidden" : ""
      e.e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`
    }
  })
  return { por, limpar: (chave = "nome") => [...todas].forEach(([id, e]) => id.endsWith(`|${chave}`) && (e.e.remove(), todas.delete(id))) }
}
