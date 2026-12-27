// The Oficina's controls, as the Sala dock's tab (sala-painel.html). It talks to the oficina's server
// (scripts/oficina/oficina.mjs, 127.0.0.1:8807; `?oficina=` in the dock's URL points elsewhere), never to the scene:
// GET /painel (server-sent events) is all it draws, POST /painel every action (acaoDoPainel() there).
//
// - The screen: the mosaic's layout (grade, destaque, cheia), which bench is highlighted, and the curtain.
// - The benches: a session goes on the air only once Luan puts it on one, by the roadmap item he picks for it or the
//   name he types; its own name (it can say anything: "Mestrado") never leaves this tab. A bench can be hidden, and
//   freed: the files it sends go on its tile without asking, for 8 hours (a page still asks: it can change later).
// - The previews (scripts/oficina/vitrine.mjs): seen here first; "Pôr no ar" shows one in its bench's tile, "Destacar"
//   there and big.
// - The highlighted video plays in OBS's own media source, "Oficina · Vídeo", under the page (OBS's browser froze videos,
//   2026-12-15): the page says where its window is (`janela`), this dock puts the source there through obs-websocket
//   (the password in the dock's URL, `#obs=`) and says so, and the page opens its hole. The player drives it; a sound's
//   is the page's.
//
// A session waiting for Luan (a question, a permission, its turn over and idle for input) is hard to miss (Luan,
// 2026-12-18: "às vezes eu perco que a sessão está esperando e nem sei"): a pulsing yellow block on top of this tab
// with each one by its bench's name and its own and how long it's been, and an `oficina-chamando` event on the
// window ({ detail: [{ chave, rotulo, nome, desde }] }) for the Sala dock to call him from any tab.
//
// montarPainelOficina(raiz) draws it into raiz; estadoDaOficina() is the server's latest word (the dock's status line).

import { conectarObs } from "../obs-ws.js"

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const API = new URLSearchParams(location.search).get("oficina") || "http://127.0.0.1:8807"

// the on-air sound's or video's player (desenharTocador fills it); drawn icons, as not every font has ⏮ and ⏸
const ICONE = {
  inicio: `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><rect x="1" y="1.5" width="2" height="9" fill="currentColor"/><path d="M11 1.5v9L3.5 6z" fill="currentColor"/></svg>`,
  pausar: `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" fill="currentColor"/><rect x="7" y="1.5" width="3" height="9" fill="currentColor"/></svg>`,
  tocar: `<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 1.5v9L10.5 6z" fill="currentColor"/></svg>`,
}
const TOCADOR = `
          <div class="tocador" role="group" aria-label="Tocador da live">
            <span class="botoes">
              <button type="button" data-t="inicio" title="Do começo" aria-label="Do começo">${ICONE.inicio}</button>
              <button type="button" data-t="-10" title="Voltar 10 segundos">−10 s</button>
              <button type="button" class="primario" data-t="tocar">${ICONE.pausar} Pausar</button>
              <button type="button" data-t="10" title="Avançar 10 segundos">+10 s</button>
            </span>
            <input type="range" class="barra" min="0" max="0" step="0.1" value="0" aria-label="Posição na live" />
            <span class="tempo mudo">esperando a cena no OBS…</span>
            <label class="volume">Volume na live <input type="range" min="0" max="100" step="1" value="100" /> <output>100%</output></label>
          </div>`
