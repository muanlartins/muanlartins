// Live captions, over the stand (torcida.html): what Luan says, from scripts/legenda.py on this PC (whisper on the
// GPU, a second or so behind). The "Partidas" dock switches them on and off ("Legendas ao vivo"); only while on does
// the page listen, and only while someone listens does legenda.py hear the microphone. The line being said shows in
// Klein claro and turns white when it ends; the last one fades a few seconds after he stops. Two rows at most: a long
// line keeps its end. The dock also picks the language he speaks and the captions' (pt, en); when they differ,
// legenda.py translates. ?legenda= the service's address, ?legenda=0 for none; ?fala= and ?em= the languages for
// the demo's v.
// During a Twitch ad break they're on whatever the dock says (Luan, 2026-12-15: the viewers watch the ad with the live
// small and muted beside it): the Anúncios dock's "muanlartins-anuncios" event, every 5 s and at a break's start,
// carries `rodandoAte`, the end of the break running (ms on this PC's clock, 0 for none), in the last languages picked.
const Legenda = (() => {
  const params = new URLSearchParams(location.search)
  const SERVICO = params.get("legenda") ?? "http://127.0.0.1:8790"
  const SOME_MS = 4000
  const FALA = params.get("fala") ?? "pt"
  const EM = params.get("em") ?? "pt"

  const el = document.createElement("p")
  el.className = "legenda"
  el.setAttribute("aria-live", "polite")
  document.querySelector(".stage").append(el)

  let fonte = null
  let endereco = ""
  let some = 0
  let escondidaAte = 0

  // Words off the start until the line fits its two rows.
  function caber(texto) {
    const palavras = texto.split(" ")
    el.textContent = texto
    while (palavras.length > 1 && el.scrollHeight > el.clientHeight + 1) {
      palavras.shift()
      el.textContent = "… " + palavras.join(" ")
    }
  }

  function mostrar(texto, final) {
    caber(texto)
    el.classList.toggle("final", final)
    el.classList.add("visivel")
    clearTimeout(some)
    some = setTimeout(() => el.classList.remove("visivel"), final ? SOME_MS : SOME_MS * 2)
  }

  // What the dock asked for, and the end of the ad break running: on while either says so.
  let pedido = { ligado: false, fala: FALA, em: EM }
  let anuncioAte = 0
  let fimDoAnuncio = 0
  const aplicar = () => abrir(pedido.ligado || anuncioAte > Date.now(), pedido.fala, pedido.em)
  addEventListener("muanlartins-anuncios", ({ detail }) => {
    anuncioAte = Number(detail?.rodandoAte) || 0
    clearTimeout(fimDoAnuncio)
    if (anuncioAte > Date.now()) fimDoAnuncio = setTimeout(aplicar, anuncioAte - Date.now() + 500)
    aplicar()
  })

  function abrir(ligado, fala, em) {
    if (SERVICO === "0") return
    if (!ligado) {
      if (!fonte) return
      fonte.close()
      fonte = null
      el.classList.remove("visivel")
      return
    }
    const novo = `${SERVICO}/legendas?fala=${encodeURIComponent(fala)}&em=${encodeURIComponent(em)}`
    if (novo === endereco && fonte) return
    // Other languages: the new stream opens before the old one closes, since legenda.py stops (and lets the GPU
    // go) the moment nobody listens.
    const antiga = fonte
    if (antiga) antiga.onmessage = null
    endereco = novo
    el.lang = em
    // EventSource reconnects by itself while legenda.py is down or starting.
    fonte = new EventSource(novo)
    fonte.onopen = () => antiga?.close()
    fonte.onerror = () => antiga?.close()
    fonte.onmessage = ({ data }) => {
      const { texto, final } = JSON.parse(data)
      if (texto) mostrar(texto, final)
    }
  }

  return {
    ligar(ligado, fala = FALA, em = EM) {
      pedido = { ligado, fala, em }
      aplicar()
    },
    /** Out of the way for a while: the stand's banners use the same place. */
    esconder(ms) {
      escondidaAte = Math.max(escondidaAte, Date.now() + ms)
      el.classList.add("escondida")
      setTimeout(() => Date.now() >= escondidaAte && el.classList.remove("escondida"), ms + 20)
    },
    /** For the demo. */
    mostrar,
    get ligada() {
      return !!fonte
    },
  }
})()
