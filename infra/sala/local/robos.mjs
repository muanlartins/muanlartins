// People for trying the games alone: they join the local room (servidor.mjs) under real viewers' logins and play.
//   node infra/sala/local/robos.mjs [how many] [--sala ws://localhost:8134] [--certeza 0.55]
// In the dance the first of the two misses less (--mira 0.95,0.8). They don't know the answers: in a quiz each picks an option at random, in a number a guess up to 100.
import { duracaoDe, musicaDe, notasDe, SOBRA } from "../danca-notas.mjs"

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
const acaso = (a, b) => a + Math.random() * (b - a)
for (const login of LOGINS.slice(0, quantos)) {
  const s = new WebSocket(url)
  let feito = ""
  s.onopen = () => s.send(JSON.stringify({ t: "entrar", token: `local:${login}` }))
  s.onclose = () => console.log("saiu", login)
  s.onmessage = ({ data }) => {
    const { t, jogo: j } = JSON.parse(data)
    if (t !== "jogo" || !j) return
    const vez = `${j.id}:${j.rodada}:${j.fase}`
    if (vez === feito) return
    feito = vez
    const manda = (r, ms) => setTimeout(() => s.send(JSON.stringify({ t: "resposta", jogo: j.id, rodada: j.rodada, ...r })), ms)
    if (j.nome === "quiz" && j.fase === "escolha") {
      const ms = acaso(1200, Number(opt("--ate", 7000)))
      manda({ valor: j.pergunta.tipo === "numero" ? Math.round(acaso(1, 100)) : Math.floor(acaso(0, j.pergunta.opcoes.length)), tempo: ms }, ms)
    }
    if (j.nome === "danca" && j.fase === "chamada" && j.eu >= 0) manda({ pronto: true }, acaso(800, 3000))
    if (j.nome === "danca" && j.fase === "tocando") j.eu >= 0 ? dancar(j, (r) => manda(r, 0)) : manda({ valor: Math.random() < 0.5 ? 0 : 1 }, acaso(4000, 40000))
    if (j.nome === "jokenpo" && j.fase === "escolha" && j.eu >= 0) manda({ valor: ["pedra", "papel", "tesoura"][Math.floor(acaso(0, 3))] }, acaso(600, 4000))
    if (j.nome === "faroeste" && j.fase === "sinal" && j.eu >= 0) { const ms = acaso(220, 600); manda({ tempo: ms }, ms) }
  }
}
