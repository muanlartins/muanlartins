// The viewers' birthdays in the Festa tab of the "Controle das cenas" dock (Luan, 2026-12-31: "no painel… na parte de
// festa, eu devo ter acesso aos aniversários das pessoas"): whose day it is, whose just went by and whose is next, each
// one a click from the birthday's form below. They come from the profile API (infra/perfil/aniversarios.mjs), where the
// chat's !aniversario and /perfil put them, read with the channel's own Twitch sign-in that the Efeitos dock keeps in
// the docks' shared storage (`efeitos-twitch`; it refreshes it, this only reads). Asked as the tab opens, and every ten
// minutes while it's the one showing.
//
// montarAniversarios(raiz, { escolher(login), hoje(logins) }): `escolher` as he picks someone, `hoje` whenever the
// day's birthdays are known, for the tab's own sign.

const P = new URLSearchParams(location.search)
const API = P.get("perfil") ?? "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const PASSOU = 7 // days a birthday that already went by still shows on top: the lives aren't every day
const PROXIMOS = 6
const DE_NOVO = 10 * 60e3

const CSS = `
.aniversarios { display: grid; gap: 4px; }
.aniversarios .linha {
  display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 6px;
  padding: 4px 4px 4px 10px; background: rgb(0 47 167 / 0.22); border: 1px solid rgb(133 167 255 / 0.3);
}
.aniversarios .linha.hoje { border-color: var(--amarelo); background: rgb(0 47 167 / 0.55); }
.aniversarios .linha b { font-size: 15px; overflow-wrap: anywhere; }
.aniversarios .linha small { display: block; font-size: 13px; color: rgb(244 245 247 / 0.75); }
.aniversarios .linha.hoje small { color: var(--amarelo); }
.aniversarios h3 { margin: 6px 0 0; font-size: 13px; font-weight: 600; color: rgb(244 245 247 / 0.75); }
.aniversarios .anotar { display: grid; grid-template-columns: 1fr 84px auto; gap: 6px; margin-top: 6px; }
.aniversarios .aviso { margin: 0; font-size: 13px; color: var(--amarelo); }
.aniversarios .aviso:empty { display: none; }
`

/** "12/3" as a day and a month, or null; the API says whether it exists. */
const lerData = (t) => {
  const m = /^\s*(\d{1,2})\s*[/.\- ]\s*(\d{1,2})\s*$/.exec(t)
  return m ? { dia: Number(m[1]), mes: Number(m[2]) } : null
}
const doisDigitos = (n) => String(n).padStart(2, "0")
/** Days since it last came: 0 today. */
const haQuantos = (a, hoje) => {
  if (!a.faltam) return 0
  const h = Date.parse(`${hoje}T00:00:00Z`)
  const ano = Number(hoje.slice(0, 4))
  for (const y of [ano, ano - 1]) {
    const d = Date.UTC(y, a.mes - 1, a.dia)
    if (d <= h) return Math.round((h - d) / 86_400_000)
  }
  return 365
}

/** Who is in the live now, as the stand sees them (torcida.html's `presenca:<copy>`; stream.js's naLive, which this dock doesn't load). */
function presentes() {
  const logins = new Set()
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (!k?.startsWith("presenca:") || k === "presenca:enviada") continue
    try {
      const c = JSON.parse(localStorage.getItem(k))
      if (Date.now() - (c?.em ?? 0) < 10 * 60e3) for (const l of c.logins ?? []) logins.add(String(l).toLowerCase())
    } catch {}
  }
  return logins
}

