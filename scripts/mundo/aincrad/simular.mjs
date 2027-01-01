// How hard a floor is: thousands of whole floors (the guards, a rest, the boss) by hands of every kind.
//   node scripts/mundo/aincrad/simular.mjs [fights each]
import { agir, criarLuta, inimigoAge, opcoes, proximoGolpe } from "./regras.js"
import { MAOS, decidir, mao } from "./jogador.js"
const N = Number(process.argv[2] ?? 3000)
const sorteDe = (k) => () => { k = (k + 0x6d2b79f5) | 0; let t = Math.imul(k ^ (k >>> 15), 1 | k); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
function lutar(c, m) {
  const s = criarLuta(c); let n = 0
  while (!s.fim && n++ < 400) {
    if (s.vez.lado === "grupo") { const d = decidir(s), op = opcoes(s).find((o) => o.acao === d.acao); agir(s, { ...d, tempos: Array.from({ length: op.golpes }, m) }) }
    else inimigoAge(s, Array.from({ length: proximoGolpe(s).batidas }, m))
  }
  return s
}
export const descanso = (s) => s.grupo.map((h) => Math.min(h.max, h.vida + Math.round(h.max * 0.5)))
for (const grupo of [["punho", "arremesso", "torcida"], ["punho", "arremesso"], ["punho"], ["arremesso"], ["torcida"]]) for (const q of Object.keys(MAOS)) {
  let g = 0, f = 0, tg = 0, tf = 0, sobra = 0
  for (let k = 1; k <= N; k++) {
    const m = mao(q, sorteDe(k * 7919)), a = lutar({ semente: k, grupo, onda: "guarda" }, m)
    if (a.fim !== "venceu") continue
    g++; tg += a.turno
    const b = lutar({ semente: k + 1e6, grupo, onda: "chefe", vidas: descanso(a) }, m)
    if (b.fim === "venceu") { f++; tf += b.turno; sobra += b.grupo.reduce((t, h) => t + h.vida / h.max, 0) / grupo.length }
  }
  console.log(grupo.join("+").padEnd(26), q.padEnd(12), `guardas ${((g / N) * 100).toFixed(0)}% em ${(tg / g).toFixed(1)} turnos · andar ${((f / N) * 100).toFixed(0)}% · chefe em ${(tf / (f || 1)).toFixed(1)} turnos · vida que sobra ${((sobra / (f || 1)) * 100).toFixed(0)}%`)
}
