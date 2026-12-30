// Galvão, the AI commentator, as a tab of the "Controle das cenas" dock (sala-painel.html; Luan, 2026-12-30): what he
// just said and the buttons to quiet or prod him, how much he speaks in the viewers' matches and in Luan's own, what he
// comments on there, and his voice. The service (scripts/comentarista/servidor.mjs) keeps all of it; this only asks and
// tells, so the Partidas dock and the scenes follow the same settings.
const ENDERECO = new URLSearchParams(location.search).get("comentarista") ?? "http://127.0.0.1:8809"

const FASES = {
  dormindo: "Esperando uma partida",
  ouvindo: "Ouvindo",
  pensando: "Pensando no que dizer",
  falando: "Falando",
  mudo: "Calado até você pedir ou começar outra partida",
  poupando: "Poupando o seu plano do Claude: só grita os gols",
}
const NIVEIS = [["nao", "Não fala"], ["pouco", "Pouco"], ["solto", "Solto"]]
const MOMENTOS = [
  ["inicio", "Palpite no começo"],
  ["meuGol", "Meus gols"],
  ["golNosso", "Gols do meu time"],
  ["golDeles", "Gols que a gente leva"],
  ["defesa", "Minhas defesas"],
  ["fim", "Fim de jogo"],
  ["chamado", "Quando eu falo “Galvão”"],
]
const CSS = `
.painel-galvao { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 4px 24px; align-items: start; }
.painel-galvao[hidden] { display: none; }
.painel-galvao .escolhas { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 6px; }
.painel-galvao .linha { display: grid; grid-template-columns: minmax(110px, 1fr) minmax(0, 2fr); gap: 10px; align-items: center; margin-bottom: 8px; }
.painel-galvao .falas { list-style: none; margin: 0 0 10px; padding: 0; min-height: 96px; }
.painel-galvao .falas li { padding: 6px 0; color: rgb(244 245 247 / 0.65); border-bottom: 1px solid rgb(133 167 255 / 0.18); }
.painel-galvao .falas li:first-child { color: var(--paper); font-size: 19px; font-weight: 600; line-height: 1.25; }
.painel-galvao .falas small { font-size: 12px; font-weight: 400; opacity: 0.75; white-space: nowrap; }
.painel-galvao .marcas { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px 14px; }
.painel-galvao .marcas label { display: flex; gap: 8px; align-items: center; cursor: pointer; }
.painel-galvao input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--klein-claro); flex: none; }
.painel-galvao input[type="range"] { width: 100%; accent-color: var(--klein-claro); padding: 0; }
.painel-galvao .mudo { margin-top: 8px; }
.painel-galvao fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.painel-galvao fieldset:disabled { opacity: 0.45; }
`
let estado = null
export function statusDoGalvao() {
  if (!estado) return { on: false, texto: "O Galvão está desligado no PC (scripts/comentarista/servidor.mjs)" }
  const onde = estado.modo === "partidas" ? " · na sua partida" : estado.modo ? " · no campeonato" : ""
  return { on: true, texto: `${FASES[estado.fase] ?? estado.fase}${onde}${estado.uso >= 0.5 ? ` · plano do Claude em ${Math.round(estado.uso * 100)}%` : ""}` }
}

