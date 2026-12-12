// The RLCS pre-show (rlcs-apresentacao.html has what it is and its parameters). One GSAP timeline per slide, a 45°
// wipe between slides in the teams' colours, the lattice and boost streaks on a canvas behind, and the sounds of
// som.js on each move, the music of musica.js under it all.
import { criarSom, renderizar } from "./som.js"
import { CONFRONTOS, EVENTO, HISTORIAS, LINHAS, TIMES, foto, logo } from "./times.js"

const gsap = window.gsap
const SplitText = window.SplitText
gsap.registerPlugin(SplitText)

const P = new URLSearchParams(location.search)
const HUB = P.get("rlcs") ?? "http://127.0.0.1:8803"
const CAPTURA = P.has("captura")
let auto = P.get("auto") !== "0"
const VOLUME = Number(P.get("volume") ?? 0.8)
const MUSICA = Number(P.get("musica") ?? (CAPTURA ? null : localStorage.getItem("rlcs:apresentacao:musica")) ?? 0.5)
const RITMO = Number(P.get("ritmo") ?? 1)
const som = criarSom({ volume: VOLUME, musica: MUSICA, ativo: P.get("som") !== "0" && !CAPTURA })
som.definirRelogio(() => gsap.globalTimeline.time())

const $ = (s, r = document) => r.querySelector(s)
const palco = $("#palco")
const cenasEl = $("#cenas")
const encaixar = () => (palco.style.transform = `scale(${innerWidth / 1920})`)
encaixar()
addEventListener("resize", encaixar)

const KLEIN = "#002fa7"
const CLARO = "#85a7ff"
const PAPEL = "#f4f5f7"
const NAVY = "#001447"
const OURO = "#ffd166"

// ---------- helpers ----------
function h(tag, cls, html) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (html != null) e.innerHTML = html
  return e
}
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "")

function rgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? "")
  if (!m) return [0, 47, 167]
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function luz(hex) {
  const [r, g, b] = rgb(hex).map((v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
// Ink on a team's colour: navy on light colours, Branco on dark ones.
const tinta = (hex) => (luz(hex) > 0.36 ? NAVY : PAPEL)
// A team's colour that reads as itself on navy (a near-black team takes its accent).
function viva(t) {
  if (luz(t.cor) < 0.035) return t.detalhe && luz(t.detalhe) > 0.035 ? t.detalhe : "#c9ced8"
  return t.cor
}
// Two teams with close colours: the second shows its accent.
function distintas(a, b) {
  const [r1, g1, b1] = rgb(viva(a))
  const [r2, g2, b2] = rgb(viva(b))
  const d = Math.hypot(r1 - r2, g1 - g2, b1 - b2)
  if (d < 90 && b.detalhe) return { ...b, cor: b.detalhe, detalhe: b.cor }
  return b
}

const BRT = (iso) => new Date(new Date(iso).getTime() - 3 * 3600e3)
const diaBRT = (iso) => BRT(iso).toISOString().slice(0, 10)
const horaBRT = (iso) => {
  const d = BRT(iso)
  return `${String(d.getUTCHours()).padStart(2, "0")}h${String(d.getUTCMinutes()).padStart(2, "0")}`
}
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"]
const MD = (tipo) => (tipo ? `MD${String(tipo).replace(/\D/g, "")}` : "")
const fmt = (v, dec = 0) => Number(v ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec })

// Seconds to read a text aloud (?ritmo= scales them): a line of the stories, or a whole slide's words.
const contarPalavras = (txt) => (String(txt).match(/[\p{L}\p{N}]+/gu) ?? []).length
const lerTexto = (txt) => (3 + contarPalavras(txt) * 0.3) * RITMO
const lerSlide = (el) => (2 + contarPalavras(el.textContent) * 0.18) * RITMO

// Fits a line of display type to a width, from its largest size down.
function caber(el, largura, maior) {
  el.style.fontSize = `${maior}px`
  const w = el.scrollWidth
  if (w > largura) el.style.fontSize = `${Math.floor((maior * largura) / w)}px`
}

// A number counting up, with soft ticks.
function contar(tl, el, valor, { dec = 0, dur = 1.1, em = 0, sufixo = "", ticks = 6, nota = 0 } = {}) {
  const o = { v: 0 }
  el.textContent = fmt(0, dec) + sufixo
  tl.to(o, { v: valor, duration: dur, ease: "power3.out", onUpdate: () => (el.textContent = fmt(o.v, dec) + sufixo) }, em)
  for (let i = 0; i < ticks; i++) tl.call(() => som.tocar("tick", { nota: nota + i, pico: 0.035 }), null, em + (dur * 0.7 * i) / ticks)
}

function imagem(src, cls, alt = "") {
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
  // the two glows: one team in the top left, the other in the bottom right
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
function varrer(cores) {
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

function flash(tl, em, forca = 0.55) {
  tl.fromTo("#flash", { opacity: forca }, { opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }, em)
}
function tremer(tl, em, forca = 14) {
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

// ---------- the data ----------
// The hub's numbers (redone after each night's replays) and state, else the release's snapshot.
async function carregar() {
  let numeros = null
  let estado = null
  if (!P.has("semhub")) {
    const pedir = async (caminho) => {
      try {
        const r = await fetch(`${HUB}${caminho}`, { signal: AbortSignal.timeout(2500) })
        return r.ok ? await r.json() : null
      } catch {
        return null
      }
    }
    ;[numeros, estado] = await Promise.all([pedir("/apresentacao/numeros"), pedir("/estado")])
  }
  numeros ??= await (await fetch(new URL("numeros.json", import.meta.url))).json()
  return { numeros, estado }
}

function montarDados({ numeros, estado }) {
  const porNome = new Map(numeros.times.map((t) => [t.nome, t]))
  const time = (info) => {
    const n = porNome.get(info.nome) ?? {}
    const r = TIMES[info.nome] ?? {}
    return {
      ...n,
      ...r,
      nome: info.nome,
      exibir: r.exibir ?? info.nome,
      logo: logo(info.id ?? n.id),
      jogadores: r.jogadores?.map((j) => ({ ...j, foto: j.foto ?? foto(j.blast) })),
      curto: info.curto ?? n.curto ?? r.curto,
      cor: info.cor ?? n.cor ?? KLEIN,
      detalhe: info.detalhe ?? n.detalhe ?? PAPEL,
      pais: info.pais ?? n.pais,
    }
  }
  const precisa = (s) => s.precisa ?? Math.ceil((Number(String(s.tipo).replace(/\D/g, "")) || 5) / 2)
  let series = estado
    ? estado.series.map((s) => ({ ...s, a: time(s.a), b: time(s.b) }))
    : numeros.series.map((s) => ({
        ...s,
        a: time({ nome: s.a, ...pick(porNome.get(s.a)) }),
        b: time({ nome: s.b, ...pick(porNome.get(s.b)) }),
      }))
  function pick(t) {
    return t ? { id: t.id, curto: t.curto, cor: t.cor, detalhe: t.detalhe, pais: t.pais } : {}
  }
  const aJogar = series.filter((s) => s.a?.nome && s.b?.nome && Math.max(s.placarA ?? 0, s.placarB ?? 0) < precisa(s))
  let escolhidas
  if (P.get("series")) {
    const ids = P.get("series").split(",")
    escolhidas = ids.map((id) => series.find((s) => s.id === id)).filter(Boolean)
  } else {
    const dia = P.get("dia") ?? (aJogar[0] ? diaBRT(aJogar[0].quando) : null)
    escolhidas = (dia ? series.filter((s) => diaBRT(s.quando) === dia && s.a?.nome && s.b?.nome) : aJogar).sort(
      (x, y) => x.quando.localeCompare(y.quando),
    )
  }
  const jogadores = numeros.jogadores
  const totalJog = jogadores.filter((p) => p.jogos >= 4).length
  // Each player's place in the event on a measure, among those with 4 games or more.
  const posicao = (p, campo) => 1 + jogadores.filter((q) => q.jogos >= 4 && q[campo] > p[campo]).length
  function elenco(t) {
    const doTime = jogadores.filter((p) => p.time === t.nome)
    const pesquisa = t.jogadores ?? []
    const lista = pesquisa.length
      ? pesquisa.map((j) => ({ ...j, stats: doTime.find((p) => norm(p.nome) === norm(j.ign) || norm(p.nome).includes(norm(j.ign)) || norm(j.ign).includes(norm(p.nome))) }))
      : doTime
          .sort((x, y) => y.jogos - x.jogos)
          .slice(0, 3)
          .map((p) => ({ ign: p.nome.trim(), stats: p }))
    return lista.slice(0, 3)
  }
  return { numeros, estado, series, escolhidas, elenco, posicao, totalJog, porNome }
}

// ---------- the slides ----------
// Each returns { el, tl (paused, its entrance), dur (seconds on screen with auto), cores (the wipe's) }.

function cenaAbertura(D) {
  const n = D.numeros
  const el = h("div", "cena abertura")
  const fitas = [0, 1, 2].map((i) => {
    const f = h("div", "fita display contorno", "RLCS KICK-OFF RLCS KICK-OFF RLCS KICK-OFF RLCS KICK-OFF")
    f.style.top = `${-60 + i * 370}px`
    el.appendChild(f)
    return f
  })
  const titulo = h("div", "titulo")
  const l1 = h("div", "display grande", "Kick-Off")
  const l2 = h("div", "sub", `${esc(EVENTO.local)}, ${esc(EVENTO.arena)} · ${esc(EVENTO.datas)}`)
  titulo.append(l1, l2)
  el.appendChild(titulo)
  const contas = h("div", "contas")
  const itens = [
    [EVENTO.times, "times"],
    [n.jogos, "jogos"],
    [n.gols, "gols"],
    [n.prorrogacoes, "prorrogações"],
  ].map(([v, r]) => {
    const c = h("div", "conta", `<b class="num">0</b><span>${r}</span>`)
    contas.appendChild(c)
    return [c, v]
  })
  el.appendChild(contas)

  // the eight left, by bracket
  const vivos = new Map()
  for (const s of D.escolhidas.length ? D.series.filter((x) => x.a?.nome && x.b?.nome && Math.max(x.placarA ?? 0, x.placarB ?? 0) < (x.precisa ?? 4)) : [])
    for (const t of [s.a, s.b]) vivos.set(t.nome, { t, chave: /inferior/i.test(s.fase) ? "inferior" : "superior" })
  const oito = h("div", "oito")
  const placas = []
  for (const chave of ["superior", "inferior"]) {
    const ts = [...vivos.values()].filter((v) => v.chave === chave)
    if (!ts.length) continue
    oito.appendChild(h("h3", null, chave === "superior" ? "Chave superior" : "Chave inferior"))
    const linha = h("div", "linha-times")
    for (const { t } of ts) {
      const p = h("div", "placa-time cortado")
      p.style.background = t.cor
      p.style.color = tinta(t.cor)
      const logo = imagem(t.logo, "")
      if (logo) p.appendChild(logo)
      p.insertAdjacentHTML("beforeend", `<b>${esc(t.exibir)}</b><span>${esc(t.series?.[0] ?? 0)} séries vencidas</span>`)
      linha.appendChild(p)
      placas.push(p)
    }
    oito.appendChild(linha)
  }
  oito.style.visibility = "hidden"
  el.appendChild(oito)
  const rodape = h("div", "rodape-oito", `Restam ${vivos.size}. O campeão sai domingo.`)
  rodape.style.visibility = "hidden"
  el.appendChild(rodape)

  const tl = gsap.timeline({ paused: true })
  fitas.forEach((f, i) => tl.fromTo(f, { x: i % 2 ? -900 : -200 }, { x: i % 2 ? -200 : -900, duration: 14, ease: "none" }, 0))
  tl.call(() => som.tocar("impacto", { pico: 0.8 }), null, 0.15)
  const ch = SplitText.create(l1, { type: "chars", mask: "chars" })
  tl.from(ch.chars, { yPercent: 115, duration: 0.9, ease: "expo.out", stagger: 0.04 }, 0.1)
  flash(tl, 0.15, 0.35)
  tl.from(l2, { x: -60, opacity: 0, duration: 0.8, ease: "expo.out" }, 0.55)
  itens.forEach(([c, v], i) => {
    tl.from(c, { y: 60, opacity: 0, duration: 0.7, ease: "expo.out" }, 1.0 + i * 0.12)
    contar(tl, c.querySelector("b"), v, { em: 1.0 + i * 0.12, dur: 1.4, nota: i * 2 })
  })
  tl.call(() => som.tocar("brilho"), null, 2.3)
  if (placas.length) {
    tl.to([titulo, contas], { y: -80, opacity: 0, duration: 0.6, ease: "power3.in" }, 4.6)
    tl.call(() => som.tocar("whoosh", { dur: 0.5, pico: 0.22 }), null, 4.6)
    tl.set([oito, rodape], { visibility: "visible" }, 5.1)
    tl.from(oito.querySelectorAll("h3"), { x: -50, opacity: 0, duration: 0.6, ease: "expo.out", stagger: 0.5 }, 5.1)
    placas.forEach((p, i) => {
      const em = 5.2 + i * 0.13 + (i >= 4 ? 0.25 : 0)
      tl.from(p, { x: 120, y: -120, opacity: 0, duration: 0.6, ease: "expo.out" }, em)
      tl.call(() => som.tocar("pop", { nota: i }), null, em)
    })
    tl.from(rodape, { y: 30, opacity: 0, duration: 0.7, ease: "expo.out" }, 6.6)
  }
  return { el, tl, musica: 3, dur: placas.length ? 10.5 : 5.5, cores: [KLEIN, CLARO, PAPEL, NAVY, KLEIN], fundo: [KLEIN, CLARO] }
}

function cenaVS(D, s) {
  const A = s.a
  const B = distintas(A, s.b)
  const el = h("div", "cena vs")
  const lA = h("div", "lado a")
  const lB = h("div", "lado b")
  lA.style.background = `linear-gradient(135deg, ${A.cor} 40%, ${mistura(A.cor, NAVY, 0.45)})`
  lB.style.background = `linear-gradient(315deg, ${B.cor} 40%, ${mistura(B.cor, NAVY, 0.45)})`
  const logoA = imagem(A.logo, "logo-fundo")
  const logoB = imagem(B.logo, "logo-fundo")
  if (logoA) {
    Object.assign(logoA.style, { left: "-80px", top: "180px" })
    lA.appendChild(logoA)
  }
  if (logoB) {
    Object.assign(logoB.style, { right: "-80px", top: "180px" })
    lB.appendChild(logoB)
  }
  const nA = h("div", "nome a display", esc(A.exibir))
  nA.style.color = tinta(A.cor)
  const nB = h("div", "nome b display", esc(B.exibir))
  nB.style.color = tinta(B.cor)
  const rA = h("div", "regiao", esc(A.regiao ?? ""))
  Object.assign(rA.style, { left: "96px", top: "110px", color: tinta(A.cor) })
  const rB = h("div", "regiao", esc(B.regiao ?? ""))
  Object.assign(rB.style, { right: "96px", bottom: "150px", color: tinta(B.cor), textAlign: "right" })
  // the three players of each side, cut out, behind the name
  const recortes = []
  for (const [t, lado, el] of [
    [A, "a", lA],
    [B, "b", lB],
  ]) {
    D.elenco(t).forEach((j, i) => {
      const img = imagem(j.foto, "recorte")
      if (!img) return
      // each portrait is a wide picture with the player in its middle: placed by its centre, inside its side's half
      const x = lado === "a" ? [500, 820, 1130][i] : [1790, 1510, 1230][i]
      Object.assign(img.style, { left: `${x}px`, top: lado === "a" ? "40px" : "150px", zIndex: String(3 - Math.abs(i - 1)) })
      gsap.set(img, { xPercent: -50 })
      img.addEventListener("sem-imagem", () => img.remove())
      el.appendChild(img)
      recortes.push({ img, lado, i })
    })
  }
  lA.append(nA, rA)
  lB.append(nB, rB)
  el.append(lA, lB)
  const anel = h("div", "anel")
  const anel2 = h("div", "anel")
  el.append(anel, anel2)
  const bola = h("div", null, bolaSVG(PAPEL)).firstElementChild
  el.appendChild(bola)
  const xis = h("div", "xis", "<span>×</span>")
  el.appendChild(xis)
  // the goal explosion: shards cut at 45° in both teams' colours
  const cacos = Array.from({ length: 30 }, (_, i) => {
    const c = h("i", "caco")
    c.style.background = [A.cor, B.cor, PAPEL, OURO][i % 4]
    el.appendChild(c)
    return c
  })
  const contagem = h("div", "contagem display", "<span>3</span><span>2</span><span>1</span>")
  el.appendChild(contagem)
  const quando = BRT(s.quando)
  const info = h(
    "div",
    "info",
    `<span>${esc(s.fase)}</span><span>${MD(s.tipo)}</span><span>${DIAS[quando.getUTCDay()]}, ${horaBRT(s.quando)}</span>`,
  )
  el.appendChild(info)

  // the kickoff's countdown first, then the face to face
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
    caber(nA, 1100, 230)
    caber(nB, 1100, 230)
  }, null, 0)
  tl.call(() => som.tocar("riser", { dur: 1.0 }), null, 0)
  tl.from(lA, { xPercent: -100, duration: 0.7, ease: "expo.out" }, 0)
  tl.from(lB, { xPercent: 100, duration: 0.7, ease: "expo.out" }, 0)
  tl.from(nA, { x: -700, filter: "blur(18px)", duration: 0.9, ease: "expo.out" }, 0.15)
  tl.from(nB, { x: 700, filter: "blur(18px)", duration: 0.9, ease: "expo.out" }, 0.15)
  tl.from([rA, rB], { opacity: 0, y: 20, duration: 0.6, ease: "power2.out" }, 0.6)
  recortes.forEach(({ img, lado, i }) =>
    tl.from(img, { x: lado === "a" ? -260 : 260, opacity: 0, duration: 1.0, ease: "expo.out" }, 0.2 + (lado === "a" ? i : 2 - i) * 0.07),
  )
  recortes.forEach(({ img, lado }) => tl.to(img, { x: lado === "a" ? "-=30" : "+=30", duration: 5, ease: "none" }, 1.2))
  if (logoA) tl.from(logoA, { scale: 1.5, opacity: 0, duration: 1.4, ease: "expo.out" }, 0.1)
  if (logoB) tl.from(logoB, { scale: 1.5, opacity: 0, duration: 1.4, ease: "expo.out" }, 0.1)
  // the ball comes down the diagonal and slams the middle
  tl.fromTo(bola, { x: -1100, y: -1100, rotation: -360, scale: 0.7 }, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.55, ease: "power3.in" }, 0.45)
  tl.call(() => som.tocar("impacto", { pico: 0.75 }), null, 1.0)
  tl.call(() => som.tocar("explosao", { pico: 0.22 }), null, 1.0)
  tl.call(() => som.musica("nivel", 3), null, 1.0)
  cacos.forEach((c, i) => {
    const ang = (i / cacos.length) * Math.PI * 2 + (i % 3) * 0.21
    const raio = 380 + ((i * 137) % 520)
    tl.fromTo(
      c,
      { x: 0, y: 0, rotation: 45, scale: 0.4, opacity: 1 },
      { x: Math.cos(ang) * raio, y: Math.sin(ang) * raio, rotation: 45 + ((i * 97) % 360), scale: 1 + (i % 4) * 0.35, opacity: 0, duration: 1.1 + (i % 5) * 0.12, ease: "expo.out" },
      1.0,
    )
  })
  flash(tl, 1.0, 0.7)
  tremer(tl, 1.0, 18)
  tl.to(bola, { scale: 0, rotation: 200, duration: 0.25, ease: "back.in(2)" }, 1.02)
  tl.fromTo(anel, { scale: 1, opacity: 1 }, { scale: 90, opacity: 0, borderWidth: 1, duration: 0.9, ease: "expo.out" }, 1.0)
  tl.fromTo(anel2, { scale: 1, opacity: 0.8 }, { scale: 60, opacity: 0, borderWidth: 1, duration: 1.1, ease: "expo.out" }, 1.1)
  tl.from(xis.firstChild, { scale: 3, opacity: 0, duration: 0.6, ease: "expo.out" }, 1.0)
  tl.to([lA, nA], { x: "-=14", duration: 4, ease: "none" }, 1.2)
  tl.to([lB, nB], { x: "+=14", duration: 4, ease: "none" }, 1.2)
  tl.from(info.children, { y: 90, duration: 0.6, ease: "expo.out", stagger: 0.08 }, 1.3)
  tl.call(() => som.tocar("brilho", { base: -5 }), null, 1.35)
  return { el, tl: tl0, dur: 6.5 + K, musica: 3, cores: [A.cor, PAPEL, B.cor, NAVY, KLEIN], fundo: [A.cor, B.cor] }
}

function mistura(a, b, t) {
  const x = rgb(a)
  const y = rgb(b)
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`
}

function inicialEl(nome, cls) {
  return h("div", `${cls} display contorno`, esc((nome ?? "?").trim()[0]?.toUpperCase() ?? "?"))
}

function cenaTime(D, s, t, outro) {
  const el = h("div", "cena time")
  const laje = h("div", "laje")
  laje.style.background = `linear-gradient(160deg, ${t.cor}, ${mistura(t.cor, NAVY, 0.35)})`
  laje.style.color = tinta(t.cor)
  const logo = imagem(t.logo, "logo")
  const mono = logo ? null : h("div", "monograma display contorno", esc(t.curto ?? t.exibir[0]))
  laje.appendChild(logo ?? mono)
  const nome = h("div", "nome display", esc(t.exibir))
  laje.appendChild(nome)
  const fatos = h("div", "fatos")
  const linhas = [
    ["Melhor título", t.melhorTitulo],
    [t.posicao?.[0], t.posicao?.[1]],
    [t.tecnico ? "Técnico" : null, t.tecnico],
  ].filter(([r, v]) => r && v)
  for (const [r, v] of linhas) fatos.appendChild(h("div", "fato", `<small>${esc(r)}</small><b>${esc(v)}</b>`))
  laje.appendChild(fatos)
  el.appendChild(laje)

  const elenco = h("div", "elenco")
  const cards = D.elenco(t).map((j) => {
    const c = h("div", "jogador cortado")
    const foto = h("div", "foto")
    foto.style.background = `linear-gradient(180deg, ${mistura(t.cor, NAVY, 0.15)}, ${mistura(t.cor, NAVY, 0.7)})`
    const img = imagem(j.foto, "")
    const ini = inicialEl(j.ign, "inicial")
    ini.style.color = tinta(t.cor)
    foto.appendChild(ini)
    if (img) {
      foto.appendChild(img)
      img.addEventListener("sem-imagem", () => img.remove())
      img.addEventListener("load", () => (ini.style.visibility = "hidden"))
    }
    c.appendChild(foto)
    const st = j.stats ?? {}
    const quem = [j.nome, j.pais].filter(Boolean).join(" · ")
    const corpo = h(
      "div",
      "corpo",
      `<div class="ign">${esc(j.ign)}</div>${quem ? `<div class="quem">${esc(quem)}</div>` : ""}<div class="nota">${esc(j.nota ?? "")}</div>`,
    )
    c.appendChild(corpo)
    const stats = h("div", "stats")
    const vals = [
      [st.gols ?? 0, "gols"],
      [st.assistencias ?? 0, "assist."],
      [st.defesas ?? 0, "defesas"],
      [st.mvps ?? 0, "MVPs"],
    ]
    for (const [, r] of vals) stats.appendChild(h("div", null, `<b class="num">0</b><span>${r}</span>`))
    c.appendChild(stats)
    elenco.appendChild(c)
    return { c, foto, vals, stats, ign: corpo.querySelector(".ign") }
  })
  el.appendChild(elenco)

  const caminho = h("div", "caminho", "<span>No Kick-Off</span>")
  const fichas = (t.caminho ?? [])
    .filter((c) => c.terminou)
    .map((c) => {
      const f = h("div", `ficha ${c.venceu ? "v" : "d"}`, `<b>${c.pro}–${c.contra_}</b> ${esc(c.contraCurto ?? c.contra)}`)
      caminho.appendChild(f)
      return f
    })
  if (fichas.length) el.appendChild(caminho)

  const tl = gsap.timeline({ paused: true })
  tl.call(() => {
    caber(nome, 480, 110)
    cards.forEach((k) => caber(k.ign, 300, 56))
  }, null, 0)
  tl.from(laje, { clipPath: "polygon(0 0, 0px 0, 0px 1080px, 0 1080px)", duration: 0.8, ease: "expo.inOut" }, 0)
  tl.from(logo ?? mono, { scale: 0.4, rotation: -20, opacity: 0, duration: 0.9, ease: "back.out(1.6)" }, 0.35)
  tl.call(() => som.tocar("impacto", { pico: 0.45, grave: 1.4 }), null, 0.4)
  const ch = SplitText.create(nome, { type: "chars", mask: "chars" })
  tl.from(ch.chars, { yPercent: 110, duration: 0.7, ease: "expo.out", stagger: 0.03 }, 0.45)
  tl.from(fatos.children, { x: -40, opacity: 0, duration: 0.6, ease: "expo.out", stagger: 0.12 }, 0.8)
  cards.forEach((k, i) => {
    const em = 0.6 + i * 0.16
    tl.from(k.c, { y: 140, opacity: 0, duration: 0.9, ease: "expo.out" }, em)
    tl.from(k.foto, { clipPath: "inset(100% 0 0 0)", duration: 0.9, ease: "expo.inOut" }, em + 0.1)
    tl.call(() => som.tocar("pop", { nota: i * 3 }), null, em)
    k.vals.forEach(([v], j) => contar(tl, k.stats.children[j].querySelector("b"), v, { em: em + 0.7 + j * 0.06, dur: 1.0, ticks: 2, nota: j }))
  })
  if (fichas.length) {
    tl.from(caminho.firstChild, { opacity: 0, duration: 0.4 }, 1.6)
    fichas.forEach((f, i) => {
      tl.from(f, { x: -30, opacity: 0, duration: 0.5, ease: "expo.out" }, 1.7 + i * 0.12)
      tl.call(() => som.tocar("tick", { nota: 5 + i * 2, pico: 0.06 }), null, 1.7 + i * 0.12)
    })
  }
  return { el, tl, musica: 2, dur: 10, cores: [t.cor, PAPEL, t.detalhe ?? KLEIN, NAVY, t.cor], fundo: [t.cor, outro.cor] }
}

// A team's past as a road with boost pads: the ball rolls along it and each pad it takes lights a mark of the team's
// history (LINHAS in times.js), the last one where it stands in this Kick-Off.
function cenaLinha(D, s, t, outro) {
  const marcos = LINHAS[t.nome]
  if (!marcos?.length) return null
  const el = h("div", "cena linha")
  const topo = h("div", "topo")
  const logoEl = imagem(t.logo, "logo")
  if (logoEl) topo.appendChild(logoEl)
  const tit = h("div", "tit", `<div class="rotulo">A história</div><div class="nome display">${esc(t.exibir)}</div>`)
  topo.appendChild(tit)
  el.appendChild(topo)
  const feitos = (t.caminho ?? []).filter((c) => c.terminou)
  const v = feitos.filter((c) => c.venceu).length
  const d = feitos.length - v
  const hoje = feitos.length
    ? `${v} ${v === 1 ? "série vencida" : "séries vencidas"}${d ? `, ${d} ${d === 1 ? "perdida" : "perdidas"}` : ""}. ${s.fase}, ${MD(s.tipo)} contra ${outro.exibir}`
    : `${s.fase}, ${MD(s.tipo)} contra ${outro.exibir}`
  const todos = [...marcos, { ano: "Kick-Off", texto: hoje, agora: true }]
  const estrada = h("div", "estrada")
  estrada.style.setProperty("--c", viva(t))
  el.appendChild(estrada)
  const X0 = 190
  const X1 = 1730
  const passo = (X1 - X0) / (todos.length - 1)
  const largura = Math.min(330, passo - 24)
  const itens = todos.map((m, i) => {
    const x = X0 + i * passo
    const pad = h("div", `pad${m.agora ? " agora" : ""}`)
    pad.style.left = `${x}px`
    const ano = h("div", "ano display", esc(m.ano))
    const txt = h("div", "txt", esc(m.texto))
    for (const e of [ano, txt]) {
      e.style.left = `${x}px`
      e.style.width = `${largura}px`
    }
    if (m.agora) ano.style.color = OURO
    el.append(pad, ano, txt)
    return { pad, ano, txt, x }
  })
  const bola = h("div", null, bolaSVG(viva(t))).firstElementChild
  bola.classList.add("rolando")
  el.appendChild(bola)

  const tl = gsap.timeline({ paused: true })
  tl.call(() => caber(tit.querySelector(".nome"), 1200, 120), null, 0)
  if (logoEl) tl.from(logoEl, { scale: 0.5, opacity: 0, duration: 0.8, ease: "back.out(1.6)" }, 0)
  tl.from(tit.children, { y: 40, opacity: 0, duration: 0.7, ease: "expo.out", stagger: 0.1 }, 0.1)
  tl.from(estrada, { scaleX: 0, transformOrigin: "0 50%", duration: 1.0, ease: "expo.inOut" }, 0.2)
  tl.from(itens.map((k) => k.pad), { scale: 0, duration: 0.5, ease: "back.out(2)", stagger: 0.06 }, 0.6)
  const T0 = 1.1
  const CADA = 0.85
  tl.fromTo(bola, { x: X0 - 260, rotation: 0, opacity: 0 }, { x: X0, rotation: 360, opacity: 1, duration: 0.5, ease: "power2.out" }, T0 - 0.5)
  itens.forEach((k, i) => {
    const em = T0 + i * CADA
    if (i > 0) tl.to(bola, { x: k.x, rotation: `+=${(passo / 300) * 360}`, duration: CADA - 0.05, ease: "power1.inOut" }, em - CADA + 0.05)
    tl.to(k.pad, { keyframes: [{ scale: 1.6, duration: 0.15 }, { scale: 1, duration: 0.35 }] }, em)
    tl.call(() => k.pad.classList.add("aceso"), null, em)
    tl.call(() => som.tocar("pegar", { nota: i * 2 }), null, em)
    tl.from(k.ano, { y: 40, opacity: 0, duration: 0.6, ease: "expo.out" }, em)
    tl.from(k.txt, { y: -24, opacity: 0, duration: 0.6, ease: "expo.out" }, em + 0.08)
  })
  const fimRolar = T0 + (itens.length - 1) * CADA
  tl.to(bola, { scale: 0, duration: 0.3, ease: "back.in(2)" }, fimRolar + 0.5)
  return { el, tl, dur: fimRolar + 6, musica: 1, cores: [t.cor, NAVY, t.detalhe ?? KLEIN, PAPEL, t.cor], fundo: [t.cor, outro.cor] }
}

function cenaNumeros(D, s) {
  const A = s.a
  const B = distintas(A, s.b)
  const el = h("div", "cena duelo")
  const cab = h("div", "cab")
  const na = h("div", "a display", esc(A.exibir))
  na.style.borderBottom = `12px solid ${viva(A)}`
  const nb = h("div", "b display", esc(B.exibir))
  nb.style.borderBottom = `12px solid ${viva(B)}`
  cab.append(na, h("div", "meio", "no Kick-Off, por jogo"), nb)
  el.appendChild(cab)
  const linhas = h("div", "linhas")
  const MEDIDAS = [
    ["Jogos vencidos", "vitoriasPct", 0, "%", true, `${A.jogos?.[0] ?? 0}–${A.jogos?.[1] ?? 0} e ${B.jogos?.[0] ?? 0}–${B.jogos?.[1] ?? 0}`],
    ["Gols", "golsPorJogo", 2, "", true],
    ["Gols sofridos", "sofridosPorJogo", 2, "", false],
    ["Chutes", "chutesPorJogo", 1, "", true],
    ["Defesas", "defesasPorJogo", 1, "", true],
    ["Posse de bola", "possePct", 1, "%", true],
    ["Demolições", "demosPorJogo", 1, "", true],
  ]
  const rows = MEDIDAS.map(([rot, campo, dec, suf, maior, sub]) => {
    const va = A[campo] ?? 0
    const vb = B[campo] ?? 0
    const max = Math.max(va, vb) || 1
    const melhorA = maior ? va >= vb : va <= vb
    const melhorB = maior ? vb >= va : vb <= va
    const linha = h("div", "linha")
    const mk = (lado, v, melhor, t) => {
      const d = h("div", `lado ${lado}`)
      const barra = h("div", "barra")
      barra.style.width = `${Math.max(0.08, v / max) * 640}px`
      barra.style.background = viva(t)
      if (!melhor) barra.classList.add("pior")
      const val = h("div", "valor num")
      val.style.color = melhor ? tinta(viva(t)) : PAPEL
      if (lado === "a") val.style.textAlign = "right"
      d.append(barra, val)
      return { d, barra, val, v }
    }
    const a = mk("a", va, melhorA, A)
    const b = mk("b", vb, melhorB, B)
    const r = h("div", "rot", `${esc(rot)}${sub ? `<small>${esc(sub)}</small>` : ""}`)
    linha.append(a.d, r, b.d)
    linhas.appendChild(linha)
    return { linha, a, b, dec, suf, r }
  })
  el.appendChild(linhas)
  const base = Math.min(A.comReplay ?? 0, B.comReplay ?? 0)
  el.appendChild(
    h("div", "nota-rodape", `Dos replays oficiais no ballchasing.com (${A.comReplay ?? 0} jogos de ${esc(A.curto)}, ${B.comReplay ?? 0} de ${esc(B.curto)}); jogos vencidos e gols, da BLAST.`),
  )
  void base

  const tl = gsap.timeline({ paused: true })
  tl.call(() => {
    caber(na, 760, 92)
    caber(nb, 760, 92)
  }, null, 0)
  tl.from(na, { x: -200, opacity: 0, duration: 0.8, ease: "expo.out" }, 0)
  tl.from(nb, { x: 200, opacity: 0, duration: 0.8, ease: "expo.out" }, 0)
  tl.from(cab.children[1], { opacity: 0, y: 20, duration: 0.6 }, 0.3)
  rows.forEach((r, i) => {
    const em = 0.5 + i * 0.16
    tl.from(r.r, { opacity: 0, y: 20, duration: 0.5, ease: "expo.out" }, em)
    tl.from([r.a.barra, r.b.barra], { scaleX: 0, duration: 1.0, ease: "expo.out" }, em + 0.05)
    tl.call(() => som.tocar("pop", { nota: i, pico: 0.12 }), null, em)
    contar(tl, r.a.val, r.a.v, { dec: r.dec, sufixo: r.suf, em: em + 0.05, dur: 1.0, ticks: 1, nota: i })
    contar(tl, r.b.val, r.b.v, { dec: r.dec, sufixo: r.suf, em: em + 0.05, dur: 1.0, ticks: 0 })
  })
  tl.call(() => som.tocar("brilho", { pico: 0.08 }), null, 0.5 + rows.length * 0.16 + 0.6)
  return { el, tl, musica: 1, dur: 10, cores: [A.cor, NAVY, B.cor, KLEIN, PAPEL], fundo: [A.cor, B.cor] }
}

function confronto(a, b) {
  return CONFRONTOS[`${a}|${b}`] ?? CONFRONTOS[`${b}|${a}`] ?? null
}

function cenaHistorico(D, s) {
  const A = s.a
  const B = distintas(A, s.b)
  const c = confronto(A.nome, B.nome)
  if (!c) return null
  const el = h("div", "cena historico")
  if (!c.series?.length) return cenaPrimeiro(c, A, B, el)
  el.appendChild(h("div", "titulo", "Confronto direto"))
  const ra = c.recorde?.[A.nome] ?? 0
  const rb = c.recorde?.[B.nome] ?? 0
  const placar = h("div", "placar")
  const ta = h("div", "t", esc(A.exibir))
  ta.style.borderBottom = `10px solid ${viva(A)}`
  const tb = h("div", "t", esc(B.exibir))
  tb.style.borderBottom = `10px solid ${viva(B)}`
  const nA = h("div", "n num", "0")
  const nB = h("div", "n num", "0")
  placar.append(ta, nA, h("div", "x", "×"), nB, tb)
  el.appendChild(placar)
  const total = ra + rb
  el.appendChild(h("div", "sub", total ? `em séries${c.desde ? `, desde ${esc(c.desde)}` : ""}` : esc(c.semJogos ?? "Primeiro confronto oficial")))
  const jogos = h("div", "jogos")
  const cards = (c.series ?? []).slice(0, 5).map((m) => {
    const venc = m.vencedor === A.nome ? A : m.vencedor === B.nome ? B : null
    const k = h(
      "div",
      "encontro cortado",
      `<small>${esc(m.data)}</small><div class="ev">${esc(m.evento)}</div><div class="res num">${esc(m.placar)}<span>${esc(venc?.curto ?? "")}</span></div>`,
    )
    k.style.setProperty("--c", venc ? viva(venc) : CLARO)
    jogos.appendChild(k)
    return k
  })
  el.appendChild(jogos)
  const notas = h("div", "notas")
  for (const n of (c.notas ?? []).slice(0, 2)) notas.appendChild(h("div", null, esc(n)))
  el.appendChild(notas)

  const tl = gsap.timeline({ paused: true })
  tl.from(el.querySelector(".titulo"), { opacity: 0, x: -30, duration: 0.6, ease: "expo.out" }, 0)
  tl.from(ta, { x: -120, opacity: 0, duration: 0.8, ease: "expo.out" }, 0.1)
  tl.from(tb, { x: 120, opacity: 0, duration: 0.8, ease: "expo.out" }, 0.1)
  tl.from([nA, nB, placar.querySelector(".x")], { scale: 0.3, opacity: 0, duration: 0.7, ease: "back.out(1.8)", stagger: 0.08 }, 0.35)
  tl.call(() => som.tocar("impacto", { pico: 0.5, grave: 1.2 }), null, 0.4)
  contar(tl, nA, ra, { em: 0.4, dur: 0.9, ticks: 3 })
  contar(tl, nB, rb, { em: 0.4, dur: 0.9, ticks: 0 })
  tl.from(el.querySelector(".sub"), { opacity: 0, duration: 0.6 }, 0.9)
  cards.forEach((k, i) => {
    tl.from(k, { x: 160, opacity: 0, duration: 0.7, ease: "expo.out" }, 1.0 + i * 0.12)
    tl.call(() => som.tocar("tick", { nota: i * 2, pico: 0.06 }), null, 1.0 + i * 0.12)
  })
  tl.from(notas.children, { opacity: 0, y: 20, duration: 0.6, ease: "expo.out", stagger: 0.2 }, 1.8)
  return { el, tl, musica: 1, dur: 9, cores: [B.cor, PAPEL, A.cor, NAVY, KLEIN], fundo: [A.cor, B.cor] }
}

function cenaPrimeiro(c, A, B, el) {
  el.classList.add("primeiro")
  const t = h("div", "grande display", "Primeiro confronto")
  const sub = h("div", "sub2", esc(c.semJogos ?? ""))
  const notas = h("div", "notas")
  for (const n of (c.notas ?? []).slice(0, 2)) notas.appendChild(h("div", null, esc(n)))
  el.append(t, sub, notas)
  const tl = gsap.timeline({ paused: true })
  tl.call(() => caber(t, 1680, 200), null, 0)
  const ch = SplitText.create(t, { type: "chars", mask: "chars" })
  tl.from(ch.chars, { yPercent: 110, duration: 0.8, ease: "expo.out", stagger: 0.025 }, 0)
  tl.call(() => som.tocar("impacto", { pico: 0.6 }), null, 0.1)
  tl.from(sub, { opacity: 0, y: 30, duration: 0.7, ease: "expo.out" }, 0.6)
  tl.from(notas.children, { opacity: 0, x: -40, duration: 0.6, ease: "expo.out", stagger: 0.2 }, 1.1)
  return { el, tl, musica: 1, dur: 8, cores: [B.cor, PAPEL, A.cor, NAVY, KLEIN], fundo: [A.cor, B.cor] }
}

// The series' stories, one line at a time, big, word by word (a product ad's captions).
function cenaHistorias(D, s) {
  const A = s.a
  const B = distintas(A, s.b)
  const linhas = HISTORIAS[`${A.nome}|${B.nome}`] ?? HISTORIAS[`${B.nome}|${A.nome}`]
  if (!linhas?.length) return null
  const el = h("div", "cena historias")
  el.appendChild(h("div", "rotulo topo", "Pra ficar de olho"))
  // each line holds (a stop: the dock's ▶, or its reading time with auto) before the next comes
  const PASSO = 1.6
  const paradas = []
  const tl = gsap.timeline({ paused: true })
  tl.from(el.querySelector(".topo"), { opacity: 0, y: -20, duration: 0.5 }, 0)
  linhas.forEach((texto, i) => {
    const l = h("div", "frase-grande", esc(texto))
    const barra = h("i", "risco")
    barra.style.background = i % 2 ? viva(B) : viva(A)
    l.prepend(barra)
    el.appendChild(l)
    const em = 0.2 + i * PASSO
    const w = SplitText.create(l, { type: "words", mask: "words" })
    tl.set(l, { visibility: "visible" }, em)
    tl.from(barra, { scaleY: 0, duration: 0.5, ease: "expo.out" }, em)
    tl.from(w.words, { yPercent: 110, duration: 0.6, ease: "expo.out", stagger: 0.045 }, em)
    tl.call(() => som.tocar("whoosh", { dur: 0.45, pico: 0.14, de: 600, ate: 5000 }), null, em)
    if (i < linhas.length - 1) {
      paradas.push({ t: em + 1.0, ler: lerTexto(texto) })
      tl.to(w.words, { yPercent: -110, duration: 0.45, ease: "power3.in", stagger: 0.015 }, em + 1.05)
      tl.to(barra, { scaleY: 0, duration: 0.4, ease: "power3.in" }, em + 1.1)
    }
  })
  const ultimo = paradas.at(-1)?.t ?? 0
  const lerFim = PASSO + lerTexto(linhas.at(-1))
  return { el, tl, paradas, dur: ultimo + lerFim, lerFim, musica: 1, cores: [A.cor, B.cor, NAVY, PAPEL, KLEIN], fundo: [A.cor, B.cor] }
}

function cenaDestaque(D, s) {
  const A = s.a
  const B = distintas(A, s.b)
  const melhor = (t) => {
    const l = D.elenco(t).filter((j) => j.stats)
    return l.sort((x, y) => (y.stats.pontosPorJogo ?? 0) - (x.stats.pontosPorJogo ?? 0))[0]
  }
  const ja = melhor(A)
  const jb = melhor(B)
  if (!ja || !jb) return null
  const el = h("div", "cena destaque")
  el.appendChild(h("div", "titulo-meio", "De olho em"))
  const metades = [
    [A, ja, "a"],
    [B, jb, "b"],
  ].map(([t, j, lado]) => {
    const m = h("div", `metade ${lado}`)
    m.style.background =
      lado === "a"
        ? `linear-gradient(135deg, ${mistura(t.cor, NAVY, 0.25)}, ${mistura(t.cor, NAVY, 0.8)})`
        : `linear-gradient(225deg, ${mistura(t.cor, NAVY, 0.25)}, ${mistura(t.cor, NAVY, 0.8)})`
    const ret = h("div", "retrato cortado")
    ret.style.background = `linear-gradient(180deg, ${t.cor}, ${mistura(t.cor, NAVY, 0.6)})`
    const ini = inicialEl(j.ign, "inicial")
    ini.style.color = tinta(t.cor)
    ret.appendChild(ini)
    const img = imagem(j.foto, "")
    if (img) {
      ret.appendChild(img)
      img.addEventListener("sem-imagem", () => img.remove())
      img.addEventListener("load", () => (ini.style.visibility = "hidden"))
    }
    m.appendChild(ret)
    const st = j.stats
    const pos = D.posicao(st, "pontosPorJogo")
    const dados = h(
      "div",
      "dados",
      `<div class="de">${esc(t.exibir)}</div><div class="ign display">${esc(j.ign)}</div>${
        pos <= 10 ? `<div class="selo-rank">${pos}º em pontos por jogo entre ${D.totalJog}</div>` : ""
      }`,
    )
    m.appendChild(dados)
    const grade = h("div", "grade")
    const vals = [
      [st.pontosPorJogo, "pontos por jogo", 0],
      [st.gols, "gols", 0],
      [st.defesas, "defesas", 0],
      [st.mvps, "MVPs", 0],
    ]
    for (const [, r] of vals) grade.appendChild(h("div", "cortado", `<b class="num">0</b><span>${r}</span>`))
    m.appendChild(grade)
    if (j.nota) m.appendChild(h("div", "frase", esc(j.nota)))
    el.appendChild(m)
    return { m, ret, dados, grade, vals, ign: dados.querySelector(".ign"), lado }
  })
  const tl = gsap.timeline({ paused: true })
  tl.call(() => metades.forEach((k) => caber(k.ign, 380, 84)), null, 0)
  metades.forEach((k, i) => {
    const em = i * 0.25
    tl.from(k.m, { xPercent: k.lado === "a" ? -100 : 100, duration: 0.8, ease: "expo.out" }, em)
    tl.from(k.ret, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut" }, em + 0.2)
    tl.from(k.dados.children, { x: 60, opacity: 0, duration: 0.7, ease: "expo.out", stagger: 0.1 }, em + 0.4)
    tl.call(() => som.tocar("impacto", { pico: 0.4, grave: 1.3 }), null, em + 0.2)
    k.vals.forEach(([v], j) => {
      tl.from(k.grade.children[j], { y: 40, opacity: 0, duration: 0.6, ease: "expo.out" }, em + 0.7 + j * 0.08)
      contar(tl, k.grade.children[j].querySelector("b"), v ?? 0, { em: em + 0.7 + j * 0.08, dur: 1.1, ticks: 2, nota: j * 2 })
    })
    const fr = k.m.querySelector(".frase")
    if (fr) tl.from(fr, { opacity: 0, y: 20, duration: 0.6 }, em + 1.4)
  })
  tl.from(el.querySelector(".titulo-meio"), { y: -80, duration: 0.6, ease: "expo.out" }, 0.3)
  tl.call(() => som.tocar("brilho"), null, 1.6)
  return { el, tl, musica: 2, dur: 9, cores: [A.cor, B.cor, PAPEL, NAVY, KLEIN], fundo: [A.cor, B.cor] }
}

function cenaBolao(D, s) {
  if (s.aberta === false) return null
  const A = s.a
  const B = distintas(A, s.b)
  const el = h("div", "cena bolao")
  const centro = h("div", "centro")
  const rot = h("div", "rotulo", "Bolão do chat")
  const grande = h("div", "grande display", "Manda o seu palpite")
  const exemplo = `!palpite ${(A.curto ?? A.exibir).toLowerCase()} 4-2`
  const comando = h("div", "comando cortado", `<span class="txt"></span><i></i>`)
  const regras = h("div", "regras", `<span>Placar exato <b>3 pontos</b></span><span>Só o vencedor <b>1 ponto</b></span><span>Quem liderar no domingo leva <b>10 Σ</b></span>`)
  centro.append(rot, grande, comando, regras)
  el.appendChild(centro)
  const p = s.palpites
  let torcida = null
  if (p?.total) {
    torcida = h("div", "torcida")
    const pa = Math.round((100 * p.a) / p.total)
    torcida.innerHTML = `<p><b class="num">0</b> palpites até agora</p><div class="barras"><div style="width:${pa}%;background:${viva(A)};color:${tinta(viva(A))}">${esc(A.curto)} ${pa}%</div><div style="width:${100 - pa}%;background:${viva(B)};color:${tinta(viva(B))}">${100 - pa}% ${esc(B.curto)}</div></div>`
    el.appendChild(torcida)
  }
  const tl = gsap.timeline({ paused: true })
  tl.call(() => caber(grande, 1700, 150), null, 0)
  tl.from(rot, { opacity: 0, y: 20, duration: 0.5 }, 0)
  const ch = SplitText.create(grande, { type: "words,chars", mask: "chars" })
  tl.from(ch.chars, { yPercent: 110, duration: 0.7, ease: "expo.out", stagger: 0.018 }, 0.1)
  tl.from(comando, { scaleX: 0, transformOrigin: "50% 50%", duration: 0.6, ease: "expo.inOut" }, 0.7)
  const txt = comando.querySelector(".txt")
  const o = { n: 0 }
  tl.to(o, {
    n: exemplo.length,
    duration: exemplo.length * 0.055,
    ease: "none",
    onUpdate: () => {
      const n = Math.round(o.n)
      if (txt.textContent.length !== n) {
        txt.textContent = exemplo.slice(0, n)
        som.tocar("tick", { nota: (n * 3) % 12, pico: 0.03 })
      }
    },
  }, 1.2)
  tl.to(comando.querySelector("i"), { opacity: 0, repeat: 9, yoyo: true, duration: 0.35, ease: "steps(1)" }, 1.2)
  tl.from(regras.children, { y: 40, opacity: 0, duration: 0.6, ease: "expo.out", stagger: 0.12 }, 2.4)
  tl.call(() => som.tocar("brilho", { base: 2 }), null, 2.7)
  if (torcida) {
    tl.from(torcida, { opacity: 0, y: 30, duration: 0.6 }, 2.9)
    contar(tl, torcida.querySelector("b"), p.total, { em: 2.9, dur: 1.0, ticks: 3 })
    tl.from(torcida.querySelectorAll(".barras div"), { scaleX: 0, transformOrigin: (i) => (i ? "100% 50%" : "0 50%"), duration: 1, ease: "expo.out" }, 3.0)
  }
  return { el, tl, musica: 3, dur: 7, cores: [KLEIN, OURO, PAPEL, NAVY, KLEIN], fundo: [KLEIN, A.cor] }
}

function cenaLideres(D) {
  const L = D.numeros.lideres
  const el = h("div", "cena lideres")
  const titulo = h("div", "titulo display", "Os melhores do Kick-Off")
  el.appendChild(titulo)
  const vivos = new Set(D.escolhidas.flatMap((s) => [s.a.nome, s.b.nome]))
  const cols = h("div", "colunas")
  const grupos = [
    ["Gols", "gols"],
    ["Defesas", "defesas"],
    ["Demolições", "demos"],
    ["MVPs", "mvps"],
  ]
  const itens = []
  grupos.forEach(([rot, k], gi) => {
    const col = h("div", "col")
    col.appendChild(h("h3", null, rot))
    for (const [i, p] of (L[k] ?? []).slice(0, 4).entries()) {
      const t = D.porNome.get(p.time) ?? {}
      const tt = { ...t, ...(D.series.find((s) => s.a.nome === p.time)?.a ?? D.series.find((s) => s.b.nome === p.time)?.b ?? {}) }
      const exibir = TIMES[p.time]?.exibir ?? p.time
      const li = h(
        "div",
        `lider${vivos.size && !vivos.has(p.time) ? " fora" : ""}`,
        `<div class="pos">${i + 1}</div><div class="q"><b>${esc(p.nome.trim())}</b><span>${esc(exibir)}</span></div><div class="v num">0</div>`,
      )
      li.style.setProperty("--c", tt.cor ? viva(tt) : CLARO)
      col.appendChild(li)
      itens.push({ li, v: p.valor, gi, i })
    }
    cols.appendChild(col)
  })
  el.appendChild(cols)
  el.appendChild(h("div", "nota-rodape", `Dos replays oficiais de ${D.numeros.jogosComReplay} dos ${D.numeros.jogos} jogos; em cor, quem ainda joga hoje.`))
  const tl = gsap.timeline({ paused: true })
  const ch = SplitText.create(titulo, { type: "chars", mask: "chars" })
  tl.from(ch.chars, { yPercent: 110, duration: 0.8, ease: "expo.out", stagger: 0.02 }, 0)
  tl.call(() => som.tocar("impacto", { pico: 0.6 }), null, 0.1)
  tl.from(cols.querySelectorAll("h3"), { opacity: 0, y: 20, duration: 0.5, stagger: 0.1 }, 0.5)
  for (const it of itens) {
    const em = 0.7 + it.gi * 0.15 + it.i * 0.1
    tl.from(it.li, { x: -60, opacity: 0, duration: 0.6, ease: "expo.out" }, em)
    contar(tl, it.li.querySelector(".v"), it.v, { em, dur: 1.0, ticks: it.i === 0 ? 2 : 0, nota: it.gi * 3 })
  }
  tl.call(() => som.tocar("brilho", { base: 5 }), null, 1.9)
  return { el, tl, musica: 3, dur: 11, cores: [OURO, KLEIN, PAPEL, NAVY, CLARO], fundo: [KLEIN, OURO] }
}

// ---------- the running order ----------
// Per series: the face to face; the past (each team's history, then their meetings); the present (each team's
// players, the numbers side by side, the stories); the series itself (the player to watch, the bolão).
function roteiro(D) {
  const seg = [{ nome: "Abertura", cenas: [{ nome: "Abertura", f: () => cenaAbertura(D) }] }]
  for (const s of D.escolhidas) {
    const B = distintas(s.a, s.b)
    const A = s.a
    seg.push({
      nome: `${A.curto} × ${B.curto}`,
      serie: s,
      cenas: [
        { nome: "Frente a frente", f: () => cenaVS(D, s) },
        { nome: `História: ${A.exibir}`, f: () => cenaLinha(D, s, A, B) },
        { nome: `História: ${B.exibir}`, f: () => cenaLinha(D, s, B, A) },
        { nome: "Confronto direto", f: () => cenaHistorico(D, s) },
        { nome: `Elenco: ${A.exibir}`, f: () => cenaTime(D, s, A, B) },
        { nome: `Elenco: ${B.exibir}`, f: () => cenaTime(D, s, B, A) },
        { nome: "Números no Kick-Off", f: () => cenaNumeros(D, s) },
        { nome: "Pra ficar de olho", f: () => cenaHistorias(D, s) },
        { nome: "De olho em", f: () => cenaDestaque(D, s) },
        { nome: "Bolão", f: () => cenaBolao(D, s) },
      ],
    })
  }
  seg.push({ nome: "Líderes", cenas: [{ nome: "Líderes", f: () => cenaLideres(D) }] })
  const fila = []
  seg.forEach((sg, si) => sg.cenas.forEach((c) => fila.push({ ...c, si })))
  return { seg, fila }
}

// ---------- the player ----------
// Every slide plays its entrance, then holds: with auto, for its reading time (the boost gauge drains with it),
// without, until ▶. A slide may stop on the way (the stories, a line at a time). ⏸ freezes the countdown, +5 s adds
// to it, ▶ during an entrance plays it fast up to its next stop. In OBS it plays only while its source is on program
// (the music and every move hold off the air), and coming on the air after a segment ended starts the next series'.
let D, R
let atual = -1
let vivo = null // the slide on screen
let limite = null // the segment it stops after
let terminou = false
let segurando = null // { total, restante, depois, tween }: the hold before the next step
let pausado = false
const EM_OBS = !!window.obsstudio && !CAPTURA
let noAr = !EM_OBS
let tocou = false // has anything played yet

function proximoValido(k, dir) {
  // a slide whose builder returns null (no data) is skipped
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
}

// A segment alone (the dock's buttons), or a range of them.
function irSegmento(si, ate = si) {
  const k = R.fila.findIndex((f) => f.si === si)
  if (k < 0) return
  limite = ate
  if (terminou || !tocou) som.musica("iniciar")
  ir(k)
}

// The next series to play: the first of the day not over yet (the hub's scores, read again), else the leaders.
async function proximaSerie() {
  try {
    const r = await fetch(`${HUB}/estado`, { signal: AbortSignal.timeout(2500) })
    if (r.ok) {
      const e = await r.json()
      for (const sg of R.seg) {
        const s = sg.serie && e.series.find((x) => x.id === sg.serie.id)
        if (s) Object.assign(sg.serie, { placarA: s.placarA, placarB: s.placarB, quando: s.quando })
      }
    }
  } catch {}
  const precisa = (s) => s.precisa ?? Math.ceil((Number(String(s.tipo).replace(/\D/g, "")) || 5) / 2)
  const si = R.seg.findIndex((sg) => sg.serie && Math.max(sg.serie.placarA ?? 0, sg.serie.placarB ?? 0) < precisa(sg.serie))
  return si >= 0 ? si : R.seg.length - 1
}

// Coming on the air: carry on where it was, or (nothing played yet, or the last segment over) start the next
// series' segment, with the opening before it the first time.
async function noArAgora(sim) {
  noAr = sim
  som.suspender(!sim)
  if (sim) gsap.globalTimeline.resume()
  else gsap.globalTimeline.pause()
  if (sim && (!tocou || terminou)) {
    const si = await proximaSerie()
    if (!tocou) irSegmento(0, si)
    else irSegmento(si)
  }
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
  try {
    localStorage.setItem("rlcs:apresentacao:estado", JSON.stringify({ ...estado, em: Date.now() }))
  } catch {}
  const c = $("#controle")
  if (c && !CAPTURA) c.innerHTML = `<span>${esc(R.seg[k?.si]?.nome ?? "")}</span><span>${esc(estado.cena)}</span><span>${auto ? "auto" : "manual"}${pausado ? " ⏸" : ""}</span>`
}

function comando(c) {
  if (!c?.acao) return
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
  if (e.key === "ArrowRight") comando({ acao: "proximo" })
  else if (e.key === "ArrowLeft") comando({ acao: "anterior" })
  else if (e.key === "ArrowDown") irSegmento(Math.min(R.seg.length - 1, (R.fila[atual]?.si ?? 0) + 1))
  else if (e.key === "ArrowUp") irSegmento(Math.max(0, (R.fila[atual]?.si ?? 0) - 1))
  else if (e.key === " ") comando({ acao: "pausar" })
  else if (e.key === "a") comando({ acao: "auto" })
  else if (e.key === "+") comando({ acao: "mais" })
})
addEventListener("storage", (e) => {
  if (e.key !== "rlcs:apresentacao" || !e.newValue) return
  try {
    comando(JSON.parse(e.newValue))
  } catch {}
})
addEventListener("obsSourceActiveChanged", (e) => noArAgora(!!e.detail?.active))

// ---------- start ----------
await document.fonts.ready
D = montarDados(await carregar())
R = roteiro(D)
window.__apresentacao = { D, R, comando }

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
    renderizarSom: (dur) => renderizar(som.registro, dur, VOLUME, MUSICA),
  }
} else {
  gsap.ticker.add((t, dt) => passo(Math.min(dt, 100) / 1000))
}

if (EM_OBS) {
  // on program already? (an OBS that can't say waits for its event)
  try {
    window.obsstudio.getCurrentScene?.((cena) => {
      if (/pré-jogo/i.test(cena?.name ?? "") && !noAr) noArAgora(true)
    })
  } catch {}
  medir(true)
} else {
  const s0 = P.has("segmento") ? Number(P.get("segmento")) : 0
  irSegmento(s0, P.has("ate") ? Number(P.get("ate")) : P.has("segmento") ? s0 : R.seg.length - 1)
}
window.__pronto = true
