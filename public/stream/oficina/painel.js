// The Oficina's controls, as the Sala dock's tab (sala-painel.html). It talks to the oficina's server
// (scripts/oficina/oficina.mjs, 127.0.0.1:8807; `?oficina=` in the dock's URL points elsewhere), never to the scene:
//
// - GET /painel (server-sent events): the benches as the scene draws them, the benches as Luan set them
//   (configBancadas) and every Claude session open on this PC, with its own name, which only this tab ever shows.
// - POST /painel: { acao: "bancada", chave, rotulo, cor } puts a session on a bench or changes its label or colour;
//   { acao: "tirar", chave }, { acao: "ordem", chaves }, { acao: "cortina", fechada }.
// - The conversation with the host Claudinho (anfitriao.mjs): POST /anfitriao { texto } or push-to-talk, POST /voz
//   { acao: "comecar" | "parar" } (the button held, or Space held while the tab has the focus and no field does);
//   his lines come back in the panel's view with their speech (GET /voz/<id>.mp3), played here while "Ouvir aqui" is on.
//
// A session goes on the air only once Luan puts it on a bench, under the label he types here: the session's own name
// (it can say anything: "Mestrado") never leaves this tab.
//
// montarPainelOficina(raiz) draws it into raiz; estadoDaOficina() is the server's latest word (the dock's status line).

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const API = new URLSearchParams(location.search).get("oficina") || "http://127.0.0.1:8807"

const ESTADOS = {
  trabalhando: "trabalhando",
  pensando: "pensando",
  esperando: "esperando você",
  pronto: "pronto",
  parado: "parado",
  fora: "fechada",
}
const ESTACOES = {
  estante: "lendo",
  bancada: "na bancada",
  maquina: "testando",
  ilha: "editando vídeo",
  prancheta: "modelando 3D",
  telao: "no navegador",
  expedicao: "publicando",
}
const haQuanto = (s) => (s < 60 ? "agora" : s < 3600 ? `há ${Math.round(s / 60)} min` : `há ${Math.round(s / 3600)} h`)

let ultimo = null
let ultimoEm = 0
/** The server's latest word, if it spoke in the last 30 s (it speaks every 15 s). */
export function estadoDaOficina() {
  return ultimo && Date.now() - ultimoEm < 30e3 ? ultimo : null
}

const ESTILO = `
.painel-oficina .linha {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.painel-oficina .bancadas,
.painel-oficina .sessoes {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}
.painel-oficina .bancada {
  display: grid;
  grid-template-columns: 8px 1fr auto;
  gap: 4px 10px;
  align-items: center;
  padding: 8px 10px 8px 0;
  background: rgb(133 167 255 / 0.08);
}
.painel-oficina .bancada .faixa {
  grid-row: span 3;
  align-self: stretch;
  background: var(--c);
}
.painel-oficina .bancada input[type="text"] {
  width: 100%;
  font-weight: 600;
}
.painel-oficina .bancada .botoes {
  display: flex;
  gap: 4px;
}
.painel-oficina .bancada .botoes button {
  padding: 4px 8px;
}
.painel-oficina .cores {
  display: flex;
  gap: 4px;
}
.painel-oficina .cores button {
  width: 22px;
  height: 22px;
  padding: 0;
  background: var(--c);
  border: 2px solid transparent;
}
.painel-oficina .cores button[aria-pressed="true"] {
  border-color: var(--paper);
}
.painel-oficina .quem {
  grid-column: 2 / 4;
  font-size: 13px;
  color: rgb(244 245 247 / 0.6);
}
.painel-oficina .quem b {
  color: var(--paper);
  font-weight: 500;
}
.painel-oficina .sessao {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 4px 8px;
  align-items: center;
  padding: 6px 10px;
  border-left: 3px solid rgb(133 167 255 / 0.35);
}
.painel-oficina .sessao.esperando {
  border-left-color: var(--amarelo);
}
.painel-oficina .sessao .nome {
  font-weight: 500;
}
.painel-oficina .sessao .por {
  grid-column: 1 / 3;
  display: flex;
  gap: 6px;
}
.painel-oficina .sessao .por input {
  flex: 1;
}
.painel-oficina .conversa {
  list-style: none;
  margin: 0;
  padding: 8px 10px;
  display: grid;
  gap: 8px;
  max-height: 300px;
  overflow-y: auto;
  background: rgb(0 20 71 / 0.6);
  border: 1px solid rgb(133 167 255 / 0.25);
}
.painel-oficina .conversa li {
  font-size: 14px;
  line-height: 1.4;
}
.painel-oficina .conversa .quem {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--klein-claro);
}
.painel-oficina .conversa .luan .quem {
  color: var(--amarelo);
}
.painel-oficina .conversa .recado,
.painel-oficina .conversa .aviso {
  font-size: 13px;
  color: rgb(244 245 247 / 0.6);
}
.painel-oficina .conversa .recado.recusado .quem {
  color: var(--amarelo);
}
.painel-oficina .conversa details summary {
  cursor: pointer;
}
.painel-oficina .conversa details summary .quem {
  display: inline;
}
.painel-oficina label.mudo {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.painel-oficina label.mudo input {
  width: 16px;
  height: 16px;
  padding: 0;
}
.painel-oficina .conversa button {
  padding: 0 6px;
  margin-left: 4px;
  font-size: 12px;
}
.painel-oficina .fase {
  margin: 0;
  padding: 6px 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--navy);
  background: var(--amarelo);
  animation: fase 1s ease-in-out infinite alternate;
}
@keyframes fase {
  to {
    opacity: 0.6;
  }
}
.painel-oficina .falar {
  flex: 1 1 100%;
  padding: 14px;
  font-size: 16px;
  font-weight: 600;
  user-select: none;
  touch-action: none;
}
.painel-oficina .falar.gravando {
  background: var(--loss);
  border-color: var(--amarelo);
}
.painel-oficina .linha > input[type="text"] {
  flex: 1 1 160px;
}
.painel-oficina .cortina[aria-pressed="true"] {
  background: var(--loss);
  border-color: var(--amarelo);
}
`

