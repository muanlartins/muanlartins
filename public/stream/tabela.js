// A viewers' tournament's table on the live (2026-12-29): the classification of a style with one (torneio.js: everyone
// against everyone, the groups, the rodízio) beside its matches, for the Sorteio and Campeonato scenes. Gold is who goes
// on, or leads when the table decides. The escada has no table: its matches in turn, one under the other. Sizes follow its box (container units), its colours are the stream's.
//
//   desenharTabela(s, { bola }) → an element that fills its box; `bola(login, name)` gives a ball, 2.4em across

import { estiloDe, fonte } from "./torneio.js"

const CSS = `
.tt { container-type: size; display: block; flex: 1; width: 100%; height: 100%; min-height: 0; }
.tt-grade { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 3cqw; height: 100%; }
.tt-mesas, .tt-jogos { display: flex; flex-direction: column; min-height: 0; }
.tt-mesas { gap: 2.4cqh; font-size: var(--tt-corpo); }
.tt h3 { margin: 0 0 0.5em; color: var(--klein-claro, #85a7ff); font-size: max(20px, 0.72em); font-weight: 600; }
.tt-linha { display: grid; grid-template-columns: 1.5em minmax(0, 1fr) repeat(calc(var(--tt-n) - 1), 1.35em) 2.1em; align-items: center; gap: 0.35em; min-height: var(--tt-alto); padding: 0 0.6em 0 0.5em; border-bottom: 1px solid rgb(133 167 255 / 0.22); font-variant-numeric: tabular-nums; }
.tt-linha > * { text-align: right; }
.tt-linha > :nth-child(2) { display: flex; align-items: center; gap: 0.5em; min-width: 0; text-align: left; font-weight: 600; }
.tt-linha > :nth-child(1) { text-align: center; color: rgb(244 245 247 / 0.6); }
.tt-bolas { display: flex; flex: none; }
.tt-bolas > * + * { margin-left: -12px; }
.tt-nome { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tt-linha.cabeca { min-height: 0; padding-bottom: 0.3em; color: rgb(244 245 247 / 0.65); font-size: max(17px, 0.62em); }
.tt-linha.cabeca > :nth-child(2) { font-weight: 400; }
.tt-linha.cabeca { grid-template-columns: calc(1.5em / 0.62) minmax(0, 1fr) repeat(calc(var(--tt-n) - 1), calc(1.35em / 0.62)) calc(2.1em / 0.62); gap: calc(0.35em / 0.62); padding-inline: calc(0.5em / 0.62) calc(0.6em / 0.62); }
.tt-linha.passa { background: rgb(255 209 102 / 0.13); }
.tt-linha.passa > :nth-child(1), .tt-linha.passa .tt-v { color: var(--ouro, #ffd166); font-weight: 700; }
.tt-linha.saiu { opacity: 0.45; }
.tt-v { font-weight: 700; }
.tt-jogo { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 14px; margin-bottom: 8px; padding: 9px 16px; background: rgb(0 20 71 / 0.62); font-size: 23px; clip-path: var(--cut-12, none); }
.tt-jogo small { grid-column: 1 / -1; color: rgb(244 245 247 / 0.65); font-size: 17px; line-height: 1.1; }
.tt-jogo > :nth-child(4) { text-align: right; }
.tt-jogo span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tt-jogo b { font-weight: 700; font-variant-numeric: tabular-nums; }
.tt-jogo .tt-venceu { color: var(--ouro, #ffd166); font-weight: 600; }
.tt-jogo .tt-perdeu, .tt-jogo .tt-vazio { color: rgb(244 245 247 / 0.55); }
.tt-jogo.agora { background: #002fa7; }
.tt-jogo.agora small { color: #f4f5f7; font-weight: 600; }
.tt-grade.so-jogos { grid-template-columns: minmax(0, 1fr); }
.so-jogos .tt-jogo { font-size: 28px; }
`

function el(tag, className, ...filhos) {
  const e = document.createElement(tag)
  if (className) e.className = className
  e.append(...filhos.map((x) => (x instanceof Node ? x : String(x))))
  return e
}
const sinal = (n) => (n > 0 ? `+${n}` : String(n))

/** A match's score: a series' games won, a single game's goals; null before any game. */
function placar(p) {
  const js = p.jogos ?? []
  if (!js.length) return p.wo || p.vencedor !== null ? "W.O." : null
  if ((p.melhorDe ?? 1) > 1) return js.reduce((v, j) => (j.a > j.b ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]), [0, 0]).join("–")
  return `${js.at(-1).a}–${js.at(-1).b}`
}

