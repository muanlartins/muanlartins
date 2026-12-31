// The viewers' tournament pre-show (prejogo.html has what it is and its parameters). The RLCS pre-show's grammar
// (fitas/kit/motor.js, from the RLCS pre-show: a GSAP timeline per slide, the 45° wipe with the ball on boost, the lattice and
// streaks behind, its sounds and music) over the chat's own: the 3D characters, the ranks from !rank, and every
// number from the draws kept (estatisticas.js).
import { criarSom, renderizar } from "../fitas/kit/som.js"
import * as E from "./estatisticas.js"
import { criarElenco } from "./elenco.js"
import { emblema, rankDe, rankDoValor, valorDe } from "../rank/rank-rl.js"
import { ladosDe } from "../torneio.js"

const gsap = window.gsap
const SplitText = window.SplitText
gsap.registerPlugin(SplitText)

const P = new URLSearchParams(location.search)
const SIGMA_API = P.get("sigma") ?? "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"
const API = P.get("api") ?? "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
const CAPTURA = P.has("captura")
const EMBUTIDO = P.has("embutido")
let auto = P.get("auto") !== "0"
const VOLUME = Number(P.get("volume") ?? 0.8)
const MUSICA = Number(P.get("musica") ?? (CAPTURA ? null : localStorage.getItem("campeonato:prejogo:musica")) ?? 0.4)
const RITMO = Number(P.get("ritmo") ?? 1)
const som = criarSom({ volume: VOLUME, musica: MUSICA, ativo: P.get("som") !== "0" && !CAPTURA })
som.definirRelogio(() => gsap.globalTimeline.time())

const $ = (s, r = document) => r.querySelector(s)
const palco = $("#palco")
const cenasEl = $("#cenas")
if (EMBUTIDO) document.body.classList.add("embutido")
// (a frame not laid out yet measures 0: left at its own size until it does)
const encaixar = () => (palco.style.transform = `scale(${(innerWidth || 1920) / 1920})`)
encaixar()
addEventListener("resize", encaixar)

const KLEIN = "#002fa7"
const CLARO = "#85a7ff"
const PAPEL = "#f4f5f7"
const NAVY = "#001447"
const OURO = "#ffd166"
// The game's sides, as the Campeonato scene draws a match (campeonato.html's LADOS): team a blue, b orange.
const LADOS = ["#3d7bff", "#ff8a1f"]

// ---------- helpers ----------
function h(tag, cls, html) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (html != null) e.innerHTML = html
  return e
}
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
function rgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? "")
  if (!m) return [0, 47, 167]
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function mistura(a, b, t) {
  const x = rgb(a)
  const y = rgb(b)
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`
}
const fmt = (v, dec = 0) => Number(v ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec })
const dataCurta = (dia) => (dia ? `${dia.slice(8, 10)}/${dia.slice(5, 7)}` : "")
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"]
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]

const contarPalavras = (txt) => (String(txt).match(/[\p{L}\p{N}]+/gu) ?? []).length
// A glance, not a reading (2026-12-29): the slides say little.
const lerSlide = (el) => 1.6 + contarPalavras(el.textContent) * 0.1

function caber(el, largura, maior) {
  el.style.fontSize = `${maior}px`
  const w = el.scrollWidth
  if (w > largura) el.style.fontSize = `${Math.floor((maior * largura) / w)}px`
}
function contar(tl, el, valor, { dec = 0, dur = 1.1, em = 0, sufixo = "", ticks = 6, nota = 0 } = {}) {
  const o = { v: 0 }
  el.textContent = fmt(0, dec) + sufixo
  tl.to(o, { v: valor, duration: dur, ease: "power3.out", onUpdate: () => (el.textContent = fmt(o.v, dec) + sufixo) }, em)
  for (let i = 0; i < ticks; i++) tl.call(() => som.tocar("tick", { nota: nota + i, pico: 0.035 }), null, em + (dur * 0.7 * i) / ticks)
}
function bolaSVG(cor) {
  return `<svg class="bola" viewBox="-110 -110 220 220">
    <defs><radialGradient id="bg" cx="-0.3" cy="-0.35" r="1.1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.45" stop-color="#cfd5e2"/><stop offset="1" stop-color="#5a6480"/></radialGradient></defs>
    <circle r="104" fill="${cor}" opacity="0.35"/>
    <circle r="96" fill="url(#bg)"/>
    <g fill="none" stroke="#3c4664" stroke-width="5" opacity="0.75">
      <path d="M-22 -40 L22 -40 L40 0 L22 40 L-22 40 L-40 0 Z"/>
      <path d="M-22 -40 L-38 -86 M22 -40 L38 -86 M40 0 L92 0 M22 40 L38 86 M-22 40 L-38 86 M-40 0 L-92 0"/>
    </g>
    <circle r="96" fill="none" stroke="${PAPEL}" stroke-width="4" opacity="0.8"/>
  </svg>`
}

// ---------- the canvas behind: lattice, glow and boost streaks ----------
const fundo = { cor: KLEIN, cor2: KLEIN, vel: 1, brilho: 0.5 }
const tela = $("#fundo")
const g = tela.getContext("2d")
const rastros = Array.from({ length: 46 }, () => novoRastro(true))
function novoRastro(inicio) {
  return { x: Math.random() * 3000 - 900, y: inicio ? Math.random() * 1600 : 1200 + Math.random() * 400, len: 80 + Math.random() * 380, v: 160 + Math.random() * 520, a: 0.04 + Math.random() * 0.16, w: Math.random() < 0.15 ? 3 : 1.5 }
}
let deriva = 0
function passo(dt) {
  g.fillStyle = NAVY
  g.fillRect(0, 0, 1920, 1080)
  const gl = (x, y, cor, r) => {
    const [cr, cg, cb] = rgb(cor)
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, `rgba(${cr},${cg},${cb},${0.42 * fundo.brilho})`)
    gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`)
    g.fillStyle = gr
    g.fillRect(0, 0, 1920, 1080)
  }
  gl(160, 120, fundo.cor, 1100)
  gl(1760, 960, fundo.cor2, 1100)
  deriva = (deriva + dt * 6) % 72
  g.strokeStyle = "rgba(133,167,255,0.07)"
  g.lineWidth = 2
  g.beginPath()
  for (let k = -1080 - 72; k < 1920 + 72; k += 72) {
    g.moveTo(k + deriva, 0)
    g.lineTo(k + deriva + 1080, 1080)
    g.moveTo(k - deriva + 1080, 0)
    g.lineTo(k - deriva, 1080)
  }
  g.stroke()
  for (const r of rastros) {
    const d = r.v * fundo.vel * dt
    r.x += d * 0.7071
    r.y -= d * 0.7071
    if (r.y + r.len < -200 || r.x > 2300) Object.assign(r, novoRastro(false))
    const lg = r.len * (0.6 + fundo.vel * 0.4)
    const gr = g.createLinearGradient(r.x, r.y, r.x - lg * 0.7071, r.y + lg * 0.7071)
    gr.addColorStop(0, `rgba(133,167,255,${Math.min(0.6, r.a * (0.6 + fundo.vel * 0.5))})`)
    gr.addColorStop(1, "rgba(133,167,255,0)")
    g.strokeStyle = gr
    g.lineWidth = r.w
    g.beginPath()
    g.moveTo(r.x, r.y)
    g.lineTo(r.x - lg * 0.7071, r.y + lg * 0.7071)
    g.stroke()
  }
}

