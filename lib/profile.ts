/**
 * The viewer's profile: signing in with Twitch and saving their fan through the profile API
 * (infra/site.yml, output PerfilApiUrl). The site has no server of its own, so the sign-in is Twitch's
 * implicit flow: Twitch sends the token back to /perfil in the URL fragment, it stays in this browser,
 * and the API checks it with Twitch on every call.
 */
import { ORIGIN, profileSlug } from "@/lib/site"
import type { Torcedor3DSalvo } from "@/lib/torcedor3d"
import type { Card, Images } from "@/lib/viewer"

/** The Twitch app (dev.twitch.tv/console); its redirect URLs are /perfil and /profile on both sites and localhost. */
export const TWITCH_CLIENT_ID = process.env.NEXT_PUBLIC_TWITCH_CLIENT_ID ?? "dploislenvijye1obbcm5dqxcxu5y1"
/** The profile API. Both can be set in the environment to try the page against a local stand-in. */
export const PROFILE_API = process.env.NEXT_PUBLIC_PROFILE_API ?? "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
/** The Σ API (output SigmaApiUrl): each viewer's points, public by login. */
export const SIGMA_API = process.env.NEXT_PUBLIC_SIGMA_API ?? "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"

const TOKEN_KEY = "twitch:token"
const STATE_KEY = "twitch:state"
const DRAFT_KEY = "perfil:rascunho"
// Where to go back to after Twitch, for a sign-in that didn't start on the profile (Twitch only sends back there).
const BACK_KEY = "twitch:volta"

/** What a viewer chose; the options and their defaults are in public/stream/torcedor.js. */
export type Choice = Record<string, unknown>
/**
 * Their fan as the profile API keeps it: the 2D fan's fields (torcedor.js) and, once they've saved one, their 3D fan
 * (`t3`, only what differs from the default: lib/torcedor3d.ts). Without `t3`, torcedorDe() makes their 3D fan from
 * the 2D one.
 */
export type SavedFan = Choice & { t3?: Torcedor3DSalvo }

export interface Fan {
  cor: string
  detalhe: string
  /** The third colour, for the patterns that take one (tricolor, faixa-dupla). */
  terceira: string
  /** Their team, by name: one of TIMES (its shirt) or any they type. */
  time: string
  cabeca: string
  roupa: string
  numero: number
  acessorio: string
  comemoracao: string
  frase: string
  stickers: { gol: string[]; contra: string[] }
  /** December's Santa hat (torcedor.js draws it over a cap, crown or top hat): only drawn, never saved. */
  touca?: boolean
}

declare global {
  interface Window {
    Torcedor?: Torcedor
    Sigma?: Sigma
  }
}

/** A viewer's Σ and what earned it (infra/site.yml). */
export interface SigmaStats {
  sigma: number
  minutos: number
  lives: number
  /** Lives in a row now: 0 once a live was missed. */
  sequencia: number
  /** Their longest run. */
  recorde: number
  /** Σ from winning the viewers' matches, and from the bolão and prizes (kept apart since 2026-12-27). */
  vitorias?: number
  bolao?: number
  /** Cents sent by Pix: only in their own (GET /eu). */
  doado?: number
}

/** A badge for some stats (sigma.js). */
export interface Badge {
  id: "horas" | "lives" | "seguidas" | "doado"
  nome: string
  valor: number
  nivel: number
  niveis: number
  marco: number
  proximo: number | null
  progresso: number
}

/** A rank for a Σ total, in one game (sigma.js). */
export interface Rank {
  id: string
  nome: string
  emblema: string
  desde: number
  ate: number | null
  proximo: string | null
}

/** A part of a Σ total, by where it came from (sigma.js): `parte` is its share, 0 to 1. */
export interface Origin {
  id: "minutos" | "lives" | "seguidas" | "resto" | "vitorias" | "bolao" | "pix" | "outros"
  nome: string
  sigma: number
  parte: number
}

