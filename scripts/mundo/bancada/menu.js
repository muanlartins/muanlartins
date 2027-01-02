// The world's quick menu: every page of the site as a shortcut to its place, opened with M wherever one is.
// It draws and listens; what happens in the world is `mundo`'s (mundo.js). Everything in it works with the mouse, a
// finger or the keyboard alone: arrows walk the icons and the panel, Enter picks, Escape steps back.
import { MAX_BALOES, encherBalao, separarBaloes } from "/stream/baloes.js"
import { icone } from "./icones.js"

const ICONES = [["eu", "Eu"], ["mapa", "Mapa"], ["torcida", "Torcida"], ["falar", "Falar"], ["live", "Live"], ["ajustes", "Ajustes"]]
// No free text in the first version: what can be said is written here, and only its number would travel.
const FRASES = [
  ["Cumprimentar", [["Oi, galera!", "dar_tchau"], ["Cheguei!", "dar_tchau"], ["Já volto!"], ["Tchau!", "dar_tchau"]]],
  ["Torcer", [["Bora!", "comemora"], ["GOOOL!", "comemora"], ["Que defesa!", "bater_palmas"], ["GG!", "bater_palmas"]]],
  ["Chamar", [["Bora jogar?", "dar_tchau"], ["Vem ver a live!", "dar_tchau"], ["Vem cá!", "dar_tchau"], ["Cadê todo mundo?"]]],
  ["Responder", [["Boa!", "bater_palmas"], ["Kkkkk", "rir"], ["Errei feio.", "triste"], ["Valeu!", "dar_tchau"]]],
]
const GESTOS = [["dar_tchau", "Acenar", "aceno"], ["danca", "Dançar", "danca"], ["passinho", "Passinho", "danca"], ["bater_palmas", "Bater palma", "palmas"], ["comemora", "Comemorar", "comemorar"], ["rir", "Rir", "torcida"], ["reverencia", "Reverência", "personagem"]]
const num = (n) => n.toLocaleString("pt-BR")
const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild }
const esc = (s) => String(s).replace(/[&<>"]/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[x])

export function criarMenu({ mundo, som, eu, forma = "losango" }) {
  const R = (s) => window.Sigma.ranque(s)
  let meu, parte; const contar = () => { meu = R(eu.sigma); parte = meu.ate ? (eu.sigma - meu.desde) / (meu.ate - meu.desde) : 1 }; contar()
  const tela = el(`<div id="tela">
    <div class="placa"><div class="cortado"><img src="${meu.emblema}" alt=""><span><b>${esc(eu.nome)}</b><div class="barra" style="--p:${parte}"><i></i></div></span></div></div>
    <div class="lugar"><b></b><span></span><small hidden></small></div>
    <div class="nomes" aria-hidden="true"></div>
    <div class="chegada" aria-live="polite"><b></b><span></span></div>
    <div class="menu ${forma}" role="dialog" aria-label="Menu"><div class="plano">
      <div class="icones" role="tablist" aria-orientation="vertical">${ICONES.map(([id, nome], i) => `<button role="tab" id="aba-${id}" data-id="${id}" aria-label="${nome}" aria-selected="false" aria-controls="painel" style="--i:${ICONES.length - 1 - i}">${icone(id, 28)}</button>`).join("")}</div>
      <div class="painel" id="painel" role="tabpanel"><span class="bico"></span><div class="folha cortado"></div></div>
    </div></div>
    <button class="fazer cortado" hidden><kbd>E</kbd><span></span></button>
    <div class="atalhos"><button class="cortado" data-abrir="">${icone("menu")}Menu<kbd>M</kbd></button><button class="cortado" data-abrir="falar">${icone("falar")}Falar<kbd>T</kbd></button></div>
  </div>`)
  document.body.append(tela)
  const $ = (s) => tela.querySelector(s), $$ = (s) => [...tela.querySelectorAll(s)]
  const painel = $(".painel"), folha = $(".folha")
  let aberto = false, atual = "eu"

  // ---------------------------------------------------------------- the panels
  const linha = (ic, titulo, sub, attr) => `<button class="linha cortado" ${attr}>${icone(ic)}<span><b>${esc(titulo)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span><span class="ir" style="flex:none">${icone("ir", 16)}</span></button>`
  const atalho = (ic, titulo, id) => linha(ic, titulo, mundo.lugares[id].nome, `data-ir="${id}"`)
  const opcoes = (nome, valores, agora) => `<div class="opcoes" role="group">${valores.map(([v, t]) => `<button class="cortado" data-ajuste="${nome}" data-valor="${v}" aria-pressed="${v === agora}">${t}</button>`).join("")}</div>`
  const doBicho = () => { const { tipo, pelo, tipos, pelos } = mundo.bichos; return tipo ? [tipos.find(([t]) => t === tipo)?.[1], pelos.find(([p]) => p === pelo)?.[1]].filter(Boolean).join(", ") : "Nenhum por enquanto" }
  // a page inside another: which icon it lights, and where "Voltar" goes
  const DENTRO = { bicho: "eu", pessoa: "torcida", dados: "ajustes" }, aba = (id) => DENTRO[id] ?? id
  let quem = null, certeza = false
  const MOTIVOS = ["Ofensa", "Assédio", "Nome ou personagem ofensivo", "Trapaça", "Outro"] // servidor/protocolo.js's, by their place
  const PAINEIS = {
    pessoa: () => [quem.nome, "", `<h3>Bloquear</h3><p class="dica">Vocês dois deixam de se ver e de se ouvir. A pessoa não recebe aviso.</p><div class="frases"><button class="cortado" data-bloquear="1">Bloquear</button></div>
      <h3>Denunciar</h3><p class="dica">A denúncia chega pro Luan, que decide o que fazer.</p><div class="frases motivos">${MOTIVOS.map((m, k) => `<button class="cortado" data-denunciar="${k}">${m}</button>`).join("")}</div>
      ${mundo.conta.dono ? `<h3>Tirar do mundo</h3><div class="frases">${[[1, "Por 1 hora"], [24, "Por 1 dia"], [168, "Por 1 semana"], ["", "Pra sempre"]].map(([h, t]) => `<button class="cortado" data-expulsar="${h}">${t}</button>`).join("")}</div>` : ""}`],
    dados: () => ["Seus dados", "", `<p class="dica">O mundo guarda a sua casa, o seu bichinho, a ilha onde você mora, onde você parou e quem você bloqueou. Seus Σ e o seu personagem são do site e continuam lá.</p>
      <div class="frases um"><button class="cortado perigo" data-apagar="1">${certeza ? "Apagar mesmo, não tem volta" : "Apagar tudo do mundo"}</button></div>`],
    bicho: () => ["Meu bichinho", "", `<h3>Qual</h3><div class="bichos">${mundo.bichos.tipos.map(([t, n]) => `<button class="cortado" data-bicho="${t}" aria-pressed="${t === mundo.bichos.tipo}"><b>${n}</b></button>`).join("")}</div>
      ${mundo.bichos.pelos.length ? `<h3>Cor</h3><div class="cores-bicho">${mundo.bichos.pelos.map(([p, n, k]) => `<button class="cortado" data-pelo="${p}" aria-pressed="${p === mundo.bichos.pelo}"><i style="--c:${k}"></i>${n}</button>`).join("")}</div><p class="dica">Chegue perto dele e aperte E pra fazer carinho.</p>` : ""}`],
    eu: () => [eu.nome, "", `<div class="eu-topo"><img src="${meu.emblema}" alt=""><div><strong>${meu.nome}</strong><div class="barra" style="--p:${parte}"><i></i></div><small><span>${num(eu.sigma)} Σ</span>${meu.ate ? `<span>faltam ${num(meu.ate - eu.sigma)} Σ pra ${meu.proximo}</span>` : ""}</small></div></div>
      ${eu.horas === undefined ? "" : `<div class="tres">${[[eu.horas, "horas assistidas"], [eu.lives, "lives"], [eu.seguidas, "lives seguidas"]].map(([n, t]) => `<div class="cortado"><b>${num(n)}</b><small>${t}</small></div>`).join("")}</div>`}
      <h3>Seu</h3><div class="linhas">${mundo.bichos ? linha("bicho", "Meu bichinho", doBicho(), 'data-painel="bicho"') : ""}${linha("casa", "Minha casa", mundo.lugares[mundo.lugares.casa.ilha ?? "vizinhanca"].nome, 'data-ir="casa"')}${linha("personagem", "Mudar o personagem", "No espelho da sua casa", 'data-ir="casa"')}${atalho("praca", "Como ganhar Σ", "praca")}</div>`],
    mapa: () => ["Mapa", mundo.lugares[mundo.aqui()].nome, `<div class="mapa"><div class="planta cortado" style="--asp:${mundo.planta.w}/${mundo.planta.h};background-image:url(${mundo.planta.url})">${Object.entries(mundo.lugares).map(([id, l]) => { const [x, y] = mundo.planta.em(l.pino ?? l.pos); return `<button class="pino${id === mundo.aqui() ? " aqui" : ""}" tabindex="-1" data-ir="${id}" aria-label="${esc(l.nome)}" style="left:${x}%;top:${y}%">${icone(l.icone, 15)}</button>` }).join("")}</div>
      <div class="linhas">${Object.entries(mundo.lugares).map(([id, l]) => linha(l.icone, l.nome, "", `data-ir="${id}"`)).join("")}</div></div>`],
    torcida: () => { const g = mundo.pessoas(), emCasa = mundo.emCasa(); return ["Torcida", `${g.length + 1} no mundo agora`, `<div class="linhas">${g.sort((a, b) => b.sigma - a.sigma).map((p) => `<div class="linha cortado pessoa"><img src="${R(p.sigma).emblema}" alt=""><span><b>${esc(p.nome)}</b><small>${esc(p.onde)}</small></span><button class="acao cortado" data-acenar="${p.i}" aria-label="Acenar pra ${esc(p.nome)}">${icone("aceno", 16)}<span>Acenar</span></button><button class="acao cortado" data-ate="${p.i}" aria-label="Ir até ${esc(p.nome)}">${icone("ir", 16)}<span>Ir até</span></button>${p.daRede ? `<button class="acao mais cortado" data-pessoa="${p.id}" data-nome="${esc(p.nome)}" aria-label="Bloquear ou denunciar ${esc(p.nome)}"><b aria-hidden="true">···</b></button>` : ""}</div>`).join("")}</div>${mundo.conta.sairam.length ? `<h3>Saíram agora há pouco</h3><div class="linhas">${mundo.conta.sairam.map((p) => `<div class="linha cortado pessoa"><span><b>${esc(p.nome)}</b></span><button class="acao mais cortado" data-pessoa="${p.i}" data-nome="${esc(p.nome)}" aria-label="Bloquear ou denunciar ${esc(p.nome)}"><b aria-hidden="true">···</b></button></div>`).join("")}</div>` : ""}${emCasa.length ? `<h3>Em casa, com a porta aberta</h3><div class="linhas">${emCasa.map((p) => `<div class="linha cortado pessoa">${icone("casa")}<span><b>${esc(p.nome)}</b><small>Recebendo visita</small></span><button class="acao cortado" data-visitar="${p.i}" aria-label="Visitar ${esc(p.nome)}">${icone("ir", 16)}<span>Visitar</span></button></div>`).join("")}</div>` : ""}`] },
    falar: () => ["Falar", "", FRASES.map(([t, f]) => `<h3>${t}</h3><div class="frases">${f.map(([x, g]) => `<button class="cortado" data-frase="${esc(x)}" data-gesto="${g ?? ""}">${esc(x)}</button>`).join("")}</div>`).join("") + `<h3>Gestos</h3><div class="frases">${GESTOS.map(([g, t, ic]) => `<button class="cortado" data-gesto="${g}">${icone(ic, 18)}${t}</button>`).join("")}</div>`],
    live: () => ["Live", "", `<div class="proxima cortado"><small>Próxima live (exemplo)</small><b>Hoje, 21h</b><span>Rocket League com a torcida</span></div><div class="linhas">${atalho("acervo", "Lives gravadas", "cinema")}${atalho("agenda", "Agenda da semana", "torre")}${atalho("jogar", "Minijogos", "fliperama")}${atalho("pix", "Mandar um Pix", "correio")}${atalho("frase", "Mural da torcida", "arvore")}${atalho("obra", "Próximos passos", "obra")}</div>`],
    ajustes: () => ["Ajustes", "", `<div class="ajuste">${icone("som")}<b>Som</b><input type="range" min="0" max="100" value="${Math.round(som.volume() * 100)}" aria-label="Volume"></div>
      <div class="ajuste">${icone("hora")}<b>Hora do dia</b>${opcoes("hora", [["real", "De verdade"], ["dia", "Dia"], ["tarde", "Tarde"], ["noite", "Noite"]], mundo.ajustes.hora)}</div>
      <div class="ajuste">${icone("imagem")}<b>Imagem</b>${opcoes("imagem", [["auto", "Automática"], ["leve", "Leve"], ["media", "Média"], ["alta", "Alta"]], mundo.ajustes.imagem)}</div>
      <div class="ajuste">${icone("torcida")}<b>Nomes sobre as pessoas</b>${opcoes("nomes", [["sim", "Mostrar"], ["nao", "Esconder"]], mundo.ajustes.nomes)}</div>
      <div class="ajuste">${icone("movimento")}<b>Movimento do menu</b>${opcoes("movimento", [["sim", "Normal"], ["nao", "Reduzido"]], mundo.ajustes.movimento)}</div>
      ${mundo.conta.bloqueadas.length ? `<h3>Pessoas bloqueadas</h3><div class="linhas">${mundo.conta.bloqueadas.map((p) => `<div class="linha cortado pessoa"><span><b>${esc(p.nome)}</b></span><button class="acao cortado" data-desbloquear="${esc(p.b)}">Desbloquear</button></div>`).join("")}</div>` : ""}
      ${mundo.conta.entrou ? `<h3>Conta</h3><div class="linhas">${linha("personagem", "Seus dados no mundo", "O que fica guardado, e como apagar", 'data-painel="dados"')}${linha("estacao", "Sair da conta", "Volta pra porta do mundo", 'data-sair="1"')}</div>` : ""}`],
  }
  // where the panel's beak points: the icon picked
  const apontar = () => { const b = $(`#aba-${aba(atual)}`), y = b.offsetTop + b.offsetHeight / 2; painel.style.setProperty("--y", y + "px"); painel.style.setProperty("--yf", y - folha.offsetTop + "px"); painel.style.setProperty("--x", b.offsetLeft + b.offsetWidth / 2 + "px") }
  function mostrar(id, primeira = false) {
    if (id !== "dados") certeza = false
    atual = id
    for (const b of $$(".icones button")) { const s = b.dataset.id === aba(id); b.setAttribute("aria-selected", s); b.tabIndex = s ? 0 : -1 }
    const [titulo, sub, corpo] = PAINEIS[id]()
    folha.innerHTML = `<header>${DENTRO[id] ? `<button class="volta" data-painel="${DENTRO[id]}" aria-label="Voltar">${icone("ir", 18)}</button>` : ""}<h2>${esc(titulo)}</h2><span>${esc(sub)}</span><button class="fechar" aria-label="Fechar o menu">${icone("fechar")}</button></header><div class="corpo">${corpo}</div>`
    painel.setAttribute("aria-labelledby", "aba-" + aba(id))
    apontar()
    painel.classList.remove("abre", "primeira"); void painel.offsetWidth; painel.classList.add("abre"); painel.classList.toggle("primeira", primeira)
  }
  function abrir(id = atual) {
    som.acordar()
    if (aberto) return id !== atual && escolher(id)
    aberto = true; tela.classList.add("aberto"); mostrar(id, true); som.tocar("abrir"); mundo.olharPraMim(true)
    $(`#aba-${aba(id)}`).focus({ preventScroll: true, focusVisible: false })
  }
  function fechar(calado = false) { if (!aberto) return; aberto = false; tela.classList.remove("aberto"); if (!calado) som.tocar("fechar"); document.activeElement?.blur(); mundo.olharPraMim(false) }
  function escolher(id) { if (id === atual) return; som.tocar("icone", ICONES.findIndex(([x]) => x === id)); mostrar(id) }
  const viajar = (fn) => { fechar(true); som.tocar("viajar"); fn() }

  tela.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return
    const d = b.dataset
    if (b.matches(".fazer")) { b.blur(); api.aoFazer?.() }
    else if ("abrir" in d) abrir(d.abrir || atual)
    else if (b.matches(".fechar")) fechar()
    else if (d.id) { escolher(d.id); b.focus() }
    else if (d.ir) viajar(() => mundo.viajar(d.ir))
    else if (d.ate) viajar(() => mundo.irAte(Number(d.ate)))
    else if ("bicho" in d || d.pelo) { som.tocar("escolher"); const q = d.pelo ? `[data-pelo="${d.pelo}"]` : `[data-bicho="${d.bicho}"]`; mundo.bichos.escolher(d.bicho ?? mundo.bichos.tipo, d.pelo); mostrar("bicho"); $(q)?.focus() }
    else if (d.pessoa) { som.tocar("escolher"); quem = { i: Number(d.pessoa), nome: d.nome }; { mostrar("pessoa"); $(".volta")?.focus({ focusVisible: false }) } }
    else if (d.bloquear || d.denunciar || "expulsar" in d) { som.tocar("escolher"); const { i, nome } = quem; fechar(true); if (d.bloquear) mundo.conta.bloquear(i, nome); else if (d.denunciar) mundo.conta.denunciar(i, nome, Number(d.denunciar)); else mundo.conta.expulsar(i, nome, d.expulsar ? Number(d.expulsar) : undefined) }
    else if (d.desbloquear) { som.tocar("escolher"); mundo.conta.desbloquear(d.desbloquear) }
    else if (d.apagar) { if (certeza) { fechar(true); mundo.conta.apagar() } else { certeza = true; mostrar("dados"); $("[data-apagar]").focus() } }
    else if (d.sair) mundo.conta.sair()
    else if (d.painel) { som.tocar("escolher"); mostrar(d.painel); $(DENTRO[d.painel] ? ".volta" : "[data-painel]")?.focus({ focusVisible: false }) }
    else if (d.visitar) viajar(() => mundo.visitar(Number(d.visitar)))
    else if (d.acenar) { som.tocar("escolher"); mundo.acenar(Number(d.acenar)) }
    else if (d.frase || d.gesto) { som.tocar("frase"); mundo.dizer(d.frase ?? "", d.gesto) }
    else if (d.ajuste) { som.tocar("escolher"); for (const x of b.parentElement.children) x.setAttribute("aria-pressed", x === b); mundo.ajustar(d.ajuste, d.valor); tela.classList.toggle("calmo", mundo.ajustes.movimento === "nao") }
  })
  tela.addEventListener("input", (e) => e.target.type === "range" && som.volume(e.target.value / 100))
  let sobre = null
  tela.addEventListener("pointerover", (e) => {
    const b = e.target.closest("#painel button"); if (b === sobre) return
    sobre = b; if (b && e.pointerType === "mouse") som.tocar("passar"); acenderPino(b)
  })
  // a place lit in the list lights on the map, and the other way round
  const acenderPino = (b) => { for (const p of $$(".pino")) p.classList.toggle("sobre", Boolean(b?.dataset.ir) && p.dataset.ir === b.dataset.ir) }
  tela.addEventListener("focusin", (e) => acenderPino(e.target.closest("button")))
  addEventListener("pointermove", (e) => { if (!aberto || e.pointerType !== "mouse") return; tela.style.setProperty("--mx", (e.clientX / innerWidth) * 2 - 1); tela.style.setProperty("--my", (e.clientY / innerHeight) * 2 - 1) })
  addEventListener("resize", () => aberto && apontar())

  // the arrows go to whatever is nearest that way
  function andar(dx, dy) {
    const a = document.activeElement, todos = $$(".corpo button:not(.pino), .corpo input"), r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2
    let melhor = null, nota = Infinity
    for (const o of todos) {
      if (o === a) continue
      const q = o.getBoundingClientRect(), vx = q.left + q.width / 2 - x, vy = q.top + q.height / 2 - y, f = vx * dx + vy * dy
      if (f < 4) continue
      const lado = Math.abs(vx * dy + vy * dx)
      if (dx && lado > q.height) continue // sideways stays on its row
      const n = f + lado * 2.5
      if (n < nota) { nota = n; melhor = o }
    }
    if (!melhor) return false
    melhor.focus({ focusVisible: true }); melhor.scrollIntoView({ block: "nearest" }); som.tocar("passar"); return true
  }
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toLowerCase(), dentro = folha.contains(document.activeElement)
    if (k === "m") { e.preventDefault(); if (!e.repeat) { if (aberto) fechar(); else abrir() } return }
    if (k === "t" && !e.repeat) { e.preventDefault(); return abrir("falar") }
    if (!aberto) return
    if (k === "escape") { e.preventDefault(); if (dentro) { som.tocar("voltar"); $(`#aba-${atual}`).focus({ focusVisible: true }) } else fechar(); return }
    const seta = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[k]
    if (!seta || document.activeElement?.type === "range" && seta[0]) return
    e.preventDefault()
    const deitado = innerWidth <= innerHeight, [ao, entra] = deitado ? [seta[0], seta[1] > 0] : [seta[1], seta[0] > 0]
    if (!dentro) {
      if (entra) { const o = $(".corpo button:not(.pino), .corpo input"); o?.focus({ focusVisible: true }); som.tocar("passar") }
      else if (ao) { const i = (ICONES.findIndex(([x]) => x === atual) + ao + ICONES.length) % ICONES.length; escolher(ICONES[i][0]); $(`#aba-${atual}`).focus({ focusVisible: true }) }
    } else if (!andar(...seta) && (deitado ? seta[1] < 0 : seta[0] < 0)) { som.tocar("voltar"); $(`#aba-${atual}`).focus({ focusVisible: true }) }
  })
  // on a touch screen, a swipe down with the menu closed calls it, as in SAO
  let toque = null
  addEventListener("pointerdown", (e) => { som.acordar(); toque = !aberto && e.pointerType === "touch" && e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null })
  addEventListener("pointerup", (e) => { if (toque && e.timeStamp - toque.t < 500 && toque.y < innerHeight * 0.3 && e.clientY - toque.y > 90 && Math.abs(e.clientX - toque.x) < 70) abrir(); toque = null })

  // ---------------------------------------------------------------- what the world writes over itself
  const nomes = $(".nomes"), etiquetas = new Map(), baloes = new Map()
  let feito = null
  const api = {
    aoFazer: null,
    /** What E does from here, or null. */
    fazer(t, pode) { if (t === feito) return; feito = t; const b = $(".fazer"); b.hidden = !t; b.classList.toggle("so-aviso", !pode); if (t) b.querySelector("span").textContent = t },
    /** Who this is, once the server says so. */
    eu(novo) { Object.assign(eu, novo); contar(); const p = $(".placa"); p.querySelector("img").src = meu.emblema; p.querySelector("b").textContent = eu.nome; p.querySelector(".barra").style.setProperty("--p", parte); if (aberto) mostrar(atual) },
    rever() { if (aberto && ["ajustes", "torcida"].includes(atual)) mostrar(atual) },
    tela, abrir, fechar, escolher, get aberto() { return aberto },
    lugar(nome, hora) { $(".lugar b").textContent = nome; $(".lugar span").textContent = hora },
    chegada(nome, sub) { const c = $(".chegada"); c.classList.remove("vai"); void c.offsetWidth; c.querySelector("b").textContent = nome; c.querySelector("span").textContent = sub; c.classList.add("vai") },
    /** A name over a head, at pixels; `null` takes it away. */
    quantos(t) { const q = $(".lugar small"); q.hidden = !t; q.textContent = t },
    nome(i, p, em) {
      let e = etiquetas.get(i)
      if (!em) { if (e) e.hidden = true; return }
      if (e && e.quem !== p) { e.remove(); e = null } // somebody else has this place now
      if (!e) { e = el(`<div class="nome${p.eu ? " eu" : ""}"><img src="${R(p.sigma).emblema}" alt="">${esc(p.nome)}</div>`); e.quem = p; etiquetas.set(i, e); nomes.append(e) }
      e.hidden = false; e.style.transform = `translate(${em[0].toFixed(1)}px, ${em[1].toFixed(1)}px)`
    },
    /** A line over somebody's head. `e`: Twitch's emotes · `m`: the message, for a moderator to take back. */
    falar(i, texto, { e: emotes = "", m = "", dura = 4.2 } = {}) {
      baloes.get(i)?.e.remove(); baloes.delete(i)
      const e = el(`<div class="balao"><div></div></div>`), d = e.firstChild; encherBalao(d, texto, emotes, { max: 160 }); nomes.append(e)
      baloes.set(i, { e, m, ate: performance.now() + dura * 1000, l: d.offsetWidth, a: d.offsetHeight })
      if (baloes.size > MAX_BALOES + 3) { const [k, b] = baloes.entries().next().value; b.e.remove(); baloes.delete(k) }
    },
    /** Takes lines back: the message `m`, whoever is at `i`, or all of them. */
    calar({ m, i }) { for (const [k, b] of baloes) if (m ? b.m === m : i !== undefined ? k === i : b.m !== "") { b.e.remove(); baloes.delete(k) } },
    balao(i, em) { const b = baloes.get(i); if (!b) return; if (performance.now() > b.ate) { b.e.remove(); baloes.delete(i); return } b.e.hidden = !em; b.em = em },
    /** After everybody's place is known: the oldest line stays over its head and the others make room. */
    separar(topo = 8) {
      const vistos = [...baloes.values()].filter((b) => b.em), caixas = vistos.map((b) => ({ x: Math.max(8, Math.min(innerWidth - b.l - 8, b.em[0] - b.l / 2)), y: b.em[1] - b.a - 12, w: b.l, h: b.a }))
      separarBaloes(caixas, { topo, base: innerHeight - 8, folga: 12 })
      caixas.forEach((c, k) => { const { e, em } = vistos[k]; e.style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px)`; e.style.setProperty("--bico", `${Math.max(14, Math.min(c.w - 14, em[0] - c.x)).toFixed(0)}px`) })
    },
  }
  return api
}
