// node --test scripts/festa-presentes.test.mjs: the birthday gifts' luck (public/stream/festa/sorteio.js).
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { RARIDADES, ITENS, RECADO_MAX, sortear, ordemDeAbrir, duracoes, limparRecado } from "../public/stream/festa/sorteio.js"
import { PRESENTES } from "../public/stream/festa/textos.js"

function dado(semente) {
  let s = semente
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

test("every item and rarity has its name and its piece in Blender", () => {
  const py = readFileSync(new URL("../scripts/festa/blender/lembrancas.py", import.meta.url), "utf8")
  for (const id of Object.keys(ITENS)) {
    assert.ok(PRESENTES.itens[id], id)
    assert.match(py, new RegExp(`def i_${id}\\(`))
  }
  for (const r of RARIDADES) assert.ok(PRESENTES.raridades[r.id], r.id)
  assert.equal(RARIDADES.reduce((a, r) => a + r.peso, 0), 100)
})

test("the rarities come out as often as they weigh", () => {
  const sorte = dado(7), n = 20000, c = RARIDADES.map(() => 0)
  for (let i = 0; i < n; i++) c[ITENS[sortear([], { sorte })]]++
  RARIDADES.forEach((r, i) => assert.ok(Math.abs(c[i] / n - r.peso / 100) < 0.015, `${r.id} ${c[i] / n}`))
})

test("an item repeats only once its rarity is used up, and the host's gift is never a poor one", () => {
  const sorte = dado(3), ja = []
  for (let i = 0; i < 40; i++) ja.push(sortear(ja, { sorte }))
  for (let r = 0; r < RARIDADES.length; r++) {
    const vezes = Object.keys(ITENS).filter((id) => ITENS[id] === r).map((id) => ja.filter((j) => j === id).length)
    assert.ok(Math.max(...vezes) - Math.min(...vezes) <= 1)
  }
  for (let i = 0; i < 500; i++) assert.ok(ITENS[sortear([], { minimo: 3, sorte })] >= 3)
})

test("the best one is opened last, nobody's is lost, and forty fit in about two minutes", () => {
  const sorte = dado(11)
  for (let v = 0; v < 50; v++) {
    const ps = Array.from({ length: 40 }, (_, i) => ({ login: `p${i}`, item: sortear([], { sorte }) }))
    const o = ordemDeAbrir(ps, sorte)
    assert.deepEqual(new Set(o), new Set(ps))
    assert.equal(ITENS[o.at(-1).item], Math.max(...ps.map((p) => ITENS[p.item])))
    assert.ok(duracoes(o).reduce((a, b) => a + b, 0) < 135)
  }
  assert.deepEqual(ordemDeAbrir([]), [])
})

test("a card keeps the words and loses the links", () => {
  assert.equal(limparRecado("  parabéns   mano!!  "), "parabéns mano!!")
  assert.equal(limparRecado("olha https://x.co/abc isso"), "olha isso")
  assert.equal(limparRecado("entra em discord.gg/abc agora"), "entra em agora")
  assert.equal(limparRecado("valeu.demais, tmj"), "valeu.demais, tmj")
  assert.equal(limparRecado("a\u202Eb\u200B"), "a b")
  assert.ok([...limparRecado("á".repeat(300))].length <= RECADO_MAX)
  assert.equal(limparRecado(undefined), "")
})

test("the names on the photo cover no face and each other never, a full house included", async () => {
  const { colocarNomes } = await import("../public/stream/festa/foto.js")
  const toca = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 1
  const rostos = Array.from({ length: 24 }, (_, i) => ({ nome: `p${i}`, x: 130 + (i % 8) * 190 + (Math.floor(i / 8) % 2) * 60, y: 330 + Math.floor(i / 8) * 130, r: 34 + Math.floor(i / 8) * 4, w: 120, h: 32 }))
  const postos = colocarNomes(rostos, { W: 1600, H: 900 })
  const tags = postos.map((p) => ({ x: p.tx, y: p.ty, w: p.w, h: p.h }))
  tags.forEach((a, i) => tags.forEach((b, k) => k > i && assert.ok(!toca(a, b), `${i} over ${k}`)))
  tags.forEach((a, i) => rostos.forEach((f) => assert.ok(!toca(a, { x: f.x, y: f.y, w: f.r, h: f.r }), `tag ${i} on ${f.nome}`)))
  for (const a of tags) assert.ok(a.x - a.w / 2 >= 0 && a.x + a.w / 2 <= 1600 && a.y + a.h / 2 <= 900)
})
