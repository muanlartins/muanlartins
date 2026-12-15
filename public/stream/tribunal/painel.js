// The Tribunal's controls, as the Sala dock's fifth tab (sala-painel.html; JKXSS's idea, 2026-12-15; Luan: "tudo
// controlado pelo painel", no chat commands). It talks to the scene (tribunal.html) through the sources' shared
// storage, so it holds nothing itself and a reload of either side loses nothing:
//
// - `tribunal:estado` (written here, read by the scene): { caso: { numero, titulo, acusacao }, papeis: { reu,
//   acusador, promotor, defesa }, ato, veredito, pena, em }. The scene draws what it says whenever it changes.
// - `tribunal:comando` (written here): one-off moments { id, acao, …, em }: martelo, ordem, objecao { resultado },
//   prender { segundos }, soltar, fuga, recapturar.
// - `tribunal:cena` (written by the scene every few seconds): { noAr, ato, preso, fugiu, plateia: [logins], em }, for
//   the status line and the names to pick the roles from.
//
// The tab, top to bottom, in the order a session goes: the case (its number, title and accusation), the four roles,
// the acts (one button each and "Próximo ato"), the sentence, and the moments that fit anywhere (the gavel, order,
// objections, the cell and the escape). "Começar outro caso" clears it for the next one.
//
// montarPainelTribunal(raiz) draws it into raiz; estadoDoTribunal() is the scene's latest word (for the status line).

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const ler = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null")
  } catch {
    return null
  }
}

export const ATOS = [
  { id: "abertura", nome: "Abertura" },
  { id: "acusacao", nome: "A acusação" },
  { id: "ataque", nome: "O ataque" },
  { id: "defesa", nome: "A defesa" },
  { id: "reu", nome: "A palavra do réu" },
  { id: "deliberacao", nome: "Deliberação" },
  { id: "sentenca", nome: "Sentença" },
]
const PAPEIS = [
  { id: "reu", nome: "Réu" },
  { id: "acusador", nome: "Quem acusa" },
  { id: "promotor", nome: "Acusação" },
  { id: "defesa", nome: "Defesa" },
]
const VAZIO = { caso: { numero: 1, titulo: "", acusacao: "" }, papeis: {}, ato: "abertura", veredito: null, pena: null }

/** The scene's latest word, if it spoke in the last 10 s. */
export function estadoDoTribunal() {
  const e = ler("tribunal:cena")
  return e && Date.now() - (e.em ?? 0) < 10e3 ? e : null
}
export const nomeDoAto = (id) => ATOS.find((a) => a.id === id)?.nome ?? id

const CSS = `
.painel-tribunal .atos { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.painel-tribunal .atos button { text-align: left; }
.painel-tribunal .atos button .n { display: inline-block; width: 18px; opacity: 0.6; }
.painel-tribunal .atos button.feito { opacity: 0.6; }
.painel-tribunal .papel { display: grid; grid-template-columns: 92px 1fr auto; gap: 6px; align-items: center; margin-top: 6px; }
.painel-tribunal .papel span { font-size: 13px; color: rgb(244 245 247 / 0.75); }
.painel-tribunal .botoes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.painel-tribunal .botoes button { flex: 1 1 auto; }
.painel-tribunal button.culpado[aria-pressed="true"] { background: var(--loss); border-color: var(--amarelo); }
.painel-tribunal button.inocente[aria-pressed="true"] { background: #1f8a4c; border-color: #9be3b8; }
.painel-tribunal .campo { display: grid; grid-template-columns: 92px 1fr; gap: 6px; align-items: center; margin-top: 6px; }
.painel-tribunal .campo span { font-size: 13px; color: rgb(244 245 247 / 0.75); }
.painel-tribunal label.pena { display: flex; align-items: center; gap: 6px; font-size: 13px; margin-top: 8px; }
`

