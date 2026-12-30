// The games' controls: who plays, which game, start, stop. Drawn beside the screen in `jogos.html?teste`; made to go
// into the Sala dock as another tab once the scenes are ready. It only knows what it's handed:
// { novo(jogo, [a, b]), comecar(), encerrar() }; the returned function takes the room's state each time it changes.
const JOGOS = [
  ["jokenpo", "Pedra, papel e tesoura"],
  ["faroeste", "Duelo de faroeste"],
  ["danca", "Batalha de dança"],
]
const FASES = { chamada: "Chamando os dois", escolha: "Escolhendo", espera: "Esperando o sinal", sinal: "Valendo", revelada: "Revelando", placar: "Placar", fim: "Acabou" }
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])

export function montarPainelJogos(raiz, { novo, comecar, encerrar }) {
  raiz.innerHTML = `
    <h2>Jogo</h2>
    <select data-jogo aria-label="Jogo">${JOGOS.map(([id, nome]) => `<option value="${id}">${nome}</option>`).join("")}</select>
    <h2>Quem joga <small data-quantos></small></h2>
    <select data-a aria-label="Primeiro"></select>
    <select data-b aria-label="Segundo"></select>
    <div class="botoes"><button type="button" data-sortear>Sortear dois</button><button type="button" data-chamar>Chamar</button></div>
    <h2>Agora</h2>
    <p data-agora role="status"></p>
    <div class="botoes"><button type="button" data-comecar>Começar</button><button type="button" data-encerrar>Encerrar</button></div>
  `
  const $ = (n) => raiz.querySelector(`[data-${n}]`)
  let gente = []
  let lista = null
  const conferir = () => ($("chamar").disabled = !$("a").value || !$("b").value || $("a").value === $("b").value)
  $("a").onchange = $("b").onchange = conferir
  $("sortear").onclick = () => {
    const resto = [...gente]
    for (const n of ["a", "b"]) $(n).value = resto.splice(Math.floor(Math.random() * resto.length), 1)[0] ?? ""
    conferir()
  }
  $("chamar").onclick = () => novo($("jogo").value, [$("a").value, $("b").value])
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
          : `${j.lutadores.join(" × ")} · ${j.fase === "chamada" && e.montando ? "Montando os personagens…" : FASES[j.fase]}${j.fase !== "fim" && fora.length ? `. Fora da sala: ${fora.join(", ")}` : ""}`
    $("comecar").disabled = j?.fase !== "chamada" || Boolean(e.montando)
    $("encerrar").disabled = !j
  }
}
