import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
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
