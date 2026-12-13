// The Cinema's controls, as the Sala dock's third tab (sala-painel.html; Luan, 2026-12-13: "o painel do Cinema não
// poderia ser integrado com o do Terapia e o do Aula?"; its own dock, cinema-painel.html, from 2026-12-12 until then).
// It talks to the scene (cinema.html) and to the fita playing on its screen (fitas/) through the sources' shared
// storage, so it holds nothing itself and a reload of either side loses nothing:
//
// - `cinema:sessao` (written here, read by the scene): { sessao, etapa, conteudo, fita, agito, agitoTime, em }. The
//   scene draws what it says whenever it changes and at load.
// - `cinema:estado` (written by the scene): { sessao, etapa, noAr, conteudo, fita, plateia, times, torcida, em }; when
//   the fita ends, the scene itself moves the session to "conteudo".
// - `fita:comando` / `fita:estado` / `fita:musica`: the fita's pace (◀ ▶, ⏸, +5 s, the segments, auto, the music).
//
// - Sessão: a session of cinema/sessoes.js (its title, colours, content, fita and poster panel).
// - Etapa: Antes (curtains closed, lights on, "Em breve"), Fita, Conteúdo, Intervalo.
// - Conteúdo: the session's, or another for now (a Twitch channel, a YouTube video, a video's address, any page, or
//   "Meu navegador": the screen left clear over "Cinema · Janela", Brave's window captured under the page). While the
//   screen is clear, this tab turns "Cinema · Janela" and Brave's sound ("Navegador") on in the Cinema scene, and off
//   again when something else plays (obs-websocket, with the password in the dock's URL; Luan, 2026-12-13: he had to
//   raise the capture in OBS by hand to show his browser). "Mostrar meu navegador" is that in one click.
// - Agito: the audience stands up and cheers; beside it one per team of the session (a goal): that team's crowd and
//   whoever is with both cheer, the other crowd hangs its heads. Under it, how many picked each (!torco).
//
// montarPainelCinema(raiz) draws it into raiz; estadoDaCena() is the scene's latest word (for the dock's status line).

import { SESSOES } from "./sessoes.js"
import { FITAS } from "../fitas/fitas.js"
import { conectarObs } from "../obs-ws.js"

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const ler = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null")
  } catch {
    return null
  }
}
const TIPOS = { twitch: "Twitch", youtube: "YouTube", video: "Vídeo", pagina: "Página", obs: "Meu navegador" }
// the screen left see-through (cinema/tela.js): his browser, or a content with nothing to play
const claro = (c) => !c || c.tipo === "obs" || !String(c.valor ?? "").trim()
const ETAPAS = { antes: "Antes", fita: "Fita", conteudo: "Conteúdo", intervalo: "Intervalo" }

/** The scene's latest word, if it spoke in the last 10 s. */
export function estadoDaCena() {
  const est = ler("cinema:estado")
  return est && Date.now() - (est.em ?? 0) < 10e3 ? est : null
}
export const nomeDaEtapa = (e) => ETAPAS[e] ?? e

const CSS = `
.painel-cinema select {
  font: inherit;
  font-size: 14px;
  color: var(--paper);
  background: rgb(0 47 167 / 0.45);
  border: 1px solid rgb(133 167 255 / 0.45);
  padding: 6px 10px;
  min-width: 0;
}
.painel-cinema select option {
  background: var(--navy);
}
.painel-cinema .linha > select,
.painel-cinema .linha > input[type="text"] {
  flex: 1 1 140px;
  min-width: 0;
}
.painel-cinema .grandes button {
  flex: 1 1 22%;
  padding: 10px 6px;
  font-weight: 600;
}
.painel-cinema .agora {
  margin-top: 10px;
  padding: 8px 10px;
  border-left: 4px solid var(--amarelo);
  background: rgb(133 167 255 / 0.08);
  font-size: 14px;
  line-height: 1.5;
}
.painel-cinema .agora .tempo {
  float: right;
  font-weight: 700;
  color: var(--amarelo);
}
.painel-cinema .fita-botoes button {
  flex: 1 1 20%;
  font-size: 18px;
}
.painel-cinema .segmentos button {
  flex: 1 1 30%;
  font-size: 13px;
}
.painel-cinema .info {
  margin-top: 6px;
}
`

