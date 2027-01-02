// The Discord call for the live's pages (leila_m_30's idea, 2026-12-11): the voice overlay (voz.html) and the Podcast
// scene (podcast.html). Who's in the call and how loud each voice is come from scripts/voz/voz.mjs on the stream PC
// (server-sent events on 127.0.0.1:8799); each member is drawn as their character: a member who linked their Discord
// on /perfil is their Twitch login's (elenco.js's `exibido`), anyone else a plain default of their own, under their
// Discord name. ?demo (or `demo`) makes a call up with sample people talking, with no bridge.
// Needs the page's import map for "three" and "three/addons/".
import { criarVivo } from "./torcedor3d/vivo.js"
import { ehReceita, exibido, receitaPadraoDe } from "./torcedor3d/elenco.js"
import { torcedorDe } from "./torcedor3d/antigo.js"
import { GALVAO } from "./galvao-personagem.js"
import { corDoTime, natal as dezembro, vestir } from "./torcedor3d/vestir.js"

const PERFIL_API = "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
const params = new URLSearchParams(location.search)

/** The profile API: the site's own pages in OBS ask it directly; anywhere else (localhost) through the filters' server. */
export const API = params.get("api") ?? (location.hostname === "muanlartins.com.br" ? PERFIL_API : "/perfil")
export const NATAL = params.get("natal") === "0" ? false : params.has("natal") || dezembro()

const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

// ---- the call --------------------------------------------------------------------------------------------------------

/**
 * The call, live: `membros` (as the bridge sends them: id, nome, avatar, login, mudo, surdo, anfitriao), `canal`,
 * `conectado`, `aoMudar(fn)` (called with the members on every change), `passo(dt)` once a frame (seconds) and then
 * `nivel(id)` (the voice's loudness, 0..1, smoothed: quick up, slower down) and `falando(id)` (held through the gaps
 * between words, so a camera or a card doesn't flicker).
 */
export function ouvirCall({ endereco = params.get("voz") || "http://127.0.0.1:8799", demo = params.has("demo") } = {}) {
  const st = { membros: [], canal: null, conectado: false }
  const ouvintes = new Set()
  const bruto = new Map() // id → { v, em }
  const suave = new Map() // id → smoothed level
  const ultimaFala = new Map() // id → when (performance.now) they were last above the talking threshold
  const mudar = (estado) => {
    // the host is the channel's own account, which can't link its Discord on /perfil: drawn as muanlartins's character
    st.membros = (estado.membros ?? []).map((m) => (m.anfitriao && !m.login ? { ...m, login: "muanlartins" } : m))
    st.canal = estado.canal ?? null
    for (const fn of ouvintes) fn(st.membros)
  }
  if (demo) iniciarDemo(mudar, bruto, st)
  else {
    const fonte = new EventSource(endereco)
    fonte.addEventListener("estado", (e) => mudar(JSON.parse(e.data)))
    fonte.addEventListener("nivel", (e) => {
      const agora = performance.now()
      for (const [id, v] of Object.entries(JSON.parse(e.data).n ?? {})) bruto.set(id, { v, em: agora })
    })
    fonte.onopen = () => (st.conectado = true)
    // the bridge off or restarting: the call empties until it's back (EventSource tries again by itself)
    fonte.onerror = () => {
      st.conectado = false
      if (st.membros.length) mudar({ canal: null, membros: [] })
    }
  }
  return {
    get membros() { return st.membros },
    get canal() { return st.canal },
    get conectado() { return st.conectado || demo },
    aoMudar(fn) {
      ouvintes.add(fn)
      fn(st.membros)
      return () => ouvintes.delete(fn)
    },
    passo(dt) {
      const agora = performance.now()
      for (const m of st.membros) {
        const b = bruto.get(m.id)
        // a level not refreshed for 150 ms is silence (the bridge sends 20 a second while anyone talks)
        const alvo = b && agora - b.em < 150 && !m.mudo ? b.v : 0
        const antes = suave.get(m.id) ?? 0
        const v = aprox(antes, alvo, dt, alvo > antes ? 0.03 : 0.11)
        suave.set(m.id, v)
        if (v > 0.12) ultimaFala.set(m.id, agora)
      }
    },
    nivel: (id) => suave.get(id) ?? 0,
    falando: (id, segura = 450) => performance.now() - (ultimaFala.get(id) ?? -1e9) < segura,
    /** Since when (performance.now) they've been talking without a pause longer than `segura`, or null. */
    falandoDesde: (() => {
      const desde = new Map()
      return (id, segura = 450) => {
        const fala = performance.now() - (ultimaFala.get(id) ?? -1e9) < segura
        if (!fala) desde.delete(id)
        else if (!desde.has(id)) desde.set(id, performance.now())
        return desde.get(id) ?? null
      }
    })(),
  }
}

