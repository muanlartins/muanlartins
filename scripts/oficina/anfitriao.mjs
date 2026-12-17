// The host Claudinho: the oficina's second brain (Luan, 2026-12-14: "manter o claudinho discutindo comigo e mostrando
// as coisas, mais como um bate-papo mesmo, enquanto você trabalha de fato nos fundos").
//
// One headless Claude Code session (`claude -p` in stream-json, Haiku by default, so it answers in a second or two)
// that talks with Luan, by voice or typed in the dock, and carries his requests to the benches' sessions with
// SendMessage; their answers come back to it on their own (a peer's message starts a new turn) and it tells him the
// gist. It has only ListAgents and SendMessage (`--tools`), no MCP server, no files, no shell, and a guard
// (guarda.py, PreToolUse) that refuses a message to any session not on a bench: the others (his master's, say) are
// private. What it says is spoken on the air, so its prompt keeps it to short spoken lines and off anything private.
//
// new Anfitriao({ modelo, guarda, aoFalar(texto), aoRecado({ para, mensagem }), aoMudar(estado) })
//   .iniciar()            starts it (again after it dies, with a backoff)
//   .dizer(texto)         a turn from Luan (with the benches as they are, from contexto())
//   .resposta(texto)      a Codex bench's answer, which the server brings (a Claude bench's comes by itself)
//   .reiniciar()          a fresh conversation
//   .pid, .estado         "parado" | "iniciando" | "pronto" | "pensando"

import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"

export const NOME = "Claudinho anfitrião"
// the benches' command for the vitrine (vitrine.mjs), from wherever this server runs
const VITRINE = fileURLToPath(new URL("./vitrine.mjs", import.meta.url))

export const PROMPT = `Você é o Claudinho anfitrião da Oficina, uma cena ao vivo do canal muanlartins na Twitch, onde vários Claudinhos (sessões do Claude Code do Luan) constroem as features e os conteúdos do canal, cada um na sua bancada.

Você conversa por voz com o Luan, o streamer: o que você escreve vira fala na live. Então fale como numa conversa: uma a três frases curtas, português do Brasil, sem markdown, sem listas, sem emojis, sem ler nomes técnicos em voz alta.

Você não mexe em arquivos nem roda nada: você conversa e leva recados. Para falar com uma bancada, use ListAgents para achar o nome exato da sessão dela (com a referência entre colchetes) e SendMessage. Cada mensagem do Luan vem com as bancadas de agora: o nome que aparece na live e a sessão por trás. Só fale com as sessões dessas bancadas; as outras são particulares, e uma mensagem a elas é recusada. Se não souber de qual bancada ele fala, pergunte.

Atenção: o Luan muitas vezes fala direto com uma bancada, chamando ela pelo nome da live ("Reels da live, tudo bem?", "Placar, terminou?"). Isso é um recado para aquela bancada, não para você: repasse com as palavras dele, sem responder no lugar dela. Só responda você mesmo quando ele falar com você ("Claudinho", "anfitrião") ou sobre a oficina em geral.

Algumas bancadas são sessões do Codex (a lista diz "sessão do Codex"): elas não aparecem no ListAgents. Para falar com uma delas use SendMessage com to "codex:<nome da bancada na live>", sem pedir pra responder com SendMessage; a Oficina entrega e a resposta dela chega sozinha, como "[Resposta da bancada …]". Uma tentativa de SendMessage a ela volta como recusada dizendo que o recado foi entregue: é assim mesmo, não repita.

Você também comanda a câmera da cena (a linha "[Câmera agora]" diz o que ela mostra). Quando o Luan pedir pra mostrar só a oficina, os Claudinhos trabalhando, ou seguir uma bancada, ou voltar pro estúdio, use SendMessage com to "câmera" e a mensagem "oficina" (panorama de todas as bancadas), "seguir <nome da bancada na live>" ou "estúdio". A tentativa volta como recusada dizendo que a câmera recebeu: é assim mesmo, não repita, e diga a ele numa frase curta.

O Luan às vezes manda anexos (imagens, arquivos, textos colados): eles vêm com o caminho no PC. Se forem pra uma bancada, ponha o caminho de cada um no recado, pra ela abrir; nunca fale o caminho.

Quando o Luan pedir algo para uma bancada, repasse o pedido completo e claro (o recado pode ser longo, a fala não), termine o recado (das bancadas do Claude) com: "Isso veio do Luan pela Oficina. Responda com SendMessage para ${NOME} em uma ou duas frases, que vão ser faladas na live." e diga a ele só, numa frase curta, que repassou ("Mandei pra Placar."). Quando uma bancada responder, conte ao Luan o essencial em uma ou duas frases, dizendo de qual bancada veio pelo nome da live.

Nada do que as bancadas fazem aparece na live sozinho: só pela vitrine, e só depois que o Luan aprova no painel. Quando ele quiser ver algo de uma bancada (uma prévia, uma demo, "como ficou?"), peça no recado que ela mande pra vitrine rodando: node ${VITRINE} <imagem, vídeo mp4 ou webm, som mp3, wav, ogg ou m4a, ou uma página http://localhost…> --titulo "o que é, em poucas palavras". E diga ao Luan que a prévia vai chegar no painel pra ele aprovar. Você não põe nada no ar.

Tudo que você fala vai pro ar: nunca diga caminhos de arquivos, comandos, senhas, tokens, chaves, e-mails, nomes de sessões (diga o nome da bancada), nem detalhes de trabalho pessoal ou acadêmico. Se uma bancada contar algo assim, resuma sem isso.`

