// The plate that says Galvão's line on the scenes of Luan's own matches (palco.html, conversa.html; 2026-12-30), with
// "voz de IA" always by it. The voice itself is the "Sons" source's (tocador.html), which is in both scenes. It draws
// only the lines of his matches ("partidas"): the viewers' are the Campeonato scene's own. ?galvao=demo a sample line.
//   placaDoGalvao({ left, top, width })   the box's centre at the bottom of the game or the camera
function placaDoGalvao({ left, bottom, width }) {
  const params = new URLSearchParams(location.search)
  const endereco = params.get("comentarista") ?? "http://127.0.0.1:8809"
  if (endereco === "0") return
  const estilo = document.createElement("style")
  estilo.textContent = `
.galvao { position: absolute; z-index: 30; left: ${left}px; bottom: ${bottom}px; width: max-content; max-width: ${width}px; translate: -50% 12px; opacity: 0; pointer-events: none;
  display: flex; flex-direction: column; align-items: center; transition: opacity .25s var(--ease), translate .35s var(--ease); }
.galvao.on { opacity: 1; translate: -50% 0; }
.galvao small { padding: 4px 16px 6px; background: var(--paper); color: var(--klein); font-size: 20px; font-weight: 700; }
.galvao p { margin: 0; padding: 10px 24px 14px; background: rgb(0 20 71 / .92); color: var(--paper); font-size: 32px; font-weight: 600; line-height: 1.22; text-align: center; text-wrap: balance; }
.galvao.solta p { background: var(--klein); font-size: 36px; font-weight: 700; }`
  document.head.append(estilo)
  const caixa = document.createElement("div")
  caixa.className = "galvao"
  caixa.innerHTML = "<small>Galvão, voz de IA</small><p></p>"
  ;(document.querySelector(".stage") ?? document.body).append(caixa)
  let ate = 0
  let vez = 0
  let some = 0
  function mostrar({ texto, tom, dura }) {
    // in the order they play: a line in two phrases comes as two
    const espera = Math.max(0, ate - Date.now())
    ate = Date.now() + espera + dura * 1000
    const minha = vez
    setTimeout(() => {
      if (minha !== vez) return
      clearTimeout(some)
      caixa.querySelector("p").textContent = texto
      caixa.classList.toggle("solta", !!tom)
      caixa.classList.add("on")
      some = setTimeout(() => caixa.classList.remove("on"), dura * 1000 + 900)
    }, espera)
  }
  if (params.get("galvao") === "demo") return mostrar({ texto: "Ele errou a bola e ainda fez pose, minha gente!", tom: "deboche", dura: 600 })
  new EventSource(`${endereco}/falas`).onmessage = ({ data }) => {
    const d = JSON.parse(data)
    if (d.calar) {
      vez++
      ate = 0
      caixa.classList.remove("on")
    } else if (d.texto && d.modo === "partidas") mostrar(d)
  }
}
