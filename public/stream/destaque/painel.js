// The Conversa's spotlight, as the Sala dock's Destaque tab (sala-painel.html): who comes up beside the camera, how
// they're turned, what they do and when they go. It writes `conversa:destaque` and `conversa:destaque:giro` and reads
// `conversa:destaque:cena` (their shapes are in destaque.js). The character is drawn here too while it's up, to be
// turned by dragging; nothing 3D is loaded before that.
import { chaves, gravar, ler, personagensProntos, quemE } from "./quem.js"

const SIGMA = "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"
const DURACOES = [
  [15000, "15 s"],
  [30000, "30 s"],
  [60000, "1 min"],
  [0, "Até eu tirar"],
]
const GIROS = [
  ["leve", "De leve"],
  ["volta", "Sem parar"],
  ["mao", "Na mão"],
]
export const FASES = { vazio: "Ninguém em destaque", carregando: "Chamando", entrando: "Entrando", aqui: "Em destaque", saindo: "Dando tchau", erro: "Não deu para carregar" }
export const estadoDoDestaque = () => {
  const e = ler(chaves.cena)
  return e && Date.now() - (e.em ?? 0) < 6000 ? e : null
}
const semAcento = (t) => String(t).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()
const loginDe = (t) => t.trim().replace(/^@/, "").toLowerCase()

const CSS = `
.painel-destaque .corpo-destaque { display: grid; grid-template-columns: minmax(200px, 260px) minmax(0, 1fr); gap: 14px; align-items: start; }
@media (max-width: 520px) { .painel-destaque .corpo-destaque { grid-template-columns: 1fr; } }
.painel-destaque .palquinho { position: relative; height: 320px; background: rgb(0 47 167 / 0.3); border: 1px solid rgb(133 167 255 / 0.35); }
.painel-destaque .palquinho canvas { width: 100%; height: 286px; cursor: grab; display: block; }
.painel-destaque .palquinho canvas:active { cursor: grabbing; }
.painel-destaque .palquinho p { position: absolute; inset: auto 12px 10px; text-align: center; pointer-events: none; }
.painel-destaque .palquinho.vazio p { inset: 0 16px; display: grid; place-items: center; }
.painel-destaque .escolhas { display: flex; flex-wrap: wrap; gap: 6px; }
.painel-destaque h3 { margin: 12px 0 6px; font-size: 13px; font-weight: 600; color: var(--klein-claro); }
.painel-destaque h3:first-child { margin-top: 0; }
.painel-destaque #des-busca { width: 100%; box-sizing: border-box; }
.painel-destaque #des-lista { margin-top: 6px; }
.painel-destaque #des-lista button { overflow-wrap: anywhere; text-align: left; }
.painel-destaque #des-lista small { color: rgb(244 245 247 / 0.6); }
.painel-destaque summary { margin: 10px 0 6px; cursor: pointer; font-size: 13px; }
.painel-destaque .tirar { width: 100%; margin-top: 8px; }
`

