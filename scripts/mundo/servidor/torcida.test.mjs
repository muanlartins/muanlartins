// The live's crowd in the world. node --test scripts/mundo/servidor/torcida.test.mjs
import assert from "node:assert/strict"
import { test } from "node:test"
import { Registro } from "./disco.mjs"
import { ASSENTOS, LUGARES } from "./lugares.js"
import { Mundo } from "./mundo.mjs"
import { criarPerfis } from "./perfis.mjs"
import { escreverMover } from "./protocolo.js"
import { ordemDe } from "./torcida.mjs"
import { VALE, comandoDe } from "./torcida.js"

const armar = (o = {}) => {
  const q = { t: 1e6 }, registro = new Registro(null)
  const m = new Mundo({ registro, agora: () => q.t, ...o })
  const entra = (nome, conta = `dev:${nome}`, lugar) => { const r = [], con = { r, fechou: null, texto: (l) => r.push(...l), binario() {}, fechar(c) { con.fechou = c }, congestionada: () => false }; con.p = m.entrar(con, nome && { conta, nome, visual: `KP:${nome}`, sigma: 10 }, lugar); return con }
  const ouve = (d) => m.torcida.ouvir({ lugar: "cinema", ...d }), L = (...n) => n.map((login) => ({ login })), passa = (ms) => { q.t += ms; m.passo() }
  const sentado = (nome) => [...m.membros.values()].find((p) => p.nome === nome)?.assento ?? null
  return { m, q, registro, entra, ouve, L, passa, sentado, figura: (n) => m.torcida.figuras.get(n), de: (c, t) => c.r.filter((e) => e.t === t) }
}
const CINEMA = ordemDe("cinema")