/** Where a side still unknown comes from: "1º do grupo A", "vencedor da semifinal". */
function deOnde(s, p, l) {
  const f = fonte(p, l)
  if (f?.pos) return `${f.pos}º ${f.grupo.length === 1 ? `do grupo ${f.grupo}` : "da tabela"}`
  if (f?.v !== undefined && estiloDe(s.formato) === "escada") return "quem vencer"
  return "a definir"
}

const CABEM = 8
const CABEM_SO_JOGOS = 9
/** The matches to list: the ones around the match being played, the last ones (the final) always in. */
function janela(s, CABEM) {
  const reais = s.partidas.filter((p) => !p.bye)
  if (reais.length <= CABEM) return reais
  const i = reais.findIndex((p) => p.id === s.agora)
  if (i < 0) return reais.slice(-CABEM)
  const de = Math.max(0, Math.min(i - 2, reais.length - CABEM))
  const vista = reais.slice(de, de + CABEM)
  const ultima = reais.at(-1)
  return vista.includes(ultima) || !ultima.de?.a ? vista : [...vista.slice(0, -1), ultima]
}

export function desenharTabela(s, { bola = null } = {}) {
  if (!document.getElementById("tt-css")) {
    const css = el("style", null, CSS)
    css.id = "tt-css"
    document.head.append(css)
  }
  const mesas = s.tabela ?? []
  const linhas = mesas.reduce((n, m) => n + m.linhas.length, 0)
  const comSerie = mesas.some((m) => m.linhas.some((x) => x.js))
  const jogou = mesas.some((m) => m.linhas.some((x) => x.j))
  const caixa = el("div", "tt")
  // The rows share the height, up to a comfortable size.
  const alto = `min(78px, calc((100cqh - ${mesas.length * 88}px) / ${Math.max(1, linhas)}))`
  caixa.style.setProperty("--tt-n", comSerie ? 5 : 4)
  const colunas = [["J", (x) => x.j], ["V", (x) => x.v, "tt-v"], ["D", (x) => x.d], ...(comSerie ? [["SJ", (x) => sinal(x.js)]] : []), ["SG", (x) => sinal(x.gp - x.gc)]]
  const esquerda = el("div", "tt-mesas")
  esquerda.style.setProperty("--tt-alto", alto)
  esquerda.style.setProperty("--tt-corpo", linhas > 9 ? "24px" : linhas > 6 ? "27px" : "31px")
  for (const { grupo, linhas: ls } of mesas) {
    const passam = grupo || s.formato.final ? 2 : 1
    const rodizio = estiloDe(s.formato) === "rodizio"
    esquerda.append(
      el(
        "div",
        null,
        ...(grupo ? [el("h3", null, `Grupo ${grupo}`)] : []),
        el("div", "tt-linha cabeca", el("span", null, ""), el("span", null, rodizio || s.formato.tam === 1 ? "Jogador" : "Time"), ...colunas.map(([n]) => el("span", null, n))),
        ...ls.map((x, i) => {
          const t = s.times[x.time]
          const quem = el("span", null, ...(bola ? [el("span", "tt-bolas", ...t.logins.slice(0, 4).map((l) => bola(l, s.nomes?.[l] ?? l)))] : []), el("span", "tt-nome", t.nome))
          return el("div", `tt-linha${t.saiu ? " saiu" : jogou && i < passam ? " passa" : ""}`, el("span", null, `${i + 1}º`), quem, ...colunas.map(([, v, c]) => el("span", c ?? null, v(x))))
        }),
      ),
    )
  }
  const direita = el("div", "tt-jogos")
  for (const p of janela(s, mesas.length ? CABEM : CABEM_SO_JOGOS)) {
    const agora = p.id === s.agora
    const lado = (l) => {
      const t = p[l]
      if (t === null) return el("span", "tt-vazio", deOnde(s, p, l))
      return el("span", p.vencedor === null ? null : p.vencedor === t ? "tt-venceu" : "tt-perdeu", s.times[t].nome)
    }
    const md = (p.melhorDe ?? 1) > 1 ? ` · MD${p.melhorDe}` : ""
    direita.append(el("div", `tt-jogo${agora ? " agora" : ""}`, el("small", null, `${p.terceiro ? "3º lugar" : (p.nome ?? "")}${md}${agora ? " · agora" : ""}`), lado("a"), el("b", null, placar(p) ?? "×"), lado("b")))
  }
  // Without a table (the escada), its matches alone, wider.
  caixa.append(mesas.length ? el("div", "tt-grade", esquerda, direita) : el("div", "tt-grade so-jogos", direita))
  return caixa
}