// ---------- the wipe ----------
const cortina = $("#cortina")
function varrer(cores) {
  cortina.innerHTML = ""
  const faixas = cores.map((c, i) => {
    const f = h("i")
    f.style.background = c
    f.style.zIndex = String(10 - i)
    cortina.appendChild(f)
    return f
  })
  const voo = h("div", "voo", `<i class="chama"></i><i class="risco r1"></i><i class="risco r2"></i><i class="risco r3"></i>${bolaSVG(PAPEL)}`)
  cortina.appendChild(voo)
  const tl = gsap.timeline().timeScale(1.35)
  tl.call(() => som.tocar("whoosh"), null, 0)
  tl.call(() => som.tocar("boost"), null, 0)
  tl.to(fundo, { vel: 7, duration: 0.35, ease: "power2.in" }, 0)
  tl.fromTo(voo, { x: -900, y: 260 }, { x: 2300, y: -160, duration: 0.85, ease: "power2.in" }, 0)
  tl.fromTo(voo.querySelector(".bola"), { rotation: 0 }, { rotation: 900, duration: 0.85, ease: "none" }, 0)
  tl.fromTo(faixas, { x: -1900 }, { x: 260, duration: 0.55, ease: "power3.in", stagger: 0.06 }, 0)
  tl.addLabel("coberto", 0.55 + 0.06 * (faixas.length - 1))
  tl.to(faixas, { x: 2700, duration: 0.6, ease: "power3.out", stagger: { each: 0.06, from: "end" } }, "coberto")
  tl.to(fundo, { vel: 1, duration: 1.2, ease: "power2.out" }, "coberto")
  return tl
}
function flash(tl, em, forca = 0.55) {
  tl.fromTo("#flash", { opacity: forca }, { opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }, em)
}
function tremer(tl, em, forca = 14) {
  tl.to(cenasEl, { keyframes: [{ x: forca, y: -forca * 0.6 }, { x: -forca * 0.8, y: forca * 0.5 }, { x: forca * 0.5, y: forca * 0.4 }, { x: -forca * 0.3, y: -forca * 0.2 }, { x: 0, y: 0 }], duration: 0.32, ease: "none" }, em)
}

// ---------- the data ----------
// Three tries: a hiccup of the API's used to leave the match without its pre-show.
const pedir = async (url) => {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(6000) })
      if (r.ok) return await r.json()
      if (r.status < 500 && r.status !== 429) return null
    } catch {}
    await new Promise((r) => setTimeout(r, 400 * (i + 1)))
  }
  return null
}

/** A kept draw as it stood before match `pid`: the matches of earlier rounds as played, the rest not yet. */
function antesDa(d, pid) {
  const p = d.partidas.find((x) => x.id === pid)
  if (!p) return null
  const antes = (x) => x.rodada < p.rodada || (p.rodada === x.rodada && !p.terceiro && x.terceiro)
  return {
    ...d,
    campeao: null,
    agora: pid,
    partidas: d.partidas.map((x) => (antes(x) ? x : { ...x, jogos: [], vencedor: null })),
  }
}

