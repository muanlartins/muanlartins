// People for trying the games alone: they join the local room (servidor.mjs) under real viewers' logins and play.
//   node infra/sala/local/robos.mjs [how many] [--sala ws://localhost:8134] [--certeza 0.55]
//   With no game on they vote for the next one (--vota 0.8 of them, over --demora 30000 ms).
//   In Último de Pé one in eight is caught at each song, and as many break the biscuit (--cai 0.12).
//   In the bomb they fail one turn in five (--erra 0.2); in the drawing they scribble, and guess by the theme and the letters.
// In the dance the first of the two misses less (--mira 0.95,0.8). They don't know the answers: in a quiz each picks an option at random, in a number a guess up to 100.
import { readFileSync } from "node:fs"
import { duracaoDe, musicaDe, notasDe, SOBRA } from "../danca-notas.mjs"
import { jogar, lances } from "../damas-regras.mjs"
import { montar, serve, TIPOS } from "../maldade-regras.mjs"
import { TEMAS } from "../desenho-palavras.mjs"

const args = process.argv.slice(2)
const opt = (n, p) => (args.includes(n) ? args[args.indexOf(n) + 1] : p)
const url = opt("--sala", "ws://localhost:8134")
const quantos = Number(args[0]?.startsWith("--") ? 12 : (args[0] ?? 12))
const LOGINS = ["exp0nja", "leila_m_30", "o_jkxss", "mukkinhas", "neilahm", "duolinggoo", "hartzws", "lucca_3098", "lufe", "jpmartins_1", "camiscf", "tiago_dantty", "woody_fdp", "pao_919", "spike32001", "maxchadoz", "sr_su", "erikmd01", "ana", "bia", "caio", "duda", "edu", "fabi", "gui", "helo", "igor", "ju", "kaka", "lia"]
const mira = opt("--mira", "0.95,0.8").split(",").map(Number)
/** A dancer's whole song: each note tapped a little off, or missed, in batches as a phone sends them. */
function dancar(j, manda) {
  const musica = musicaDe(j.id)
  const notas = notasDe(musica)
  const zero = Date.now() + j.falta - SOBRA - duracaoDe(musica) * 1000
  const plano = notas.map(() => (Math.random() < mira[j.eu] ? [Math.round(acaso(-70, 70)), 0] : null))
  let mandadas = 0
  const volta = setInterval(() => {
    const t = (Date.now() - zero) / 1000
    const toques = {}
    let ate = mandadas
    for (let i = 0; i < notas.length && notas[i].t < t - 0.12; i++) {
      if (i >= mandadas && plano[i]) toques[i] = plano[i]
      if (plano[i] && notas[i].dur && t > notas[i].t + notas[i].dur && !plano[i][1]) toques[i] = [plano[i][0], (plano[i][1] = 1)]
      ate = Math.max(ate, i + 1)
    }
    manda({ toques, ate })
    mandadas = ate
    if (t > duracaoDe(musica) + 0.5) clearInterval(volta)
  }, 450)
}
const SILABAS = new Map(JSON.parse(readFileSync(new URL("../silabas.json", import.meta.url))).map(([s, , , ex]) => [s, ex]))
const nua = (t) => t.normalize("NFD").replace(/\p{M}/gu, "")
/** The bomb: a word typed letter by letter, now and then a wrong one first, or none at all. */
function falar(j, manda, digita) {
  if (Math.random() < Number(opt("--erra", 0.2))) return
  const certa = SILABAS.get(j.silaba.s)[Math.floor(acaso(0, 12))]
  let t = acaso(900, 2600)
  for (const [p, ok] of Math.random() < 0.25 ? [["bla" + j.silaba.s, 0], [certa, 1]] : [[certa, 1]]) {
    for (let i = 1; i <= p.length; i++) digita(p.slice(0, i), (t += acaso(70, 190)))
    manda({ valor: p }, (t += 200))
    if (!ok) t += 500
  }
}
/** The drawing: a face, a house and a sun, wherever and in whatever colour. */
function rabiscar(traco) {
  let i = 0
  let t = 1200
  let n = 0
  const linha = (c, e, pts) => {
    for (let k = 0; k < pts.length; k += 6) traco({ i: i++, n, c, e, p: pts.slice(k, k + 6).flat().map(Math.round) }, (t += 160))
    n++
  }
  const roda = (x, y, r, a = 0, b = 6.4) => Array.from({ length: 28 }, (_, k) => [x + r * Math.cos(a + ((b - a) * k) / 27), y + r * Math.sin(a + ((b - a) * k) / 27)])
  const x = acaso(280, 420)
  linha(0, 2, roda(x, 400, 190))
  traco({ i: i++, b: [Math.round(x), 520], c: 5 }, (t += 300))
  linha(0, 3, roda(x - 70, 350, 8))
  linha(0, 3, roda(x + 70, 350, 8))
  linha(3, 2, roda(x, 420, 95, 0.3, 2.84))
  linha(11, 2, [[640, 680], [640, 430], [780, 300], [920, 430], [920, 680], [640, 680]].flatMap(([a, b], k, l) => (k ? Array.from({ length: 6 }, (_, q) => [l[k - 1][0] + ((a - l[k - 1][0]) * (q + 1)) / 6, l[k - 1][1] + ((b - l[k - 1][1]) * (q + 1)) / 6]) : [[a, b]])))
  traco({ i: i++, b: [780, 550], c: 8 }, (t += 300))
  linha(4, 2, roda(880, 110, 60))
  for (let k = 0; k < 8; k++) linha(4, 1, [[880 + 80 * Math.cos(k * 0.785), 110 + 80 * Math.sin(k * 0.785)], [880 + 105 * Math.cos(k * 0.785), 110 + 105 * Math.sin(k * 0.785)]])
}
/** The batatinha: a walk in two or three goes, letting go before the last syllable, or now and then too late. */
function correr(j, manda, passo) {
  const { dura } = j.canto
  const cai = Math.random() < Number(opt("--cai", 0.12))
  let t = acaso(150, 700)
  let andou = 0
  const fim = cai ? dura + acaso(450, 1100) : dura - acaso(60, 900)
  while (t < fim - 100) {
    const solta = Math.min(fim, t + acaso(900, 2600))
    passo(true, t)
    for (let u = t + 400; u < solta; u += 400) manda({ andou: Math.round(andou + u - t) }, u)
    const ate = Math.min(solta, dura + 400)
    andou += Math.max(0, ate - t)
    passo(false, solta)
    manda({ andou: Math.round(andou), quando: Math.round(ate), ...(solta > dura + 400 && { mexeu: true }) }, solta)
    t = solta + acaso(150, 500)
  }
}
/** The biscuit: round the line at their own pace, a crack now and then; some break it. */
function recortar(manda, passo) {
  const dura = acaso(16_000, 38_000)
  const comeco = Math.random()
  const quebra = Math.random() < Number(opt("--cai", 0.12)) * 2 ? acaso(0.25, 0.9) : 2
  const racha = Math.random() < 0.6 ? acaso(0.1, 0.9) : 2
  for (let t = 1500; t < dura; t += 450) {
    const k = (t - 1500) / (dura - 1500)
    if (k >= quebra) return manda({ corte: k, trincas: 3, quebrou: true }, t)
    passo({ anda: true, onde: (comeco + k) % 1, corte: k }, t)
    if (k >= racha && k < racha + 450 / dura) manda({ corte: k, trincas: 1 }, t)
  }
  manda({ corte: 1, trincas: racha < 1 ? 1 : 0 }, dura)
}
/** STOP: something with the letter in each, a wrong one or an empty one now and then. */
const CHUTES = { A: "abacaxi amora ana alemanha azul anta", B: "banana bola bia brasil branco boi", C: "caju casa caio canada cinza cobra", D: "damasco dado duda dinamarca dourado dragao", E: "ervilha escada edu espanha esmeralda ema", F: "figo faca fabi franca fucsia foca", G: "goiaba garfo gui grecia grafite gato", I: "inhame ima igor italia indigo iguana", J: "jaca jarra ju japao jade jacare", L: "laranja lapis lia libano lilas leao", M: "manga mesa maria mexico marrom macaco", N: "nectarina navio neila noruega nude naja", O: "oliva oculos otto oma ocre ovelha", P: "pera panela paulo portugal preto pato", R: "roma rede rui russia rosa rato", S: "siriguela sofa sara suecia salmao sapo", T: "tangerina tapete tales turquia turquesa tatu", V: "vagem vaso vera venezuela verde vaca" }
function escrever(j, manda) {
  const l = CHUTES[j.letra].split(" ")
  const todas = Math.random() < 0.5
  const respostas = j.categorias.map(() => (Math.random() < (todas ? 1 : 0.8) ? l[Math.floor(Math.random() * l.length)] : Math.random() < 0.3 ? "xis" : ""))
  let t = acaso(1500, 4000)
  respostas.forEach((_, i) => manda({ respostas: respostas.map((r, k) => (k <= i ? r : "")) }, (t += acaso(1200, Number(opt("--ate", 7000))))))
  if (todas) manda({ respostas, stop: true }, t + 600)
}
/** Draughts: the move that leaves the other the least to take, any of them in a tie. */
function pensar(j) {
  const perde = (l) => Math.max(0, ...lances(jogar(j.casas, l).casas, 1 - j.eu).map((x) => x.presas.length))
  return lances(j.casas, j.eu).map((l) => [perde(l) + Math.random() * 0.5, l]).sort((a, b) => a[0] - b[0])[0][1]
}
const acaso = (a, b) => a + Math.random() * (b - a)
for (const login of LOGINS.slice(0, quantos)) {
  const s = new WebSocket(url)
  let feito = ""
  let lembra = [] // the bridge, as this one remembers it
  let agora = null
  let chutes = 0
  let onde = null // the runner on the track
  let lobby = null
  let votou = 0
  s.onopen = () => s.send(JSON.stringify({ t: "entrar", token: `local:${login}` }))
  s.onclose = () => console.log("saiu", login)
  s.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    const { t, jogo: j } = m
    if (t === "lobby") lobby = m
    if (t === "onde") onde = m.onde
    if (t === "jogo") agora = j
    if (lobby && lobby.vez !== votou && !agora && (votou = lobby.vez) && Math.random() < Number(opt("--vota", 0.8))) {
      const { vez, opcoes } = lobby
      // (the first two games are the favourites; a few change their minds)
      const voto = (ms) => setTimeout(() => !agora && s.send(JSON.stringify({ t: "voto", vez, jogo: opcoes[Math.floor(Math.random() ** 1.5 * opcoes.length)] })), ms)
      voto(acaso(1500, Number(opt("--demora", 30_000))))
      if (Math.random() < 0.2) voto(acaso(30_000, 50_000))
    }
    if (t !== "jogo") return
    if (!j) return clearInterval(chutes)
    const vez = `${j.id}:${j.rodada}:${j.fase}:${j.cat ?? ""}:${j.nome === "damas" && j.eu >= 0 ? j.n : ""}`
    if (vez === feito) return
    feito = vez
    const manda = (r, ms) => setTimeout(() => s.send(JSON.stringify({ t: "resposta", jogo: j.id, rodada: j.rodada, ...r })), ms)
    const depois = (m, ms) => setTimeout(() => agora?.rodada === j.rodada && s.send(JSON.stringify({ jogo: j.id, rodada: j.rodada, ...m })), ms)
    clearInterval(chutes)
    if (j.fase === "chamada" && (["bomba", "stop", "ultimodepe", "maldade"].includes(j.nome) || (j.nome === "desenho" && Math.random() < 0.6))) manda({ pronto: true }, acaso(300, 2500))
    if (j.nome === "bomba" && j.fase === "vez" && j.vez === j.eu) falar(j, (r, ms) => depois({ t: "resposta", ...r }, ms), (texto, ms) => depois({ t: "digita", texto }, ms))
    if (j.nome === "desenho" && j.fase === "palavra" && j.souArtista) manda({ valor: Math.floor(acaso(0, 3)) }, acaso(1500, 4000))
    if (j.nome === "desenho" && j.fase === "desenho" && j.souArtista) rabiscar((lote, ms) => depois({ t: "traco", lote }, ms))
    if (j.nome === "desenho" && j.fase === "desenho" && !j.souArtista && !j.acertaram.includes(login)) {
      const ditas = new Set()
      chutes = setInterval(() => {
        if (agora?.rodada !== j.rodada || agora.fase !== "desenho" || agora.acertaram.includes(login)) return clearInterval(chutes)
        if (Math.random() < 0.6) return
        const cabe = TEMAS[agora.tema].split(", ").filter((p) => p.length === agora.mascara.length && [...p].every((c, i) => agora.mascara[i] === "_" || agora.mascara[i] === c) && !ditas.has(p))
        const p = Math.random() < 0.35 && cabe.length ? cabe[Math.floor(acaso(0, cabe.length))] : ["uma casa?", "é um sol", "carinha feliz", "sei lá", "kkkk", "biscoito", "emoji"][Math.floor(acaso(0, 7))]
        ditas.add(p)
        s.send(JSON.stringify({ t: "resposta", jogo: j.id, rodada: j.rodada, valor: Math.random() < 0.15 ? `${nua(p)}s` : p, palpite: true }))
      }, 2200)
    }
    if (j.nome === "ultimodepe" && j.fase === "anda" && j.corrida[j.eu]?.fora === null && !j.corrida[j.eu].chegou) correr(j, (r, ms) => depois({ t: "resposta", ...r }, ms), (anda, ms) => depois({ t: "passo", anda }, ms))
    if (j.nome === "ultimodepe" && j.fase === "prova") lembra = []
    if (j.nome === "ultimodepe" && j.luzes) lembra = j.luzes.certo.map((l) => (Math.random() < 0.78 ? l : 1 - l))
    if (j.nome === "ultimodepe" && j.fase === "recorta" && j.corrida[j.eu]?.fora === null) recortar((r, ms) => depois({ t: "resposta", ...r }, ms), (r, ms) => depois({ t: "passo", ...r }, ms))
    if (j.nome === "ultimodepe" && j.fase === "vez" && (j.vez === login || (j.corrida[j.eu]?.fora !== null && Math.random() < 0.7))) depois({ t: "resposta", lado: lembra[j.ponte.feitas.length] ?? (Math.random() < 0.5 ? 0 : 1) }, j.vez === login ? acaso(2500, 7000) : acaso(700, 2400))
    if (j.nome === "stop" && j.fase === "escrevendo" && j.jogo) escrever(j, (r, ms) => depois({ t: "resposta", ...r }, ms))
    if (j.nome === "stop" && j.fase === "correcao") for (const x of j.itens) if (!x.donos.includes(login) && Math.random() < (x.texto.length % 3 ? 0.1 : 0.7)) manda({ cat: j.cat, contra: x.chave, sim: true }, acaso(1000, 9000))
    if (j.nome === "maldade" && j.fase === "armando")
      for (let n = j.faltam[login] ?? 0; n > 0; n--) {
        const tipo = Object.keys(TIPOS)[Math.floor(acaso(0, 6))]
        const livres = montar(j.roteiro).lugares.filter((l) => serve(l, tipo) && !j.armadilhas.some((a) => a.lugar === l.id))
        if (livres.length) depois({ t: "resposta", lugar: livres[Math.floor(acaso(0, livres.length))].id, tipo, lado: Math.random() < 0.5 ? 1 : -1 }, acaso(2000, 16_000))
      }
    if (j.nome === "maldade" && j.fase === "correndo" && !j.corro) chutes = setInterval(() => (agora?.fase === "correndo" && agora.rodada === j.rodada ? onde && s.send(JSON.stringify({ t: "tomate", jogo: j.id, rodada: j.rodada, x: onde[0] + acaso(-1, 4) })) : clearInterval(chutes)), acaso(25_000, 50_000))
    if (j.nome === "quiz" && j.fase === "escolha") {
      const ms = acaso(1200, Number(opt("--ate", 7000)))
      manda({ valor: j.pergunta.tipo === "numero" ? Math.round(acaso(1, 100)) : Math.floor(acaso(0, j.pergunta.opcoes.length)), tempo: ms }, ms)
    }
    if (j.nome === "danca" && j.fase === "chamada" && j.eu >= 0) manda({ pronto: true }, acaso(800, 3000))
    if (j.nome === "danca" && j.fase === "tocando") j.eu >= 0 ? dancar(j, (r) => manda(r, 0)) : manda({ valor: Math.random() < 0.5 ? 0 : 1 }, acaso(4000, 40000))
    if (j.nome === "jokenpo" && j.fase === "escolha" && j.eu >= 0) manda({ valor: ["pedra", "papel", "tesoura"][Math.floor(acaso(0, 3))] }, acaso(600, 4000))
    if (j.nome === "damas" && j.fase === "chamada") manda(j.eu >= 0 ? { pronto: true } : { valor: Math.random() < 0.5 ? 0 : 1 }, acaso(800, 9000))
    if (j.nome === "damas" && j.fase === "vez" && j.vez === j.eu) manda({ ...pensar(j), n: j.n }, (j.n ? 0 : 5000) + acaso(...opt("--pensa", "1800,6000").split(",").map(Number)))
    if (j.nome === "faroeste" && j.fase === "sinal" && j.eu >= 0) { const ms = acaso(220, 600); manda({ tempo: ms }, ms) }
  }
}
