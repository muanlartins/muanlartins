import { criarAcerto } from "@/public/stream/jogos/acerto.js"

/**
 * The live's games from the viewer's side (/jogar): one WebSocket to the room (infra/sala), kept open and reopened by
 * itself. What each message means is in infra/sala/sala.mjs; the rules, in motor.mjs.
 */

/** The room's address (infra/sala.yml, output SalaApiUrl). Empty, the page says "em breve". */
export const SALA_API = process.env.NEXT_PUBLIC_SALA_API ?? "wss://nduy1wgjac.execute-api.us-east-1.amazonaws.com/live"

export type Option = "pedra" | "papel" | "tesoura"
export type Phase = "chamada" | "leitura" | "escolha" | "palavra" | "desenho" | "letra" | "escrevendo" | "parou" | "correcao" | "pontuada" | "anda" | "parada" | "tiros" | "prova" | "recorta" | "quebras" | "decora" | "pulo" | "balanco" | "armando" | "correndo" | "passou" | "acabou" | "vez" | "estouro" | "tocando" | "espera" | "sinal" | "revelada" | "placar" | "fim"

export interface Result {
  /** Which of the two won the round; null is a tie. */
  vencedor: 0 | 1 | null
  escolhas?: [Option, Option]
  sorteadas?: [boolean, boolean]
  tempos?: [Shot, Shot]
  votos?: [number, number]
  /** The dance: each one's score (public/stream/jogos/danca/notas.js, `somar`), and who the crowd liked best. */
  placar?: [DanceScore, DanceScore]
  favorito?: 0 | 1 | null
}
export interface DanceScore {
  pontos: number
  combo: number
  maior: number
  perfeito: number
  bom: number
  errou: number
  notas: number
}
/** The dance's notes tapped: { [note]: [ms off, how much of it was held] }, and up to which note it's decided. */
export interface DanceTaps {
  ate: number
  toques: Record<number, [number, number]>
}
/** Milliseconds, "queimou" (before the signal) or null (never shot). */
export type Shot = number | "queimou" | null

/** A game for two (the quiz is QuizGame). */
export interface Duel {
  id: string
  nome: "jokenpo" | "faroeste" | "danca"
  tipo: "segredo" | "reflexo" | "ritmo"
  lutadores: [string, string]
  ate: number
  pontos: [number, number]
  rodada: number
  fase: Phase
  /** 0 or 1 when you're one of the two, −1 in the crowd. */
  eu: -1 | 0 | 1
  minha: Option | Shot | 0 | 1 | DanceTaps
  resultado: Result | null
  /** While they're called: which of the two said they're there. */
  prontos: boolean[]
  /** The dance's song. */
  musica?: string
  /** When the round closes, on this device's clock (performance.now()). */
  fecha: number | null
}

export interface QuizGame {
  id: string
  nome: "quiz"
  tipo: "quiz"
  titulo: string
  total: number
  rodada: number
  fase: Phase
  pergunta: { tipo: "opcoes" | "vf" | "numero"; texto: string; tempo: number; opcoes?: string[]; dobro?: true } | null
  /** The option picked, or the number sent. */
  minha: number | null
  pontos: number
  /** Only once the live has shown it. `acertou` null: no answer. */
  resultado: { certa: number; acertou: boolean | null; ganho: number; lugar: number | null; gente: number; seq: number; certas: number } | null
  fecha: number | null
}

/** The bomb (infra/sala/bomba.mjs): the ring, and whose turn it is. */
export interface BombGame {
  id: string
  nome: "bomba"
  tipo: "bomba"
  roda: { login: string; vidas: number; letras: string; palavras: number; maior: string }[]
  vez: number
  rodada: number
  fase: Phase
  silaba: { s: string; texto: string } | null
  ultima: { login: string; palavra: string; s: string; bonus: boolean } | null
  resultado: { login: string; vidas: number; silaba: { s: string; texto: string }; exemplo: string } | null
  podio: string[] | null
  /** Your place in the ring, −1 out of it. */
  eu: number
  /** When this turn ends, on performance.now()'s clock, and how long it had (ms). */
  fecha: number | null
  prazo: number | null
}