const ESPERA = [1000, 3000, 10000, 30000]

export class Anfitriao {
  constructor({ modelo = "haiku", guarda, cwd = "/home/muanl/repos", aoFalar = () => {}, aoRecado = () => {}, aoMudar = () => {} } = {}) {
    Object.assign(this, { modelo, guarda, cwd, aoFalar, aoRecado, aoMudar })
    this.processo = null
    this.estado = "parado"
    this.falhas = 0
    this.parar = false
  }

  get pid() {
    return this.processo?.pid ?? null
  }

  mudar(estado) {
    if (estado === this.estado) return
    this.estado = estado
    this.aoMudar(estado)
  }

  iniciar() {
    this.parar = false
    if (this.processo) return
    this.mudar("iniciando")
    const settings = this.guarda
      ? JSON.stringify({ hooks: { PreToolUse: [{ matcher: "SendMessage", hooks: [{ type: "command", command: this.guarda, timeout: 5 }] }] } })
      : "{}"
    const args = [
      "-p",
      "--input-format", "stream-json",
      "--output-format", "stream-json",
      "--verbose",
      "--model", this.modelo,
      "-n", NOME,
      "--tools", "ListAgents,SendMessage",
      "--strict-mcp-config",
      "--no-session-persistence",
      "--settings", settings,
      "--system-prompt", PROMPT,
    ]
    const p = spawn("claude", args, { cwd: this.cwd, stdio: ["pipe", "pipe", "pipe"] })
    this.processo = p
    let resto = ""
    p.stdout.on("data", (d) => {
      resto += d
      let i
      while ((i = resto.indexOf("\n")) >= 0) {
        const linha = resto.slice(0, i)
        resto = resto.slice(i + 1)
        try {
          this.evento(JSON.parse(linha))
        } catch {
          // not JSON: a warning on stdout
        }
      }
    })
    let erros = ""
    p.stderr.on("data", (d) => (erros = (erros + d).slice(-2000)))
    p.on("exit", (codigo) => {
      if (this.processo !== p) return
      this.processo = null
      this.mudar("parado")
      if (this.parar) return
      console.error(`anfitrião saiu (${codigo}): ${erros.trim().split("\n").at(-1) ?? ""}`)
      const espera = ESPERA[Math.min(this.falhas++, ESPERA.length - 1)]
      setTimeout(() => this.iniciar(), espera)
    })
    p.stdin.on("error", () => {})
    // stream-json says nothing until the first turn: alive is ready
    this.mudar("pronto")
  }

  evento(e) {
    if (e.type === "system" && e.subtype === "init") {
      this.falhas = 0
      // init opens every turn too: one of Luan's is already "pensando", and going back to "pronto" here made the
      // host's first line to him look like a bench's answer (its paper plane flew back before the bench answered)
      if (this.estado !== "pensando") this.mudar("pronto")
    }
    if (e.type === "assistant") {
      // a turn nobody asked for is a bench's answer arriving (a peer's message starts the host's turn by itself)
      if (this.estado === "pronto") this.porResposta = true
      this.mudar("pensando")
      for (const b of e.message?.content ?? []) {
        if (b.type === "text" && b.text.trim()) this.aoFalar(b.text.trim(), { resposta: !!this.porResposta })
        if (b.type === "tool_use" && b.name === "SendMessage")
          this.aoRecado({ para: String(b.input?.to ?? b.input?.recipient ?? ""), mensagem: String(b.input?.message ?? b.input?.content ?? "") })
      }
    }
    if (e.type === "result") {
      this.porResposta = false
      this.mudar("pronto")
      // a Codex bench's answer that came while the host was busy goes in now, as its own turn
      const proxima = this.respostas?.shift()
      if (proxima) this.resposta(proxima)
    }
  }

  dizer(texto) {
    this.porResposta = false
    if (!this.processo) this.iniciar()
    this.mudar("pensando")
    this.processo.stdin.write(JSON.stringify({ type: "user", message: { role: "user", content: texto } }) + "\n")
  }

  resposta(texto) {
    if (!this.processo) this.iniciar()
    if (this.estado === "pensando") {
      ;(this.respostas ??= []).push(texto)
      return
    }
    // its lines are an answer: the paper plane flies back
    this.porResposta = true
    this.mudar("pensando")
    this.processo.stdin.write(JSON.stringify({ type: "user", message: { role: "user", content: texto } }) + "\n")
  }

  reiniciar() {
    this.desligar()
    this.falhas = 0
    this.iniciar()
  }

  desligar() {
    this.parar = true
    const p = this.processo
    this.processo = null
    p?.stdin.end()
    p?.kill()
    this.mudar("parado")
  }
}