async function carregar() {
  const [disp, par] = await Promise.all([pedir(`${SIGMA_API}/disputas`), pedir(`${SIGMA_API}/pareamento`)])
  let ds = disp?.disputas ?? []
  let sorteio = par?.sorteio ?? null
  let pid = null
  const ranks = { ...(par?.ranks ?? {}) }
  // A kept draw's match as it was (?disputa=), or the demo: the latest tournament's first match.
  const kept = P.get("disputa") ?? (P.has("demo") ? ds.find((d) => d.formato.tipo === "torneio")?.id : null)
  if (kept) {
    const d = ds.find((x) => x.id === kept)
    if (d) {
      pid = P.get("partida") ?? [...d.partidas].filter((x) => !x.terceiro).sort((x, y) => x.rodada - y.rodada || x.id.localeCompare(y.id))[0]?.id
      sorteio = { ...antesDa(d, pid), ranks: { ...ranks, ...(d.ranks ?? {}) } }
      ds = [sorteio, ...ds.filter((x) => x.em < d.em)]
    }
  } else if (P.get("partida")) pid = P.get("partida").split("/").pop()
  const m = E.partidaDoSorteio(sorteio, pid)
  if (!m) return null
  Object.assign(ranks, sorteio.ranks ?? {})
  const logins = [...m.a.logins, ...m.b.logins]
  const todosDoSorteio = [...new Set(sorteio.times.flatMap((t) => t.logins))]
  const [sig, apar] = await Promise.all([pedir(`${SIGMA_API}/sigmas?logins=${todosDoSorteio.join(",")}`), pedir(`${API}/torcedores?logins=${todosDoSorteio.join(",")}`)])
  // The in-game name each one played with last (the games keep it), else the dock's nick for them.
  const nicks = new Map()
  for (const d of [...ds].reverse()) for (const p of d.partidas) for (const j of p.jogos ?? []) for (const x of j.jogadores ?? []) if (x.login && x.nome && x.nome !== x.login) nicks.set(x.login, x.nome)
  for (const [nick, login] of Object.entries(par?.nicks ?? {})) if (!nicks.has(login)) nicks.set(login, nick)
  const fichas = new Map()
  for (const [lado, outro] of [
    [m.a, m.b],
    [m.b, m.a],
  ])
    for (const l of lado.logins) fichas.set(l, E.ficha(ds, l, outro.logins))
  // The player to watch on each side.
  const olho = new Set([E.destaque(m.a.logins.map((l) => fichas.get(l))), E.destaque(m.b.logins.map((l) => fichas.get(l)))].filter(Boolean).map((f) => f.login))
  return {
    ds,
    sorteio,
    m,
    fichas,
    olho,
    ranks,
    nicks,
    sigmas: sig ?? {},
    aparencias: apar ?? {},
    confronto: E.confronto(ds, m.a.logins, m.b.logins),
    abre: E.comecando(sorteio) && ordemDe(sorteio)[0]?.id === m.id,
    sigmaVitoria: par?.sigmaVitoria ?? 5,
  }
}
const ordemDe = (s) =>
  s.partidas.filter((p) => !p.bye && p.a !== null && p.b !== null).sort((p, q) => p.rodada - q.rodada || !!q.terceiro - !!p.terceiro || p.id.localeCompare(q.id, "pt", { numeric: true }))

// ---------- the characters (elenco.js) ----------
// Every figure of the slide being built, let go when it leaves.
let figurasDaCena = []
function personagem(D, login, cls) {
  const caixa = h("div", `personagem ${cls ?? ""}`)
  const r = D.elenco.figura(caixa, login)
  figurasDaCena.push(r)
  return { caixa, r }
}
const rankDo = (D, login) => {
  const r = rankDe(D.ranks[login])
  return r && r.id !== "unranked" ? r : null
}
function rankMedio(D, logins) {
  const vs = logins.map((l) => valorDe(D.ranks[l])).filter((v) => v !== null)
  if (!vs.length) return null
  return rankDoValor(Math.round(vs.reduce((a, b) => a + b, 0) / vs.length))
}
const comCall = () => document.body.classList.contains("com-call")
const nomeDo = (D, login) => (login === E.CANAL ? "Luan" : (D.m.a.nomes[login] ?? D.m.b.nomes[login] ?? D.sorteio.nomes?.[login] ?? login))

// ---------- the slides ----------
// Each returns { el, tl (paused, its entrance), dur (seconds on screen with auto), cores (the wipe's), fundo, musica }.

function cenaAbertura(D) {
  const s = D.sorteio
  const el = h("div", "cena abertura")
  const fitas = [0, 1, 2].map((i) => {
    const f = h("div", "fita display", "CAMPEONATO DA TORCIDA · CAMPEONATO DA TORCIDA · ")
    f.style.top = `${-40 + i * 360}px`
    el.appendChild(f)
    return f
  })
  const agora = new Date(Date.parse(s.em) || Date.now())
  const brt = new Date(agora.getTime() - 3 * 3600e3)
  // A rodízio's people are its first teams, of one; its pairs are made for the matches.
  const deles = s.times.filter((t) => !t.dupla)
  const rodizio = s.formato.estilo === "rodizio"
  const formato = [rodizio ? `Rodízio, ${deles.length} jogadores` : `${deles.length} times`, ladosDe(s.formato), (s.formato.melhorDe ?? 1) > 1 ? `MD${s.formato.melhorDe}` : null].filter(Boolean).join(" · ")
  const titulo = h("div", "titulo")
  const l1 = h("div", "display grande", "Campeonato<br>da torcida")
  const l2 = h("div", "sub", `${DIAS[brt.getUTCDay()]}, ${brt.getUTCDate()} de ${MESES[brt.getUTCMonth()]} · ${esc(formato)}`)
  titulo.append(l1, l2)
  el.appendChild(titulo)
  const anteriores = D.ds.filter((d) => d !== D.sorteio && !d.id.startsWith(`${s.id}#`))

  // then the teams, each with its players and the titles among them
  const times = h("div", "times")
  times.style.setProperty("--n", String(Math.min(4, deles.length)))
  times.appendChild(h("h3", null, rodizio ? "Quem joga" : "Os times"))
  const placas = deles.slice(0, 8).map((t) => {
    const p = h("div", "placa")
    const rostos = h("div", "rostos")
    t.logins.forEach((l, i) => (rostos.appendChild(personagem(D, l).caixa).style.zIndex = String(9 - i)))
    const nTit = t.logins.reduce((n, l) => n + E.campanha(anteriores, l).titulos.length, 0)
    const nome = h("b", null, esc(t.nome))
    p.append(rostos, nome, h("span", null, nTit ? `<em>${nTit} ${nTit === 1 ? "título" : "títulos"}</em> no elenco` : "Sem título no elenco ainda"))
    times.appendChild(p)
    return p
  })
  times.style.visibility = "hidden"
  el.appendChild(times)
  const tl = gsap.timeline({ paused: true })
  fitas.forEach((f, i) => tl.fromTo(f, { x: i % 2 ? -900 : -200 }, { x: i % 2 ? -200 : -900, duration: 16, ease: "none" }, 0))
  tl.call(() => som.tocar("impacto", { pico: 0.8 }), null, 0.15)
  const ch = SplitText.create(l1, { type: "chars", mask: "chars", charsClass: "ch" })
  tl.from(ch.chars, { yPercent: 140, duration: 0.9, ease: "expo.out", stagger: 0.03 }, 0.1)
  flash(tl, 0.15, 0.35)
  tl.from(l2, { x: -60, opacity: 0, duration: 0.8, ease: "expo.out" }, 0.6)
  const T = 2.1
  tl.to(titulo, { y: -80, opacity: 0, duration: 0.4, ease: "power3.in" }, T)
  tl.call(() => som.tocar("whoosh", { dur: 0.5, pico: 0.22 }), null, T)
  tl.set(times, { visibility: "visible" }, T + 0.3)
  tl.from(times.querySelector("h3"), { x: -50, opacity: 0, duration: 0.5, ease: "expo.out" }, T + 0.3)
  placas.forEach((p, i) => {
    const em = T + 0.35 + i * 0.12
    tl.from(p, { x: 120, y: -120, opacity: 0, duration: 0.5, ease: "expo.out" }, em)
    tl.call(() => som.tocar("pop", { nota: i * 2 }), null, em)
  })
  return { el, tl, musica: 3, dur: T + 4.6, cores: [KLEIN, CLARO, PAPEL, NAVY, KLEIN], fundo: [KLEIN, CLARO] }
}