export function montarAniversarios(raiz, { escolher = () => {}, hoje: avisarHoje = () => {} } = {}) {
  if (!document.getElementById("css-aniversarios")) {
    const st = document.createElement("style")
    st.id = "css-aniversarios"
    st.textContent = CSS
    document.head.append(st)
  }
  raiz.classList.add("aniversarios")
  raiz.innerHTML = `
    <div data-lista></div>
    <form class="anotar">
      <input name="login" type="text" maxlength="25" list="festa-pessoas" placeholder="Anotar: nick" aria-label="Nick de quem faz aniversário nessa data" autocomplete="off" />
      <input name="data" type="text" maxlength="5" placeholder="dia/mês" aria-label="Dia e mês" autocomplete="off" />
      <button type="submit">Anotar</button>
    </form>
    <p class="aviso" role="status"></p>`
  const onde = raiz.querySelector("[data-lista]")
  const form = raiz.querySelector("form")
  const aviso = raiz.querySelector(".aviso")
  let dados = null, erro = "", todos = false, tentou = 0, naLiveAgora = new Set(), pedindo = false, apagando = null

  const token = () => {
    try {
      return JSON.parse(localStorage.getItem("efeitos-twitch") ?? "null")?.token ?? null
    } catch {
      return null
    }
  }
  async function pedir(corpo) {
    const t = token()
    if (!t) throw new Error("Pra ver os aniversários, conecta a Twitch na doca Efeitos.")
    const r = await fetch(`${API}/canal/aniversarios`, {
      method: corpo ? "PUT" : "GET",
      headers: { authorization: `Bearer ${t}`, ...(corpo ? { "content-type": "application/json" } : {}) },
      body: corpo ? JSON.stringify(corpo) : undefined,
    })
    const j = await r.json().catch(() => ({}))
    if (r.status === 403) throw new Error("A Twitch não reconheceu o canal. Deixa a doca Efeitos aberta e tenta de novo.")
    if (!r.ok) throw new Error(j.erro ?? "Não deu pra falar com o site.")
    return j
  }
  async function carregar(corpo = null) {
    if (pedindo) return false
    pedindo = true
    tentou = Date.now()
    try {
      dados = await pedir(corpo)
      erro = ""
      avisarHoje(dados.aniversarios.filter((a) => !a.faltam).map((a) => a.login))
      return true
    } catch (e) {
      erro = e instanceof TypeError ? "Sem conexão com o site." : e.message
      return false
    } finally {
      pedindo = false
      desenhar()
    }
  }

  function linhaDe(a, quando, classe = "") {
    const aqui = naLiveAgora.has(a.login)
    return `<div class="linha ${classe}"><span><b>${esc(a.login)}</b><small>${doisDigitos(a.dia)}/${doisDigitos(a.mes)} · ${quando}${aqui ? " · tá na live" : ""}</small></span>
      <button type="button" data-escolher="${esc(a.login)}">Escolher</button>
      <button type="button" data-apagar="${esc(a.login)}" aria-label="Apagar o aniversário de ${esc(a.login)}">${apagando === a.login ? "Apagar?" : "✕"}</button></div>`
  }
  function desenhar() {
    aviso.textContent = erro
    if (!dados) return void (onde.innerHTML = erro ? "" : `<p class="vazia">Buscando os aniversários…</p>`)
    const l = dados.aniversarios
    naLiveAgora = presentes()
    if (!l.length) return void (onde.innerHTML = `<p class="vazia">Ninguém anotou ainda. O chat anota com !aniversario 12/03.</p>`)
    const hoje = l.filter((a) => !a.faltam)
    const foram = l.map((a) => [a, haQuantos(a, dados.hoje)]).filter(([, n]) => n > 0 && n <= PASSOU).sort((a, b) => a[1] - b[1])
    const proximos = l.filter((a) => a.faltam && !foram.some(([b]) => b === a))
    const vistos = todos ? proximos : proximos.slice(0, PROXIMOS)
    onde.innerHTML = [
      ...hoje.map((a) => linhaDe(a, "é hoje!", "hoje")),
      foram.length ? "<h3>Acabou de passar</h3>" : "",
      ...foram.map(([a, n]) => linhaDe(a, n === 1 ? "foi ontem" : `há ${n} dias`)),
      proximos.length ? "<h3>Próximos</h3>" : "",
      ...vistos.map((a) => linhaDe(a, a.faltam === 1 ? "amanhã" : `em ${a.faltam} dias`)),
      proximos.length > PROXIMOS ? `<button type="button" data-todos>${todos ? "Ver só os próximos" : `Ver todos (${l.length})`}</button>` : "",
    ].join("")
  }
  onde.addEventListener("click", (ev) => {
    const b = ev.target.closest("button")
    if (!b) return
    if (b.dataset.escolher) return escolher(b.dataset.escolher)
    if ("todos" in b.dataset) todos = !todos
    else if (b.dataset.apagar) {
      // the second click within four seconds does it
      const login = b.dataset.apagar
      if (apagando === login) {
        apagando = null
        return void carregar({ login, dia: null })
      }
      apagando = login
      setTimeout(() => apagando === login && ((apagando = null), desenhar()), 4000)
    }
    desenhar()
  })
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault()
    const login = form.elements.login.value.trim().replace(/^@/, "").toLowerCase()
    const d = lerData(form.elements.data.value)
    if (!login) return form.elements.login.focus()
    if (!d) {
      erro = "A data é dia/mês, tipo 12/03."
      desenhar()
      return form.elements.data.focus()
    }
    if (await carregar({ login, ...d })) form.reset()
  })

  // once as the dock opens (the tab's sign), then only while the tab shows
  carregar()
  setInterval(() => {
    const espera = dados ? DE_NOVO : 20e3
    if (raiz.offsetParent && Date.now() - tentou > espera) carregar()
  }, 2000)
  desenhar()
  return { carregar }
}
