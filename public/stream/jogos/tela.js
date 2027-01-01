// The page pieces every live game's scene puts over its 3D (the classes are quiz.css's and danca.css's).
export const el = (tag, classe, texto) => {
  const e = document.createElement(tag)
  if (classe) e.className = classe
  if (texto !== undefined) e.textContent = texto
  return e
}
export const mostrar = (e, sim) => e.classList.toggle("vai", sim)

/** The word that slams in the middle and goes: gritar(texto, classe, ms). */
export function criarGrito(hud) {
  const grande = el("div", "d-grande")
  hud.append(grande)
  return function gritar(texto, classe = "", dura = 950) {
    grande.className = `d-grande ${classe}`
    grande.textContent = texto
    grande.getAnimations().forEach((a) => a.cancel())
    const entra = Math.min(0.5, 210 / dura)
    if (texto) grande.animate([{ opacity: 0, transform: "scale(1.7)" }, { opacity: 1, transform: "none", offset: entra }, { opacity: 1, offset: Math.max(entra, 1 - 270 / dura) }, { opacity: 0, transform: "scale(0.94)" }], { duration: dura, fill: "both", easing: "cubic-bezier(.2,.8,.2,1)" })
  }
}

/** The card that calls the phones in, with the QR: convidar(titulo, extra), convidar(null) puts it away. */
export function criarConvite(hud) {
  const chamada = el("div", "q-chamada cortado")
  hud.append(chamada)
  return function convidar(titulo, extra) {
    if (titulo) chamada.replaceChildren(el("p", "t", titulo), ...(extra ? [el("p", "e", extra)] : []), Object.assign(new Image(), { src: "jogos/qr.svg", alt: "" }), el("p", "e", "muanlartins.com.br/jogar"))
    mostrar(chamada, Boolean(titulo))
  }
}

/** The two names at the foot of the picture, with a pip per round they need: { e, por(nomes, pontos, ate), chamar(prontos) }: chamar shows who of the two has said they are there, in the pips' place until the next por. */
export function criarPlacas(hud) {
  const placas = [0, 1].map((k) => {
    const e = el("div", `d-placa cortado lado${k}`)
    const nome = el("span", "n")
    const dir = el("span", "p")
    e.append(nome, dir)
    return { e, nome, dir }
  })
  const e = el("div", "d-rodape")
  e.append(...placas.map((p) => p.e))
  hud.append(e)
  return {
    e,
    mostrar: (sim) => mostrar(e, sim),
    por(nomes, pontos, ate) {
      nomes.forEach((n, k) => {
        placas[k].nome.textContent = n
        const pips = el("span", "f-pips")
        for (let i = 0; i < ate; i++) pips.append(el("i", i < pontos[k] ? "tem" : ""))
        placas[k].dir.replaceChildren(pips)
      })
    },
    chamar(prontos) {
      placas.forEach((p, k) => {
        p.dir.replaceChildren(el("span", "e", prontos?.[k] ? "Pronto" : "Chamando…"))
        p.e.classList.toggle("frente", Boolean(prontos?.[k]))
      })
    },
    frente: (k) => placas.forEach((p, i) => p.e.classList.toggle("frente", i === k)),
  }
}

const PONTOS = new Intl.NumberFormat("pt-BR")
/** The scoreboard at the right: { e, por(j, { ganhos }) } with a game's `ranking` ([{ login, pontos, lugar }]); whoever climbed says so. */
export function criarPlacar(hud) {
  const placar = el("div", "q-placar")
  hud.append(placar)
  return { e: placar, por: porPlacar }
  function porPlacar(j, { ganhos = {} } = {}) {
    placar.replaceChildren(el("h2", "", "Placar"))
    const l = el("ol")
    const antes = new Map(j.ranking.map((x) => [x.login, x.pontos - (ganhos[x.login] ?? 0)]))
    const ordemAntes = [...antes].sort((a, b) => b[1] - a[1]).map(([n]) => n)
    j.ranking.slice(0, 7).forEach((x, i) => {
      const li = el("li")
      const sobe = ordemAntes.indexOf(x.login) - i
      li.append(el("b", "", `${x.lugar}º`), el("span", "n", x.login), el("span", "p", PONTOS.format(x.pontos)))
      if (j.seq?.[x.login] >= 2) li.querySelector(".n").append(el("i", "s", `${j.seq[x.login]} seguidas`))
      li.style.animationDelay = `${i * 70}ms`
      if (sobe > 0 && j.rodada > 1) li.classList.add("subiu")
      l.append(li)
    })
    placar.append(l)
  }
}