function cenaVS(D) {
  const { m } = D
  const el = h("div", "cena vs")
  const lA = h("div", "lado a")
  const lB = h("div", "lado b")
  lA.style.background = `linear-gradient(135deg, ${LADOS[0]} 30%, ${mistura(LADOS[0], NAVY, 0.55)})`
  lB.style.background = `linear-gradient(315deg, ${LADOS[1]} 30%, ${mistura(LADOS[1], NAVY, 0.55)})`
  el.append(lA, lB)
  const nA = h("div", "nome a display", esc(m.a.nome))
  const nB = h("div", "nome b display", esc(m.b.nome))
  nB.style.color = NAVY
  el.append(nA, nB)
  const medias = [m.a, m.b].map((t, n) => {
    const r = rankMedio(D, t.logins)
    if (!r) return null
    const x = h("div", `media ${n ? "b" : "a"}`, `<img src="${emblema(r.id)}" alt=""><span>Rank médio: ${esc(r.nome)}</span>`)
    if (n) x.style.color = NAVY
    el.appendChild(x)
    return x
  })
  const filas = [m.a, m.b].map((t, n) => {
    const f = h("div", `fila ${n ? "b" : "a"}${t.logins.length > 2 ? " n3" : ""}`)
    const ps = t.logins.map((l, i) => {
      const p = personagem(D, l)
      p.caixa.style.zIndex = String(9 - i) // the first in front of a wide neighbour
      p.caixa.appendChild(h("div", "quem", esc(nomeDo(D, l))))
      f.appendChild(p.caixa)
      return p
    })
    el.appendChild(f)
    return { f, ps, n }
  })
  const anel = h("div", "anel")
  const anel2 = h("div", "anel")
  el.append(anel, anel2)
  const bola = h("div", null, bolaSVG(PAPEL)).firstElementChild
  el.appendChild(bola)
  const xis = h("div", "xis", "<span>×</span>")
  el.appendChild(xis)
  const cacos = Array.from({ length: 30 }, (_, i) => {
    const c = h("i", "caco")
    c.style.background = [LADOS[0], LADOS[1], PAPEL, OURO][i % 4]
    el.appendChild(c)
    return c
  })
  const info = h("div", "info", [m.rodada, m.md > 1 ? `MD${m.md}` : null, D.sigmaVitoria ? `Vale ${D.sigmaVitoria} Σ` : null].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(""))
  el.appendChild(info)

  const tl = gsap.timeline({ paused: true })
  const ajustar = () => {
    caber(nA, 820, 140)
    caber(nB, comCall() ? 560 : 720, 140)
  }
  tl.call(ajustar, null, 0)
  tl.call(() => som.tocar("riser", { dur: 1.0 }), null, 0)
  tl.from(lA, { xPercent: -100, duration: 0.7, ease: "expo.out" }, 0)
  tl.from(lB, { xPercent: 100, duration: 0.7, ease: "expo.out" }, 0)
  tl.from(nA, { x: -700, filter: "blur(18px)", duration: 0.9, ease: "expo.out" }, 0.15)
  tl.from(nB, { x: 700, filter: "blur(18px)", duration: 0.9, ease: "expo.out" }, 0.15)
  tl.from(medias.filter(Boolean), { opacity: 0, y: 20, duration: 0.6, ease: "power2.out" }, 0.6)
  for (const { ps, n } of filas)
    ps.forEach((p, i) => {
      tl.from(p.caixa, { x: n ? 300 : -300, opacity: 0, duration: 1.0, ease: "expo.out" }, 0.2 + i * 0.09)
      tl.call(() => p.r.festa(2200), null, 1.3 + (n * ps.length + i) * 0.25)
    })
  tl.fromTo(bola, { x: -1100, y: -1100, rotation: -360, scale: 0.7 }, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.55, ease: "power3.in" }, 0.45)
  tl.call(() => som.tocar("impacto", { pico: 0.75 }), null, 1.0)
  tl.call(() => som.tocar("explosao", { pico: 0.22 }), null, 1.0)
  tl.call(() => som.musica("nivel", 3), null, 1.0)
  cacos.forEach((c, i) => {
    const ang = (i / cacos.length) * Math.PI * 2 + (i % 3) * 0.21
    const raio = 380 + ((i * 137) % 520)
    tl.fromTo(c, { x: 0, y: 0, rotation: 45, scale: 0.4, opacity: 1 }, { x: Math.cos(ang) * raio, y: Math.sin(ang) * raio, rotation: 45 + ((i * 97) % 360), scale: 1 + (i % 4) * 0.35, opacity: 0, duration: 1.1 + (i % 5) * 0.12, ease: "expo.out" }, 1.0)
  })
  flash(tl, 1.0, 0.7)
  tremer(tl, 1.0, 18)
  tl.to(bola, { scale: 0, rotation: 200, duration: 0.25, ease: "back.in(2)" }, 1.02)
  tl.fromTo(anel, { scale: 1, opacity: 1 }, { scale: 90, opacity: 0, borderWidth: 1, duration: 0.9, ease: "expo.out" }, 1.0)
  tl.fromTo(anel2, { scale: 1, opacity: 0.8 }, { scale: 60, opacity: 0, borderWidth: 1, duration: 1.1, ease: "expo.out" }, 1.1)
  tl.from(xis.firstChild, { scale: 3, opacity: 0, duration: 0.6, ease: "expo.out" }, 1.0)
  tl.from(info.children, { y: 90, duration: 0.6, ease: "expo.out", stagger: 0.08 }, 1.3)
  tl.call(() => som.tocar("brilho", { base: -5 }), null, 1.35)
  return { el, tl, ajustar, dur: 5, musica: 3, cores: [LADOS[0], PAPEL, LADOS[1], NAVY, KLEIN], fundo: [LADOS[0], LADOS[1]] }
}

