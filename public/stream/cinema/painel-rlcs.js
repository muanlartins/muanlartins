// The RLCS session's poster panel (Luan, 2026-12-12: of the co-stream's screens, what he used was "as informações dos
// jogadores de cada time"): in the Cinema's poster column, the series on the screen (the two teams, games won, each
// game's score) on top, and under it the teams' rosters in turn, each player with BLAST's own portrait (loaded from
// assets.blast.tv by BLAST's ids, never copied) and their numbers in the event (the official replays, read by the hub).
//
// The data: the RLCS hub on this PC (scripts/rlcs/rlcs.mjs: GET /estado, server-sent events on /eventos, GET
// /apresentacao/numeros) and the tape's research (fitas/rlcs/times.js); without the hub, the release's numeros.json.
// The series: ?serie=<BLAST id>, else the one named "Grand Final", else the hub's current one, else the next to play.
// ?rlcs=demo plays a sample series, a game ending every 20 s.
//
// criarPainelRlcs(el, { aoJogo }) → { parar() }; aoJogo({ vencedor, time, placar, fimDaSerie }) when a game of the
// series ends (the audience cheers).
import { TIMES, foto, logo } from "../fitas/rlcs/times.js"

const P = new URLSearchParams(location.search)
const HUB = P.get("rlcs") && P.get("rlcs") !== "demo" && P.get("rlcs") !== "1" ? P.get("rlcs") : "http://127.0.0.1:8803"
const DEMO = P.get("rlcs") === "demo"
const ESCOLHIDA = P.get("serie")
const TROCA_MS = 14000

