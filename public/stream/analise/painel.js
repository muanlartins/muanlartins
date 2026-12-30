// The Sala de Análise's controls (Luan, 2026-12-30: "o lance é o quanto eu vou conseguir efetivamente controlar essas
// funcionalidades"), as the Sala dock's Análise tab (sala-painel.html), and on a page of their own for trying the scene
// in a browser (analise-painel.html). It talks to the scene (analise.html) through the sources' shared storage and
// holds nothing itself:
//
// - `analise:comando` (written here): one-off { id, acao, …, em }; what each `acao` takes is ACOES in analise.html.
// - `analise:cena` (the scene's, 4 times a second on the air): the match, the playhead, the shot, what's on, where the
//   cars are (`pecas`, metres on the pitch), the seats, the stamps.
// - `analise:quadro` (the scene's): RLR's paused picture, small, to draw over here.
// - the replays themselves go through biblioteca.js (IndexedDB), never through these messages.
//
// montarPainelAnalise(raiz) draws it into raiz; estadoDaAnalise() is the scene's latest word.
import { guardar, listar, apagar } from "./biblioteca.js"

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const ler = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null")
  } catch {
    return null
  }
}
/** The scene's latest word, if it spoke in the last 6 s. */
export function estadoDaAnalise() {
  const e = ler("analise:cena")
  return e && Date.now() - (e.em ?? 0) < 6e3 ? e : null
}
export const PLANOS = [["auto", "Automático"], ["geral", "Geral"], ["bancada", "Bancada"], ["paciente", "Paciente"], ["negatoscopio", "Chapa"], ["telao", "Telão cheio"], ["mesa", "Mesa"], ["lado", "Mesa de perto"], ["cima", "Mesa de cima"]]
export const CARIMBOS = [["Golaço", "#0a7a4b"], ["Rotação?\nNunca vi", "#b53031"], ["Culpa do\nparceiro", "#002fa7"], ["Foi o lag", "#6a3fb5"], ["Boost\npra quê?", "#c45a00"], ["Caso grave", "#b53031"], ["Alta médica", "#0a7a4b"], ["Volta pro\ntreino", "#c45a00"]]
const TINTAS = ["#ffd23f", "#f4f5f7", "#5aa2ff", "#ff8a1f"]
const LADO = 40.96, FUNDO = 51.2, GOL = 8.8
const relogio = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, "0")}`

const CSS = `
.painel-analise .botoes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.painel-analise .botoes button { flex: 1 1 auto; min-height: 34px; }
.painel-analise button.on { background: var(--klein-claro); border-color: var(--klein-claro); color: var(--navy); font-weight: 600; }
.painel-analise .planos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.painel-analise .planos button { min-height: 38px; }
.painel-analise .fixo { position: sticky; top: 0; z-index: 3; margin: 0 -8px; padding: 1px 8px 10px; background: var(--navy); border-bottom: 1px solid rgb(133 167 255 / 0.35); }
.painel-analise .fixo h2 { margin-top: 10px; }
.painel-analise .preparo { margin-top: 18px; }
.painel-analise .linha-tempo { position: relative; margin-top: 10px; }
.painel-analise input[type="range"] { width: 100%; margin: 0; padding: 0; accent-color: #85a7ff; border: 0; background: none; }
.painel-analise .gols { position: relative; height: 26px; margin: 0 8px; }
.painel-analise .gols button { position: absolute; top: 0; transform: translateX(-50%); padding: 1px 5px; font-size: 12px; white-space: nowrap; border-width: 0 0 3px; border-color: var(--c); background: rgb(0 20 71 / 0.9); }
.painel-analise .relogio { display: flex; justify-content: space-between; font-size: 13px; font-variant-numeric: tabular-nums; color: rgb(244 245 247 / 0.8); }
.painel-analise .carros { display: grid; gap: 4px; }
.painel-analise .carro { display: grid; grid-template-columns: 10px minmax(0, 1fr) minmax(0, 1fr) auto; gap: 7px; align-items: center; font-size: 13px; }
.painel-analise .carro i { width: 10px; height: 10px; transform: rotate(45deg); background: var(--c); }
.painel-analise .carro > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.painel-analise .carro input { min-width: 0; width: 100%; box-sizing: border-box; }
.painel-analise canvas { display: block; width: 100%; touch-action: none; }
.painel-analise .campo { cursor: grab; }
.painel-analise .riscar { cursor: crosshair; border: 1px solid rgb(133 167 255 / 0.45); box-sizing: border-box; }
.painel-analise .tinta { flex: 0 0 34px !important; min-height: 34px; background: var(--c); border: 3px solid transparent; }
.painel-analise .tinta.on { border-color: var(--navy); outline: 2px solid var(--paper); background: var(--c); }
.painel-analise .campo-texto { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 6px; align-items: center; margin-top: 6px; font-size: 13px; }
.painel-analise .arquivos li { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 6px; align-items: center; padding: 5px 0; border-bottom: 1px solid rgb(133 167 255 / 0.18); font-size: 13px; overflow-wrap: anywhere; }
.painel-analise .solta { outline: 2px dashed var(--klein-claro); outline-offset: 4px; }
.painel-analise .carimbos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
.painel-analise .carimbos button { background: #faf7ee; color: var(--c); border-color: var(--c); font-weight: 700; }
.painel-analise .aviso { margin: 8px 0 0; font-size: 13px; color: var(--amarelo); }
.painel-analise .aviso:empty { display: none; }
`

export function montarPainelAnalise(raiz) {
  if (!document.getElementById("css-painel-analise")) {
    const st = document.createElement("style")
    st.id = "css-painel-analise"
    st.textContent = CSS
    document.head.append(st)
  }
  raiz.classList.add("painel-analise")
  raiz.innerHTML = `
    <h2>Replay <small id="an-qual"></small></h2>
    <div class="botoes"><button type="button" class="primario" id="an-escolher">Abrir replay…</button><input type="file" id="an-arquivo" accept=".replay" multiple hidden></div>
    <p class="aviso" id="an-aviso" role="status"></p>
    <details id="an-guardados"><summary class="mudo">Já abertos neste PC</summary><ul class="arquivos" id="an-lista"></ul></details>
    <div id="an-com-replay" hidden>
      <div class="fixo"><h2>Tempo</h2>
      <div class="linha-tempo"><div class="gols" id="an-gols"></div><input type="range" id="an-barra" step="0.05" aria-label="Tempo do replay"><div class="relogio"><span id="an-agora"></span><span id="an-fim"></span></div></div>
      <div class="botoes"><button type="button" data-pular="-5">−5 s</button><button type="button" data-pular="-0.1" title="Um tiquinho para trás">◂</button><button type="button" class="primario" id="an-tocar">Tocar</button><button type="button" data-pular="0.1" title="Um tiquinho para a frente">▸</button><button type="button" data-pular="5">+5 s</button></div>
      <div class="botoes" id="an-vel"><button type="button" data-vel="0.25">0,25×</button><button type="button" data-vel="0.5">0,5×</button><button type="button" data-vel="1">1×</button><button type="button" id="an-repetir" title="Repete os últimos 6 segundos em volta de onde está">Repetir o trecho</button></div></div>
      <h2>Na tela</h2>
      <div class="planos" id="an-planos">${PLANOS.map(([id, n]) => `<button type="button" data-plano="${id}">${n}</button>`).join("")}</div>
      <div class="botoes"><button type="button" data-liga="raiox">Raio-X</button><button type="button" data-liga="calor">Mapa de calor</button><button type="button" data-liga="rastros">Rastros</button><button type="button" data-liga="ficha">Ficha do paciente</button></div>
      <div class="botoes" id="an-cameras"><button type="button" data-camera="director">Diretor</button><button type="button" data-camera="paciente">Olhos do paciente</button><button type="button" data-camera="atras">Atrás do paciente</button><button type="button" data-camera="overhead">De cima</button></div>
      <h2>Mesa <small>arraste um carro para onde ele devia estar</small></h2>
      <canvas class="campo" id="an-campo" width="1240" height="860"></canvas>
      <div class="botoes"><button type="button" id="an-desfazer">Pôr todos de volta</button></div>
      <h2>Riscar o lance <small id="an-dica"></small></h2>
      <canvas class="riscar" id="an-riscar" width="960" height="540"></canvas>
      <div class="botoes" id="an-ferramentas"><button type="button" data-ferramenta="traco">Caneta</button><button type="button" data-ferramenta="seta">Seta</button><button type="button" data-ferramenta="circulo">Círculo</button>${TINTAS.map((c) => `<button type="button" class="tinta" data-tinta="${c}" style="--c:${c}" aria-label="Cor ${c}"></button>`).join("")}</div>
      <div class="botoes"><button type="button" id="an-marcar">Marcar paciente e bola</button><button type="button" id="an-desrisco">Desfazer</button><button type="button" id="an-apagar">Apagar</button></div>
      <h2>Paciente do dia</h2>
      <label class="campo-texto"><span>Quem</span><select id="an-paciente"></select></label>
      <label class="campo-texto"><span>Queixa</span><input id="an-queixa" maxlength="90" placeholder="o que ele alega" autocomplete="off"></label>
      <h2>Veredito</h2>
      <div class="carimbos">${CARIMBOS.map(([t, c], i) => `<button type="button" data-carimbo="${i}" style="--c:${c}">${esc(t.replace("\n", " "))}</button>`).join("")}</div>
      <div class="campo-texto" style="grid-template-columns: minmax(0, 1fr) auto"><input id="an-proprio" maxlength="28" placeholder="um carimbo seu" autocomplete="off" aria-label="Um carimbo seu"><button type="button" id="an-bater">Carimbar</button></div>
      <div class="botoes"><button type="button" id="an-limpar-carimbos">Tirar os carimbos da chapa</button></div>
      <details class="preparo" open><summary>Quem é quem</summary><p class="mudo">O login da Twitch de cada carro: traz o nome, a carinha e o personagem.</p><div class="carros" id="an-carros"></div></details>
    </div>
    <h2>Bancada <small>vazio: quem estiver na call</small></h2>
    <label class="campo-texto"><span>Esquerda</span><input id="an-c1" placeholder="login da Twitch" autocomplete="off"></label>
    <label class="campo-texto"><span>Direita</span><input id="an-c2" placeholder="login da Twitch" autocomplete="off"></label>
    <h2>Sala</h2>
    <div class="botoes"><button type="button" id="an-abertura">Mostrar a abertura</button></div>
    <label class="campo-texto"><span>Música</span><input type="range" id="an-musica" min="0" max="1" step="0.05"></label>
  `
  const $ = (id) => raiz.querySelector(`#${id}`)
  let n = 0
  function enviar(acao, extra = {}) {
    try {
      localStorage.setItem("analise:comando", JSON.stringify({ id: `${Date.now()}-${n++}-${Math.random().toString(36).slice(2, 6)}`, acao, ...extra, em: Date.now() }))
    } catch {}
  }
  let est = null

  // ---- the matches
  const avisar = (t) => ($("an-aviso").textContent = t)
  async function receber(arquivos) {
    const lista = [...arquivos].filter((f) => /\.replay$/i.test(f.name))
    if (!lista.length) return avisar("Isso não é um .replay.")
    try {
      let primeiro = null
      for (const f of lista) primeiro ??= await guardar(f)
      for (const f of lista.slice(1)) await guardar(f)
      avisar(est ? "" : "Guardado. A cena abre ele quando entrar no ar.")
      abrir(primeiro)
    } catch (e) {
      avisar(`Não consegui guardar o replay (${e?.message ?? e}).`)
    }
    mostrarLista()
  }
  // the scene may be closed (it loads as it comes on): it finds what to open in `analise:abrir`
  function abrir(id) {
    localStorage.setItem("analise:abrir", JSON.stringify({ replay: id, em: Date.now() }))
    enviar("abrir", { replay: id })
  }
  async function mostrarLista() {
    const lista = await listar().catch(() => [])
    $("an-guardados").hidden = !lista.length
    $("an-lista").replaceChildren(
      ...lista.map((r) => {
        const li = document.createElement("li"), nome = document.createElement("span"), ab = document.createElement("button"), ap = document.createElement("button")
        nome.textContent = r.nome
        ab.type = ap.type = "button"
        ab.textContent = "Abrir"
        ap.textContent = "Tirar"
        ab.onclick = () => abrir(r.id)
        ap.onclick = () => apagar(r.id).then(mostrarLista)
        li.append(nome, ab, ap)
        return li
      }),
    )
  }
  $("an-escolher").onclick = () => $("an-arquivo").click()
  $("an-arquivo").onchange = (e) => {
    receber(e.target.files)
    e.target.value = ""
  }
  raiz.addEventListener("dragover", (e) => {
    if (![...(e.dataTransfer?.types ?? [])].includes("Files")) return
    e.preventDefault()
    raiz.classList.add("solta")
  })
  raiz.addEventListener("dragleave", (e) => e.target === raiz && raiz.classList.remove("solta"))
  raiz.addEventListener("drop", (e) => {
    e.preventDefault()
    raiz.classList.remove("solta")
    receber(e.dataTransfer.files)
  })

  // ---- buttons
  raiz.addEventListener("click", (e) => {
    const b = e.target.closest("button")
    if (!b) return
    const d = b.dataset
    if (d.pular) enviar("pular", { s: Number(d.pular) })
    else if (d.vel) enviar("velocidade", { v: Number(d.vel) })
    else if (d.plano) enviar("plano", { nome: d.plano })
    else if (d.liga) enviar(d.liga, { sim: !est?.[d.liga] })
    else if (d.camera) enviar("camera", { modo: d.camera })
    else if (d.carimbo) enviar("carimbo", { i: Number(d.carimbo) })
    else if (d.gol) enviar("gol", { i: Number(d.gol) })
    else if (d.ferramenta) escolher({ ferramenta: d.ferramenta })
    else if (d.tinta) escolher({ tinta: d.tinta })
  })
  $("an-tocar").onclick = () => enviar("tocar", { sim: !est?.tocando })
  $("an-repetir").onclick = () => enviar("repetir", { sim: !est?.repetir })
  $("an-desfazer").onclick = () => enviar("desfazer")
  $("an-abertura").onclick = () => enviar("abertura")
  $("an-limpar-carimbos").onclick = () => enviar("limparcarimbos")
  $("an-bater").onclick = () => {
    const t = $("an-proprio").value.trim()
    if (t) enviar("carimbo", { texto: t })
  }
  $("an-paciente").onchange = (e) => enviar("paciente", { n: Number(e.target.value) })
  $("an-queixa").onchange = (e) => enviar("queixa", { texto: e.target.value.trim() })
  $("an-c1").onchange = $("an-c2").onchange = () => enviar("bancada", { comentarista_1: limpo($("an-c1").value), comentarista_2: limpo($("an-c2").value) })
  $("an-musica").oninput = (e) => enviar("musica", { v: Number(e.target.value) })
  const limpo = (v) => v.trim().replace(/^@/, "").toLowerCase()
  let segurando = 0
  $("an-barra").oninput = (e) => {
    segurando = Date.now()
    enviar("buscar", { t: Number(e.target.value) })
  }

  // ---- the table seen from above, as on the scene: Blue's goal on the left
  const campo = $("an-campo"), g = campo.getContext("2d")
  const E = Math.min(campo.width / (2 * (FUNDO + GOL + 1)), campo.height / (2 * (LADO + 1)))
  const naTela = (x, z) => [campo.width / 2 + z * E, campo.height / 2 - x * E]
  let presa = -1, alvo = null
  const ondeNoCampo = (e) => {
    const r = campo.getBoundingClientRect()
    return { z: (((e.clientX - r.left) / r.width) * campo.width - campo.width / 2) / E, x: (campo.height / 2 - ((e.clientY - r.top) / r.height) * campo.height) / E }
  }
  function pintarCampo() {
    g.clearRect(0, 0, campo.width, campo.height)
    const f = g.createLinearGradient(0, 0, campo.width, 0)
    for (const [p, c] of [[0, "#1c56ff"], [0.42, "#0d2a80"], [0.58, "#5a2f12"], [1, "#e06a10"]]) f.addColorStop(p, c)
    g.fillStyle = f
    g.strokeStyle = "rgba(226,235,255,.8)"
    g.lineWidth = 3
    const q = 80.64
    g.beginPath()
    for (const [i, [x, z]] of [[LADO, q - LADO], [q - FUNDO, FUNDO], [8.93, FUNDO], [8.93, FUNDO + GOL], [-8.93, FUNDO + GOL], [-8.93, FUNDO], [FUNDO - q, FUNDO], [-LADO, q - LADO], [-LADO, LADO - q], [FUNDO - q, -FUNDO], [-8.93, -FUNDO], [-8.93, -FUNDO - GOL], [8.93, -FUNDO - GOL], [8.93, -FUNDO], [q - FUNDO, -FUNDO], [LADO, LADO - q]].entries()) g[i ? "lineTo" : "moveTo"](...naTela(x, z))
    g.closePath()
    g.fill()
    g.stroke()
    g.beginPath()
    g.moveTo(...naTela(-LADO, 0))
    g.lineTo(...naTela(LADO, 0))
    g.moveTo(...naTela(0, 9.4))
    g.arc(...naTela(0, 0), 9.4 * E, 0, 7)
    g.stroke()
    if (!est?.pecas) return
    const ponto = ([x, y], cor, r, foco) => {
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fillStyle = cor
      g.fill()
      g.lineWidth = foco ? 7 : 3
      g.strokeStyle = foco ? "#ffd23f" : "#f4f5f7"
      g.stroke()
    }
    g.font = '600 26px "Space Grotesk", sans-serif'
    g.textAlign = "center"
    est.pecas.forEach(([x, z, vivo, mx, mz], i) => {
      if (!vivo) return
      const cor = est.carros[i]?.time ? "#ff8a1f" : "#3f7bff"
      const posto = i === presa && alvo ? [alvo.x, alvo.z] : mx == null ? null : [mx, mz]
      if (posto) {
        g.globalAlpha = 0.4
        ponto(naTela(x, z), cor, 14)
        g.globalAlpha = 1
        g.strokeStyle = "#ffd23f"
        g.lineWidth = 5
        g.beginPath()
        g.moveTo(...naTela(x, z))
        g.lineTo(...naTela(...posto))
        g.stroke()
      }
      const onde = naTela(...(posto ?? [x, z]))
      ponto(onde, cor, 19, i === est.paciente)
      const t = est.carros[i]?.nome ?? ""
      g.lineWidth = 7
      g.strokeStyle = "#001447"
      g.strokeText(t, onde[0], onde[1] - 30)
      g.fillStyle = "#f4f5f7"
      g.fillText(t, onde[0], onde[1] - 30)
    })
    if (est.bola) ponto(naTela(...est.bola), "#d9deea", 13)
  }
  campo.addEventListener("pointerdown", (e) => {
    if (!est?.pecas) return
    const p = ondeNoCampo(e)
    presa = -1
    let perto = 7
    est.pecas.forEach(([x, z, vivo, mx, mz], i) => {
      const d = Math.hypot((mx ?? x) - p.x, (mz ?? z) - p.z)
      if (vivo && d < perto) { perto = d; presa = i }
    })
    if (presa < 0) return
    campo.setPointerCapture(e.pointerId)
    // a piece is about one moment
    if (est.tocando) enviar("tocar", { sim: false })
  })
  let ultimo = 0
  campo.addEventListener("pointermove", (e) => {
    if (presa < 0) return
    alvo = ondeNoCampo(e)
    pintarCampo()
    if (Date.now() - ultimo > 45) {
      ultimo = Date.now()
      enviar("mover", { n: presa, ...alvo })
    }
  })
  for (const fim of ["pointerup", "pointercancel"]) campo.addEventListener(fim, () => {
    if (presa >= 0 && alvo) enviar("mover", { n: presa, ...alvo })
    setTimeout(() => {
      presa = -1
      alvo = null
    }, 300)
  })

  // ---- drawing over RLR's paused picture
  const papel = $("an-riscar"), h = papel.getContext("2d")
  let riscos = [], atual = null, foto = null, fotoEm = 0
  const lapis = { ferramenta: "traco", tinta: TINTAS[0] }
  function escolher(x) {
    Object.assign(lapis, x)
    for (const b of raiz.querySelectorAll("[data-ferramenta]")) b.classList.toggle("on", b.dataset.ferramenta === lapis.ferramenta)
    for (const b of raiz.querySelectorAll("[data-tinta]")) b.classList.toggle("on", b.dataset.tinta === lapis.tinta)
  }
  escolher({})
  const ponto = (e) => {
    const r = papel.getBoundingClientRect()
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))].map((v) => Math.round(v * 1e4) / 1e4)
  }
  function pintarRiscos() {
    h.fillStyle = "#001447"
    h.fillRect(0, 0, papel.width, papel.height)
    if (foto && est?.podeRiscar) h.drawImage(foto, 0, 0, papel.width, papel.height)
    h.lineWidth = 5
    h.lineCap = h.lineJoin = "round"
    for (const r of atual ? [...riscos, atual] : riscos) {
      h.strokeStyle = r.cor
      const p = r.pontos.map(([x, y]) => [x * papel.width, y * papel.height]), a = p[0], b = p.at(-1)
      h.beginPath()
      if (r.tipo === "circulo") h.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, 7)
      else {
        p.forEach((q, i) => h[i ? "lineTo" : "moveTo"](...q))
        if (r.tipo === "seta") {
          const an = Math.atan2(b[1] - a[1], b[0] - a[0])
          for (const s of [-0.5, 0.5]) { h.moveTo(...b); h.lineTo(b[0] - Math.cos(an + s) * 20, b[1] - Math.sin(an + s) * 20) }
        }
      }
      h.stroke()
    }
    if (!est?.podeRiscar) {
      h.fillStyle = "rgba(244,245,247,.7)"
      h.font = '500 30px "Space Grotesk", sans-serif'
      h.textAlign = "center"
      h.fillText("Telão cheio e pausado para riscar", papel.width / 2, papel.height / 2)
    }
  }
  const mandarRiscos = () => enviar("riscos", { lista: atual ? [...riscos, atual] : riscos })
  papel.addEventListener("pointerdown", (e) => {
    if (!est?.podeRiscar) return void enviar("prepararrisco")
    papel.setPointerCapture(e.pointerId)
    atual = { tipo: lapis.ferramenta, cor: lapis.tinta, pontos: [ponto(e)] }
  })
  papel.addEventListener("pointermove", (e) => {
    if (!atual) return
    if (atual.tipo === "traco") {
      const p = ponto(e), u = atual.pontos.at(-1)
      if (Math.hypot(p[0] - u[0], p[1] - u[1]) > 0.004) atual.pontos.push(p)
    } else atual.pontos[1] = ponto(e)
    pintarRiscos()
    if (Date.now() - ultimo > 45) {
      ultimo = Date.now()
      mandarRiscos()
    }
  })
  for (const fim of ["pointerup", "pointercancel"]) papel.addEventListener(fim, () => {
    if (!atual) return
    if (atual.pontos.length > 1) riscos.push(atual)
    atual = null
    mandarRiscos()
    pintarRiscos()
  })
  $("an-desrisco").onclick = () => { riscos.pop(); mandarRiscos(); pintarRiscos() }
  $("an-apagar").onclick = () => { riscos = []; mandarRiscos(); pintarRiscos() }
  $("an-marcar").onclick = () => enviar("marcar")

  // ---- what the scene says
  const livre = (el) => raiz.ownerDocument.activeElement !== el
  let carrosAntes = "", golsAntes = ""
  function mostrar() {
    const antes = est
    est = estadoDaAnalise()
    $("an-qual").textContent = est ? (est.abrindo ? "abrindo…" : (est.replay?.nome ?? "nenhum aberto")) : "a cena está fechada"
    if (est?.erro) avisar(est.erro)
    else if (antes?.erro || (est && $("an-aviso").textContent.startsWith("Guardado"))) avisar("")
    $("an-com-replay").hidden = !est?.carros?.length
    if (est) {
      if (livre($("an-c1"))) $("an-c1").value = est.bancada?.comentarista_1 ?? ""
      if (livre($("an-c2"))) $("an-c2").value = est.bancada?.comentarista_2 ?? ""
      if (livre($("an-musica"))) $("an-musica").value = est.musica
    }
    if (!est?.carros?.length) return
    const barra = $("an-barra")
    barra.min = est.inicio
    barra.max = est.fim
    if (Date.now() - segurando > 700) barra.value = est.t
    $("an-agora").textContent = `${relogio(est.relogio)} no jogo · ${est.placar.join("–")}`
    $("an-fim").textContent = `${relogio(est.t - est.inicio)} de ${relogio(est.fim - est.inicio)}`
    const chaveGols = JSON.stringify(est.gols)
    if (chaveGols !== golsAntes) {
      golsAntes = chaveGols
      // goals close together take turns on steps, so each can be clicked
      const fins = [-99, -99, -99], degraus = est.gols.map((x) => {
        const onde = Math.min(96, Math.max(4, (100 * (x.t - est.inicio)) / (est.fim - est.inicio))), livre = fins.findIndex((f) => onde - f > 9), d = livre < 0 ? fins.indexOf(Math.min(...fins)) : livre
        fins[d] = onde
        return { onde, d }
      })
      const altos = Math.max(0, ...degraus.map((x) => x.d))
      $("an-gols").style.height = `${26 + altos * 23}px`
      $("an-gols").innerHTML = est.gols.map((x, i) => `<button type="button" data-gol="${i}" title="Ver o gol" style="left:${degraus[i].onde}%;top:${(altos - degraus[i].d) * 23}px;--c:${x.time ? "#ff8a1f" : "#3f7bff"}">${x.placar.join("–")}</button>`).join("")
    }
    const chaveCarros = JSON.stringify([est.replay?.id, est.carros, est.paciente])
    if (chaveCarros !== carrosAntes && !$("an-carros").contains(raiz.ownerDocument.activeElement)) {
      carrosAntes = chaveCarros
      $("an-carros").innerHTML = est.carros.map((c, i) => `<div class="carro" style="--c:${c.time ? "#ff8a1f" : "#3f7bff"}"><i></i><span title="${esc(c.jogo)}">${esc(c.jogo)}</span><input data-carro="${i}" value="${esc(c.login ?? "")}" placeholder="login" autocomplete="off" aria-label="Login de ${esc(c.jogo)}"></div>`).join("")
      for (const el of raiz.querySelectorAll("[data-carro]")) el.onchange = () => enviar("nomear", { n: Number(el.dataset.carro), login: limpo(el.value) })
      $("an-paciente").innerHTML = est.carros.map((c, i) => `<option value="${i}"${i === est.paciente ? " selected" : ""}>${esc(c.nome)}</option>`).join("")
    }
    if (livre($("an-queixa"))) $("an-queixa").value = est.queixa ?? ""
    $("an-tocar").textContent = est.tocando ? "Pausar" : "Tocar"
    $("an-repetir").classList.toggle("on", !!est.repetir)
    for (const b of raiz.querySelectorAll("[data-vel]")) b.classList.toggle("on", Number(b.dataset.vel) === est.vel)
    for (const b of raiz.querySelectorAll("[data-plano]")) b.classList.toggle("on", est.auto ? b.dataset.plano === "auto" : b.dataset.plano === est.plano)
    for (const b of raiz.querySelectorAll("[data-liga]")) b.classList.toggle("on", !!est[b.dataset.liga])
    for (const b of raiz.querySelectorAll("[data-camera]")) b.classList.toggle("on", b.dataset.camera === est.camera)
    $("an-dica").textContent = est.podeRiscar ? "aparece na live enquanto você risca" : ""
    if (!atual && est.riscosDe !== antes?.riscosDe && est.riscosDe === 0) riscos = [] // the scene wiped them (the play went on)
    if (presa < 0) pintarCampo()
    const q = est.podeRiscar ? ler("analise:quadro") : null
    if (q && q.em !== fotoEm) {
      fotoEm = q.em
      const img = new Image()
      img.onload = () => {
        foto = img
        pintarRiscos()
      }
      img.src = q.img
    } else if (!atual) pintarRiscos()
  }
  addEventListener("storage", (e) => (e.key === "analise:cena" || e.key === "analise:quadro") && raiz.offsetParent && mostrar())
  setInterval(() => raiz.offsetParent && mostrar(), 1500)
  mostrarLista()
  mostrar()
  pintarRiscos()
}