/** A player in a few seconds: their character, rank, the one thing worth saying (E.manchete) and three numbers. */
function cenaFicha(D, login, n) {
  const time = n ? D.m.b : D.m.a
  const cor = LADOS[n]
  const f = D.fichas.get(login)
  const nome = nomeDo(D, login)
  const el = h("div", "cena ficha")
  el.style.setProperty("--cor-clara", mistura(cor, PAPEL, 0.45))
  const faixa = h("div", "faixa")
  faixa.style.background = `linear-gradient(160deg, ${cor}, ${mistura(cor, NAVY, 0.6)})`
  faixa.appendChild(h("div", "letra display", esc(nome.trim()[0]?.toUpperCase() ?? "")))
  const grande = personagem(D, login, "grande-personagem")
  el.append(faixa, grande.caixa)

  const dir = h("div", "direita")
  const de = h("div", "de", esc(time.nome))
  if (D.olho.has(login) && !f.estreante) de.insertAdjacentHTML("beforeend", ` <span class="olho">Pra ficar de olho</span>`)
  const nomeEl = h("div", "nome display", esc(nome))
  const r = rankDo(D, login)
  const sub = h("div", "linha-sub", r ? `<img src="${emblema(r.id)}" alt=""><b>${esc(r.nome)}</b>` : `<b>Sem rank</b>`)
  const m = D.manchetes.get(login)
  const man = h("div", "manchete", `<b class="display num">${esc(m.valor)}</b><span>${esc(m.texto)}</span>`)
  dir.append(de, nomeEl, sub, man)

  const sg = D.sigmas[login]
  const pj = (k) => E.porJogo(f, k)
  const numeros = f.estreante
    ? [
        ["lives", sg?.lives ?? 0, sg?.lives === 1 ? "live na torcida" : "lives na torcida"],
        ["sigma", sg?.sigma ?? 0, "Σ"],
      ]
    : [
        ["titulos", f.titulos.length, f.titulos.length === 1 ? "título" : "títulos"],
        ["vitorias", 100 * (E.aproveitamento(f) ?? 0), `de vitórias em ${f.jogos} ${f.jogos === 1 ? "jogo" : "jogos"}`, 0, "%"],
        ["gols", pj("gols"), "gols por jogo", 1],
        ["defesas", pj("defesas"), "defesas por jogo", 1],
        ["assistencias", pj("assistencias"), "assistências por jogo", 1],
      ]
  // what the headline already says isn't said again, nor an empty shelf
  const tiles = h("div", "tiles")
  const anima = numeros
    .filter(([tipo, v]) => tipo !== m.tipo && v !== null && v > 0)
    .slice(0, 3)
    .map(([, v, rot, dec = 0, sufixo = ""]) => {
      const x = h("div", "tile", `<b class="num">0</b><span>${rot}</span>`)
      tiles.appendChild(x)
      return [x, v, dec, sufixo]
    })
  el.append(dir, tiles)

  const tl = gsap.timeline({ paused: true })
  tl.call(() => {
    caber(nomeEl, 1080, 170)
    caber(man.firstChild, 1080, 250)
  }, null, 0)
  tl.from(faixa, { clipPath: "polygon(0 0, 0px 0, 0px 1080px, 0 1080px)", duration: 0.5, ease: "expo.out" }, 0)
  tl.from(faixa.querySelector(".letra"), { x: -200, opacity: 0, duration: 0.8, ease: "expo.out" }, 0.1)
  tl.from(grande.caixa, { x: -420, y: 120, opacity: 0, duration: 0.6, ease: "expo.out" }, 0.05)
  tl.fromTo(grande.caixa.firstChild, { scale: 1 }, { scale: 1.05, duration: 5, ease: "none" }, 0.3)
  tl.call(() => som.tocar("impacto", { pico: 0.45, grave: 1.4 }), null, 0.2)
  tl.call(() => grande.r.festa(1900), null, 0.45)
  tl.from(de, { x: 40, opacity: 0, duration: 0.4, ease: "expo.out" }, 0.1)
  const ch = SplitText.create(nomeEl, { type: "chars", mask: "chars", charsClass: "ch" })
  tl.from(ch.chars, { yPercent: 140, duration: 0.5, ease: "expo.out", stagger: 0.018 }, 0.15)
  tl.from(sub, { x: 60, opacity: 0, duration: 0.4, ease: "expo.out" }, 0.35)
  tl.from(man.firstChild, { scale: 1.9, opacity: 0, duration: 0.45, ease: "expo.out" }, 0.8)
  tl.from(man.lastChild, { x: 60, opacity: 0, duration: 0.4, ease: "expo.out" }, 0.95)
  tl.call(() => som.tocar("brilho", { base: 3 }), null, 0.85)
  tremer(tl, 0.85, 8)
  anima.forEach(([x, v, dec, sufixo], i) => {
    tl.from(x, { y: 70, opacity: 0, duration: 0.45, ease: "expo.out" }, 1.2 + i * 0.08)
    contar(tl, x.firstChild, v, { em: 1.2 + i * 0.08, dur: 0.7, dec, sufixo, ticks: 2, nota: i * 2 })
  })
  return { el, tl, musica: 2, dur: 4.2, cores: [cor, PAPEL, NAVY], fundo: [cor, LADOS[1 - n]] }
}

