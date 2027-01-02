// Galvão, the AI commentator, as a tab of the "Controle das cenas" dock (sala-painel.html; Luan, 2026-12-30): what he
// just said and the buttons to quiet or prod him, how much he speaks in the viewers' matches and in Luan's own, what he
// comments on there, and his voice. The service (scripts/comentarista/servidor.mjs) keeps all of it; this only asks and
// tells, so the Partidas dock and the scenes follow the same settings. Since 2027-01-01 also the talk between matches, the
// chat he answers, the guesses (off by default), what Luan asked him to keep doing, and what he spends.
const ENDERECO = new URLSearchParams(location.search).get("comentarista") ?? "http://127.0.0.1:8809"

const FASES = {
  dormindo: "Esperando a live ou uma partida",
  ouvindo: "Ouvindo",
  pensando: "Pensando no que dizer",
  falando: "Falando",
  mudo: "Calado até você pedir ou começar outra partida",
  poupando: "Poupando o seu plano do Claude: só grita os gols",
}
const NIVEIS = [["nao", "Não fala"], ["chamado", "Se chamar"], ["pouco", "Pouco"], ["solto", "Solto"]]
const NO_PAPO = [["nao", "Não fala"], ["pouco", "Só responde"], ["solto", "Puxa assunto"]]
const NO_CHAT = [["nao", "Não lê"], ["chamado", "Responde"], ["solto", "Comenta também"]]
const MOTIVOS = { chamado: "Você chamou", conversa: "Seguiu a conversa", chat: "Respondeu o chat", gol: "Gols", golDeOutro: "Gols dos outros", lance: "Lances", livre: "Falou sozinho", inicio: "Começo de jogo", fim: "Fim de jogo", pedido: "Botão “Fala alguma coisa”", outra: "Botão “Outra, essa não”" }
const MOMENTOS = [
  ["inicio", "Começo do jogo"],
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
.painel-galvao .escolhas { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 6px; }
.painel-galvao .linha .escolhas button { padding-inline: 4px; }
.painel-galvao #gal-fila { margin: 0 0 10px; }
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
.painel-galvao .pessoas { list-style: none; margin: 0 0 10px; padding: 0; max-height: 240px; overflow: auto; }
.painel-galvao .pessoas li { display: flex; gap: 10px; align-items: center; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid rgb(133 167 255 / 0.18); }
.painel-galvao .pessoas small { display: block; font-size: 12px; opacity: 0.75; }
.painel-galvao .pessoas button { flex: none; }
.painel-galvao .gasto { font-size: 19px; font-weight: 600; margin: 0 0 4px; }
.painel-galvao table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; margin-top: 8px; }
.painel-galvao th, .painel-galvao td { padding: 4px 0 4px 8px; text-align: right; font-weight: 400; border-bottom: 1px solid rgb(133 167 255 / 0.18); }
.painel-galvao td:not(:first-child) { white-space: nowrap; }
.painel-galvao th:first-child, .painel-galvao td:first-child { text-align: left; padding-left: 0; }
.painel-galvao thead th { font-size: 12px; opacity: 0.75; }
.painel-galvao fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
.painel-galvao fieldset:disabled { opacity: 0.45; }
`
let estado = null
export function statusDoGalvao() {
  if (!estado) return { on: false, texto: "O Galvão está desligado no PC (scripts/comentarista/servidor.mjs)" }
  const onde = estado.modo === "partidas" ? " · na sua partida" : estado.modo === "campeonato" ? " · no campeonato" : ""
  return { on: true, texto: `${estado.fase === "ouvindo" && estado.modo === "papo" ? "Na conversa" : FASES[estado.fase] ?? estado.fase}${onde}${estado.uso >= 0.5 ? ` · plano do Claude em ${Math.round(estado.uso * 100)}%` : ""}` }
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
      <p class="mudo" id="gal-fila" hidden></p>
      <div class="escolhas">
        <button type="button" id="gal-calar">Calar</button>
        <button type="button" id="gal-falar">Fala alguma coisa</button>
        <button type="button" id="gal-outra">Outra, essa não</button>
      </div>
      <div id="gal-caixa-combinados" hidden>
        <h2>O que você pediu pra ele fazer hoje</h2>
        <ul class="falas" id="gal-combinados" style="min-height: 0"></ul>
        <button type="button" id="gal-esquecer">Esquecer os pedidos</button>
      </div>
      <div id="gal-caixa-pessoas" hidden>
        <h2>Quem ele conhece</h2>
        <ul class="pessoas" id="gal-pessoas"></ul>
      </div>
      <h2>Consumo</h2>
      <p class="gasto" id="gal-hoje"></p>
      <p class="mudo" id="gal-plano"></p>
      <table id="gal-motivos" hidden><thead><tr><th scope="col">Hoje, por motivo</th><th scope="col">Vezes</th><th scope="col">Tokens</th><th scope="col">Na API</th></tr></thead><tbody></tbody></table>
      <table id="gal-dias" hidden><thead><tr><th scope="col">Outros dias</th><th scope="col">Vezes</th><th scope="col">Tokens</th><th scope="col">Na API</th></tr></thead><tbody></tbody></table>
    </div>
    <fieldset id="gal-ajustes">
      <h2>Quanto ele fala</h2>
      ${linha("Campeonato", "campeonato")}
      ${linha("Minhas partidas", "partidas")}
      ${linha("Sem partida", "papo")}
      ${linha("Chat", "chat")}
      <div class="marcas">${marca(["palpite", "Dá palpite de quem ganha"])}${marca(["lembrar", "Lembra da torcida"])}</div>
      <p class="mudo">“Se chamar”: só responde a você e ao chat. “Pouco”: também comenta os gols e o fim. “Solto”: também os lances, e puxa assunto. Se você falar, ele para na hora. “Chega, Galvão” cala ele por 3 minutos, menos pra quem chamar.</p>
      <p class="mudo" id="gal-surdo" role="status"></p>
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
  grupo("papo", NO_PAPO)
  grupo("chat", NO_CHAT)
  grupo("tom", [["raro", "Rara"], ["normal", "Às vezes"], ["muito", "Muita"]])
  for (const c of raiz.querySelectorAll("[data-campo]")) c.onchange = () => mandar("ajustes", { [c.dataset.campo]: c.checked })
  $("volume").onchange = () => mandar("ajustes", { volume: Number($("volume").value) })
  $("calar").onclick = () => mandar("comando", { acao: "calar" })
  $("falar").onclick = () => mandar("comando", { acao: "falar" })
  $("outra").onclick = () => mandar("comando", { acao: "outra" })

  $("esquecer").onclick = () => mandar("comando", { acao: "esquecer" })

  const mil = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} mi` : n >= 1000 ? `${Math.round(n / 1000)} mil` : String(Math.round(n)))
  const dolar = (n) => `US$ ${n.toFixed(2).replace(".", ",")}`
  const tokens = (u) => u.entrada + u.escrita + u.leitura + u.saida
  function encher(id, linhas) {
    const t = $(id)
    t.hidden = !linhas.length
    t.tBodies[0].replaceChildren(
      ...linhas.map(([nome, u]) => {
        const tr = document.createElement("tr")
        for (const x of [nome, u.turnos, mil(tokens(u)), dolar(u.custo)]) tr.append(Object.assign(document.createElement("td"), { textContent: x }))
        return tr
      }),
    )
  }
  async function verUso() {
    const uso = await fetch(`${ENDERECO}/uso`, { signal: AbortSignal.timeout(2000) }).then((r) => (r.ok ? r.json() : null), () => null)
    if (!uso?.dias) return void ($("hoje").textContent = "Sem contato com o Galvão.")
    const d = uso.dias[uso.hoje]
    $("hoje").textContent = d ? `Hoje: ${mil(tokens(d))} tokens em ${d.turnos} ${d.turnos === 1 ? "vez" : "vezes"}` : "Hoje ele ainda não gastou nada"
    $("plano").textContent = `${d ? `${Math.round((100 * d.leitura) / Math.max(1, tokens(d)))}% é releitura da conversa, que pesa bem menos. ` : ""}Sai do seu plano do Claude. O valor em dólar é só quanto custaria na API.`
    encher("motivos", Object.entries(d?.motivos ?? {}).sort((a, b) => b[1].custo - a[1].custo).map(([m, u]) => [MOTIVOS[m] ?? m, u]))
    encher("dias", Object.entries(uso.dias).filter(([dia]) => dia !== uso.hoje).sort().reverse().slice(0, 7).map(([dia, u]) => [`${dia.slice(8)}/${dia.slice(5, 7)}${u.estimado ? " (estimado)" : ""}`, u]))
  }

  const ha = (em) => {
    const s = Math.round((Date.now() - em) / 1000)
    return s < 60 ? `há ${s} s` : s < 3600 ? `há ${Math.round(s / 60)} min` : `há ${Math.round(s / 3600)} h`
  }
  function mostrar() {
    const a = estado?.ajustes
    $("ajustes").disabled = !a
    $("momentos").disabled = !a || a.partidas === "nao" || a.partidas === "chamado"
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
    const fila = Array.isArray(estado?.fila) ? estado.fila : []
    $("fila").hidden = !fila.length
    $("fila").textContent = `Esperando resposta no chat: ${fila.join(", ")}`
    $("surdo").textContent = !a ? "" : a.chat === "nao" ? "Com o chat em “Não lê”, o !galvao não funciona." : a.papo === "nao" ? "Com “Sem partida” em “Não fala”, o !galvao não funciona entre as partidas." : a.partidas === "nao" ? "Com “Minhas partidas” em “Não fala”, o !galvao não funciona enquanto você joga." : a.campeonato === "nao" ? "Com “Campeonato” em “Não fala”, o !galvao não funciona nas partidas da torcida." : "O !galvao funciona com a live no ar, em Jogo, Conversa e Campeonato."
    const combinados = estado?.combinados ?? []
    $("caixa-combinados").hidden = !combinados.length
    $("combinados").replaceChildren(...combinados.map((c) => Object.assign(document.createElement("li"), { textContent: c })))
    const pessoas = estado?.pessoas ?? []
    $("caixa-pessoas").hidden = !pessoas.length
    // redrawn only when it changes: the button being clicked stays where it is
    const retrato = JSON.stringify(pessoas)
    if (retrato !== $("pessoas").dataset.retrato) {
      $("pessoas").dataset.retrato = retrato
      $("pessoas").replaceChildren(
        ...pessoas.map((p) => {
          const li = document.createElement("li")
          const quem = Object.assign(document.createElement("span"), { textContent: p.nome })
          quem.append(Object.assign(document.createElement("small"), { textContent: p.notas.join(" · ") }))
          const b = Object.assign(document.createElement("button"), { type: "button", textContent: "Esquecer", onclick: () => mandar("comando", { acao: "esquecerPessoa", id: p.id }) })
          b.setAttribute("aria-label", `Esquecer ${p.nome}`)
          li.append(quem, b)
          return li
        }),
      )
    }
    if (a) {
      for (const campo of ["campeonato", "partidas", "papo", "chat", "tom"]) for (const b of $(campo).children) b.setAttribute("aria-pressed", String(b.dataset.valor === a[campo]))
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
  verUso()
  setInterval(() => !raiz.hidden && verUso(), 10_000)
  // often only while it's the tab being looked at
  setInterval(() => !raiz.hidden && olhar(), 1000)
}