/**
 * Galvão, the AI commentator (scripts/comentarista/servidor.mjs), as one more in the call (Luan, 2027-01-01: "um mini
 * galvão… como se fosse alguém na call do discord comigo"): `membro` (or null, when he can't be heard), `fase` (ouvindo,
 * atento: he heard his name, pensando, querendo: his answer waits for Luan to stop, falando, poupando), `nivel()` how
 * loud he is now, from his line's `boca`, and `aoMudar(fn)`. It all comes from the "Sons" source (tocador.html). `demo`: one of the phases, or "1" for all in turns.
 */
export function ouvirGalvao({ demo = params.get("galvao") } = {}) {
  const membro = { id: "galvao", nome: "Galvão IA", ref: GALVAO, mudo: false, surdo: false }
  const g = { membro: null, fase: "ouvindo" }
  const ouvintes = new Set()
  let falas = [] // { de, boca }, one after the other as the scenes play them
  const mudar = ({ fase, aqui }) => {
    g.fase = fase
    g.membro = aqui ? membro : null
    membro.mudo = fase === "poupando"
    for (const fn of ouvintes) fn()
  }
  const dizer = ({ boca, dura }) => {
    const agora = performance.now()
    falas = falas.filter((f) => f.ate > agora)
    const de = Math.max(agora + 80, falas.at(-1)?.ate ?? 0)
    falas.push({ de, ate: de + dura * 1000, boca })
  }
  if (demo) {
    const fases = demo === "1" ? ["ouvindo", "atento", "pensando", "querendo", "falando"] : [demo]
    let n = 0
    const passar = () => {
      const fase = fases[n++ % fases.length]
      mudar({ fase, aqui: true })
      if (fase === "falando") dizer({ dura: 3, boca: Array.from({ length: 60 }, (_, i) => 0.2 + 0.8 * Math.abs(Math.sin(i * 0.9))) })
    }
    setTimeout(passar, 400)
    setInterval(passar, 3000)
  } else {
    let ouvidoEm = 0
    new BroadcastChannel("galvao").onmessage = ({ data: d }) => {
      ouvidoEm = performance.now()
      if (d.calar) falas = []
      else if (d.boca) dizer(d)
      else if ("aqui" in d && (d.fase !== g.fase || d.aqui !== !!g.membro)) mudar(d)
    }
    // "Sons" gone quiet: nobody knows of him
    setInterval(() => g.membro && performance.now() - ouvidoEm > 6000 && mudar({ fase: "ouvindo", aqui: false }), 1000)
  }
  return Object.assign(g, {
    aoMudar: (fn) => ouvintes.add(fn),
    nivel() {
      const agora = performance.now()
      const f = falas.find((x) => agora >= x.de && agora < x.ate)
      return f ? (f.boca[Math.floor((agora - f.de) / 50)] ?? 0) : 0
    },
  })
}

