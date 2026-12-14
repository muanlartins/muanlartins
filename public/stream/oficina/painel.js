// The Oficina's controls, as the Sala dock's tab (sala-painel.html). It talks to the oficina's server
// (scripts/oficina/oficina.mjs, 127.0.0.1:8807; `?oficina=` in the dock's URL points elsewhere), never to the scene:
//
// - GET /painel (server-sent events): the benches as the scene draws them, the benches as Luan set them
//   (configBancadas) and every Claude session open on this PC, with its own name, which only this tab ever shows.
// - POST /painel: { acao: "bancada", chave, rotulo, cor } puts a session on a bench or changes its label or colour;
//   { acao: "tirar", chave }, { acao: "ordem", chaves }, { acao: "cortina", fechada }.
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
.painel-oficina .cortina[aria-pressed="true"] {
  background: var(--loss);
  border-color: var(--amarelo);
}
`

export function montarPainelOficina(raiz) {
  if (!document.getElementById("css-painel-oficina")) document.head.append(Object.assign(document.createElement("style"), { id: "css-painel-oficina", textContent: ESTILO }))
  raiz.classList.add("painel-oficina")
  raiz.innerHTML = `
    <h2>Na oficina <small data-c="contagem"></small></h2>
    <ul class="bancadas" data-c="bancadas"></ul>
    <p class="mudo" data-c="vazia">Nenhuma bancada. Põe uma sessão aqui embaixo: só o nome que você escrever vai pro ar.</p>

    <h2>Sessões abertas <small>só você vê os nomes</small></h2>
    <ul class="sessoes" data-c="sessoes"></ul>

    <div class="rodape">
      <div class="linha">
        <button type="button" class="cortina" data-c="cortina" aria-pressed="false" title="Fecha a oficina na tela: ninguém vê as bancadas">Fechar a oficina</button>
      </div>
      <p class="mudo">Cada Claudinho anda pela oficina conforme a sessão dele trabalha. Na tela vão só o nome da bancada e o que ele está fazendo, nunca o que está escrito na sessão.</p>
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

  function desenhar() {
    if (!vista) return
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
  function ouvir() {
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
  ouvir()
}