const ESTADOS = {
  trabalhando: "trabalhando",
  pensando: "pensando",
  esperando: "esperando você",
  pronto: "pronto",
  entregue: "entregue!",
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
// the layouts as thumbnails of themselves
const mini = (blocos) => `<svg viewBox="0 0 160 90" aria-hidden="true"><rect width="160" height="90" style="fill: var(--navy)"/>${blocos.map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" style="fill: var(--${c ?? "klein-claro"})"/>`).join("")}</svg>`
const CAMERA = [4, 66, 34, 20, "paper"]
const MODOS = [
  ["grade", "Grade", "todas iguais", mini([CAMERA, [43, 4, 55, 39], [101, 4, 55, 39], [43, 47, 55, 39], [101, 47, 55, 39]])],
  ["destaque", "Destaque", "uma grande", mini([CAMERA, [43, 4, 113, 64], [43, 72, 35, 14], [82, 72, 35, 14], [121, 72, 35, 14]])],
  ["cheia", "Tela cheia", "cobre a câmera", mini([[4, 4, 152, 82]])],
]
const haQuanto = (s) => (s < 60 ? "agora" : s < 3600 ? `há ${Math.round(s / 60)} min` : `há ${Math.round(s / 3600)} h`)

let ultimo = null
let ultimoEm = 0
/** The server's latest word, if it spoke in the last 30 s (it speaks every 15 s). */
export function estadoDaOficina() {
  return ultimo && Date.now() - ultimoEm < 30e3 ? ultimo : null
}

const ESTILO = `
/* sessions waiting for Luan: impossible to miss */
.painel-oficina .chamando {
  display: grid;
  gap: 6px;
  margin: 4px 0 10px;
}
.painel-oficina .chamando[hidden] {
  display: none;
}
.painel-oficina .chamando .chamado {
  --cut: 12px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 2px 12px;
  padding: 12px 14px;
  color: var(--navy);
  background: var(--amarelo);
  animation: oficina-chama 1s ease-in-out infinite alternate;
}
.painel-oficina .chamando .chamado .sino {
  grid-row: span 2;
  font-size: 30px;
  line-height: 1;
  font-weight: 800;
}
.painel-oficina .chamando .chamado b {
  font-size: 19px;
  font-weight: 700;
}
.painel-oficina .chamando .chamado small {
  font-size: 13px;
  font-weight: 500;
}
@keyframes oficina-chama {
  from {
    box-shadow: 0 0 0 0 rgb(255 209 102 / 0.9);
    filter: brightness(1);
  }
  to {
    box-shadow: 0 0 0 6px rgb(255 209 102 / 0);
    filter: brightness(1.12);
  }
}
@media (prefers-reduced-motion: reduce) {
  .painel-oficina .chamando .chamado {
    animation: none;
  }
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
.painel-oficina .planos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.painel-oficina .tile {
  --cut: 12px;
  position: relative;
  display: block;
  width: 100%;
  padding: 1px;
  text-align: left;
  background: rgb(133 167 255 / 0.35);
  border: 0;
}
.painel-oficina .tile > .dentro {
  --cut: 11.6px;
  display: block;
  height: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  background: color-mix(in srgb, var(--navy) 72%, var(--klein));
  transition: background 150ms var(--ease);
}
.painel-oficina .tile:hover:not([aria-checked="true"]) {
  background: var(--klein-claro);
}
.painel-oficina .tile:focus-visible {
  outline: 2px solid var(--amarelo);
  outline-offset: 2px;
}
.painel-oficina .tile[aria-checked="true"] {
  background: var(--klein-claro);
}
.painel-oficina .tile[aria-checked="true"] > .dentro {
  background: var(--klein);
}
.painel-oficina .tile svg {
  display: block;
  width: 100%;
  height: auto;
  margin-bottom: 6px;
}
.painel-oficina .tile b {
  display: block;
  font-size: 15px;
  font-weight: 600;
}
.painel-oficina .tile small {
  display: block;
  font-size: 12px;
  color: rgb(244 245 247 / 0.65);
}
.painel-oficina .tile .na-tela {
  position: absolute;
  top: 7px;
  right: 7px;
  padding: 1px 6px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--navy);
  background: var(--amarelo);
}
.painel-oficina .tile:not([aria-checked="true"]) .na-tela {
  display: none;
}
/* a sound in the vitrine's list: its player on the window's navy, a note over it */
.painel-oficina .som-previa {
  display: grid;
  place-items: center;
  gap: 6px;
  height: 100%;
  padding: 10px;
  box-sizing: border-box;
}
.painel-oficina .som-previa span {
  font-size: 32px;
  color: var(--c, var(--klein-claro));
}
.painel-oficina .som-previa audio {
  width: 100%;
}
.painel-oficina .som-previa small {
  color: var(--paper);
  opacity: 0.7;
}
/* the on-air player: it drives the scene's sound in OBS, the one the stream hears */
.painel-oficina .tocador {
  display: grid;
  gap: 6px;
  padding: 8px;
  background: rgb(255 209 102 / 0.1);
}
.painel-oficina .tocador .botoes {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.painel-oficina .tocador .botoes button {
  flex: 1 1 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-variant-numeric: tabular-nums;
}
.painel-oficina .tocador .barra,
.painel-oficina .tocador .volume input {
  width: 100%;
  accent-color: var(--amarelo);
}
.painel-oficina .tocador .tempo {
  font-variant-numeric: tabular-nums;
}
.painel-oficina .tocador .volume {
  display: grid;
  grid-template-columns: auto 1fr 3.5em;
  align-items: center;
  gap: 8px;
}
.painel-oficina .tocador .volume output {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.painel-oficina .cortina[aria-pressed="true"] {
  background: var(--loss);
  border-color: var(--amarelo);
}
/* The layouts, as pictures of themselves; the one on the air lit Klein. */
.painel-oficina .planos {
  grid-template-columns: repeat(3, 1fr);
}
.painel-oficina .tile > .dentro {
  padding: 8px;
}
.painel-oficina .cortina {
  width: 100%;
  margin-top: 8px;
}
.painel-oficina .bancada .faixa {
  grid-row: 1 / span 6;
}
.painel-oficina .bancada .cores {
  grid-column: 2 / 4;
}
.painel-oficina .bancada.fora-da-tela {
  opacity: 0.65;
}
.painel-oficina .bancada :is(select, .campo-nome) {
  grid-column: 2 / 4;
  width: 100%;
  min-width: 0;
}
.painel-oficina .bancada .acoes {
  grid-column: 2 / 4;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.painel-oficina .bancada .acoes button {
  padding: 4px 9px;
}
.painel-oficina .bancada .acoes button[aria-pressed="true"] {
  color: var(--navy);
  background: var(--amarelo);
}
`

export function montarPainelOficina(raiz) {
  if (!document.getElementById("css-painel-oficina")) document.head.append(Object.assign(document.createElement("style"), { id: "css-painel-oficina", textContent: ESTILO }))
  raiz.classList.add("painel-oficina")
  raiz.innerHTML = `
    <div class="chamando" data-c="chamando" role="alert" hidden></div>
    <h2>Na tela <small data-c="obs"></small></h2>
    <div class="planos" role="radiogroup" aria-label="Como a oficina aparece">
      ${MODOS.map(([id, nome, dica, desenho]) => `<button type="button" role="radio" class="tile cortado" data-layout="${id}" aria-checked="false"><span class="dentro cortado">${desenho}<b>${nome}</b><small>${dica}</small></span></button>`).join("")}
    </div>
    <button type="button" class="cortina" data-c="cortina" aria-pressed="false" title="Fecha a oficina na tela: ninguém vê as bancadas"></button>

    <h2>Bancadas <small data-c="contagem"></small></h2>
    <ul class="bancadas" data-c="bancadas"></ul>
    <p class="mudo" data-c="vazia">Nenhuma bancada. Ponha uma sessão aqui embaixo: só o item do roadmap ou o nome que você escrever vai pro ar.</p>

    <h2>Prévias <small data-c="vitrine-conta"></small></h2>
    <ul class="vitrine" data-c="vitrine"></ul>

    <h2>Sessões abertas <small>só você vê os nomes</small></h2>
    <ul class="sessoes" data-c="sessoes"></ul>

    <p class="mudo">Na tela vão só o item, a etapa e a prévia que você pôs no ar, nunca o que está escrito na sessão.</p>`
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

  // ---------- the vitrine ----------
  let vitrineVista = ""
  function desenharVitrine() {
    const itens = vista.vitrine?.itens ?? []
    const config = vista.configBancadas ?? []
    const novas = itens.filter((i) => !i.aprovada).length
    $("vitrine-conta").textContent = novas ? `${novas} esperando você` : "só vai pro ar o que você puser"
    // drawn again only when it changes: a video playing here keeps playing
    const grande = vista.grande?.id
    const chave = `${grande}|${itens.map((i) => i.id + i.noAr).join(",")}|${config.map((b) => b.chave + b.cor + nomeDa(b)).join(",")}`
    if (chave === vitrineVista) return desenharTocador()
    vitrineVista = chave
    const lista = $("vitrine")
    lista.innerHTML =
      itens
        .map((i) => {
          const b = config.find((x) => x.chave === i.chave)
          const cor = b?.cor ?? "#85a7ff"
          const noAr = i.noAr
          const tocando = noAr && grande === i.id
          const janela =
            i.tipo === "imagem"
              ? `<img src="${API}/vitrine/${esc(i.id)}" alt="" />`
              : i.tipo === "video"
                ? `<video src="${API}/vitrine/${esc(i.id)}" muted loop playsinline controls preload="metadata"></video>`
                : i.tipo === "som"
                  ? `<div class="som-previa"><span aria-hidden="true">♪</span>${tocando ? `<small>tocando na live: use o tocador abaixo</small>` : `<audio src="${API}/vitrine/${esc(i.id)}" controls preload="metadata"></audio><small>esse player toca só no seu fone</small>`}</div>`
                : `<iframe src="${esc(i.url)}" loading="lazy" tabindex="-1" title="Prévia"></iframe>`
          return `
        <li class="previa ${noAr ? "no-ar" : ""}" data-id="${esc(i.id)}" style="--c: ${esc(cor)}">
          <div class="janela">${janela}</div>
          <span class="titulo">${noAr ? '<span class="selo">NO AR</span>' : ""}${esc(i.titulo)}</span>
          ${tocando && (i.tipo === "som" || i.tipo === "video") ? TOCADOR : ""}
          <span class="de">${esc(b ? nomeDa(b) : `${i.rotulo || "Bancada"} (fora da oficina)`)} · ${{ imagem: "imagem", video: "vídeo", som: "som", pagina: "página" }[i.tipo]} · ${haQuanto((Date.now() - i.em) / 1000)}${i.tipo === "pagina" ? " · ao vivo: mostra o que a página mostrar" : ""}</span>
          <span class="linha">
            ${noAr ? "" : `<button type="button" class="primario" data-f="mostrar" ${b ? "" : "disabled"} title="No bloco da bancada dela">Pôr no ar</button>`}
            ${tocando ? "" : `<button type="button" data-f="destacar" ${b ? "" : "disabled"} title="Grande na tela; som e vídeo tocam">Destacar</button>`}
            ${noAr ? `<button type="button" data-f="tirar">Tirar do ar</button>` : ""}
            <button type="button" data-f="descartar">Descartar</button>
          </span>
        </li>`
        })
        .join("") || `<li class="mudo">Nenhuma prévia. Peça na própria sessão: "manda uma prévia pra vitrine da Oficina".</li>`
    desenharTocador()
    // a page drawn at 1920×1080, shrunk to the window
    for (const f of lista.querySelectorAll("iframe")) f.style.setProperty("--k", String(f.parentElement.clientWidth / 1920 || 0.2))
  }
  // The player of what's on the air: it drives the scene's, in OBS, the one the stream hears (2026-12-15, Luan:
  // "não consegue dar pause, voltar, mandar pra frente nem mexer no volume do som que a vitrine toca").
  let tocadorVisto = null // { ...vista.vitrine.tocador, em }
  let arrastando = false
  let mexendoNoVolume = false
  const relogio = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`
  function desenharTocador() {
    const el = $("vitrine").querySelector(".tocador")
    const t = videoNoAr() && obs ? videoEstado : vista?.vitrine?.tocador
    if (!el) return
    if (t && (t !== tocadorVisto?.base)) tocadorVisto = { ...t, base: t, em: performance.now() }
    const v = tocadorVisto
    if (!t || !v) return
    const tempo = Math.min(v.duracao || Infinity, v.tempo + (v.tocando ? (performance.now() - v.em) / 1000 : 0))
    const tocar = el.querySelector('[data-t="tocar"]')
    const rotulo = v.tocando ? "pausar" : "tocar"
    if (tocar.dataset.rotulo !== rotulo) {
      tocar.dataset.rotulo = rotulo
      tocar.innerHTML = `${ICONE[rotulo]} ${v.tocando ? "Pausar" : "Tocar"}`
    }
    tocar.setAttribute("aria-label", v.tocando ? "Pausar na live" : "Tocar na live")
    const barra = el.querySelector(".barra")
    barra.max = String(v.duracao || 0)
    barra.disabled = !v.duracao
    if (!arrastando) barra.value = String(tempo)
    el.querySelector(".tempo").textContent = v.ouvindo ? `${relogio(arrastando ? Number(barra.value) : tempo)} / ${relogio(v.duracao)}` : "esperando a cena no OBS…"
    const volume = el.querySelector(".volume input")
    if (!mexendoNoVolume) volume.value = String(Math.round(v.volume * 100))
    el.querySelector(".volume output").textContent = `${volume.value}%`
  }
  setInterval(() => tocadorVisto?.tocando && !document.hidden && desenharTocador(), 250)
  $("vitrine").addEventListener("click", (ev) => {
    const b = ev.target.closest(".tocador button[data-t]")
    if (!b) return
    const t = b.dataset.t
    if (t === "tocar") comandar(tocadorVisto?.tocando ? "pausar" : "tocar")
    else if (t === "inicio") comandar("ir", 0)
    else comandar("pular", Number(t))
  })
  $("vitrine").addEventListener("input", (ev) => {
    if (ev.target.matches(".tocador .barra")) {
      arrastando = true
      desenharTocador()
    } else if (ev.target.matches(".tocador .volume input")) {
      mexendoNoVolume = true
      ev.target.closest(".volume").querySelector("output").textContent = `${ev.target.value}%`
      comandar("volume", Number(ev.target.value) / 100)
    }
  })
  $("vitrine").addEventListener("change", (ev) => {
    if (ev.target.matches(".tocador .barra")) {
      arrastando = false
      comandar("ir", Number(ev.target.value))
    } else if (ev.target.matches(".tocador .volume input")) mexendoNoVolume = false
  })
  $("vitrine").addEventListener("click", (ev) => {
    const id = ev.target.closest(".previa")?.dataset.id
    const f = ev.target.closest("button[data-f]")?.dataset.f
    if (!id || !f) return
    if (f === "descartar" && !confirm("Descartar essa prévia?")) return
    mandar({ acao: "vitrine", vitrine: f, id })
  })

  // ---------- the benches' names and roadmap items ----------
  const itemDe = (id) => (id && [...(vista.roadmap?.proximos ?? []), ...(vista.roadmap?.lancados ?? [])].find((x) => x.id === id)) || null
  /** As it shows on the live. */
  const nomeDa = (b) => (b ? itemDe(b.item)?.titulo ?? (b.rotulo || "Bancada") : "")
  function opcoesDeItem(atual) {
    const { proximos = [], lancados = [] } = vista.roadmap ?? {}
    const grupo = (nome, itens) => (itens.length ? `<optgroup label="${nome}">${itens.map((x) => `<option value="${esc(x.id)}" ${x.id === atual ? "selected" : ""}>${esc(x.titulo)}</option>`).join("")}</optgroup>` : "")
    const em = (st) => proximos.filter((x) => x.status === st)
    return `<option value="">Fora do roadmap (só o nome)</option>${grupo("Fazendo agora", em("agora"))}${grupo("Em seguida", em("proximo"))}${grupo("Ideias", em("ideia"))}${grupo("Melhorando o que já saiu", lancados)}`
  }
  /** The one that's big: the picked one or, none picked or it hidden, the first shown. */
  function destacada(b, config) {
    const vistas = config.filter((x) => !x.oculta)
    return vista.mosaico?.layout !== "grade" && b === (vistas.find((x) => x.chave === vista.destacada) ?? vistas[0])
  }

  function desenhar() {
    if (!vista) return
    desenharVitrine()
    const config = vista.configBancadas ?? []
    const sessoes = vista.sessoes ?? []
    $("contagem").textContent = `${config.length} de 6`
    $("vazia").hidden = config.length > 0
    $("cortina").setAttribute("aria-pressed", String(!!vista.cortina))
    $("cortina").textContent = vista.cortina ? "Abrir a oficina" : "Fechar a oficina"
    for (const t of raiz.querySelectorAll(".planos .tile")) t.setAttribute("aria-checked", String(t.dataset.layout === vista.mosaico?.layout))
    $("obs").textContent = !vista.cenas ? "a cena não está aberta" : !obs ? "sem a senha do OBS: vídeo toca na página" : !obs.pronto ? "OBS desconectado" : ""
    videoNoObs()
    desenharChamados(config, sessoes)

    // the benches: an input being typed in keeps its text and focus
    const foco = document.activeElement?.closest?.(".bancada")?.dataset.chave
    const lista = $("bancadas")
    if (foco && lista.querySelector(`[data-chave="${CSS.escape(foco)}"] :is(input[type=text], select):focus`)) {
      // only the lines under it change
      for (const li of lista.children) li.querySelector(".quem").innerHTML = quem(li.dataset.chave)
    } else {
      lista.innerHTML = config
        .map(
          (b, i) => `
        <li class="bancada ${b.oculta ? "fora-da-tela" : ""}" data-chave="${esc(b.chave)}" style="--c: ${esc(b.cor)}">
          <span class="faixa"></span>
          <span class="quem">${quem(b.chave)}</span>
          <span class="botoes">
            <button type="button" data-f="subir" title="Mais pro começo" aria-label="Mais pro começo" ${i === 0 ? "disabled" : ""}>↑</button>
            <button type="button" data-f="descer" title="Mais pro fim" aria-label="Mais pro fim" ${i === config.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" data-f="tirar" title="Tira da oficina (a sessão continua aberta)">Tirar</button>
          </span>
          <select data-f="item" aria-label="Item do roadmap nesta bancada">${opcoesDeItem(b.item)}</select>
          ${itemDe(b.item) ? "" : `<input type="text" class="campo-nome" value="${esc(b.rotulo)}" maxlength="40" placeholder="Nome na tela" aria-label="Nome da bancada na tela" />`}
          <span class="acoes">
            <button type="button" data-f="destacar" aria-pressed="${destacada(b, config)}" title="Esta fica grande">Destacar</button>
            <button type="button" data-f="ocultar" aria-pressed="${!!b.oculta}" title="Some da tela, sem sair da oficina">${b.oculta ? "Escondida" : "Esconder"}</button>
            <button type="button" data-f="liberar" aria-pressed="${!!b.liberada}" title="As prévias dela (imagem, vídeo e som) vão pro ar sem te perguntar, por 8 horas. Página continua pedindo.">${b.liberada ? "Prévias liberadas" : "Liberar prévias"}</button>
          </span>
          <span class="cores">${(vista.cores ?? []).map((c) => `<button type="button" data-cor="${esc(c)}" style="--c: ${esc(c)}" aria-pressed="${c === b.cor}" aria-label="Cor ${esc(c)}"></button>`).join("")}</span>
        </li>`,
        )
        .join("")
    }

    function quem(chave) {
      const s = sessoes.find((x) => x.chave === chave)
      const estado = config.find((b) => b.chave === chave)?.estado
      if (!s) return `sessão fechada · <b>aparece como pausada</b>`
      const fazendo = estado === "trabalhando" ? ESTACOES[s.estacao] ?? s.estacao : ESTADOS[estado] ?? s.estado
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

  // ---------- sessions waiting for him ----------
  let chamadosAntes = ""
  function desenharChamados(config, sessoes) {
    const lista = sessoes
      .filter((s) => s.estado === "esperando")
      .map((s) => ({ chave: s.chave, rotulo: s.bancada >= 0 ? nomeDa(config[s.bancada]) : "", nome: s.nome, desde: s.visto }))
    const json = JSON.stringify(lista.map((c) => [c.chave, c.rotulo, c.nome, Math.floor(c.desde / 60)]))
    if (json === chamadosAntes) return
    chamadosAntes = json
    const el = $("chamando")
    el.hidden = !lista.length
    el.innerHTML = lista
      .map(
        (c) =>
          `<div class="chamado cortado"><span class="sino" aria-hidden="true">!</span><b>${esc(c.rotulo || c.nome)} está esperando você</b><small>${c.rotulo ? `${esc(c.nome)} · ` : ""}${c.desde < 60 ? "agora" : haQuanto(c.desde).replace("há", "faz")}</small></div>`,
      )
      .join("")
    dispatchEvent(new CustomEvent("oficina-chamando", { detail: lista }))
  }

  // ---------- the benches ----------
  $("bancadas").addEventListener("click", (ev) => {
    const li = ev.target.closest(".bancada")
    if (!li) return
    const chave = li.dataset.chave
    const cor = ev.target.closest("button[data-cor]")?.dataset.cor
    if (cor) return mandar({ acao: "bancada", chave, cor })
    const f = ev.target.closest("button[data-f]")?.dataset.f
    const b = (vista.configBancadas ?? []).find((x) => x.chave === chave)
    if (f === "tirar") return mandar({ acao: "tirar", chave })
    // highlighted again goes back to the grid
    if (f === "destacar") return mandar(destacada(b, vista.configBancadas) ? { acao: "mosaico", layout: "grade" } : { acao: "mosaico", destaque: chave, ...(vista.mosaico?.layout === "grade" ? { layout: "destaque" } : {}) })
    if (f === "ocultar") return mandar({ acao: "bancada", chave, oculta: !b?.oculta })
    if (f === "liberar") return mandar({ acao: "bancada", chave, liberada: !b?.liberada })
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
    if (li && ev.target.matches("select")) {
      const item = ev.target.value || null
      ev.target.blur()
      return mandar({ acao: "bancada", chave: li.dataset.chave, item })
    }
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

  raiz.querySelector(".planos").addEventListener("click", (ev) => {
    const layout = ev.target.closest(".tile")?.dataset.layout
    if (layout) mandar({ acao: "mosaico", layout })
  })

  const senhaObs = new URLSearchParams(location.hash.slice(1)).get("obs")
  const obs = senhaObs ? conectarObs(senhaObs, { aoMudar: () => ((videoAplicado = undefined), (lugarAplicado = 0), videoNoObs()) }) : null

  // The highlighted video, in OBS's own media source under the page: this dock points it at the preview, places it in the
  // page's window and tells the server, which has the page open its hole; the player drives it. Over, it starts again
  // without its sound, unless he paused it.
  const VIDEO_OBS = "Oficina · Vídeo"
  let videoAplicado // the address put in it ("" none), undefined until known
  let videoAplicando = false
  let lugarAplicado = 0 // the window (`janela.n`) it was put in
  let videoItem = null
  let videoEstado = null // the player's view, from OBS's GetMediaInputStatus
  let videoVolume = 1
  function videoNoAr() {
    const j = vista?.janela
    return (j && vista.vitrine?.itens?.find((x) => x.id === j.id && x.tipo === "video")) || null
  }
  async function videoNoObs() {
    const i = videoNoAr()
    const url = i?.windows ?? ""
    const j = i ? vista.janela : null
    if (!obs?.pronto || videoAplicando || (videoAplicado === url && lugarAplicado === (j?.n ?? 0))) return
    videoAplicando = true
    try {
      videoItem ??= (await obs.pedir("GetSceneItemId", { sceneName: "Oficina", sourceName: VIDEO_OBS }))?.sceneItemId ?? null
      if (videoItem == null) return
      const atual = (await obs.pedir("GetInputSettings", { inputName: VIDEO_OBS }))?.inputSettings?.local_file ?? ""
      // already that one (this dock reloaded while it plays): left where it is
      if (url && atual !== url) {
        // a file, not the server's address: OBS seeks only in a file
        await obs.pedir("SetInputSettings", { inputName: VIDEO_OBS, inputSettings: { local_file: url, is_local_file: true } })
        videoVolume = 1
        await obs.pedir("SetInputVolume", { inputName: VIDEO_OBS, inputVolumeMul: 1 })
      }
      if (!url && atual) await obs.pedir("SetInputSettings", { inputName: VIDEO_OBS, inputSettings: { local_file: "" } })
      if (j)
        await obs.pedir("SetSceneItemTransform", {
          sceneName: "Oficina",
          sceneItemId: videoItem,
          sceneItemTransform: { positionX: j.x, positionY: j.y, alignment: 5, boundsType: "OBS_BOUNDS_SCALE_INNER", boundsAlignment: 0, boundsWidth: j.w, boundsHeight: j.h },
        })
      await obs.pedir("SetSceneItemEnabled", { sceneName: "Oficina", sceneItemId: videoItem, sceneItemEnabled: !!url })
      if (url && atual !== url) await obs.pedir("TriggerMediaInputAction", { inputName: VIDEO_OBS, mediaAction: "OBS_WEBSOCKET_MEDIA_INPUT_ACTION_RESTART" })
      videoAplicado = url
      lugarAplicado = j?.n ?? 0
      if (j) setTimeout(() => mandar({ acao: "janela", n: j.n }), 250)
    } finally {
      videoAplicando = false
    }
    // it moved or changed meanwhile, or OBS refused
    const agora = videoNoAr()
    if (obs.pronto && (videoAplicado !== (agora?.windows ?? "") || lugarAplicado !== (agora ? vista.janela.n : 0))) setTimeout(videoNoObs, videoAplicado === url ? 0 : 3000)
  }
  // where it is, for the player's bar
  setInterval(async () => {
    const i = videoNoAr()
    if (!i || !obs?.pronto || videoAplicado !== i.windows) return (videoEstado = null)
    const st = await obs.pedir("GetMediaInputStatus", { inputName: VIDEO_OBS })
    if (!st) return
    videoEstado = { id: i.id, tipo: "video", volume: videoVolume, ouvindo: true, tempo: (st.mediaCursor ?? 0) / 1000, duracao: (st.mediaDuration ?? 0) / 1000, tocando: st.mediaState === "OBS_MEDIA_STATE_PLAYING", acabou: st.mediaState === "OBS_MEDIA_STATE_ENDED" || st.mediaState === "OBS_MEDIA_STATE_STOPPED" }
    if (st.mediaState === "OBS_MEDIA_STATE_ENDED") {
      videoVolume = 0
      await obs.pedir("SetInputVolume", { inputName: VIDEO_OBS, inputVolumeMul: 0 })
      await obs.pedir("TriggerMediaInputAction", { inputName: VIDEO_OBS, mediaAction: "OBS_WEBSOCKET_MEDIA_INPUT_ACTION_RESTART" })
    }
    desenharTocador()
  }, 500)
  /** The player's command: to OBS for a video, else to the scene through the server. */
  async function comandar(comando, valor) {
    if (!(videoNoAr() && obs?.pronto)) return mandar({ acao: "tocador", comando, valor })
    const acao = (a) => obs.pedir("TriggerMediaInputAction", { inputName: VIDEO_OBS, mediaAction: `OBS_WEBSOCKET_MEDIA_INPUT_ACTION_${a}` })
    const acabou = videoEstado?.acabou
    if (comando === "volume") {
      videoVolume = Math.max(0, Math.min(1, valor))
      await obs.pedir("SetInputVolume", { inputName: VIDEO_OBS, inputVolumeMul: videoVolume })
    } else if (comando === "pausar") await acao("PAUSE")
    else if (comando === "tocar") await acao(acabou ? "RESTART" : "PLAY")
    else {
      const fim = (videoEstado?.duracao ?? 0) * 1000
      const para = comando === "ir" ? valor * 1000 : (videoEstado?.tempo ?? 0) * 1000 + valor * 1000
      // an ended video takes no cursor: started again first, then moved
      if (acabou) await acao("RESTART")
      await obs.pedir("SetMediaInputCursor", { inputName: VIDEO_OBS, mediaCursor: Math.round(Math.max(0, fim ? Math.min(fim - 100, para) : para)) })
    }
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