/** The drawing (infra/sala/desenho.mjs). `palavra` is null until you may know it. */
export interface DrawGame {
  id: string
  nome: "desenho"
  tipo: "desenho"
  artistas: string[]
  artista: string | null
  souArtista: boolean
  total: number
  rodada: number
  fase: Phase
  opcoes?: { tema: string; texto: string }[]
  mascara: string | null
  tema: string | null
  /** The theme picked for the whole game, null for a mix. */
  escolhido: string | null
  /** How long this phase has, and how much of it the latest hit took (ms). */
  prazo: number | null
  corte: number
  palavra: string | null
  acertaram: string[]
  ganho: number | null
  resultado: { palavra: string; ganhos: Record<string, number>; anulada: boolean } | null
  ranking: { login: string; pontos: number; lugar: number }[]
  fecha: number | null
}
/** An answer of STOP's with who gave it, and how many want it out. */
export interface StopItem {
  chave: string
  texto: string
  donos: string[]
  /** It starts with the letter. */
  serve: boolean
  contra: number
  precisa: number
  /** The stream's word, when it gave one. */
  juiz: boolean | null
  vale: boolean
  ganho: number | null
  votei: boolean
}
/** STOP (infra/sala/stop.mjs). The letter and the categories are null and empty while the live draws them. */
export interface StopGame {
  id: string
  nome: "stop"
  tipo: "stop"
  mesa: string[]
  /** Whether you're playing. */
  jogo: boolean
  total: number
  rodada: number
  fase: Phase
  letra: string | null
  categorias: string[]
  /** Who shouted. */
  parou: string | null
  cat: number
  minhas: string[] | null
  itens: StopItem[]
  /** What each made in this round so far. */
  ganhos: Record<string, number>
  ranking: { login: string; pontos: number; lugar: number }[]
  prazo: number | null
  fecha: number | null
}
export type Trial = "batatinha" | "biscoito" | "vidro"
export type Shape = "estrela" | "coracao" | "gato" | "raio"
/** Último de Pé (infra/sala/ultimodepe.mjs): three trials in a row. `andou` and `pista` are ms of walking. */
export interface UltimoDePeGame {
  id: string
  nome: "ultimodepe"
  tipo: "ultimodepe"
  prova: Trial | null
  provas: Trial[]
  /** `fora`: the trial they fell in. `chegou`: across the batatinha's line. */
  corrida: { login: string; numero: number; andou: number; fora: { prova: Trial } | null; chegou: boolean }[]
  eu: number
  minha: { andou: number; mexeu: boolean; corte: number; trincas: number; quebrou: boolean; pronto: boolean } | null
  /** The batatinha's song, of `cantos`. */
  musica: number
  cantos: number
  rodada: number
  fase: Phase
  pista: number
  graca: number
  /** The song: when each syllable falls, in ms; she turns on the last. */
  canto: { jeito: string; tempos: number[]; dura: number } | null
  resultado: { fora?: string[]; chegaram?: string[]; tarde?: string[]; login?: string; lado?: 0 | 1; empurrao?: "torcida" | "sorte" | null } | null
  /** Who fell and came back, for the next trial to have two. */
  voltaram: string[]
  /** Your biscuit, and how many cracks break it. */
  forma: Shape | null
  trincas: number
  /** The bridge: how many rows, and what is known of those already tried. */
  ponte: { filas: number; feitas: { login: string; lado: 0 | 1; caiu: boolean }[]; ordem: string[] } | null
  /** The way across the bridge, while it lights up (ms before, a row, after), for who is still standing. */
  luzes: { antes: number; fila: number; depois: number; certo: (0 | 1)[] } | null
  /** Who's about to jump; the votes for each side, only theirs to see; and yours. */
  vez: string | null
  votos: [number, number] | null
  voto: 0 | 1 | null
  podio: string[] | null
  resto: string[] | null
  fecha: number | null
}
/** Draughts (infra/sala/damas.mjs): the board as public/stream/jogos/damas/regras.js reads it. */
export interface DraughtsGame {
  id: string
  nome: "damas"
  tipo: "damas"
  lutadores: [string, string]
  pontos: [number, number]
  rodada: number
  fase: Phase
  /** 0 or 1 when you're one of the two, −1 in the crowd. */
  eu: -1 | 0 | 1
  /** Who you root for, from the crowd. */
  minha: 0 | 1 | null
  prontos: boolean[]
  casas: string
  vez: 0 | 1
  /** How many moves were played: a move says which it is. */
  n: number
  /** What each has left (ms), as of when this turn began. */
  bancos: [number, number]
  ultimo: { lado: 0 | 1; caminho: number[]; presas: number[]; coroou: boolean } | null
  /** Only once the live has shown it. */
  resultado: { vencedor: 0 | 1 | null; motivo: "pecas" | "preso" | "desistiu" | "tempo" | "repetiu" | "lances" } | null
  /** When whoever's turn it is runs out of time, on performance.now()'s clock. */
  fecha: number | null
}
export type TrapKind = "espinho" | "falso" | "mola" | "martelo" | "serra" | "canhao"
export interface Trap {
  lugar: string
  tipo: TrapKind
  dono: string
  sala: number
  x: number
  y: number
  lado: number
  rodada: number
}
/** The Pista da maldade (infra/sala/maldade.mjs): one runs, each of the others leaves traps before every round. */
export interface TrapRunGame {
  id: string
  nome: "maldade"
  tipo: "maldade"
  /** Who runs, and whether it's you. */
  corre: string | null
  corro: boolean
  pronto: boolean
  turma: { login: string; mortes: number; passes: number; postas: number }[]
  /** Your place among the others, −1 out of them. */
  eu: number
  /** The rooms of this game's track (public/stream/jogos/maldade/regras.js, `montar`), null before it starts. */
  roteiro: string[] | null
  armadilhas: Trap[]
  rodada: number
  total: number
  fase: Phase
  /** Who still has traps to leave in this round, and how many. */
  faltam: Record<string, number>
  vidas: number
  vida: number
  resta: number
  tempo: number
  sala: number
  /** Only once the live has shown it. */
  venceu: boolean | null
  podio: { login: string; lugar: number | null; mortes?: number; passes?: number; passou?: number }[] | null
  fecha: number | null
}
export type Game = TrapRunGame | Duel | QuizGame | BombGame | DrawGame | StopGame | UltimoDePeGame | DraughtsGame
export type GameName = Game["nome"]

