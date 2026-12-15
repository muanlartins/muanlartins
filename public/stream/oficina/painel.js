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
// - The vitrine (scripts/oficina/vitrine.mjs): the previews the benches sent, seen here first (GET /vitrine/<id>, or
//   the page itself); POST /painel { acao: "vitrine", vitrine: "mostrar" | "tirar" | "descartar", id } puts one on the
//   air, takes it off or drops it. The scene shows only the one on the air.
// - The camera (Luan, 2026-12-15, "Só a oficina"): POST /painel { acao: "plano", modo: "estudio" | "oficina", seguir }
//   shows the studio's podcast or only the workshop, as a panorama or following one bench (its key); the host can do
//   the same. While only the workshop is on screen this tab turns the Filtros source (his cut-out camera) off in the
//   Oficina scene, through obs-websocket (the password in the dock's URL, `#obs=`), and back on after.
//
// A session goes on the air only once Luan puts it on a bench, under the label he types here: the session's own name
// (it can say anything: "Mestrado") never leaves this tab.
//
// montarPainelOficina(raiz) draws it into raiz; estadoDaOficina() is the server's latest word (the dock's status line).

import { conectarObs } from "../obs-ws.js"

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
/* The composer: one cut box (its edge an outer layer 1 px wider, so the diagonals have it too) holding the
   attachments, the text and a bar with Anexar, the hint and Enviar. Its edge lights on focus, turns yellow for a
   draft from his voice and dashed while a file is dragged over it. */