const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "")
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const MD = (tipo) => (tipo ? `MD${String(tipo).replace(/\D/g, "")}` : "")
const precisa = (s) => s.precisa ?? Math.ceil((Number(String(s.tipo).replace(/\D/g, "")) || 7) / 2)
const um = (n, d = 1) => (Number.isFinite(n) ? n.toLocaleString("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: 0 }) : "–")

function luz(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? "")
  if (!m) return 0
  const n = parseInt(m[1], 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const tinta = (hex) => (luz(hex) > 0.36 ? "#001447" : "#f4f5f7")

function escolher(estado) {
  const todas = (estado?.series ?? []).filter((s) => s.a?.nome && s.b?.nome)
  if (ESCOLHIDA) return todas.find((s) => s.id === ESCOLHIDA) ?? null
  const final = todas.find((s) => /grand\s*final/i.test(s.nome ?? ""))
  if (final) return final
  const atual = estado?.atual && todas.find((s) => s.id === (estado.atual.id ?? estado.atual))
  if (atual) return atual
  const aJogar = todas.filter((s) => Math.max(s.placarA ?? 0, s.placarB ?? 0) < precisa(s)).sort((x, y) => String(x.quando).localeCompare(String(y.quando)))
  if (aJogar[0]) return aJogar[0]
  return todas.sort((x, y) => String(y.quando).localeCompare(String(x.quando)))[0] ?? null
}

function demoEstado() {
  const a = { id: "6a36b8f9-ce39-4e69-b8d6-97b1e645df3d", nome: "Gentle Mates", curto: "M8", cor: "#3d2bd6", detalhe: "#f4f5f7", pais: "FR" }
  const b = { id: "be883d0f-c9b3-4d86-a245-d15b77c5b6e8", nome: "Gen.G Mobil1 Racing", curto: "GENG", cor: "#b8902b", detalhe: "#f4f5f7", pais: "US" }
  return {
    series: [{ id: "demo-final", nome: "Grand Final", fase: "Grande final", tipo: "BO7", precisa: 4, a, b, placarA: 2, placarB: 1, jogos: [{ n: 1, a: 3, b: 1 }, { n: 2, a: 1, b: 2 }, { n: 3, a: 4, b: 2 }], status: "aovivo" }],
  }
}

export function criarPainelRlcs(el, { aoJogo = () => {} } = {}) {
  el.innerHTML = `<div class="rl-serie"></div><div class="rl-elenco"></div>`
  const caixaSerie = el.querySelector(".rl-serie")
  const caixaElenco = el.querySelector(".rl-elenco")
  let estado = null
  let numeros = null
  let serie = null
  let vez = 0 // whose roster: 0 a, 1 b
  let fonte = null
  let parado = false
  const timers = []

  async function pedir(caminho) {
    try {
      const r = await fetch(`${HUB}${caminho}`, { signal: AbortSignal.timeout(2500) })
      return r.ok ? await r.json() : null
    } catch {
      return null
    }
  }
  async function lerNumeros() {
    numeros = (DEMO ? null : await pedir("/apresentacao/numeros")) ?? numeros
    if (!numeros) {
      try {
        numeros = await (await fetch(new URL("../fitas/rlcs/numeros.json", import.meta.url))).json()
      } catch {
        numeros = { jogadores: [], times: [] }
      }
    }
  }

  function time(info) {
    const r = TIMES[info?.nome] ?? {}
    const n = numeros?.times?.find((t) => t.nome === info?.nome) ?? {}
    return {
      nome: info?.nome ?? "",
      exibir: r.exibir ?? info?.nome ?? "",
      curto: info?.curto ?? n.curto ?? "",
      cor: info?.cor ?? n.cor ?? "#002fa7",
      logo: logo(info?.id ?? n.id),
      regiao: r.regiao ?? "",
      pesquisa: r.jogadores ?? [],
    }
  }
  function elenco(t) {
    const doTime = (numeros?.jogadores ?? []).filter((p) => p.time === t.nome)
    const acha = (ign) => doTime.find((p) => norm(p.nome) === norm(ign) || norm(p.nome).includes(norm(ign)) || norm(ign).includes(norm(p.nome)))
    const lista = t.pesquisa.length
      ? t.pesquisa.map((j) => ({ ign: j.ign, nome: j.nome, foto: foto(j.blast), stats: acha(j.ign) }))
      : doTime.sort((x, y) => y.jogos - x.jogos).slice(0, 3).map((p) => ({ ign: p.nome.trim(), stats: p }))
    return lista.slice(0, 3)
  }

  function desenharSerie() {
    if (!serie) {
      caixaSerie.innerHTML = `<p class="rl-vazio">Esperando a série no hub do RLCS.</p>`
      return
    }
    const A = time(serie.a)
    const B = time(serie.b)
    const pa = serie.placarA ?? 0
    const pb = serie.placarB ?? 0
    const lado = (t, p, l) => `
      <div class="rl-lado ${l}" style="--cor:${t.cor};--tinta:${tinta(t.cor)}">
        <span class="rl-logo">${t.logo ? `<img src="${esc(t.logo)}" alt="" onerror="this.remove()">` : ""}<b>${esc((t.curto || t.exibir).trim().slice(0, 4))}</b></span>
        <span class="rl-nome">${esc(t.exibir)}</span>
        <span class="rl-pontos">${p}</span>
      </div>`
    const jogos = (serie.jogos ?? [])
      .map((g) => `<span class="rl-jogo ${g.a > g.b ? "a" : g.b > g.a ? "b" : ""}">${g.a ?? 0}–${g.b ?? 0}</span>`)
      .join("")
    const rotulo = [serie.fase && !/grand/i.test(serie.nome ?? "") ? serie.fase : "Grande final", MD(serie.tipo)].filter(Boolean).join(" · ")
    caixaSerie.innerHTML = `
      <p class="rl-rotulo">${esc(rotulo)}</p>
      <div class="rl-placar">${lado(A, pa, "a")}${lado(B, pb, "b")}</div>
      <div class="rl-jogos">${jogos || `<span class="rl-sem">Primeiro a ${precisa(serie)} vitórias</span>`}</div>`
  }

  function desenharElenco() {
    if (!serie) {
      caixaElenco.innerHTML = ""
      return
    }
    const t = time(vez ? serie.b : serie.a)
    const linhas = elenco(t)
      .map((j) => {
        const s = j.stats
        const ini = esc((j.ign ?? "?").trim().slice(0, 1).toUpperCase())
        const numerosDele = s
          ? `<span><b>${s.gols}</b> gols</span><span><b>${s.defesas}</b> defesas</span><span><b>${um(s.pontosPorJogo, 0)}</b> pts/jogo</span>`
          : `<span>Sem replays ainda</span>`
        return `
          <li class="rl-jogador">
            <span class="rl-foto" style="--cor:${t.cor}">${j.foto ? `<img src="${esc(j.foto)}" alt="" onerror="this.remove()">` : ""}<i>${ini}</i></span>
            <span class="rl-quem"><b>${esc(j.ign)}</b>${s?.mvps ? `<em>${s.mvps} MVP${s.mvps > 1 ? "s" : ""}</em>` : ""}</span>
            <span class="rl-num">${numerosDele}</span>
          </li>`
      })
      .join("")
    caixaElenco.innerHTML = `
      <div class="rl-time" style="--cor:${t.cor};--tinta:${tinta(t.cor)}">
        <p class="rl-time-nome"><span>${esc(t.exibir)}</span>${t.regiao ? `<small>${esc(t.regiao)}</small>` : ""}</p>
        <ol>${linhas}</ol>
      </div>`
    caixaElenco.firstElementChild?.animate([{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }], { duration: 600, easing: "cubic-bezier(.65,0,.35,1)" })
  }

  function aplicar(novo) {
    const antes = serie
    estado = novo
    serie = escolher(estado)
    // a game of the series ended (the hub's own event covers it too; this catches a missed one)
    if (antes && serie && antes.id === serie.id) {
      const nAntes = (antes.placarA ?? 0) + (antes.placarB ?? 0)
      const nAgora = (serie.placarA ?? 0) + (serie.placarB ?? 0)
      if (nAgora > nAntes && !ouvido.has(`${serie.id}:${nAgora}`)) {
        ouvido.add(`${serie.id}:${nAgora}`)
        const v = (serie.placarA ?? 0) > (antes.placarA ?? 0) ? "a" : "b"
        aoJogo({ vencedor: v, time: serie[v], placar: [serie.placarA, serie.placarB], fimDaSerie: Math.max(serie.placarA, serie.placarB) >= precisa(serie) })
      }
    }
    desenharSerie()
    if (!antes || antes.id !== serie?.id) desenharElenco()
  }
  const ouvido = new Set()

  function conectar() {
    if (parado || DEMO) return
    fonte = new EventSource(`${HUB}/eventos`)
    fonte.addEventListener("estado", (e) => {
      try {
        aplicar(JSON.parse(e.data))
      } catch {}
    })
    fonte.addEventListener("jogo", (e) => {
      try {
        const j = JSON.parse(e.data)
        if (!serie || j.serie !== serie.id) return
        const k = `${j.serie}:${(j.placar?.[0] ?? 0) + (j.placar?.[1] ?? 0)}`
        if (ouvido.has(k)) return
        ouvido.add(k)
        aoJogo(j)
      } catch {}
    })
    fonte.onerror = () => {
      if (fonte.readyState === EventSource.CLOSED) {
        fonte = null
        timers.push(setTimeout(conectar, 5000))
      }
    }
  }

  ;(async () => {
    await lerNumeros()
    if (DEMO) {
      aplicar(demoEstado())
      timers.push(
        setInterval(() => {
          const e = structuredClone(estado)
          const s = e.series[0]
          if (Math.max(s.placarA, s.placarB) >= 4) {
            s.placarA = 0
            s.placarB = 0
            s.jogos = []
          } else {
            const a = Math.random() < 0.5
            s.jogos.push({ n: s.jogos.length + 1, a: a ? 3 : 1, b: a ? 1 : 2 })
            if (a) s.placarA++
            else s.placarB++
          }
          aplicar(e)
        }, 20000),
      )
    } else {
      aplicar(await pedir("/estado"))
      conectar()
      // the numbers move with each batch of replays
      timers.push(setInterval(async () => {
        await lerNumeros()
        desenharElenco()
      }, 5 * 60000))
    }
    timers.push(
      setInterval(() => {
        vez = 1 - vez
        desenharElenco()
      }, TROCA_MS),
    )
  })()

  return {
    parar() {
      parado = true
      fonte?.close()
      for (const t of timers) clearInterval(t)
      el.innerHTML = ""
    },
  }
}
