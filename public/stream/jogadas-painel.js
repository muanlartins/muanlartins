// The day's plays, as the "Controle das cenas" dock's Jogadas tab (sala-painel.html; Luan, 2027-01-01: "ter um controle
// melhor em relação aos replays disponíveis - de final de live, de pós partida de campeonato"). On top, what the end of
// the live will play, in order; under it every play still on this PC, by match. Each can be seen (silent), put in or
// taken out of the end of the live and of its match's post-game, kept in a folder of its own, or deleted.
//
// It talks to the plays' server on this PC (scripts/lances.py: GET /lances/painel, POST /lances/escolher, guardar,
// apagar), which also cleans by itself; the pages read the same choices there, and the pick itself is one file
// (jogadas-escolha.js), so what this shows is what plays. It asks every 5 s while the tab is open, every minute
// otherwise. ?lances= another server.
import { doFim, doPosJogo, porPartida } from "./jogadas-escolha.js"

const SERVIDOR = new URLSearchParams(location.search).get("lances") || "http://127.0.0.1:8126"
const TZ = "America/Sao_Paulo"
const DUAS = 4000 // ms a delete waits for its second click

let status = { on: false, texto: "Procurando as jogadas…" }
/** For the dock's status line; `jogadas-estado` on the window says it changed. */
export const statusDasJogadas = () => status

const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const hora = (ms) => new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(ms).replace(":", "h")
const diaDe = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(ms)
const tamanho = (b) => (b >= 1e9 ? `${(b / 1e9).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} GB` : `${Math.round(b / 1e6)} MB`)
const quantas = (n) => `${n} ${n === 1 ? "jogada" : "jogadas"}`
const chaveDe = (l) => `${l.dia}/${l.nome}`

function nomeDaJogada(l) {
  const que = l.tipo === "gol" ? "Gol" : l.tipo === "defesa" ? (l.epica ? "Defesa épica" : "Defesa") : "Lance"
  if (l.meu) return l.tipo === "gol" ? "Meu gol" : `Minha ${que.toLowerCase()}`
  return l.autor ? `${que} de ${l.autor}` : `${que} do time`
}

const CSS = `
.painel-jogadas .aviso { margin-top: 10px; padding: 9px 12px; border-left: 3px solid var(--amarelo); background: rgb(255 209 102 / 0.12); font-size: 14px; }
.painel-jogadas .linha { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.painel-jogadas .fim { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.painel-jogadas .fim button { display: block; width: 100%; padding: 0 0 6px; text-align: left; }
.painel-jogadas .fim span { display: block; padding: 5px 8px 0; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.painel-jogadas .fim span + span { padding-top: 0; color: rgb(244 245 247 / 0.65); font-size: 12px; }
.painel-jogadas img, .painel-jogadas video { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; background: #000d33; }
.painel-jogadas details { margin-top: 8px; border: 1px solid rgb(133 167 255 / 0.3); }
.painel-jogadas summary { padding: 9px 12px; cursor: pointer; background: rgb(0 47 167 / 0.25); }
.painel-jogadas summary b { font-weight: 600; }
.painel-jogadas summary small { display: block; color: rgb(244 245 247 / 0.65); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.painel-jogadas .dentro { padding: 4px 12px 12px; }
.painel-jogadas .jogadas { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 0 18px; }
.painel-jogadas .jogada { display: grid; grid-template-columns: 124px minmax(0, 1fr); gap: 4px 10px; align-content: start; padding: 10px 0; border-bottom: 1px solid rgb(133 167 255 / 0.18); }
.painel-jogadas .jogada.vendo { grid-template-columns: minmax(0, 1fr); }
.painel-jogadas .ver { padding: 0; border-color: transparent; background: none; align-self: start; }
.painel-jogadas .jogada b { display: block; font-weight: 600; overflow-wrap: anywhere; }
.painel-jogadas .jogada small { display: block; color: rgb(244 245 247 / 0.65); font-size: 13px; }
.painel-jogadas .acoes { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; }
.painel-jogadas .acoes button { padding: 4px 8px; font-size: 13px; }
.painel-jogadas .acoes [aria-pressed] { background: none; border-style: dashed; color: rgb(244 245 247 / 0.75); }
.painel-jogadas .acoes [aria-pressed="true"] { background: var(--klein-claro); border: 1px solid var(--klein-claro); color: var(--navy); font-weight: 600; }
.painel-jogadas [data-faz="apagar"]:not(.confirmar) { background: none; border-color: rgb(244 245 247 / 0.25); color: rgb(244 245 247 / 0.8); }
.painel-jogadas .guardada { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 6px; align-items: center; padding: 6px 0; border-bottom: 1px solid rgb(133 167 255 / 0.18); font-size: 14px; }
.painel-jogadas .guardada span { overflow-wrap: anywhere; }
.painel-jogadas .guardada video { grid-column: 1 / -1; }
`