.painel-oficina .compositor {
  --cut: 12px;
  margin-top: 8px;
  padding: 1px;
  background: rgb(133 167 255 / 0.45);
  transition: background 150ms var(--ease);
}
.painel-oficina .compositor:focus-within {
  background: var(--klein-claro);
}
.painel-oficina .compositor.rascunho {
  background: var(--amarelo);
}
.painel-oficina .compositor.arrastando {
  background: var(--paper);
}
.painel-oficina .compositor > .corpo {
  --cut: 11.6px;
  background: color-mix(in srgb, var(--navy) 72%, var(--klein));
}
.painel-oficina .compositor.arrastando > .corpo {
  background: var(--klein);
}
.painel-oficina .compositor textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 46px;
  max-height: 220px;
  padding: 10px 12px 4px;
  font: inherit;
  font-size: 15px;
  line-height: 1.4;
  color: var(--paper);
  background: transparent;
  border: 0;
  resize: none;
}
/* the box's edge is the focus ring */
.painel-oficina .compositor textarea:focus-visible {
  outline: none;
}
.painel-oficina .compositor textarea::placeholder {
  color: rgb(244 245 247 / 0.5);
}
.painel-oficina .compositor .barra {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 6px 6px;
}
.painel-oficina .compositor .barra .dica {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: rgb(244 245 247 / 0.55);
}
.painel-oficina .compositor.rascunho .barra .dica {
  color: var(--amarelo);
}
.painel-oficina .compositor .icone {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: var(--klein-claro);
  background: transparent;
  border: 0;
}
.painel-oficina .compositor .icone:hover {
  color: var(--paper);
  background: rgb(133 167 255 / 0.15);
}
.painel-oficina .compositor .icone svg {
  width: 18px;
  height: 18px;
}
.painel-oficina .compositor .barra button:not(.icone) {
  padding: 5px 12px;
}
.painel-oficina kbd {
  margin-left: 8px;
  padding: 1px 6px;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  color: rgb(244 245 247 / 0.75);
  border: 1px solid rgb(133 167 255 / 0.45);
}
.painel-oficina .estado-voz {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  align-items: center;
  margin-top: 6px;
}
.painel-oficina .estado-voz:not(:has(> :not([hidden]):not(:empty))) {
  display: none;
}
.painel-oficina .anexos {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 8px 8px 0;
  list-style: none;
}
.painel-oficina .anexos:empty {
  display: none;
}
.painel-oficina .anexo {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 4px 4px 4px 4px;
  font-size: 12px;
  background: rgb(133 167 255 / 0.14);
  border: 1px solid rgb(133 167 255 / 0.3);
}
.painel-oficina .anexo img {
  width: 56px;
  height: 42px;
  object-fit: cover;
}
.painel-oficina .anexo span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 160px;
}
.painel-oficina .anexo button {
  padding: 0 6px;
  background: transparent;
  border: 0;
  color: rgb(244 245 247 / 0.7);
}
.painel-oficina .anexo button:hover {
  color: var(--paper);
}
.painel-oficina .anexo.subindo {
  opacity: 0.55;
}
.painel-oficina .cerebro {
  display: inline-block;
  margin-left: 6px;
  padding: 0 5px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #0b1026;
  background: #f4f5f7;
  vertical-align: 1px;
}
.painel-oficina .luan .texto-luan {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 9em;
  overflow: auto;
  display: block;
}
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
  display: block;
  width: 100%;
  margin-top: 8px;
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
.painel-oficina .vitrine {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}
.painel-oficina .previa {
  display: grid;
  gap: 6px;
  padding: 8px;
  background: rgb(133 167 255 / 0.08);
  border-left: 4px solid var(--c);
}
.painel-oficina .previa.no-ar {
  background: rgb(255 209 102 / 0.14);
  outline: 2px solid var(--amarelo);
}
.painel-oficina .previa .janela {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #000a26;
}
.painel-oficina .previa .janela img,
.painel-oficina .previa .janela video {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}
.painel-oficina .previa .janela iframe {
  position: absolute;
  left: 0;
  top: 0;
  width: 1920px;
  height: 1080px;
  border: 0;
  transform-origin: 0 0;
  transform: scale(var(--k, 0.2));
  pointer-events: none;
}
.painel-oficina .previa .titulo {
  font-weight: 600;
}
.painel-oficina .previa .de {
  font-size: 13px;
  color: rgb(244 245 247 / 0.6);
}
.painel-oficina .previa .selo {
  display: inline-block;
  margin-right: 6px;
  padding: 0 6px;
  font-size: 12px;
  font-weight: 700;
  color: var(--navy);
  background: var(--amarelo);
}
.painel-oficina .camera {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.painel-oficina .camera button[aria-pressed="true"] {
  background: var(--klein);
  border-color: var(--amarelo);
  color: var(--paper);
}
.painel-oficina .camera select {
  flex: 1;
  min-width: 140px;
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
    <button type="button" class="falar" data-c="falar" title="Segure enquanto fala (ou segure Espaço com o painel em foco)"></button>
    <div class="compositor cortado" data-c="caixa">
      <div class="corpo cortado">
        <ul class="anexos" data-c="anexos" aria-label="Anexos que vão com a mensagem"></ul>
        <textarea data-c="texto" rows="1" maxlength="40000" placeholder="Escreva, cole um texto ou uma imagem…" aria-label="Mensagem pro anfitrião"></textarea>
        <div class="barra">
          <button type="button" class="icone" data-c="anexar" title="Anexar arquivos (ou cole com Ctrl+V, ou arraste aqui)" aria-label="Anexar arquivos"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></button>
          <span class="dica" data-c="dica"></span>
          <button type="button" data-c="descartar" hidden>Descartar</button>
          <button type="button" class="primario" data-c="enviar">Enviar</button>
        </div>
      </div>
      <input type="file" data-c="arquivos" multiple hidden />
    </div>
    <p class="mudo estado-voz">
      <span data-c="voz"></span>
      <span data-c="som" hidden></span>
      <button type="button" data-c="ativar-som" hidden>Ativar o som do anfitrião</button>
    </p>

    <h2>Vitrine <small data-c="vitrine-conta">só vai pro ar o que você puser</small></h2>
    <ul class="vitrine" data-c="vitrine"></ul>

    <h2>Câmera <small data-c="camera-obs"></small></h2>
    <div class="camera">
      <button type="button" data-c="estudio" aria-pressed="true" title="O estúdio: você e o anfitrião, a oficina atrás do vidro">Estúdio</button>
      <button type="button" data-c="so-oficina" aria-pressed="false" title="Só os Claudinhos trabalhando, pelo vidro; você sai da tela">Só a oficina</button>
      <select data-c="seguir" aria-label="Seguir uma bancada">
        <option value="">Panorama: todas as bancadas</option>
      </select>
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
  // the draft his last spoken line left in the box (the server's voz.rascunho), once each
  let rascunhoVisto = null
  let deVoz = false
  // one line after the other; `tocando` is ours (an element's `paused` lies while it waits for a source)
  const tocador = new Audio()
  const fila = []
  let tocando = false
  function tocar(audio) {
    fila.push(audio)
    if (!tocando) proxima()
  }
  let progresso = 0 // when the line last moved: a stream that stops without ending must not hold the queue forever
  function proxima() {
    const a = fila.shift()
    tocando = !!a
    if (!a) return
    progresso = Date.now()
    tocador.src = `${API}/voz/${a}`
    tocador.play().then(
      () => mostrarBloqueio(false),
      (erro) => {
        // the browser wants a click on the page first (Brave and Chrome, before any): keep the line for that click
        if (erro.name === "NotAllowedError") {
          fila.unshift(a)
          tocando = false
          mostrarBloqueio(true)
        } else proxima()
      },
    )
  }
  function mostrarBloqueio(on) {
    $("ativar-som").hidden = !on
  }
  $("ativar-som").onclick = () => {
    mostrarBloqueio(false)
    if (!tocando) proxima()
  }
  tocador.ontimeupdate = () => (progresso = Date.now())
  tocador.onended = tocador.onerror = () => {
    proxima()
    if (vista) desenharConversa()
  }
  setInterval(() => {
    if (!tocando || Date.now() - progresso < 10_000) return
    tocador.pause()
    tocador.removeAttribute("src")
    proxima()
    if (vista) desenharConversa()
  }, 1000)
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
        if (!primeiraVista && !vista.cenas) tocar(l.audio)
      }
    // why the panel is quiet: the scene speaks while it's open (in OBS, or a forgotten browser tab)
    $("som").hidden = !vista.cenas
    $("som").textContent = vista.cenas ? `a fala toca na cena aberta (${vista.cenas})` : ""
    $("anfitriao").textContent = ESTADO_DO_ANFITRIAO[vista.anfitriao] ?? vista.anfitriao
    const v = vista.voz ?? {}
    $("voz").textContent = v.erro ? `Voz: ${v.erro}` : v.transcrevendo ? "Transcrevendo sua fala…" : v.ligada && !v.pronta ? "Abrindo o microfone…" : ""
    // a spoken line comes back as a draft in the box: Enter sends it, Esc drops it (one from before this panel opened
    // is old news)
    if (v.rascunho && v.rascunho.id !== rascunhoVisto) {
      rascunhoVisto = v.rascunho.id
      if (!primeiraVista) receberRascunho(v.rascunho.texto)
    }
    primeiraVista = false
    // the wait, step by step, where the next line will come
    const fase = tocando ? "falando" : vista.fase
    $("fase").textContent = FASES[fase] ?? ""
    $("fase").hidden = !FASES[fase]
    $("falar").classList.toggle("gravando", !!v.gravando)
    const rotulo = v.gravando ? "Gravando · solte pra ver o texto" : "Segure para falar"
    if ($("falar").dataset.rotulo !== rotulo) {
      $("falar").dataset.rotulo = rotulo
      $("falar").innerHTML = v.gravando ? esc(rotulo) : `${esc(rotulo)}<kbd>Espaço</kbd>`
    }
    const chave = linhas.map((l) => `${l.id}${l.audio ? "a" : ""}`).join(",")
    if (chave === conversaVista) return
    conversaVista = chave
    const lista = $("conversa")
    const noFim = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 40
    lista.innerHTML =
      linhas
        .map((l) => {
          if (l.quem === "luan")
            return `<li class="luan"><span class="quem">Você${l.voz ? " · por voz" : ""}</span><span class="texto-luan">${esc(l.texto)}</span>${
              l.anexos?.length
                ? `<ul class="anexos">${l.anexos.map((x) => `<li class="anexo">${x.tipo === "imagem" ? `<img src="${esc(`${API}/anexo/${x.id}`)}" alt="" loading="lazy" />` : ""}<span>${esc(x.nome)}</span></li>`).join("")}</ul>`
                : ""
            }</li>`
          if (l.quem === "anfitriao")
            return `<li class="anfitriao"><span class="quem">Claudinho${l.audio ? `<button type="button" data-audio="${esc(l.audio)}" data-id="${l.id}" title="Ouvir de novo (na live, com a cena aberta)">▶</button>` : ""}</span>${esc(l.texto)}</li>`
          if (l.quem === "recado")
            return `<li class="recado ${l.recusado ? "recusado" : ""}"><details><summary><span class="quem">${l.recusado ? `Recado recusado: ${esc(l.para)} não está numa bancada` : `Recado para ${esc(l.para)}${l.codex ? " (Codex)" : ""}`}</span></summary>${esc(l.texto)}</details></li>`
          return `<li class="aviso">${esc(l.texto)}</li>`
        })
        .join("") || `<li class="aviso">Fale ou escreva: o anfitrião conversa com você e leva recados pras bancadas.</li>`
    if (noFim) lista.scrollTop = lista.scrollHeight
  }
  $("conversa").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-audio]")
    if (!b) return
    // with the scene open, again on the air (its balloon and its sound to the stream); here only without one
    if (vista?.cenas && b.dataset.id)
      fetch(`${API}/anfitriao`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ acao: "repetir", id: Number(b.dataset.id) }) }).catch(() => tocar(b.dataset.audio))
    else tocar(b.dataset.audio)
  })
  // the attachments waiting to go with the next message: pasted (Ctrl+V), dropped or picked, sent to the server at once
  // (they stay on this PC: the server keeps them for the benches, the scene never sees them)
  const anexos = [] // { chave, nome, tipo, id?, erro?, url? }
  let chaveDeAnexo = 0
  function desenharAnexos() {
    $("anexos").innerHTML = anexos
      .map(
        (a) => `<li class="anexo ${a.id ? "" : "subindo"}" data-chave="${a.chave}">${a.url ? `<img src="${esc(a.url)}" alt="" />` : ""}<span title="${esc(a.nome)}">${esc(a.erro ? `${a.nome}: ${a.erro}` : a.nome)}</span><button type="button" data-f="tirar-anexo" aria-label="Tirar ${esc(a.nome)}">✕</button></li>`,
      )
      .join("")
  }
  async function anexar(arquivos) {
    for (const f of arquivos) {
      const a = { chave: ++chaveDeAnexo, nome: f.name || "colado", url: f.type.startsWith("image/") ? URL.createObjectURL(f) : null }
      anexos.push(a)
      desenharAnexos()
      try {
        const r = await fetch(`${API}/anexo?nome=${encodeURIComponent(f.name || `colado.${(f.type.split("/")[1] || "bin").replace("jpeg", "jpg")}`)}`, { method: "POST", body: f })
        const j = await r.json()
        if (j.erro) a.erro = j.erro
        else Object.assign(a, { id: j.id, nome: j.nome, tipo: j.tipo })
      } catch {
        a.erro = "o servidor da oficina não respondeu"
      }
      desenharAnexos()
    }
  }
  $("anexos").addEventListener("click", (ev) => {
    const li = ev.target.closest("[data-f='tirar-anexo']")?.closest(".anexo")
    const i = anexos.findIndex((a) => String(a.chave) === li?.dataset.chave)
    if (i < 0) return
    if (anexos[i].url) URL.revokeObjectURL(anexos[i].url)
    anexos.splice(i, 1)
    desenharAnexos()
  })
  $("anexar").onclick = () => $("arquivos").click()
  $("arquivos").onchange = () => {
    anexar([...$("arquivos").files])
    $("arquivos").value = ""
  }
  // Ctrl+V: a copied picture or file becomes an attachment; text pastes into the box as usual
  $("texto").addEventListener("paste", (ev) => {
    const arquivos = [...(ev.clipboardData?.files ?? [])]
    if (!arquivos.length) return
    ev.preventDefault()
    anexar(arquivos)
  })
  const caixa = $("caixa")
  caixa.addEventListener("dragover", (ev) => {
    if (![...(ev.dataTransfer?.types ?? [])].includes("Files")) return
    ev.preventDefault()
    caixa.classList.add("arrastando")
  })
  caixa.addEventListener("dragleave", () => caixa.classList.remove("arrastando"))
  caixa.addEventListener("drop", (ev) => {
    caixa.classList.remove("arrastando")
    const arquivos = [...(ev.dataTransfer?.files ?? [])]
    if (!arquivos.length) return
    ev.preventDefault()
    anexar(arquivos)
  })
  /** Takes the uploaded attachments out of the box, for the message going now; returns their ids. */
  function levarAnexos() {
    const prontos = anexos.filter((a) => a.id)
    for (const a of prontos) {
      if (a.url) URL.revokeObjectURL(a.url)
      anexos.splice(anexos.indexOf(a), 1)
    }
    desenharAnexos()
    return prontos.map((a) => a.id)
  }
  async function enviar() {
    const texto = $("texto").value.trim()
    if (anexos.some((a) => !a.id && !a.erro)) return // still uploading: Enviar again in a moment
    if (!texto && !anexos.some((a) => a.id)) return
    const porVoz = deVoz
    limparTexto()
    const ids = levarAnexos()
    try {
      await fetch(`${API}/anfitriao`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ texto, anexos: ids, voz: porVoz }) })
    } catch {
      raiz.dispatchEvent(new CustomEvent("oficina-erro", { bubbles: true, detail: "o servidor da oficina não respondeu" }))
    }
  }
  $("enviar").onclick = enviar
  // the box's hint and edge: what Enter does now
  const DICA = "Enter envia · Shift+Enter quebra a linha"
  function marcar() {
    $("caixa").classList.toggle("rascunho", deVoz)
    $("descartar").hidden = !deVoz
    $("dica").textContent = deVoz ? "Sua fala · Enter envia · Esc descarta" : DICA
  }
  function limparTexto() {
    $("texto").value = ""
    deVoz = false
    crescer()
    marcar()
  }
  /** His spoken line, into the box to send or drop (after what's typed there, if anything). */
  function receberRascunho(texto) {
    const t = $("texto")
    t.value = t.value.trim() ? `${t.value.trimEnd()} ${texto}` : texto
    deVoz = true
    crescer()
    marcar()
  }
  /** Esc: the draft goes (the attachments stay, each has its ✕). */
  function descartar() {
    if (!$("texto").value && !deVoz) return false
    limparTexto()
    return true
  }
  $("descartar").onclick = descartar
  // the box grows with what's in it (a pasted text), up to its max-height
  const crescer = () => {
    const t = $("texto")
    t.style.height = "auto"
    t.style.height = `${t.scrollHeight + 2}px`
  }
  $("texto").addEventListener("input", () => {
    crescer()
    if (deVoz && !$("texto").value.trim()) {
      deVoz = false
      marcar()
    }
  })
  // Enter sends, Shift+Enter breaks the line, Esc drops what's written
  $("texto").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault()
      enviar()
    }
    if (ev.key === "Escape" && descartar()) ev.preventDefault()
  })
  // a draft from his voice waits with the focus anywhere in the tab but in another field: Enter, Esc
  addEventListener("keydown", (ev) => {
    if (!deVoz || ev.repeat || raiz.hidden || raiz.closest("[hidden]") || ev.target.closest?.("input, textarea, select")) return
    // (the talk button keeps the focus after it's held: Enter there sends too, never "clicks" it)
    if (ev.key === "Enter") {
      ev.preventDefault()
      enviar()
    }
    if (ev.key === "Escape" && descartar()) ev.preventDefault()
  })
  marcar()
  const voz = (acao, extra = {}) =>
    fetch(`${API}/voz`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ acao, ...extra }) }).catch(() => {})
  let segurando = false
  const comecar = () => {
    if (segurando) return
    segurando = true
    fila.length = 0
    tocador.pause()
    tocando = false
    voz("comecar")
  }
  // the line comes back as a draft in the box (receberRascunho), sent with whatever is attached there
  const soltar = () => {
    if (!segurando) return
    segurando = false
    voz("parar")
  }
  // the mic opens as he comes to the panel, so the first word isn't lost while it opens (no switch: Luan, 2026-12-15,
  // "controle, não barreira"); it stays open while the server runs, only ever listened to while he holds
  raiz.addEventListener("pointerenter", () => {
    const v = vista?.voz
    if (vista && !v?.ligada && !v?.erro) voz("ligar")
  })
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
  $("reiniciar").onclick = () =>
    fetch(`${API}/anfitriao`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ acao: "reiniciar" }) }).catch(() => {})

  // ---------- the vitrine ----------
  let vitrineVista = ""
  function desenharVitrine() {
    const v = vista.vitrine ?? { itens: [], noAr: null }
    const config = vista.configBancadas ?? []
    const novas = v.itens.filter((i) => !i.aprovada).length
    $("vitrine-conta").textContent = v.noAr ? "uma no ar" : novas ? `${novas} esperando você` : "só vai pro ar o que você puser"
    // drawn again only when it changes: a video playing here keeps playing
    const chave = `${v.noAr}|${v.itens.map((i) => i.id).join(",")}|${config.map((b) => b.chave + b.cor).join(",")}`
    if (chave === vitrineVista) return
    vitrineVista = chave
    const lista = $("vitrine")
    lista.innerHTML =
      v.itens
        .map((i) => {
          const cor = config.find((b) => b.chave === i.chave)?.cor ?? "#85a7ff"
          const noAr = v.noAr === i.id
          const janela =
            i.tipo === "imagem"
              ? `<img src="${API}/vitrine/${esc(i.id)}" alt="" />`
              : i.tipo === "video"
                ? `<video src="${API}/vitrine/${esc(i.id)}" muted loop playsinline controls preload="metadata"></video>`
                : `<iframe src="${esc(i.url)}" loading="lazy" tabindex="-1" title="Prévia"></iframe>`
          return `
        <li class="previa ${noAr ? "no-ar" : ""}" data-id="${esc(i.id)}" style="--c: ${esc(cor)}">
          <div class="janela">${janela}</div>
          <span class="titulo">${noAr ? '<span class="selo">NO AR</span>' : ""}${esc(i.titulo)}</span>
          <span class="de">${esc(i.rotulo || "Bancada")} · ${{ imagem: "imagem", video: "vídeo", pagina: "página" }[i.tipo]} · ${haQuanto((Date.now() - i.em) / 1000)}${i.tipo === "pagina" ? " · ao vivo: mostra o que a página mostrar" : ""}</span>
          <span class="linha">
            ${noAr ? `<button type="button" data-f="tirar">Tirar do ar</button>` : `<button type="button" class="primario" data-f="mostrar">Pôr no ar</button>`}
            <button type="button" data-f="descartar">Descartar</button>
          </span>
        </li>`
        })
        .join("") || `<li class="mudo">Nenhuma prévia. Peça pro anfitrião: "Placar, manda uma prévia pra vitrine".</li>`
    // a page drawn at 1920×1080, shrunk to the window
    for (const f of lista.querySelectorAll("iframe")) f.style.setProperty("--k", String(f.parentElement.clientWidth / 1920 || 0.2))
  }
  $("vitrine").addEventListener("click", (ev) => {
    const id = ev.target.closest(".previa")?.dataset.id
    const f = ev.target.closest("button[data-f]")?.dataset.f
    if (!id || !f) return
    if (f === "descartar" && !confirm("Descartar essa prévia?")) return
    mandar({ acao: "vitrine", vitrine: f, id })
  })

  function desenhar() {
    if (!vista) return
    desenharConversa()
    desenharVitrine()
    const config = vista.configBancadas ?? []
    const naCena = vista.bancadas ?? []
    const sessoes = vista.sessoes ?? []
    $("contagem").textContent = `${config.length} de 6 bancadas`
    $("vazia").hidden = config.length > 0
    $("cortina").setAttribute("aria-pressed", String(!!vista.cortina))
    $("cortina").textContent = vista.cortina ? "Abrir a oficina" : "Fechar a oficina"
    desenharCamera(config)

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
      return `<b>${esc(s.nome)}</b>${s.cerebro === "codex" ? `<span class="cerebro">CODEX</span>` : ""} · ${esc(fazendo)} · ${haQuanto(s.visto)}`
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
          <span><span class="nome">${esc(s.nome)}</span>${s.cerebro === "codex" ? `<span class="cerebro">CODEX</span>` : ""} <span class="mudo">· ${esc(ESTADOS[s.estado] ?? s.estado)} · ${haQuanto(s.visto)}</span></span>
          ${
            abrindo === s.chave
              ? ""
              : `<button type="button" data-f="abrir" ${config.length >= 6 ? "disabled" : ""}>Pôr na bancada</button>`
          }
          ${
            abrindo === s.chave
              ? `<span class="por"><input type="text" maxlength="40" value="${esc((s.nome ?? "").slice(0, 40))}" placeholder="Como aparece na live" aria-label="Nome da bancada na live" /><button type="button" class="primario" data-f="por">Pôr</button><button type="button" data-f="cancelar">✕</button></span>`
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
    // the session's own name is already in the box (Luan, 2026-12-15: the terminal's name as the bench's, no
    // typing): Enter or Pôr puts it on, and what's shown is still his to change before it goes on the air
    if (f === "abrir") {
      const caixa = $("sessoes").querySelector(`.sessao[data-chave="${CSS.escape(abrindo)}"] input`)
      caixa?.focus()
      caixa?.select()
    }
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

  // ---------- the camera: the studio, or only the workshop (a panorama or one bench followed) ----------
  const seguidaAgora = () => {
    const i = vista?.plano?.seguir ?? -1
    return i >= 0 ? (vista.configBancadas ?? [])[i]?.chave ?? null : null
  }
  function desenharCamera(config) {
    const oficina = vista.plano?.modo === "oficina"
    $("estudio").setAttribute("aria-pressed", String(!oficina))
    $("so-oficina").setAttribute("aria-pressed", String(oficina))
    const sel = $("seguir")
    if (document.activeElement !== sel) {
      sel.innerHTML = `<option value="">Panorama: todas as bancadas</option>${config.map((b, i) => `<option value="${esc(b.chave)}">Seguir ${esc(b.rotulo || `Claudinho ${i + 1}`)}</option>`).join("")}`
      sel.value = seguidaAgora() ?? ""
    }
    aplicarNoObs()
  }
  $("estudio").onclick = () => mandar({ acao: "plano", modo: "estudio" })
  $("so-oficina").onclick = () => mandar({ acao: "plano", modo: "oficina", seguir: $("seguir").value || null })
  $("seguir").onchange = () => mandar({ acao: "plano", modo: "oficina", seguir: $("seguir").value || null })

  // his cut-out camera off in OBS while only the workshop shows (the scene and ?frente hide the rest themselves)
  const senhaObs = new URLSearchParams(location.hash.slice(1)).get("obs")
  const obs = senhaObs ? conectarObs(senhaObs, { aoMudar: () => ((aplicado = null), aplicarNoObs()) }) : null
  let aplicado = null
  let aplicando = false
  async function aplicarNoObs() {
    const comLuan = !vista?.plano?.semLuan
    $("camera-obs").textContent = !obs ? "sem a senha do OBS: ligue e desligue o Filtros na mão" : !obs.pronto ? "OBS desconectado" : comLuan ? "" : "sua câmera fora da tela"
    if (!obs?.pronto || aplicando || aplicado === comLuan) return
    aplicando = true
    try {
      const item = await obs.pedir("GetSceneItemId", { sceneName: "Oficina", sourceName: "Filtros" })
      if (item && (await obs.pedir("SetSceneItemEnabled", { sceneName: "Oficina", sceneItemId: item.sceneItemId, sceneItemEnabled: comLuan }))) aplicado = comLuan
    } finally {
      aplicando = false
    }
    if (obs.pronto && aplicado !== !vista?.plano?.semLuan) setTimeout(aplicarNoObs, 5000)
  }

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