export function montarPainelGalvao(raiz) {
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }))
  raiz.classList.add("painel-galvao")
  const linha = (rotulo, campo) => `<div class="linha"><span id="gal-r-${campo}">${rotulo}</span><div class="escolhas" id="gal-${campo}" role="group" aria-labelledby="gal-r-${campo}"></div></div>`
  const marca = ([campo, rotulo]) => `<label><input type="checkbox" data-campo="${campo}">${rotulo}</label>`
  raiz.innerHTML = `
    <div>
      <h2>Últimas falas</h2>
      <ul class="falas" id="gal-falas"></ul>
      <div class="escolhas">
        <button type="button" id="gal-calar">Calar</button>
        <button type="button" id="gal-falar">Fala alguma coisa</button>
        <button type="button" id="gal-outra">Outra, essa não</button>
      </div>
    </div>
    <fieldset id="gal-ajustes">
      <h2>Quanto ele fala</h2>
      ${linha("Campeonato", "campeonato")}
      ${linha("Minhas partidas", "partidas")}
      <h2>Voz</h2>
      ${linha("Entonação esquisita", "tom")}
      <div class="linha"><label for="gal-volume">Volume</label><input type="range" id="gal-volume" min="0" max="2" step="0.05"></div>
      <div class="marcas">${marca(["gritos", "Grito de gol na hora"])}</div>
    </fieldset>
    <fieldset id="gal-momentos">
      <h2>Nas minhas partidas, ele comenta</h2>
      <div class="marcas">${MOMENTOS.map(marca).join("")}</div>
      <h2>E pode falar</h2>
      <div class="marcas">${marca(["bola", "Com a bola rolando"])}${marca(["soNaLive", "Só ao vivo ou gravando"])}</div>
      <p class="mudo">Com a bola rolando desligado, ele espera o gol, o replay ou o fim. O que não couber ele guarda para a próxima parada.</p>
    </fieldset>`
  const $ = (id) => raiz.querySelector(`#gal-${id}`)
  const mandar = async (caminho, dado) => {
    try {
      const r = await fetch(`${ENDERECO}/${caminho}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(dado), signal: AbortSignal.timeout(3000) })
      estado = r.ok ? await r.json() : estado
    } catch {
      estado = null
    }
    mostrar()
  }
  const grupo = (campo, opcoes) =>
    $(campo).append(...opcoes.map(([valor, texto]) => {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: texto, onclick: () => mandar("ajustes", { [campo]: valor }) })
      b.dataset.valor = valor
      return b
    }))
  grupo("campeonato", NIVEIS)
  grupo("partidas", NIVEIS)
  grupo("tom", [["raro", "Rara"], ["normal", "Às vezes"], ["muito", "Muita"]])
  for (const c of raiz.querySelectorAll("[data-campo]")) c.onchange = () => mandar("ajustes", { [c.dataset.campo]: c.checked })
  $("volume").onchange = () => mandar("ajustes", { volume: Number($("volume").value) })
  $("calar").onclick = () => mandar("comando", { acao: "calar" })
  $("falar").onclick = () => mandar("comando", { acao: "falar" })
  $("outra").onclick = () => mandar("comando", { acao: "outra" })

  const ha = (em) => {
    const s = Math.round((Date.now() - em) / 1000)
    return s < 60 ? `há ${s} s` : s < 3600 ? `há ${Math.round(s / 60)} min` : `há ${Math.round(s / 3600)} h`
  }
  function mostrar() {
    const a = estado?.ajustes
    $("ajustes").disabled = !a
    $("momentos").disabled = !a || a.partidas === "nao"
    const partida = !!estado?.ligado
    $("calar").disabled = !partida || estado.fase === "mudo"
    $("falar").disabled = !partida || estado.fase === "poupando"
    $("outra").disabled = !partida || estado.fase === "poupando" || !estado.falas.length
    const falas = [...(estado?.falas ?? [])].reverse()
    $("falas").replaceChildren(
      ...(falas.length
        ? falas.map((f) => {
            const li = Object.assign(document.createElement("li"), { textContent: `${f.texto} ` })
            li.append(Object.assign(document.createElement("small"), { textContent: ha(f.em) }))
            return li
          })
        : [Object.assign(document.createElement("li"), { textContent: estado ? "Ele ainda não falou hoje." : "Sem contato com o Galvão." })]),
    )
    if (a) {
      for (const campo of ["campeonato", "partidas", "tom"]) for (const b of $(campo).children) b.setAttribute("aria-pressed", String(b.dataset.valor === a[campo]))
      for (const c of raiz.querySelectorAll("[data-campo]")) c.checked = !!a[c.dataset.campo]
      if (document.activeElement !== $("volume")) $("volume").value = a.volume
    }
    dispatchEvent(new CustomEvent("galvao-estado"))
  }
  async function olhar() {
    estado = await fetch(ENDERECO, { signal: AbortSignal.timeout(2000) }).then((r) => (r.ok ? r.json() : null), () => null)
    mostrar()
  }
  olhar()
  // often only while it's the tab being looked at
  setInterval(() => !raiz.hidden && olhar(), 1000)
}