// The demo's call: Luan and up to nine others, one of them without a link (their Discord name only), taking turns, now and
// then talking over each other, now and then quiet. ?pessoas=<n> how many besides Luan.
function iniciarDemo(mudar, bruto, st) {
  const gente = [
    { id: "d1", nome: "muanlartins", login: "muanlartins", anfitriao: true },
    { id: "d2", nome: "leila_m_30", login: "leila_m_30" },
    { id: "d3", nome: "Exp0nja", login: "exp0nja" },
    { id: "d4", nome: "Bia do Discord", login: null },
    { id: "d5", nome: "neilahm", login: "neilahm" },
    { id: "d6", nome: "Caio", login: null },
    { id: "d7", nome: "Mukkal13", login: "mukkal13" },
    { id: "d8", nome: "mukkinhas", login: "mukkinhas" },
    { id: "d9", nome: "hartzws", login: "hartzws" },
    { id: "d10", nome: "Rafa do Discord", login: null },
  ]
  const n = Math.max(0, Math.min(gente.length - 1, Number(params.get("pessoas") ?? 4)))
  const membros = gente.slice(0, 1 + n).map((m) => ({ avatar: "", mudo: false, surdo: false, anfitriao: false, ...m }))
  // Caio, when he's in, has his mic off
  for (const m of membros) if (m.id === "d6") m.mudo = true
  setTimeout(() => mudar({ canal: { id: "demo", nome: "🗣️ Resenha" }, membros }), 300)
  // who talks: a turn of 2–8 s each, a quiet second between some, someone cutting in now and then
  let fala = null, ate = 0, aparte = null, aparteAte = 0
  const t0 = performance.now()
  setInterval(() => {
    const agora = performance.now()
    const ms = st.membros
    if (!ms.length) return
    if (agora > ate) {
      const quieto = Math.random() < 0.18
      const outros = ms.filter((m) => m.id !== fala?.id)
      fala = quieto ? null : outros[Math.floor(Math.random() * outros.length)]
      ate = agora + (quieto ? 900 + Math.random() * 900 : 2000 + Math.random() * 6000)
    }
    if (!aparte && fala && Math.random() < 0.008) {
      const outros = ms.filter((m) => m.id !== fala.id)
      aparte = outros[Math.floor(Math.random() * outros.length)]
      aparteAte = agora + 600 + Math.random() * 1200
    }
    if (aparte && agora > aparteAte) aparte = null
    // syllables at ~5 a second inside words, short gaps between words
    const t = (agora - t0) / 1000
    for (const [m, fase] of [[fala, 0], [aparte, 1.7]]) {
      if (!m) continue
      const palavra = Math.sin(t * 2.1 + fase) + Math.sin(t * 3.7 + fase * 2) > -0.9
      const silaba = Math.abs(Math.sin(t * Math.PI * 5.2 + fase))
      const v = palavra ? 0.35 + 0.55 * silaba * (0.7 + 0.3 * Math.random()) : 0
      if (v) bruto.set(m.id, { v: Math.min(1, v), em: agora })
    }
  }, 50)
}

// ---- the characters ---------------------------------------------------------------------------------------------------

const looks = new Map() // login → aparência (or null), read once per login
/**
 * Reads the profile API's characters of `logins` not read yet (at most 20 at a time). Unanswered, they're drawn as
 * their defaults meanwhile and asked again on the next call (the page calls it every half a minute): true when
 * something new came in.
 */
export async function lerAparencias(logins) {
  const faltam = [...new Set(logins.filter((l) => l && !looks.has(l)))].slice(0, 20)
  if (!faltam.length) return false
  try {
    const r = await fetch(`${API}/torcedores?logins=${faltam.join(",")}`, { signal: AbortSignal.timeout(10000) })
    if (!r.ok) throw new Error(r.status)
    const todos = await r.json()
    for (const l of faltam) looks.set(l, todos[l] ?? null)
    return true
  } catch {
    return false
  }
}

/** Whom to draw for a member: { ref, cor } (their character, or a plain default seeded by their Discord id). */
export function quemDesenhar(m) {
  if (m.ref) return { ref: m.ref, cor: "" } // Galvão's own
  if (!m.login) return { ref: receitaPadraoDe(`d${String(m.id).slice(-16)}`), cor: "" }
  const aparencia = looks.get(m.login) ?? null
  const ref = exibido(aparencia, m.login)
  const visto = vestir(torcedorDe(aparencia, m.login), { natal: false })
  return { ref, cor: ehReceita(ref) ? corDoTime(visto) : visto.cor }
}

/** A member's character for a scene (vivo.js's), December's hat on in December. */
export function personagem(m, { escala, contorno = 0 } = {}) {
  const { ref, cor } = quemDesenhar(m)
  const v = criarVivo(ref, { escala, cor, chapeu: NATAL ? "gorro" : null, contorno })
  v.ref = ref
  return v
}

/**
 * A mouth that follows a voice: `atualizar(dt, nivel)` → { abre, vogal }, the vowel changing every 80–160 ms while
 * it's open (so it reads as speech, not a door), shut when quiet.
 */
export function criarBoca() {
  const VOGAIS = ["A", "A", "O", "E", "E", "I", "U"]
  let vogal = "A", troca = 0, abre = 0
  return {
    atualizar(dt, nivel) {
      troca -= dt
      if (troca <= 0 && nivel > 0.12) {
        vogal = VOGAIS[Math.floor(Math.random() * VOGAIS.length)]
        troca = 0.08 + Math.random() * 0.08
      }
      const alvo = nivel < 0.06 ? 0 : Math.min(1, 0.15 + nivel * 0.95)
      abre = aprox(abre, alvo, dt, alvo > abre ? 0.025 : 0.06)
      return { abre: vogal === "U" || vogal === "I" ? abre * 0.75 : abre, vogal }
    },
  }
}
