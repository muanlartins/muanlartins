// The Ringue's controls, as the Sala dock's Ringue tab (sala-painel.html). It talks to the scene (ringue.html) through
// the sources' shared storage and holds nothing itself, so a reload of either side loses nothing:
//
// - `ringue:luta` (written here): the fight, { id, a, b, motivo, rounds, duracao, estilos?: { a?, b? }, em,
//   inicio?: { em, semente } }, or null.
//   Without `inicio` the scene holds the two in their corners while the chat cheers; `inicio` rings the bell: the
//   sides close and the fight plays (what the chat shouts goes on counting for its side, round by round). Another id is another fight. The seed is drawn here and written once, so a
//   fight cut by a scene switch plays again with the same winner.
// - `ringue:cena` (written by the scene every second): { id, fase: "vazio" | "apoio" | "intro" | "luta" | "fim", noAr,
//   apoio: { a, b, gente: { a, b } }, chances, estilos, round, resultado, em }.
//
// montarPainelRingue(raiz) draws it into raiz; estadoDoRingue() is the scene's latest word.

import { ESTILOS } from "./luta.js"

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const ler = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? "null")
  } catch {
    return null
  }
}

/** The scene's latest word, if it spoke in the last 6 s. */
export function estadoDoRingue() {
  const e = ler("ringue:cena")
  return e && Date.now() - (e.em ?? 0) < 6e3 ? e : null
}
export const FASES = { vazio: "Ringue livre", carregando: "Subindo no ringue", apoio: "Torcida aberta", intro: "Apresentação", luta: "Lutando", fim: "Acabou" }
const TEMPOS = [
  { id: "relampago", nome: "1 round de 30 s", rounds: 1, duracao: 30 },
  { id: "normal", nome: "3 rounds de 30 s, uns 2 min", rounds: 3, duracao: 30 },
  { id: "longa", nome: "5 rounds de 30 s, uns 3 min", rounds: 5, duracao: 30 },
]
const NORMAL = TEMPOS[1]
const login = (v) => v.trim().replace(/^@/, "").toLowerCase()

const CSS = `
.painel-ringue .canto { display: grid; grid-template-columns: 84px 1fr; gap: 6px; align-items: center; margin-top: 6px; }
.painel-ringue .canto span { font-size: 13px; font-weight: 600; }
.painel-ringue .canto.a span { color: #ff9a9f; }
.painel-ringue .canto.b span { color: #9db9ff; }
.painel-ringue .canto .quem { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.painel-ringue .canto .quem > * { min-width: 0; }
.painel-ringue .agora { padding: 12px 14px; background: rgb(0 47 167 / 0.3); border: 1px solid rgb(133 167 255 / 0.35); overflow-wrap: anywhere; }
.painel-ringue .agora b { font-size: 17px; }
.painel-ringue .agora p { margin: 4px 0 0; }
.painel-ringue .cabo { display: flex; height: 12px; margin-top: 8px; background: #2f6bff; }
.painel-ringue .cabo i { background: #e23744; }
.painel-ringue .lados { display: flex; justify-content: space-between; gap: 8px; margin-top: 4px; font-size: 13px; }
.painel-ringue .botoes { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.painel-ringue .botoes button { flex: 1 1 auto; }
`