export function montarPainelJogadas(raiz) {
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }))
  raiz.classList.add("painel-jogadas")
  raiz.innerHTML = `<div data-avisos role="status"></div><div data-fim></div><div data-partidas></div><div data-guardadas></div><div data-espaco></div>`
  const $ = (n) => raiz.querySelector(`[data-${n}]`)
  let dados = null
  let recado = "" // the last thing that went wrong, until the next click that works
  let vendo = null // the play (or kept file) open to be seen
  const abertas = new Map() // match → open or closed by him; the newest is open by itself
  let certeza = null // the delete waiting for its second click: { chave, t }
  const desenhado = {}

  const contar = (on, texto) => {
    if (status.on === on && status.texto === texto) return
    status = { on, texto }
    dispatchEvent(new CustomEvent("jogadas-estado"))
  }
  /** Draws a part only when it changed, so nothing under his mouse is replaced for no reason. */
  function por(parte, html) {
    if (desenhado[parte] === html) return
    desenhado[parte] = html
    const alvo = $(parte)
    // what he's watching goes on from where it was, and the keyboard stays where it was
    const video = alvo.querySelector("video")
    const em = video?.currentTime ?? 0
    const de = video?.getAttribute("src")
    const foco = alvo.contains(document.activeElement) ? document.activeElement.dataset : null
    alvo.innerHTML = html
    const novo = alvo.querySelector("video")
    if (novo && novo.getAttribute("src") === de) novo.currentTime = em
    if (foco?.faz) [...alvo.querySelectorAll(`[data-faz="${foco.faz}"]`)].find((b) => b.dataset.chave === foco.chave)?.focus()
  }

  const capa = (l) => `<img loading="lazy" alt="" src="${esc(l.url.replace("/lances/video/", "/lances/capa/"))}">`
  const botaoApagar = (chave, texto, sim = "Apagar mesmo?") =>
    `<button type="button" data-faz="apagar" data-chave="${esc(chave)}"${certeza?.chave === chave ? ' class="confirmar"' : ""}>${certeza?.chave === chave ? sim : texto}</button>`

  function jogada(l, grupo, noFim, noPos) {
    const k = chaveDe(l)
    const aberta = vendo === k
    const meta = [hora(l.em), l.kmh ? `${l.kmh} km/h` : null, l.assistencia ? `assistência de ${l.assistencia}` : null].filter(Boolean).join(" · ")
    const liga = (onde, texto, sim) => `<button type="button" data-faz="${onde}" data-chave="${esc(k)}" aria-pressed="${sim}">${sim ? "✓ " : ""}${texto}</button>`
    return `<div class="jogada${aberta ? " vendo" : ""}">
      ${aberta ? `<video src="${esc(l.url)}" autoplay loop muted playsinline controls></video>` : `<button type="button" class="ver" data-faz="ver" data-chave="${esc(k)}" aria-label="Ver: ${esc(nomeDaJogada(l))}">${capa(l)}</button>`}
      <div><b>${esc(nomeDaJogada(l))}</b><small>${esc(meta)}</small>
      <div class="acoes">
        ${aberta ? `<button type="button" data-faz="ver" data-chave="${esc(k)}">Fechar</button>` : ""}
        ${liga("fim", "No fim da live", noFim.has(k))}
        ${grupo.campeonato || grupo.privada ? liga("pos", "No pós-jogo", noPos.has(k)) : ""}
        ${l.fim || l.pos ? `<button type="button" data-faz="auto" data-chave="${esc(k)}">Automático</button>` : ""}
        <button type="button" data-faz="guardar" data-chave="${esc(k)}"${l.guardado ? " disabled" : ""}>${l.guardado ? "Guardada" : "Guardar"}</button>
        ${botaoApagar(k, "Apagar")}
      </div></div>
    </div>`
  }

  function tituloDoGrupo(g) {
    const de = hora(g.lances[0].em)
    const dia = g.lances[0].dia === diaDe(Date.now()) ? "" : ` de ${g.lances[0].dia.slice(8)}/${g.lances[0].dia.slice(5, 7)}`
    if (g.campeonato) return `Campeonato, ${de}${dia}`
    if (g.privada) return `Campeonato comigo jogando, ${de}${dia}`
    return `${g.partida ? `Partida ${g.partida}` : "Partida"}${g.modo ? ` · ${g.modo}` : ""}, ${de}${dia}`
  }

  function mostrar() {
    if (!dados) return
    const hoje = diaDe(Date.now())
    const tocaveis = dados.lances.filter((l) => l.url && l.tipo !== "demolicao")
    const fim = doFim(tocaveis.filter((l) => l.dia === hoje))
    const noFim = new Set(fim.map(chaveDe))
    const grupos = porPartida(tocaveis)

    const avisos = []
    if (recado) avisos.push(recado)
    const falhas = dados.falharam.filter((f) => diaDe(f.em) === hoje)
    if (falhas.length)
      avisos.push(`${quantas(falhas.length)} de hoje ${falhas.length === 1 ? "não virou" : "não viraram"} vídeo (a última às ${hora(falhas.at(-1).em)}). Confere no OBS se o filtro “Gravar jogo” está ligado e gravando em C:\\Users\\muanl\\Videos\\Live-hoje.`)
    if (dados.livre < 100e9) avisos.push(`O SSD está com ${tamanho(dados.livre)} livres. Antes de uma live, o certo é ter 100 GB.`)
    por("avisos", avisos.map((a) => `<p class="aviso">${esc(a)}</p>`).join(""))

    por("fim", `<h2>Fim da live <small>${fim.length ? `${quantas(fim.length)}, nesta ordem` : ""}</small></h2>${
      fim.length
        ? `<div class="fim">${fim.map((l, i) => `<button type="button" data-faz="ir" data-chave="${esc(chaveDe(l))}">${capa(l)}<span>${i + 1}. ${esc(nomeDaJogada(l))}</span><span>${hora(l.em)}${l.kmh ? ` · ${l.kmh} km/h` : ""}${l.fim === "sempre" ? " · você pôs" : ""}</span></button>`).join("")}</div>`
        : `<p class="mudo">Nenhuma jogada de hoje ainda. Elas entram aqui sozinhas a cada gol seu e defesa sua na live.</p>`
    }`)

    por("partidas", `<h2>Por partida <small>${tocaveis.length ? quantas(tocaveis.length) : ""}${dados.esperando ? ` · preparando mais ${dados.esperando}` : ""}</small></h2>${
      grupos
        .map((g, i) => {
          const aberta = abertas.get(g.chave) ?? i === 0
          const noPos = new Set((g.campeonato || g.privada ? doPosJogo(g.lances) : []).map(chaveDe))
          const gols = g.lances.filter((l) => l.tipo === "gol").length
          const quem = [...new Set(g.lances.map((l) => l.autor).filter(Boolean))].join(", ")
          return `<details data-grupo="${esc(g.chave)}"${aberta ? " open" : ""}><summary><b>${esc(tituloDoGrupo(g))}</b><small>${gols} ${gols === 1 ? "gol" : "gols"}, ${g.lances.length - gols} ${g.lances.length - gols === 1 ? "defesa" : "defesas"}${quem ? ` · ${esc(quem)}` : ""}</small></summary>${
            aberta ? `<div class="dentro"><div class="jogadas">${g.lances.map((l) => jogada(l, g, noFim, noPos)).join("")}</div><div class="acoes">${botaoApagar(`grupo:${g.chave}`, "Apagar a partida toda", `Apagar ${quantas(g.lances.length)}?`)}</div></div>` : ""
          }</details>`
        })
        .join("") || `<p class="mudo">Nada guardado neste PC agora.</p>`
    }`)

    por("guardadas", dados.guardados.length
      ? `<h2>Guardadas <small>${tamanho(dados.guardados.reduce((s, g) => s + g.bytes, 0))} em Vídeos\\Lances guardados</small></h2>${dados.guardados
          .map((g) => {
            const k = `guardado:${g.arquivo}`
            return `<div class="guardada"><span>${esc(g.arquivo.replace(/\.mp4$/, ""))}</span><button type="button" data-faz="ver" data-chave="${esc(k)}">${vendo === k ? "Fechar" : "Ver"}</button>${botaoApagar(k, "Apagar")}${vendo === k ? `<video src="${esc(`${SERVIDOR}/lances/guardado/${encodeURIComponent(g.arquivo)}`)}" autoplay loop muted playsinline controls></video>` : ""}</div>`
          })
          .join("")}`
      : "")

    por("espaco", `<h2>Limpeza <small>${tamanho(dados.espaco)} em jogadas · SSD com ${tamanho(dados.livre)} livres</small></h2>
      <p class="mudo">Cada jogada some sozinha ${dados.horas} horas depois. As guardadas ficam até você apagar.</p>
      <div class="acoes">${dados.lances.length ? botaoApagar("tudo", "Apagar todas agora", `Apagar ${tocaveis.length ? quantas(tocaveis.length) : "tudo"}?`) : ""}${dados.soltos.n ? botaoApagar("soltos", `Apagar ${dados.soltos.n} ${dados.soltos.n === 1 ? "clipe antigo" : "clipes antigos"} do OBS (${tamanho(dados.soltos.bytes)})`) : ""}</div>`)
  }

  async function pedir(rota, corpo) {
    try {
      // text/plain, so the browser sends it without asking first.
      const r = await fetch(`${SERVIDOR}/lances/${rota}`, { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify(corpo) })
      recado = r.ok ? "" : r.status === 404 ? "Essa jogada não está mais aqui." : "Não deu certo agora. Tenta de novo."
    } catch {
      recado = "O servidor das jogadas não respondeu. Tenta de novo."
    }
    await buscar()
  }

  let vez = 0
  async function buscar() {
    const minha = ++vez
    try {
      const r = await fetch(`${SERVIDOR}/lances/painel`, { cache: "no-store" })
      if (!r.ok) throw new Error(r.status)
      const novo = await r.json()
      if (minha !== vez) return // a newer ask is on its way
      dados = novo
      contar(true, `${quantas(dados.lances.filter((l) => l.tipo !== "demolicao").length)} neste PC · ${tamanho(dados.espaco)}`)
      mostrar()
    } catch {
      if (minha !== vez) return
      contar(false, "O servidor das jogadas não respondeu (scripts/servidor_filtros.py)")
      if (!dados) por("avisos", `<p class="aviso">Sem o servidor das jogadas não dá pra ver nem escolher nada aqui.</p>`)
    }
  }

  const achar = (k) => dados?.lances.find((l) => chaveDe(l) === k)
  const item = ({ dia, nome }) => ({ dia, nome })
  function apagar(k) {
    if (certeza?.chave !== k) {
      clearTimeout(certeza?.t)
      certeza = { chave: k, t: setTimeout(() => ((certeza = null), mostrar()), DUAS) }
      return mostrar()
    }
    clearTimeout(certeza.t)
    certeza = null
    if (vendo === k) vendo = null
    if (k === "soltos") return pedir("apagar", { soltos: true })
    if (k === "tudo") return pedir("apagar", { itens: dados.lances.map(item) })
    if (k.startsWith("guardado:")) return pedir("apagar", { guardado: k.slice(9) })
    if (k.startsWith("grupo:")) {
      const g = porPartida(dados.lances).find((x) => x.chave === k.slice(6))
      return g ? pedir("apagar", { itens: g.lances.map(item) }) : mostrar()
    }
    const l = achar(k)
    return l ? pedir("apagar", { itens: [item(l)] }) : mostrar()
  }

  raiz.addEventListener("click", async (ev) => {
    const b = ev.target.closest("button[data-faz]")
    if (!b || !dados) return
    const { faz, chave } = b.dataset
    if (faz === "apagar") return apagar(chave)
    if (faz === "ver") {
      vendo = vendo === chave ? null : chave
      return mostrar()
    }
    const l = achar(chave)
    if (!l) return
    if (faz === "ir") {
      // from the end of the live's list to the play itself, open in its match
      const g = porPartida(dados.lances).find((x) => x.lances.some((y) => chaveDe(y) === chave))
      if (g) abertas.set(g.chave, true)
      vendo = chave
      mostrar()
      return raiz.querySelector(".jogada.vendo")?.scrollIntoView({ block: "center" })
    }
    b.disabled = true
    if (faz === "guardar") return pedir("guardar", item(l))
    if (faz === "auto") {
      await pedir("escolher", { ...item(l), onde: "fim", valor: null })
      return pedir("escolher", { ...item(l), onde: "pos", valor: null })
    }
    return pedir("escolher", { ...item(l), onde: faz, valor: b.getAttribute("aria-pressed") === "true" ? "nunca" : "sempre" })
  })
  raiz.addEventListener("click", (ev) => {
    const s = ev.target.closest("summary")
    if (!s) return
    ev.preventDefault()
    const d = s.parentElement
    abertas.set(d.dataset.grupo, !d.open)
    mostrar()
  })
  // a still that couldn't be made leaves the dark box, not a broken picture
  raiz.addEventListener("error", (ev) => ev.target.tagName === "IMG" && ev.target.removeAttribute("src"), true)

  let ultima = 0
  setInterval(() => {
    if (Date.now() - ultima < (raiz.hidden ? 60000 : 4500)) return
    ultima = Date.now()
    buscar()
  }, 1000)
  new MutationObserver(() => !raiz.hidden && ((ultima = Date.now()), buscar())).observe(raiz, { attributes: true, attributeFilter: ["hidden"] })
  ultima = Date.now()
  buscar()
}
