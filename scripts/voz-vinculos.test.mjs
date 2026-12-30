import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { criarMedidor } from "./voz/medidor.mjs"
import { gravarVinculo, lerRecentes, limparLogin } from "./voz/vinculos.mjs"

const pasta = () => mkdtempSync(join(tmpdir(), "voz-"))
const ID = "890084205676089374"

test("um login digitado de qualquer jeito vira o login", () => {
  assert.equal(limparLogin(" @Leila_M_30 "), "leila_m_30")
  assert.equal(limparLogin("https://www.twitch.tv/Fulano?x=1"), "fulano")
  for (const ruim of ["", "a", "nome com espaço", "ção", null]) assert.equal(limparLogin(ruim), null)
})

test("gravar e tirar um vínculo mantém os outros e as notas", () => {
  const arquivo = join(pasta(), "v.json")
  writeFileSync(arquivo, JSON.stringify({ _sobre: "nota", 1: "outro" }))
  assert.deepEqual(gravarVinculo(arquivo, ID, "tales"), { 1: "outro", [ID]: "tales" })
  assert.equal(JSON.parse(readFileSync(arquivo, "utf8"))._sobre, "nota")
  assert.deepEqual(gravarVinculo(arquivo, ID, null), { 1: "outro" })
})

test("sem arquivo ele nasce; quebrado, não é sobrescrito", () => {
  const arquivo = join(pasta(), "v.json")
  assert.deepEqual(gravarVinculo(arquivo, ID, "tales"), { [ID]: "tales" })
  writeFileSync(arquivo, "{ quebrado")
  assert.throws(() => gravarVinculo(arquivo, ID, "tales"))
  assert.equal(readFileSync(arquivo, "utf8"), "{ quebrado")
})

test("os recentes saem das entradas na call, com o último nome", () => {
  const p = pasta()
  const linha = (o) => JSON.stringify(o) + "\n"
  writeFileSync(join(p, "2026-09-01.jsonl"), linha({ em: "2026-09-01T20:00:00Z", id: "111111111111111111", nome: "Velho", entrou: "Resenha" }))
  writeFileSync(join(p, "2026-12-28.jsonl"), linha({ em: "2026-12-28T20:00:00Z", id: ID, nome: "Antes", entrou: "Resenha" }) + linha({ id: ID, saiu: true }))
  writeFileSync(join(p, "2026-12-29.jsonl"), linha({ em: "2026-12-29T20:00:00Z", id: ID, nome: "Tales", entrou: "Resenha" }) + "{ cortad")
  assert.deepEqual([...lerRecentes(p, 60, Date.parse("2026-12-29T23:00:00Z")).values()], [{ id: ID, nome: "Tales", visto: "2026-12-29T20:00:00Z" }])
})

test("o medidor compara cada voz com a mediana das outras e ignora as pausas", () => {
  const m = criarMedidor()
  const fala = (id, db, n = 200) => { for (let i = 0; i < n; i++) m.ouvir(id, db) }
  fala("a", -20); fala("b", -30); fala("c", -24); fala("d", -10, 20)
  fala("b", -80, 5000)
  const ids = ["a", "b", "c", "d"]
  assert.deepEqual(m.de("b", ids), { db: -30, diferenca: -8 })
  assert.deepEqual(m.de("a", ids), { db: -20, diferenca: 7 })
  assert.deepEqual(m.de("d", ids), { db: null, diferenca: null })
  assert.deepEqual(m.de("a", ["a"]), { db: -20, diferenca: null })
})