/** window.Sigma, from /stream/sigma.js. */
export interface Sigma {
  /** In Rocket League's ranks, or Valorant's with `jogo` "valorant". */
  ranque(sigma?: number, lingua?: "pt" | "en", jogo?: "rocket-league" | "valorant"): Rank
  peso(sigma?: number): number
  /** Rocket League's ranks: [the Σ each starts at, its emblem's id], lowest first. */
  RL: [number, string][]
  medalhas(stats: Partial<SigmaStats>, lingua?: "pt" | "en"): Badge[]
  /** The parts add up to the total; `pix` is the Σ of their Pix on the mural, for the public stats. */
  origens(stats: Partial<SigmaStats>, options?: { pix?: number }, lingua?: "pt" | "en"): Origin[]
}

// A viewer whose first Σ came from a Pix has no minutes, lives or streak yet.
const complete = (stats: Partial<SigmaStats>): SigmaStats => ({ sigma: 0, minutos: 0, lives: 0, sequencia: 0, recorde: 0, ...stats })

/** Several viewers' Σ, by login (the public side: no Pix). A login missing hasn't been in a live since Σ started. */
export async function loadSigmas(logins: string[]): Promise<Record<string, SigmaStats>> {
  const unique = [...new Set(logins)]
  const found: Record<string, SigmaStats> = {}
  for (let i = 0; i < unique.length; i += 100) {
    const response = await fetch(`${SIGMA_API}/sigmas?logins=${unique.slice(i, i + 100).map(encodeURIComponent).join(",")}`)
    if (!response.ok) throw new Error(String(response.status))
    for (const [login, stats] of Object.entries((await response.json()) as Record<string, Partial<SigmaStats>>)) found[login] = complete(stats)
  }
  return found
}

/** Someone who has watched a live: their public Σ, and their first live if it came after 2026-11-07 (before that, nobody's was kept). */
export interface Viewer extends SigmaStats {
  login: string
  primeira?: string
}

/** Everyone who has watched a live, most minutes first. */
export async function loadAudience(): Promise<Viewer[]> {
  const response = await fetch(`${SIGMA_API}/audiencia`)
  if (!response.ok) throw new Error(String(response.status))
  return viewersOf(((await response.json()) as { pessoas: RawViewer[] }).pessoas)
}
/** Someone as /audiencia answers them. */
export type RawViewer = Partial<SigmaStats> & { login: string; primeira?: string }
export function viewersOf(pessoas: RawViewer[]): Viewer[] {
  return pessoas.map((p) => ({ ...complete(p), login: p.login, ...(p.primeira ? { primeira: p.primeira } : {}) }))
}

/** Someone in a month's lives: how many of them, their minutes in them and the first of them. */
export interface MonthFan {
  login: string
  lives: number
  minutos: number
  primeira: string
}

/** A month's crowd (the Σ API's GET /mes): everyone in one of its lives, most lives first, and how many lives it had. */
export async function loadMonth(mes: string): Promise<{ lives: number; pessoas: MonthFan[] }> {
  const response = await fetch(`${SIGMA_API}/mes?mes=${mes}`)
  if (!response.ok) throw new Error(String(response.status))
  const { lives, pessoas } = (await response.json()) as { lives: number; pessoas: MonthFan[] }
  return { lives, pessoas }
}

/** The signed-in viewer's own Σ, with what they sent by Pix; the public one if the Σ API can't say. */
export async function loadMySigma(token: string, login: string): Promise<SigmaStats | null> {
  if (!SIGMA_API || !login) return null
  // Before the Σ API has /eu (or if it refuses the call outright), the public side still answers.
  const response = await fetch(`${SIGMA_API}/eu`, { headers: { authorization: `Bearer ${token}` } }).catch(() => null)
  if (response?.ok) {
    const { stats } = (await response.json()) as { stats: Partial<SigmaStats> | null }
    return stats ? complete(stats) : null
  }
  return (await loadSigmas([login]))[login] ?? null
}

/** window.Torcedor, from /stream/torcedor.js. */
export interface Torcedor {
  CORES: string[]
  CABECAS: string[]
  ROUPAS: string[]
  TRES_CORES: string[]
  TIMES: { nome: string; cor: string; detalhe: string; terceira?: string; roupa: string }[]
  TIME_MAX: number
  ACESSORIOS: string[]
  COMEMORACOES: string[]
  STICKERS: string[]
  FRASE_MAX: number
  STICKERS_MAX: number
  padrao(login?: string): Fan
  normalizar(choice: Choice | Fan | null | undefined, login?: string): Fan
  figura(fan: Fan): string
  umEmoji(text: string): boolean
}

