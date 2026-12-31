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

/** The card that calls the phones in, with the QR: convidar(titulo), convidar(null) puts it away. */
export function criarConvite(hud) {
  const chamada = el("div", "q-chamada cortado")
  hud.append(chamada)
  return function convidar(titulo) {
    if (titulo) chamada.replaceChildren(el("p", "t", titulo), Object.assign(new Image(), { src: "jogos/qr.svg", alt: "" }), el("p", "e", "muanlartins.com.br/jogar"))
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
