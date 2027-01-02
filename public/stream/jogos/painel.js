// The games' controls: who plays, which game, start, stop. Drawn beside the screen in `jogos.html?teste` and,
// through the sources' shared storage (`jogos:comando` out, `jogos:cena` in), as the Sala dock's Jogos tab
// (montarAbaJogos), which offers only the games whose scenes are ready (PRONTOS). It only knows what it's handed:
// The players' list (Luan, 2027-01-01: "melhor controle em relação aos jogadores") has whoever is in the game on top, with
// what can be done to each at that moment, then the rest of the room; under it, what was kept of the last game.
// { novo(jogo, [a, b], { conjunto, tema, minutos, vidas }), comecar(), encerrar(), anular() (skips a drawing, worth nothing), sozinho(sim), vincular(de, login), tirar(de) (out of the room), jogador(faz, login, para) (sala.js), baixar(login), perdoar(de), apagar(id, sim), votacao(faz, { jogo, conjunto }) (the vote in the arcade, infra/sala/lobby.mjs), cena(jogo) }; the returned function takes the room's state each time it changes.
const JOGOS = [
  ["quiz", "Quiz"],
  ["jokenpo", "Pedra, papel e tesoura"],
  ["faroeste", "Duelo de faroeste"],
  ["danca", "Batalha de dança"],
  ["desenho", "Desenho"],
  ["bomba", "Bomba de palavras"],
  ["stop", "STOP"],
  ["ultimodepe", "Último de Pé"],
  ["damas", "Damas"],
  ["maldade", "Pista da maldade"],
]
// the whole room plays these: whoever is on /jogar is in, unless they said they'd only watch
const DA_SALA = ["quiz", "desenho", "bomba", "stop", "ultimodepe", "maldade"]
const PRONTOS = ["quiz", "danca", "faroeste", "jokenpo", "desenho", "bomba", "stop", "ultimodepe", "damas", "maldade"]
// these go on to the next round by themselves, unless the box is unticked
const PASSAM = ["quiz", "desenho", "stop"]
const INSCRITOS = { bomba: "Na roda", desenho: "Vão desenhar", stop: "Vão jogar", ultimodepe: "Jogando", maldade: "Nas armadilhas" }
const FASES = { chamada: "Chamando", leitura: "Lendo a pergunta", escolha: "Escolhendo", espera: "Esperando o sinal", sinal: "Valendo", tocando: "Dançando", revelada: "Revelando", placar: "Placar", palavra: "Escolhendo a palavra", desenho: "Desenhando", vez: "Bomba acesa", estouro: "Estourou", letra: "Sorteando a letra", escrevendo: "Escrevendo", parou: "STOP!", correcao: "Votando", pontuada: "Pontos", anda: "Cantando", parada: "Olhando", tiros: "Eliminando", prova: "Próxima prova", recorta: "Recortando", decora: "Decorando o caminho", quebras: "Quem quebrou", pulo: "Pulando", balanco: "Quem sobrou", "damas:vez": "Jogando", "ultimodepe:vez": "Escolhendo o vidro", armando: "Deixando as armadilhas", correndo: "Correndo", passou: "Passou da rodada", acabou: "Mostrando o fim", fim: "Acabou" }
const faseDe = (j) => FASES[`${j.nome}:${j.fase}`] ?? FASES[j.fase]
const CAIU = { batatinha: "na batatinha", biscoito: "no biscoito", vidro: "no vidro" }
const VINCULO = { saiu: "Essa pessoa já saiu da sala.", login: "Esse login da Twitch não é válido.", ocupado: "Esse login já está na sala ou no jogo.", jogando: "Encerra o duelo antes de trocar quem está nele." }
export const nomeDoJogo = (id) => (id === "lobby" ? "Fliperama" : null) ?? JOGOS.find(([k]) => k === id)?.[1] ?? id
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])