/** What whoever holds the bomb is typing, or the word that didn't count (`erro`). */
export interface Typing {
  rodada: number
  login: string
  texto: string
  erro?: "silaba" | "usada" | "palavra"
}
export interface Guess {
  id: number
  login: string
  texto: string
  perto?: boolean
}
/** A batch of the artist's strokes: public/stream/jogos/desenho/tracos.js has its shape. */
export type Stroke = { i: number; n?: number; c?: number; e?: number; p?: number[]; b?: number[]; d?: 1; l?: 1 }

/** A set of questions as its owner edits it (infra/sala/quiz.mjs has the rules). */
export interface QuizQuestion {
  tipo: "opcoes" | "vf" | "numero"
  texto: string
  opcoes?: string[]
  certa: number | null
  tempo: number
  imagem?: string
  quem?: string
}
export interface QuizSet {
  id: string
  titulo: string
  perguntas: QuizQuestion[]
}

/** The vote for the next game, with none on (infra/sala/lobby.mjs). */
export interface Vote {
  vez: number
  opcoes: GameName[]
  /** Just played: it sits this vote out. */
  descansa: GameName | null
  conta: Partial<Record<GameName, number>>
  meu: GameName | null
  /** When it closes, once the live is counting down, on performance.now()'s clock. */
  fecha: number | null
  /** It's over: the live is showing who won. */
  fechou: boolean
}