/** The two teams' numbers, over what they did against each other: the last slide. */
function cenaDuelo(D) {
  const { m } = D
  const c = D.confronto
  const [ta, tb] = [m.a, m.b].map((t) => E.doTime(t.logins.map((l) => D.fichas.get(l))))
  if (!ta.jogos && !tb.jogos) return null
  const el = h("div", "cena duelo")
  const topo = h("div", "topo eyebrow-pj", c.jogos ? `${c.jogos} ${c.jogos === 1 ? "jogo" : "jogos"} entre esses jogadores` : "Entre esses jogadores")
  const placar = h("div", `placar${c.jogos ? "" : " vazio"}`, `<div class="t a">${esc(m.a.nome)}</div><div class="n display num">${c.jogos ? "<span>0</span><i>–</i><span>0</span>" : "Primeiro<br>encontro"}</div><div class="t b">${esc(m.b.nome)}</div>`)
  el.append(topo, placar)
  const ra = rankMedio(D, m.a.logins)
  const rb = rankMedio(D, m.b.logins)
  const porJogo = (t) => (t.comNumeros ? t.gols / t.comNumeros : null)
  const vitorias = (t) => (t.jogos ? t.vitorias / t.jogos : null)
  const inteiro = (v) => fmt(v)
  const linhas = [
    ["Rank médio", ra?.valor ?? null, rb?.valor ?? null, (v, n) => `<img src="${emblema([ra, rb][n].id)}" alt="">${esc([ra, rb][n].nome)}`],
    ["Títulos", ta.titulos, tb.titulos, inteiro],
    ["Vitórias", vitorias(ta), vitorias(tb), (v) => `${Math.round(v * 100)}%`],
    ["Gols por jogo", porJogo(ta), porJogo(tb), (v) => fmt(v, 1)],
  ].filter(([, a, b]) => a || b)
  const caixa = h("div", "linhas")
  const els = linhas.map(([rot, va, vb, f]) => {
    const maior = Math.max(va ?? 0, vb ?? 0)
    const lado = (v, n) => {
      const x = h("div", `lado ${n ? "b" : "a"}${v === maior && va !== vb ? " ganha" : ""}`, `<i></i><b class="num">${v === null ? "–" : f(v, n)}</b>`)
      x.style.setProperty("--p", String((v ?? 0) / maior))
      return x
    }
    const linha = h("div", "linha")
    linha.append(lado(va, 0), h("div", "rotulo", esc(rot)), lado(vb, 1))
    caixa.appendChild(linha)
    return linha
  })
  el.appendChild(caixa)
  const tl = gsap.timeline({ paused: true })
  tl.from(topo, { y: -40, opacity: 0, duration: 0.4, ease: "expo.out" }, 0)
  tl.from(placar.querySelectorAll(".t"), { x: (i) => (i ? 200 : -200), opacity: 0, duration: 0.6, ease: "expo.out" }, 0.05)
  tl.from(placar.querySelector(".n"), { scale: 1.8, opacity: 0, duration: 0.5, ease: "expo.out" }, 0.15)
  tl.call(() => som.tocar("impacto", { pico: 0.55 }), null, 0.2)
  if (c.jogos) {
    const [na, nb] = placar.querySelectorAll(".n span")
    contar(tl, na, c.a, { em: 0.25, dur: 0.7, ticks: 3 })
    contar(tl, nb, c.b, { em: 0.25, dur: 0.7, ticks: 3, nota: 4 })
  }
  els.forEach((l, i) => {
    const em = 0.7 + i * 0.16
    tl.from(l.querySelector(".rotulo"), { opacity: 0, duration: 0.3 }, em)
    tl.from(l.querySelectorAll("i"), { scaleX: 0, transformOrigin: (k) => (k ? "0 50%" : "100% 50%"), duration: 0.6, ease: "expo.out" }, em)
    tl.from(l.querySelectorAll("b"), { opacity: 0, y: 16, duration: 0.35 }, em + 0.08)
    tl.call(() => som.tocar("tick", { nota: i * 2, pico: 0.06 }), null, em)
  })
  return { el, tl, musica: 3, dur: 5.2, cores: [LADOS[0], PAPEL, LADOS[1], NAVY, KLEIN], fundo: [LADOS[0], LADOS[1]] }
}

