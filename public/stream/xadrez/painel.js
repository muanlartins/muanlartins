// The Xadrez tab of the "Controle das cenas" dock (sala-painel.html). It talks to the scene (xadrez.html) through the
// sources' shared storage and holds nothing itself:
//   xadrez:comando (written here)  one-off { id, acao, …, em }: plano { plano }, reagir { tipo }
//   xadrez:config  (written here)  { auto, noite, som, adversario }
//   xadrez:cena    (by the scene)  { noAr, plano, auto, fase, leitura, ponte, jogadores, roda, tresD, em }
const ler = (k) => {
  try { return JSON.parse(localStorage.getItem(k) ?? "null") } catch { return null }
}
const gravar = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)) } catch {}
}
export const PLANOS = { "2d": "Tabuleiro", mesa: "Mesa", praca: "Praça", rosto: "Rosto", cima: "De cima" }

/** The scene's latest word, if it spoke in the last 6 s. */
export function estadoDoXadrez() {
  const e = ler("xadrez:cena")
  return e && Date.now() - (e.em ?? 0) < 6e3 ? e : null
}
/** One line for the dock's status. */
export function statusDoXadrez() {
  const e = estadoDoXadrez()
  if (!e) return { on: false, texto: "A cena Xadrez está fechada (ela carrega quando entra no ar)" }
  const jogo = !e.ponte ? "sem a ponte (scripts/xadrez/ponte.mjs)" : e.fase === "jogando" ? "partida rolando" : e.fase === "fim" ? "partida encerrada" : "esperando a partida"
  return { on: !!e.ponte, texto: `Cena Xadrez conectada · ${jogo}${e.noAr ? " · no ar" : ""}` }
}

const CSS = `
.painel-xadrez .botoes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.painel-xadrez .botoes button { flex: 1 1 auto; }
.painel-xadrez .botoes button[aria-pressed="true"] { background: var(--ouro); border-color: var(--ouro); color: var(--navy); }
.painel-xadrez label.opcao { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: 14px; }
.painel-xadrez .linha { display: grid; grid-template-columns: 1fr auto auto; gap: 6px; margin-top: 8px; }
.painel-xadrez .aviso { margin-top: 8px; font-size: 14px; color: rgb(244 245 247 / 0.8); }
`

export function montarPainelXadrez(raiz) {
  if (!document.getElementById("css-painel-xadrez")) document.head.append(Object.assign(document.createElement("style"), { id: "css-painel-xadrez", textContent: CSS }))
  raiz.classList.add("painel-xadrez")
  raiz.innerHTML = `
    <h2>Câmera</h2>
    <div class="botoes" id="xad-planos">${Object.entries(PLANOS).map(([k, n]) => `<button type="button" data-plano="${k}" aria-pressed="false">${n}</button>`).join("")}</div>
    <label class="opcao"><input type="checkbox" id="xad-auto"> Automática: fica no tabuleiro e corta pra praça nos lances grandes</label>
    <p class="aviso" id="xad-aviso"></p>
    <h2>Quem está do outro lado</h2>
    <div class="linha"><input id="xad-login" placeholder="login da Twitch, se for viewer" autocomplete="off"><button type="button" class="primario" id="xad-sentar">Sentar</button><button type="button" id="xad-tirar">Desconhecido</button></div>
    <h2>A roda <small id="xad-roda"></small></h2>
    <div class="botoes"><button type="button" data-reagir="palmas">Palmas</button><button type="button" data-reagir="festa">Festa</button><button type="button" data-reagir="susto">Susto</button><button type="button" data-reagir="suspense">Suspense</button></div>
    <h2>Praça</h2>
    <label class="opcao"><input type="checkbox" id="xad-noite"> De noite, com as luzes acesas</label>
    <label class="opcao"><input type="checkbox" id="xad-som"> Som das peças, do relógio e da roda</label>
    <p class="aviso"><a href="http://127.0.0.1:8821" target="_blank" rel="noopener">Abrir o leitor da partida</a></p>`
  const $ = (id) => raiz.querySelector(`#${id}`)
  const enviar = (acao, extra = {}) => gravar("xadrez:comando", { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, acao, ...extra, em: Date.now() })
  const config = () => ({ auto: true, noite: false, som: true, adversario: "", ...ler("xadrez:config") })
  const mudar = (m) => { gravar("xadrez:config", { ...config(), ...m }); mostrar() }
  raiz.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-plano], button[data-reagir]")
    if (!b) return
    if (b.dataset.reagir) return enviar("reagir", { tipo: b.dataset.reagir })
    // a shot picked by hand stays: the automatic camera lets go
    mudar({ auto: false })
    enviar("plano", { plano: b.dataset.plano })
  })
  $("xad-auto").onchange = (ev) => mudar({ auto: ev.target.checked })
  $("xad-noite").onchange = (ev) => mudar({ noite: ev.target.checked })
  $("xad-som").onchange = (ev) => mudar({ som: ev.target.checked })
  $("xad-sentar").onclick = () => mudar({ adversario: $("xad-login").value.trim().replace(/^@/, "").toLowerCase() })
  $("xad-login").onkeydown = (ev) => ev.key === "Enter" && $("xad-sentar").click()
  $("xad-tirar").onclick = () => { $("xad-login").value = ""; mudar({ adversario: "" }) }
  $("xad-login").value = config().adversario
  function mostrar() {
    const e = estadoDoXadrez(), c = config()
    for (const b of raiz.querySelectorAll("[data-plano]")) b.setAttribute("aria-pressed", String(e?.plano === b.dataset.plano))
    $("xad-auto").checked = c.auto
    $("xad-noite").checked = c.noite
    $("xad-som").checked = c.som
    $("xad-roda").textContent = e ? `${e.roda} na praça` : ""
    $("xad-aviso").textContent = !e ? "" : !e.tresD ? "A praça ainda está carregando: por enquanto só o tabuleiro." : e.corrido && c.auto ? "Pouco tempo no relógio: a câmera fica no tabuleiro." : ""
  }
  addEventListener("storage", (e) => e.key?.startsWith("xadrez:") && mostrar())
  setInterval(mostrar, 1000)
  mostrar()
}
