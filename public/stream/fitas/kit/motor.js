// The fitas' motor: what every tape the Cinema plays shares, taken out of the RLCS pre-show (2026-12-12; Luan: "algo
// recorrentemente útil, onde nós prepararíamos… como se eu tocasse uma fita diferente"). A fita is a page that links
// kit/kit.css and GSAP, and a module that imports this, builds its slides and calls tocarFita():
//
//   import { tocarFita, h, gsap, som, ... } from "./kit/motor.js"
//   const cena = () => { const el = h("div", "cena x"); const tl = gsap.timeline({ paused: true }); ...
//     return { el, tl, dur: 8, musica: 2, cores: [5 wipe colours], fundo: [glow 1, glow 2], paradas?: [{ t, ler }], lerFim? } }
//   tocarFita({ id: "minha-fita", titulo: "Minha fita", selo: "Pré-jogo <b>Algo</b>",
//     segmentos: [{ nome: "Abertura", cenas: [{ nome: "Abertura", f: cena }] }, ...] })
//
// A slide builder returning null (no data) is skipped. Each slide plays its entrance, then holds: with auto for its
// reading time (the boost gauge at the bottom right drains with it; ?ritmo= scales it), without until ▶; a slide may
// stop on the way (`paradas`). Between slides a 45° wipe in its `cores` led by the ball on boost; behind them the
// lattice and boost streaks in its `fundo` colours; the sounds (som.js) and the music in four levels (`musica`, 0–3,
// musica.js), all made by the page.
//
// Driven through the sources' shared storage, the same for every fita (the Sala dock's Cinema tab):
//   fita:comando  { acao: proximo | anterior | segmento (n) | auto (valor) | pausar (valor) | mais (s) | musica (valor)
//                   | recarregar | reiniciar, fita?: id, em }   (a command naming another fita is ignored)
//   fita:estado   where it is, ~1/s and on every change: { fita, titulo, segmentos, segmento, slide, total, cena,
//                   posicao, proxima, auto, pausado, terminou, noAr, restante, parado, em }
//   fita:musica   the music's volume, kept across fitas (the dock writes it with the musica command)
// When to play:
//   ?embutido   in a frame of the Cinema scene (cinema.html): it waits for its parent's postMessage
//               { fita: "noAr", sim: true | false } to play or hold (everything holds off the air: music, moves,
//               countdown), plays the whole tape once from the start, and when its last slide's hold ends posts
//               { fita: "fim", id } to the parent (and estado.terminou). Loaded, it posts { fita: "pronta", id }; a
//               noAr sent before that is kept. &noar starts it at once, for a browser.
//   in OBS as its own source: plays only while on program (obsSourceActiveChanged).
//   in a browser: at once (?segmento=n plays only that segment, &ate=m up to m).
// ?auto=0 holds every slide until ▶; ?ritmo=1.3; ?som=0, ?volume=0.8, ?musica=0.5 (0 no music);
// ?captura: no clock, window.__captura.avancar(t) drives it frame by frame (scripts/rlcs/apresentacao_video.py).
// Keys: → ← next and previous slide, ↑ ↓ segment, espaço pausa, + 5 s more, a auto on/off.
import { criarSom, renderizar } from "./som.js"

export const gsap = window.gsap
export const SplitText = window.SplitText
gsap.registerPlugin(SplitText)

export const P = new URLSearchParams(location.search)
export const CAPTURA = P.has("captura")
export const EMBUTIDO = P.has("embutido")
export const RITMO = Number(P.get("ritmo") ?? 1)
let auto = P.get("auto") !== "0"
const VOLUME = Number(P.get("volume") ?? 0.8)
const guardado = (k) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null // a frame of another origin without storage
  }
}
const MUSICA = Number(P.get("musica") ?? (CAPTURA ? null : guardado("fita:musica")) ?? 0.5)
export const som = criarSom({ volume: VOLUME, musica: MUSICA, ativo: P.get("som") !== "0" && !CAPTURA })
som.definirRelogio(() => gsap.globalTimeline.time())

export const KLEIN = "#002fa7"
export const CLARO = "#85a7ff"
export const PAPEL = "#f4f5f7"
export const NAVY = "#001447"
export const OURO = "#ffd166"

export const $ = (s, r = document) => r.querySelector(s)

