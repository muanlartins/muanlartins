// The AI commentator on the Campeonato scene (2026-12-30): tells scripts/comentarista/servidor.mjs what happens in the
// match, by the names the chat knows, plays what it says in Galvão's voice through the scene's own sound (so OBS lowers
// it under Luan's voice and he hears it in his headphones), and shows the line with "voz de IA" while it plays.
// The Galvão tab of the "Controle das cenas" dock (galvao-painel.js) sets how much he speaks, and the Partidas dock sends
// the frames. ?comentarista= the service's address,
// Between matches, with this scene on the air, his talk with Luan and the chat plays here too, but never over a screen
// with a voice of its own (`livre`).
// ?comentarista=0 for none, ?comentarista=demo a sample line now and then.

import { confronto, ficha } from "./prejogo/estatisticas.js"

const vezes = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

/** What's known of who's playing, in lines for the model: the round, each one's past here, and against each other. */
export function contextoDoJogo({ titulo, lados, ds = [], ranks = {} }) {
  const linhas = [`[Partida] ${titulo}. Azul: ${lados[0].nome}. Laranja: ${lados[1].nome}.`]
  for (const [n, lado] of lados.entries())
    for (const j of lado.jogadores) {
      const partes = [`${j.nome} (${n ? "laranja" : "azul"}${j.nick && j.nick !== j.nome ? `, no jogo aparece como ${j.nick}` : ""})`]
      if (ranks[j.login]) partes.push(`rank ${ranks[j.login]}`)
      if (j.login && ds.length) {
        const f = ficha(ds, j.login, lados[1 - n].jogadores.map((x) => x.login).filter(Boolean))
        if (f.estreante) partes.push("estreia hoje nas partidas da torcida")
        else {
          partes.push(`${vezes(f.jogos, "jogo", "jogos")} na torcida e ${vezes(f.vitorias, "vitória", "vitórias")}`)
          if (f.titulos.length) partes.push(vezes(f.titulos.length, "título", "títulos"))
          if (f.carrasco) partes.push(`o carrasco é ${f.carrasco.nome}`)
          else if (f.fregues) partes.push(`o freguês é ${f.fregues.nome}`)
          if (f.parceiro) partes.push(`o melhor parceiro é ${f.parceiro.nome}`)
        }
      }
      linhas.push(`- ${partes.join("; ")}.`)
    }
  const [a, b] = lados.map((l) => l.jogadores.map((j) => j.login).filter(Boolean))
  if (a.length && b.length && ds.length) {
    const c = confronto(ds, a, b)
    if (c.jogos) linhas.push(`Já se enfrentaram em ${vezes(c.jogos, "jogo", "jogos")}: ${c.a} do lado azul de hoje, ${c.b} do laranja.`)
  }
  return linhas.join("\n")
}

export function criarComentarista({ endereco, audio, saida, caixa, contexto, resumo, livre = () => true }) {
  let ligado = false
  let fonte = null
  let contando = false
  let vez = 0 // grows when he's told to be quiet
  let fila = Promise.resolve()
  let some = 0
  let tocando = null

  const enviar = (dado) =>
    ligado
      ? fetch(`${endereco}/evento`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ modo: "campeonato", ...dado }), signal: AbortSignal.timeout(4000) })
          .then((r) => (r.status === 200 ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null)

  const texto = caixa.querySelector("p")
  function mostrar(fala) {
    clearTimeout(some)
    texto.textContent = fala.texto
    caixa.dataset.tom = fala.tom ?? ""
    caixa.classList.add("on")
    some = setTimeout(() => caixa.classList.remove("on"), fala.dura * 1000 + 900)
  }
  // One after the other: a line in two phrases comes as two.
  function tocar(fala) {
    const som = fetch(`${endereco}/audio/${fala.id}`)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((b) => b && audio().decodeAudioData(b))
      .catch(() => null)
    const minha = vez
    fila = fila.then(async () => {
      const buffer = await som
      if (!buffer || !ligado || minha !== vez || !livre()) return
      const c = audio()
      const f = c.createBufferSource()
      f.buffer = buffer
      const v = c.createGain()
      v.gain.value = fala.volume ?? 1
      f.connect(v).connect(saida())
      mostrar({ ...fala, dura: buffer.duration })
      tocando = { f, v, c }
      f.start()
      await new Promise((ok) => {
        f.onended = ok
        setTimeout(ok, buffer.duration * 1000 + 400)
      })
      tocando = null
    })
  }

  function calar() {
    vez++
    // Luan started talking: gone in a breath, without the click of a cut
    if (tocando) {
      const { f, v, c } = tocando
      v.gain.setTargetAtTime(0, c.currentTime, 0.03)
      f.stop(c.currentTime + 0.12)
    }
    caixa.classList.remove("on")
  }
  return {
    ligar() {
      if (ligado) return
      ligado = true
      fonte = new EventSource(`${endereco}/falas`)
      fonte.onmessage = ({ data }) => {
        const d = JSON.parse(data)
        if (d.calar) calar()
        else if (d.texto && d.modo === "campeonato") tocar(d)
      }
    },
    /** A match's state, now and then; the service asks for the match itself when it doesn't know it yet. */
    async estado(id, comecando) {
      if (!ligado || !id || contando) return
      const r = await enviar({ tipo: "estado", partida: id, ...resumo(), pode: livre() })
      if (!r?.conte) return
      contando = true
      try {
        await enviar({ tipo: "jogo", partida: id, comecando, ...(await contexto()) })
      } finally {
        contando = false
      }
    },
    enviar,
    mostrar,
  }
}
