/**
 * The live's games from the viewer's side (/jogar): one WebSocket to the room (infra/sala), kept open and reopened by
 * itself. What each message means is in infra/sala/sala.mjs; the rules, in motor.mjs.
 */

/** The room's address (infra/site.yml, output SalaApiUrl). Empty until the stack has it: the page says "em breve". */
export const SALA_API = process.env.NEXT_PUBLIC_SALA_API ?? ""

export type Option = "pedra" | "papel" | "tesoura"
export type Phase = "chamada" | "escolha" | "espera" | "sinal" | "revelada" | "placar" | "fim"

export interface Result {
  /** Which of the two won the round; null is a tie. */
  vencedor: 0 | 1 | null
  escolhas?: [Option, Option]
  sorteadas?: [boolean, boolean]
  tempos?: [Shot, Shot]
  votos?: [number, number]
}
/** Milliseconds, "queimou" (before the signal) or null (never shot). */
export type Shot = number | "queimou" | null

export interface Game {
  id: string
  nome: "jokenpo" | "faroeste" | "danca"
  tipo: "segredo" | "reflexo" | "votacao"
  lutadores: [string, string]
  ate: number
  pontos: [number, number]
  rodada: number
  fase: Phase
  /** 0 or 1 when you're one of the two, −1 in the crowd. */
  eu: -1 | 0 | 1
  minha: Option | Shot | 0 | 1
  resultado: Result | null
  /** When the round closes, on this device's clock (performance.now()). */
  fecha: number | null
}

export interface RoomState {
  link: "ligando" | "ligada" | "caiu" | "sem-login"
  login: string | null
  /** Whether the live has the games' screen open. */
  aberta: boolean
  jogo: Game | null
}

const INICIO: RoomState = { link: "ligando", login: null, aberta: false, jogo: null }
const PING = 4 * 60_000 // API Gateway drops a socket quiet for 10 minutes

export type Answer = { valor: Option | 0 | 1 } | { tempo: number } | { antes: true }

/** A connection to the room: `subscribe` and `get` for useSyncExternalStore, `answer` and `close`. */
export function openRoom(token: string, url = SALA_API) {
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

  function connect() {
    clearTimeout(timer)
    if (closed) return
    const s = (socket = new WebSocket(url))
    const ping = setInterval(() => s.readyState === WebSocket.OPEN && s.send('{"t":"ping"}'), PING)
    s.onopen = () => s.send(JSON.stringify({ t: "entrar", token }))
    s.onmessage = (e) => {
      const m = JSON.parse(e.data)
      if (m.t === "voce") {
        tries = 0
        set({ link: "ligada", login: m.login })
      } else if (m.t === "jogo") {
        const { falta, ...jogo } = m.jogo ?? {}
        set({ aberta: m.aberta, jogo: m.jogo ? { ...jogo, fecha: falta === null ? null : performance.now() + falta } : null })
      } else if (m.t === "erro" && m.codigo === "token") {
        closed = true
        set({ link: "sem-login" })
        s.close()
      } else if (m.t === "erro" && m.codigo === "fora") s.close()
    }
    s.onclose = () => {
      clearInterval(ping)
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
