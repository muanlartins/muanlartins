import { criarAcerto } from "@/public/stream/jogos/acerto.js"

/**
 * The live's games from the viewer's side (/jogar): one WebSocket to the room (infra/sala), kept open and reopened by
 * itself. What each message means is in infra/sala/sala.mjs; the rules, in motor.mjs.
 */

/** The room's address (infra/sala.yml, output SalaApiUrl). Empty, the page says "em breve". */
export const SALA_API = process.env.NEXT_PUBLIC_SALA_API ?? "wss://nduy1wgjac.execute-api.us-east-1.amazonaws.com/live"

export type Option = "pedra" | "papel" | "tesoura"
export type Phase = "chamada" | "leitura" | "escolha" | "tocando" | "espera" | "sinal" | "revelada" | "placar" | "fim"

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
export type Game = Duel | QuizGame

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
  jogo: Game | null
  /** The quiz's sets, only for the channel's account and once asked for (`edit`). */
  conjuntos: QuizSet[] | null
  /** The last save: the set's id, or what was missing in it. */
  salvo: { id: string } | { erro: string; pergunta?: number } | null
}

const INICIO: RoomState = { link: "ligando", recusa: null, login: null, aberta: false, gente: [], querem: [], quero: false, jogo: null, conjuntos: null, salvo: null }
const PING = 4 * 60_000 // API Gateway drops a socket quiet for 10 minutes

export type Answer = { valor: Option | number; tempo?: number } | { tempo: number } | { antes: true } | { pronto: true } | DanceTaps

/** Someone who plays with only a name: `aparelho`, made on their device, is what makes them the same person next time. */
export interface Guest {
  nome: string
  aparelho: string
}

/** A connection to the room, with a Twitch token or a name: `subscribe` and `get` for useSyncExternalStore, `answer` and `close`. */
export function openRoom(quem: string | Guest, url = SALA_API) {
  let state = INICIO
  let socket: WebSocket | null = null
  let tries = 0
  let closed = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const listeners = new Set<() => void>()
  const set = (next: Partial<RoomState>) => {
    state = { ...state, ...next }
    listeners.forEach((l) => l())
  }

  let jogoId: string | null = null
  // since when you've been asking to play: a new connection asks again, from the same place in the line
  let desde: number | null = null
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
      s.send(JSON.stringify({ t: "entrar", ...(typeof quem === "string" ? { token: quem } : quem) }))
      acerto.pedir()
    }
    s.onmessage = (e) => {
      const m = JSON.parse(e.data)
      if (m.t === "voce") {
        tries = 0
        set({ link: "ligada", login: m.login })
        if (desde !== null) pedir()
      } else if (m.t === "sala") {
        set({ gente: m.gente, querem: m.querem })
      } else if (m.t === "jogo") {
        const { falta, fechaEm, ...jogo } = m.jogo ?? {}
        if (m.jogo && m.jogo.id !== jogoId) acerto.pedir()
        jogoId = m.jogo?.id ?? null
        if (state.login && jogo.lutadores?.includes(state.login)) desde = null
        set({ aberta: m.aberta, quero: desde !== null, jogo: m.jogo ? { ...jogo, fecha: acerto.fecha({ fechaEm, falta }) } : null })
      } else if (m.t === "pong") {
        acerto.pong(m)
      } else if (m.t === "conjuntos") {
        set({ conjuntos: m.lista, ...(m.salvo && { salvo: { id: m.salvo } }) })
      } else if (m.t === "erro" && m.codigo === "conjunto") {
        set({ salvo: { erro: m.erro, pergunta: m.pergunta } })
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
