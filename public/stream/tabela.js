// A viewers' tournament's table on the live (2026-12-29; redrawn 2027-01-01, Luan: "a tabela não tá mostrando bem os
// integrantes do time e não tá explorando bem o espaço na tela"): the classification of a style with one (torneio.js:
// everyone against everyone, the groups, the rodízio) and its matches, for the Sorteio and Campeonato scenes. Each row
// is a team with its people: their balls side by side, as big as the row takes, and everyone's name under the team's.
// Gold is who goes on, or leads when the table decides. The escada has no table: its matches in turn, one under the
// other. It measures its box and shares it out (`medidas`), drawing again when the box changes.
//
//   desenharTabela(s, { bola, camera }) → an element that fills its box; `bola(login, name, px)` gives a ball.
//     camera   the box goes round his camera, at its bottom left (Campeonato): the matches in the column over the
//              camera, the table beside it, the next match (or the champions) under the table. Without it (the Sorteio), the matches go
//              under the table, side by side. The matches' column ends at the CSS variable --tt-livre (its height).

import { estiloDe, fonte, vitorias } from "./torneio.js"

const CSS = `
.tt { position: relative; flex: 1; width: 100%; height: 100%; min-height: 0; overflow: hidden; }
.tt > div { position: absolute; }
.tt h3 { display: flex; align-items: center; height: 38px; margin: 0; color: var(--klein-claro, #85a7ff); font-size: 24px; font-weight: 600; }
.tt-linha { display: grid; grid-template-columns: var(--tt-pos) auto minmax(0, 1fr) var(--tt-colunas); align-items: center; height: var(--tt-alto); padding-right: 18px; border-bottom: 1px solid rgb(133 167 255 / 0.22); font-size: var(--tt-numero); font-variant-numeric: tabular-nums; }
.tt-linha > span { text-align: right; }
.tt-linha > .tt-pos { text-align: center; color: rgb(244 245 247 / 0.65); }
.tt-bolas { display: flex; flex: none; gap: 8px; }
.tt-linha .tt-bolas { width: var(--tt-bolas); margin-right: 20px; }
.tt-quem { display: flex; flex-direction: column; justify-content: center; gap: 4px; min-width: 0; }
.tt-nome { overflow: hidden; font-size: var(--tt-nome); font-weight: 600; line-height: 1.15; text-overflow: ellipsis; white-space: nowrap; }
.tt-gente { display: flex; flex-wrap: wrap; gap: 0 0.8em; min-width: 0; color: #c3d2ff; font-size: var(--tt-gente); line-height: 1.25; }
.tt-gente > span { overflow: hidden; max-width: 100%; text-overflow: ellipsis; white-space: nowrap; }
.tt-baixa .tt-quem { flex-direction: row; align-items: baseline; justify-content: flex-start; gap: 18px; }
.tt-baixa .tt-nome { flex: 0 1 auto; }
.tt-baixa .tt-gente { flex: 0 1 auto; flex-wrap: nowrap; }
.tt-linha.cabeca { height: 36px; color: rgb(244 245 247 / 0.65); font-size: 20px; }
.tt-linha.passa { background: rgb(255 209 102 / 0.13); }
.tt-linha.passa > .tt-pos, .tt-linha.passa .tt-v { color: var(--ouro, #ffd166); font-weight: 700; }
.tt-linha.saiu { opacity: 0.45; }
.tt-v { font-weight: 700; }
.tt-jogos { display: grid; align-content: start; gap: 10px; }
.tt-jogo { display: grid; height: var(--tt-jogo-alto, 96px); align-content: center; gap: 2px; box-sizing: border-box; min-width: 0; padding: 6px 16px; background: rgb(0 20 71 / 0.62); font-size: var(--tt-jogo, 24px); line-height: 1.2; clip-path: var(--cut-12, none); }
.tt-jogo small { overflow: hidden; color: rgb(244 245 247 / 0.7); font-size: max(18px, 0.72em); text-overflow: ellipsis; white-space: nowrap; }
.tt-lado { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; }
.tt-lado span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tt-lado b { font-weight: 700; font-variant-numeric: tabular-nums; }
.tt-lado.tt-venceu { color: var(--ouro, #ffd166); font-weight: 600; }
.tt-lado.tt-perdeu, .tt-lado.tt-vazio { color: rgb(244 245 247 / 0.62); }
.tt-jogo.agora { background: #f4f5f7; color: #002fa7; font-weight: 600; }
.tt-jogo.agora small { color: #001447; }
.tt-jogo.agora .tt-vazio { color: rgb(0 20 71 / 0.7); }
.tt-proxima { display: grid; grid-template-rows: auto minmax(0, 1fr); box-sizing: border-box; padding: 16px 28px 18px; background: #002fa7; clip-path: var(--cut-24, none); }
.tt-proxima > p { margin: 0; color: #c3d2ff; font-size: 24px; font-weight: 600; }
.tt-proxima > p b { color: #f4f5f7; }
.tt-duelo { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 26px; min-height: 0; }
.tt-duelo > b { font-size: 52px; font-weight: 300; }
.tt-time { display: flex; align-items: center; gap: 20px; min-width: 0; }
.tt-time + b + .tt-time { flex-direction: row-reverse; text-align: right; }
.tt-time + b + .tt-time .tt-gente { justify-content: flex-end; }
.tt-time .tt-quem { flex: 1; }
.tt-alto .tt-time, .tt-alto .tt-time + b + .tt-time { flex-direction: column; justify-content: center; gap: 12px; text-align: center; }
.tt-alto .tt-time .tt-quem { flex: none; max-width: 100%; }
.tt-alto .tt-time .tt-gente, .tt-alto .tt-time + b + .tt-time .tt-gente { justify-content: center; }
.tt-dupla .tt-nome { white-space: normal; }
.tt-campeao { background: #001447; box-shadow: inset 10px 0 var(--ouro, #ffd166); }
.tt-campeao > p { color: var(--ouro, #ffd166); }
.tt-campeao .tt-duelo { grid-template-columns: minmax(0, 1fr); }
.tt-so .tt-jogo { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); column-gap: 20px; font-size: 30px; }
.tt-so .tt-jogo small { grid-column: 1 / -1; }
.tt-so .tt-lado { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tt-so .tt-lado:last-child { text-align: right; }
`

