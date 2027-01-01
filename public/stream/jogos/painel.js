// The games' controls: who plays, which game, start, stop. Drawn beside the screen in `jogos.html?teste` and,
// through the sources' shared storage (`jogos:comando` out, `jogos:cena` in), as the Sala dock's Jogos tab
// (montarAbaJogos), which offers only the games whose scenes are ready (PRONTOS). It only knows what it's handed:
// { novo(jogo, [a, b], { conjunto, tema }), comecar(), encerrar(), anular() (skips a drawing, worth nothing), sozinho(sim), vincular(de, login), tirar(de), cena(jogo) }; the returned function takes the room's state each time it changes.
const JOGOS = [
  ["quiz", "Quiz"],
  ["jokenpo", "Pedra, papel e tesoura"],
  ["faroeste", "Duelo de faroeste"],
  ["danca", "Batalha de dança"],
  ["desenho", "Desenho"],
  ["bomba", "Bomba de palavras"],
]
// the whole room plays these: nobody is picked, whoever wants signs up on their phone
const DA_SALA = ["quiz", "desenho", "bomba"]
const PRONTOS = ["quiz", "danca", "faroeste", "jokenpo", "desenho", "bomba"]
const FASES = { chamada: "Chamando", leitura: "Lendo a pergunta", escolha: "Escolhendo", espera: "Esperando o sinal", sinal: "Valendo", tocando: "Dançando", revelada: "Revelando", placar: "Placar", palavra: "Escolhendo a palavra", desenho: "Desenhando", vez: "Bomba acesa", estouro: "Estourou", fim: "Acabou" }
const VINCULO = { saiu: "Essa pessoa já saiu da sala.", login: "Esse login da Twitch não é válido.", ocupado: "Esse login já está na sala ou no jogo.", jogando: "Encerra o duelo antes de trocar quem está nele." }
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])

export function montarPainelJogos(raiz, { novo, comecar, encerrar, anular = () => {}, sozinho = () => {}, vincular = () => {}, tirar = () => {}, cena = () => {}, jogos = JOGOS.map(([id]) => id) }) {
  raiz.innerHTML = `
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
  let temas = ""
  const quiz = () => $("jogo").value === "quiz"
  const conferir = () => {
    $("do-quiz").hidden = !quiz()
    $("do-desenho").hidden = $("jogo").value !== "desenho" || !temas
    const daSala = DA_SALA.includes($("jogo").value)
    $("dos-dois").hidden = daSala
    $("passar").hidden = !["quiz", "desenho"].includes($("jogo").value)
    $("inscricao").hidden = !daSala || quiz()
    $("chamar").textContent = quiz() ? "Abrir o quiz" : daSala ? "Abrir as inscrições" : "Chamar"
    $("chamar").disabled = quiz() ? !$("conjunto").value : daSala ? false : !$("a").value || !$("b").value || $("a").value === $("b").value
  }
  $("jogo").onchange = () => {
    conferir()
    cena($("jogo").value) // with no game on, its scene comes up at once
  }
  $("sozinho").onchange = () => sozinho($("sozinho").checked)
  $("a").onchange = $("b").onchange = conferir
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
  $("chamar").onclick = () => (quiz() ? novo("quiz", [], { conjunto: $("conjunto").value }) : DA_SALA.includes($("jogo").value) ? novo($("jogo").value, [], $("jogo").value === "desenho" ? { tema: $("tema").value } : {}) : novo($("jogo").value, [$("a").value, $("b").value]))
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
    mostrarAnonimos(e.anonimos ?? [])
    const v = e.vinculo && Date.now() - e.vinculo.em < 8000 ? e.vinculo : null
    $("vinculo").textContent = !v ? "" : v.erro ? VINCULO[v.erro] : v.para ? `${v.de} agora é ${v.para}.` : `${v.de} saiu da sala.`
    $("quantos").textContent = `${gente.length} na sala`
    $("sortear").disabled = gente.length < 2
    conferir()
    const inscritos = j?.artistas ?? j?.roda?.map((p) => p.login) ?? j?.inscritos ?? []
    const vez = j?.artista ?? j?.roda?.[j.vez]?.login ?? j?.vez
    $("inscricao").textContent = j && DA_SALA.includes(j.nome) && j.nome !== "quiz" ? (inscritos.length ? `${j.nome === "bomba" ? "Na roda" : "Vão desenhar"}: ${inscritos.join(", ")}` : "Ninguém se inscreveu ainda.") : "Quem quiser entra pelo celular."
    const fora = (j?.lutadores ?? []).filter((l) => !gente.includes(l))
    $("agora").textContent = e.recusada
      ? "A chave não foi aceita."
      : !e.ligada
        ? "Ligando na sala…"
        : !j
          ? "Nenhum jogo aberto."
          : `${j.nome === "quiz" ? `${j.titulo}${j.rodada ? `, ${j.rodada} de ${j.total}` : ""}` : DA_SALA.includes(j.nome) ? `${JOGOS.find(([id]) => id === j.nome)[1]}${j.rodada && j.total ? `, ${j.rodada} de ${j.total}` : ""}${j.rodada && j.fase !== "fim" && typeof vez === "string" ? `, vez de ${vez}` : ""}` : j.lutadores.join(" × ")} · ${j.fase === "chamada" && e.montando ? "Montando os personagens…" : FASES[j.fase]}${j.fase !== "fim" && fora.length ? `. Fora da sala: ${fora.join(", ")}` : ""}`
    if (j?.fase === "chamada" && !DA_SALA.includes(j.nome) && !e.montando) $("agora").textContent += `. ${j.lutadores.map((l, i) => `${l}: ${j.prontos?.[i] ? "pronto" : "ainda não confirmou"}`).join(", ")}`
    const proxima = ["quiz", "desenho"].includes(j?.nome) && j.fase === "placar"
    const semNinguem = j?.fase === "chamada" && DA_SALA.includes(j.nome) && j.nome !== "quiz" && !inscritos.length
    $("anular").hidden = !(j?.nome === "desenho" && ["palavra", "desenho"].includes(j.fase))
    $("comecar").textContent = proxima ? "Próxima" : "Começar"
    $("comecar").disabled = !(j?.fase === "chamada" || proxima) || semNinguem || Boolean(e.montando)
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
export const nomeDaFase = (e) => (e.jogo ? FASES[e.jogo.fase] : `${e.gente.length} na sala`)

export function montarAbaJogos(raiz) {
  const manda = (acao, mais = {}) => localStorage.setItem("jogos:comando", JSON.stringify({ acao, ...mais, em: Date.now() }))
  const fechada = { ligada: false, gente: [], conjuntos: [], jogo: null }
  const mostrar = montarPainelJogos(raiz, {
    jogos: PRONTOS,
    novo: (jogo, lutadores, { conjunto, tema } = {}) => manda("novo", { jogo, lutadores, conjunto, tema }),
    comecar: () => manda("comecar"),
    encerrar: () => manda("encerrar"),
    anular: () => manda("anular"),
    sozinho: (sim) => manda("sozinho", { sim }),
    vincular: (de, para) => manda("vincular", { de, para }),
    tirar: (de) => manda("tirar", { de }),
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