// ---------- the stage ----------
// Built here, so a fita's page is only its <head>: the background canvas, the slides, the wipe, the flash, the seal
// at the top right and the boost gauge.
if (!$("#palco")) {
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<div id="palco">
      <canvas id="fundo" width="1920" height="1080"></canvas>
      <div id="cenas"></div>
      <div id="cortina"></div>
      <div id="flash"></div>
      <div id="selo"><img src="${new URL("marca.svg", import.meta.url)}" alt="" /><span></span></div>
      <div id="medidor">
        <svg viewBox="0 0 150 150">
          <defs>
            <linearGradient id="boost" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stop-color="#ff7a1a" />
              <stop offset="1" stop-color="#ffd166" />
            </linearGradient>
          </defs>
          <circle class="trilho" cx="75" cy="75" r="62" />
          <circle class="cheio" cx="75" cy="75" r="62" />
        </svg>
        <b>100</b>
      </div>
      <div id="controle"></div>
    </div>`,
  )
}
const palco = $("#palco")
export const cenasEl = $("#cenas")
const encaixar = () => (palco.style.transform = `scale(${innerWidth / 1920})`)
encaixar()
addEventListener("resize", encaixar)

// ---------- helpers ----------
export function h(tag, cls, html) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (html != null) e.innerHTML = html
  return e
}
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
export const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "")

export function rgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? "")
  if (!m) return [0, 47, 167]
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
export function luz(hex) {
  const [r, g, b] = rgb(hex).map((v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
// Ink on a colour: navy on light colours, Branco on dark ones.
export const tinta = (hex) => (luz(hex) > 0.36 ? NAVY : PAPEL)
export function mistura(a, b, t) {
  const x = rgb(a)
  const y = rgb(b)
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`
}
export const fmt = (v, dec = 0) => Number(v ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec })

// Seconds to read a text aloud (?ritmo= scales them): a line, or a whole slide's words.
export const contarPalavras = (txt) => (String(txt).match(/[\p{L}\p{N}]+/gu) ?? []).length
export const lerTexto = (txt) => (3 + contarPalavras(txt) * 0.3) * RITMO
export const lerSlide = (el) => (2 + contarPalavras(el.textContent) * 0.18) * RITMO

// Fits a line of display type to a width, from its largest size down.
export function caber(el, largura, maior) {
  el.style.fontSize = `${maior}px`
  const w = el.scrollWidth
  if (w > largura) el.style.fontSize = `${Math.floor((maior * largura) / w)}px`
}

// A number counting up, with soft ticks.
export function contar(tl, el, valor, { dec = 0, dur = 1.1, em = 0, sufixo = "", ticks = 6, nota = 0 } = {}) {
  const o = { v: 0 }
  el.textContent = fmt(0, dec) + sufixo
  tl.to(o, { v: valor, duration: dur, ease: "power3.out", onUpdate: () => (el.textContent = fmt(o.v, dec) + sufixo) }, em)
  for (let i = 0; i < ticks; i++) tl.call(() => som.tocar("tick", { nota: nota + i, pico: 0.035 }), null, em + (dur * 0.7 * i) / ticks)
}

export function imagem(src, cls, alt = "") {
  if (!src) return null
  const i = new Image()
  i.className = cls ?? ""
  i.alt = alt
  i.decoding = "async"
  i.referrerPolicy = "no-referrer"
  i.src = src
  i.onerror = () => i.dispatchEvent(new Event("sem-imagem", { bubbles: true }))
  return i
}