export function montarPainelOficina(raiz) {
  if (!document.getElementById("css-painel-oficina")) document.head.append(Object.assign(document.createElement("style"), { id: "css-painel-oficina", textContent: ESTILO }))
  raiz.classList.add("painel-oficina")
  raiz.innerHTML = `
    <h2>Conversa com o anfitrião <small data-c="anfitriao"></small></h2>
    <ul class="conversa" data-c="conversa" aria-live="polite"></ul>
    <p class="fase" data-c="fase" hidden></p>
    <div class="linha" style="margin-top: 6px">
      <button type="button" class="falar" data-c="falar" title="Segure enquanto fala (ou segure Espaço com o painel em foco)">Segure para falar</button>
    </div>
    <div class="linha" style="margin-top: 6px">
      <input type="text" data-c="texto" maxlength="2000" placeholder="Ou escreva pro anfitrião" aria-label="Mensagem pro anfitrião" />
      <button type="button" class="primario" data-c="enviar">Enviar</button>
    </div>
    <div class="linha" style="margin-top: 6px">
      <button type="button" data-c="microfone" aria-pressed="false" title="O microfone fica aberto enquanto a voz está ligada, pra não perder o começo da fala">Ligar o microfone</button>
      <label class="mudo" title="Só quando a cena da Oficina não está aberta: com ela aberta, quem fala é a cena"><input type="checkbox" data-c="ouvir" /> Ouvir aqui sem a cena</label>
      <span class="mudo" data-c="voz"></span>
    </div>

    <h2>Na oficina <small data-c="contagem"></small></h2>
    <ul class="bancadas" data-c="bancadas"></ul>
    <p class="mudo" data-c="vazia">Nenhuma bancada. Põe uma sessão aqui embaixo: só o nome que você escrever vai pro ar.</p>

    <h2>Sessões abertas <small>só você vê os nomes</small></h2>
    <ul class="sessoes" data-c="sessoes"></ul>

    <div class="rodape">
      <div class="linha">
        <button type="button" class="cortina" data-c="cortina" aria-pressed="false" title="Fecha a oficina na tela: ninguém vê as bancadas">Fechar a oficina</button>
      </div>
      <p class="mudo">Cada Claudinho anda pela oficina conforme a sessão dele trabalha. Na tela vão só o nome da bancada e o que ele está fazendo, nunca o que está escrito na sessão. O anfitrião só manda recado pras sessões das bancadas.</p>
      <div class="linha" style="margin-top: 8px"><button type="button" data-c="reiniciar" title="Uma conversa nova com o anfitrião">Reiniciar o anfitrião</button></div>
    </div>`
  const $ = (c) => raiz.querySelector(`[data-c="${c}"]`)
  let vista = null
  let abrindo = null // the session whose "Pôr na bancada" field is open

  async function mandar(acao) {
    try {
      const r = await fetch(`${API}/painel`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(acao) })
      if (!r.ok) {
        const { erro } = await r.json().catch(() => ({}))
        raiz.dispatchEvent(new CustomEvent("oficina-erro", { bubbles: true, detail: erro ?? `erro ${r.status}` }))
      }
    } catch {
      raiz.dispatchEvent(new CustomEvent("oficina-erro", { bubbles: true, detail: "o servidor da oficina não respondeu" }))
    }
  }

  // ---------- the conversation ----------
  const FASES = {
    ouvindo: "Ouvindo você…",
    transcrevendo: "Entendendo o que você disse…",
    pensando: "Claudinho pensando…",
    preparando: "Claudinho vai falar…",
    falando: "Claudinho falando",
  }
  const ESTADO_DO_ANFITRIAO = { parado: "desligado", iniciando: "acordando…", pronto: "ouvindo", pensando: "pensando…" }
  const tocadas = new Set()
  let primeiraVista = true
  let conversaVista = ""
  const ouvir = $("ouvir")
  ouvir.checked = localStorage.getItem("oficina:ouvir") !== "0"
  ouvir.onchange = () => localStorage.setItem("oficina:ouvir", ouvir.checked ? "1" : "0")
  // one line after the other; `tocando` is ours (an element's `paused` lies while it waits for a source)
  const tocador = new Audio()
  const fila = []
  let tocando = false
  function tocar(audio) {
    fila.push(audio)
    if (!tocando) proxima()
  }
  function proxima() {
    const a = fila.shift()
    tocando = !!a
    if (!a) return
    tocador.src = `${API}/voz/${a}`
    tocador.play().catch((erro) => {
      $("voz").textContent = `Não consegui tocar a fala (${erro.name}): clique no ▶ dela.`
      proxima()
    })
  }
  tocador.onended = tocador.onerror = () => {
    proxima()
    if (vista) desenharConversa()
  }
  tocador.onplaying = () => vista && desenharConversa()
  window.__oficinaPainel = { tocador, fila }
  function desenharConversa() {
    const linhas = vista.conversa ?? []
    // a line plays only while it's still the answer: not once he has said something after it, nor a stale one
    const ultimaDoLuan = linhas.findLast((l) => l.quem === "luan")?.id ?? 0
    for (const l of linhas)
      if (l.quem === "anfitriao" && l.audio && !tocadas.has(l.id)) {
        tocadas.add(l.id)
        if (l.id < ultimaDoLuan || Date.now() - l.em > 30_000) continue
        // the scene speaks when it's open (OBS, or a browser tab): here only without one, never twice
        if (!primeiraVista && ouvir.checked && !vista.cenas) tocar(l.audio)
      }
    primeiraVista = false
    $("anfitriao").textContent = ESTADO_DO_ANFITRIAO[vista.anfitriao] ?? vista.anfitriao
    const v = vista.voz ?? {}
    $("microfone").setAttribute("aria-pressed", String(!!v.ligada))
    $("microfone").textContent = v.ligada ? "Desligar o microfone" : "Ligar o microfone"
    $("voz").textContent = v.erro ? `Voz: ${v.erro}` : v.ligada ? (v.pronta ? "microfone aberto" : "abrindo o microfone…") : ""
    // the wait, step by step, where the next line will come
    const fase = tocando ? "falando" : vista.fase
    $("fase").textContent = FASES[fase] ?? ""
    $("fase").hidden = !FASES[fase]
    $("falar").classList.toggle("gravando", !!v.gravando)
    $("falar").textContent = v.gravando ? "Solte para mandar" : "Segure para falar"
    const chave = linhas.map((l) => `${l.id}${l.audio ? "a" : ""}`).join(",")
    if (chave === conversaVista) return
    conversaVista = chave
    const lista = $("conversa")
    const noFim = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 40
    lista.innerHTML =
      linhas
        .map((l) => {
          if (l.quem === "luan") return `<li class="luan"><span class="quem">Você${l.voz ? " · por voz" : ""}</span>${esc(l.texto)}</li>`
          if (l.quem === "anfitriao")
            return `<li class="anfitriao"><span class="quem">Claudinho${l.audio ? `<button type="button" data-audio="${esc(l.audio)}" title="Ouvir de novo">▶</button>` : ""}</span>${esc(l.texto)}</li>`
          if (l.quem === "recado")
            return `<li class="recado ${l.recusado ? "recusado" : ""}"><details><summary><span class="quem">${l.recusado ? `Recado recusado: ${esc(l.para)} não está numa bancada` : `Recado para ${esc(l.para)}`}</span></summary>${esc(l.texto)}</details></li>`
          return `<li class="aviso">${esc(l.texto)}</li>`
        })
        .join("") || `<li class="aviso">Fale ou escreva: o anfitrião conversa com você e leva recados pras bancadas.</li>`
    if (noFim) lista.scrollTop = lista.scrollHeight
  }
  $("conversa").addEventListener("click", (ev) => {
    const a = ev.target.closest("button[data-audio]")?.dataset.audio
    if (a) tocar(a)
  })
  async function enviar() {
    const texto = $("texto").value.trim()
    if (!texto) return
    $("texto").value = ""
    try {
      await fetch(`${API}/anfitriao`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ texto }) })
    } catch {
      raiz.dispatchEvent(new CustomEvent("oficina-erro", { bubbles: true, detail: "o servidor da oficina não respondeu" }))
    }
  }
  $("enviar").onclick = enviar
  $("texto").addEventListener("keydown", (ev) => ev.key === "Enter" && enviar())
  const voz = (acao) => fetch(`${API}/voz`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ acao }) }).catch(() => {})
  let segurando = false
  const comecar = () => {
    if (segurando) return
    segurando = true
    fila.length = 0
    tocador.pause()
    tocando = false
    voz("comecar")
  }
  const soltar = () => {
    if (!segurando) return
    segurando = false
    voz("parar")
  }
  const falar = $("falar")
  falar.addEventListener("pointerdown", (ev) => {
    falar.setPointerCapture(ev.pointerId)
    comecar()
  })
  falar.addEventListener("pointerup", soltar)
  falar.addEventListener("pointercancel", soltar)
  // Space held anywhere in the tab but in a field
  addEventListener("keydown", (ev) => {
    if (ev.code !== "Space" || ev.repeat || raiz.hidden || raiz.closest("[hidden]") || ev.target.closest?.("input, textarea, select")) return
    ev.preventDefault()
    comecar()
  })
  addEventListener("keyup", (ev) => ev.code === "Space" && soltar())
  addEventListener("blur", soltar)
  $("microfone").onclick = () => voz(vista?.voz?.ligada ? "desligar" : "ligar")
  $("reiniciar").onclick = () =>
    fetch(`${API}/anfitriao`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ acao: "reiniciar" }) }).catch(() => {})

  function desenhar() {
    if (!vista) return
    desenharConversa()
    const config = vista.configBancadas ?? []
    const naCena = vista.bancadas ?? []
    const sessoes = vista.sessoes ?? []
    $("contagem").textContent = `${config.length} de 6 bancadas`
    $("vazia").hidden = config.length > 0
    $("cortina").setAttribute("aria-pressed", String(!!vista.cortina))
    $("cortina").textContent = vista.cortina ? "Abrir a oficina" : "Fechar a oficina"

    // the benches: an input being typed in keeps its text and focus
    const foco = document.activeElement?.closest?.(".bancada")?.dataset.chave
    const lista = $("bancadas")
    if (foco && lista.querySelector(`[data-chave="${CSS.escape(foco)}"] input:focus`)) {
      // only the lines under it change
      for (const li of lista.children) li.querySelector(".quem").innerHTML = quem(li.dataset.chave)
    } else {
      lista.innerHTML = config
        .map(
          (b, i) => `
        <li class="bancada" data-chave="${esc(b.chave)}" style="--c: ${esc(b.cor)}">
          <span class="faixa"></span>
          <input type="text" value="${esc(b.rotulo)}" maxlength="40" placeholder="Nome na tela" aria-label="Nome da bancada na tela" />
          <span class="botoes">
            <button type="button" data-f="subir" title="Mais para a esquerda" ${i === 0 ? "disabled" : ""}>↑</button>
            <button type="button" data-f="descer" title="Mais para a direita" ${i === config.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" data-f="tirar" title="Tira da oficina (a sessão continua aberta)">Tirar</button>
          </span>
          <span class="cores">${(vista.cores ?? []).map((c) => `<button type="button" data-cor="${esc(c)}" style="--c: ${esc(c)}" aria-pressed="${c === b.cor}" aria-label="Cor ${esc(c)}"></button>`).join("")}</span>
          <span class="quem">${quem(b.chave)}</span>
        </li>`,
        )
        .join("")
    }

    function quem(chave) {
      const s = sessoes.find((x) => x.chave === chave)
      // the scene's view carries no session keys: its benches are in the same order as Luan's
      const c = naCena[config.findIndex((b) => b.chave === chave)]
      if (!s) return `sessão fechada · <b>a bancada fica vazia</b>`
      const fazendo = c?.estado === "trabalhando" ? ESTACOES[c.estacao] ?? c.estacao : ESTADOS[c?.estado ?? s.estado] ?? s.estado
      return `<b>${esc(s.nome)}</b> · ${esc(fazendo)} · ${haQuanto(s.visto)}`
    }

    // the sessions not on a bench
    const fora = sessoes.filter((s) => s.bancada < 0)
    const temFoco = abrindo && document.activeElement?.closest?.(".sessao")?.dataset.chave === abrindo
    if (!temFoco) {
      $("sessoes").innerHTML =
        fora
          .map(
            (s) => `
        <li class="sessao ${s.estado === "esperando" ? "esperando" : ""}" data-chave="${esc(s.chave)}">
          <span><span class="nome">${esc(s.nome)}</span> <span class="mudo">· ${esc(ESTADOS[s.estado] ?? s.estado)} · ${haQuanto(s.visto)}</span></span>
          ${
            abrindo === s.chave
              ? ""
              : `<button type="button" data-f="abrir" ${config.length >= 6 ? "disabled" : ""}>Pôr na bancada</button>`
          }
          ${
            abrindo === s.chave
              ? `<span class="por"><input type="text" maxlength="40" placeholder="Como aparece na live" aria-label="Nome da bancada na live" /><button type="button" class="primario" data-f="por">Pôr</button><button type="button" data-f="cancelar">✕</button></span>`
              : ""
          }
        </li>`,
          )
          .join("") || `<li class="mudo">Nenhuma outra sessão aberta.</li>`
      if (abrindo) raiz.querySelector(`.sessao[data-chave="${CSS.escape(abrindo)}"] input`)?.focus()
    }
  }

  // ---------- the benches ----------
  $("bancadas").addEventListener("click", (ev) => {
    const li = ev.target.closest(".bancada")
    if (!li) return
    const chave = li.dataset.chave
    const cor = ev.target.closest("button[data-cor]")?.dataset.cor
    if (cor) return mandar({ acao: "bancada", chave, cor })
    const f = ev.target.closest("button[data-f]")?.dataset.f
    if (f === "tirar") return mandar({ acao: "tirar", chave })
    if (f === "subir" || f === "descer") {
      const chaves = (vista.configBancadas ?? []).map((b) => b.chave)
      const i = chaves.indexOf(chave)
      const j = f === "subir" ? i - 1 : i + 1
      if (j < 0 || j >= chaves.length) return
      ;[chaves[i], chaves[j]] = [chaves[j], chaves[i]]
      mandar({ acao: "ordem", chaves })
    }
  })
  // a label goes out when the field is left or on Enter
  $("bancadas").addEventListener("change", (ev) => {
    const li = ev.target.closest(".bancada")
    if (li && ev.target.matches('input[type="text"]')) mandar({ acao: "bancada", chave: li.dataset.chave, rotulo: ev.target.value })
  })
  $("bancadas").addEventListener("keydown", (ev) => ev.key === "Enter" && ev.target.matches("input") && ev.target.blur())

  // ---------- the open sessions ----------
  function por(li) {
    const rotulo = li.querySelector("input").value.trim()
    if (!rotulo) return li.querySelector("input").focus()
    abrindo = null
    mandar({ acao: "bancada", chave: li.dataset.chave, rotulo })
  }
  $("sessoes").addEventListener("click", (ev) => {
    const li = ev.target.closest(".sessao")
    const f = ev.target.closest("button[data-f]")?.dataset.f
    if (!li || !f) return
    if (f === "abrir") abrindo = li.dataset.chave
    if (f === "cancelar") abrindo = null
    if (f === "por") return por(li)
    document.activeElement?.blur()
    desenhar()
  })
  $("sessoes").addEventListener("keydown", (ev) => {
    const li = ev.target.closest(".sessao")
    if (!li || !ev.target.matches("input")) return
    if (ev.key === "Enter") por(li)
    if (ev.key === "Escape") {
      abrindo = null
      ev.target.blur()
      desenhar()
    }
  })

  $("cortina").onclick = () => mandar({ acao: "cortina", fechada: !vista?.cortina })

  // ---------- the server ----------
  function conectar() {
    const es = new EventSource(`${API}/painel`)
    es.onmessage = (ev) => {
      try {
        vista = JSON.parse(ev.data)
      } catch {
        return
      }
      ultimo = vista
      ultimoEm = Date.now()
      desenhar()
      raiz.dispatchEvent(new CustomEvent("oficina-estado", { bubbles: true }))
    }
    es.onerror = () => raiz.dispatchEvent(new CustomEvent("oficina-estado", { bubbles: true }))
  }
  conectar()
}