export function montarPainelJogos(raiz, { novo, comecar, encerrar, anular = () => {}, sozinho = () => {}, vincular = () => {}, tirar = () => {}, jogador = () => {}, julgar = () => {}, baixar = () => {}, perdoar = () => {}, apagar = () => {}, votacao = () => {}, cena = () => {}, jogos = JOGOS.map(([id]) => id) }) {
  raiz.innerHTML = `
    <div data-votacao hidden>
      <h2>Votação <small data-votos></small></h2>
      <p data-vencedor role="status"></p>
      <button type="button" data-fechar></button>
      <select data-quiz-voto aria-label="Perguntas do quiz na votação"></select>
      <ul class="jg-l" data-opcoes></ul>
    </div>
    <button type="button" data-fliperama hidden>Voltar pro fliperama</button>
    <h2>Jogo</h2>
    <select data-jogo aria-label="Jogo">${JOGOS.filter(([id]) => jogos.includes(id)).map(([id, nome]) => `<option value="${id}">${nome}</option>`).join("")}</select>
    <div data-do-quiz>
      <h2>Perguntas <small><a href="https://muanlartins.com.br/jogar/quiz" target="_blank" rel="noreferrer">editar</a></small></h2>
      <select data-conjunto aria-label="Perguntas"></select>
    </div>
    <div data-do-desenho>
      <h2>Tema</h2>
      <select data-tema aria-label="Tema do desenho"></select>
    </div>
    <div data-das-damas>
      <h2>Tempo de cada um</h2>
      <select data-minutos aria-label="Tempo de cada um">${[1, 2, 3, 5].map((m) => `<option value="${m}"${m === 3 ? " selected" : ""}>${m} ${m === 1 ? "minuto" : "minutos"}, mais 3 s por jogada</option>`).join("")}</select>
    </div>
    <div data-da-maldade>
      <h2>Quem corre</h2>
      <select data-corre aria-label="Quem corre"></select>
      <h2>Vidas</h2>
      <select data-vidas aria-label="Vidas">${[5, 10, 15, 20].map((n) => `<option value="${n}"${n === 10 ? " selected" : ""}>${n} vidas, mais 2 por rodada passada</option>`).join("")}</select>
    </div>
    <label data-passar><input type="checkbox" data-sozinho checked> Passar sozinho pra próxima rodada</label>
    <h2>Quem joga <small data-quantos></small></h2>
    <p data-inscricao></p>
    <div data-dos-dois>
    <select data-a aria-label="Primeiro"></select>
    <select data-b aria-label="Segundo"></select>
    <button type="button" data-sortear>Sortear dois</button>
    <button type="button" data-fila>Os próximos da fila</button>
    <p data-querem></p>
    </div>
    <button type="button" data-chamar>Chamar</button>
    <h2>Agora</h2>
    <p data-agora role="status"></p>
    <div class="botoes"><button type="button" data-comecar>Começar</button><button type="button" data-encerrar>Encerrar</button></div>
    <button type="button" data-anular hidden>Apagar e pular este desenho</button>
    <div data-respostas></div>
    <div data-registro hidden>
      <h2>Registro</h2>
      <p data-registrado role="status"></p>
      <button type="button" data-apagar></button>
    </div>
    <style>
      [data-votacao] > button, [data-votacao] > select { display: block; width: 100%; margin: 0 0 8px; }
      .jg-l { list-style: none; margin: 0 0 8px; padding: 0; }
      .jg-l li { display: grid; gap: 5px; padding: 7px 0; border-top: 1px solid rgb(133 167 255 / 0.3); }
      .jg-l b { overflow-wrap: anywhere; } .jg-l small { font-weight: 400; opacity: 0.85; } .jg-l small.caiu { color: #ffd166; opacity: 1; }
      .jg-l div { display: flex; flex-wrap: wrap; gap: 5px; }
      .jg-l button, .jg-l select { width: auto !important; margin: 0 !important; padding: 5px 9px !important; font-size: 13px !important; }
      .jg-l select { min-width: 0; max-width: 100%; } .jg-l button[aria-pressed="true"] { background: #f4f5f7 !important; color: #001447 !important; }
    </style>
    <div data-gente></div>
    <div data-sem-conta hidden>
      <h2>Sem Twitch</h2>
      <div data-anonimos></div>
      <p data-vinculo role="status"></p>
    </div>
  `
  const $ = (n) => raiz.querySelector(`[data-${n}]`)
  let gente = []
  let querem = []
  let lista = null
  let conjuntos = ""
  let corredores = null
  let temas = ""
  const quiz = () => $("jogo").value === "quiz"
  const conferir = () => {
    $("do-quiz").hidden = !quiz()
    $("do-desenho").hidden = $("jogo").value !== "desenho" || !temas
    $("das-damas").hidden = $("jogo").value !== "damas"
    $("da-maldade").hidden = $("jogo").value !== "maldade"
    const daSala = DA_SALA.includes($("jogo").value)
    $("dos-dois").hidden = daSala
    $("passar").hidden = !PASSAM.includes($("jogo").value)
    $("inscricao").hidden = !daSala || quiz()
    $("chamar").textContent = quiz() ? "Abrir o quiz" : daSala ? "Chamar todo mundo" : "Chamar"
    $("chamar").disabled = quiz() ? !$("conjunto").value : $("jogo").value === "maldade" ? !$("corre").value || gente.length < 2 : daSala ? false : !$("a").value || !$("b").value || $("a").value === $("b").value
  }
  $("jogo").onchange = () => {
    conferir()
    cena($("jogo").value) // with no game on, its scene comes up at once
  }
  $("sozinho").onchange = () => sozinho($("sozinho").checked)
  $("a").onchange = $("b").onchange = conferir
  $("corre").onchange = conferir
  $("sortear").onclick = () => {
    // whoever asked to play goes first; the others only fill what's left
    const tirarUm = (l) => l.splice(Math.floor(Math.random() * l.length), 1)[0]
    const pediram = [...querem]
    const resto = gente.filter((g) => !querem.includes(g))
    for (const n of ["a", "b"]) $(n).value = tirarUm(pediram.length ? pediram : resto) ?? ""
    conferir()
  }
  $("fila").onclick = () => {
    ;[$("a").value, $("b").value] = querem
    conferir()
  }
  $("anular").onclick = anular
  // ---------- the vote for the next game, in the arcade ----------
  let lobby = null
  let votada = ""
  let perguntas = ""
  /** A duel's two: whoever asked to play, then whoever voted for it. */
  const doisPara = (id) => [...new Set([...querem, ...Object.keys(lobby?.votos ?? {}).filter((l) => lobby.votos[l] === id)])].filter((l) => gente.includes(l)).slice(0, 2)
  function chamar(id) {
    const dois = DA_SALA.includes(id) ? [] : doisPara(id)
    if (id === "quiz" ? lobby?.conjunto : DA_SALA.includes(id) || dois.length === 2) return novo(id, dois, id === "quiz" ? { conjunto: lobby.conjunto } : {})
    // what's missing is picked below: the questions, or who plays
    $("jogo").value = id
    conferir()
    ;[$("a").value, $("b").value] = [dois[0] ?? "", ""]
    $(id === "quiz" ? "conjunto" : dois.length ? "b" : "a").focus()
  }
  $("fliperama").onclick = () => cena("lobby")
  $("fechar").onclick = () => votacao(lobby?.fecha || lobby?.vencedor ? "abrir" : "fechar")
  $("quiz-voto").onchange = () => votacao("quiz", { conjunto: $("quiz-voto").value || null })
  $("opcoes").onclick = (ev) => {
    const b = ev.target.closest("button")
    if (!b) return
    const id = b.closest("[data-id]").dataset.id
    if (b.dataset.faz === "chamar") chamar(id)
    else votacao(b.dataset.faz, { jogo: id })
  }
  function mostrarVotacao(e) {
    lobby = e.lobby
    $("votacao").hidden = Boolean(e.jogo) || !lobby
    $("fliperama").hidden = Boolean(e.jogo) || !e.cena || e.cena === "lobby" || Boolean(e.montando)
    if (!lobby) return
    const cs = JSON.stringify([e.conjuntos, lobby.conjunto])
    if (cs !== perguntas) {
      perguntas = cs
      $("quiz-voto").innerHTML = `<option value="">Quiz fora da votação</option>${e.conjuntos.map((c) => `<option value="${esc(c.id)}">Quiz: ${esc(c.titulo)}</option>`).join("")}`
      $("quiz-voto").value = lobby.conjunto ?? ""
    }
    const conta = {}
    for (const j of Object.values(lobby.votos)) conta[j] = (conta[j] ?? 0) + 1
    const total = Object.keys(lobby.votos).length
    const falta = lobby.vencedor && !DA_SALA.includes(lobby.vencedor) && lobby.duelo?.length !== 2
    $("votos").textContent = `${total} de ${e.gente.length}`
    $("vencedor").textContent = lobby.vencedor ? `Deu ${nomeDoJogo(lobby.vencedor)}${lobby.empate ? ", no sorteio do empate" : ""}.${falta ? " Falta gente na fila: escolhe os dois aí embaixo." : ""}` : lobby.fecha ? "Contagem de 15 segundos na tela." : ""
    $("fechar").textContent = lobby.vencedor ? "Votar de novo" : lobby.fecha ? "Parar a contagem" : "Fechar votação"
    $("fechar").disabled = !lobby.fecha && !lobby.vencedor && !total
    const linhas = jogos.filter((id) => id !== "quiz" || lobby.conjunto).map((id) => [id, conta[id] ?? 0, lobby.fora.includes(id) ? "fora" : lobby.ultimo === id ? "ultimo" : ""])
    const chave = JSON.stringify(linhas)
    if (chave === votada) return
    votada = chave
    $("opcoes").innerHTML = linhas
      .map(([id, n, fora]) => `<li data-id="${id}"><span><b>${nomeDoJogo(id)}</b> <small>${fora === "fora" ? "fora da votação" : fora ? "acabou de rolar" : `${n} ${n === 1 ? "voto" : "votos"}`}</small></span><div><button type="button" data-faz="chamar">Chamar agora</button><button type="button" data-faz="${fora ? "poe" : "tira"}">${fora ? "Pôr na votação" : "Tirar da votação"}</button></div></li>`)
      .join("")
  }
  $("chamar").onclick = () => (quiz() ? novo("quiz", [], { conjunto: $("conjunto").value }) : $("jogo").value === "maldade" ? novo("maldade", [$("corre").value], { vidas: Number($("vidas").value) }) : DA_SALA.includes($("jogo").value) ? novo($("jogo").value, [], $("jogo").value === "desenho" ? { tema: $("tema").value } : {}) : novo($("jogo").value, [$("a").value, $("b").value], $("jogo").value === "damas" ? { minutos: Number($("minutos").value) } : {}))
  $("comecar").onclick = comecar
  let anonimos = ""
  $("anonimos").onclick = (ev) => {
    const b = ev.target.closest("button")
    if (!b) return
    const linha = b.closest("[data-de]")
    const campo = linha.querySelector("input")
    if (b.dataset.faz === "tirar") tirar(linha.dataset.de)
    else if (b.dataset.faz === "desfazer") vincular(linha.dataset.de, "")
    else if (campo.value.trim()) vincular(linha.dataset.de, campo.value.trim())
    else campo.focus()
  }
  // (addEventListener: an on… handler that returns false cancels the key)
  $("anonimos").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && ev.target.matches("input")) ev.target.closest("[data-de]").querySelector("button").click()
  })
  // someone coming in doesn't erase the login being typed
  function mostrarAnonimos(lista) {
    $("sem-conta").hidden = !lista.length
    if (JSON.stringify(lista) === anonimos) return
    anonimos = JSON.stringify(lista)
    const linhas = [...$("anonimos").querySelectorAll("[data-de]")]
    const digitado = new Map(linhas.map((l) => [l.dataset.de, l.querySelector("input")?.value ?? ""]))
    const foco = document.activeElement?.closest?.("[data-de]")?.dataset.de
    $("anonimos").innerHTML = lista
      .map(({ nome, login }) => {
        const ligado = !login.endsWith("(anon)")
        const meio = ligado
          ? '<button type="button" data-faz="desfazer">Desfazer</button>'
          : `<input type="text" placeholder="login da Twitch" aria-label="Login da Twitch de ${esc(nome)}" autocomplete="off" spellcheck="false" style="flex:1;min-width:0;padding:8px;font:inherit" /><button type="button" data-faz="vincular">Ligar</button>`
        return `<div data-de="${esc(login)}" style="margin-bottom:10px"><b style="overflow-wrap:anywhere">${esc(ligado ? `${nome} → ${login}` : login)}</b><div style="display:flex;gap:6px;margin-top:4px">${ligado ? meio : meio.replace("<button", '<button style="width:auto"')}<button type="button" data-faz="tirar" style="width:auto">Tirar</button></div></div>`
      })
      .join("")
    for (const l of $("anonimos").querySelectorAll("[data-de]")) {
      const campo = l.querySelector("input")
      if (!campo) continue
      campo.value = digitado.get(l.dataset.de) ?? ""
      if (l.dataset.de === foco) campo.focus()
    }
  }
  $("encerrar").onclick = encerrar
  $("apagar").onclick = () => apagar($("apagar").dataset.id, $("apagar").dataset.sim === "1")

  // ---------- the players ----------
  const BOTAO = { tirar: "Tirar do jogo", vida: "+1 vida", volta: "Voltar com 1 vida", levanta: "Voltar pro jogo", pular: "Passar a vez", por: "Pôr no jogo", corre: "Pôr pra correr", baixar: "Baixar a mão", sala: "Tirar da sala", perdoar: "Deixar voltar" }
  const TROCAR = "Trocar por…"
  let desenhada = ""
  let certeza = null // the "Tirar da sala" that's asking again: { login, ate }
  /** Who's in the game on now: [{ login, estado, faz: [what can be done] }]. */
  function doJogo(j) {
    if (!j || j.fase === "fim") return []
    const chamada = j.fase === "chamada"
    if (j.nome === "bomba")
      return (j.roda ?? []).map(({ login, vidas }) => {
        const dele = j.fase === "vez" && (j.vez === login || j.roda[j.vez]?.login === login)
        return { login, estado: chamada ? "na roda" : vidas <= 0 ? "fora" : `${vidas} ${vidas === 1 ? "vida" : "vidas"}${dele ? ", com a bomba" : ""}`, faz: chamada ? ["tirar"] : vidas <= 0 ? ["volta"] : [...(dele ? ["pular"] : []), ...(vidas < 3 ? ["vida"] : []), "tirar"] }
      })
    if (j.nome === "desenho") return (j.artistas ?? []).map((login) => ({ login, estado: !chamada && j.artista === login ? "desenhando" : "desenha", faz: ["tirar"] }))
    if (j.nome === "quiz") return []
    if (j.nome === "stop") return (j.mesa ?? []).map((login) => ({ login, estado: chamada ? "vai jogar" : "", faz: ["tirar"] }))
    if (j.nome === "maldade") {
      const armando = j.fase === "armando"
      return [
        ...(j.corre ? [{ login: j.corre, estado: chamada ? (j.pronto ? "corre, pronto" : "corre, ainda não confirmou") : `corre, ${j.vidas} ${j.vidas === 1 ? "vida" : "vidas"}`, faz: chamada ? ["tirar"] : [] }] : []),
        ...(j.turma ?? []).map(({ login, mortes, passes }) => ({ login, estado: [armando && (j.faltam?.[login] ? `falta deixar ${j.faltam[login]}` : "já deixou"), mortes ? `pegou ${mortes}` : "", passes ? `${passes} assist.` : ""].filter(Boolean).join(", "), faz: chamada ? ["corre", "tirar"] : ["tirar"] })),
      ]
    }
    if (j.nome === "ultimodepe") return (j.corrida ?? []).map(({ login, numero, fora }) => ({ login, estado: `nº ${String(numero).padStart(2, "0")}${chamada ? "" : fora ? `, caiu ${CAIU[fora.prova]}` : j.vez === login ? ", na vez do pulo" : ", de pé"}`, faz: fora ? ["levanta"] : ["tirar"] }))
    return j.lutadores.map((login, i) => ({ login, estado: !chamada ? "no duelo" : j.prontos?.[i] ? "pronto" : "ainda não confirmou", faz: chamada ? ["trocar"] : [] }))
  }
  function mostrarGente(e) {
    const j = e.jogo
    const dentro = doJogo(j)
    const no = new Set(dentro.map((p) => p.login))
    const entra = ["bomba", "desenho", "stop", "ultimodepe", "maldade"].includes(j?.nome) && j.fase !== "fim"
    const fila = e.querem ?? []
    const resto = [...fila, ...e.gente.filter((g) => !fila.includes(g))].filter((l) => !no.has(l))
    if (certeza && Date.now() > certeza.ate) certeza = null
    const chave = JSON.stringify([dentro, resto, entra, fila, e.tirados, [...no].filter((l) => !e.gente.includes(l)), certeza?.login])
    if (chave === desenhada) return
    desenhada = chave
    const botoes = (login, faz) => faz.map((f) => (f === "trocar" ? `<select data-faz="trocar" aria-label="Trocar ${esc(login)} por"><option value="">${TROCAR}</option>${resto.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join("")}</select>` : `<button type="button" data-faz="${f}">${f === "sala" && certeza?.login === login ? "Tirar mesmo?" : BOTAO[f]}</button>`)).join("")
    const linha = (login, estado, faz, caiu) => `<li data-login="${esc(login)}"><span><b>${esc(login)}</b>${estado ? ` <small>${estado}</small>` : ""}${caiu ? ' <small class="caiu">saiu da página</small>' : ""}</span>${faz.length ? `<div>${botoes(login, faz)}</div>` : ""}</li>`
    $("gente").innerHTML =
      (dentro.length ? `<h2>No jogo <small>${dentro.length}</small></h2><ul class="jg-l">${dentro.map((p) => linha(p.login, p.estado, p.faz, !e.gente.includes(p.login))).join("")}</ul>` : "") +
      (resto.length ? `<h2>Na sala <small>${resto.length}</small></h2><ul class="jg-l">${resto.map((l) => linha(l, fila.includes(l) ? `quer jogar, ${fila.indexOf(l) + 1}º da fila` : "", [...(entra ? ["por"] : []), ...(fila.includes(l) ? ["baixar"] : []), "sala"])).join("")}</ul>` : "") +
      (e.tirados?.length ? `<h2>Fora por hoje</h2><ul class="jg-l">${e.tirados.map((l) => linha(l, "", ["perdoar"])).join("")}</ul>` : "")
  }
  $("gente").onclick = (ev) => {
    const b = ev.target.closest("button")
    if (!b) return
    const login = b.closest("[data-login]").dataset.login
    const faz = b.dataset.faz
    if (faz === "sala") {
      // asks once more: it puts them out for the day
      if (certeza?.login === login) (certeza = null), tirar(login)
      else {
        certeza = { login, ate: Date.now() + 4000 }
        b.textContent = "Tirar mesmo?"
      }
    } else if (faz === "baixar") baixar(login)
    else if (faz === "perdoar") perdoar(login)
    else jogador(faz === "volta" || faz === "levanta" ? "vida" : faz, login)
  }
  $("gente").onchange = (ev) => ev.target.value && jogador("trocar", ev.target.closest("[data-login]").dataset.login, ev.target.value)
  // ---------- STOP's answers: the category up is judged, the ones to come can be hidden in time ----------
  let julgadas = ""
  function mostrarRespostas(j) {
    const ver = j?.nome === "stop" && ["correcao", "pontuada"].includes(j.fase) ? (j.todas ?? []) : []
    const chave = JSON.stringify([ver, j?.cat, j?.fase])
    if (chave === julgadas) return
    julgadas = chave
    const bloco = (l, cat) => {
      if (cat < j.cat || !l.length) return ""
      const agora = cat === j.cat
      return `<h2>${esc(j.categorias[cat])} <small>${agora ? "na tela" : "ainda vem"}</small></h2><ul class="jg-l">${l
        .map((x) => `<li data-cat="${cat}" data-chave="${esc(x.chave)}"><span><b>${esc(x.texto)}</b> <small>${esc(x.donos.join(", "))}${!x.serve ? ", letra errada" : x.contra ? `, ${x.contra} de ${x.precisa} contra` : ""}${x.juiz === true ? ", você aceitou" : x.juiz === false ? ", você recusou" : ""}</small></span>${x.serve && x.ganho === null ? `<div>${agora ? `<button type="button" data-sim="1" aria-pressed="${x.juiz === true}">Vale</button><button type="button" data-sim="0" aria-pressed="${x.juiz === false}">Não vale</button>` : ""}${x.escondida ? "" : '<button type="button" data-esconder>Esconder</button>'}</div>` : ""}</li>`)
        .join("")}</ul>`
    }
    $("respostas").innerHTML = ver.map(bloco).join("")
  }
  $("respostas").onclick = (ev) => {
    const b = ev.target.closest("button")
    if (!b) return
    const { cat, chave } = b.closest("[data-chave]").dataset
    // the same button again gives it back to the room
    julgar(Number(cat), chave, "esconder" in b.dataset ? { esconder: true } : { sim: b.getAttribute("aria-pressed") === "true" ? null : b.dataset.sim === "1" })
  }
  function mostrarRegistro(r) {
    $("registro").hidden = !r
    if (!r) return
    const quem = `${nomeDoJogo(r.jogo)}, ${r.campeao ? `vitória de ${r.campeao}` : r.ninguem ? (r.jogo === "maldade" ? "a torcida venceu" : "ninguém ficou de pé") : "empate"}`
    $("registrado").textContent = r.erro ? `${quem}: não consegui registrar.` : !r.salvo ? `${quem}: registrando…` : r.apagado ? `${quem}: fora do site.` : `${quem}: no museu e nos perfis${r.foto ? ", com a foto" : r.semFoto ? ", sem a foto (ela não subiu)" : ""}.`
    Object.assign($("apagar").dataset, { id: r.id, sim: r.apagado ? "0" : "1" })
    $("apagar").textContent = r.apagado ? "Pôr de volta no site" : "Tirar do site"
    $("apagar").hidden = !r.salvo
  }

  return (e) => {
    const j = e.jogo
    gente = e.gente
    querem = e.querem ?? []
    $("fila").disabled = querem.length < 2
    $("querem").textContent = querem.length ? `Querem jogar: ${querem.map((l, i) => `${i + 1}º ${l}`).join(", ")}` : "Ninguém pediu pra jogar ainda."
    if (lista !== `${gente}|${querem}`) {
      lista = `${gente}|${querem}`
      const ordem = [...querem, ...gente.filter((g) => !querem.includes(g))]
      for (const n of ["a", "b"]) {
        const era = $(n).value
        $(n).innerHTML = `<option value="">–</option>${ordem.map((g) => `<option value="${esc(g)}">${esc(g)}${querem.includes(g) ? " · quer jogar" : ""}</option>`).join("")}`
        $(n).value = gente.includes(era) ? era : ""
      }
    }
    if (corredores !== gente.join()) {
      corredores = gente.join()
      // the channel first: it's him against everyone, until he names a martyr
      const era = $("corre").value
      const ordem = [...gente].sort((a, b) => (b === "muanlartins") - (a === "muanlartins"))
      $("corre").innerHTML = `<option value="">–</option>${ordem.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join("")}`
      $("corre").value = gente.includes(era) ? era : gente.includes("muanlartins") ? "muanlartins" : ""
    }
    const cs = JSON.stringify(e.conjuntos)
    if (cs !== conjuntos) {
      conjuntos = cs
      const era = $("conjunto").value
      $("conjunto").innerHTML = e.conjuntos.map((c) => `<option value="${esc(c.id)}">${esc(c.titulo)} (${c.perguntas})</option>`).join("") || '<option value="">Nenhum ainda</option>'
      if (e.conjuntos.some((c) => c.id === era)) $("conjunto").value = era
    }
    const ts = (e.temas ?? []).join("|")
    if (ts && ts !== temas) {
      temas = ts
      const era = $("tema").value
      $("tema").innerHTML = `<option value="">Misturado</option>${e.temas.map((t) => `<option>${esc(t)}</option>`).join("")}`
      if (e.temas.includes(era)) $("tema").value = era
    }
    mostrarVotacao(e)
    mostrarAnonimos(e.anonimos ?? [])
    mostrarGente(e)
    mostrarRespostas(j)
    mostrarRegistro(e.registro)
    const v = e.vinculo && Date.now() - e.vinculo.em < 8000 ? e.vinculo : null
    $("vinculo").textContent = !v ? "" : v.erro ? VINCULO[v.erro] : v.para ? `${v.de} agora é ${v.para}.` : `${v.de} saiu da sala.`
    $("quantos").textContent = `${gente.length} na sala`
    $("sortear").disabled = gente.length < 2
    conferir()
    const inscritos = j?.turma?.map((p) => p.login) ?? j?.artistas ?? j?.mesa ?? (j?.roda ?? j?.corrida)?.map((p) => p.login) ?? j?.inscritos ?? []
    const vez = j?.artista ?? j?.roda?.[j.vez]?.login ?? j?.vez
    $("inscricao").textContent = j && DA_SALA.includes(j.nome) && j.nome !== "quiz" ? (inscritos.length ? `${INSCRITOS[j.nome]}: ${inscritos.join(", ")}` : "Ninguém na página ainda.") : "Quem está na página já entra."
    const fora = (j?.lutadores ?? []).filter((l) => !gente.includes(l))
    $("agora").textContent = e.recusada
      ? "A chave não foi aceita."
      : !e.ligada
        ? "Ligando na sala…"
        : !j
          ? "Nenhum jogo aberto."
          : `${j.nome === "quiz" ? `${j.titulo}${j.rodada ? `, ${j.rodada} de ${j.total}` : ""}` : DA_SALA.includes(j.nome) ? `${JOGOS.find(([id]) => id === j.nome)[1]}${j.rodada && j.total ? `, ${j.rodada} de ${j.total}` : ""}${j.rodada && j.fase !== "fim" && typeof vez === "string" ? `, vez de ${vez}` : ""}${j.corre ? `, ${j.corre} corre` : ""}` : j.lutadores.join(" × ")} · ${j.fase === "chamada" && e.montando ? "Montando os personagens…" : j.nome === "damas" && j.fase === "vez" ? `Vez de ${j.lutadores[j.vez]}` : faseDe(j)}${j.fase !== "fim" && fora.length ? `. Fora da sala: ${fora.join(", ")}` : ""}`
    if (j?.fase === "chamada" && !DA_SALA.includes(j.nome) && !e.montando) $("agora").textContent += `. ${j.lutadores.map((l, i) => `${l}: ${j.prontos?.[i] ? "pronto" : "ainda não confirmou"}`).join(", ")}`
    const proxima = PASSAM.includes(j?.nome) && j.fase === "placar"
    const semNinguem = j?.fase === "chamada" && DA_SALA.includes(j.nome) && j.nome !== "quiz" && (!inscritos.length || (j.nome === "maldade" && !j.corre))
    $("anular").hidden = !(j?.nome === "desenho" && ["palavra", "desenho"].includes(j.fase))
    const fechar = j?.nome === "maldade" && j.fase === "armando" // (whoever hasn't left theirs gets one placed)
    $("comecar").textContent = proxima ? "Próxima" : fechar ? "Fechar as armadilhas" : "Começar"
    $("comecar").disabled = !(j?.fase === "chamada" || proxima || fechar) || semNinguem || Boolean(e.montando)
    $("encerrar").disabled = !j
  }
}