export function montarPainelCinema(raiz) {
  if (!document.getElementById("css-painel-cinema")) document.head.append(Object.assign(document.createElement("style"), { id: "css-painel-cinema", textContent: CSS }))
  raiz.classList.add("painel-cinema")
  raiz.innerHTML = `
    <h2>Sessão <small data-c="plateia"></small></h2>
    <div class="linha"><select data-c="sessao" aria-label="Sessão"></select></div>
    <p class="mudo info" data-c="sessao-info"></p>

    <h2>Etapa</h2>
    <div class="linha grandes" data-c="etapas">
      <button type="button" data-etapa="antes" title="Cortina fechada, luzes acesas, Em breve">Antes</button>
      <button type="button" data-etapa="fita" title="A fita da sessão na tela">Fita</button>
      <button type="button" data-etapa="conteudo" title="O conteúdo na tela">Conteúdo</button>
      <button type="button" data-etapa="intervalo" title="Cortina fechada, luzes acesas">Intervalo</button>
    </div>
    <div class="linha">
      <button type="button" data-c="agito" title="A plateia levanta e comemora">Agito da plateia</button>
      <span data-c="agito-times"></span>
    </div>
    <p class="mudo info" data-c="torcida-info"></p>

    <h2>Conteúdo</h2>
    <div class="linha">
      <select data-c="tipo" style="flex: 0 1 150px" aria-label="Tipo de conteúdo">
        <option value="twitch">Canal da Twitch</option>
        <option value="youtube">Vídeo do YouTube</option>
        <option value="video">Arquivo de vídeo</option>
        <option value="pagina">Página</option>
        <option value="obs">Meu navegador (Brave)</option>
      </select>
      <input type="text" data-c="valor" placeholder="canal, link ou id" aria-label="Canal, link ou id" />
    </div>
    <div class="linha">
      <button type="button" data-c="usar" class="primario">Passar na tela</button>
      <button type="button" data-c="padrao">O da sessão</button>
    </div>
    <div class="linha">
      <button type="button" data-c="navegador" title="A tela mostra a janela do Brave, com o som dele; a cortina abre">Mostrar meu navegador</button>
    </div>
    <p class="mudo info" data-c="conteudo-info"></p>

    <h2>Fita</h2>
    <div class="linha"><select data-c="fita" aria-label="Fita"></select></div>
    <div class="agora" data-c="fita-agora"><span class="mudo">A fita toca quando a etapa é Fita e a cena está no ar.</span></div>
    <div class="linha grandes fita-botoes">
      <button type="button" data-c="anterior" title="Slide anterior">◀</button>
      <button type="button" data-c="pausar" title="Segura o slide">⏸ Pausar</button>
      <button type="button" data-c="mais" title="Mais 5 segundos neste slide">+5 s</button>
      <button type="button" data-c="proximo" class="primario" title="Próximo (ou o resto da animação)">▶</button>
    </div>
    <div class="linha segmentos" data-c="segmentos"></div>
    <div class="linha">
      <button type="button" data-c="auto">Automático</button>
      <button type="button" data-c="reiniciar" title="A fita do começo">Do começo</button>
      <label class="mudo">Música <input type="range" data-c="musica" min="0" max="1" step="0.05" value="0.5" /></label>
    </div>`
  const $ = (c) => raiz.querySelector(`[data-c="${c}"]`)

  // ---------- what the scene should show: cinema:sessao ----------
  const padrao = () => SESSOES[0]
  let desejo = ler("cinema:sessao") ?? { sessao: padrao().id, etapa: "antes", conteudo: null, fita: padrao().fita ?? null }
  const sessaoDe = (id) => SESSOES.find((s) => s.id === id) ?? padrao()
  function mandar(mudanca) {
    desejo = { ...desejo, ...mudanca, em: Date.now() }
    localStorage.setItem("cinema:sessao", JSON.stringify(desejo))
    desenhar()
  }

  $("sessao").innerHTML = SESSOES.map((s) => `<option value="${esc(s.id)}">${esc(s.titulo)}</option>`).join("")
  $("fita").innerHTML = `<option value="">Sem fita</option>` + FITAS.map((f) => `<option value="${esc(f.id)}">${esc(f.nome)}</option>`).join("")
  $("sessao").onchange = (e) => {
    const s = sessaoDe(e.target.value)
    // a new session starts closed, with its own content and fita
    mandar({ sessao: s.id, etapa: "antes", conteudo: null, fita: s.fita ?? null })
  }
  $("etapas").onclick = (e) => {
    const b = e.target.closest("button[data-etapa]")
    if (!b) return
    if (b.dataset.etapa === "fita" && desejo.etapa !== "fita") fita({ acao: "reiniciar" })
    mandar({ etapa: b.dataset.etapa })
  }
  $("agito").onclick = () => mandar({ agito: Date.now(), agitoTime: null })
  // a cheer for one side (a goal): its crowd and the ones with both stand up, the other crowd hangs its heads
  $("agito-times").onclick = (e) => {
    const b = e.target.closest("button[data-time]")
    if (b) mandar({ agito: Date.now(), agitoTime: b.dataset.time })
  }
  let timesVistos = ""
  function desenharTimes(est) {
    const times = est?.times ?? []
    const chave = JSON.stringify(times)
    if (chave !== timesVistos) {
      timesVistos = chave
      $("agito-times").innerHTML = times
        .map((t) => `<button type="button" data-time="${esc(t.nome)}" title="Gol ou vitória: a torcida da ${esc(t.exibir)} comemora" style="border-left: 6px solid ${esc(t.cor)}">${esc(t.exibir)}</button>`)
        .join(" ")
    }
    const c = est?.torcida
    $("torcida-info").textContent =
      times.length && c ? `Torcida: ${times.map((t) => `${c[t.lado] ?? 0} com a ${t.exibir}`).join(", ")}, ${c.ambos ?? 0} sentados com os dois · no chat: ${times.map((t) => `!torco ${t.chave}`).join(" ou ")}` : ""
  }
  $("usar").onclick = () => {
    const tipo = $("tipo").value
    const valor = $("valor").value.trim()
    if (tipo !== "obs" && !valor) return $("valor").focus()
    mandar({ conteudo: { tipo, valor } })
  }
  $("padrao").onclick = () => mandar({ conteudo: null })
  $("navegador").onclick = () => mandar({ conteudo: { tipo: "obs", valor: "" }, etapa: "conteudo" })
  $("tipo").onchange = () => ($("valor").hidden = $("tipo").value === "obs")
  $("fita").onchange = (e) => mandar({ fita: e.target.value || null })

  // ---------- his browser on the screen: "Cinema · Janela" and "Navegador" in OBS ----------
  const obs = conectarObs(new URLSearchParams(location.hash.slice(1)).get("obs"), {
    aoMudar: (pronto) => {
      janelaAplicada = null
      if (pronto) desenhar()
    },
  })
  let janelaAplicada = null
  let aplicando = false
  async function janela(ligada) {
    if (!obs.pronto || aplicando || janelaAplicada === ligada) return
    aplicando = true
    try {
      let ok = true
      for (const nome of ["Cinema · Janela", "Navegador"]) {
        const item = await obs.pedir("GetSceneItemId", { sceneName: "Cinema", sourceName: nome })
        if (!item) {
          ok = false
          continue
        }
        if (!(await obs.pedir("SetSceneItemEnabled", { sceneName: "Cinema", sceneItemId: item.sceneItemId, sceneItemEnabled: ligada }))) ok = false
      }
      if (ok) janelaAplicada = ligada
    } finally {
      aplicando = false
    }
  }

  // ---------- the fita: fita:comando / fita:estado ----------
  const fita = (c) => localStorage.setItem("fita:comando", JSON.stringify({ ...c, em: Date.now() }))
  $("anterior").onclick = () => fita({ acao: "anterior" })
  $("proximo").onclick = () => fita({ acao: "proximo" })
  $("pausar").onclick = () => fita({ acao: "pausar" })
  $("mais").onclick = () => fita({ acao: "mais", s: 5 })
  $("auto").onclick = () => fita({ acao: "auto" })
  $("reiniciar").onclick = () => fita({ acao: "reiniciar" })
  $("musica").value = localStorage.getItem("fita:musica") ?? "0.5"
  $("musica").oninput = (e) => {
    localStorage.setItem("fita:musica", e.target.value)
    fita({ acao: "musica", valor: Number(e.target.value) })
  }
  $("segmentos").onclick = (e) => {
    const b = e.target.closest("button[data-n]")
    if (b) fita({ acao: "segmento", n: Number(b.dataset.n), parar: false })
  }

  function desenhar() {
    const s = sessaoDe(desejo.sessao)
    const est = estadoDaCena()
    $("sessao").value = s.id
    $("sessao-info").textContent = [s.subtitulo, s.fita ? `fita: ${FITAS.find((f) => f.id === s.fita)?.nome ?? s.fita}` : "sem fita"].filter(Boolean).join(" · ")
    $("plateia").textContent = est?.plateia != null ? `${est.plateia} na plateia` : ""
    for (const b of $("etapas").querySelectorAll("button")) {
      b.setAttribute("aria-pressed", String(b.dataset.etapa === desejo.etapa))
      if (b.dataset.etapa === "fita") b.disabled = !desejo.fita
    }
    const c = desejo.conteudo ?? s.conteudo
    $("conteudo-info").textContent = c
      ? `Na tela: ${TIPOS[c.tipo] ?? c.tipo}${c.valor ? ` · ${c.valor}` : ""}${desejo.conteudo ? "" : " (o da sessão)"}${claro(c) ? (obs.pronto ? " · o Brave aparece na tela" : " · OBS desconectado: ligue “Cinema · Janela” na mão") : ""}`
      : "Sem conteúdo"
    if (document.activeElement !== $("valor") && document.activeElement !== $("tipo") && c) {
      $("tipo").value = c.tipo
      $("valor").value = c.valor ?? ""
      $("valor").hidden = c.tipo === "obs"
    }
    $("fita").value = desejo.fita ?? ""
    desenharTimes(est)
    janela(claro(c))
  }

  let fitaVista = ""
  function desenharFita() {
    const bruto = localStorage.getItem("fita:estado")
    if (!bruto || bruto === fitaVista) return
    fitaVista = bruto
    let e
    try {
      e = JSON.parse(bruto)
    } catch {
      return
    }
    const seg = (e.segmentos ?? []).map((nome, n) => `<button type="button" data-n="${n}" aria-pressed="${n === e.segmento}">${esc(nome)}</button>`).join("")
    if ($("segmentos").innerHTML !== seg) $("segmentos").innerHTML = seg
    $("auto").setAttribute("aria-pressed", String(!!e.auto))
    $("pausar").setAttribute("aria-pressed", String(!!e.pausado))
    $("pausar").textContent = e.pausado ? "▶ Continuar" : "⏸ Pausar"
    const quando = e.terminou ? "acabou" : e.pausado ? "pausado" : e.restante != null ? `${e.restante} s` : e.parado ? "esperando ▶" : ""
    $("fita-agora").innerHTML =
      `<div><b>${esc(e.cena ?? "")}</b> <span class="mudo">${esc(e.posicao ?? "")}</span> <span class="tempo">${esc(quando)}</span></div>` +
      `<div class="mudo">${esc(e.titulo ?? "")}${e.proxima ? ` · depois: ${esc(e.proxima)}` : ""}${e.noAr === false ? " · parada (fora do ar)" : ""}</div>`
  }

  addEventListener("storage", (e) => {
    if (e.key === "cinema:sessao" && e.newValue) {
      desejo = JSON.parse(e.newValue)
      desenhar()
    } else if (e.key === "cinema:estado") desenhar()
    else if (e.key === "fita:estado") desenharFita()
  })
  setInterval(desenhar, 3000)
  desenhar()
  desenharFita()
}