export function bolaSVG(cor) {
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
export const fundo = { cor: KLEIN, cor2: KLEIN, vel: 1, brilho: 0.5 }
const tela = $("#fundo")
const g = tela.getContext("2d")
const rastros = Array.from({ length: 46 }, () => novoRastro(true))
function novoRastro(inicio) {
  return {
    x: Math.random() * 3000 - 900,
    y: inicio ? Math.random() * 1600 : 1200 + Math.random() * 400,
    len: 80 + Math.random() * 380,
    v: 160 + Math.random() * 520,
    a: 0.04 + Math.random() * 0.16,
    w: Math.random() < 0.15 ? 3 : 1.5,
  }
}
let deriva = 0
function passo(dt) {
  g.fillStyle = NAVY
  g.fillRect(0, 0, 1920, 1080)
  // the two glows: one colour in the top left, the other in the bottom right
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
  // the lattice, drifting along the diagonal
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
  // boost streaks at 45°, up and to the right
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
// Five bands at 45° in the colours given sweep across; at "coberto" the screen is covered.
export function varrer(cores) {
  cortina.innerHTML = ""
  const faixas = cores.map((c, i) => {
    const f = h("i")
    f.style.background = c
    f.style.zIndex = String(10 - i)
    cortina.appendChild(f)
    return f
  })
  // ahead of them, the ball on boost: its flame and supersonic streaks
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

export function flash(tl, em, forca = 0.55) {
  tl.fromTo("#flash", { opacity: forca }, { opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }, em)
}
export function tremer(tl, em, forca = 14) {
  tl.to(
    cenasEl,
    {
      keyframes: [
        { x: forca, y: -forca * 0.6 },
        { x: -forca * 0.8, y: forca * 0.5 },
        { x: forca * 0.5, y: forca * 0.4 },
        { x: -forca * 0.3, y: -forca * 0.2 },
        { x: 0, y: 0 },
      ],
      duration: 0.32,
      ease: "none",
    },
    em,
  )
}

// ---------- the player ----------
let F = { id: "", titulo: "" } // the fita
let R // { seg, fila }
let atual = -1
let vivo = null // the slide on screen
let limite = null // the segment it stops after
let terminou = false
let segurando = null // { total, restante, depois, tween }: the hold before the next step
let pausado = false
const EM_OBS = !!window.obsstudio && !CAPTURA && !EMBUTIDO
let noAr = !EM_OBS && !EMBUTIDO
// the Cinema's word that came while the tape was still loading its data and pictures (before tocarFita listens)
let noArCedo = null
if (EMBUTIDO && !CAPTURA) addEventListener("message", (e) => e.data?.fita === "noAr" && (noArCedo = !!e.data.sim))
let tocou = false // has anything played yet

function proximoValido(k, dir) {
  while (k >= 0 && k < R.fila.length) {
    const c = R.fila[k].cache ?? (R.fila[k].cache = R.fila[k].f())
    if (c) return k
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
  item.cache = null // rebuilt next time it's shown
  const antiga = vivo
  atual = k
  // its stops, then the hold after its last one
  const paradas = nova.paradas ?? []
  for (const pd of paradas) nova.tl.addPause(pd.t, () => segurar(pd.ler, () => nova.tl.play()))
  const ultimo = paradas.at(-1)?.t ?? 0
  const fim = Math.max(nova.dur - ultimo, nova.lerFim ?? lerSlide(nova.el) + 1.5)
  nova.tl.call(() => segurar(fim, avancar), null, ultimo + 0.001)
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
        montar()
      },
      null,
      w.labels.coberto,
    )
  } else {
    montar()
  }
  vivo = nova
  medir(true)
}

function avancar() {
  const prox = proximoValido(atual + 1, 1)
  const segProx = prox >= 0 ? R.fila[prox].si : -1
  if (prox < 0 || (limite != null && segProx > limite)) return terminar()
  ir(prox)
}

function terminar() {
  soltar()
  terminou = true
  som.musica("parar", 5)
  medir(true)
  if (EMBUTIDO && parent !== window && proximoValido(atual + 1, 1) < 0) parent.postMessage({ fita: "fim", id: F.id }, "*")
}

// A segment alone (the dock's buttons), or a range of them.
function irSegmento(si, ate = si) {
  const k = R.fila.findIndex((f) => f.si === si)
  if (k < 0) return
  limite = ate
  if (terminou || !tocou) som.musica("iniciar")
  ir(k)
}
const tudo = () => irSegmento(0, R.seg.length - 1)

// Coming on the air: carry on where it was, or (nothing played yet, or it ended) play the whole tape.
function noArAgora(sim) {
  noAr = sim
  som.suspender(!sim)
  if (sim) gsap.globalTimeline.resume()
  else gsap.globalTimeline.pause()
  if (sim && (!tocou || terminou)) tudo()
  medir(true)
}

// ---------- the boost gauge and the dock's state ----------
const medidor = $("#medidor")
const arco = medidor?.querySelector(".cheio")
const valor = medidor?.querySelector("b")
const ARCO = 2 * Math.PI * 62 * 0.75 // three quarters of the ring, as the game's
let escrito = ""
function medir(forcar) {
  if (!R || !medidor) return
  let frac = 1
  let texto = ""
  const k = R.fila[atual]
  const doSeg = R.fila.filter((f) => f.si === k?.si)
  const pos = doSeg.indexOf(k) + 1
  if (terminou) {
    frac = 0
    texto = "0"
  } else if (segurando && auto && !pausado) {
    frac = segurando.restante / segurando.total
    texto = String(Math.ceil(frac * 100))
  } else if (pausado) texto = "II"
  else if (auto) texto = "100" // an entrance playing: full until its hold starts
  else texto = `${pos}/${doSeg.length}`
  medidor.classList.toggle("texto", texto.length > 3 || texto.includes("/"))
  arco.style.strokeDashoffset = String(ARCO * (1 - frac))
  if (valor.textContent !== texto) valor.textContent = texto
  // the dock, about once a second
  const proxK = proximoValido(atual + 1, 1)
  const estado = {
    fita: F.id,
    titulo: F.titulo,
    segmentos: R.seg.map((x) => x.nome),
    segmento: k?.si,
    slide: atual,
    total: R.fila.length,
    cena: k?.nome ?? "",
    posicao: `${pos}/${doSeg.length}`,
    proxima: proxK >= 0 && (limite == null || R.fila[proxK].si <= limite) ? R.fila[proxK].nome : "",
    auto,
    pausado,
    terminou,
    noAr,
    restante: segurando && auto ? Math.ceil(segurando.restante) : null,
    parado: !!segurando && !auto,
  }
  const txt = JSON.stringify(estado)
  if (!forcar && txt === escrito) return
  escrito = txt
  if (!CAPTURA)
    try {
      localStorage.setItem("fita:estado", JSON.stringify({ ...estado, em: Date.now() }))
    } catch {}
  const c = $("#controle")
  if (c && !CAPTURA) c.innerHTML = `<span>${esc(R.seg[k?.si]?.nome ?? "")}</span><span>${esc(estado.cena)}</span><span>${auto ? "auto" : "manual"}${pausado ? " ⏸" : ""}</span>`
}

function comando(c) {
  if (!c?.acao || !R) return
  if (c.fita && c.fita !== F.id) return
  if (c.acao === "proximo") {
    if (terminou) {
      // after a segment's end, ▶ goes on into the next one
      const prox = proximoValido(atual + 1, 1)
      if (prox >= 0) {
        limite = R.fila[prox].si
        som.musica("iniciar")
        ir(prox)
      }
    } else if (segurando) {
      const hd = segurando
      soltar()
      hd.depois()
    } else vivo?.tl.timeScale(8) // the rest of the entrance, fast, up to its stop
  } else if (c.acao === "anterior") {
    if (terminou) som.musica("iniciar")
    ir(atual - 1, -1)
  } else if (c.acao === "segmento") irSegmento(c.n, c.parar === false ? R.seg.length - 1 : c.n)
  else if (c.acao === "reiniciar") tudo()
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
  } else if (c.acao === "musica") som.musica("volume", c.valor)
  else if (c.acao === "recarregar") location.reload()
  medir(true)
}

