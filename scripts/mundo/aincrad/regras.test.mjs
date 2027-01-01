import assert from "node:assert/strict"
import test from "node:test"
import { IMPULSO_MAX, agir, criarLuta, inimigoAge, opcoes, proximoGolpe, repetir } from "./regras.js"
import { decidir, mao } from "./jogador.js"

const sorteDe = (k) => () => (k = (k * 16807) % 2147483647) / 2147483647
function lutar(c, qual, k) {
  const s = criarLuta(c), m = mao(qual, sorteDe(k)), entradas = []
  while (!s.fim && entradas.length < 400) {
    if (s.vez.lado === "grupo") { const d = decidir(s), x = { ...d, tempos: Array.from({ length: opcoes(s).find((o) => o.acao === d.acao).golpes }, m) }; entradas.push(x); agir(s, x) }
    else { const x = { defesa: Array.from({ length: proximoGolpe(s).batidas }, m) }; entradas.push(x); inimigoAge(s, x.defesa) }
    assert.ok(s.impulso >= 0 && s.impulso <= IMPULSO_MAX)
    for (const x of [...s.grupo, ...s.inimigos]) assert.ok(x.vida >= 0 && x.vida <= x.max && Number.isInteger(x.vida))
  }
  return [s, entradas]
}
test("the same seed and inputs give the same fight, and every fight ends", () => {
  for (let k = 1; k < 300; k++) for (const onda of ["guarda", "chefe"]) {
    const c = { semente: k, onda, grupo: [["punho", "arremesso", "torcida"], ["torcida"], ["arremesso", "punho"]][k % 3] }
    const [s, e] = lutar(c, ["iniciante", "medio", "bom", "semReflexo"][k % 4], k)
    assert.ok(s.fim); assert.deepEqual(repetir(c, JSON.parse(JSON.stringify(e))), s)
  }
})
test("what a player sends is checked", () => {
  const s = criarLuta({ semente: 3 })
  assert.throws(() => agir(s, { acao: "especial", alvo: 0, tempos: [2] })) // not enough boost
  assert.throws(() => agir(s, { acao: "voar" })); assert.throws(() => agir(s, { acao: "atacar", alvo: 9 })); assert.throws(() => inimigoAge(s, []))
  assert.throws(() => criarLuta({ grupo: ["constructor"] })); assert.throws(() => criarLuta({ grupo: [] }))
  const a = criarLuta({ semente: 3 }), b = criarLuta({ semente: 3 })
  agir(a, { acao: "atacar", alvo: 0, tempos: [99, "x"] }); agir(b, { acao: "atacar", alvo: 0, tempos: [0, 0] }) // nonsense counts as a miss
  assert.deepEqual(a, b)
  assert.throws(() => repetir({ semente: 1 }, [{ defesa: [2] }]))
})
test("breaking its posture takes the big blow away", () => {
  const s = criarLuta({ semente: 5, grupo: ["punho"], onda: "chefe", impulso: 6 }); let quebrou = null
  while (!s.fim && !quebrou) { if (s.vez.lado === "grupo") quebrou = agir(s, { acao: s.impulso >= 2 ? "habilidade" : "atacar", alvo: 0, tempos: [2, 2, 2, 2] }).find((e) => e.e === "quebrou"); else inimigoAge(s, [2, 2, 2]) }
  assert.ok(quebrou); assert.equal(s.inimigos[0].plano.golpe, "tonto"); assert.equal(proximoGolpe(s).batidas, 0)
  inimigoAge(s, []); assert.equal(s.inimigos[0].postura, s.inimigos[0].posturaMax)
})
test("a perfect guard lets a little through, far less than a good one, and gives boost", () => {
  const s = criarLuta({ semente: 9 }); for (const h of s.grupo) { void h; agir(s, { acao: "defender" }) }
  const antes = s.grupo.map((h) => h.vida), i = s.impulso
  const igual = structuredClone(s), perdeu = (x) => antes.reduce((t, v, j) => t + v - x.grupo[j].vida, 0)
  inimigoAge(s, [2, 2]); inimigoAge(igual, [1, 1]); assert.ok(perdeu(s) > 0 && perdeu(s) <= perdeu(igual) / 2); assert.ok(s.impulso > i)
})