export const canSave = Boolean(TWITCH_CLIENT_ID && PROFILE_API)
// A stand-in for Twitch's sign-in, to try the profile on a laptop against infra/perfil/local/servidor.mjs: it comes back
// to this very address rather than the site's.
const AUTHORIZE = process.env.NEXT_PUBLIC_TWITCH_AUTHORIZE

const store = {
  get: (key: string, session = false) => {
    try {
      return (session ? sessionStorage : localStorage).getItem(key)
    } catch {
      return null
    }
  },
  set: (key: string, value: string | null, session = false) => {
    try {
      const s = session ? sessionStorage : localStorage
      if (value === null) s.removeItem(key)
      else s.setItem(key, value)
    } catch {}
  },
}

/**
 * Sends the browser to Twitch, keeping the fan being built so it's still there on the way back. `scope` asks for more
 * than who they are: the agenda's editor asks the channel's account for `channel:manage:schedule`.
 */
export function signIn(draft: Fan | null, back?: string, scope = "") {
  const state = crypto.randomUUID()
  store.set(STATE_KEY, state, true)
  if (draft) store.set(DRAFT_KEY, JSON.stringify(draft), true)
  if (back) store.set(BACK_KEY, back, true)
  const url = new URL(AUTHORIZE ?? "https://id.twitch.tv/oauth2/authorize")
  url.search = new URLSearchParams({
    client_id: TWITCH_CLIENT_ID,
    redirect_uri: `${AUTHORIZE ? location.origin : ORIGIN}/${profileSlug()}`,
    response_type: "token",
    scope,
    state,
  }).toString()
  location.assign(url)
}

/** The token: just back from Twitch (then taken out of the address bar), or kept from before. */
export function takeToken(): string | null {
  const fragment = new URLSearchParams(location.hash.slice(1))
  // Discord's way back (lib/discord.ts) is its own to take.
  if (fragment.get("state")?.startsWith("discord.")) return store.get(TOKEN_KEY)
  const token = fragment.get("access_token")
  if (token || fragment.get("error")) history.replaceState(null, "", location.pathname)
  if (token && fragment.get("state") === store.get(STATE_KEY, true)) {
    store.set(STATE_KEY, null, true)
    store.set(TOKEN_KEY, token)
  }
  return store.get(TOKEN_KEY)
}

/** The page a sign-in started on, once; null when it started on the profile. */
export function takeBack(): string | null {
  const back = store.get(BACK_KEY, true)
  store.set(BACK_KEY, null, true)
  return back?.startsWith("/") && !back.startsWith("//") ? back : null
}

/** The token kept from an earlier sign-in, for pages other than the profile. */
export function keptToken(): string | null {
  return store.get(TOKEN_KEY)
}

export function signOut() {
  store.set(TOKEN_KEY, null)
  rememberMe(null)
}

/**
 * Who's signed in, as this browser last heard from the profile API: their login and their photo's file, so the header
 * can link their page (/torcedor/<login>) without asking anyone. `avatar` is their Twitch photo, once looked up.
 */
export interface Me {
  login: string
  foto?: string
  avatar?: string | null
}
const ME_KEY = "twitch:eu"
const ME_EVENT = "twitch:eu"

/** Keeps who's signed in (null forgets them); `imagens` left out keeps the photo already kept. */
export function rememberMe(me: { login: string; imagens?: Images | null; avatar?: string | null } | null) {
  const before = keptMe()
  const next: Me | null = me
    ? {
        login: me.login,
        ...(me.imagens !== undefined ? (me.imagens?.foto ? { foto: me.imagens.foto } : {}) : before?.login === me.login && before.foto ? { foto: before.foto } : {}),
        ...(me.avatar !== undefined ? { avatar: me.avatar } : before?.login === me.login && before.avatar !== undefined ? { avatar: before.avatar } : {}),
      }
    : null
  const value = next ? JSON.stringify(next) : null
  if (value === store.get(ME_KEY)) return
  store.set(ME_KEY, value)
  try {
    dispatchEvent(new Event(ME_EVENT))
  } catch {}
}

