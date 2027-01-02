// The room waiting for a game, over any of the games' scenes: the list of who's here (whoever asked to play first, in
// their order) and a camera that goes from the wide shot to the people up close, a few at a time, their names over them.
// Whoever has just come in is the next stop. It takes the scene's own people: every scene gives its crowd a `lugar`.
import { el, mostrar } from "./tela.js"
import { limitar } from "./cena3d.js"

const LARGA = 5 // seconds on the scene's own wide shot, between rounds of close-ups
const PARADA = 4.5
const CABEM = 12 // rows in a column
const MAX = 2 * CABEM
const LIVRE = 0.23 // tan of half the angle left between the invitation and the list, at FOV
const FOV = 30

/** { ligar(c, larga), desligar(), por({ gente, querem, jogam }) }: `jogam`, who is in the game being called; the others
 *  only watch. `soConta`: the scene shows them, each with a name, so there the list is only how many. */
export function criarLobby(palco) {
  const caixa = el("div", "l-lista")
  const titulo = el("h2", "cortado")
  const lista = el("ol")
  caixa.append(titulo, lista)
  const nomes = el("div", "l-nomes")
  let c = null
  let solta = []
  let agora = { gente: [], querem: [] }
  let conhecidos = null // who was here already: only who comes after is news
  let novos = []
  const linhas = new Map()

  function por({ gente = [], querem = [], jogam = null, soConta = false }) {
    agora = { gente, querem, jogam, soConta }
    if (!c) return
    if (conhecidos) novos.push(...gente.filter((g) => !conhecidos.has(g)))
    conhecidos = new Set(gente)
    const antes = jogam ?? querem
    const ordem = [...antes, ...gente.filter((g) => !antes.includes(g))]
    const cabem = ordem.length > MAX ? ordem.slice(0, MAX - 1) : ordem
    titulo.textContent = jogam ? `No jogo: ${jogam.length}` : `Na sala: ${gente.length}`
    caixa.classList.toggle("so-conta", soConta && Boolean(jogam))
    caixa.classList.toggle("duas", cabem.length > CABEM)
    mostrar(caixa, gente.length > 0)
    for (const [l, e] of linhas) if (!cabem.includes(l)) e.remove(), linhas.delete(l)
    cabem.forEach((l, i) => {
      let e = linhas.get(l)
      if (!e) {
        e = el("li", "cortado")
        e.append(el("b"), el("span", "n", l), el("span", "q"))
        linhas.set(l, e)
      }
      const vez = !jogam && i < querem.length
      e.classList.toggle("quer", vez)
      e.children[0].textContent = vez ? `${i + 1}º` : ""
      e.children[2].textContent = vez ? "quer jogar" : jogam && i >= jogam.length ? "assistindo" : ""
      if (lista.children[i] !== e) lista.insertBefore(e, lista.children[i] ?? null)
    })
    lista.querySelector(".mais")?.remove()
    if (cabem.length < ordem.length) lista.append(el("li", "mais cortado", `e mais ${ordem.length - cabem.length}`))
  }

  // ---------- the camera ----------
  let larga = null
  let resta = 0
  let fila = []
  let alvo = []
  const etiquetas = new Map()
  const presentes = () => c.atores().filter((a) => a.lugar && a.raiz.visible)
  /** The side somebody is filmed from: the front, or square on for a crowd that faces deitado the set (the club's). */
  const lado = (a) => (Math.abs(a.giro) > 0.9 ? (Math.sign(a.giro) * Math.PI) / 2 : 0)
  /** Where they stand in that shot: deitado it, and how near. */
  const deitado = (a, g) => a.pos.x * Math.cos(g) - a.pos.z * Math.sin(g)
  const perto = (a, g) => a.pos.x * Math.sin(g) + a.pos.z * Math.cos(g)
  /** Neighbours in one shot: up to three, side by side and at about the same distance. */
  function grupos() {
    const l = presentes()
      .map((a) => ({ a, g: lado(a), x: deitado(a, lado(a)), z: perto(a, lado(a)) }))
      .sort((p, q) => p.g - q.g || p.x - q.x)
    const feitos = []
    for (const p of l) {
      const u = feitos.find((f) => f.length < 3 && f[0].g === p.g && p.x - f.at(-1).x < 1.15 && Math.abs(p.a.pos.y - f[0].a.pos.y) < 0.6 && Math.abs(p.z - f[0].z) < 0.8)
      if (u) u.push(p)
      else feitos.push([p])
    }
    return feitos.map((f) => f.map((p) => p.a))
  }
  function filmar(g) {
    alvo = g
    const r = lado(g[0])
    const xs = g.map((a) => deitado(a, r))
    const meio = (Math.min(...xs) + Math.max(...xs)) / 2
    const alto = Math.max(...g.map((a) => a.altura))
    const y = g.reduce((s, a) => s + a.pos.y, 0) / g.length + alto * 0.62
    const z = Math.max(...g.map((a) => perto(a, r)))
    const d = Math.max((alto * 0.8) / 0.268, (Math.max(...xs) - Math.min(...xs)) / 2 / LIVRE + 1.9)
    const no = (x, h, n) => [x * Math.cos(r) + n * Math.sin(r), h, -x * Math.sin(r) + n * Math.cos(r)]
    c.corte(no(meio - 0.25, y + 0.12, z + d), no(meio, y, z), FOV)
    c.desliza(no(meio + 0.2, y + 0.05, z + d * 0.94), no(meio, y, z), FOV, PARADA + 1, "linear")
    for (const a of g) a.cara("feliz").tocar("acenar", { uma: true, depois: "em_pe" }), (a.vida = c.relogio.t + PARADA)
  }
  function proxima() {
    const chegou = novos.map((l) => presentes().find((a) => a.login === l)).filter(Boolean)
    novos = novos.filter((l) => agora.gente.includes(l) && !chegou.some((a) => a.login === l))
    if (chegou.length) {
      const g = grupos().find((x) => x.includes(chegou[0])) ?? [chegou[0]]
      novos.push(...chegou.filter((a) => !g.includes(a)).map((a) => a.login))
      resta = PARADA
      return filmar(g)
    }
    // whoever left since the round was planned isn't filmed
    let g = null
    while (!g?.length && fila.length) g = fila.shift().filter((a) => presentes().includes(a))
    resta = g?.length ? PARADA : LARGA
    if (g?.length) return filmar(g)
    alvo = []
    fila = grupos()
    c.corte(...larga())
  }
  function etiquetar() {
    for (const [a, e] of etiquetas) if (!alvo.includes(a)) e.remove(), etiquetas.delete(a)
    alvo.forEach((a, i) => {
      let e = etiquetas.get(a)
      if (!e) {
        e = el("div", "l-nome cortado", a.login)
        nomes.append(e)
        etiquetas.set(a, e)
      }
      const p = c.naTela([a.pos.x, a.pos.y + a.altura * 1.06, a.pos.z])
      // neighbours' names take turns in height, so long ones don't cover each other
      const x = limitar(p.x, 520 + e.offsetWidth / 2, 1390 - e.offsetWidth / 2)
      e.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${(p.y - (i % 2) * 58).toFixed(1)}px)`
    })
  }

  return {
    por,
    /** `aberta`: the scene's own wide shot for this (or a function that gives it, for one that follows who's there); without one, the shot it's on, moved to the middle of what the list leaves. */
    ligar(cena, aberta) {
      if (c === cena) return
      this.desligar()
      c = cena
      palco.append(caixa, nomes)
      const { olho, alvo: mira, fov } = c.cam
      const parada = [[olho.x - mira.x, olho.y, olho.z], [0, mira.y, mira.z], fov]
      larga = typeof aberta === "function" ? aberta : () => aberta ?? parada
      c.corte(...larga())
      resta = 2.5 // the first round comes soon
      por(agora)
      solta = [
        c.aCada((dt) => {
          resta -= dt
          if (resta <= 0) proxima()
        }),
        c.depois(etiquetar),
      ]
    },
    desligar() {
      if (!c) return
      solta.forEach((f) => f())
      solta = []
      c = null
      conhecidos = null
      alvo = []
      fila = []
      novos = []
      etiquetas.clear()
      nomes.replaceChildren()
      nomes.remove()
      caixa.remove()
    },
  }
}
