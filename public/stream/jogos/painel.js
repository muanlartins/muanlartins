// The games' controls: who plays, which game, start, stop. Drawn beside the screen in `jogos.html?teste` and,
// through the sources' shared storage (`jogos:comando` out, `jogos:cena` in), as the Sala dock's Jogos tab
// (montarAbaJogos), which offers only the games whose scenes are ready (PRONTOS). It only knows what it's handed:
// { novo(jogo, [a, b], { conjunto }), comecar(), encerrar(), sozinho(sim) }; the returned function takes the room's state each time it changes.
const JOGOS = [
  ["quiz", "Quiz"],
  ["jokenpo", "Pedra, papel e tesoura"],
  ["faroeste", "Duelo de faroeste"],
  ["danca", "Batalha de dança"],
]
const PRONTOS = ["quiz", "danca", "faroeste", "jokenpo"]
const FASES = { chamada: "Chamando", leitura: "Lendo a pergunta", escolha: "Escolhendo", espera: "Esperando o sinal", sinal: "Valendo", tocando: "Dançando", revelada: "Revelando", placar: "Placar", fim: "Acabou" }
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])

export function montarPainelJogos(raiz, { novo, comecar, encerrar, sozinho = () => {}, jogos = JOGOS.map(([id]) => id) }) {
  raiz.innerHTML = `
    <h2>Jogo</h2>
    <select data-jogo aria-label="Jogo">${JOGOS.filter(([id]) => jogos.includes(id)).map(([id, nome]) => `<option value="${id}">${nome}</option>`).join("")}</select>
    <div data-do-quiz>
      <h2>Perguntas <small><a href="https://muanlartins.com.br/jogar/quiz" target="_blank" rel="noreferrer">editar</a></small></h2>
      <select data-conjunto aria-label="Perguntas"></select>
      <label><input type="checkbox" data-sozinho checked> Passar sozinho pra próxima</label>
    </div>
    <h2>Quem joga <small data-quantos></small></h2>
    <div data-dos-dois>
    <select data-a aria-label="Primeiro"></select>
    <select data-b aria-label="Segundo"></select>
    <button type="button" data-sortear>Sortear dois</button>
    </div>
    <button type="button" data-chamar>Chamar</button>
    <h2>Agora</h2>
    <p data-agora role="status"></p>
    <div class="botoes"><button type="button" data-comecar>Começar</button><button type="button" data-encerrar>Encerrar</button></div>
  `
  const $ = (n) => raiz.querySelector(`[data-${n}]`)
  let gente = []
  let lista = null
  let conjuntos = ""
  const quiz = () => $("jogo").value === "quiz"
  const conferir = () => {
    $("do-quiz").hidden = !quiz()
    $("dos-dois").hidden = quiz()
    $("chamar").textContent = quiz() ? "Abrir o quiz" : "Chamar"
    $("chamar").disabled = quiz() ? !$("conjunto").value : !$("a").value || !$("b").value || $("a").value === $("b").value
  }
  $("jogo").onchange = conferir
  $("sozinho").onchange = () => sozinho($("sozinho").checked)
  $("a").onchange = $("b").onchange = conferir
  $("sortear").onclick = () => {
    const resto = [...gente]
    for (const n of ["a", "b"]) $(n).value = resto.splice(Math.floor(Math.random() * resto.length), 1)[0] ?? ""
    conferir()
  }
  $("chamar").onclick = () => (quiz() ? novo("quiz", [], { conjunto: $("conjunto").value }) : novo($("jogo").value, [$("a").value, $("b").value]))
  $("comecar").onclick = comecar
  $("encerrar").onclick = encerrar
  return (e) => {
    const j = e.jogo
    gente = e.gente
    if (lista !== gente.join()) {
      lista = gente.join()
      for (const n of ["a", "b"]) {
        const era = $(n).value
        $(n).innerHTML = `<option value="">–</option>${gente.map((g) => `<option>${esc(g)}</option>`).join("")}`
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
    $("quantos").textContent = `${gente.length} na sala`
    $("sortear").disabled = gente.length < 2
    conferir()
    const fora = (j?.lutadores ?? []).filter((l) => !gente.includes(l))
    $("agora").textContent = e.recusada
      ? "A chave não foi aceita."
      : !e.ligada
        ? "Ligando na sala…"
        : !j
          ? "Nenhum jogo aberto."
          : `${j.nome === "quiz" ? `${j.titulo}${j.rodada ? `, ${j.rodada} de ${j.total}` : ""}` : j.lutadores.join(" × ")} · ${j.fase === "chamada" && e.montando ? "Montando os personagens…" : FASES[j.fase]}${j.fase !== "fim" && fora.length ? `. Fora da sala: ${fora.join(", ")}` : ""}`
    const proxima = j?.nome === "quiz" && j.fase === "placar"
    $("comecar").textContent = proxima ? "Próxima" : "Começar"
    $("comecar").disabled = !(j?.fase === "chamada" || proxima) || Boolean(e.montando)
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
    novo: (jogo, lutadores, { conjunto } = {}) => manda("novo", { jogo, lutadores, conjunto }),
    comecar: () => manda("comecar"),
    encerrar: () => manda("encerrar"),
    sozinho: (sim) => manda("sozinho", { sim }),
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
