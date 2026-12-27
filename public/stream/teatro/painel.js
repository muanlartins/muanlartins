// The Teatro's controls (Luan, 2026-12-18: "precisa ter os controles no painel"), as the Sala dock's Teatro tab
// (sala-painel.html) and, for the preview, a page of their own (teatro-painel.html?ponte). It talks to the scene
// (teatro.html) through the sources' shared storage, so it holds nothing itself:
//
// - `teatro:comando` (written here): one-off { id, acao, …, em }:
//     chamar { login? }        the next in line on stage now (or that one), whether or not "sozinho" is on
//     palco { login, nome, texto, agora }  someone in line by hand (first in line; `agora` calls them at once)
//     remover { login }        out of the line
//     votacao                  the line is over: the vote opens now
//     encerrar                 the vote closes now (the house's verdict)
//     veredito { resultado }   "riu" or "tomate", whatever the votes say
//     tirar                    the performer leaves now
//     risada, aplausos, tomate, chuva   the house laughs, claps, one tomato from the dark, a barrage of them
//     limpar                   the line emptied
// - `teatro:config` (written here, read by the scene): { sozinho, voto } (the next one comes on by themselves; the
//   vote's seconds).
// - `teatro:cena` (written by the scene every second): { noAr, fase, ato: { login, nome, texto, riu, tomate, resta },
//   fila: [{ login, nome, texto }], plateia, sozinho, voto, em }.
//
// With `ponte` (the preview: the scene in the vitrine and this page in a browser share no storage) the same messages
// also go through the preview's server (POST /teatro/comando, GET /teatro/cena).
//
// montarPainelTeatro(raiz, { ponte }) draws it into raiz; estadoDoTeatro() is the scene's latest word.

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const ler = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null")
  } catch {
    return null
  }
}
let ultimaPonte = null

/** The scene's latest word, if it spoke in the last 6 s. */
export function estadoDoTeatro() {
  const e = [ler("teatro:cena"), ultimaPonte].filter(Boolean).sort((a, b) => (b.em ?? 0) - (a.em ?? 0))[0]
  return e && Date.now() - (e.em ?? 0) < 6e3 ? e : null
}

const FASES = { vazio: "Palco vazio", entra: "Entrando", fala: "Contando", voto: "Votação", veredito: "Veredito", sai: "Saindo" }

const CSS = `
.painel-teatro .agora { padding: 12px 14px; background: rgb(0 47 167 / 0.3); border: 1px solid rgb(133 167 255 / 0.35); }
.painel-teatro .agora .quem { font-size: 18px; font-weight: 700; }
.painel-teatro .agora .fase { display: inline-block; margin-left: 8px; padding: 1px 8px; font-size: 12px; font-weight: 600; background: var(--ouro); color: var(--navy); vertical-align: 2px; }
.painel-teatro .agora .texto { margin-top: 4px; color: rgb(244 245 247 / 0.85); overflow-wrap: anywhere; }
.painel-teatro .placar { display: grid; grid-template-columns: auto 1fr auto; gap: 8px; align-items: center; margin-top: 8px; font-weight: 700; }
.painel-teatro .placar .barra { height: 10px; background: #d6283a; position: relative; }
.painel-teatro .placar .barra i { position: absolute; inset: 0 auto 0 0; background: var(--ouro); }
.painel-teatro .botoes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.painel-teatro .botoes button { flex: 1 1 auto; }
.painel-teatro button.riu { background: #8a6a12; border-color: var(--ouro); }
.painel-teatro button.tomate { background: #8f1a26; border-color: #ff8a8a; }
.painel-teatro .fila li { display: grid; grid-template-columns: 1fr auto auto; gap: 6px; align-items: start; padding: 6px 0; border-bottom: 1px solid rgb(133 167 255 / 0.18); }
.painel-teatro .fila li b { display: block; }
.painel-teatro .fila li.mudo { display: block; }
.painel-teatro .fila li span { display: block; font-size: 13px; color: rgb(244 245 247 / 0.7); overflow-wrap: anywhere; }
.painel-teatro .campo { display: grid; grid-template-columns: 70px 1fr; gap: 6px; align-items: center; margin-top: 6px; }
.painel-teatro .campo span { font-size: 13px; color: rgb(244 245 247 / 0.75); }
.painel-teatro label.opcao { display: flex; align-items: center; gap: 8px; margin-top: 6px; font-size: 14px; }
.painel-teatro label.opcao input[type="number"] { width: 70px; }
`