export function montarPainelDestaque(raiz) {
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }))
  raiz.classList.add("painel-destaque")
  raiz.innerHTML = `
    <h2>Quem aparece <small>do lado da sua câmera, na Conversa</small></h2>
    <input id="des-busca" type="search" aria-label="Login ou personagem" placeholder="Login ou personagem" autocomplete="off" spellcheck="false">
    <div class="escolhas" id="des-lista"></div>
    <p class="mudo" id="des-dica" aria-live="polite" style="margin-top:6px"></p>
    <h2>Em destaque <small id="des-nome"></small></h2>
    <div class="corpo-destaque">
      <div>
        <div class="palquinho cortado vazio" id="des-palco"><p class="mudo">Ninguém agora</p></div>
        <button type="button" class="tirar" id="des-tirar" disabled>Tirar</button>
      </div>
      <div>
        <h3>Girar</h3><div class="escolhas" id="des-giro"></div>
        <h3>Tamanho</h3><div class="escolhas" id="des-perto"></div>
        <h3>Lado da câmera</h3><div class="escolhas" id="des-lado"></div>
        <h3>Fica</h3><div class="escolhas" id="des-dura"></div>
        <h3>Animação</h3><div class="escolhas" id="des-acoes"></div>
        <details id="des-mais" hidden><summary></summary><div class="escolhas" id="des-resto"></div></details>
      </div>
    </div>`
  const $ = (id) => raiz.querySelector(`#${id}`)
  // How he likes it, kept for the next call.
  const gosto = { lado: "direito", perto: false, dura: 30000, giro: "leve", ...ler("conversa:destaque:gosto") }
  const pedido = () => ler(chaves.pedido)

  const botao = (texto, aoClicar, props = {}) => {
    const b = Object.assign(document.createElement("button"), { type: "button", textContent: texto, onclick: aoClicar })
    Object.assign(b.dataset, props)
    return b
  }
  function mudar(muda) {
    Object.assign(gosto, muda)
    gravar("conversa:destaque:gosto", { lado: gosto.lado, perto: gosto.perto, dura: gosto.dura, giro: gosto.giro === "mao" ? "leve" : gosto.giro })
    const p = pedido()
    if (p && !p.saindo) gravar(chaves.pedido, { ...p, ...muda })
    mostrar()
  }
  function chamar(valor, nome) {
    if (gosto.giro === "mao") gosto.giro = "leve"
    const { lado, perto, dura, giro } = gosto
    gravar(chaves.pedido, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, valor, nome, lado, perto, dura, giro, em: Date.now() })
    $("des-busca").value = ""
    listar()
    mostrar()
  }
  const opcoes = (id, campo, lista) => $(id).append(...lista.map(([v, t]) => Object.assign(botao(t, () => mudar({ [campo]: v })), { valor: v, campo })))
  opcoes("des-giro", "giro", GIROS)
  $("des-giro").append(botao("Volta de 360°", () => agir("volta"), { acao: "volta" }))
  opcoes("des-perto", "perto", [[false, "Corpo inteiro"], [true, "De perto"]])
  opcoes("des-lado", "lado", [["esquerdo", "Esquerdo"], ["direito", "Direito"]])
  opcoes("des-dura", "dura", DURACOES)
  function agir(nome) {
    const p = pedido()
    if (p) gravar(chaves.pedido, { ...p, acao: { nome, em: Date.now() } })
  }
  $("des-tirar").onclick = () => {
    const p = pedido()
    // once, a wave and out; again (or before it's in), at once
    if (p) gravar(chaves.pedido, p.saindo || estadoDoDestaque()?.fase !== "aqui" ? null : { ...p, saindo: true })
    mostrar()
  }

  // ---------- who ----------
  let prontos = null
  let audiencia = []
  let buscou = false
  /** Everyone who ever watched and the ready-made characters: asked for when he first goes to type. */
  async function carregarNomes() {
    if (buscou) return
    buscou = true
    const [f, a] = await Promise.all([
      personagensProntos().catch(() => []),
      fetch(`${SIGMA}/audiencia`, { signal: AbortSignal.timeout(8000) })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
    prontos = f
    audiencia = (a?.pessoas ?? []).filter((p) => typeof p?.login === "string").sort((x, y) => (y.lives ?? 0) - (x.lives ?? 0)).map((p) => p.login)
    if (!f.length || !a) buscou = false
    listar()
  }
  $("des-busca").addEventListener("focus", carregarNomes)
  $("des-busca").addEventListener("input", () => listar())
  let achados = []
  let desenhada = ""
  function listar() {
    const q = semAcento($("des-busca").value).replace(/^@/, "")
    const falaram = estadoDoDestaque()?.recentes ?? []
    if (!q) {
      achados = falaram.map((r) => ({ valor: r.login, nome: r.nome }))
      $("des-dica").textContent = achados.length ? "Quem falou por último no chat." : "Quem falar no chat aparece aqui. Ou digite um login ou um personagem."
    } else {
      const nota = (t) => ((t = semAcento(t)), t.startsWith(q) ? 0 : t.split(/[\s·_.-]+/).some((p) => p.startsWith(q)) ? 1 : t.includes(q) ? 2 : 9)
      const nomes = new Map(falaram.map((r) => [r.login, r.nome]))
      const escolher = (lista, n) => lista.map((x) => ({ x, n: n(x) })).filter((o) => o.n < 9).sort((a, b) => a.n - b.n).slice(0, 6).map((o) => o.x)
      const gente = escolher([...new Set([...nomes.keys(), "muanlartins", ...audiencia])], nota).map((l) => ({ valor: l, nome: nomes.get(l) ?? l }))
      const pers = escolher(prontos ?? [], (f) => Math.min(nota(f.nome), nota(f.universo))).map((f) => ({ valor: `p:${f.id}`, nome: f.nome, info: f.universo }))
      const login = loginDe($("des-busca").value)
      const outro = /^[a-z0-9_]{2,25}$/.test(login) && !gente.some((g) => g.valor === login) ? [{ valor: login, nome: login, info: "login" }] : []
      achados = [...gente, ...pers, ...outro]
      $("des-dica").textContent = !prontos && buscou ? "Procurando os personagens…" : achados.length ? "Enter chama o primeiro." : prontos ? "Ninguém com esse nome." : "Procurando…"
    }
    const chave = JSON.stringify(achados)
    if (chave === desenhada) return
    desenhada = chave
    $("des-lista").replaceChildren(
      ...achados.map((a) => {
        const b = botao(a.nome, () => chamar(a.valor, a.nome))
        if (a.info) b.append(" ", Object.assign(document.createElement("small"), { textContent: a.info }))
        return b
      }),
    )
  }
  $("des-busca").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && $("des-busca").value.trim() && achados[0]) chamar(achados[0].valor, achados[0].nome)
    else if (e.key === "Escape") {
      $("des-busca").value = ""
      listar()
    }
  })

  // ---------- the little stage: drag it, and the live's turns with it ----------
  let ator = null
  let doPalco = null // the id it's for
  async function palquinho(p) {
    const id = p?.id ?? null
    if (id === doPalco) return
    doPalco = id
    ator?.descartar(true)
    ator = null
    const caixa = $("des-palco")
    caixa.querySelector("canvas")?.remove()
    caixa.classList.toggle("vazio", !id)
    caixa.querySelector("p").textContent = id ? "Carregando…" : "Ninguém agora"
    if (!id) return
    try {
      const quem = await quemE(p.valor)
      const { palco } = await import("../torcedor3d/personagem.js")
      if (doPalco !== id || !quem) return
      const tela = document.createElement("canvas")
      caixa.prepend(tela)
      const novo = await palco(tela, quem.personagem, { cor: quem.cor, chapeu: quem.chapeu, giro: 0.12, fps: 24, fino: 1 })
      if (doPalco !== id) {
        tela.remove()
        return novo?.descartar(true)
      }
      ator = novo
      caixa.querySelector("p").textContent = "Arraste para girar na live"
    } catch (e) {
      console.warn("Destaque: painel", e)
    }
  }
  let mandado = null
  setInterval(() => {
    if (!ator?.arrastando || ator.angulo === mandado) return
    mandado = ator.angulo
    gravar(chaves.giro, { id: doPalco, a: mandado })
    if (pedido()?.giro !== "mao") mudar({ giro: "mao" })
  }, 40)

  // ---------- what's on ----------
  let acoesVistas = ""
  function mostrar() {
    const p = pedido()
    const cena = estadoDoDestaque()
    const doPedido = p && cena?.id === p.id ? cena : null
    const fase = doPedido?.fase ?? (p ? "carregando" : "vazio")
    $("des-nome").textContent = !cena ? "a Conversa está fechada no OBS" : !p ? "" : fase === "erro" ? `${p.nome}: não deu para carregar` : !cena.noAr ? `${p.nome} entra quando a Conversa for ao ar` : fase === "aqui" && doPedido.ate ? `${p.nome} · ${Math.max(0, Math.ceil((doPedido.ate - Date.now()) / 1000))} s` : `${p.nome} · ${FASES[fase].toLowerCase()}`
    $("des-tirar").disabled = !p
    $("des-tirar").textContent = p?.saindo ? "Tirar já" : "Tirar"
    const agora = p ?? gosto
    for (const b of raiz.querySelectorAll("button")) if (b.campo) b.setAttribute("aria-pressed", String((agora[b.campo] ?? gosto[b.campo]) === b.valor))
    const livre = fase === "aqui"
    raiz.querySelector('[data-acao="volta"]').disabled = !livre
    const acoes = doPedido?.acoes ?? []
    const chave = JSON.stringify(acoes)
    if (chave !== acoesVistas) {
      acoesVistas = chave
      const botoes = (lista) => lista.map((a) => botao(a.rotulo, () => agir(a.nome)))
      const resto = acoes.filter((a) => !a.principal)
      $("des-mais").hidden = !resto.length
      $("des-mais").querySelector("summary").textContent = `Mais ${resto.length} animações`
      $("des-resto").replaceChildren(...botoes(resto))
      $("des-acoes").replaceChildren(...(acoes.length ? botoes(acoes.filter((a) => a.principal)) : [Object.assign(document.createElement("p"), { className: "mudo", textContent: "As dele aparecem quando ele entrar." })]))
    }
    for (const b of raiz.querySelectorAll("#des-acoes button, #des-resto button")) b.disabled = !livre
    palquinho(p && fase !== "erro" ? p : null)
    if (!$("des-busca").value) listar()
  }
  addEventListener("storage", ({ key }) => key?.startsWith("conversa:destaque") && key !== chaves.giro && mostrar())
  setInterval(mostrar, 1000)
  acoesVistas = "-"
  mostrar()
}