// ---------- the running order ----------
function roteiro(D) {
  const seg = []
  if (D.abre) seg.push({ nome: "Abertura", cenas: [{ nome: "Abertura do campeonato", f: () => cenaAbertura(D) }] })
  const cenas = [{ nome: "Os times", f: () => cenaVS(D) }]
  for (const [n, t] of [D.m.a, D.m.b].entries()) for (const l of t.logins) cenas.push({ nome: `Ficha: ${nomeDo(D, l)}`, f: () => cenaFicha(D, l, n) })
  cenas.push({ nome: "Frente a frente nos números", f: () => cenaDuelo(D) })
  seg.push({ nome: `${D.m.a.nome} × ${D.m.b.nome}`, cenas })
  const fila = []
  seg.forEach((sg, si) => sg.cenas.forEach((c) => fila.push({ ...c, si })))
  return { seg, fila }
}

// ---------- the player ----------
// As the RLCS pre-show's: every slide plays its entrance, then holds for its reading time (auto) or until ▶; ⏸
// freezes the countdown, +5 s adds to it. Embedded in the Campeonato scene it plays while the scene is on the air (the
// scene says so) and tells the scene when it's over.
let D, R
let atual = -1
let vivo = null
let terminou = false
let segurando = null
let pausado = false
let noAr = !EMBUTIDO
let tocou = false
let carregado = false

function proximoValido(k, dir) {
  while (k >= 0 && k < R.fila.length) {
    if (R.fila[k].cache === undefined) {
      const antes = figurasDaCena
      figurasDaCena = []
      const c = R.fila[k].f()
      if (c) c.retratos = figurasDaCena
      else figurasDaCena.forEach((r) => r.largar())
      figurasDaCena = antes
      R.fila[k].cache = c
    }
    if (R.fila[k].cache) return k
    k += dir
  }
  return -1
}
function segurar(seg, depois) {
  soltar()
  const hd = { total: seg, restante: seg, depois, tween: null }
  segurando = hd
  if (vivo) vivo.tl.timeScale(1)
  if (auto && !pausado) correr(hd)
  medir(true)
}
function correr(hd) {
  hd.tween?.kill()
  hd.tween = gsap.to(hd, {
    restante: 0,
    duration: Math.max(0.05, hd.restante),
    ease: "none",
    onUpdate: medir,
    onComplete: () => {
      if (segurando !== hd) return
      segurando = null
      hd.depois()
      medir(true)
    },
  })
}
function soltar() {
  segurando?.tween?.kill()
  segurando = null
}
function ir(k, dir = 1) {
  k = proximoValido(k, dir)
  if (k < 0) return
  soltar()
  terminou = false
  const item = R.fila[k]
  const nova = item.cache
  item.cache = undefined // built again next time it's shown
  const antiga = vivo
  atual = k
  // the hold starts with the entrance and lasts its time on screen, at least long enough to read it
  const fim = Math.max(nova.dur, lerSlide(nova.el)) * RITMO
  nova.tl.call(() => segurar(fim, avancar), null, 0.001)
  if (!tocou) {
    tocou = true
    som.musica("iniciar")
  }
  som.musica("nivel", nova.musica ?? 2)
  const montar = () => {
    cenasEl.appendChild(nova.el)
    nova.ajustar?.()
    gsap.to(fundo, { cor: nova.fundo?.[0] ?? KLEIN, cor2: nova.fundo?.[1] ?? KLEIN, duration: 1.2 })
    gsap.fromTo(nova.el, { scale: 1 }, { scale: 1.03, duration: 40, ease: "none" })
    nova.tl.play(0)
  }
  if (antiga) {
    antiga.tl.pause()
    const w = varrer(nova.cores)
    w.call(
      () => {
        antiga.tl.kill()
        antiga.el.remove()
        antiga.retratos?.forEach((r) => r.largar())
        montar()
      },
      null,
      w.labels.coberto,
    )
  } else montar()
  vivo = nova
  // the next slide built ahead
  proximoValido(k + 1, 1)
  medir(true)
}
function avancar() {
  const prox = proximoValido(atual + 1, 1)
  if (prox < 0) return terminar()
  ir(prox)
}
function terminar() {
  soltar()
  terminou = true
  som.musica("parar", 4)
  medir(true)
  avisarFim()
}
const avisarFim = () => EMBUTIDO && parent.postMessage({ prejogo: "fim", chave: D?.m.chave ?? null }, location.origin)
/** Plays from the first slide, once it's on the air and everything it needs is here. */
function comecar() {
  if (tocou || !carregado || !noAr) return
  if (!R) return avisarFim()
  document.body.classList.remove("carregando")
  ir(0)
}
function noArAgora(sim) {
  noAr = sim
  som.suspender(!sim)
  if (sim) gsap.globalTimeline.resume()
  else gsap.globalTimeline.pause()
  if (sim) comecar()
  medir(true)
}

