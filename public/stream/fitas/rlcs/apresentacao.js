// The RLCS fita (fitas/rlcs.html has what it is and its parameters): the RLCS Club Kick-Off's teams and players in
// motion design, on the kit (../kit/motor.js: the pace, the gauge, the wipe, the sounds, the music). Since 2026-12-12
// it's a tape the Cinema plays; ?serie=final is the Grande Final's (fitas.js), the day's series without it. Only this
// Kick-Off shows (Luan, 2026-12-12): the teams' past (LINHAS, CONFRONTOS, HISTORIAS in times.js) stays there unshown.
import {
  CLARO, KLEIN, NAVY, OURO, P, PAPEL, SplitText, bolaSVG, caber, contar, esc, flash, fmt, gsap, h, imagem, luz,
  mistura, norm, rgb, som, tinta, tocarFita, tremer,
} from "../kit/motor.js"
import { EVENTO, TIMES, foto, logo } from "./times.js"

const HUB = P.get("rlcs") ?? "http://127.0.0.1:8803"
const FINAL = P.get("serie") === "final"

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
  // a series BLAST created before knowing its teams has a or b null
  let series = estado
    ? estado.series.map((s) => ({ ...s, a: s.a?.nome ? time(s.a) : null, b: s.b?.nome ? time(s.b) : null }))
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
  if (FINAL) escolhidas = [final(series, precisa)].filter(Boolean)
  else if (P.get("series")) {
    const ids = P.get("series").split(",")
    escolhidas = ids.map((id) => series.find((s) => s.id === id)).filter(Boolean)
  } else {
    const dia = P.get("dia") ?? (aJogar[0] ? diaBRT(aJogar[0].quando) : null)
    escolhidas = (dia ? series.filter((s) => diaBRT(s.quando) === dia && s.a?.nome && s.b?.nome) : aJogar).sort(
      (x, y) => x.quando.localeCompare(y.quando),
    )
  }
  const jogadores = numeros.jogadores
  for (const p of jogadores) p.assistenciasPorJogo ??= p.jogos ? p.assistencias / p.jogos : 0
  const regulares = jogadores.filter((p) => p.jogos >= 4)
  const totalJog = regulares.length
  // the event's average and best on a measure, among those with 4 games or more
  const media = (campo) => regulares.reduce((a, p) => a + (p[campo] ?? 0), 0) / (regulares.length || 1)
  const maximo = (campo) => Math.max(0.001, ...regulares.map((p) => p[campo] ?? 0))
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
  return { numeros, estado, series, escolhidas, elenco, posicao, totalJog, porNome, media, maximo }
}

// The Grande Final (?serie=final): BLAST's "Grand Final" once it exists; until then the upper bracket's winner (the
// UB Final's) against ?b= (a team's name, short name or BLAST id), else the lower bracket's finalist (the LB Final's
// winner) or, before that is played, the team still alive whose loss came last (the UB Final's loser, waiting in the
// LB Final). ?a= overrides the first. So the tape plays tonight and fills itself in as the bracket does.
function final(series, precisa) {
  const ehFinal = (s) => /grand(e)? final/i.test(s.nome ?? "") || /grande final/i.test(s.fase ?? "")
  const pronta = series.find((s) => ehFinal(s) && s.a?.nome && s.b?.nome)
  const venceu = (s) => {
    if (!s?.a?.nome || !s?.b?.nome) return null
    if (s.vencedor) return s[s.vencedor]
    const n = precisa(s)
    return (s.placarA ?? 0) >= n ? s.a : (s.placarB ?? 0) >= n ? s.b : null
  }
  const todos = new Map()
  for (const s of series) for (const t of [s.a, s.b]) if (t?.nome) todos.set(t.nome, t)
  const achar = (q) => {
    if (!q) return null
    const n = norm(q)
    return [...todos.values()].find((t) => t.id === q || norm(t.nome) === n || norm(t.curto) === n || norm(t.exibir) === n) ?? null
  }
  let a = achar(P.get("a")) ?? (pronta ? null : venceu(series.find((s) => /^ub final$/i.test(s.nome ?? "") || /^final da chave superior/i.test(s.fase ?? ""))))
  let b = achar(P.get("b"))
  if (pronta && !P.get("a") && !P.get("b")) return { ...pronta, fase: "Grande Final" }
  a ??= pronta?.a
  if (!b) b = venceu(series.find((s) => /^lb final$/i.test(s.nome ?? "") || /^final da chave inferior/i.test(s.fase ?? ""))) ?? (pronta ? pronta.b : null)
  if (!b) {
    // alive: lost fewer than two series (double elimination); the latest to lose first
    const derrotas = new Map()
    for (const s of [...series].sort((x, y) => String(x.quando).localeCompare(String(y.quando)))) {
      const w = venceu(s)
      if (!w) continue
      const l = w === s.a ? s.b : s.a
      derrotas.set(l.nome, [...(derrotas.get(l.nome) ?? []), s.quando])
    }
    b =
      [...todos.values()]
        .filter((t) => t.nome !== a?.nome && (derrotas.get(t.nome)?.length ?? 0) === 1)
        .sort((x, y) => String(derrotas.get(y.nome)[0]).localeCompare(String(derrotas.get(x.nome)[0])))[0] ?? null
  }
  if (!a || !b) return null
  return {
    id: pronta?.id ?? "final",
    nome: "Grand Final",
    fase: "Grande Final",
    tipo: "BO7",
    precisa: 4,
    quando: pronta?.quando ?? null,
    a,
    b,
    placarA: 0,
    placarB: 0,
  }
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
  const l2 = h(
    "div",
    "sub",
    FINAL ? `Grande Final · ${esc(EVENTO.local)}, ${esc(EVENTO.arena)}` : `${esc(EVENTO.local)}, ${esc(EVENTO.arena)} · ${esc(EVENTO.datas)}`,
  )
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
  if (FINAL && D.escolhidas[0]) {
    // the two finalists: the upper bracket's and the lower's
    vivos.set(D.escolhidas[0].a.nome, { t: D.escolhidas[0].a, chave: "superior" })
    vivos.set(D.escolhidas[0].b.nome, { t: D.escolhidas[0].b, chave: "inferior" })
  } else
    for (const s of D.escolhidas.length ? D.series.filter((x) => x.a?.nome && x.b?.nome && Math.max(x.placarA ?? 0, x.placarB ?? 0) < (x.precisa ?? 4)) : [])
      for (const t of [s.a, s.b]) vivos.set(t.nome, { t, chave: /inferior/i.test(s.fase) ? "inferior" : "superior" })
  const oito = h("div", FINAL ? "oito dois" : "oito")
  const placas = []
  if (FINAL)
    // the two finalists, big, side by side: the bracket each came through, the logo whole, their run in this Kick-Off
    for (const { t, chave } of vivos.values()) {
      const p = h("div", "placa-final cortado")
      p.style.background = `linear-gradient(150deg, ${mistura(t.cor, PAPEL, 0.08)}, ${t.cor} 45%, ${mistura(t.cor, NAVY, 0.55)})`
      p.style.color = tinta(t.cor)
      const caixa = h("div", "logo-final")
      const logo = imagem(t.logo, "")
      if (logo) {
        logo.addEventListener("sem-imagem", () => logo.remove())
        caixa.appendChild(logo)
      }
      const [sv, sp] = t.series ?? [0, 0]
      const [jv, jp] = t.jogos ?? [0, 0]
      p.append(
        h("small", null, chave === "superior" ? "Pela chave superior" : "Pela chave inferior"),
        caixa,
        h("b", "display", esc(t.exibir)),
        h("span", null, `<em class="num">${sv}–${sp}</em> em séries <i></i> <em class="num">${jv}–${jp}</em> em jogos`),
      )
      oito.appendChild(p)
      placas.push(p)
    }
  else for (const chave of ["superior", "inferior"]) {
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
  const xisFinal = FINAL ? h("div", "xis-final", "×") : null
  if (xisFinal) oito.appendChild(xisFinal)
  if (xisFinal) gsap.set(xisFinal, { xPercent: -50, yPercent: -50 })
  const rodape = h("div", "rodape-oito", FINAL ? "Restam dois. Quem fizer 4 jogos primeiro é o campeão." : `Restam ${vivos.size}. O campeão sai domingo.`)
  rodape.style.visibility = "hidden"
  el.appendChild(rodape)

  const tl = gsap.timeline({ paused: true })
  fitas.forEach((f, i) => tl.fromTo(f, { x: i % 2 ? -900 : -200 }, { x: i % 2 ? -200 : -900, duration: 14, ease: "none" }, 0))
  tl.call(() => som.tocar("impacto", { pico: 0.8 }), null, 0.15)
  const ch = SplitText.create(l1, { type: "chars", mask: "chars", charsClass: "ch" })
  tl.from(ch.chars, { yPercent: 140, duration: 0.9, ease: "expo.out", stagger: 0.04 }, 0.1)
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
    if (FINAL) {
      tl.from(xisFinal, { scale: 3, opacity: 0, duration: 0.6, ease: "expo.out" }, 5.7)
    }
    tl.from(oito.querySelectorAll("h3"), { x: -50, opacity: 0, duration: 0.6, ease: "expo.out", stagger: 0.5 }, 5.1)
    placas.forEach((p, i) => {
      const em = 5.2 + i * 0.13 + (i >= 4 ? 0.25 : 0)
      if (FINAL) {
        tl.from(p, { x: i ? 900 : -900, duration: 0.8, ease: "expo.out" }, 5.15 + i * 0.2)
        tl.from(p.querySelector(".logo-final img"), { scale: 0.4, rotation: i ? 14 : -14, opacity: 0, duration: 0.8, ease: "back.out(1.6)" }, 5.5 + i * 0.2)
        tl.from([...p.children].filter((c) => !c.classList.contains("logo-final")), { y: 30, opacity: 0, duration: 0.6, ease: "expo.out", stagger: 0.08 }, 5.6 + i * 0.2)
        tl.call(() => som.tocar("impacto", { pico: 0.35 + i * 0.1 }), null, 5.2 + i * 0.2)
        return
      }
      tl.from(p, { x: 120, y: -120, opacity: 0, duration: 0.6, ease: "expo.out" }, em)
      tl.call(() => som.tocar("pop", { nota: i }), null, em)
    })
    tl.from(rodape, { y: 30, opacity: 0, duration: 0.7, ease: "expo.out" }, 6.6)
  }
  return { el, tl, musica: 3, dur: placas.length ? 10.5 : 5.5, cores: [KLEIN, CLARO, PAPEL, NAVY, KLEIN], fundo: [KLEIN, CLARO] }
}