/** The scene's latest word, if it spoke in the last 5 s (it loads only when it's on the air). */
export function estadoDosJogos() {
  try {
    const e = JSON.parse(localStorage.getItem("jogos:cena") ?? "null")
    return e && Date.now() - e.em < 5000 ? e : null
  } catch {
    return null
  }
}
export const nomeDaFase = (e) => (e.jogo ? faseDe(e.jogo) : `${e.gente.length} na sala`)

export function montarAbaJogos(raiz) {
  const manda = (acao, mais = {}) => localStorage.setItem("jogos:comando", JSON.stringify({ acao, ...mais, em: Date.now() }))
  const fechada = { ligada: false, gente: [], conjuntos: [], jogo: null }
  const mostrar = montarPainelJogos(raiz, {
    jogos: PRONTOS,
    novo: (jogo, lutadores, { conjunto, tema, minutos, vidas } = {}) => manda("novo", { jogo, lutadores, conjunto, tema, minutos, vidas }),
    comecar: () => manda("comecar"),
    encerrar: () => manda("encerrar"),
    anular: () => manda("anular"),
    sozinho: (sim) => manda("sozinho", { sim }),
    vincular: (de, para) => manda("vincular", { de, para }),
    tirar: (de) => manda("tirar", { de }),
    jogador: (faz, login, para) => manda("jogador", { faz, login, para }),
    julgar: (cat, chave, como) => manda("julgar", { cat, chave, como }),
    baixar: (login) => manda("baixar", { login }),
    perdoar: (de) => manda("perdoar", { de }),
    apagar: (id, sim) => manda("apagar", { id, sim }),
    votacao: (faz, mais) => manda("votacao", { faz, ...mais }),
    cena: (jogo) => manda("cena", { jogo }),
  })
  const ver = () => {
    const e = estadoDosJogos()
    mostrar(e ?? fechada)
    if (!e) raiz.querySelector("[data-agora]").textContent = "Entra na cena Jogos pra começar."
    const s = raiz.querySelector("[data-sozinho]")
    if (e && document.activeElement !== s) s.checked = e.auto
  }
  addEventListener("storage", (ev) => ev.key === "jogos:cena" && ver())
  setInterval(ver, 2000)
  ver()
}
