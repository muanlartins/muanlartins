// The Ringue's support (public/stream/ringue/apoio.js): who a chat line cheers for, and what it weighs.
import { test } from "node:test"
import assert from "node:assert/strict"
import { criarApoio, criarBarulho, estiloDaMensagem, ladoDaMensagem, ESPERA } from "../public/stream/ringue/apoio.js"
import { chances, ESTILOS } from "../public/stream/ringue/luta.js"

const L = { a: "duolinggoo", b: "exp0nja" }

test("a mensagem diz o lado", () => {
  for (const t of ["!vermelho", "!VERMELHO vai", "!torco vermelho", "!torço pro duolinggoo", "!torco @Duolinggoo", "!torco duo"]) assert.equal(ladoDaMensagem(t, L), "a", t)
  for (const t of ["!azul", "!torco azul", "!torço pelo Exp0nja", "!apoio exp0nja"]) assert.equal(ladoDaMensagem(t, L), "b", t)
  for (const t of ["azul", "!torco", "!torco ninguem", "!torco ex", "!azulado", "vai !azul", ""]) assert.equal(ladoDaMensagem(t, L), null, t)
  assert.equal(ladoDaMensagem("!torco luca", { a: "lucas1", b: "lucas2" }), null) // both start so: nobody's
  assert.equal(ladoDaMensagem("!torco para", { a: "paraiso", b: "exp0nja" }), "a")
})

test("uma torcida por pessoa, que troca de lado", () => {
  const x = criarApoio({ lutadores: L })
  assert.equal(x.torcer("neilahm", "a", { em: 0 }).novo, true)
  assert.equal(x.torcer("neilahm", "b", { em: 1 }).mudou, true)
  assert.deepEqual(x.total().gente, { a: 0, b: 1 })
  assert.equal(x.total().a, 0)
})

test("repetir soma até dobrar, sem valer a pena inundar o chat", () => {
  const x = criarApoio({ lutadores: L })
  x.torcer("neilahm", "a", { em: 0 })
  const um = x.total().a
  assert.equal(x.torcer("neilahm", "a", { em: ESPERA - 1 }).conta, false)
  for (let i = 1; i < 60; i++) x.torcer("neilahm", "a", { em: i * ESPERA })
  assert.equal(x.total().a, um * 2)
})

test("o Σ pesa aos poucos, e quem luta não torce", () => {
  const x = criarApoio({ lutadores: L })
  assert.equal(x.torcer("exp0nja", "b").conta, false)
  x.torcer("novato", "a")
  x.torcer("veterana", "b")
  x.sigma("veterana", 5000)
  const t = x.total()
  assert.ok(t.b > t.a && t.b < t.a * 12)
  const c = chances(t)
  assert.ok(c.b <= 0.7 && c.a >= 0.3)
})

test("volta do que ficou guardado", () => {
  const x = criarApoio({ lutadores: L })
  x.torcer("neilahm", "a", { em: 5 })
  const y = criarApoio({ lutadores: L, gente: JSON.parse(JSON.stringify(x.guardar())) })
  assert.deepEqual(y.total(), x.total())
})

test("depois do primeiro gongo ninguém troca de lado, mas quem chega ainda escolhe", () => {
  const x = criarApoio({ lutadores: L })
  x.torcer("neilahm", "a", { em: 0 })
  x.fecharLados()
  assert.equal(x.torcer("neilahm", "b", { em: ESPERA * 2 }).conta, false)
  assert.deepEqual(x.total().gente, { a: 1, b: 0 })
  assert.equal(x.torcer("neilahm", "a", { em: ESPERA * 2 }).conta, true)
  assert.equal(x.torcer("chegou_agora", "b").novo, true)
})

test("o barulho do round: gritar mais ganha, e torcida pequena também pode ganhar", () => {
  const b = criarBarulho()
  assert.equal(b.total().lider, null)
  for (const p of ["p1", "p2", "p3", "p4"]) b.gritar(p, "a")
  assert.equal(b.total({ a: 4, b: 1 }).lider, "a")
  for (let i = 0; i < 6; i++) b.gritar("sozinho", "b")
  assert.equal(b.total({ a: 4, b: 1 }).lider, "b")
  b.zerar()
  assert.equal(b.total().a, 0)
})

test("o lutador escolhe o estilo pelo chat", () => {
  assert.equal(estiloDaMensagem("!estilo Pegador", ESTILOS), "pegador")
  assert.equal(estiloDaMensagem("!estilo técnico", ESTILOS), "tecnico")
  assert.equal(estiloDaMensagem("!estilo malandragem", ESTILOS), "malandro")
  for (const t of ["!estilo", "!estilo x", "estilo pegador", "!estilo nada"]) assert.equal(estiloDaMensagem(t, ESTILOS), null, t)
})
