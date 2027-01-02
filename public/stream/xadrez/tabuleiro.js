// The chess board of the Xadrez scene, flat: our own pieces in the identity's colours, and a position that follows the
// game's moves by sliding each piece. Nothing here knows the rules: the moves come ready from scripts/xadrez/ponte.mjs.

const BASE = `<path d="M10 39.5h25v-3.4c0-1.7-1.3-3-3-3H13c-1.7 0-3 1.3-3 3z"/>`
const DESENHO = {
  p: `<path d="M17.6 20h9.8l-1.8 3c.6 4.4 2.9 7.4 5.6 10.4H13.8c2.7-3 5-6 5.6-10.4z"/><circle cx="22.5" cy="14.6" r="5.9"/>`,
  r: `<path d="M11.5 8.5h5v3.4h3.6V8.5h4.8v3.4h3.6V8.5h5v8l-3.4 3 1.4 13.9h-18l1.4-13.9-3.4-3z"/><path class="risco" d="M15.6 19.6h13.8"/>`,
  n: `<path d="M13.4 33.4c0-6.6 6.1-8.8 6.8-14.2-2 1-3.2 3.9-5.9 4.7-2.9.8-5.7-1.5-4.6-4.4 1.4-3.6 4.1-6 5.3-9.3l-.5-4.4 4.6 2.6c8.9-1.5 14.6 5 14.6 14 0 4-.9 7.3-1.7 11z"/><circle class="olho" cx="18.6" cy="13.9" r="1.3"/><path class="risco" d="M25.4 12.6c3.2 2.4 4.4 6.4 4 11"/>`,
  b: `<path d="M22.5 9.4c5.8 4.2 8.5 8 8.5 12.3 0 2.9-1.6 5.2-4 6.5l1.8 5.2H16.2l1.8-5.2c-2.4-1.3-4-3.6-4-6.5 0-4.3 2.7-8.1 8.5-12.3z"/><circle cx="22.5" cy="7.2" r="2.8"/><path class="risco" d="M25.8 14.6l-4.4 6.6M17.8 28.3h9.4"/>`,
  q: `<path d="M8.4 14.4l6 8.8.9-12.6 5.1 11.6 2.1-13.4 2.1 13.4 5.1-11.6.9 12.6 6-8.8-3.9 19H12.3z"/><circle cx="8.2" cy="13" r="2.5"/><circle cx="15.1" cy="9.4" r="2.5"/><circle cx="22.5" cy="7.6" r="2.5"/><circle cx="29.9" cy="9.4" r="2.5"/><circle cx="36.8" cy="13" r="2.5"/><path class="risco" d="M12.8 28.6h19.4"/>`,
  k: `<path d="M20.9 3.4h3.2v3h3v3.2h-3v4.6h-3.2V9.6h-3V6.4h3z"/><path d="M22.5 16.6c2.6-5 12.9-4.6 12.9 3.2 0 5-3.9 7.5-4.9 13.6h-16c-1-6.1-4.9-8.6-4.9-13.6 0-7.8 10.3-8.2 12.9-3.2z"/><path class="risco" d="M22.5 17v10.6M14.6 28.9h15.8"/>`,
}

/** A piece's SVG: `peca` is "p" | "n" | "b" | "r" | "q" | "k", `cor` "w" | "b". */
export const desenhar = (peca, cor) => `<svg viewBox="0 0 45 45" class="peca-${cor}" aria-hidden="true">${DESENHO[peca]}${BASE}</svg>`