addEventListener("keydown", (e) => {
  if (!R) return
  if (e.key === "ArrowRight") comando({ acao: "proximo" })
  else if (e.key === "ArrowLeft") comando({ acao: "anterior" })
  else if (e.key === "ArrowDown") irSegmento(Math.min(R.seg.length - 1, (R.fila[atual]?.si ?? 0) + 1))
  else if (e.key === "ArrowUp") irSegmento(Math.max(0, (R.fila[atual]?.si ?? 0) - 1))
  else if (e.key === " ") comando({ acao: "pausar" })
  else if (e.key === "a") comando({ acao: "auto" })
  else if (e.key === "+") comando({ acao: "mais" })
})
addEventListener("storage", (e) => {
  if (e.key !== "fita:comando" || !e.newValue) return
  try {
    comando(JSON.parse(e.newValue))
  } catch {}
})

// ---------- start ----------
// segmentos: [{ nome, cenas: [{ nome, f: () => slide | null }] }]. Returns { comando }.
export async function tocarFita({ id, titulo, selo, segmentos }) {
  F = { id, titulo }
  if (selo != null) $("#selo span").innerHTML = selo
  else $("#selo").remove()
  const fila = []
  segmentos.forEach((sg, si) => sg.cenas.forEach((c) => fila.push({ ...c, si })))
  R = { seg: segmentos, fila }
  await document.fonts.ready
  window.__fita = { F, R, comando }

  if (CAPTURA) {
    // Frame by frame: the clock is the caller's. __captura.avancar(t) puts every timeline at t seconds.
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
      onde: () => ({ slide: atual, restante: segurando?.restante ?? null, terminou }),
      renderizarSom: (dur) => renderizar(som.registro, dur, VOLUME, MUSICA),
    }
  } else {
    gsap.ticker.add((t, dt) => passo(Math.min(dt, 100) / 1000))
  }

  if (EMBUTIDO && !CAPTURA) {
    // the Cinema says when it's on the air
    addEventListener("message", (e) => {
      if (e.data?.fita === "noAr") noArAgora(!!e.data.sim)
      else if (e.data?.fita === "comando") comando(e.data.comando)
    })
    if (P.has("noar") || noArCedo) noArAgora(true)
    else {
      som.suspender(true)
      gsap.globalTimeline.pause()
      passo(0)
    }
    medir(true)
    // ready: a Cinema that sent its word before this can send it again
    if (parent !== window) parent.postMessage({ fita: "pronta", id: F.id }, "*")
  } else if (EM_OBS) {
    addEventListener("obsSourceActiveChanged", (e) => noArAgora(!!e.detail?.active))
    try {
      window.obsstudio.getCurrentScene?.(() => {})
    } catch {}
    medir(true)
  } else {
    const s0 = P.has("segmento") ? Number(P.get("segmento")) : 0
    irSegmento(s0, P.has("ate") ? Number(P.get("ate")) : P.has("segmento") ? s0 : R.seg.length - 1)
  }
  window.__pronto = true
  return { comando }
}