export interface RoomState {
  link: "ligando" | "ligada" | "caiu" | "sem-login"
  /** Why someone with only a name was turned away ("sem-login" too). */
  recusa: "nome" | "tirado" | "lotada" | null
  login: string | null
  /** Whether the live has the games' screen open. */
  aberta: boolean
  /** Everyone in the room, and who asked to play, the first to ask first. */
  gente: string[]
  querem: string[]
  /** Whether you asked to play and are still waiting. */
  quero: boolean
  /** Whether you said you'd only watch: the room's games leave you out. */
  assiste: boolean
  jogo: Game | null
  votacao: Vote | null
  digita: Typing | null
  /** The drawing's wrong guesses, the latest last. */
  palpites: Guess[]
  /** The Pista da maldade: where the runner is ([x, y, seconds left]), a few times a second; and the last trap the room refused. */
  onde: [number, number, number] | null
  negada: { codigo: "ocupado" | "caminho"; n: number } | null
  /** The quiz's sets, only for the channel's account and once asked for (`edit`). */
  conjuntos: QuizSet[] | null
  /** The last save: the set's id, or what was missing in it. */
  salvo: { id: string } | { erro: string; pergunta?: number } | null
}

const INICIO: RoomState = { link: "ligando", recusa: null, login: null, aberta: false, gente: [], querem: [], quero: false, assiste: false, jogo: null, votacao: null, digita: null, palpites: [], onde: null, negada: null, conjuntos: null, salvo: null }
const ASSISTE = "jogar:assiste"
const PING = 4 * 60_000 // API Gateway drops a socket quiet for 10 minutes

export type Answer = { valor: Option | number; tempo?: number } | { valor: string; palpite?: true } | { tempo: number } | { antes: true } | { respostas: string[]; stop?: true } | { cat: number; contra: string; sim: boolean } | { andou: number; quando?: number; mexeu?: true } | { mexeu: true } | { corte: number; trincas: number; quebrou?: true } | { lado: 0 | 1 } | { pronto: boolean } | DanceTaps | { caminho: number[]; n: number } | { desiste: true } | { lugar: string; tipo: TrapKind; lado: 1 | -1 } | RunReport
/** How a life of the runner's ended: infra/sala/maldade.mjs, `correr`. */
export type RunReport = { vida: number; resta: number; sala: number } & ({ morte: { dono: string | null; ajuda: string | null } } | { chegou: true } | { tempo: true })

/** Someone who plays with only a name: `aparelho`, made on their device, is what makes them the same person next time. */
export interface Guest {
  nome: string
  aparelho: string
}