export function montarPainelRingue(raiz) {
  if (!document.getElementById("css-painel-ringue")) {
    const st = document.createElement("style")
    st.id = "css-painel-ringue"
    st.textContent = CSS
    document.head.append(st)
  }
  raiz.classList.add("painel-ringue")
  const estilo = (k) =>
    `<select id="rin-estilo-${k}" aria-label="Estilo do ${k === "a" ? "vermelho" : "azul"}"><option value="">Estilo próprio</option>${Object.entries(ESTILOS)
      .map(([id, e]) => `<option value="${id}">${esc(e.nome)}</option>`)
      .join("")}</select>`
  raiz.innerHTML = `
    <h2>No ringue <small id="rin-fase"></small></h2>
    <div class="agora cortado" id="rin-agora"></div>
    <div class="botoes">
      <button type="button" class="primario" id="rin-comecar">Tocar o gongo</button>
      <button type="button" id="rin-revanche">Revanche</button>
      <button type="button" id="rin-esvaziar">Esvaziar o ringue</button>
    </div>
    <p class="mudo" id="rin-dica" style="margin-top:8px"></p>
    <h2>Próxima luta <small>login da Twitch</small></h2>
    <datalist id="rin-gente"></datalist>
    <div class="canto a"><span>Vermelho</span><div class="quem"><input id="rin-a" list="rin-gente" autocomplete="off" spellcheck="false" aria-label="Quem luta no vermelho">${estilo("a")}</div></div>
    <div class="canto b"><span>Azul</span><div class="quem"><input id="rin-b" list="rin-gente" autocomplete="off" spellcheck="false" aria-label="Quem luta no azul">${estilo("b")}</div></div>
    <div class="canto"><span>Discussão</span><input id="rin-motivo" maxlength="70" autocomplete="off" placeholder="o que eles estão resolvendo"></div>
    <div class="canto"><span>Duração</span><select id="rin-tempo">${TEMPOS.map((t) => `<option value="${t.id}">${t.nome}</option>`).join("")}</select></div>
    <p class="mudo" id="rin-erro" role="alert"></p>
    <div class="botoes"><button type="button" id="rin-subir">Chamar pro ringue</button></div>
  `
  const $ = (id) => raiz.querySelector(`#${id}`)
  const gravar = (luta) => {
    localStorage.setItem("ringue:luta", JSON.stringify(luta))
    mostrar()
  }
  const nova = (dados) => gravar({ ...dados, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, em: Date.now(), inicio: undefined })
  $("rin-tempo").value = NORMAL.id

  /** True once a fight that's running was confirmed to go (a second click within 4 s). */
  let certeza = null
  function confirmar(botao, texto) {
    const fase = estadoDoRingue()?.fase
    if (fase !== "intro" && fase !== "luta") return true
    if (certeza?.botao === botao && Date.now() - certeza.em < 4000) return true
    certeza = { botao, em: Date.now(), texto: botao.textContent }
    botao.textContent = texto
    setTimeout(() => (botao.textContent = certeza?.texto ?? botao.textContent), 4000)
    return false
  }
  $("rin-subir").onclick = () => {
    const [a, b] = [login($("rin-a").value), login($("rin-b").value)]
    const ruim = [a, b].find((x) => x && !/^[a-z0-9_]{2,25}$/.test(x))
    const erro = !a || !b ? "Faltou alguém: preencha os dois cantos." : a === b ? "Os dois cantos têm a mesma pessoa." : ruim ? `"${ruim}" não é um login da Twitch.` : ""
    $("rin-erro").textContent = erro
    if (erro || !confirmar($("rin-subir"), "Parar a luta e chamar?")) return
    const t = TEMPOS.find((x) => x.id === $("rin-tempo").value) ?? NORMAL
    const estilos = Object.fromEntries(["a", "b"].map((k) => [k, $(`rin-estilo-${k}`).value]).filter(([, e]) => e))
    nova({ a, b, estilos, motivo: $("rin-motivo").value.trim(), rounds: t.rounds, duracao: t.duracao })
    for (const id of ["rin-a", "rin-b", "rin-motivo", "rin-estilo-a", "rin-estilo-b"]) $(id).value = ""
  }
  $("rin-comecar").onclick = () => {
    const luta = ler("ringue:luta")
    if (luta && !luta.inicio) gravar({ ...luta, inicio: { em: Date.now(), semente: crypto.getRandomValues(new Uint32Array(1))[0] } })
  }
  $("rin-revanche").onclick = () => {
    const luta = ler("ringue:luta")
    if (luta) nova(luta)
  }
  $("rin-esvaziar").onclick = () => confirmar($("rin-esvaziar"), "Parar a luta mesmo?") && gravar(null)

  let nomes = ""
  function sugerir() {
    const gente = new Set()
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith("presenca:")) for (const l of ler(k)?.logins ?? []) gente.add(String(l).toLowerCase())
    }
    const lista = [...gente].sort().map((l) => `<option value="${esc(l)}">`).join("")
    if (lista !== nomes) $("rin-gente").innerHTML = nomes = lista
  }
  function mostrar() {
    const luta = ler("ringue:luta")
    const cena = estadoDoRingue()
    const e = luta && cena?.id === luta.id ? cena : null
    const fase = !luta ? "vazio" : e ? e.fase : "carregando"
    $("rin-fase").textContent = cena ? `${FASES[fase] ?? fase}${cena.noAr ? " · no ar" : ""}` : "a cena está fechada"
    const g = e?.apoio?.gente ?? { a: 0, b: 0 }
    const pct = (k) => Math.round((e?.chances?.[k] ?? 0.5) * 100)
    $("rin-agora").innerHTML = luta
      ? `<b>${esc(luta.a)} × ${esc(luta.b)}</b>${luta.motivo ? `<p>${esc(luta.motivo)}</p>` : ""}` +
        (e?.estilos ? `<p>${esc(ESTILOS[e.estilos.a]?.nome)} contra ${esc(ESTILOS[e.estilos.b]?.nome)}</p>` : "") +
        (e?.resultado
          ? `<p>${e.resultado.vencedor ? `<b>${esc(luta[e.resultado.vencedor])}</b> tem a razão` : "Empate: ninguém tem razão"}</p>`
          : `<div class="cabo"><i style="width:${pct("a")}%"></i></div><div class="lados"><span>${pct("a")}% · ${g.a} torcendo</span><span>${g.b} torcendo · ${pct("b")}%</span></div>`)
      : `<p class="mudo">Ninguém. Chame dois do chat aqui embaixo.</p>`
    $("rin-comecar").disabled = !luta || Boolean(luta.inicio) || fase !== "apoio"
    $("rin-revanche").disabled = !luta || fase !== "fim"
    $("rin-esvaziar").disabled = !luta
    $("rin-dica").textContent = !luta
      ? ""
      : !cena
        ? "Abra a cena Ringue no OBS: a torcida começa a valer quando ela estiver aberta."
        : fase === "apoio"
          ? "O chat torce com !vermelho, !azul ou !torco e o nome. Quem luta escolhe o estilo com !estilo. Depois do gongo ninguém troca de lado."
          : fase === "intro" || fase === "luta"
            ? "Quem grita !vermelho ou !azul agora enche a barra do especial, e a chance ainda muda até o último round."
            : ""
  }
  addEventListener("storage", (ev) => ev.key?.startsWith("ringue:") && mostrar())
  setInterval(mostrar, 1000)
  setInterval(sugerir, 5000)
  sugerir()
  mostrar()
}