// ---------- the boost gauge and the dock's state ----------
const medidor = $("#medidor")
const arco = medidor.querySelector(".cheio")
const valor = medidor.querySelector("b")
const ARCO = 2 * Math.PI * 62 * 0.75
let escrito = ""
function medir(forcar) {
  if (!R) return
  let frac = 1
  let texto = ""
  const pos = atual + 1
  if (terminou) {
    frac = 0
    texto = "0"
  } else if (segurando && auto && !pausado) {
    frac = segurando.restante / segurando.total
    texto = String(Math.ceil(frac * 100))
  } else if (pausado) texto = "II"
  else if (auto) texto = "100"
  else texto = `${pos}/${R.fila.length}`
  medidor.classList.toggle("texto", texto.length > 3 || texto.includes("/"))
  arco.style.strokeDashoffset = String(ARCO * (1 - frac))
  if (valor.textContent !== texto) valor.textContent = texto
  const proxK = atual + 1 < R.fila.length ? atual + 1 : -1
  const estado = {
    partida: D.m.chave,
    cena: R.fila[atual]?.nome ?? "",
    posicao: `${Math.max(pos, 0)}/${R.fila.length}`,
    proxima: proxK >= 0 ? R.fila[proxK].nome : "",
    auto,
    pausado,
    terminou,
    noAr,
    restante: segurando && auto ? Math.ceil(segurando.restante) : null,
  }
  const txt = JSON.stringify(estado)
  if (!forcar && txt === escrito) return
  escrito = txt
  if (CAPTURA || P.has("demo")) return
  try {
    localStorage.setItem("campeonato:prejogo:estado", JSON.stringify({ ...estado, em: Date.now() }))
  } catch {}
}
// Now and then too, so the dock sees the page is there while it waits for the air.
setInterval(() => medir(true), 5000)
function comando(c) {
  if (!c?.acao || !R) return
  if (c.acao === "proximo") {
    if (terminou) return
    if (segurando) {
      const hd = segurando
      soltar()
      hd.depois()
    } else vivo?.tl.timeScale(8)
  } else if (c.acao === "anterior") ir(Math.max(0, atual - 1), -1)
  else if (c.acao === "inicio") ir(0)
  else if (c.acao === "auto") {
    auto = c.valor ?? !auto
    if (segurando) {
      segurando.tween?.kill()
      segurando.restante = segurando.total
      if (auto && !pausado) correr(segurando)
    }
  } else if (c.acao === "pausar") {
    pausado = c.valor ?? !pausado
    if (segurando) {
      if (pausado) segurando.tween?.kill()
      else if (auto) correr(segurando)
    }
  } else if (c.acao === "mais") {
    if (segurando) {
      segurando.restante += c.s ?? 5
      segurando.total = Math.max(segurando.total, segurando.restante)
      if (auto && !pausado) correr(segurando)
    }
  } else if (c.acao === "musica") {
    som.musica("volume", c.valor)
    try {
      localStorage.setItem("campeonato:prejogo:musica", String(c.valor))
    } catch {}
  }
  medir(true)
}
addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") comando({ acao: "proximo" })
  else if (e.key === "ArrowLeft") comando({ acao: "anterior" })
  else if (e.key === " ") comando({ acao: "pausar" })
  else if (e.key === "a") comando({ acao: "auto" })
  else if (e.key === "+") comando({ acao: "mais" })
})
addEventListener("storage", (e) => {
  if (e.key !== "campeonato:prejogo" || !e.newValue) return
  try {
    comando(JSON.parse(e.newValue))
  } catch {}
})
// The Campeonato scene says when it's on the air (OBS's event reaches only the top page).
// With the booth on (the call's cards over the camera, x 28 to 520, y 540 to 760), the page stays whole and what sits in
// that corner moves (prejogo.html, body.com-call); until 2026-12-29 the scene shrank the whole page to 70%.
addEventListener("message", ({ origin, data }) => {
  if (origin !== location.origin) return
  if (data?.prejogo === "ativo") noArAgora(!!data.sim)
  else if (data?.prejogo === "call") {
    document.body.classList.toggle("com-call", !!data.sim)
    vivo?.ajustar?.()
  }
})

// ---------- start ----------
/** Everything the pre-show needs, behind the waiting card: the data, then its characters, the match's own first. */
async function preparar() {
  const espera = $("#espera")
  D = await carregar()
  if (!D) {
    espera.querySelector("b").textContent = "Nenhuma partida agora"
    return
  }
  D.elenco = criarElenco(D.aparencias)
  // one headline each, the kinds spread over the match
  const usados = {}
  D.manchetes = new Map()
  for (const t of [D.m.a, D.m.b])
    for (const l of t.logins) {
      const x = E.manchete(D.fichas.get(l), { seguidas: E.sequencia(D.ds, l), companheiros: t.logins.filter((o) => o !== l), usados, nome: (o) => nomeDo(D, o) })
      usados[x.tipo] = (usados[x.tipo] ?? 0) + 1
      D.manchetes.set(l, x)
    }
  espera.querySelector("b").textContent = `${D.m.a.nome} × ${D.m.b.nome}`
  caber(espera.querySelector("b"), 1240, 96)
  const daPartida = [...D.m.a.logins, ...D.m.b.logins]
  const quem = [...new Set([...daPartida, ...(D.abre ? D.sorteio.times.slice(0, 8).flatMap((t) => t.logins) : [])])]
  const barra = () => espera.style.setProperty("--p", String(Math.max(0.06, D.elenco.feitos(quem) / quem.length)))
  // (the others of the draw are only in its opening's cards)
  quem.forEach((l) => D.elenco.pedir(l, daPartida.includes(l) ? 730 : 400).pronto.then(barra))
  await D.elenco.prontos(quem, ESPERA_MAX)
  R = roteiro(D)
  proximoValido(0, 1)
}
// Never held longer than this for a character that won't come: it plays, and they show up when they're done.
const ESPERA_MAX = CAPTURA ? 60_000 : 20_000

if (!CAPTURA) gsap.ticker.add((t, dt) => noAr && passo(Math.min(dt, 100) / 1000))
passo(0)
await document.fonts.ready
await preparar()
carregado = true
if (R) window.__prejogo = { D, R, comando, get atual() { return atual }, get terminou() { return terminou } }
if (CAPTURA && R) {
  gsap.ticker.remove(gsap.updateRoot)
  const base = gsap.ticker.time
  let ultimo = 0
  let agora = 0
  som.definirRelogio(() => agora)
  window.__captura = {
    avancar(t) {
      agora = t
      gsap.updateRoot(base + t)
      passo(Math.max(0, t - ultimo))
      ultimo = t
      return terminou
    },
    som: () => som.registro,
    renderizarSom: (dur) => renderizar(som.registro, dur, VOLUME, MUSICA),
  }
}
comecar()
window.__pronto = true