/** A board inside `el` (a square box): .mostrar(estado) draws the bridge's game, sliding what moved. */
export function tabuleiro(el) {
  el.classList.add("tabuleiro")
  const casas = document.createElement("div")
  casas.className = "casas"
  casas.innerHTML = Array.from({ length: 64 }, (_, i) => `<i class="${(i + (i >> 3)) % 2 ? "escura" : "clara"}"></i>`).join("")
  const luzes = document.createElement("div")
  const pecas = document.createElement("div")
  const letras = document.createElement("div")
  el.append(casas, luzes, letras, pecas)
  let lado = null // whose side is at the bottom
  let em = new Map() // square → { el, peca, cor }
  let partida = null
  let feitos = [] // the moves on the board, as "e2e4"

  const posicao = (casa) => {
    const c = casa.charCodeAt(0) - 97, l = 8 - casa[1]
    return lado === "b" ? [7 - c, 7 - l] : [c, l]
  }
  const por = (peca, casa) => {
    const [c, l] = posicao(casa)
    peca.el.style.transform = `translate(${c * 100}%, ${l * 100}%)`
  }
  const criar = (peca, cor, casa) => {
    const nova = { el: document.createElement("div"), peca, cor }
    nova.el.className = "peca"
    nova.el.innerHTML = desenhar(peca, cor)
    por(nova, casa)
    pecas.append(nova.el)
    em.set(casa, nova)
  }

  function montar(fen) {
    pecas.replaceChildren()
    em = new Map()
    fen.split(" ")[0].split("/").forEach((linha, l) => {
      let c = 0
      for (const x of linha) {
        if (x >= "1" && x <= "8") c += +x
        else criar(x.toLowerCase(), x === x.toLowerCase() ? "b" : "w", "abcdefgh"[c++] + (8 - l))
      }
    })
  }

  function mover({ de, para, peca, promocao, captura }, seco) {
    const quem = em.get(de)
    if (!quem) return false
    // en passant: the pawn taken isn't where the other one lands
    const alvo = peca === "p" && captura && !em.has(para) ? para[0] + de[1] : para
    const caiu = captura && em.get(alvo)
    if (caiu) {
      em.delete(alvo)
      if (seco) caiu.el.remove()
      else {
        caiu.el.classList.add("caiu")
        setTimeout(() => caiu.el.remove(), 320)
      }
    }
    em.delete(de)
    em.set(para, quem)
    quem.el.classList.toggle("anda", !seco)
    pecas.append(quem.el)
    // the class and the old place are painted before the new one, so it slides
    if (!seco) quem.el.getBoundingClientRect()
    por(quem, para)
    if (promocao) {
      quem.peca = promocao
      quem.el.innerHTML = desenhar(promocao, quem.cor)
    }
    if (peca === "k" && Math.abs(de.charCodeAt(0) - para.charCodeAt(0)) === 2) {
      const curto = para[0] === "g"
      mover({ de: (curto ? "h" : "a") + de[1], para: (curto ? "f" : "d") + de[1], peca: "r" }, seco)
    }
    return true
  }

  function acender(estado) {
    const ultimo = estado.lances.at(-1)
    const marcas = ultimo ? [[ultimo.de, "de"], [ultimo.para, "para"]] : []
    if (estado.xeque) for (const [casa, p] of em) if (p.peca === "k" && p.cor === estado.vez) marcas.push([casa, "xeque"])
    luzes.innerHTML = marcas.map(([casa, classe]) => {
      const [c, l] = posicao(casa)
      return `<i class="luz ${classe}" style="transform:translate(${c * 100}%,${l * 100}%)"></i>`
    }).join("")
  }

  function mostrar(estado) {
    const chaves = estado.lances.map((l) => l.de + l.para + (l.promocao ?? ""))
    const virou = lado !== estado.minhaCor
    if (virou) {
      lado = estado.minhaCor
      letras.innerHTML = Array.from({ length: 8 }, (_, i) =>
        `<b class="${i % 2 ? "clara" : "escura"}" style="left:0.8%;top:${i * 12.5 + 0.6}%">${lado === "w" ? 8 - i : i + 1}</b>` +
        `<b class="${i % 2 ? "escura" : "clara"}" style="right:${(7 - i) * 12.5 + 0.8}%;bottom:0.5%">${"abcdefgh"[lado === "w" ? i : 7 - i]}</b>`).join("")
    }
    const novos = chaves.slice(feitos.length)
    const segue = !virou && partida === estado.partida && feitos.every((f, i) => f === chaves[i])
    // a few moves slide one after the other; anything else is drawn at once
    if (segue && novos.length <= 3) {
      if (novos.length) estado.lances.slice(feitos.length).forEach((l) => mover(l, false))
    } else montar(estado.fen)
    partida = estado.partida
    feitos = chaves
    acender(estado)
  }
  return { mostrar, montar }
}