/** A connection to the room, with a Twitch token or a name: `subscribe` and `get` for useSyncExternalStore, `answer` and `close`. */
export function openRoom(quem: string | Guest, url = SALA_API) {
  // (kept for the visit: a page that's loaded again still only watches)
  let assiste = sessionStorage.getItem(ASSISTE) === "1"
  let state = { ...INICIO, assiste }
  let socket: WebSocket | null = null
  let tries = 0
  let closed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const listeners = new Set<() => void>()
  const set = (next: Partial<RoomState>) => {
    state = { ...state, ...next }
    listeners.forEach((l) => l())
  }

  // the drawing's strokes stay out of the state: they come many times a second, and only its canvas wants them
  let desenho: { vez: string; lotes: Stroke[] } = { vez: "", lotes: [] }
  const telas = new Set<(l: Stroke[] | Stroke) => void>()
  let palpite = 0
  const tomates = new Set<(login: string, x: number) => void>()
  // your vote, sent again on a new connection while it's the same vote
  let voto: { jogo: GameName; vez: number } | null = null
  let votei = false

  let jogoId: string | null = null
  // since when you've been asking to play: a new connection asks again, from the same place in the line
  let desde: number | null = null
  let levantada = false // whether the room has it up, on this connection
  const pedir = () => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t: "quero", sim: desde !== null, ...(desde !== null && { ha: Date.now() - desde }) }))
  }

  function connect() {
    clearTimeout(timer)
    if (closed) return
    const s = (socket = new WebSocket(url))
    const ping = setInterval(() => s.readyState === WebSocket.OPEN && s.send('{"t":"ping"}'), PING)
    const acerto = criarAcerto((texto: string) => s.readyState === WebSocket.OPEN && s.send(texto))
    s.onopen = () => {
      s.send(JSON.stringify({ t: "entrar", ...(typeof quem === "string" ? { token: quem } : quem), celular: matchMedia("(pointer: coarse)").matches, assiste }))
      acerto.pedir()
    }
    s.onmessage = (e) => {
      const m = JSON.parse(e.data)
      if (m.t === "voce") {
        tries = 0
        levantada = false
        votei = false
        set({ link: "ligada", login: m.login })
        if (desde !== null) pedir()
      } else if (m.t === "sala") {
        // the stream lowered this hand: it mustn't go up again by itself
        const naFila = state.login !== null && m.querem.includes(state.login)
        if (levantada && !naFila) desde = null
        levantada = naFila
        set({ gente: m.gente, querem: m.querem, quero: desde !== null })
      } else if (m.t === "jogo") {
        const { falta, fechaEm, ...jogo } = m.jogo ?? {}
        if (m.jogo && m.jogo.id !== jogoId) acerto.pedir()
        jogoId = m.jogo?.id ?? null
        if (state.login && [jogo.corre, ...(jogo.turma ?? []).map((p: { login: string }) => p.login), ...(jogo.lutadores ?? []), ...(jogo.artistas ?? []), ...(jogo.mesa ?? []), ...(jogo.corrida ?? []).map((p: { login: string }) => p.login), ...(jogo.roda ?? []).map((p: { login: string }) => p.login)].includes(state.login)) desde = null
        const vez = `${m.jogo?.id}:${m.jogo?.rodada}`
        if (vez !== desenho.vez) {
          desenho = { vez, lotes: [] }
          telas.forEach((f) => f([]))
          set({ palpites: [], onde: null, negada: null })
        }
        set({ aberta: m.aberta, quero: desde !== null, jogo: m.jogo ? { ...jogo, fecha: acerto.fecha({ fechaEm, falta }) } : null })
      } else if (m.t === "onde") {
        set({ onde: m.onde })
      } else if (m.t === "tomate") {
        tomates.forEach((f) => f(m.login, m.x))
      } else if (m.t === "lobby") {
        set({ votacao: { vez: m.vez, opcoes: m.opcoes, descansa: m.descansa, conta: m.conta, meu: m.meu, fechou: m.fechou, fecha: acerto.fecha(m) } })
        if (voto?.vez === m.vez && !m.meu && !votei && !m.fechou && m.opcoes.includes(voto!.jogo)) s.send(JSON.stringify({ t: "voto", ...voto }))
        votei = true
      } else if (m.t === "pong") {
        acerto.pong(m)
      } else if (m.t === "digita") {
        set({ digita: { rodada: m.rodada, login: m.login, texto: m.texto, erro: m.erro } })
      } else if (m.t === "palpite") {
        set({ palpites: [...state.palpites, { id: ++palpite, login: m.login, texto: m.texto, perto: m.perto }].slice(-30) })
      } else if (m.t === "tracos") {
        desenho = { vez: `${m.jogo}:${m.rodada}`, lotes: m.lotes }
        telas.forEach((f) => f(m.lotes))
      } else if (m.t === "traco" && desenho.vez === `${m.jogo}:${m.rodada}`) {
        desenho.lotes.push(m.lote)
        telas.forEach((f) => f(m.lote))
      } else if (m.t === "conjuntos") {
        set({ conjuntos: m.lista, ...(m.salvo && { salvo: { id: m.salvo } }) })
      } else if (m.t === "erro" && m.codigo === "conjunto") {
        set({ salvo: { erro: m.erro, pergunta: m.pergunta } })
      } else if (m.t === "erro" && ["ocupado", "caminho"].includes(m.codigo) && state.jogo?.tipo === "maldade") {
        set({ negada: { codigo: m.codigo, n: (state.negada?.n ?? 0) + 1 } })
      } else if (m.t === "erro" && ["token", "nome", "tirado", "lotada"].includes(m.codigo)) {
        closed = true
        set({ link: "sem-login", recusa: m.codigo === "token" ? null : m.codigo })
        s.close()
      } else if (m.t === "erro" && m.codigo === "fora") s.close()
    }
    s.onclose = () => {
      clearInterval(ping)
      acerto.parar()
      if (closed || s !== socket) return
      set({ link: "caiu" })
      timer = setTimeout(connect, Math.min(8000, 500 * 2 ** tries++) + Math.random() * 300)
    }
  }
  // A phone coming back from its lock screen: the socket is likely dead, and the game may be on.
  const back = () => {
    if (document.visibilityState !== "visible" || closed) return
    if (socket?.readyState !== WebSocket.OPEN && socket?.readyState !== WebSocket.CONNECTING) {
      tries = 0
      connect()
    }
  }
  document.addEventListener("visibilitychange", back)
  connect()

  return {
    subscribe(l: () => void) {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    get: () => state,
    answer(a: Answer) {
      if (!state.jogo || socket?.readyState !== WebSocket.OPEN) return false
      socket.send(JSON.stringify({ t: "resposta", jogo: state.jogo.id, rodada: state.jogo.rodada, ...a }))
      return true
    },
    /** The drawing on now: `f` gets all of it at once (an array), then each batch as it comes. */
    drawing(f: (l: Stroke[] | Stroke) => void) {
      telas.add(f)
      f([...desenho.lotes])
      return () => void telas.delete(f)
    },
    /** The artist's own: kept here too, for the canvas that comes back. */
    stroke(lote: Stroke) {
      if (!state.jogo || socket?.readyState !== WebSocket.OPEN) return false
      desenho.lotes.push(lote)
      socket.send(JSON.stringify({ t: "traco", jogo: state.jogo.id, rodada: state.jogo.rodada, lote }))
      return true
    },
    /** The letters so far of whoever holds the bomb. */
    typing(texto: string) {
      if (state.jogo && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t: "digita", jogo: state.jogo.id, rodada: state.jogo.rodada, texto }))
    },
    /** Último de Pé: the finger went down or up, for the live to walk your character; on the biscuit, where along the shape it is and how much is cut. */
    step(anda: boolean, biscoito?: { onde: number; corte: number }) {
      if (state.jogo && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t: "passo", jogo: state.jogo.id, rodada: state.jogo.rodada, anda, ...biscoito }))
    },
    /** The Pista da maldade. The runner's tape and where they are; a tomato thrown at the track's `x`; each one thrown, for the runner. */
    run(lote: unknown, onde?: number[]) {
      if (state.jogo && socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t: "corre", jogo: state.jogo.id, rodada: state.jogo.rodada, lote, onde }))
    },
    throwAt(x: number) {
      if (!state.jogo || socket?.readyState !== WebSocket.OPEN) return false
      socket.send(JSON.stringify({ t: "tomate", jogo: state.jogo.id, rodada: state.jogo.rodada, x }))
      return true
    },
    tomatoes(f: (login: string, x: number) => void) {
      tomates.add(f)
      return () => void tomates.delete(f)
    },
    /** Only to watch (true), or to play: out of the game being called or into it, and the same for the next ones. */
    watch(sim: boolean) {
      assiste = sim
      sessionStorage.setItem(ASSISTE, sim ? "1" : "0")
      set({ assiste })
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ t: "assisto", sim }))
    },
    /** Votes for the next game; another one changes it. */
    vote(jogo: GameName) {
      const v = state.votacao
      if (!v || v.fechou || v.meu === jogo || socket?.readyState !== WebSocket.OPEN) return
      voto = { jogo, vez: v.vez }
      const conta = { ...v.conta, [jogo]: (v.conta[jogo] ?? 0) + 1 }
      if (v.meu) conta[v.meu] = Math.max(0, (conta[v.meu] ?? 1) - 1)
      set({ votacao: { ...v, conta, meu: jogo } })
      socket.send(JSON.stringify({ t: "voto", ...voto }))
    },
    /** Asks to be called to play, or gives up. */
    want(sim: boolean) {
      desde = sim ? (desde ?? Date.now()) : null
      set({ quero: sim })
      pedir()
    },
    /** The quiz's editor, the channel's account only. */
    edit(a: { t: "conjuntos" } | { t: "salvar"; conjunto: QuizSet } | { t: "apagar"; id: string }) {
      if (socket?.readyState !== WebSocket.OPEN) return false
      if (a.t === "salvar") set({ salvo: null })
      socket.send(JSON.stringify(a))
      return true
    },
    close() {
      closed = true
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", back)
      socket?.close()
    },
  }
}
export type Room = ReturnType<typeof openRoom>
export const ROOM_START = INICIO