function el(tag, className, ...filhos) {
  const e = document.createElement(tag)
  if (className) e.className = className
  e.append(...filhos.map((x) => (x instanceof Node ? x : String(x))))
  return e
}
const sinal = (n) => (n > 0 ? `+${n}` : String(n))

/** A match's score, [a's, b's]: a series' games won, a single game's goals; null before any game ("W.O." has no numbers). */
function placar(p) {
  const js = p.jogos ?? []
  if (!js.length) return null
  return (p.melhorDe ?? 1) > 1 ? vitorias(p) : [js.at(-1).a, js.at(-1).b]
}

/** Where a side still unknown comes from: "1º do grupo A", "vencedor da semifinal". */
function deOnde(s, p, l) {
  const f = fonte(p, l)
  if (f?.pos) return `${f.pos}º ${f.grupo.length === 1 ? `do grupo ${f.grupo}` : "da tabela"}`
  if (f?.v !== undefined && estiloDe(s.formato) === "escada") return "quem vencer"
  return "a definir"
}

/** The matches to list: the ones around the match being played, the last ones (the final) always in. */
function janela(s, cabem) {
  const reais = s.partidas.filter((p) => !p.bye)
  if (reais.length <= cabem) return reais
  const i = reais.findIndex((p) => p.id === s.agora)
  if (i < 0) return reais.slice(-cabem)
  // With room for three or four, one before it, so the final at the end never pushes it out.
  const de = Math.max(0, Math.min(i - (cabem < 5 ? 1 : 2), reais.length - cabem))
  const vista = reais.slice(de, de + cabem)
  const ultima = reais.at(-1)
  return vista.includes(ultima) || !ultima.de?.a ? vista : [...vista.slice(0, -1), ultima]
}

/** Text that fits its box: its letters shrink, down to `min` px, before it's cut. */
function caber(e, min) {
  let px = parseFloat(getComputedStyle(e).fontSize)
  while (px > min && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 4)) e.style.fontSize = `${(px -= 1)}px`
}

