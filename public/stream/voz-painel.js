// The Discord call's links, as the Sala dock's Call tab (sala-painel.html): who's in the call, who has been lately, and
// the Twitch login of each, so they're drawn as their own character on the live (voz.html, podcast.html, campeonato.html).
// It talks to the voice bridge on this PC (scripts/voz/voz.mjs, GET and POST /vinculos), which writes the link and has
// the pages redraw at once. A link made on the site (/perfil) shows here but is changed only there.
// It asks every 3 s while the tab is open, instead of keeping a connection: OBS's browser allows six to one address, and
// the live's pages already hold theirs. ?voz= another bridge.
const PONTE = new URLSearchParams(location.search).get("voz") || "http://127.0.0.1:8799"
const SIGMA = "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"

// letters in fancy alphabets (𝓣𝒆, 𝑴) become plain ones, accents and signs go
const simples = (t) => String(t ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "")
const loginDe = (t) => t.trim().toLowerCase().replace(/^(https?:\/\/)?((www|m)\.)?twitch\.tv\//, "").replace(/^@/, "").replace(/[/?#].*$/, "")

let status = { on: false, texto: "Procurando a ponte do Discord…" }
/** For the dock's status line; `call-estado` on the window says it changed. */
export const statusDaCall = () => status

const CSS = `
.painel-call .pessoa { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 4px 10px; align-items: center; padding: 8px 10px; margin-top: 6px; background: rgb(0 47 167 / 0.25); border: 1px solid rgb(133 167 255 / 0.3); }
.painel-call .pessoa.falta { border-color: var(--amarelo); }
.painel-call .foto { width: 34px; height: 34px; border-radius: 50%; background: var(--klein); display: grid; place-items: center; font-weight: 600; overflow: hidden; }
.painel-call .foto img { width: 100%; height: 100%; }
.painel-call .quem { min-width: 0; }
.painel-call .quem b, .painel-call .quem small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.painel-call .quem b { font-weight: 600; }
.painel-call .quem small { font-size: 13px; color: rgb(244 245 247 / 0.7); }
.painel-call .botoes { display: flex; gap: 6px; }
.painel-call form { grid-column: 1 / -1; display: flex; gap: 6px; }
.painel-call form input { flex: 1; }
.painel-call .palpites { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 6px; }
.painel-call .palpites button { padding: 4px 8px; }
.painel-call .aviso { grid-column: 1 / -1; font-size: 13px; color: var(--amarelo); }
.painel-call h2:not(:first-child) { margin-top: 16px; }
`

export function montarPainelCall(raiz) {
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }))
  raiz.classList.add("painel-call")
  raiz.innerHTML = `
    <h2>Na call agora <small id="call-canal"></small></h2>
    <div id="call-agora"></div>
    <h2>Já passaram pela call</h2>
    <div id="call-antes"></div>
    <p class="mudo" style="margin-top:12px">Vale só para a live. O cargo Σ no Discord ainda depende da pessoa conectar em muanlartins.com.br/perfil?conectar=discord.</p>`
  const $ = (id) => raiz.querySelector(`#${id}`)
  const el = (tag, props = {}, ...filhos) => {
    const e = Object.assign(document.createElement(tag), props)
    e.append(...filhos)
    return e
  }

  let dados = null
  let audiencia = [] // every login that ever watched, the most frequent first
  let editando = null // the id whose login is being changed
  const rascunhos = new Map() // id → what's typed, kept through the redraws
  const avisos = new Map() // id → what went wrong, or what to check
  let gravando = false
  let gravados = 0 // links written so far: an answer asked for before one is older than it

  function dizer(on, texto) {
    if (status.on === on && status.texto === texto) return
    status = { on, texto }
    dispatchEvent(new Event("call-estado"))
  }

  /** The logins that look like what's typed or, before that, like the Discord name. */
  function palpites(pessoa, texto) {
    const usados = new Set(dados.pessoas.map((p) => p.login).filter(Boolean))
    const digitado = simples(loginDe(texto))
    const termos = digitado ? [digitado] : [simples(pessoa.nome), ...pessoa.nome.normalize("NFKD").split(/[\s._-]+/).map(simples)].filter((t) => t.length >= 3)
    const nota = (login) => {
      const l = simples(login)
      return Math.min(...termos.map((t) => (l === t ? 0 : l.startsWith(t) ? 1 : l.includes(t) ? 2 : !digitado && l.length >= 4 && t.includes(l) ? 3 : 9)), 9)
    }
    return audiencia.filter((l) => !usados.has(l)).map((l) => ({ l, n: nota(l) })).filter((o) => o.n < 9).sort((a, b) => a.n - b.n).slice(0, 5).map((o) => o.l)
  }

  async function vincular(id, login) {
    if (gravando) return
    gravando = true
    try {
      const r = await fetch(`${PONTE}/vinculos`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, login }),
        signal: AbortSignal.timeout(8000),
      })
      const j = await r.json()
      if (!r.ok) throw new Error(j.erro)
      dados = j
      gravados++
      rascunhos.delete(id)
      editando = null
      const novo = login && loginDe(login)
      if (novo && audiencia.length && !audiencia.includes(novo)) avisos.set(id, `Vinculado, mas ${novo} nunca apareceu numa live: confere se é esse o login.`)
      else avisos.delete(id)
    } catch (e) {
      avisos.set(id, e.name === "TypeError" || e.name === "TimeoutError" ? "A ponte do Discord não respondeu. Tenta de novo." : e.message)
    }
    gravando = false
    desenhar(true)
  }

  function linha(p) {
    const caixa = el("div", { className: "pessoa" })
    caixa.classList.toggle("falta", p.naCall && !p.login)
    const foto = el("span", { className: "foto" }, p.avatar ? el("img", { src: p.avatar, alt: "" }) : ([...p.nome.normalize("NFKD")].find((c) => /[\p{L}\p{N}]/u.test(c)) ?? "?").toUpperCase())
    const sub = p.login ? `twitch.tv/${p.login}${p.fonte === "site" ? " · vinculado pelo site" : ""}` : "Sem Twitch"
    const botoes = el("span", { className: "botoes" })
    if (p.fonte === "mao" && editando !== p.id)
      botoes.append(
        el("button", { type: "button", textContent: "Trocar", ariaLabel: `Trocar o login de ${p.nome}`, onclick: () => ((editando = p.id), desenhar(true), raiz.querySelector(`[data-id="${p.id}"]`)?.focus()) }),
        el("button", { type: "button", textContent: "Desvincular", ariaLabel: `Desvincular ${p.nome}`, onclick: () => vincular(p.id, null) }),
      )
    caixa.append(foto, el("span", { className: "quem" }, el("b", { textContent: p.nome, title: p.nome }), el("small", { textContent: sub })), botoes)

    if (!p.login || editando === p.id) {
      const campo = el("input", { type: "text", value: rascunhos.get(p.id) ?? "", placeholder: "Login da Twitch", ariaLabel: `Login da Twitch de ${p.nome}`, autocomplete: "off", spellcheck: false })
      campo.dataset.id = p.id
      const lista = el("div", { className: "palpites" })
      const sugerir = () => lista.replaceChildren(...palpites(p, campo.value).map((l) => el("button", { type: "button", textContent: l, onclick: () => vincular(p.id, l) })))
      campo.addEventListener("input", () => {
        rascunhos.set(p.id, campo.value)
        sugerir()
      })
      campo.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return
        rascunhos.delete(p.id)
        editando = null
        desenhar(true)
      })
      const form = el("form", {}, campo, el("button", { type: "submit", className: "primario", textContent: "Vincular" }))
      form.addEventListener("submit", (e) => {
        e.preventDefault()
        if (campo.value.trim()) vincular(p.id, campo.value)
      })
      sugerir()
      caixa.append(form, lista)
    }
    if (avisos.has(p.id)) caixa.append(el("p", { className: "aviso", role: "status", textContent: avisos.get(p.id) }))
    return caixa
  }

  let desenhado = ""
  function desenhar(forcar = false) {
    if (!dados) return
    const chave = JSON.stringify([dados, audiencia.length])
    if (chave === desenhado && !forcar) return
    desenhado = chave
    // the field he's typing in keeps its focus and caret through a redraw
    const foco = raiz.contains(document.activeElement) ? document.activeElement.dataset?.id : null
    const cursor = foco ? document.activeElement.selectionStart : 0
    const mudo = (texto) => el("p", { className: "mudo", textContent: texto })
    const na = dados.pessoas.filter((p) => p.naCall)
    const antes = dados.pessoas.filter((p) => !p.naCall)
    $("call-canal").textContent = dados.canal?.nome ?? ""
    $("call-agora").replaceChildren(...(na.length ? na.map(linha) : [mudo(dados.canal ? "Só você na call." : "Entra num canal de voz do servidor e quem estiver nele aparece aqui.")]))
    $("call-antes").replaceChildren(...(antes.length ? antes.map(linha) : [mudo("Ninguém ainda.")]))
    if (foco) {
      const campo = raiz.querySelector(`input[data-id="${foco}"]`)
      campo?.focus()
      campo?.setSelectionRange(cursor, cursor)
    }
  }

  let buscando = false
  async function buscar() {
    if (raiz.hidden || document.hidden || buscando || gravando) return
    buscando = true
    const antes = gravados
    try {
      const r = await fetch(`${PONTE}/vinculos`, { signal: AbortSignal.timeout(5000) })
      if (r.status === 404) dizer(false, "A ponte do Discord está numa versão antiga (reinicia o PC ou o “Voz muanlartins”)")
      else if (!r.ok) throw new Error(r.status)
      else {
        const novo = await r.json()
        if (!gravando && antes === gravados) dados = novo
        const faltam = dados.pessoas.filter((p) => p.naCall && !p.login).length
        dizer(true, `Ponte do Discord conectada${dados.canal ? ` · na call${faltam ? ` · ${faltam} sem Twitch` : ""}` : " · fora de call"}`)
        desenhar()
      }
    } catch {
      dizer(false, "A ponte do Discord não respondeu (é o “Voz muanlartins”, que abre com o Windows)")
    }
    buscando = false
  }
  let pediuAudiencia = false
  async function lerAudiencia() {
    if (raiz.hidden || pediuAudiencia) return
    pediuAudiencia = true
    try {
      const r = await fetch(`${SIGMA}/audiencia`, { signal: AbortSignal.timeout(8000) })
      if (!r.ok) throw new Error(r.status)
      audiencia = ((await r.json()).pessoas ?? []).filter((p) => typeof p?.login === "string").sort((a, b) => (b.lives ?? 0) - (a.lives ?? 0)).map((p) => p.login)
      desenhar()
    } catch {
      setTimeout(() => (pediuAudiencia = false), 15000)
    }
  }
  const rodada = () => (buscar(), lerAudiencia())
  new MutationObserver(rodada).observe(raiz, { attributes: true, attributeFilter: ["hidden"] })
  setInterval(rodada, 3000)
  rodada()
}