// BLAST's portraits are 16:9 with the player in the middle: the head from about 7% of the height down, the body about
// 0.7 of the height wide, cut at the waist by the bottom edge. So one is placed by its centre and height with its
// bottom on a line (the screen's, a card's), and asked of BLAST at 1080 px so a big one stays sharp.
const fotoGrande = (u) => (u ? u.replace(/height=\d+/, "height=1080") : null)
function retrato(src, { cx, alt, base = 1080, cls = "recorte" }) {
  const img = imagem(fotoGrande(src), cls)
  if (!img) return null
  const w = (alt * 16) / 9
  Object.assign(img.style, { position: "absolute", width: `${w}px`, height: `${alt}px`, left: `${cx - w / 2}px`, top: `${base - alt}px` })
  img.addEventListener("sem-imagem", () => img.remove())
  return img
}
const pontosPorJogo = (j) => j.stats?.pontosPorJogo ?? 0

// The MVP medal: an octagon cut at 45° (the brand's corners) in gold with the star in navy, a shine to sweep across it.
// Without an MVP it's the same shape hollow, in the light Klein.
let medalhas = 0
function medalhaSVG(vazia) {
  const id = `med${++medalhas}`
  const oct = (m) => {
    const c = 29 - m * 0.4
    return [[c, m], [100 - c, m], [100 - m, c], [100 - m, 100 - c], [100 - c, 100 - m], [c, 100 - m], [m, 100 - c], [m, c]].map((p) => p.join(",")).join(" ")
  }
  const estrela = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 11.5 : 27
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`
  }).join(" ")
  if (vazia)
    return `<svg class="medalha vazia" viewBox="0 0 100 100"><polygon points="${oct(3)}" fill="none" stroke="${CLARO}" stroke-width="4" opacity="0.5"/><polygon points="${estrela}" fill="none" stroke="${CLARO}" stroke-width="3.5" stroke-linejoin="round" opacity="0.5"/></svg>`
  return `<svg class="medalha" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="${id}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c2"/><stop offset="0.45" stop-color="${OURO}"/><stop offset="1" stop-color="#c98e00"/></linearGradient>
      <clipPath id="${id}c"><polygon points="${oct(0)}"/></clipPath>
    </defs>
    <polygon points="${oct(0)}" fill="url(#${id}o)"/>
    <polygon points="${oct(9)}" fill="none" stroke="${NAVY}" stroke-width="2.5" opacity="0.55"/>
    <polygon points="${estrela}" fill="${NAVY}" stroke="${NAVY}" stroke-width="2" stroke-linejoin="round"/>
    <g clip-path="url(#${id}c)"><rect class="brilho-m" x="-60" y="-20" width="26" height="140" fill="#fff" opacity="0.7" transform="rotate(25 50 50)"/></g>
  </svg>`
}

// The face to face: each half in its team's colour edge to edge, its three players as a group standing up from the
// bottom (the best of them in front and in the middle, the other two behind and to the sides; whole heads with room
// over them), the team's name in the free space above their heads.
function cenaVS(D, s) {
  const A = s.a
  const B = distintas(A, s.b)
  const el = h("div", "cena vs")
  const recortes = []
  const lados = [
    [A, "a"],
    [B, "b"],
  ].map(([t, lado]) => {
    const l = h("div", `lado ${lado}`)
    l.style.background = `linear-gradient(${lado === "a" ? 160 : 200}deg, ${mistura(t.cor, PAPEL, 0.12)} 0%, ${t.cor} 38%, ${mistura(t.cor, NAVY, 0.6)} 100%)`
    const marca = imagem(t.logo, "logo-fundo")
    if (marca) {
      marca.addEventListener("sem-imagem", () => marca.remove())
      l.appendChild(marca)
    }
    const cx = lado === "a" ? 470 : 1450
    // the middle one last, so it's drawn in front
    const elenco = [...D.elenco(t)].sort((x, y) => pontosPorJogo(x) - pontosPorJogo(y))
    const vagas = [
      { dx: lado === "a" ? -268 : 268, alt: 670 },
      { dx: lado === "a" ? 268 : -268, alt: 670 },
      { dx: 0, alt: 800 },
    ]
    elenco.forEach((j, i) => {
      const v = vagas[i + (3 - elenco.length)]
      const img = retrato(j.foto, { cx: cx + v.dx, alt: v.alt })
      if (!img) return
      l.appendChild(img)
      recortes.push({ img, lado, frente: v.dx === 0, i })
    })
    const nome = h("div", `nome ${lado} display`, esc(t.exibir))
    nome.style.color = tinta(t.cor)
    const regiao = h("div", `regiao ${lado}`, esc(t.regiao ?? ""))
    regiao.style.color = tinta(t.cor)
    l.append(nome, regiao)
    el.appendChild(l)
    return { l, nome, regiao, marca, lado }
  })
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
  const quando = s.quando ? BRT(s.quando) : null
  const info = h(
    "div",
    "info",
    `<span>${esc(s.fase)}</span><span>${MD(s.tipo)}</span><span>${quando ? `${DIAS[quando.getUTCDay()]}, ${horaBRT(s.quando)}` : esc(EVENTO.arena)}</span>`,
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
  tl.call(() => lados.forEach((k) => caber(k.nome, 800, 168)), null, 0)
  tl.call(() => som.tocar("riser", { dur: 1.0 }), null, 0)
  for (const k of lados) {
    const dir = k.lado === "a" ? -1 : 1
    tl.from(k.l, { xPercent: 100 * dir, duration: 0.7, ease: "expo.out" }, 0)
    if (k.marca) tl.from(k.marca, { scale: 1.5, opacity: 0, duration: 1.4, ease: "expo.out" }, 0.1)
    const ch = SplitText.create(k.nome, { type: "chars", mask: "chars", charsClass: "ch" })
    tl.from(ch.chars, { yPercent: 140, duration: 0.8, ease: "expo.out", stagger: 0.035 }, 1.05)
    tl.from(k.regiao, { opacity: 0, y: 20, duration: 0.6, ease: "power2.out" }, 1.4)
  }
  // the players rise from the bottom, the ones behind first, the one in front on the ball's impact
  recortes.forEach(({ img, lado, frente, i }) => {
    const em = frente ? 0.95 : 0.25 + i * 0.12 + (lado === "b" ? 0.06 : 0)
    tl.from(img, { y: 420, opacity: 0, filter: "blur(14px) brightness(1.6)", duration: frente ? 0.75 : 0.95, ease: "expo.out" }, em)
    tl.to(img, { x: lado === "a" ? (frente ? -10 : -26) : frente ? 10 : 26, duration: 5.5, ease: "none" }, em + 0.8)
  })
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
  tl.from(info.children, { y: 90, duration: 0.6, ease: "expo.out", stagger: 0.08 }, 1.5)
  tl.call(() => som.tocar("brilho", { base: -5 }), null, 1.55)
  return { el, tl: tl0, dur: 7 + K, musica: 3, cores: [A.cor, PAPEL, B.cor, NAVY, KLEIN], fundo: [A.cor, B.cor] }
}


// ---------- the bracket ----------
// The Kick-Off's playoff as BLAST runs it: double elimination, 24 teams (16 in the upper bracket's first round, 8
// seeded into its second). A round is a column; its series sit in BLAST's order (the name's last number: "UB Quarter
// Finals 3", "LB Round 1 - M5"), which is the tree's: series i and i+1 feed series i/2 of the next round ("par"), or
// series i feeds series i ("igual", where the upper bracket's losers come in). A round BLAST hasn't created yet (the
// lower bracket's last ones and the final, before Sunday) is drawn with its boxes still empty.
const RODADAS = [
  { k: "ub1", re: /^UB Round 1\b/i, col: 0, n: 8, rot: "Rodada 1" },
  { k: "ub2", re: /^UB Round 2\b/i, col: 1, n: 8, rot: "Rodada 2", de: "ub1", modo: "igual" },
  { k: "ubq", re: /^UB Quarter/i, col: 3, n: 4, rot: "Quartas", de: "ub2", modo: "par" },
  { k: "ubs", re: /^UB Semi/i, col: 5, n: 2, rot: "Semifinal", de: "ubq", modo: "par" },
  { k: "ubf", re: /^UB Final/i, col: 7, n: 1, rot: "Final", de: "ubs", modo: "par" },
  { k: "lb1", re: /^LB Round 1\b/i, col: 1, n: 8, rot: "Rodada 1", inferior: true },
  { k: "lb2", re: /^LB Round 2\b/i, col: 2, n: 4, rot: "Rodada 2", de: "lb1", modo: "par", inferior: true },
  { k: "lb3", re: /^LB Round 3\b/i, col: 3, n: 4, rot: "Rodada 3", de: "lb2", modo: "igual", inferior: true },
  { k: "lb4", re: /^LB Round 4\b/i, col: 4, n: 2, rot: "Rodada 4", de: "lb3", modo: "par", inferior: true },
  { k: "lbq", re: /^LB Quarter/i, col: 5, n: 2, rot: "Quartas", de: "lb4", modo: "igual", inferior: true },
  { k: "lbs", re: /^LB Semi/i, col: 6, n: 1, rot: "Semifinal", de: "lbq", modo: "par", inferior: true },
  { k: "lbf", re: /^LB Final/i, col: 7, n: 1, rot: "Final", de: "lbs", modo: "igual", inferior: true },
  { k: "gf", re: /^Grand/i, col: 8, n: 1, rot: "Grande Final" },
]
const CX = { w: 250, h: 100, passo: 116, col: 330, mx: 80, sup: 190 }
CX.inf = CX.sup + 8 * CX.passo + 190
CX.W = CX.mx * 2 + 8 * CX.col + CX.w
CX.H = CX.inf + 8 * CX.passo + 40

function vencedorDe(x) {
  if (!x?.a?.nome || !x?.b?.nome) return null
  if (x.vencedor) return x[x.vencedor]
  const n = x.precisa ?? 4
  return (x.placarA ?? 0) >= n ? x.a : (x.placarB ?? 0) >= n ? x.b : null
}

// The boxes: by round, each { r, i, x, y (its top-left in the bracket's world), s (the series, or null) }.
function montarChave(D, s) {
  const caixas = new Map()
  for (const r of RODADAS) {
    const vagas = Array.from({ length: r.n }, () => null)
    for (const x of D.series) {
      if (!r.re.test(x.nome ?? "")) continue
      const m = /(\d+)\s*$/.exec(x.nome)
      let i = Math.min(r.n - 1, Math.max(0, (m ? Number(m[1]) : 1) - 1))
      while (vagas[i] && i < r.n - 1) i++
      if (!vagas[i]) vagas[i] = x
    }
    const ant = r.de && caixas.get(r.de)
    caixas.set(
      r.k,
      vagas.map((x, i) => {
        let y
        if (r.k === "gf") y = (caixas.get("ubf")[0].y + caixas.get("lbf")[0].y) / 2
        else if (!ant) y = (r.inferior ? CX.inf : CX.sup) + i * CX.passo
        else if (r.modo === "igual") y = ant[i].y
        else y = (ant[2 * i].y + ant[2 * i + 1].y) / 2
        return { r, i, x: CX.mx + r.col * CX.col, y, s: x }
      }),
    )
  }
  const todas = [...caixas.values()].flat()
  let alvo = todas.find((c) => c.s && c.s.id === s.id) ?? (FINAL ? caixas.get("gf")[0] : null)
  if (!alvo) return null
  if (FINAL) alvo.s = s // the final as this tape has it (?b= may name another opponent)
  const tem = (c, t) => c.s && (c.s.a?.nome === t.nome || c.s.b?.nome === t.nome)
  const seguinte = (c) => {
    if (c.r.k === "ubf" || c.r.k === "lbf") return caixas.get("gf")[0]
    const r2 = RODADAS.find((r) => r.de === c.r.k)
    return r2 ? caixas.get(r2.k)[r2.modo === "igual" ? c.i : Math.floor(c.i / 2)] : null
  }
  // A team's road: its series in this bracket up to the target, then the boxes still to be played on the way to it
  // (the upper final's loser goes to the lower final).
  function caminho(t) {
    const lista = todas
      .filter((c) => c !== alvo && tem(c, t) && c.s.quando && (!alvo.s?.quando || c.s.quando < alvo.s.quando))
      .sort((x, y) => x.s.quando.localeCompare(y.s.quando))
    let ult = lista.at(-1)
    for (let g = 0; ult && ult !== alvo && g < 8; g++) {
      const w = vencedorDe(ult.s)
      const nx = w && w.nome !== t.nome ? (ult.r.k === "ubf" ? caixas.get("lbf")[0] : null) : seguinte(ult)
      if (!nx || lista.includes(nx)) break
      lista.push(nx)
      ult = nx
    }
    if (lista.at(-1) !== alvo) lista.push(alvo)
    return lista
  }
  return { caixas, todas, alvo, caminho }
}

// A connector: out of one box's right edge, along to just before the next column, down or up, into the next box. A
// drop to the lower bracket (a box not to the right) goes out of the left edge and down the gutter before it.
function trajeto(c1, c2) {
  const y1 = c1.y + CX.h / 2
  const y2 = c2.y + CX.h / 2
  if (c2.x > c1.x + CX.w) {
    const xm = c2.x - 34
    return [
      [c1.x + CX.w, y1],
      [xm, y1],
      [xm, y2],
      [c2.x, y2],
    ]
  }
  const gx = Math.min(c1.x, c2.x) - 34
  return [
    [c1.x, y1],
    [gx, y1],
    [gx, y2],
    [c2.x, y2],
  ]
}
const comprimento = (pts) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)
const caminhoD = (pts) => `M${pts.map((p) => p.join(" ")).join(" L")}`
function pontoEm(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const l = Math.hypot(x1 - x0, y1 - y0)
    if (d <= l || i === pts.length - 1) {
      const f = l ? Math.min(1, d / l) : 1
      return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f]
    }
    d -= l
  }
  return pts.at(-1)
}

const faseDaCaixa = (c) => c.s?.fase ?? (c.r.k === "gf" ? "Grande Final" : `${c.r.rot} da chave ${c.r.inferior ? "inferior" : "superior"}`)

function linhaCaixa(t, placar, venceu) {
  const l = h("div", `ln${venceu === true ? " venceu" : venceu === false ? " perdeu" : ""}`)
  const marca = h("i", `marca${t?.nome ? "" : " vazia"}`)
  if (t?.nome) {
    l.style.setProperty("--t", viva(t))
    const img = imagem(t.logo, "")
    if (img) {
      img.addEventListener("sem-imagem", () => img.remove())
      marca.appendChild(img)
    }
  } else marca.textContent = "?"
  const n = h("b", null, esc(t?.curto ?? "a definir"))
  const p = h("span", "pl num", placar == null ? "" : String(placar))
  l.append(marca, n, p)
  return { l, marca, n, p }
}

function caixaEl(c) {
  const x = c.s
  const w = vencedorDe(x)
  const jogada = x && (x.placarA ?? 0) + (x.placarB ?? 0) > 0
  const el = h("div", `caixa${c.r.k === "gf" ? " gf" : ""}`)
  Object.assign(el.style, { left: `${c.x}px`, top: `${c.y}px` })
  const la = linhaCaixa(x?.a, jogada ? x.placarA : null, w ? w === x.a : null)
  const lb = linhaCaixa(x?.b, jogada ? x.placarB : null, w ? w === x.b : null)
  el.append(la.l, lb.l)
  return { el, la, lb }
}

// "O caminho até a final": the bracket of this Kick-Off builds in, then each finalist's road lights up series by
// series, the camera gliding along it, the ball on boost carrying the team's colour from box to box, the opponents'
// logos popping, up to the final's box. The tape's showpiece.
function cenaChave(D, s) {
  const A = s.a
  const B = distintas(A, s.b)
  const K = montarChave(D, s)
  if (!K) return null
  const el = h("div", "cena chave")
  const mundo = h("div", "mundo")
  Object.assign(mundo.style, { width: `${CX.W}px`, height: `${CX.H}px` })
  el.appendChild(mundo)
  const NS = "http://www.w3.org/2000/svg"
  const svg = (cls) => {
    const e = document.createElementNS(NS, "svg")
    e.setAttribute("class", cls)
    e.setAttribute("width", CX.W)
    e.setAttribute("height", CX.H)
    e.setAttribute("viewBox", `0 0 ${CX.W} ${CX.H}`)
    return e
  }
  const traco = (pai, d, cls, cor) => {
    const p = document.createElementNS(NS, "path")
    p.setAttribute("d", d)
    p.setAttribute("class", cls)
    if (cor) p.style.setProperty("--c", cor)
    pai.appendChild(p)
    return p
  }
  const fios = svg("fios")
  const rastros = svg("rastros")
  mundo.append(fios, rastros)

  // the bands' and the rounds' labels
  const rotulos = []
  for (const [txt, y] of [
    ["Chave superior", CX.sup - 150],
    ["Chave inferior", CX.inf - 150],
  ]) {
    const r = h("div", "banda display", txt)
    Object.assign(r.style, { left: `${CX.mx}px`, top: `${y}px` })
    mundo.appendChild(r)
    rotulos.push({ el: r, col: -1 })
  }
  for (const r of RODADAS) {
    if (r.k === "gf") continue
    const e = h("div", "rodada", esc(r.rot))
    Object.assign(e.style, { left: `${CX.mx + r.col * CX.col}px`, top: `${(r.inferior ? CX.inf : CX.sup) - 52}px` })
    mundo.appendChild(e)
    rotulos.push({ el: e, col: r.col })
  }
  const gf = K.caixas.get("gf")[0]
  const rotGF = h("div", "rodada ouro", "Grande Final")
  Object.assign(rotGF.style, { left: `${gf.x}px`, top: `${gf.y - 52}px` })
  mundo.appendChild(rotGF)
  rotulos.push({ el: rotGF, col: 8 })

  // the connectors: each round's boxes into the next's, and both finals into the Grande Final
  const fiosEls = []
  for (const r of RODADAS) {
    const lista = K.caixas.get(r.k)
    const ant = r.de ? K.caixas.get(r.de) : r.k === "gf" ? [K.caixas.get("ubf")[0], K.caixas.get("lbf")[0]] : null
    if (!ant) continue
    lista.forEach((c, i) => {
      const de = r.k === "gf" ? ant : r.modo === "igual" ? [ant[i]] : [ant[2 * i], ant[2 * i + 1]]
      for (const f of de) {
        const pts = trajeto(f, c)
        const p = traco(fios, caminhoD(pts), "fio")
        const L = comprimento(pts)
        p.style.strokeDasharray = `${L}`
        fiosEls.push({ p, L, col: r.col })
      }
    })
  }
  // the boxes
  const els = new Map()
  for (const c of K.todas) {
    const e = caixaEl(c)
    mundo.appendChild(e.el)
    els.set(c, e)
  }
  // the ball on boost
  const bola = h("div", "bola-chave", bolaSVG(PAPEL))
  mundo.appendChild(bola)

  // the caption: whose road, and the series the ball is on
  const legenda = h("div", "legenda")
  const legMarca = h("div", "leg-marca")
  const legTxt = h("div", "leg-txt", `<small></small><b class="display"></b><span></span>`)
  legenda.append(legMarca, legTxt)
  el.appendChild(legenda)
  const titulo = h("div", "titulo-chave display", FINAL ? "O caminho até a final" : "O caminho até aqui")
  el.appendChild(titulo)

  // the camera: a point of the world in the middle of the screen at a scale
  const cam = (px, py, sc) => ({ x: 960 - px * sc, y: 560 - py * sc, scale: sc })
  const FIT = Math.min(1840 / CX.W, 960 / CX.H)
  const geral = { x: (1920 - CX.W * FIT) / 2, y: (1080 - CX.H * FIT) / 2 + 40, scale: FIT }
  const centro = (c) => [c.x + CX.w / 2, c.y + CX.h / 2]
  const Z = 1.05

  const tl = gsap.timeline({ paused: true })
  gsap.set(mundo, { transformOrigin: "0 0", x: geral.x + 40, y: geral.y + 20, scale: FIT * 0.94 })
  tl.to(mundo, { x: geral.x, y: geral.y, scale: FIT, duration: 3.2, ease: "power2.out" }, 0)
  const ch = SplitText.create(titulo, { type: "chars", mask: "chars", charsClass: "ch" })
  tl.from(ch.chars, { yPercent: 140, duration: 0.8, ease: "expo.out", stagger: 0.025 }, 0.05)
  tl.call(() => som.tocar("impacto", { pico: 0.5, grave: 1.3 }), null, 0.1)
  // built column by column
  const emCol = (col) => 0.35 + (col + 1) * 0.2
  for (const r of rotulos) tl.from(r.el, { opacity: 0, y: 20, duration: 0.5, ease: "expo.out" }, emCol(r.col))
  for (const f of fiosEls) tl.fromTo(f.p, { strokeDashoffset: f.L }, { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" }, emCol(f.col) - 0.12)
  for (let col = 0; col <= 8; col++) {
    const doCol = K.todas.filter((c) => c.r.col === col)
    doCol.forEach((c, i) => tl.from(els.get(c).el, { scale: 0.5, opacity: 0, duration: 0.45, ease: "back.out(1.7)" }, emCol(col) + i * 0.02))
    tl.call(() => som.tocar("pop", { nota: col, pico: 0.1 }), null, emCol(col))
  }
  let t = emCol(8) + 0.9
  gsap.set(bola, { x: 0, y: 0, xPercent: -50, yPercent: -50, scale: 0 })

  // one team's road
  const nosCaminhos = new Set()
  function percorrer(time, lado) {
    const cor = viva(time)
    const lista = K.caminho(time)
    for (const c of lista) nosCaminhos.add(c)
    const [x0, y0] = centro(lista[0])
    // the caption
    tl.call(() => {
      legMarca.replaceChildren()
      legenda.style.setProperty("--c", cor)
      const img = imagem(time.logo, "")
      if (img) legMarca.appendChild(img)
      legTxt.querySelector("small").textContent = lado === "a" ? "O caminho de" : "E o caminho de"
      legTxt.querySelector("b").textContent = time.exibir
      legTxt.querySelector("span").textContent = ""
    }, null, t)
    tl.fromTo(legenda, { x: -140, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "expo.out", immediateRender: false }, t)
    tl.call(() => som.tocar("whoosh", { dur: 0.6, pico: 0.2 }), null, t)
    tl.to(mundo, { ...cam(x0 + 120, y0, Z), duration: 1.1, ease: "power3.inOut" }, t)
    if (lado === "a") tl.to(titulo, { opacity: 0, y: -30, duration: 0.5, ease: "power2.in" }, t)
    t += 1.1
    lista.forEach((c, k) => {
      if (k > 0) {
        const pts = trajeto(lista[k - 1], c)
        const L = comprimento(pts)
        const queda = pts[0][0] === lista[k - 1].x
        const dur = queda ? 1.25 : 0.95
        const rastro = traco(rastros, caminhoD(pts), "rastro", cor)
        rastro.style.strokeDasharray = `${L}`
        rastro.style.strokeDashoffset = `${L}`
        const o = { d: 0 }
        tl.set(bola, { x: pts[0][0], y: pts[0][1] }, t)
        tl.to(bola, { scale: 1, duration: 0.15, ease: "back.out(2)" }, t)
        tl.to(
          o,
          {
            d: L,
            duration: dur,
            ease: "power1.inOut",
            onUpdate: () => {
              const [bx, by] = pontoEm(pts, o.d)
              gsap.set(bola, { x: bx, y: by, rotation: o.d * 0.6 })
              rastro.style.strokeDashoffset = `${L - o.d}`
            },
          },
          t,
        )
        const [cx, cy] = centro(c)
        tl.to(mundo, { ...cam(cx + 120, cy, Z), duration: dur, ease: "power2.inOut" }, t)
        tl.call(() => som.tocar("whoosh", { dur: dur * 0.8, pico: 0.12 }), null, t)
        t += dur
        tl.to(bola, { scale: 0, duration: 0.18, ease: "power2.in" }, t - 0.05)
      }
      // the box lights up: its border in the team's colour, the opponent's logo popping, the score and the round
      const e = els.get(c)
      const x = c.s
      const minha = x?.a?.nome === time.nome ? e.la : x?.b?.nome === time.nome ? e.lb : null
      const outra = minha === e.la ? e.lb : minha === e.lb ? e.la : null
      const vaga = minha ?? (x?.a?.nome ? e.lb : e.la)
      if (!minha) {
        // a box still to be played: the team takes its place in it
        tl.call(() => {
          vaga.marca.replaceChildren()
          vaga.marca.classList.remove("vazia")
          vaga.l.style.setProperty("--t", cor)
          const img = imagem(time.logo, "")
          if (img) vaga.marca.appendChild(img)
          vaga.n.textContent = time.curto ?? time.exibir
        }, null, t)
      }
      tl.call(() => {
        e.el.style.setProperty("--c", c.r.k === "gf" ? OURO : cor)
        e.el.classList.add("aceso")
      }, null, t)
      tl.fromTo(e.el, { scale: 1 }, { scale: 1.12, duration: 0.16, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, t)
      tl.fromTo(vaga.marca, { scale: 1 }, { scale: 1.3, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out", immediateRender: false }, t)
      if (outra?.marca && x?.[outra === e.la ? "a" : "b"]?.nome)
        tl.fromTo(outra.marca, { scale: 1, rotation: 0 }, { scale: 1.55, rotation: -8, duration: 0.22, yoyo: true, repeat: 1, ease: "back.out(2)", immediateRender: false }, t + 0.12)
      const w = vencedorDe(x)
      const ganhou = w ? w.nome === time.nome : null
      tl.call(() => som.tocar(c.r.k === "gf" ? "impacto" : "pop", { nota: 4 + k, pico: c.r.k === "gf" ? 0.6 : 0.22 }), null, t)
      if (c.r.k === "gf") flash(tl, t, 0.35)
      const opp = x ? (x.a?.nome === time.nome ? x.b : x.a) : null
      const meu = x?.a?.nome === time.nome ? x.placarA : x?.placarB
      const deles = x?.a?.nome === time.nome ? x.placarB : x?.placarA
      let linha = faseDaCaixa(c)
      if (c.r.k === "gf") linha = `Grande Final · ${MD(x?.tipo ?? "BO7")}`
      else if (ganhou != null && opp?.nome) linha += ` · ${meu}–${deles} × ${opp.exibir}${ganhou ? "" : ", e caiu pra chave inferior"}`
      else if (opp?.nome) linha += ` · × ${opp.exibir}, a jogar`
      else linha += " · a definir"
      tl.call(() => (legTxt.querySelector("span").textContent = linha), null, t)
      tl.fromTo(legTxt.querySelector("span"), { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.35, ease: "expo.out", immediateRender: false }, t)
      t += 0.5
    })
    t += 0.5
  }
  percorrer(A, "a")
  tl.to(legenda, { opacity: 0, x: -60, duration: 0.4, ease: "power2.in" }, t - 0.2)
  percorrer(B, "b")
  // back to the whole bracket: both roads lit, meeting in the final
  tl.to(legenda, { opacity: 0, x: -60, duration: 0.4, ease: "power2.in" }, t - 0.2)
  tl.to(mundo, { ...geral, duration: 1.4, ease: "power3.inOut" }, t)
  tl.to(titulo, { opacity: 1, y: 0, duration: 0.6, ease: "expo.out" }, t + 0.8)
  tl.call(() => som.tocar("brilho", { base: 4 }), null, t + 1.2)
  // the rest of the bracket steps back, so the two roads and the final's box are what's left to read
  const fora = K.todas.filter((c) => !nosCaminhos.has(c)).map((c) => els.get(c).el)
  tl.to(fora, { opacity: 0.28, duration: 0.8, ease: "power2.out" }, t + 0.6)
  tl.to([fios, ...rotulos.filter((r) => r.el !== rotGF).map((r) => r.el)], { opacity: 0.35, duration: 0.8, ease: "power2.out" }, t + 0.6)
  const eGF = els.get(K.alvo).el
  tl.to(eGF, { scale: 1.7, transformOrigin: "0% 50%", duration: 0.7, ease: "back.out(1.7)" }, t + 1.1)
  tl.to(rotGF, { scale: 1.7, y: -36, transformOrigin: "0% 100%", duration: 0.7, ease: "back.out(1.7)" }, t + 1.1)
  t += 2.6
  return { el, tl, musica: 3, dur: t + 2.5, lerFim: 2.5, cores: [A.cor, OURO, B.cor, NAVY, KLEIN], fundo: [KLEIN, OURO] }
}

// ---------- the players ----------
// One slide per finalist's player: the portrait big, the name, the team, and the numbers of this Kick-Off as counters,
// each with a bar of its rate per game against the event's best (the mark is the event's average) and the place in
// the event among those with 4 games or more. Each of the six comes in its own way (`n`).
const MEDIDAS_JOGADOR = [
  ["Gols", "gols", "golsPorJogo"],
  ["Assistências", "assistencias", "assistenciasPorJogo"],
  ["Defesas", "defesas", "defesasPorJogo"],
  ["Chutes", "chutes", "chutesPorJogo"],
]
const DESTAQUES = [
  ["pontosPorJogo", "em pontos por jogo"],
  ["golsPorJogo", "em gols por jogo"],
  ["assistenciasPorJogo", "em assistências por jogo"],
  ["defesasPorJogo", "em defesas por jogo"],
  ["mvps", "em MVPs"],
]
function cenaJogador(D, s, t, j, n) {
  const st = j.stats
  if (!st) return null
  const lado = t.nome === s.a.nome ? "a" : "b"
  const el = h("div", `cena foco ${lado}`)
  const fundo = h("div", "fundo-j")
  fundo.style.background = `linear-gradient(${lado === "a" ? 115 : 245}deg, ${mistura(t.cor, PAPEL, 0.1)} 0%, ${t.cor} 40%, ${mistura(t.cor, NAVY, 0.7)} 100%)`
  el.appendChild(fundo)
  const eco = h("div", "eco display contorno", esc(`${j.ign} ${j.ign} ${j.ign}`))
  eco.style.color = tinta(t.cor)
  el.appendChild(eco)
  const marca = imagem(t.logo, "marca-j")
  if (marca) {
    marca.addEventListener("sem-imagem", () => marca.remove())
    el.appendChild(marca)
  }
  const cx = lado === "a" ? 540 : 1380
  const palco = h("div", "palco-j")
  el.appendChild(palco)
  const foto = retrato(j.foto, { cx, alt: 1100, cls: "foto-j" })
  const ini = foto ? null : h("div", "inicial-j display contorno", esc((j.ign ?? "?").trim()[0]?.toUpperCase() ?? "?"))
  if (foto) palco.appendChild(foto)
  else {
    ini.style.color = tinta(t.cor)
    ini.style.left = `${cx - 300}px`
    palco.appendChild(ini)
  }

  const info = h("div", "info-j")
  const time = h("div", "time-j")
  const logo = imagem(t.logo, "")
  if (logo) {
    logo.addEventListener("sem-imagem", () => logo.remove())
    time.appendChild(logo)
  }
  time.appendChild(h("span", null, esc(t.exibir)))
  const ign = h("div", "ign-j display", esc(j.ign))
  const quem = [j.nome, j.pais, `${st.jogos} jogos, ${st.vitorias ?? 0} vitórias`].filter(Boolean).join(" · ")
  info.append(time, ign)
  if (quem) info.appendChild(h("div", "quem-j", esc(quem)))
  // the place in the event it shines most in
  const melhor = DESTAQUES.map(([campo, rot]) => ({ pos: D.posicao(st, campo), rot })).sort((x, y) => x.pos - y.pos)[0]
  let selo = null
  if (st.jogos >= 4 && melhor && melhor.pos <= 12) {
    selo = h("div", "selo-j", `<b>${melhor.pos}º</b> do Kick-Off ${esc(melhor.rot)}`)
    info.appendChild(selo)
  }
  const linhas = MEDIDAS_JOGADOR.map(([rot, total, porJogo], i) => {
    const v = st[porJogo] ?? 0
    const max = D.maximo(porJogo)
    const media = D.media(porJogo)
    const pos = st.jogos >= 4 ? D.posicao(st, porJogo) : null
    const l = h(
      "div",
      "med-j",
      `<b class="tot num">0</b><div class="meio"><span class="rot">${esc(rot)}<small>${fmt(v, 2)} por jogo</small></span><div class="trilho"><i class="cheio"></i><i class="media">${i === 0 ? "<em>média</em>" : ""}</i></div></div><span class="pos num">${pos ? `${pos}º` : ""}</span>`,
    )
    const cheio = l.querySelector(".cheio")
    cheio.style.width = `${Math.max(0.02, Math.min(1, v / max)) * 100}%`
    // a dark colour disappears on the navy plate: the team's accent then
    cheio.style.background = luz(viva(t)) > 0.1 ? viva(t) : t.detalhe && luz(t.detalhe) > 0.1 ? t.detalhe : CLARO
    l.querySelector(".media").style.left = `${Math.min(1, media / max) * 100}%`
    if (pos && pos <= 10) l.querySelector(".pos").classList.add("top")
    info.appendChild(l)
    return { l, cheio, tot: l.querySelector(".tot"), v: st[total] ?? 0 }
  })
  const mvps = st.mvps ?? 0
  const posPpj = st.jogos >= 4 ? D.posicao(st, "pontosPorJogo") : null
  const rodape = h(
    "div",
    "rodape-j",
    `<div class="tile"><b class="num ppj">0</b><span>pontos por jogo${posPpj && posPpj <= 20 ? `<small>${posPpj}º no Kick-Off</small>` : ""}</span></div>
     <div class="tile mvp${mvps ? "" : " zero"}">${medalhaSVG(!mvps)}<b class="num qt">0</b><span>${mvps === 1 ? "MVP" : "MVPs"}<small>${
       `em ${st.vitorias ?? 0} vitórias`
     }</small></span></div>`,
  )
  info.appendChild(rodape)
  el.appendChild(info)

  const tl = gsap.timeline({ paused: true })
  tl.call(() => caber(ign, 764, 150), null, 0)
  const dir = lado === "a" ? -1 : 1
  const alvo = foto ?? ini
  const v = n % 6
  // the six entrances
  if (v === 0) {
    tl.from(fundo, { clipPath: lado === "a" ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)", duration: 0.7, ease: "expo.inOut" }, 0)
    tl.from(alvo, { x: 420 * dir, opacity: 0, filter: "blur(24px)", duration: 1.0, ease: "expo.out" }, 0.25)
    tl.call(() => som.tocar("whoosh", { dur: 0.7, pico: 0.3 }), null, 0.2)
  } else if (v === 1) {
    tl.from(fundo, { clipPath: "polygon(0 0, 0 0, 0 0, 0 0)", duration: 0.8, ease: "expo.inOut" }, 0)
    tl.from(alvo, { clipPath: "inset(100% 0 0 0)", y: 120, duration: 1.0, ease: "expo.out" }, 0.3)
    tl.call(() => som.tocar("riser", { dur: 0.7 }), null, 0)
  } else if (v === 2) {
    tl.from(fundo, { opacity: 0, scale: 1.25, duration: 0.6, ease: "expo.out" }, 0)
    tl.from(alvo, { scale: 1.7, opacity: 0, transformOrigin: "50% 25%", duration: 0.55, ease: "power3.in" }, 0)
    tl.call(() => som.tocar("impacto", { pico: 0.6 }), null, 0.55)
    flash(tl, 0.55, 0.5)
    tremer(tl, 0.55, 12)
  } else if (v === 3 && foto) {
    // in slices that slide in from alternating sides
    const fatias = Array.from({ length: 6 }, (_, k) => {
      const f = foto.cloneNode()
      f.style.clipPath = `inset(${(k * 100) / 6}% 0 ${100 - ((k + 1) * 100) / 6}% 0)`
      palco.appendChild(f)
      return f
    })
    foto.style.visibility = "hidden"
    tl.from(fundo, { clipPath: "inset(50% 0 50% 0)", duration: 0.7, ease: "expo.inOut" }, 0)
    fatias.forEach((f, k) => {
      tl.from(f, { x: (k % 2 ? 1 : -1) * 900, opacity: 0, duration: 0.75, ease: "expo.out" }, 0.15 + k * 0.06)
      tl.call(() => som.tocar("tick", { nota: k * 2, pico: 0.08 }), null, 0.15 + k * 0.06)
    })
    tl.call(() => {
      foto.style.visibility = ""
      fatias.forEach((f) => f.remove())
    }, null, 1.3)
  } else if (v === 4) {
    // the ball slams where the player stands up
    const bola = h("div", null, bolaSVG(PAPEL)).firstElementChild
    Object.assign(bola.style, { left: `${cx - 100}px`, top: "380px" })
    el.appendChild(bola)
    const anel = h("div", "anel")
    Object.assign(anel.style, { left: `${cx}px`, top: "480px" })
    el.appendChild(anel)
    tl.from(fundo, { opacity: 0, duration: 0.4 }, 0)
    tl.fromTo(bola, { x: -900 * dir, y: -700, rotation: -300, scale: 0.6 }, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.5, ease: "power3.in" }, 0)
    tl.to(bola, { scale: 0, duration: 0.2, ease: "back.in(2)" }, 0.52)
    tl.fromTo(anel, { scale: 1, opacity: 1 }, { scale: 60, opacity: 0, borderWidth: 1, duration: 0.9, ease: "expo.out" }, 0.5)
    tl.from(alvo, { scale: 0.4, opacity: 0, transformOrigin: "50% 60%", duration: 0.8, ease: "back.out(1.6)" }, 0.5)
    tl.call(() => som.tocar("impacto", { pico: 0.7 }), null, 0.5)
    tl.call(() => som.tocar("explosao", { pico: 0.16 }), null, 0.5)
    flash(tl, 0.5, 0.45)
  } else {
    // echoes in white that close in on the player
    const ecos = foto
      ? [-1, 1, -2, 2].map((k) => {
          const f = foto.cloneNode()
          f.classList.add("silhueta")
          palco.insertBefore(f, foto)
          return { f, k }
        })
      : []
    tl.from(fundo, { clipPath: lado === "a" ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)", duration: 0.7, ease: "expo.inOut" }, 0)
    ecos.forEach(({ f, k }) => tl.fromTo(f, { x: k * 160, opacity: 0.55 }, { x: 0, opacity: 0, duration: 1.0, ease: "expo.out" }, 0.15 + Math.abs(k) * 0.08))
    tl.from(alvo, { opacity: 0, duration: 0.5, ease: "power2.out" }, 0.45)
    tl.call(() => som.tocar("riser", { dur: 0.6 }), null, 0)
    tl.call(() => som.tocar("brilho", { pico: 0.12 }), null, 0.6)
  }
  tl.to(alvo, { x: `+=${-18 * dir}`, duration: 7, ease: "none" }, 1.2)
  tl.fromTo(eco, { x: lado === "a" ? 0 : -600 }, { x: lado === "a" ? -600 : 0, duration: 12, ease: "none" }, 0)
  if (marca) tl.from(marca, { opacity: 0, scale: 1.3, duration: 1.2, ease: "expo.out" }, 0.2)
  // the name and the numbers
  const em = 0.55
  tl.from(time, { x: -60 * dir, opacity: 0, duration: 0.6, ease: "expo.out" }, em)
  const ch = SplitText.create(ign, { type: "chars", mask: "chars", charsClass: "ch" })
  tl.from(ch.chars, { yPercent: 140, duration: 0.8, ease: "expo.out", stagger: 0.04 }, em + 0.1)
  const q = info.querySelector(".quem-j")
  if (q) tl.from(q, { opacity: 0, y: 16, duration: 0.5 }, em + 0.45)
  if (selo) {
    tl.from(selo, { scale: 0.6, opacity: 0, duration: 0.5, ease: "back.out(2)" }, em + 0.7)
    tl.call(() => som.tocar("brilho", { base: 3, pico: 0.12 }), null, em + 0.7)
  }
  linhas.forEach((k, i) => {
    const e = em + 0.85 + i * 0.13
    tl.from(k.l, { x: 80 * -dir, opacity: 0, duration: 0.6, ease: "expo.out" }, e)
    tl.from(k.cheio, { scaleX: 0, transformOrigin: "0 50%", duration: 1.0, ease: "expo.out" }, e + 0.1)
    contar(tl, k.tot, k.v, { em: e, dur: 1.0, ticks: 2, nota: i * 2 })
  })
  tl.from(rodape.children, { y: 30, opacity: 0, duration: 0.5, ease: "expo.out", stagger: 0.12 }, em + 1.5)
  contar(tl, rodape.querySelector(".ppj"), st.pontosPorJogo ?? 0, { em: em + 1.5, dur: 1.0, ticks: 1 })
  // the medal spins in on its edge, then a shine crosses it as its count lands
  const medalha = rodape.querySelector(".medalha")
  tl.fromTo(medalha, { scale: 0.2, rotationY: -180, opacity: 0 }, { scale: 1, rotationY: 0, opacity: 1, duration: 0.8, ease: "back.out(1.8)" }, em + 1.65)
  contar(tl, rodape.querySelector(".qt"), mvps, { em: em + 1.7, dur: 0.8, ticks: Math.min(mvps, 3), nota: 5 })
  if (mvps) {
    tl.fromTo(medalha.querySelector(".brilho-m"), { x: 0 }, { x: 170, duration: 0.7, ease: "power2.inOut" }, em + 2.35)
    tl.call(() => som.tocar("brilho", { base: 6, pico: 0.1 }), null, em + 2.35)
  }
  return { el, tl, musica: 2, dur: 7.5, lerFim: 4, cores: [t.cor, PAPEL, t.detalhe ?? KLEIN, NAVY, t.cor], fundo: [t.cor, NAVY] }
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
      if (!melhor) {
        barra.classList.add("pior")
        barra.style.setProperty("--t", viva(t))
      }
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

// ---------- the leaders ----------
// The best of the Kick-Off, a card per measure: the leader's portrait big with the head out of the card's top, the
// number counting up, the 2nd and 3rd under it; a finalist's player in gold. BLAST's portraits are only of the players
// times.js has (the playoffs' teams): a leader from another team shows their team's logo in its place.
function fotoDe(nome, time) {
  const n = norm(nome)
  for (const [k, t] of Object.entries(TIMES)) {
    if (time && k !== time) continue
    const j = (t.jogadores ?? []).find((x) => norm(x.ign) === n || n.includes(norm(x.ign)) || norm(x.ign).includes(n))
    if (j?.blast) return foto(j.blast)
  }
  return null
}
function cenaLideres(D) {
  const L = D.numeros.lideres
  const el = h("div", "cena lideres")
  const titulo = h("div", "titulo display", "Os melhores do Kick-Off")
  el.appendChild(titulo)
  const finalistas = new Set(D.escolhidas.flatMap((s) => [s.a.nome, s.b.nome]))
  const corDe = (nome) => {
    const x = D.series.find((s) => s.a?.nome === nome)?.a ?? D.series.find((s) => s.b?.nome === nome)?.b
    return x ? { cor: viva(x), logo: x.logo, exibir: x.exibir } : { cor: CLARO, logo: null, exibir: TIMES[nome]?.exibir ?? nome }
  }
  const GRUPOS = [
    ["Gols", "gols", 0],
    ["Assistências", "assistencias", 0],
    ["Defesas", "defesas", 0],
    ["MVPs", "mvps", 0],
    ["Pontos por jogo", "pontosPorJogo", 0],
  ].filter(([, k]) => L[k]?.length)
  const LARG = 330
  const VAO = 28
  const x0 = (1920 - GRUPOS.length * LARG - (GRUPOS.length - 1) * VAO) / 2
  const cards = GRUPOS.map(([rot, k, dec], gi) => {
    const [p1, ...resto] = L[k]
    const T = corDe(p1.time)
    const card = h("div", `card-l${finalistas.has(p1.time) ? " finalista" : ""}`)
    card.style.left = `${x0 + gi * (LARG + VAO)}px`
    card.style.setProperty("--c", T.cor)
    const moldura = h("div", "moldura cortado")
    moldura.style.background = `linear-gradient(170deg, ${T.cor}, ${mistura(T.cor, NAVY, 0.7)})`
    card.appendChild(moldura)
    const recorte = h("div", "recorte-l")
    const src = fotoDe(p1.nome, p1.time)
    const img = src ? retrato(src, { cx: LARG / 2, alt: 540, base: 540, cls: "" }) : null
    let logo = null
    let silhueta = null
    if (img) recorte.appendChild(img)
    else {
      // a player's bust in the team's colour, its logo on the chest, as broadcasts show one without a photo
      silhueta = h(
        "div",
        "silhueta-l",
        `<svg viewBox="0 0 330 540"><defs><linearGradient id="sl${gi}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mistura(T.cor, NAVY, 0.3)}"/><stop offset="1" stop-color="${mistura(T.cor, NAVY, 0.78)}"/></linearGradient></defs>
          <g fill="url(#sl${gi})" stroke="rgb(244 245 247 / 0.3)" stroke-width="2"><ellipse cx="165" cy="128" rx="72" ry="84"/>
          <path d="M131 200 h68 v26 c78 10 120 44 128 110 v204 h-324 v-204 c8-66 50-100 128-110 z"/></g></svg>`,
      )
      recorte.appendChild(silhueta)
      if (T.logo) {
        logo = imagem(T.logo, "logo-l")
        logo.addEventListener("sem-imagem", () => logo.remove())
        silhueta.appendChild(logo)
      }
    }
    card.appendChild(recorte)
    const placa = h(
      "div",
      "placa-l",
      `<small>${esc(rot)}</small><b>${esc(p1.nome.trim())}</b><span>${esc(T.exibir)}</span><em class="num">0</em>`,
    )
    card.appendChild(placa)
    const outros = h("div", "outros-l")
    resto.slice(0, 2).forEach((p, i) => {
      const t2 = corDe(p.time)
      const o = h(
        "div",
        `outro-l${finalistas.has(p.time) ? " finalista" : ""}`,
        `<i class="pos">${i + 2}</i><b>${esc(p.nome.trim())}</b><span class="num">${fmt(p.valor, dec)}</span>`,
      )
      o.style.setProperty("--c", t2.cor)
      outros.appendChild(o)
    })
    card.appendChild(outros)
    el.appendChild(card)
    // the name as big as fits beside the number
    const nomeL = placa.querySelector("b")
    const largNome = LARG - 40 - (fmt(p1.valor, dec).length * 38 + 24)
    return { card, moldura, recorte, img: img ?? silhueta, logo, placa, outros, v: p1.valor, dec, gi, nomeL, largNome }
  })
  el.appendChild(
    h(
      "div",
      "nota-rodape",
      `Dos replays oficiais de ${D.numeros.jogosComReplay} dos ${D.numeros.jogos} jogos.${FINAL ? " Em ouro, quem joga a final." : ""}`,
    ),
  )
  const tl = gsap.timeline({ paused: true })
  tl.call(() => cards.forEach((c) => caber(c.nomeL, c.largNome, 36)), null, 0)
  const ch = SplitText.create(titulo, { type: "chars", mask: "chars", charsClass: "ch" })
  tl.from(ch.chars, { yPercent: 140, duration: 0.8, ease: "expo.out", stagger: 0.02 }, 0)
  tl.call(() => som.tocar("impacto", { pico: 0.6 }), null, 0.1)
  for (const c of cards) {
    const em = 0.45 + c.gi * 0.32
    tl.from(c.moldura, { clipPath: "inset(100% 0 0 0)", duration: 0.7, ease: "expo.inOut" }, em)
    if (c.img) tl.from(c.img, { y: 260, opacity: 0, duration: 0.9, ease: "expo.out" }, em + 0.25)
    if (c.logo) tl.from(c.logo, { scale: 0.3, opacity: 0, rotation: -20, duration: 0.8, ease: "back.out(1.7)" }, em + 0.6)
    tl.from(c.placa, { y: 60, opacity: 0, duration: 0.6, ease: "expo.out" }, em + 0.4)
    contar(tl, c.placa.querySelector("em"), c.v, { em: em + 0.45, dur: 1.2, ticks: 3, dec: c.dec, nota: c.gi * 2 })
    tl.call(() => som.tocar("pop", { nota: 3 + c.gi * 2, pico: 0.2 }), null, em + 0.25)
    tl.from(c.outros.children, { x: -40, opacity: 0, duration: 0.5, ease: "expo.out", stagger: 0.1 }, em + 0.8)
  }
  tl.call(() => som.tocar("brilho", { base: 5 }), null, 0.45 + cards.length * 0.32 + 0.8)
  return { el, tl, musica: 3, dur: 11, cores: [OURO, KLEIN, PAPEL, NAVY, CLARO], fundo: [KLEIN, OURO] }
}

// The last card: the final is next, the two finalists' logos slamming in from the sides.
function cenaFecho(D, s) {
  const A = s.a
  const B = distintas(A, s.b)
  const el = h("div", "cena fecho")
  const fundoA = h("div", "lado a")
  fundoA.style.background = `linear-gradient(135deg, ${mistura(A.cor, NAVY, 0.2)}, ${mistura(A.cor, NAVY, 0.75)})`
  const fundoB = h("div", "lado b")
  fundoB.style.background = `linear-gradient(315deg, ${mistura(B.cor, NAVY, 0.2)}, ${mistura(B.cor, NAVY, 0.75)})`
  el.append(fundoA, fundoB)
  const logos = [
    [A, "a"],
    [B, "b"],
  ].map(([t, lado]) => {
    const l = imagem(t.logo, `logo ${lado}`)
    if (l) {
      l.addEventListener("sem-imagem", () => l.remove())
      el.appendChild(l)
    }
    return l
  })
  const titulo = h("div", "grande display", "A final é agora")
  const sub = h("div", "sub", `${esc(A.exibir)} × ${esc(B.exibir)} · ${esc(s.fase)} · ${MD(s.tipo)}`)
  el.append(titulo, sub)
  gsap.set(sub, { xPercent: -50 })
  const tl = gsap.timeline({ paused: true })
  tl.call(() => caber(titulo, 1500, 190), null, 0)
  tl.from(fundoA, { xPercent: -100, duration: 0.7, ease: "expo.out" }, 0)
  tl.from(fundoB, { xPercent: 100, duration: 0.7, ease: "expo.out" }, 0)
  logos.forEach((l, i) => {
    if (!l) return
    tl.from(l, { x: i ? 700 : -700, rotation: i ? 25 : -25, scale: 0.6, opacity: 0, duration: 0.6, ease: "power3.in" }, 0.3)
  })
  tl.call(() => som.tocar("impacto", { pico: 0.8 }), null, 0.9)
  tl.call(() => som.tocar("explosao", { pico: 0.18 }), null, 0.9)
  flash(tl, 0.9, 0.6)
  tremer(tl, 0.9, 16)
  const ch = SplitText.create(titulo, { type: "chars", mask: "chars", charsClass: "ch" })
  tl.from(ch.chars, { yPercent: 140, duration: 0.8, ease: "expo.out", stagger: 0.03 }, 1.0)
  tl.from(sub, { y: 40, opacity: 0, duration: 0.7, ease: "expo.out" }, 1.5)
  tl.call(() => som.tocar("brilho", { base: 4 }), null, 1.6)
  logos.forEach((l, i) => l && tl.to(l, { x: i ? "+=24" : "-=24", duration: 6, ease: "none" }, 1.0))
  return { el, tl, musica: 3, dur: 8, cores: [A.cor, OURO, B.cor, NAVY, PAPEL], fundo: [A.cor, B.cor] }
}

// ---------- the running order ----------
// Only this Kick-Off (Luan, 2026-12-12: nothing of the teams' past). Per series: the face to face; the bracket with
// both teams' roads to it; each player of the two, alternating teams, the best of each last; the two teams' numbers
// side by side. Then the event's leaders and, in the final, its last card.
function roteiro(D) {
  const seg = [{ nome: "Abertura", cenas: [{ nome: "Abertura", f: () => cenaAbertura(D) }] }]
  for (const s of D.escolhidas) {
    const A = s.a
    const B = distintas(s.a, s.b)
    const ordem = (t) => [...D.elenco(t)].sort((x, y) => pontosPorJogo(x) - pontosPorJogo(y))
    const ja = ordem(A)
    const jb = ordem(B)
    const jogadores = []
    for (let i = 0; i < 3; i++) {
      if (ja[i]) jogadores.push([A, ja[i]])
      if (jb[i]) jogadores.push([B, jb[i]])
    }
    seg.push({
      nome: `${A.curto} × ${B.curto}`,
      serie: s,
      cenas: [
        { nome: "Frente a frente", f: () => cenaVS(D, s) },
        { nome: FINAL ? "O caminho até a final" : "O caminho até aqui", f: () => cenaChave(D, s) },
        ...jogadores.map(([t, j], n) => ({ nome: `${j.ign} (${t.curto})`, f: () => cenaJogador(D, s, t, j, n) })),
        { nome: "Números no Kick-Off", f: () => cenaNumeros(D, s) },
      ],
    })
  }
  const fim = [{ nome: "Líderes", f: () => cenaLideres(D) }]
  if (FINAL && D.escolhidas[0]) fim.push({ nome: "A final é agora", f: () => cenaFecho(D, D.escolhidas[0]) })
  seg.push({ nome: FINAL ? "Fecho" : "Líderes", cenas: fim })
  return seg
}

// ---------- start ----------
// Every picture asked of BLAST before the tape starts (at most 8 s), so no slide waits for its own: the browser keeps
// them, and a slide's <img> of the same address comes from its cache.
async function preCarregar(D) {
  const urls = new Set()
  for (const x of D.series) for (const t of [x.a, x.b]) if (t?.logo) urls.add(t.logo)
  for (const s of D.escolhidas) for (const t of [s.a, s.b]) for (const j of D.elenco(t)) urls.add(fotoGrande(j.foto))
  for (const lista of Object.values(D.numeros.lideres ?? {})) if (lista[0]) urls.add(fotoGrande(fotoDe(lista[0].nome, lista[0].time)))
  urls.delete(null)
  const imgs = [...urls].map((u) => {
    const i = new Image()
    i.referrerPolicy = "no-referrer"
    i.src = u
    return i
  })
  window.__imagens = imgs
  await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 8000))])
}
const D = montarDados(await carregar())
await preCarregar(D)
const s0 = D.escolhidas[0]
await tocarFita({
  id: FINAL ? "rlcs-final" : "rlcs",
  titulo: FINAL ? "RLCS · Grande Final" : "RLCS · Pré-jogo",
  selo: FINAL ? "Grande Final <b>RLCS Kick-Off</b>" : "Pré-jogo <b>RLCS Kick-Off</b>",
  segmentos: roteiro(D),
})
window.__apresentacao = { D, final: s0 }

// The Grande Final's teams fill in as the bracket does (the lower bracket's finalist only once its final is over), and
// OBS loads this tape when it opens, hours before: while it isn't playing, the bracket is read again every minute and,
// once the two teams differ from the ones it was built with, the page reloads (unseen: off its turn the Cinema hides
// it) so it plays the real final.
if (FINAL) {
  let tocando = false
  addEventListener("message", (e) => {
    if (e.data?.fita === "noAr") tocando = !!e.data.sim
  })
  const times = (x) => [x?.a?.nome, x?.b?.nome].join(" × ")
  setInterval(async () => {
    if (tocando || !s0) return
    try {
      const dados = await carregar()
      if (!dados.estado) return // the hub out of reach: nothing to compare with
      const novo = montarDados(dados).escolhidas[0]
      if (novo && times(novo) !== times(s0)) location.reload()
    } catch {}
  }, 60000)
}