const entre = (min, x, max) => Math.max(min, Math.min(max, x))
const CABECA = 36
const TITULO = 38
const VAO = 24
// A match's card in the list: its name and a line for each side; taller with few of them.
const JOGO = 96
const JOGO_MAX = 132
// From this height on, the next match's faces go over the names.
const DUELO_ALTO = 260
const VAO_JOGO = 10
// Over the camera the cards are as wide as it is.
const COLUNA = 490
const AO_LADO = 530

const altura = (h, n) => Math.floor(entre(JOGO, (h + VAO_JOGO) / n - VAO_JOGO, JOGO_MAX))

/**
 * How the box (`w` × `h`) is shared out: the table's place, its rows' height, the matches' place and how many fit, and
 * the next match's card (beside the camera only). The rows come first, up to 184 px; what they leave goes to the rest.
 */
function medidas(w, h, { camera, livre, mesas, linhas, jogos, proxima }) {
  const fixo = mesas * CABECA + (mesas > 1 ? mesas * TITULO + (mesas - 1) * 12 : 0)
  if (camera) {
    const cabem = Math.max(1, Math.floor((livre + VAO_JOGO) / (JOGO + VAO_JOGO)))
    const cartao = proxima ? (linhas > 8 ? 150 : 200) : 0
    const alto = Math.floor(entre(34, (h - fixo - (cartao ? cartao + VAO : 0)) / linhas, 184))
    const fim = fixo + alto * linhas
    return { tabela: { x: AO_LADO, y: 0, w: w - AO_LADO }, alto, jogos: { x: 0, y: 0, w: COLUNA, colunas: 1, cabem, alto: altura(livre, Math.min(cabem, jogos)) }, cartao: proxima ? { x: AO_LADO, y: fim + VAO, w: w - AO_LADO, h: Math.min(380, h - fim - VAO) } : null }
  }
  const colunas = Math.min(3, Math.max(2, jogos))
  // As many lines of matches as leave the rows a fair height, one at least.
  let fila = Math.min(4, Math.ceil(jogos / colunas))
  const sobra = (n) => h - fixo - VAO - n * (JOGO + VAO_JOGO)
  while (fila > 1 && sobra(fila) / linhas < 76) fila--
  const alto = Math.floor(entre(34, sobra(fila) / linhas, 168))
  const y = fixo + alto * linhas + VAO
  return { tabela: { x: 0, y: 0, w }, alto, jogos: { x: 0, y, w, colunas, cabem: fila * colunas, alto: altura(h - y, fila) }, cartao: null }
}

const por = (e, { x, y, w, h }) => Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, ...(h ? { height: `${h}px` } : {}) })

export function desenharTabela(s, { bola = null, camera = false } = {}) {
  if (!document.getElementById("tt-css")) {
    const css = el("style", null, CSS)
    css.id = "tt-css"
    document.head.append(css)
  }
  const caixa = el("div", "tt")
  let feito = ""
  const medir = () => {
    const [w, h] = [caixa.clientWidth, caixa.clientHeight]
    if (!w || !h) return
    const livre = Math.min(h, parseFloat(getComputedStyle(caixa).getPropertyValue("--tt-livre")) || h)
    const chave = `${w} ${h} ${livre}`
    if (chave === feito) return
    feito = chave
    preencher(caixa, s, { bola, camera, w, h, livre })
  }
  new ResizeObserver(medir).observe(caixa)
  // For whoever changes --tt-livre, which resizes nothing.
  caixa.medir = medir
  return caixa
}

const nomeDe = (s, login) => (login === "muanlartins" ? "Luan" : (s.nomes?.[login] ?? login))
/** A team's people, by name; none when its own name says them (one person, a rodízio's "Ana + Bia"). */
function gente(s, t) {
  if (t.dupla) return []
  const nomes = t.logins.map((l) => nomeDe(s, l))
  return nomes.length === 1 && nomes[0].toLowerCase() === t.nome.toLowerCase() ? [] : nomes
}
/** A team's name over its people's. */
function quem(s, t) {
  const nomes = gente(s, t)
  return el("div", `tt-quem${t.dupla ? " tt-dupla" : ""}`, el("div", "tt-nome", t.nome), ...(nomes.length ? [el("div", "tt-gente", ...nomes.map((n) => el("span", null, n)))] : []))
}
const bolas = (s, t, px, bola) => el("div", "tt-bolas", ...(bola ? t.logins.map((l) => bola(l, nomeDe(s, l), px)) : []))
const rotulo = (p) => `${p.terceiro ? "3º lugar" : (p.nome ?? "")}${(p.melhorDe ?? 1) > 1 ? ` · MD${p.melhorDe}` : ""}`

