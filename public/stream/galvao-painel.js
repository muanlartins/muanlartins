// Galvão, the AI commentator, as a tab of the "Controle das cenas" dock (sala-painel.html). Since 2027-01-01 (Luan:
// "descomplica aquele painel") it's whether he's there, what he's doing, who waits for him, hushing him and how loud he
// is; what he keeps and what he spends are folded under "Mais". The service (scripts/comentarista/servidor.mjs) keeps all
// of it; this only asks and tells.
const ENDERECO = new URLSearchParams(location.search).get("comentarista") ?? "http://127.0.0.1:8809"

const FASES = {
  dormindo: "Esperando a live",
  ouvindo: "Ouvindo",
  atento: "Ouviu o nome dele",
  pensando: "Pensando na resposta",
  querendo: "Esperando você terminar",
  falando: "Falando",
  poupando: "Calado: o plano do Claude está no limite",
}
const MOTIVOS = { chamado: "Você chamou", conversa: "Seguiu a conversa", chat: "Respondeu o chat" }
const CSS = `
.painel-galvao { max-width: 640px; }
.painel-galvao[hidden] { display: none; }
.painel-galvao .topo { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: center; margin-bottom: 14px; }
.painel-galvao .fase { margin: 0; font-size: 24px; font-weight: 700; line-height: 1.15; }
.painel-galvao .fase small { display: block; margin-top: 4px; font-size: 14px; font-weight: 400; opacity: 0.75; }
.painel-galvao #gal-ligado { min-width: 116px; min-height: 48px; font-size: 17px; font-weight: 700; }
.painel-galvao #gal-calar { width: 100%; min-height: 56px; font-size: 19px; font-weight: 700; margin-bottom: 14px; }
.painel-galvao .volume { display: grid; grid-template-columns: auto minmax(0, 1fr) 48px; gap: 12px; align-items: center; margin-bottom: 14px; font-variant-numeric: tabular-nums; }
.painel-galvao .falas { list-style: none; margin: 0 0 10px; padding: 0; }
.painel-galvao .falas li { padding: 6px 0; border-bottom: 1px solid rgb(133 167 255 / 0.18); }
.painel-galvao .falas small { font-size: 12px; opacity: 0.75; white-space: nowrap; }
.painel-galvao #gal-falas li { font-size: 17px; line-height: 1.3; }
.painel-galvao #gal-falas li + li { font-size: 14px; color: rgb(244 245 247 / 0.65); }
.painel-galvao input[type="range"] { width: 100%; accent-color: var(--klein-claro); padding: 0; }
.painel-galvao summary { cursor: pointer; padding: 8px 0; font-weight: 600; }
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
`
let estado = null
export function statusDoGalvao() {
  if (!estado) return { on: false, texto: "O Galvão está desligado no PC (scripts/comentarista/servidor.mjs)" }
  if (!estado.ajustes?.ligado) return { on: false, texto: "Galvão desligado" }
  return { on: true, texto: `Galvão ligado${estado.uso >= 0.5 ? ` · plano do Claude em ${Math.round(estado.uso * 100)}%` : ""}` }
}

export function montarPainelGalvao(raiz) {
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }))
  raiz.classList.add("painel-galvao")
  raiz.innerHTML = `
    <div class="topo">
      <p class="fase" role="status"><span id="gal-fase"></span><small id="gal-dica"></small></p>
      <button type="button" id="gal-ligado"></button>
    </div>
    <button type="button" id="gal-calar">Calar</button>
    <p class="mudo" id="gal-fila" hidden></p>
    <div class="volume"><label for="gal-volume">Volume</label><input type="range" id="gal-volume" min="0" max="2" step="0.05"><output id="gal-quanto" for="gal-volume"></output></div>
    <h2>Últimas falas</h2>
    <ul class="falas" id="gal-falas"></ul>
    <details>
      <summary>Mais</summary>
      <div id="gal-caixa-combinados" hidden>
        <h2>O que você pediu pra ele fazer hoje</h2>
        <ul class="falas" id="gal-combinados"></ul>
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
    </details>`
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
  const quanto = () => ($("quanto").textContent = `${Math.round($("volume").value * 100)}%`)
  $("volume").oninput = quanto
  $("volume").onchange = () => mandar("ajustes", { volume: Number($("volume").value) })
  $("ligado").onclick = () => mandar("ajustes", { ligado: !estado?.ajustes?.ligado })
  $("calar").onclick = () => mandar("comando", { acao: "calar" })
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
    $("fase").textContent = !estado ? "Sem contato com o Galvão" : a.ligado ? (FASES[estado.fase] ?? estado.fase) : "Desligado"
    $("dica").textContent = !estado
      ? "O serviço dele não está rodando no PC."
      : a.ligado
        ? "Só responde quando você diz “Galvão” ou o chat manda !galvao. Se você falar, ele para."
        : "Não ouve nem responde ninguém, nem o !galvao."
    $("ligado").disabled = $("volume").disabled = !a
    $("ligado").textContent = a?.ligado ? "Ligado" : "Desligado"
    $("ligado").setAttribute("aria-pressed", String(!!a?.ligado))
    $("calar").disabled = !["falando", "pensando", "querendo", "atento"].includes(estado?.fase)
    const falas = [...(estado?.falas ?? [])].reverse().slice(0, 3)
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
    if (a && document.activeElement !== $("volume")) {
      $("volume").value = a.volume
      quanto()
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
