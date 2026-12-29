// The viewers' tournament pre-show (prejogo.html has what it is and its parameters). The RLCS pre-show's grammar
// (fitas/kit/motor.js, from the RLCS pre-show: a GSAP timeline per slide, the 45° wipe with the ball on boost, the lattice and
// streaks behind, its sounds and music) over the chat's own: the 3D characters, the ranks from !rank, and every
// number from the draws kept (estatisticas.js).
import { criarSom, renderizar } from "../fitas/kit/som.js"
import * as E from "./estatisticas.js"
import { lookDe, poseDaFesta, retrato } from "../fas3d.js"
import { emblema, rankDe, rankDoValor, valorDe } from "../rank/rank-rl.js"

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
const encaixar = () => (palco.style.transform = `scale(${innerWidth / 1920})`)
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
const lerSlide = (el) => (2 + contarPalavras(el.textContent) * 0.16) * RITMO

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
  const tl = gsap.timeline()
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
const pedir = async (url) => {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) })
    return r.ok ? await r.json() : null
  } catch {
    return null
  }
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
  // What they did in this draw so far (an earlier round), and the player to watch on each side.
  const doSorteio = ds.find((d) => d.id === `${sorteio.id}#${sorteio.revanches ?? 0}` || d === sorteio)
  const hoje = new Map(logins.map((l) => [l, doSorteio ? E.campanha([doSorteio], l) : null]))
  const olho = new Set([E.destaque(m.a.logins.map((l) => fichas.get(l))), E.destaque(m.b.logins.map((l) => fichas.get(l)))].filter(Boolean).map((f) => f.login))
  return {
    ds,
    sorteio,
    m,
    fichas,
    hoje,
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

// ---------- the characters ----------
// Every character of the page, let go when its slide leaves.
let retratosDaCena = []
function personagem(D, login, cls, { altura, quadro = "inteiro", festa = null } = {}) {
  const caixa = h("div", `personagem ${cls ?? ""}`)
  caixa.appendChild(h("div", "pose"))
  const look = lookDe(D.aparencias[login] ?? null, login)
  const r = retrato(caixa, look, { poses: ["parado", poseDaFesta(look.fes), "cima", "palmas"], altura, quadro })
  retratosDaCena.push(r)
  return { caixa, r, festa }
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
  const formato = [rodizio ? `Rodízio, ${deles.length} jogadores` : `${deles.length} times`, `${s.formato.tam}v${s.formato.tam}`, (s.formato.melhorDe ?? 1) > 1 ? `MD${s.formato.melhorDe}` : null].filter(Boolean).join(" · ")
  const titulo = h("div", "titulo")
  const l1 = h("div", "display grande", "Campeonato<br>da torcida")
  const l2 = h("div", "sub", `${DIAS[brt.getUTCDay()]}, ${brt.getUTCDate()} de ${MESES[brt.getUTCMonth()]} · ${esc(formato)}`)
  titulo.append(l1, l2)
  el.appendChild(titulo)
  // the history so far: draws, games, goals, champions
  const anteriores = D.ds.filter((d) => d !== D.sorteio && !d.id.startsWith(`${s.id}#`))
  const jogos = anteriores.flatMap((d) => d.partidas.flatMap((p) => p.jogos ?? []))
  const gols = jogos.reduce((n, j) => n + j.a + j.b, 0)
  const campeoes = new Set(E.titulos(anteriores).flatMap((t) => t.time.logins))
  const contas = h("div", "contas")
  const itens = [
    [anteriores.length, "sorteios até hoje"],
    [jogos.length, "jogos"],
    [gols, "gols"],
    [campeoes.size, "campeões"],
  ].map(([v, r]) => {
    const c = h("div", "conta", `<b class="num">0</b><span>${r}</span>`)
    contas.appendChild(c)
    return [c, v]
  })
  el.appendChild(contas)

  // then the teams, each with its players and the titles among them
  const times = h("div", "times")
  times.style.setProperty("--n", String(Math.min(4, deles.length)))
  times.appendChild(h("h3", null, rodizio ? "Quem joga" : "Os times"))
  const placas = deles.slice(0, 8).map((t) => {
    const p = h("div", "placa")
    const rostos = h("div", "rostos")
    for (const l of t.logins) rostos.appendChild(personagem(D, l, "", { altura: 250, quadro: "alto" }).caixa)
    const nTit = t.logins.reduce((n, l) => n + E.campanha(anteriores, l).titulos.length, 0)
    const nome = h("b", null, esc(t.nome))
    p.append(rostos, nome, h("span", null, nTit ? `<em>${nTit} ${nTit === 1 ? "título" : "títulos"}</em> no elenco` : "Sem título no elenco ainda"))
    times.appendChild(p)
    return p
  })
  times.style.visibility = "hidden"
  el.appendChild(times)
  // who already lifted the cup, among those playing today
  const doDia = [...new Set(s.times.flatMap((t) => t.logins))]
  const comTitulo = doDia
    .map((l) => ({ l, n: E.campanha(anteriores, l).titulos.length }))
    .filter((x) => x.n && x.l !== E.CANAL)
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
  const faixa = h("div", "campeoes")
  if (comTitulo.length) {
    faixa.appendChild(h("p", null, "Já levantaram a taça"))
    for (const { l, n } of comTitulo) {
      const c = h("div", "campeao-chip")
      c.append(personagem(D, l, "", { altura: 150, quadro: "cabeca" }).caixa, h("div", null, `<b>${esc(nomeDo(D, l))}</b><small>${n} ${n === 1 ? "título" : "títulos"}</small>`))
      faixa.appendChild(c)
    }
  }
  faixa.style.visibility = "hidden"
  el.appendChild(faixa)

  const tl = gsap.timeline({ paused: true })
  fitas.forEach((f, i) => tl.fromTo(f, { x: i % 2 ? -900 : -200 }, { x: i % 2 ? -200 : -900, duration: 16, ease: "none" }, 0))
  tl.call(() => som.tocar("impacto", { pico: 0.8 }), null, 0.15)
  const ch = SplitText.create(l1, { type: "chars", mask: "chars", charsClass: "ch" })
  tl.from(ch.chars, { yPercent: 140, duration: 0.9, ease: "expo.out", stagger: 0.03 }, 0.1)
  flash(tl, 0.15, 0.35)
  tl.from(l2, { x: -60, opacity: 0, duration: 0.8, ease: "expo.out" }, 0.6)
  itens.forEach(([c, v], i) => {
    tl.from(c, { y: 60, opacity: 0, duration: 0.7, ease: "expo.out" }, 1.0 + i * 0.12)
    contar(tl, c.querySelector("b"), v, { em: 1.0 + i * 0.12, dur: 1.4, nota: i * 2 })
  })
  tl.call(() => som.tocar("brilho"), null, 2.3)
  const T = 5.2
  tl.to([titulo, contas], { y: -80, opacity: 0, duration: 0.6, ease: "power3.in" }, T)
  tl.call(() => som.tocar("whoosh", { dur: 0.5, pico: 0.22 }), null, T)
  tl.set([times, faixa], { visibility: "visible" }, T + 0.5)
  tl.from(times.querySelector("h3"), { x: -50, opacity: 0, duration: 0.6, ease: "expo.out" }, T + 0.5)
  placas.forEach((p, i) => {
    const em = T + 0.6 + i * 0.15
    tl.from(p, { x: 120, y: -120, opacity: 0, duration: 0.6, ease: "expo.out" }, em)
    tl.call(() => som.tocar("pop", { nota: i * 2 }), null, em)
  })
  if (comTitulo.length) {
    tl.from(faixa.children, { y: 50, opacity: 0, duration: 0.6, ease: "expo.out", stagger: 0.12 }, T + 1.6)
    tl.call(() => som.tocar("brilho", { base: 4 }), null, T + 1.8)
  }
  return { el, tl, musica: 3, dur: T + 9, cores: [KLEIN, CLARO, PAPEL, NAVY, KLEIN], fundo: [KLEIN, CLARO] }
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
    const ps = t.logins.map((l) => {
      const p = personagem(D, l, "", { altura: 450 })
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
  const contagem = h("div", "contagem display", "<span>3</span><span>2</span><span>1</span>")
  el.appendChild(contagem)
  const info = h("div", "info", [m.rodada, m.md > 1 ? `MD${m.md}` : null, D.sigmaVitoria ? `Vale ${D.sigmaVitoria} Σ` : null].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(""))
  el.appendChild(info)

  const tl0 = gsap.timeline({ paused: true })
  const K = 1.6
  tl0.call(() => som.musica("nivel", 0), null, 0)
  ;[...contagem.children].forEach((n, i) => {
    tl0.fromTo(n, { scale: 2.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "expo.out" }, 0.1 + i * 0.45)
    tl0.to(n, { scale: 0.6, opacity: 0, duration: 0.2, ease: "power2.in" }, 0.4 + i * 0.45)
    tl0.call(() => som.tocar("pop", { nota: i === 2 ? 7 : 0, pico: 0.22 }), null, 0.1 + i * 0.45)
  })
  const resto = [...el.children].filter((c) => c !== contagem)
  tl0.set(resto, { visibility: "hidden" }, 0)
  tl0.set(resto, { visibility: "visible" }, K)
  const tl = gsap.timeline()
  tl0.add(tl, K)
  tl.call(() => {
    caber(nA, 820, 140)
    caber(nB, 800, 140)
  }, null, 0)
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
  return { el, tl: tl0, dur: 6.5 + K, musica: 3, cores: [LADOS[0], PAPEL, LADOS[1], NAVY, KLEIN], fundo: [LADOS[0], LADOS[1]] }
}

/** A relation card: someone else's head, a label, a name, a line. */
function relacao(D, { login, rotulo, titulo, linha, cor }) {
  const c = h("div", `relacao${login ? "" : " sem-personagem"}`)
  if (cor) c.style.setProperty("--cor-rel", cor)
  if (login) c.appendChild(personagem(D, login, "cabeca", { altura: 120, quadro: "cabeca" }).caixa)
  c.append(h("small", null, esc(rotulo)), h("b", null, esc(titulo)), h("span", null, esc(linha)))
  return c
}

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
  el.appendChild(faixa)
  const grande = personagem(D, login, "grande-personagem", { altura: 730 })
  el.appendChild(grande.caixa)

  const dir = h("div", "direita")
  const de = h("div", "de", `Ficha · ${esc(time.nome)}`)
  const nomeEl = h("div", "nome display", esc(nome))
  const sub = h("div", "linha-sub")
  const r = rankDo(D, login)
  const partes = []
  partes.push(r ? `<img src="${emblema(r.id)}" alt=""><b>${esc(r.nome)}</b>` : `<b>Sem rank</b>`)
  const nick = D.nicks.get(login)
  if (nick && nick.toLowerCase() !== nome.toLowerCase()) partes.push(`no jogo <b>${esc(nick)}</b>`)
  const sg = D.sigmas[login]
  if (sg?.lives) partes.push(`<b>${fmt(sg.lives)}</b> ${sg.lives === 1 ? "live" : "lives"} na torcida`)
  sub.innerHTML = partes.join(`<span class="sep">·</span>`)
  if (D.olho.has(login) && !f.estreante) de.insertAdjacentHTML("beforeend", ` <span class="olho">Pra ficar de olho</span>`)
  dir.append(de, nomeEl, sub)

  const anima = [] // [element, value, decimals] counted up
  if (f.estreante) {
    const est = h("div", "estreia", `<div class="display">Estreia</div><p>Primeiro jogo no campeonato da torcida.</p>`)
    dir.appendChild(est)
    const t = h("div", "tiles t3")
    ;[
      [sg?.sigma ?? 0, "Σ"],
      [sg?.lives ?? 0, "lives na torcida"],
      [f.participacoes, f.participacoes === 1 ? "sorteio na lista" : "sorteios na lista"],
    ].map(([v, rot]) => {
      const x = h("div", "tile", `<b class="num">0</b><span>${rot}</span>`)
      t.appendChild(x)
      anima.push([x.querySelector("b"), v, 0])
      return x
    })
    dir.appendChild(t)
    el.appendChild(dir)
    return montarFicha({ el, dir, de, nomeEl, sub, grande, tiles: [t], anima, cor, outro: LADOS[1 - n], estreia: est })
  }
  const pct = Math.round(100 * (E.aproveitamento(f) ?? 0))
  const t3 = h("div", "tiles t3")
  const tTit = h("div", `tile${f.titulos.length ? " ouro" : ""}`, `<b class="num">0</b><span>${f.titulos.length === 1 ? "Título" : "Títulos"}</span>`)
  const tSer = h("div", "tile", `<b class="num">${f.seriesVencidas}–${f.series - f.seriesVencidas}</b><span>Séries</span><small>${f.seriesVencidas} ${f.seriesVencidas === 1 ? "vencida" : "vencidas"} de ${f.series}</small>`)
  const tJog = h("div", "tile", `<b class="num">${f.vitorias}–${f.jogos - f.vitorias}</b><span>Jogos</span><small>${pct}% de vitórias</small>`)
  t3.append(tTit, tSer, tJog)
  anima.push([tTit.querySelector("b"), f.titulos.length, 0])
  const t5 = h("div", "tiles t5")
  const pj = (k) => E.porJogo(f, k)
  for (const [v, rot, dec] of [
    [pj("gols"), "gols por jogo", 1],
    [pj("assistencias"), "assistências por jogo", 1],
    [pj("defesas"), "defesas por jogo", 1],
    [pj("pontos"), "pontuação por jogo", 0],
    [f.mvps, f.mvps === 1 ? "MVP" : "MVPs", 0],
  ]) {
    const x = h("div", "tile", `<b class="num">${v === null ? "–" : "0"}</b><span>${rot}</span>`)
    t5.appendChild(x)
    if (v !== null) anima.push([x.querySelector("b"), v, dec])
  }
  // who they win with, who they face today (else their biggest rival), and today's games (else their best game)
  const rel = h("div", "relacoes")
  if (f.parceiro) rel.appendChild(relacao(D, { login: f.parceiro.login, rotulo: "Parceiro", titulo: nomeDo(D, f.parceiro.login) === f.parceiro.login ? f.parceiro.nome : nomeDo(D, f.parceiro.login), linha: `${f.parceiro.vitorias} ${f.parceiro.vitorias === 1 ? "vitória" : "vitórias"} em ${f.parceiro.jogos} jogos juntos`, cor: OURO }))
  const rival = f.naPartida[0] ?? f.rivais.find((x) => x.jogos >= 2) ?? null
  if (rival) {
    const derrotas = rival.jogos - rival.vitorias
    rel.appendChild(relacao(D, { login: rival.login, rotulo: f.naPartida[0] ? "Do outro lado" : "Maior rival", titulo: f.naPartida[0] ? nomeDo(D, rival.login) : rival.nome, linha: `${rival.vitorias} ${rival.vitorias === 1 ? "vitória" : "vitórias"} e ${derrotas ? `${derrotas} ${derrotas === 1 ? "derrota" : "derrotas"}` : "nenhuma derrota"} contra`, cor: LADOS[1 - n] }))
  }
  const hoje = D.hoje.get(login)
  if (hoje?.jogos) rel.appendChild(relacao(D, { rotulo: "Hoje", titulo: `${hoje.vitorias}–${hoje.jogos - hoje.vitorias} em jogos`, linha: `${hoje.gols} ${hoje.gols === 1 ? "gol" : "gols"} · ${hoje.defesas} ${hoje.defesas === 1 ? "defesa" : "defesas"}` }))
  else if (f.melhorJogo) rel.appendChild(relacao(D, { rotulo: "Melhor jogo", titulo: `${fmt(f.melhorJogo.pontos)} pontos`, linha: `${f.melhorJogo.gols} ${f.melhorJogo.gols === 1 ? "gol" : "gols"} · ${dataCurta(f.melhorJogo.dia)}` }))
  dir.append(t3, t5)
  if (rel.children.length) dir.appendChild(rel)
  el.appendChild(dir)
  return montarFicha({ el, dir, de, nomeEl, sub, grande, tiles: [t3, t5, rel], anima, cor, outro: LADOS[1 - n] })
}
function montarFicha({ el, de, nomeEl, sub, grande, tiles, anima, cor, outro, estreia }) {
  const faixa = el.querySelector(".faixa")
  const tl = gsap.timeline({ paused: true })
  tl.call(() => caber(nomeEl, 1080, 150), null, 0)
  tl.from(faixa, { clipPath: "polygon(0 0, 0px 0, 0px 1080px, 0 1080px)", duration: 0.8, ease: "expo.inOut" }, 0)
  tl.from(faixa.querySelector(".letra"), { x: -200, opacity: 0, duration: 1.2, ease: "expo.out" }, 0.2)
  tl.from(grande.caixa, { y: 120, opacity: 0, duration: 0.9, ease: "expo.out" }, 0.3)
  tl.call(() => som.tocar("impacto", { pico: 0.45, grave: 1.4 }), null, 0.4)
  tl.call(() => grande.r.festa(2600), null, 1.1)
  tl.from(de, { x: 40, opacity: 0, duration: 0.5, ease: "expo.out" }, 0.45)
  const ch = SplitText.create(nomeEl, { type: "chars", mask: "chars", charsClass: "ch" })
  tl.from(ch.chars, { yPercent: 140, duration: 0.7, ease: "expo.out", stagger: 0.03 }, 0.5)
  tl.from(sub, { x: 60, opacity: 0, duration: 0.6, ease: "expo.out" }, 0.85)
  if (estreia) {
    tl.from(estreia.querySelector(".display"), { scale: 1.6, opacity: 0, duration: 0.6, ease: "expo.out" }, 1.0)
    tl.call(() => som.tocar("brilho", { base: 3 }), null, 1.05)
    flash(tl, 1.0, 0.3)
    tl.from(estreia.querySelector("p"), { y: 30, opacity: 0, duration: 0.6 }, 1.3)
  }
  let em = estreia ? 1.6 : 1.1
  for (const t of tiles) {
    ;[...t.children].forEach((x, i) => {
      tl.from(x, { y: 60, opacity: 0, duration: 0.6, ease: "expo.out" }, em + i * 0.08)
      tl.call(() => som.tocar("pop", { nota: i * 2, pico: 0.12 }), null, em + i * 0.08)
    })
    em += 0.45
  }
  anima.forEach(([b, v, dec], i) => contar(tl, b, v, { em: 1.2 + i * 0.08, dur: 1.1, dec, ticks: 2, nota: i }))
  return { el, tl, musica: 2, dur: 10, cores: [cor, PAPEL, outro, NAVY, cor], fundo: [cor, outro] }
}

function cenaConfronto(D) {
  const { m } = D
  const c = D.confronto
  const el = h("div", "cena confronto")
  const topo = h("div", "topo eyebrow-pj", "Retrospecto")
  el.appendChild(topo)
  const tl = gsap.timeline({ paused: true })
  tl.from(topo, { y: -40, opacity: 0, duration: 0.6, ease: "expo.out" }, 0)
  if (!c.jogos) {
    const vazio = h("div", "vazio", `<div class="display">Primeiro encontro</div><p>Nenhum desses jogadores se enfrentou no campeonato da torcida até hoje.</p>`)
    el.appendChild(vazio)
    const big = vazio.querySelector(".display")
    tl.call(() => caber(big, 1280, 170), null, 0)
    const ch = SplitText.create(big, { type: "chars", mask: "chars", charsClass: "ch" })
    tl.from(ch.chars, { yPercent: 140, duration: 0.7, ease: "expo.out", stagger: 0.03 }, 0.2)
    tl.call(() => som.tocar("impacto", { pico: 0.5 }), null, 0.25)
    tl.from(vazio.querySelector("p"), { y: 30, opacity: 0, duration: 0.6 }, 0.9)
    return { el, tl, musica: 1, dur: 6, cores: [LADOS[0], LADOS[1], NAVY, PAPEL, KLEIN], fundo: [LADOS[0], LADOS[1]] }
  }
  const placar = h("div", "placar", `<div class="t a">${esc(m.a.nome)}</div><div class="n display num"><span>0</span><i>–</i><span>0</span></div><div class="t b">${esc(m.b.nome)}</div>`)
  el.appendChild(placar)
  const total = h("div", "total", `em ${c.jogos} ${c.jogos === 1 ? "jogo" : "jogos"} entre esses jogadores${c.mesmosTimes ? `, ${c.mesmosTimes} com estes mesmos times` : ""}`)
  el.appendChild(total)
  const duelos = h("div", "duelos")
  const linhas = c.duelos.slice(0, 3).map((u) => {
    const d = h("div", "duelo")
    const pa = personagem(D, u.a, "", { altura: 110, quadro: "cabeca" })
    const pb = personagem(D, u.b, "", { altura: 110, quadro: "cabeca" })
    d.append(pa.caixa, h("b", "da", esc(nomeDo(D, u.a))), h("div", "placarzinho num", `<span style="color:${LADOS[0]}">${u.vitoriasA}</span><i>–</i><span style="color:${LADOS[1]}">${u.jogos - u.vitoriasA}</span>`), h("b", null, esc(nomeDo(D, u.b))), pb.caixa)
    duelos.appendChild(d)
    return d
  })
  el.appendChild(duelos)
  const [na, nb] = placar.querySelectorAll(".n span")
  tl.from(placar.querySelectorAll(".t"), { x: (i) => (i ? 200 : -200), opacity: 0, duration: 0.8, ease: "expo.out" }, 0.2)
  tl.from(placar.querySelector(".n"), { scale: 1.8, opacity: 0, duration: 0.6, ease: "expo.out" }, 0.4)
  tl.call(() => som.tocar("impacto", { pico: 0.55 }), null, 0.45)
  contar(tl, na, c.a, { em: 0.6, dur: 1.0, ticks: 3 })
  contar(tl, nb, c.b, { em: 0.6, dur: 1.0, ticks: 3, nota: 4 })
  tl.from(total, { opacity: 0, y: 20, duration: 0.5 }, 1.2)
  linhas.forEach((d, i) => {
    tl.from(d, { x: i % 2 ? 160 : -160, opacity: 0, duration: 0.7, ease: "expo.out" }, 1.5 + i * 0.18)
    tl.call(() => som.tocar("pop", { nota: 3 + i * 2 }), null, 1.5 + i * 0.18)
  })
  return { el, tl, musica: 2, dur: 9, cores: [LADOS[0], LADOS[1], NAVY, PAPEL, KLEIN], fundo: [LADOS[0], LADOS[1]] }
}

function cenaComparar(D) {
  const { m } = D
  const fa = m.a.logins.map((l) => D.fichas.get(l))
  const fb = m.b.logins.map((l) => D.fichas.get(l))
  const ta = E.doTime(fa)
  const tb = E.doTime(fb)
  if (!ta.jogos && !tb.jogos) return null
  const el = h("div", "cena comparar")
  const cab = h("div", "cabeca", `<div class="t a">${esc(m.a.nome)}</div><div class="eyebrow-pj" style="text-align:center">Lado a lado</div><div class="t b">${esc(m.b.nome)}</div>`)
  el.appendChild(cab)
  const pj = (t, k) => (t.comNumeros ? t[k] / t.comNumeros : null)
  const ra = rankMedio(D, m.a.logins)
  const rb = rankMedio(D, m.b.logins)
  const linhas = [
    ["Rank médio", ra?.valor ?? null, rb?.valor ?? null, (v, r) => (r ? `<img src="${emblema(r.id)}" alt="">${esc(r.nome)}` : "–"), [ra, rb]],
    ["Títulos", ta.titulos, tb.titulos],
    ["Jogos", ta.jogos, tb.jogos],
    ["Vitórias", ta.jogos ? ta.vitorias / ta.jogos : null, tb.jogos ? tb.vitorias / tb.jogos : null, (v) => (v === null ? "–" : `${Math.round(v * 100)}%`)],
    ["Gols por jogo", pj(ta, "gols"), pj(tb, "gols"), (v) => (v === null ? "–" : fmt(v, 1))],
    ["Defesas por jogo", pj(ta, "defesas"), pj(tb, "defesas"), (v) => (v === null ? "–" : fmt(v, 1))],
    ["Pontuação por jogo", pj(ta, "pontos"), pj(tb, "pontos"), (v) => (v === null ? "–" : fmt(v))],
  ]
  const caixa = h("div", "linhas")
  const els = linhas.map(([rot, va, vb, f = (v) => (v === null ? "–" : fmt(v)), extra]) => {
    const maior = Math.max(va ?? 0, vb ?? 0) || 1
    const lado = (v, n) => {
      const x = h("div", `lado ${n ? "b" : "a"}`)
      x.style.setProperty("--p", String((v ?? 0) / maior))
      if (v !== null && v === maior && (va ?? 0) !== (vb ?? 0)) x.classList.add("ganha")
      x.append(h("i"), h("b", "num", extra ? f(v, extra[n]) : f(v)))
      return x
    }
    const linha = h("div", "linha")
    linha.append(lado(va, 0), h("div", "rotulo", esc(rot)), lado(vb, 1))
    caixa.appendChild(linha)
    return linha
  })
  el.appendChild(caixa)
  const tl = gsap.timeline({ paused: true })
  tl.from(cab.children, { y: -40, opacity: 0, duration: 0.6, ease: "expo.out", stagger: 0.1 }, 0)
  tl.call(() => som.tocar("impacto", { pico: 0.4, grave: 1.3 }), null, 0.1)
  els.forEach((l, i) => {
    const em = 0.5 + i * 0.14
    tl.from(l.querySelector(".rotulo"), { opacity: 0, duration: 0.4 }, em)
    tl.from(l.querySelectorAll("i"), { scaleX: 0, transformOrigin: (k) => (k ? "0 50%" : "100% 50%"), duration: 0.7, ease: "expo.out" }, em)
    tl.from(l.querySelectorAll("b"), { opacity: 0, y: 16, duration: 0.5 }, em + 0.1)
    tl.call(() => som.tocar("tick", { nota: i * 2, pico: 0.06 }), null, em)
  })
  return { el, tl, musica: 2, dur: 10, cores: [LADOS[0], PAPEL, LADOS[1], NAVY, KLEIN], fundo: [LADOS[0], LADOS[1]] }
}

// ---------- the running order ----------
function roteiro(D) {
  const seg = []
  if (D.abre) seg.push({ nome: "Abertura", cenas: [{ nome: "Abertura do campeonato", f: () => cenaAbertura(D) }] })
  const cenas = [{ nome: "Frente a frente", f: () => cenaVS(D) }]
  for (const [n, t] of [D.m.a, D.m.b].entries()) for (const l of t.logins) cenas.push({ nome: `Ficha: ${nomeDo(D, l)}`, f: () => cenaFicha(D, l, n) })
  cenas.push({ nome: "Retrospecto", f: () => cenaConfronto(D) }, { nome: "Lado a lado", f: () => cenaComparar(D) })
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

function proximoValido(k, dir) {
  while (k >= 0 && k < R.fila.length) {
    if (R.fila[k].cache === undefined) {
      const antes = retratosDaCena
      retratosDaCena = []
      const c = R.fila[k].f()
      if (c) c.retratos = retratosDaCena
      else retratosDaCena.forEach((r) => r.largar())
      retratosDaCena = antes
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
  const fim = Math.max(nova.dur, lerSlide(nova.el) + 1.5)
  nova.tl.call(() => segurar(fim, avancar), null, 0.001)
  if (!tocou) {
    tocou = true
    som.musica("iniciar")
  }
  som.musica("nivel", nova.musica ?? 2)
  const montar = () => {
    cenasEl.appendChild(nova.el)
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
  // the next slide built ahead, so its characters bake while this one holds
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
  if (EMBUTIDO) parent.postMessage({ prejogo: "fim", chave: D?.m.chave }, location.origin)
}
function comecar() {
  if (tocou || !R) return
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
// With the booth on, the scene shows this page smaller and right of it, so the camera's hole goes.
addEventListener("message", ({ origin, data }) => {
  if (origin !== location.origin) return
  if (data?.prejogo === "ativo") noArAgora(!!data.sim)
  else if (data?.prejogo === "call") document.body.classList.toggle("com-call", !!data.sim)
})

// ---------- start ----------
await document.fonts.ready
D = await carregar()
if (!D) {
  $("#cenas").appendChild(h("div", "cena", `<p class="eyebrow-pj" style="position:absolute;left:600px;top:500px">Nenhuma partida pra apresentar agora.</p>`))
  if (EMBUTIDO) parent.postMessage({ prejogo: "fim", chave: null }, location.origin)
  window.__pronto = true
} else {
  R = roteiro(D)
  window.__prejogo = { D, R, comando, get atual() { return atual }, get terminou() { return terminou } }
  if (CAPTURA) {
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
  } else gsap.ticker.add((t, dt) => passo(Math.min(dt, 100) / 1000))
  // the first slide built at once, so its characters bake before it plays
  proximoValido(0, 1)
  if (EMBUTIDO) parent.postMessage({ prejogo: "pronto", chave: D.m.chave }, location.origin)
  // In capture, the first slide's characters get a moment to bake before the clock starts.
  if (CAPTURA) await new Promise((r) => setTimeout(r, 6000))
  if (CAPTURA) setTimeout(comecar, 0)
  else if (noAr) setTimeout(comecar, EMBUTIDO ? 600 : 1200)
  window.__pronto = true
}