function preencher(caixa, s, { bola, camera, w, h, livre }) {
  const mesas = s.tabela ?? []
  const reais = s.partidas.filter((p) => !p.bye)
  const atual = reais.find((p) => p.id === s.agora && p.vencedor === null)
  const campeao = s.campeao !== null && s.campeao !== undefined
  const cartaoDe = (p, so) => {
    const pl = placar(p)
    const lado = (l, k) => {
      const t = p[l]
      const classe = t === null ? " tt-vazio" : p.vencedor === null ? "" : p.vencedor === t ? " tt-venceu" : " tt-perdeu"
      const numero = pl ? pl[k] : p.vencedor !== null && p.vencedor === t ? "W.O." : ""
      return el("div", `tt-lado${classe}`, el("span", null, t === null ? deOnde(s, p, l) : s.times[t].nome), ...(so ? [] : [el("b", null, numero)]))
    }
    const meio = so ? [el("b", null, pl?.join("–") ?? (p.vencedor === null ? "×" : "W.O."))] : []
    const e = el("div", `tt-jogo${p === atual ? " agora" : ""}`, el("small", null, `${rotulo(p)}${p !== atual ? "" : camera && !pl ? " · a seguir" : " · agora"}`), lado("a", 0), ...meio, lado("b", 1))
    return e
  }
  // Without a table (the escada), its matches alone, beside the camera.
  if (!mesas.length) {
    const jogos = el("div", "tt-jogos tt-so", ...janela(s, Math.floor((h + VAO_JOGO) / (JOGO + VAO_JOGO))).map((p) => cartaoDe(p, true)))
    por(jogos, camera ? { x: AO_LADO, y: 0, w: w - AO_LADO } : { x: 0, y: 0, w })
    jogos.style.setProperty("--tt-jogo-alto", `${altura(h, jogos.children.length)}px`)
    return caixa.replaceChildren(jogos)
  }

  const linhas = mesas.reduce((n, m) => n + m.linhas.length, 0)
  const m = medidas(w, h, { camera, livre, mesas: mesas.length, linhas, jogos: reais.length, proxima: !!atual || campeao })
  const comSerie = mesas.some((x) => x.linhas.some((y) => y.js))
  const jogou = mesas.some((x) => x.linhas.some((y) => y.j))
  const colunas = [["J", (x) => x.j], ["V", (x) => x.v, "tt-v"], ["D", (x) => x.d], ...(comSerie ? [["SJ", (x) => sinal(x.js)]] : []), ["SG", (x) => sinal(x.gp - x.gc)]]
  const baixa = m.alto < 76
  const maior = Math.max(1, ...mesas.flatMap((x) => x.linhas.map((y) => s.times[y.time].logins.length)))
  // The balls leave the names at least half of the row.
  const px = Math.floor(Math.min(m.alto - (baixa ? 8 : 18), (m.tabela.w * 0.34 - 8 * (maior - 1)) / maior))
  const tabela = el("div", `tt-mesas${baixa ? " tt-baixa" : ""}`)
  por(tabela, m.tabela)
  const num = Math.round(entre(50, m.alto * 0.5, 74))
  const medida = { colunas: `repeat(3, ${num}px)${comSerie ? ` ${Math.round(num * 1.3)}px` : ""} ${Math.round(num * 1.5)}px`, alto: `${m.alto}px`, pos: `${Math.round(entre(56, m.alto * 0.6, 88))}px`, numero: `${Math.round(entre(24, m.alto * 0.3, 42))}px`, nome: `${Math.round(entre(24, m.alto * 0.33, 42))}px`, gente: `${Math.round(entre(20, m.alto * 0.2, 27))}px`, bolas: `${bola ? px * maior + 8 * (maior - 1) : 0}px` }
  for (const [k, v] of Object.entries(medida)) tabela.style.setProperty(`--tt-${k}`, v)
  const umPorTime = estiloDe(s.formato) === "rodizio" || s.formato.tam === 1
  mesas.forEach(({ grupo, linhas: ls }, k) => {
    const passam = grupo || s.formato.final ? 2 : 1
    const mesa = el(
      "div",
      null,
      ...(grupo ? [el("h3", null, `Grupo ${grupo}`)] : []),
      el("div", "tt-linha cabeca", el("span"), el("div", "tt-bolas"), el("div", null, umPorTime ? "Jogador" : "Time"), ...colunas.map(([n]) => el("span", null, n))),
      ...ls.map((x, i) => {
        const t = s.times[x.time]
        return el("div", `tt-linha${t.saiu ? " saiu" : jogou && i < passam ? " passa" : ""}`, el("span", "tt-pos", `${i + 1}º`), bolas(s, t, px, bola), quem(s, t), ...colunas.map(([, v, c]) => el("span", c ?? null, v(x))))
      }),
    )
    if (k) mesa.style.marginTop = "12px"
    tabela.append(mesa)
  })

  const jogos = el("div", "tt-jogos", ...janela(s, m.jogos.cabem).map((p) => cartaoDe(p, false)))
  por(jogos, m.jogos)
  jogos.style.setProperty("--tt-jogo-alto", `${m.jogos.alto}px`)
  jogos.style.setProperty("--tt-jogo", `${Math.round(m.jogos.alto * 0.25)}px`)
  jogos.style.gridTemplateColumns = `repeat(${m.jogos.colunas}, minmax(0, 1fr))`
  const partes = [tabela, jogos]

  if (m.cartao) {
    const lados = (atual ? [atual.a, atual.b] : [s.campeao]).map((t) => (t === null ? null : s.times[t]))
    const n = Math.max(1, ...lados.map((t) => t?.logins.length ?? 0))
    const alto = m.cartao.h >= DUELO_ALTO
    const metade = (m.cartao.w - 160) / 2
    const pxDuelo = Math.floor(Math.min(m.cartao.h - (alto ? 176 : 76), (metade * (alto ? 1 : 0.5) - 8 * (n - 1)) / n))
    const lado = (t, l) => (t ? el("div", "tt-time", bolas(s, t, pxDuelo, bola), quem(s, t)) : el("div", "tt-time", el("div", "tt-quem", el("div", "tt-nome", deOnde(s, atual, l)))))
    const pl = atual && placar(atual)
    // Over, the champions in the next match's place.
    const proxima = !atual ? el("div", "tt-proxima tt-campeao", el("p", null, lados[0].logins.length > 1 ? "Campeões" : "Campeão"), el("div", `tt-duelo${alto ? " tt-alto" : ""}`, lado(lados[0], "a"))) : el("div", "tt-proxima", el("p", null, el("b", null, pl ? "Agora" : "A seguir"), ` · ${rotulo(atual)}`), el("div", `tt-duelo${alto ? " tt-alto" : ""}`, lado(lados[0], "a"), el("b", null, pl?.join("–") ?? "×"), lado(lados[1], "b")))
    proxima.style.setProperty("--tt-nome", "34px")
    proxima.style.setProperty("--tt-gente", "23px")
    por(proxima, m.cartao)
    partes.push(proxima)
  }
  caixa.replaceChildren(...partes)
  for (const e of caixa.querySelectorAll(".tt-nome")) caber(e, 20)
  for (const e of caixa.querySelectorAll(".tt-baixa .tt-gente, .tt-lado span")) caber(e, 18)
}

const nitidos = new Map()
/**
 * A big ball drawn sharp: the map the small ones use (256 px round) stairs at this size, so the scene bakes a bigger one
 * (`assar()`, a promise of it, asked for once the small one is done) and it takes the small one's place in `caixa` when it's ready. Kept by `login` and size.
 */
export function nitido(caixa, login, px, assar) {
  if (px <= 90) return caixa
  const chave = `${login}@${px}`
  if (!nitidos.has(chave)) nitidos.set(chave, assar().then((mapa) => (mapa ? window.Bolinha.disco(mapa, px * 2) : null)).catch(() => null))
  nitidos.get(chave).then((c) => {
    const velha = caixa.querySelector("canvas, .sem")
    if (!c || !velha) return
    const copia = document.createElement("canvas")
    copia.width = c.width
    copia.height = c.height
    copia.getContext("2d").drawImage(c, 0, 0)
    velha.replaceWith(copia)
  })
  return caixa
}
export const MAPA_NITIDO = { altura: 384 }