test("a chat command is known by its name, accents and nicknames and all", () => {
  assert.deepEqual(comandoDe("!Dança agora"), { acao: "danca", resto: "agora" }); assert.equal(comandoDe("!breja").acao, "cerveja")
  for (const t of ["!constructor", "!sigma", "danca", "!", "! danca", ""]) assert.equal(comandoDe(t), null, t)
})
test("the seats fill from the row by the screen, from its middle out", () => {
  assert.equal(CINEMA.length, 24); assert.equal(new Set(CINEMA).size, 24)
  const z = CINEMA.map((a) => ASSENTOS[a].z); assert.deepEqual(z, [...z].sort((a, b) => a - b))
  const x = (k) => Math.abs(ASSENTOS[CINEMA[k]].x - LUGARES.cinema.x); assert.ok(x(0) < x(5))
})
test("whoever is in the chat is in the place, once, and everybody sees them", () => {
  const { m, entra, ouve, L, passa, sentado, de } = armar(), v = entra(null, null, "cinema"); passa(100)
  assert.equal(ouve({ pessoas: L("bia", "caju", "Bia", "nome inválido", "") }), true); passa(100)
  assert.deepEqual(de(v, "entrou").map((e) => e.p.nome), ["bia", "caju"]); assert.equal(de(v, "entrou")[0].p.a, CINEMA[0]); assert.equal(de(v, "entrou")[0].p.visual, "KP:bia")
  ouve({ pessoas: L("bia", "caju") }); passa(100); assert.equal(de(v, "entrou").length, 2)
  const depois = entra("ana"); passa(100); assert.deepEqual(de(depois, "sala")[0].pessoas.map((p) => p.a), [CINEMA[0], CINEMA[1]])
  assert.equal(m.quantos(), 1); assert.notEqual(sentado("bia"), null)
  for (const d of [null, 3, {}, { lugar: "praca" }, { lugar: "constructor" }]) assert.equal(m.torcida.ouvir(d), false)
})
test("nothing is kept of whoever never came in", () => {
  const { m, ouve, L, passa } = armar(); ouve({ pessoas: L("bia") }); passa(100); m.salvar(); m.faxina()
  assert.equal(m.contas.quantas(), 0)
})
test("with the place full, who talks gets the seat of whoever has been quiet the longest", () => {
  const { m, q, ouve, L, passa, sentado } = armar(), muitos = Array.from({ length: 30 }, (_, i) => `p${i}`)
  ouve({ pessoas: L(...muitos) }); assert.equal(m.torcida.figuras.size, 24); assert.equal(sentado("p29"), null)
  q.t += 1000; ouve({ falas: [{ login: "p29", texto: "oi" }] }); assert.notEqual(sentado("p29"), null); assert.equal(m.torcida.figuras.size, 24)
  passa(100); ouve({ pessoas: L(...muitos) }); assert.notEqual(sentado("p29"), null) // and keeps it
})
test("a line is heard once, by who is near, without what would break the page", () => {
  const { entra, ouve, L, passa, de } = armar(), v = entra(null, null, "cinema"), longe = entra(null, null, "festa"); passa(100)
  ouve({ pessoas: L("bia"), falas: [{ login: "bia", id: "55", texto: "  oi\u202e\u0000 gente ", m: "m1", emotes: "25:0-4" }, { login: "caju", texto: "x".repeat(900), emotes: "<b>" }, { login: "caju" }] }); passa(100)
  const f = de(v, "fala"); assert.equal(f.length, 2); assert.equal(f[0].x, "  oi   gente"); assert.equal(f[0].e, "25:0-4"); assert.equal(f[1].x.length, 200); assert.equal(f[1].e, undefined)
  assert.equal(de(longe, "fala").length, 0)
})
test("commands move them, not too often, and a treat goes to somebody else", () => {
  const { q, entra, ouve, L, passa, de, figura } = armar(), v = entra(null, null, "cinema"); passa(100)
  const diz = (login, texto) => { ouve({ falas: [{ login, texto }] }); passa(100) }
  ouve({ pessoas: L("bia", "caju") }); diz("bia", "!danca"); diz("bia", "!pula"); assert.deepEqual(de(v, "faz").map((e) => e.a), ["danca"])
  q.t += 9000; diz("bia", "!pula"); diz("bia", "!pipoca @Caju"); assert.deepEqual(de(v, "faz").slice(1).map((e) => [e.a, e.i]), [["pula", figura("bia").i], ["pipoca", figura("caju").i]])
  diz("bia", "!ola"); diz("caju", "!olá"); assert.equal(de(v, "ola").length, 1); assert.equal(de(v, "fala").length, 0)
  diz("caju", "!pipoca @ninguem"); diz("caju", "!sigma"); assert.equal(de(v, "faz").length, 3)
})
test("coming in takes one's own character over, and leaving gives it back to the live", () => {
  const { m, entra, ouve, L, passa, sentado, figura, de } = armar(); entra("bia", "tw:55"); m.sair(m.porConta.get("tw:55")); ouve({ pessoas: [{ login: "bia", id: "55" }, ...L("caju")] })
  const a = sentado("bia"), v = entra(null, null, "cinema"), b = entra("bia", "tw:55"); passa(100)
  assert.equal(figura("bia"), undefined); assert.equal(b.p.assento, a); assert.equal(de(b, "sala")[0].a, a)
  assert.equal([...m.membros.values()].filter((p) => p.nome === "bia").length, 1)
  ouve({ pessoas: [{ login: "bia", id: "55" }, ...L("caju")] }); assert.equal(figura("bia"), undefined)
  m.pedir(b.p, { t: "levantar" }); m.pedir(b.p, { t: "ir", lugar: "festa" }); assert.equal(sentado("bia"), -1)
  ouve({ falas: [{ login: "bia", texto: "to na festa" }] }); passa(100); assert.equal(sentado("bia"), -1) // talking brings nobody back
  assert.equal(de(b, "fala").length, 1); assert.equal(de(v, "fala").length, 0)
  m.sair(b.p); assert.ok(figura("bia"))
})
test("who renamed is still one person", () => {
  const { m, entra, ouve, figura } = armar(); ouve({ pessoas: [{ login: "nova_bia", id: "55" }] }); assert.ok(figura("nova_bia"))
  entra("bia", "tw:55"); ouve({}); assert.equal(figura("nova_bia"), undefined); assert.equal(m.quantos(), 1)
})
test("letting go of the controls: to the live's place, obeying the chat, until one takes them back", () => {
  const { m, q, entra, ouve, L, passa, de } = armar(), b = entra("bia", "tw:55"); passa(100)
  const ultimo = (t) => de(b, t).at(-1)
  m.pedir(b.p, { t: "automatico", sim: true }); passa(100); assert.equal(ultimo("recusado").motivo, "live")
  ouve({ pessoas: [{ login: "bia", id: "55" }, ...L("caju")] }); m.pedir(b.p, { t: "automatico", sim: true }); passa(100)
  assert.equal(ultimo("automatico").sim, true); assert.equal(ultimo("sentou").levado, true); assert.equal(ASSENTOS[b.p.assento].lugar, "cinema")
  ouve({ falas: [{ login: "bia", texto: "!danca" }] }); passa(100); assert.equal(de(b, "faz").length, 1)
  m.torcida.ouvir({ lugar: "teatro" }); passa(100); assert.equal(ASSENTOS[b.p.assento].lugar, "teatro") // the live moved on, and so did they
  q.t += 2000; m.pedir(b.p, { t: "levantar" }); passa(100); assert.equal(ultimo("automatico").sim, false); assert.equal(b.p.assento, -1)
  m.torcida.ouvir({ lugar: "cinema" }); passa(100); assert.equal(b.p.assento, -1)
  q.t += 2000; m.pedir(b.p, { t: "automatico", sim: true }); assert.ok(b.p.automatico)
  m.pedir(b.p, { t: "levantar" }); q.t += 1000; m.pedir(b.p, { t: "automatico", sim: true }); const e = b.p.epoca; m.mover(b.p, escreverMover({ epoca: e, x: b.p.x, z: b.p.z, giro: 0, estado: 0 })); assert.ok(b.p.automatico) // seated: a late step means nothing
  m.torcida.ouvir({ lugar: null }); passa(100); assert.equal(ultimo("automatico").sim, false)
})
test("somebody real may sit where the live's crowd is, and room is made", () => {
  const { m, entra, ouve, L, passa, figura } = armar(); ouve({ pessoas: L("caju") }); const a = figura("caju").assento, b = entra("bia", undefined, "cinema")
  Object.assign(b.p, { x: ASSENTOS[a].x, z: ASSENTOS[a].z }); m.pedir(b.p, { t: "sentar", a }); passa(100)
  assert.equal(b.p.assento, a); assert.equal(figura("caju"), undefined); ouve({}); assert.notEqual(figura("caju").assento, a)
})
test("blocks, bans and moderators count", () => {
  const { m, q, registro, entra, ouve, passa, de, figura } = armar(), b = entra("bia", undefined, "cinema"); passa(100)
  ouve({ pessoas: [{ login: "chato", id: "9" }, { login: "caju" }] }); passa(100)
  m.pedir(b.p, { t: "bloquear", i: figura("chato").i }); passa(100); assert.equal(de(b, "saiu").length, 1)
  ouve({ falas: [{ login: "chato", id: "9", texto: "ei" }] }); passa(100); assert.equal(de(b, "fala").length, 0)
  m.expulsar("tw:9", 1); assert.equal(figura("chato"), undefined); ouve({}); assert.equal(figura("chato"), undefined)
  ouve({ falas: [{ login: "caju", texto: "feio", m: "m7" }], apagar: [] }); ouve({ apagar: [{ m: "m7" }] }); passa(100); assert.equal(de(b, "calou").at(-1).m, "m7")
  ouve({ apagar: [{ login: "caju", segundos: 600 }] }); assert.equal(figura("caju"), undefined); ouve({ pessoas: [{ login: "caju" }] }); assert.equal(figura("caju"), undefined)
  q.t += 601e3; ouve({ pessoas: [{ login: "caju" }] }); assert.ok(figura("caju")); assert.ok(registro)
})
test("the live goes quiet: everybody of the chat leaves and who followed it is at the controls again", () => {
  const { m, q, entra, ouve, L, passa, de } = armar(), b = entra("bia"); ouve({ pessoas: L("caju", "bia") }); m.pedir(b.p, { t: "automatico", sim: true })
  q.t += VALE - 1; m.faxina(); assert.equal(m.torcida.figuras.size, 1); q.t += 2; m.faxina(); passa(100)
  assert.equal(m.torcida.figuras.size, 0); assert.equal(de(b, "automatico").at(-1).sim, false); assert.equal(m.assentos.size, 1) // still in their seat, theirs to leave
})
test("the site's characters come in one request, and who can't be read comes later", async () => {
  const pedidos = []; let cai = true
  const perfis = criarPerfis({ perfil: "http://p", sigma: "http://s", buscar: async (u) => { pedidos.push(u); if (cai && u.startsWith("http://p")) return { ok: false, status: 500 }; return { ok: true, json: async () => (u.startsWith("http://p") ? { bia: { personagem: "leila", frase: "Cheguei!" } } : { bia: { sigma: 900 } }) } } })
  const erros = [], { m, q, ouve, L } = armar({ perfis, aoErrar: (e) => erros.push(e) }), espera = () => new Promise((ok) => setTimeout(ok, 5))
  ouve({ pessoas: L("bia", "caju") }); await espera(); assert.equal(m.torcida.figuras.size, 0); assert.equal(erros.length, 1)
  cai = false; q.t += 61e3; ouve({ pessoas: L("bia", "caju") }); await espera()
  assert.equal(m.torcida.figuras.get("bia").sigma, 900); assert.equal(m.torcida.figuras.get("caju").visual, "KP:caju"); assert.match(pedidos.at(-1), /logins=bia,caju$/)
})