export function montarPainelTeatro(raiz, { ponte = false } = {}) {
  if (!document.getElementById("css-painel-teatro")) {
    const st = document.createElement("style")
    st.id = "css-painel-teatro"
    st.textContent = CSS
    document.head.append(st)
  }
  raiz.classList.add("painel-teatro")
  raiz.innerHTML = `
    <h2>No palco <small id="tea-fase-geral"></small></h2>
    <div class="agora cortado" id="tea-agora"></div>
    <div class="botoes">
      <button type="button" id="tea-votacao">Abrir a votação agora</button>
      <button type="button" id="tea-encerrar">Encerrar a votação</button>
    </div>
    <div class="botoes">
      <button type="button" class="riu" id="tea-riu">A plateia riu</button>
      <button type="button" class="tomate" id="tea-tomatada">Tomatada</button>
      <button type="button" id="tea-tirar">Tirar do palco</button>
    </div>
    <h2>A plateia <small>a qualquer hora</small></h2>
    <div class="botoes">
      <button type="button" id="tea-risada">Risada</button>
      <button type="button" id="tea-aplausos">Aplausos</button>
      <button type="button" class="tomate" id="tea-tomate">Jogar um tomate</button>
      <button type="button" class="tomate" id="tea-chuva">Chuva de tomates</button>
    </div>
    <h2>Na coxia <small id="tea-nfila"></small></h2>
    <ul class="fila" id="tea-fila"></ul>
    <div class="botoes">
      <button type="button" class="primario" id="tea-chamar">Chamar o próximo</button>
      <button type="button" id="tea-limpar">Esvaziar a fila</button>
    </div>
    <h2>Pôr alguém <small>sem o !fofoca</small></h2>
    <div class="campo"><span>Quem</span><input id="tea-login" placeholder="login da Twitch" autocomplete="off"></div>
    <div class="campo"><span>Conta</span><input id="tea-texto" placeholder="a fofoca ou a piada" maxlength="200"></div>
    <div class="botoes">
      <button type="button" id="tea-por">Pôr no começo da fila</button>
      <button type="button" class="primario" id="tea-subir">Subir agora</button>
    </div>
    <h2>Regras</h2>
    <label class="opcao"><input type="checkbox" id="tea-sozinho"> O próximo da fila sobe sozinho</label>
    <label class="opcao">Votação de <input type="number" id="tea-voto" min="5" max="120" step="1"> segundos</label>
  `
  const $ = (id) => raiz.querySelector(`#${id}`)

  function enviar(acao, extra = {}) {
    const c = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, acao, ...extra, em: Date.now() }
    try {
      localStorage.setItem("teatro:comando", JSON.stringify(c))
    } catch {}
    if (ponte) fetch("/teatro/comando", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(c) }).catch(() => {})
  }
  function config(mudar) {
    const atual = { sozinho: true, voto: 20, ...(ler("teatro:config") ?? {}), ...mudar }
    try {
      localStorage.setItem("teatro:config", JSON.stringify(atual))
    } catch {}
    enviar("config", atual)
    return atual
  }

  $("tea-votacao").onclick = () => enviar("votacao")
  $("tea-encerrar").onclick = () => enviar("encerrar")
  $("tea-riu").onclick = () => enviar("veredito", { resultado: "riu" })
  $("tea-tomatada").onclick = () => enviar("veredito", { resultado: "tomate" })
  $("tea-tirar").onclick = () => enviar("tirar")
  $("tea-risada").onclick = () => enviar("risada")
  $("tea-aplausos").onclick = () => enviar("aplausos")
  $("tea-tomate").onclick = () => enviar("tomate")
  $("tea-chuva").onclick = () => enviar("chuva")
  $("tea-chamar").onclick = () => enviar("chamar")
  $("tea-limpar").onclick = () => enviar("limpar")
  const por = (agora) => {
    const login = $("tea-login").value.trim().replace(/^@/, "").toLowerCase()
    const texto = $("tea-texto").value.trim()
    if (!login || !texto) return
    enviar("palco", { login, nome: login, texto, agora })
    $("tea-login").value = ""
    $("tea-texto").value = ""
  }
  $("tea-por").onclick = () => por(false)
  $("tea-subir").onclick = () => por(true)
  $("tea-sozinho").onchange = (ev) => config({ sozinho: ev.target.checked })
  $("tea-voto").onchange = (ev) => config({ voto: Math.max(5, Math.min(120, Number(ev.target.value) || 20)) })
  const cfg = { sozinho: true, voto: 20, ...(ler("teatro:config") ?? {}) }
  $("tea-sozinho").checked = cfg.sozinho
  $("tea-voto").value = cfg.voto
  raiz.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-chamar], button[data-remover]")
    if (!b) return
    if (b.dataset.chamar) enviar("chamar", { login: b.dataset.chamar })
    else enviar("remover", { login: b.dataset.remover })
  })

  function mostrar() {
    const e = estadoDoTeatro()
    const fase = e?.fase ?? "vazio"
    const ato = e?.ato
    $("tea-fase-geral").textContent = e ? `${e.plateia ?? 0} na plateia${e.noAr ? " · no ar" : ""}` : "a cena não respondeu"
    $("tea-agora").innerHTML = ato
      ? `<div class="quem">${esc(ato.nome)}<span class="fase">${esc(FASES[fase] ?? fase)}${fase === "voto" ? ` · ${ato.resta}s` : ""}</span></div><p class="texto">${esc(ato.texto)}</p>` +
        (fase === "voto" || fase === "veredito"
          ? `<div class="placar"><span>😂 ${ato.riu}</span><div class="barra"><i style="width:${ato.riu + ato.tomate ? (100 * ato.riu) / (ato.riu + ato.tomate) : 50}%"></i></div><span>${ato.tomate} 🍅</span></div>`
          : "")
      : `<p class="mudo">${e ? "Ninguém no palco." : "A cena Teatro não respondeu (recarregue a fonte no OBS)."}</p>`
    const emCena = Boolean(ato) && fase !== "sai"
    $("tea-votacao").disabled = fase !== "fala" && fase !== "entra"
    $("tea-encerrar").disabled = fase !== "voto"
    $("tea-riu").disabled = $("tea-tomatada").disabled = !(fase === "fala" || fase === "voto")
    $("tea-tirar").disabled = !emCena
    const fila = e?.fila ?? []
    $("tea-nfila").textContent = fila.length ? `${fila.length} esperando` : "ninguém esperando"
    $("tea-fila").innerHTML = fila.length
      ? fila.map((x) => `<li><div><b>${esc(x.nome)}</b><span>${esc(x.texto)}</span></div><button type="button" data-chamar="${esc(x.login)}" ${ato ? "disabled" : ""}>Chamar</button><button type="button" data-remover="${esc(x.login)}">Tirar</button></li>`).join("")
      : `<li class="mudo">Quem manda <b>!fofoca</b> no chat entra aqui.</li>`
    $("tea-chamar").disabled = !fila.length || Boolean(ato)
    $("tea-limpar").disabled = !fila.length
  }
  addEventListener("storage", (ev) => ev.key === "teatro:cena" && mostrar())
  setInterval(mostrar, 1000)
  if (ponte)
    setInterval(async () => {
      try {
        const r = await fetch("/teatro/cena", { cache: "no-store" })
        if (r.ok) ultimaPonte = await r.json()
      } catch {}
    }, 800)
  mostrar()
}