/** The raw kept value, for useSyncExternalStore (a string compares by value). */
export const keptMeRaw = () => store.get(ME_KEY)

/** Who's signed in, from the kept value (read now when not given). */
export function keptMe(raw = keptMeRaw()): Me | null {
  try {
    const me = raw ? (JSON.parse(raw) as Me) : null
    return me && typeof me.login === "string" ? me : null
  } catch {
    return null
  }
}

/** Calls back when who's signed in changes, here or in another tab. */
export function onMeChange(callback: () => void) {
  const storage = (e: StorageEvent) => e.key === ME_KEY && callback()
  addEventListener(ME_EVENT, callback)
  addEventListener("storage", storage)
  return () => {
    removeEventListener(ME_EVENT, callback)
    removeEventListener("storage", storage)
  }
}

/** The fan being built before going to Twitch, once. */
export function takeDraft(): Fan | null {
  const draft = store.get(DRAFT_KEY, true)
  store.set(DRAFT_KEY, null, true)
  try {
    return draft ? (JSON.parse(draft) as Fan) : null
  } catch {
    return null
  }
}

export class SignedOut extends Error {}

async function call(method: string, token: string, body?: unknown) {
  const response = await fetch(`${PROFILE_API}/eu`, {
    method,
    headers: { authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (response.status === 401) {
    signOut()
    throw new SignedOut()
  }
  if (!response.ok) throw new Error(String(response.status))
  const mine = (await response.json()) as {
    login: string
    aparencia: SavedFan | null
    cartao?: Card | null
    imagens?: Images | null
    discord?: { id: string; nome: string; em: string } | null
    /** Their ball in the duel (GET only). */
    duelo?: { classe?: string; material?: string } | null
    /** Whether they have a dream loadout (GET only). */
    loadout?: { armas?: Record<string, unknown> } | null
    /** A character Luan gave them (GET only): the note on /perfil until `visto`. */
    presente?: { personagem: string; origem: string; por: string; em: string; visto: boolean } | null
    /** Their birthday, for the live's party (GET only). */
    aniversario?: Birthday | null
  }
  if (mine.login) rememberMe({ login: mine.login, imagens: mine.imagens })
  return mine
}

/** The fans saved under these logins (the public side of the profile API); a login missing has none saved. */
export async function loadFans(logins: string[]): Promise<Record<string, SavedFan>> {
  const unique = [...new Set(logins)]
  const found: Record<string, SavedFan> = {}
  for (let i = 0; i < unique.length; i += 100) {
    const response = await fetch(`${PROFILE_API}/torcedores?logins=${unique.slice(i, i + 100).map(encodeURIComponent).join(",")}`)
    if (!response.ok) throw new Error(String(response.status))
    Object.assign(found, await response.json())
  }
  return found
}

export const loadMine = (token: string) => call("GET", token)
/**
 * Saves their fan: the 2D one, and their 3D one when `t3` is given (enxugar's; null drops it). Without `t3` the API
 * keeps the 3D fan already saved.
 */
export const saveMine = (token: string, fan: Fan, t3?: Torcedor3DSalvo | null) => call("PUT", token, t3 === undefined ? fan : { ...fan, t3 })
export const eraseMine = (token: string) => call("DELETE", token)
export type Birthday = { dia: number; mes: number }
/** Their birthday saved, or erased with null (infra/perfil/aniversarios.mjs). */
export async function saveBirthday(token: string, birthday: Birthday | null) {
  const response = await fetch(`${PROFILE_API}/eu/aniversario`, {
    method: birthday ? "PUT" : "DELETE",
    headers: { authorization: `Bearer ${token}`, ...(birthday ? { "content-type": "application/json" } : {}) },
    body: birthday ? JSON.stringify(birthday) : undefined,
  })
  if (response.status === 401) {
    signOut()
    throw new SignedOut()
  }
  if (!response.ok) throw new Error(String(response.status))
}
/** They've seen the note about the character Luan made them. */
export async function sawGift(token: string) {
  const response = await fetch(`${PROFILE_API}/eu/presente`, { method: "PUT", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ visto: true }) })
  if (!response.ok) throw new Error(String(response.status))
}