export function montarPainelTribunal(raiz) {
  if (!document.getElementById("css-painel-tribunal")) {
    const st = document.createElement("style")
    st.id = "css-painel-tribunal"
    st.textContent = CSS
    document.head.append(st)
  }
  raiz.classList.add("painel-tribunal")
  raiz.innerHTML = `
    <h2>O caso <small>aparece no alto da tela</small></h2>
    <div class="campo"><span>Nº</span><input id="tri-numero" type="number" min="1" inputmode="numeric"></div>
    <div class="campo"><span>Título</span><input id="tri-titulo" placeholder="O Povo contra (o réu)"></div>
    <div class="campo"><span>Acusação</span><input id="tri-acusacao" placeholder="o que o réu fez" maxlength="90"></div>

    <h2>Os papéis <small>login da Twitch</small></h2>
    <datalist id="tri-gente"></datalist>
    ${PAPEIS.map((p) => `<div class="papel"><span>${p.nome}</span><input data-papel="${p.id}" list="tri-gente" autocomplete="off" spellcheck="false"><button type="button" data-limpa="${p.id}" title="Tirar">×</button></div>`).join("")}

    <h2>Os atos <small>a tela mostra a ordem</small></h2>
    <div class="atos">${ATOS.map((a, i) => `<button type="button" data-ato="${a.id}"><span class="n">${i + 1}</span>${a.nome}</button>`).join("")}</div>
    <div class="botoes"><button type="button" class="primario" id="tri-proximo">Próximo ato ▶</button></div>

    <h2>Sentença</h2>
    <div class="botoes">
      <button type="button" class="culpado" data-veredito="culpado">Culpado</button>
      <button type="button" class="inocente" data-veredito="inocente">Inocente</button>
    </div>
    <label class="pena"><input type="checkbox" id="tri-cadeia" checked> Culpado vai pra cadeia (2 min)</label>

    <h2>Martelo <small>a qualquer hora</small></h2>
    <div class="botoes">
      <button type="button" data-acao="martelo">Martelo</button>
      <button type="button" data-acao="ordem">Ordem no tribunal!</button>
    </div>
    <div class="botoes">
      <button type="button" data-acao="objecao" data-resultado="aceita">Objeção aceita</button>
      <button type="button" data-acao="objecao" data-resultado="negada">Objeção negada</button>
    </div>

    <h2>Cadeia <small>o réu</small></h2>
    <div class="botoes">
      <button type="button" data-acao="prender">Prender</button>
      <button type="button" data-acao="soltar">Soltar</button>
    </div>
    <div class="botoes">
      <button type="button" data-acao="fuga">Fuga!</button>
      <button type="button" data-acao="recapturar">Recapturar</button>
    </div>

    <div class="rodape">
      <button type="button" id="tri-novo">Começar outro caso</button>
      <p class="mudo">Ninguém usa comando: quem tem papel fala no chat e o balão aparece na cabeça; quem tem a palavra ganha o balão grande.</p>
    </div>`

  const $ = (sel) => raiz.querySelector(sel)
  const estado = () => ({ ...VAZIO, ...(ler("tribunal:estado") ?? {}) })
  function salvar(mudar) {
    const e = estado()
    mudar(e)
    localStorage.setItem("tribunal:estado", JSON.stringify({ ...e, em: Date.now() }))
    mostrar()
  }
  let n = 0
  function mandar(acao, extra = {}) {
    localStorage.setItem("tribunal:comando", JSON.stringify({ id: `${Date.now()}-${n++}`, acao, ...extra, em: Date.now() }))
  }

  // the case's fields: saved as typed (a moment after the last key)
  let espera = null
  const campos = { numero: $("#tri-numero"), titulo: $("#tri-titulo"), acusacao: $("#tri-acusacao") }
  for (const [k, el] of Object.entries(campos))
    el.addEventListener("input", () => {
      clearTimeout(espera)
      espera = setTimeout(() => salvar((e) => (e.caso = { ...e.caso, [k]: k === "numero" ? Math.max(1, Number(el.value) || 1) : el.value.trim() })), 400)
    })
  for (const el of raiz.querySelectorAll("[data-papel]"))
    el.addEventListener("change", () => salvar((e) => (e.papeis = { ...e.papeis, [el.dataset.papel]: el.value.trim().toLowerCase().replace(/^@/, "") || null })))
  for (const el of raiz.querySelectorAll("[data-limpa]")) el.addEventListener("click", () => salvar((e) => (e.papeis = { ...e.papeis, [el.dataset.limpa]: null })))
  for (const el of raiz.querySelectorAll("[data-ato]")) el.addEventListener("click", () => salvar((e) => (e.ato = el.dataset.ato)))
  $("#tri-proximo").addEventListener("click", () =>
    salvar((e) => {
      const i = ATOS.findIndex((a) => a.id === e.ato)
      e.ato = ATOS[Math.min(ATOS.length - 1, i + 1)].id
    }),
  )
  for (const el of raiz.querySelectorAll("[data-veredito]"))
    el.addEventListener("click", () => {
      const v = el.dataset.veredito
      const cadeia = $("#tri-cadeia").checked
      salvar((e) => {
        e.ato = "sentenca"
        e.veredito = e.veredito === v ? null : v
        e.pena = e.veredito === "culpado" && cadeia ? "cadeia" : null
      })
      // the cell drops once the stamp has had its moment
      if (estado().veredito === "culpado" && cadeia) setTimeout(() => mandar("prender", { segundos: 120 }), 4000)
    })
  for (const el of raiz.querySelectorAll("[data-acao]"))
    el.addEventListener("click", () => mandar(el.dataset.acao, el.dataset.resultado ? { resultado: el.dataset.resultado } : el.dataset.acao === "prender" ? { segundos: 120 } : {}))

  // "Começar outro caso": twice, the destructive pattern
  const novo = $("#tri-novo")
  let confirmar = null
  novo.addEventListener("click", () => {
    if (!confirmar) {
      novo.textContent = "Começar outro caso? Clica de novo"
      novo.classList.add("confirmar")
      confirmar = setTimeout(() => {
        confirmar = null
        novo.textContent = "Começar outro caso"
        novo.classList.remove("confirmar")
      }, 4000)
      return
    }
    clearTimeout(confirmar)
    confirmar = null
    novo.textContent = "Começar outro caso"
    novo.classList.remove("confirmar")
    mandar("soltar")
    salvar((e) => {
      const numero = (Number(e.caso?.numero) || 0) + 1
      Object.assign(e, structuredClone(VAZIO), { caso: { numero, titulo: "", acusacao: "" } })
    })
  })

  function mostrar() {
    const e = estado()
    for (const [k, el] of Object.entries(campos)) if (document.activeElement !== el) el.value = e.caso?.[k] ?? (k === "numero" ? 1 : "")
    for (const el of raiz.querySelectorAll("[data-papel]")) if (document.activeElement !== el) el.value = e.papeis?.[el.dataset.papel] ?? ""
    const i = ATOS.findIndex((a) => a.id === e.ato)
    for (const el of raiz.querySelectorAll("[data-ato]")) {
      const k = ATOS.findIndex((a) => a.id === el.dataset.ato)
      el.setAttribute("aria-pressed", String(k === i))
      el.classList.toggle("feito", k < i)
    }
    $("#tri-proximo").disabled = i >= ATOS.length - 1
    for (const el of raiz.querySelectorAll("[data-veredito]")) el.setAttribute("aria-pressed", String(e.veredito === el.dataset.veredito))
    // the names to pick from: whoever is in the gallery now
    const cena = estadoDoTribunal()
    const lista = $("#tri-gente")
    const gente = cena?.plateia ?? []
    if (lista.dataset.gente !== gente.join(",")) {
      lista.dataset.gente = gente.join(",")
      lista.innerHTML = gente.map((l) => `<option value="${esc(l)}">`).join("")
    }
  }
  addEventListener("storage", (ev) => (ev.key === "tribunal:estado" || ev.key === "tribunal:cena") && mostrar())
  setInterval(mostrar, 3000)
  mostrar()
}
