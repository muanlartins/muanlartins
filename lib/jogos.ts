import { jogar } from "@/content/jogar"
import { SIGMA_API } from "@/lib/profile"

/**
 * The live's games of /jogar that came to their end, kept for good by the Σ API since 2027-01 (infra/sigma/jogos.mjs,
 * GET /jogos): who played, each one's place and what they did, and the picture of the podium. The Museu's Jogos room
 * and each viewer's page read them in the browser, so they follow the lives without a release.
 */
export type NomeDoJogo = keyof typeof jogar.names
export interface Participante {
  /** Their Twitch login; whoever played with a name only has `nome` instead, and no page. */
  login?: string
  nome?: string
  /** 1 is who won. Null: took part without a place (an artist nobody guessed). */
  lugar: number | null
  pontos?: number
  certas?: number
  palavras?: number
  desenhos?: number
  tomadas?: number
  rodadas?: number
  votos?: number
  /** STOP's: answers nobody else gave, and how many times they shouted it. */
  unicas?: number
  paradas?: number
  /** Último de Pé's: how many of the three trials they got through. */
  provas?: number
  /** The Pista da maldade's: how many times their traps got the runner, their assists, and the rounds the runner got through. */
  mortes?: number
  passes?: number
  passou?: number
  /** The bomb's: their longest word. */
  maior?: string
}
export interface JogoGuardado {
  id: string
  jogo: NomeDoJogo
  /** A quiz's. */
  titulo?: string
  /** A quiz's questions, a drawing game's rounds. */
  total?: number
  empate?: boolean
  gente: Participante[]
  em: string
  /** Its day in Brasília. */
  dia: string
  /** The podium's picture (1600×976), when there's one. */
  foto: string | null
}

let pending: Promise<JogoGuardado[]> | null = null
/** Every kept game, newest first. One request for everything on a page; a failed one is asked again. */
export function loadJogos(): Promise<JogoGuardado[]> {
  pending ??= fetch(`${SIGMA_API}/jogos`)
    .then(async (r) => {
      if (!r.ok) throw new Error(`GET /jogos: ${r.status}`)
      return ((await r.json()) as { jogos: JogoGuardado[] }).jogos.filter((j) => j.jogo in jogar.names)
    })
    .catch((error) => {
      pending = null
      throw error
    })
  return pending
}

/** On a laptop the pictures are the local server's, beside its Σ routes. */
export const fotoDe = (j: JogoGuardado) => (j.foto ? (SIGMA_API.startsWith("http://localhost") ? new URL(j.foto, SIGMA_API).href : j.foto) : null)

export const nomeDe = (p: Participante) => p.nome ?? p.login ?? ""
export const tituloDe = (j: JogoGuardado) => (j.titulo ? `${jogar.names[j.jogo]}: ${j.titulo}` : jogar.names[j.jogo])
/** Who won it: nobody in a draw. */
export const vencedores = (j: JogoGuardado) => (j.empate ? [] : j.gente.filter((p) => p.lugar === 1))

export interface Carreira {
  login: string
  jogos: number
  vitorias: number
  /** Times on the podium of a game with three people or more. */
  podios: number
}
/** Everyone with a login, by what they won, then their podiums, then how little they needed to play for it. */
export function carreiras(jogos: JogoGuardado[]): Carreira[] {
  const de = new Map<string, Carreira>()
  for (const j of jogos)
    for (const p of j.gente) {
      if (!p.login) continue
      const c = de.get(p.login) ?? { login: p.login, jogos: 0, vitorias: 0, podios: 0 }
      c.jogos++
      if (vencedores(j).includes(p)) c.vitorias++
      if (p.lugar && p.lugar <= 3 && j.gente.length > 2) c.podios++
      de.set(p.login, c)
    }
  return [...de.values()].sort((a, b) => b.vitorias - a.vitorias || b.podios - a.podios || a.jogos - b.jogos || a.login.localeCompare(b.login))
}
