// node --test scripts/mundo/servidor/contas.test.mjs: who may live in the world, and what it keeps of each one.
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, it } from "node:test"
import { criarAvisos } from "./avisos.mjs"
import { BICHOS, bichoVale } from "./bichos.js"
import { criarCanal } from "./canal.mjs"
import { Cliente } from "./cliente.mjs"
import { Contas } from "./contas.mjs"
import { Registro } from "./disco.mjs"
import { Orcamento } from "./guardas.mjs"
import { criarTwitch, fichaDeTeste } from "./identidade.mjs"
import { LUGARES } from "./lugares.js"
import { Mundo, TETO } from "./mundo.mjs"
import { criarServidor } from "./rede.mjs"

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms)), pasta = () => mkdtempSync(join(tmpdir(), "mundo-"))
const lista = [], test = (nome, corpo) => lista.push([nome, corpo])
function prova(nome, opcoes, corpo) {
  test(nome, async () => {
    const erros = [], abertos = [], ligados = []
    const ligar = async (mais = {}) => { const s = criarServidor({ identificar: fichaDeTeste, porIp: 60, esperandoPorIp: 40, avisar: (t) => erros.push(t), ...opcoes, ...mais }); ligados.push(s); const porta = await s.ouvir(0); return { s, porta, entrar: async (ficha, o = {}) => { const c = await Cliente.entrar({ porta, ficha, lugar: null, ip: `127.9.0.${abertos.length + 1}`, ...o }); abertos.push(c); return c } } }
    try { await corpo({ ligar, erros }); assert.deepEqual(erros.filter((e) => e.startsWith("Erro")), []) } finally { abertos.forEach((c) => c.sair()); for (const s of ligados) await s.fechar().catch(() => {}) }
  })
}
const perto = (a, b, m = 1.01) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) <= m, `${a.x},${a.z} longe de ${b.x},${b.z}`)

// ---------------------------------------------------------------- coming back

prova("the first time is the square; back soon is the same spot; back later is one's own bed", {}, async ({ ligar }) => {
  const { s, entrar } = await ligar(); let anos = 0; s.mundo.data = () => Date.now() + anos
  const a = await entrar("dev:ana"); assert.equal(a.eu.novo, true); perto(a, LUGARES.praca)
  a.pedir({ t: "ir", lugar: "mirante" }); await a.esperar("chegou"); const la = { x: a.x, z: a.z }; a.sair(); await dormir(60)
  const b = await entrar("dev:ana"); assert.equal(b.eu.novo, false); perto(b, la, 0.02); b.sair(); await dormir(60)
  anos = 11 * 60e3
  const c = await entrar("dev:ana"), vizinha = await entrar("dev:bia")
  assert.equal(c.sala.sala, "casa"); assert.equal(c.sala.casa.minha, true)
  const p = s.mundo.porConta.get("dev:ana"); assert.equal(c.sala.a, p.assento); assert.equal(p.sala.assentos[c.sala.a].deita, true)
  assert.ok((await vizinha.esperar("emcasa")).sim)
  c.pedir({ t: "levantar" }); await c.esperar("levantou")
  c.pedir({ t: "ir", x: LUGARES.casa.x, z: LUGARES.casa.z }); await c.esperar((m) => m.t === "sala" && m.sala === "centro")
})
prova("a drop inside one's house comes back standing there, and somebody else's house gives the street", {}, async ({ ligar }) => {
  const { s, entrar } = await ligar(), a = await entrar("dev:ana"), b = await entrar("dev:bia"), rua = { x: b.x, z: b.z }
  a.pedir({ t: "casa" }); await a.esperar((m) => m.sala === "casa"); b.pedir({ t: "visitar", i: a.eu.i }); await b.esperar((m) => m.sala === "casa")
  const la = { x: a.x, z: a.z }; a.sair(); b.sair(); await dormir(60)
  const a2 = await entrar("dev:ana"); assert.equal(a2.sala.sala, "casa"); assert.equal(a2.sala.a, undefined); perto(a2, la, 0.02)
  const b2 = await entrar("dev:bia"); assert.equal(b2.sala.sala, "centro"); perto(b2, rua, 0.02); void s
})
prova("no bed, a guest in it or a spot that no longer exists: one still gets in", {}, async ({ ligar }) => {
  const { s, entrar } = await ligar(), velho = Date.now() - 864e5
  s.contas.mudar("dev:ana", { primeira: 1, onde: { x: 0, z: 0, giro: 0, em: velho }, casa: { planta: { parede: 0, piso: 0, pecas: [] } } })
  const a = await entrar("dev:ana"); assert.equal(a.sala.sala, "casa"); assert.equal(a.sala.a, undefined)
  s.contas.mudar("dev:bia", { primeira: 1, onde: { x: 150, z: -150, giro: 0, em: Date.now() } }); perto(await entrar("dev:bia"), LUGARES.praca)
  s.contas.mudar("dev:cau", { primeira: 1, onde: { x: null, z: "a", em: Date.now() } }); perto(await entrar("dev:cau"), LUGARES.praca)
})
prova("house, pet, island and place survive a restart; the door stays as it was", {}, async ({ ligar }) => {
  const disco = pasta(), um = await ligar({ pasta: disco }), a = await um.entrar("dev:ana"), b = await um.entrar("dev:bia")
  a.pedir({ t: "bicho", bicho: "dragao/menta" }); assert.deepEqual(await b.esperar("bicho"), { t: "bicho", i: a.eu.i, b: "dragao/menta" })
  a.pedir({ t: "morar", ilha: "mirante" }); await a.esperar("mora"); a.pedir({ t: "porta", aberta: false }); await a.esperar("porta")
  a.pedir({ t: "ir", lugar: "torre" }); await a.esperar("chegou"); const la = { x: a.x, z: a.z }
  await um.s.fechar()
  assert.equal(statSync(join(disco, "contas.db")).mode & 0o777, 0o600)
  const dois = await ligar({ pasta: disco }), c = await dois.entrar("dev:ana"); perto(c, la, 0.02)
  assert.deepEqual([c.eu.bicho, c.eu.mora, c.eu.novo], ["dragao/menta", "mirante", false])
  c.pedir({ t: "casa" }); assert.equal((await c.esperar((m) => m.sala === "casa")).casa.aberta, false)
  const v = await dois.entrar("dev:bia"); void v
})
prova("the high island asks for the Σ once", {}, async ({ ligar }) => {
  const { s, entrar } = await ligar(), a = await entrar("dev:ana"), p = s.mundo.porConta.get("dev:ana"); p.sigma = 1999
  a.pedir({ t: "morar", ilha: "mirante" }); assert.equal((await a.esperar("recusado")).motivo, "sigma")
  p.sigma = 2000; a.pedir({ t: "morar", ilha: "mirante" }); await a.esperar("mora"); p.sigma = null
  a.mensagens.length = 0; a.pedir({ t: "morar", ilha: "vizinhanca" }); await a.esperar("mora"); a.mensagens.length = 0
  await dormir(1000); a.pedir({ t: "morar", ilha: "mirante" }); await a.esperar("mora")
})
test("only real pets, the same the page has", () => {
  const pagina = readFileSync(new URL("../bancada/bichos.js", import.meta.url), "utf8").split("const QUAL")[0], dela = {}
  let tipo = null
  for (const l of pagina.split("\n")) { const t = /^ {2}(\w+): \{$/.exec(l), p = /^ {6}(\w+): \{ nome/.exec(l); if (t) dela[(tipo = t[1])] = []; else if (p && !l.includes("reservado: true")) dela[tipo].push(p[1]) }
  assert.deepEqual(BICHOS, dela)
  for (const b of ["", "gato/preto"]) assert.ok(bichoVale(b))
  for (const b of ["gato/zosia", "gato", "gato/", "/", "toString/call", "gato/preto/x", null, 3, {}, ["gato"]]) assert.ok(!bichoVale(b), String(b))
})
prova("asking to be forgotten takes everything, but only with one's own name, and not an expulsion", {}, async ({ ligar }) => {
  const { s, entrar } = await ligar(), a = await entrar("dev:ana"), b = await entrar("dev:bia")
  a.pedir({ t: "bloquear", i: b.eu.i }); await a.esperar("bloqueado"); a.pedir({ t: "bicho", bicho: "gato/preto" })
  a.pedir({ t: "apagar", nome: "bia" }); assert.equal((await a.esperar("recusado")).motivo, "nome")
  s.mundo.salvar(); assert.equal(s.contas.quantas(), 2)
  a.pedir({ t: "apagar", nome: "ana" }); assert.equal(await a.fechado, 4012)
  s.mundo.salvar(); assert.equal(s.contas.quantas(), 1); assert.equal(s.registro.bloqueios.size, 0)
  const c = await entrar("dev:ana"); assert.deepEqual([c.eu.novo, c.eu.bicho], [true, ""])
  s.registro.expulsar("dev:ana", 1); s.registro.esquecer("dev:ana"); assert.ok(s.registro.expulso("dev:ana"))
})
test("a broken row only stops its owner, and the day's copy opens by itself", async () => {
  const d = pasta(), a = new Contas(d); a.mudar("dev:ana", { bicho: "gato/preto" }); a.mudar("dev:bia", {})
  a.salvar(); a.db.exec("UPDATE contas SET dados = '{' WHERE conta = 'dev:bia'"); a.faxina(() => false)
  assert.throws(() => a.de("dev:bia")); assert.equal(a.de("dev:ana").bicho, "gato/preto")
  a.mudar("dev:ana", { bicho: "gato/cinza" }); const copia = await a.copiar(); assert.equal(await a.copiar(), null)
  assert.equal(statSync(copia).mode & 0o777, 0o600)
  for (let k = 1; k < 20; k++) { a.agora = () => Date.now() + k * 864e5; await a.copiar() }
  assert.equal(readdirSync(join(d, "copias")).length, 14)
  // brought back the way the README says: the copy takes the world's place in an empty folder
  const nova = pasta(); writeFileSync(join(nova, "contas.db"), readFileSync(join(d, "copias", readdirSync(join(d, "copias"))[0])))
  const b = new Contas(nova); assert.equal(b.de("dev:ana").bicho, "gato/cinza"); b.fechar(); a.fechar()
})

// ---------------------------------------------------------------- Twitch and the channel

/** A Twitch of our own: tokens are "ficha" + id. */
function twitch({ seguem = ["1", "2"], banidos = [], castigo = [] } = {}) {
  const t = { seguem, banidos, castigo, mortas: new Set(), fora: false, pedidos: [], acesso: "velho0", renovou: 0 }
  const ok = (d) => ({ ok: true, status: 200, json: async () => d }), nao = (status) => ({ ok: false, status, json: async () => ({}) })
  t.buscar = async (url, o = {}) => {
    const u = new URL(url); t.pedidos.push(u.pathname)
    if (u.pathname === "/oauth2/validate") { const f = o.headers.authorization.slice(6), id = /^fichafichaficha(\d+)$/.exec(f)?.[1]; return !id || t.mortas.has(f) ? nao(401) : ok({ client_id: "app", login: `p${id}`, user_id: id }) }
    if (t.fora) return nao(503)
    if (u.pathname === "/oauth2/token") { t.renovou++; await dormir(20); t.acesso = `novo${t.renovou}`; return ok({ access_token: t.acesso, refresh_token: `r${t.renovou}` }) }
    if (o.headers.authorization !== `Bearer ${t.acesso}`) return nao(401)
    const ids = u.searchParams.getAll("user_id")
    if (u.pathname.endsWith("/followers")) return ok({ data: ids.filter((i) => t.seguem.includes(i)).map((user_id) => ({ user_id })) })
    return ok({ data: ids.filter((i) => t.banidos.includes(i) || t.castigo.includes(i)).map((user_id) => ({ user_id, expires_at: t.castigo.includes(user_id) ? "2099-01-01T00:00:00Z" : "" })) })
  }
  const arquivo = join(pasta(), "canal.json"); writeFileSync(arquivo, JSON.stringify({ access: "velho0", refresh: "r0" })); t.arquivo = arquivo
  t.canal = criarCanal({ arquivo, clientId: "app", canal: "1", buscar: t.buscar })
  return t
}
const ficha = (id) => `fichafichaficha${id}`

test("the channel's key is renewed once for everybody, and kept", async () => {
  const t = twitch(); t.acesso = "outro"
  assert.deepEqual(await Promise.all(["2", "3", "4"].map((i) => t.canal.segue(i))), [true, false, false]); assert.equal(t.renovou, 1)
  assert.deepEqual(JSON.parse(readFileSync(t.arquivo, "utf8")), { access: "novo1", refresh: "r1" })
  t.pedidos.length = 0; await t.canal.segue("2"); assert.equal(t.pedidos.length, 0); await t.canal.segue("3"); assert.equal(t.pedidos.length, 1) // a no is asked again
  assert.equal(await t.canal.segue("1&user_id=2"), false); assert.equal((await t.canal.banidos(["x&y", "1"])).size, 0)
  t.banidos = ["250"]; assert.deepEqual([...(await t.canal.banidos(Array.from({ length: 300 }, (_, k) => String(k))))], ["250"])
})
prova("who follows lives here, who doesn't only looks, who is banned stays out, and a timeout isn't a ban", {}, async ({ ligar }) => {
  const t = twitch({ seguem: ["2", "4", "5"], banidos: ["4"], castigo: ["5"] })
  const { s, entrar } = await ligar({ identificar: criarTwitch({ clientId: "app", canal: t.canal, buscar: t.buscar, sigmaDe: async () => 77 }) })
  const dois = await entrar(ficha(2)); assert.deepEqual([dois.eu.fantasma, dois.eu.nome, dois.eu.sigma, dois.eu.dono], [false, "p2", 77, false])
  assert.equal((await entrar(ficha(1))).eu.dono, true) // the channel doesn't follow itself
  const tres = await entrar(ficha(3)); assert.deepEqual([tres.eu.fantasma, tres.eu.porque, tres.eu.nome], [true, "seguir", undefined])
  assert.equal(await (await entrar(ficha(4))).fechado, 4003); assert.equal((await entrar(ficha(5))).eu.fantasma, false)
  assert.equal(await (await entrar("dev:ana")).fechado, 4001)
  assert.equal(s.contas.de("tw:3").primeira, undefined) // nothing is kept of who only looked
  t.seguem.push("3"); assert.equal((await entrar(ficha(3))).eu.fantasma, false) // followed and tried again
})
prova("with Twitch half down, who lived here gets in and a stranger is told to try again", {}, async ({ ligar }) => {
  const t = twitch(); let s; const r = await ligar({ identificar: criarTwitch({ clientId: "app", canal: t.canal, buscar: t.buscar, conhece: (c) => Boolean(s.contas.de(c).primeira) }) }); s = r.s
  s.contas.mudar("tw:9", { primeira: 1 }); t.fora = true
  assert.equal((await r.entrar(ficha(9))).eu.fantasma, false); assert.equal(await (await r.entrar(ficha(8))).fechado, 4002)
})
prova("a ban reaches who is inside, and so does a token taken back", { banidosCada: 80, reverCada: 150, varredura: 40 }, async ({ ligar }) => {
  const t = twitch({ seguem: ["2", "3", "4"] })
  const { entrar } = await ligar({ identificar: criarTwitch({ clientId: "app", canal: t.canal, buscar: t.buscar }), banidos: async (l) => new Set([...(await t.canal.banidos(l.map((c) => c.slice(3))))].map((i) => `tw:${i}`)) })
  const a = await entrar(ficha(2)), b = await entrar(ficha(3)), c = await entrar(ficha(4)); await dormir(300); assert.equal(a.fecho ?? b.fecho ?? c.fecho, null)
  t.banidos.push("2"); assert.equal(await a.fechado, 4003); t.mortas.add(ficha(3)); assert.equal(await b.fechado, 4001); assert.equal(c.fecho, null)
})
prova("only the owner sends people out", {}, async ({ ligar }) => {
  const { entrar } = await ligar({ identificar: async (f) => ({ ...(await fichaDeTeste(f)), dono: f === "dev:dono" }) })
  const d = await entrar("dev:dono"), a = await entrar("dev:ana"), b = await entrar("dev:bia")
  a.pedir({ t: "expulsar", i: b.eu.i }); assert.equal((await a.esperar("recusado")).motivo, "dono")
  for (const horas of [0, NaN, "nove"]) d.pedir({ t: "expulsar", i: b.eu.i, horas })
  await dormir(200); assert.equal(b.fecho, null); assert.equal(d.mensagens.filter((m) => m.motivo === "horas").length, 3)
  d.pedir({ t: "expulsar", i: a.eu.i, horas: 1 }); assert.equal(await a.fechado, 4003); assert.equal(await (await entrar("dev:ana")).fechado, 4003)
})

// ---------------------------------------------------------------- Discord

const WEBHOOK = "https://discord.com/api/webhooks/123/abc-DEF"
prova("a report reaches Discord with who, where and how many, and can't ping anybody", {}, async ({ ligar }) => {
  const foi = [], avisos = criarAvisos({ webhook: WEBHOOK, buscar: async (u, o) => { foi.push(JSON.parse(o.body)); return { ok: true } } })
  const { entrar } = await ligar({ avisos }), a = await entrar("dev:ana"), b = await entrar("dev:bia")
  a.pedir({ t: "denunciar", i: b.eu.i, motivo: 1 }); await a.esperar("denunciado"); await avisos.fim()
  assert.equal(foi.length, 1); assert.deepEqual(foi[0].allowed_mentions, { parse: [] })
  const [e] = foi[0].embeds; assert.match(e.title, /Assédio/); assert.match(e.description, /`ana` denunciou `bia`/); assert.deepEqual(e.fields.map((f) => f.value), ["Nas ilhas", "1"])
  assert.ok(!JSON.stringify(foi).includes("dev:"))
})
test("Discord slow, full or gone never holds the world", async () => {
  const esperas = []; let n = 0
  const a = criarAvisos({ webhook: WEBHOOK, espera: async (ms) => { esperas.push(ms) }, buscar: async () => (++n === 1 ? { ok: false, status: 429, headers: new Headers({ "retry-after": "3" }) } : n === 2 ? { ok: true } : { ok: false, status: 404 }) })
  a.aviso("um"); await a.fim(); assert.deepEqual([esperas, n], [[3000], 2])
  for (let k = 0; k < 80; k++) a.aviso("x"); await a.fim(); assert.equal(a.perdidos, 80)
  for (const w of ["http://discord.com/api/webhooks/1/a", "https://discord.com.br/api/webhooks/1/a", "https://x/?https://discord.com/api/webhooks/1/a"]) assert.throws(() => criarAvisos({ webhook: w }))
})

// ---------------------------------------------------------------- what a crowd costs

prova("in a crowd each snapshot has a ceiling, the nearest come more often and nobody is forgotten", { maxMembros: 80 }, async ({ ligar }) => {
  const { s, entrar } = await ligar(), olha = await entrar("dev:olha"); Object.assign(s.mundo.porConta.get("dev:olha"), { x: 0, z: 0 })
  const gente = []; for (let k = 0; k < 50; k++) { await entrar(`dev:g${k}`); const p = s.mundo.porConta.get(`dev:g${k}`); Object.assign(p, { x: 1 + k * 0.2, z: 0 }); gente.push(p) }
  await dormir(300); const n = new Map(); let maior = 0
  olha.aoRetrato = (m) => { maior = Math.max(maior, m.pessoas.length); for (const p of m.pessoas) n.set(p.i, (n.get(p.i) ?? 0) + 1) }
  for (const fim = s.mundo.tique + 60; s.mundo.tique < fim; await dormir(40)) for (const p of gente) { p.z += 0.005; s.mundo.mudou(p) }
  const v = gente.map((p) => n.get(p.i) ?? 0), meia = (l) => l.reduce((a, b) => a + b) / l.length
  assert.equal(maior, TETO); assert.ok(Math.min(...v) >= 6, `alguém só ${Math.min(...v)} vezes em 6 s`); assert.ok(meia(v.slice(0, 10)) > meia(v.slice(-10)) * 1.5, v.join())
})

// ---------------------------------------------------------------- the security review of January 1st, one test for each finding

const recusa = async (c, de) => (await c.esperar((m) => m.t === "recusado" && m.de === de)).motivo
prova("nobody blocks the owner, here or just gone", { identificar: async (f) => ({ ...(await fichaDeTeste(f)), dono: f === "dev:luan" }) }, async ({ ligar }) => {
  const { s, entrar } = await ligar(), dono = await entrar("dev:luan"), mau = await entrar("dev:mau")
  mau.pedir({ t: "bloquear", i: dono.eu.i }); assert.equal(await recusa(mau, "bloquear"), "dono")
  dono.sair(); await mau.esperar("saiu"); mau.mensagens.length = 0
  mau.pedir({ t: "bloquear", i: dono.eu.i }); assert.equal(await recusa(mau, "bloquear"), "dono"); assert.equal(s.registro.bloqueios.size, 0)
})
prova("the owner expels even somebody he blocked", { identificar: async (f) => ({ ...(await fichaDeTeste(f)), dono: f === "dev:luan" }) }, async ({ ligar }) => {
  const { s, entrar } = await ligar(), dono = await entrar("dev:luan"), mau = await entrar("dev:mau")
  dono.pedir({ t: "bloquear", i: mau.eu.i }); await dono.esperar("bloqueado"); dono.pedir({ t: "expulsar", i: mau.eu.i }); await dono.esperar("expulso"); await dormir(60)
  assert.equal(s.mundo.porConta.has("dev:mau"), false); assert.equal(s.registro.expulso("dev:mau"), true)
})
prova("a block doesn't keep anybody from reporting, but a stranger's number does nothing", {}, async ({ ligar }) => {
  const { s, entrar } = await ligar(), vitima = await entrar("dev:bia"), mau = await entrar("dev:mau")
  mau.pedir({ t: "bloquear", i: vitima.eu.i }); await vitima.esperar("saiu")
  vitima.pedir({ t: "denunciar", i: mau.eu.i, motivo: 0 }); await vitima.esperar("denunciado"); assert.equal(s.registro.denuncias.length, 1)
  const longe = await entrar("dev:cau"); longe.pedir({ t: "casa" }); await longe.esperar((m) => m.sala === "casa")
  const nunca = await entrar("dev:dino"); longe.pedir({ t: "denunciar", i: nunca.eu.i, motivo: 0 }); assert.equal(await recusa(longe, "denunciar"), "pessoa")
})
prova("one report per person a day, and coming back doesn't refill them", {}, async ({ ligar }) => {
  const { s, entrar } = await ligar(), alvos = []; for (const n of ["a1", "a2", "a3", "a4"]) alvos.push(await entrar(`dev:${n}`))
  let c = await entrar("dev:chato"); const denunciar = (k) => c.pedir({ t: "denunciar", i: alvos[k].eu.i, motivo: 0 })
  denunciar(0); await c.esperar("denunciado"); denunciar(0); assert.equal(await recusa(c, "denunciar"), "repetida")
  c.sair(); await dormir(60); c = await entrar("dev:chato"); denunciar(1); await c.esperar("denunciado"); denunciar(2); assert.equal(await recusa(c, "denunciar"), "calma"); assert.equal(s.registro.denuncias.length, 2)
})
test("a full file of reports makes room, and a restart remembers them all", () => {
  const p = pasta(); writeFileSync(join(p, "denuncias.jsonl"), (JSON.stringify({ quando: new Date().toISOString(), de: "x", alvo: "y", z: "z".repeat(5e6) }) + "\n").repeat(1) + JSON.stringify({ quando: new Date().toISOString(), de: "x2", alvo: "y" }) + "\n")
  const r = new Registro(p); assert.equal(r.denunciar({ de: "novo", alvo: "y" }), true); assert.equal(r.denunciar({ de: "x", alvo: "y" }), false)
  assert.equal(readdirSync(p).filter((f) => f.startsWith("denuncias")).length, 2); const r2 = new Registro(p); assert.equal(r2.contra.get("y"), 3); assert.equal(r2.denunciar({ de: "novo", alvo: "y" }), false)
})
prova("a piece that left the catalogue doesn't keep its owner out, and the others stay", {}, async ({ ligar }) => {
  const { s, entrar } = await ligar(); s.contas.mudar("dev:ana", { primeira: 1, onde: { x: 0, z: 0, giro: 0, em: 1 }, casa: { planta: { parede: 1, piso: 1, pecas: [["sumiu", 0, 0, 0, 0], ["cama", -2.95, -1.75, 0, 1]] } } })
  const a = await entrar("dev:ana"); assert.deepEqual(a.sala.casa.planta.pecas.map((x) => x[0]), ["cama"]); assert.equal(a.sala.a, 0)
})
test("one person who breaks goes out alone, and nobody stays half in", () => {
  const erros = [], fechos = [], con = (n) => ({ texto() { if (n === "ruim" && con.quebra) throw new Error("quebrou") }, binario() {}, fechar: (c) => fechos.push([n, c]), congestionada: () => false })
  const m = new Mundo({ registro: new Registro(null), aoErrar: (e) => erros.push(e) }), quem = (n) => ({ conta: `dev:${n}`, nome: n, visual: "", sigma: 0 })
  const ruim = m.entrar(con("ruim"), quem("ruim")); const bom = m.entrar(con("bom"), quem("bom")); con.quebra = true; m.passo()
  assert.deepEqual(fechos, [["ruim", 1011]]); assert.equal(erros.length, 1); assert.equal(m.porConta.has("dev:ruim"), false); assert.equal(m.porConta.get("dev:bom"), bom); assert.equal(bom.conhecidos.has(ruim.i), false)
  m.abrirCasa = () => { throw new Error("casa") }; m.contas.mudar("dev:cau", { primeira: 1, onde: { x: 0, z: 0, giro: 0, em: 1 } })
  assert.throws(() => m.entrar(con("cau"), quem("cau"))); assert.equal(m.membros.size, 1); m.passo(); m.salvar(); assert.equal(erros.length, 1)
})
prova("heavy messages and insisting both end the connection", {}, async ({ ligar }) => {
  const { s, entrar } = await ligar(), a = await entrar("dev:ana"), planta = { parede: 0, piso: 0, pecas: Array.from({ length: 60 }, () => ["luzinha", -1.85, -2.75, 0, 0]) }
  for (let k = 0; k < 30; k++) a.pedir({ t: "decorar", planta, enche: "x".repeat(900) }); await dormir(200); assert.equal(s.mundo.porConta.has("dev:ana"), false)
  const b = await entrar("dev:bia"); for (let k = 0; k < 60; k++) b.pedir({ t: "porta", aberta: k % 2 === 0 }); await dormir(200); assert.equal(s.mundo.porConta.has("dev:bia"), false); assert.equal(s.numeros.fechos[4008], 2)
})
test("a write that failed is tried again", () => {
  const p = pasta(), r = new Registro(join(p, "a")); r.expulsar("dev:mau", 1); writeFileSync(join(p, "a"), "no folder can be made here")
  assert.throws(() => r.salvar()); assert.equal(r.sujo, true); rmSync(join(p, "a")); r.salvar(); assert.equal(new Registro(join(p, "a")).expulso("dev:mau"), true)
})
test("the month's mode changes even when the disk refuses", () => {
  const p = pasta(), modos = [], o = new Orcamento({ limite: 100, arquivo: join(p, "x", "b.json"), aoMudar: (m) => modos.push(m) }); writeFileSync(join(p, "x"), "")
  o.somar(80, 0); assert.throws(() => o.conferir()); assert.deepEqual(modos, ["calmo"]); o.conferir(); assert.deepEqual(modos, ["calmo"])
})
prova("a huge turn is only a turn", {}, async ({ ligar }) => {
  const { entrar } = await ligar(), a = await entrar("dev:ana"), b = await entrar("dev:bia"); a.pedir({ t: "ir", x: LUGARES.praca.x, z: LUGARES.praca.z, giro: 1e308 }); assert.ok(Math.abs((await b.esperar("viajou")).giro) < 6.3)
})
test("Twitch is asked little for one account, two at once share it, and a known ban holds when it doesn't answer", async () => {
  let t = 1e6, pedidos = 0, cai = false, banido = true; const sabe = new Set()
  const canal = { canal: "1", banidos: async (l) => { pedidos++; if (cai) throw new Error("429"); return new Set(banido ? l : []) }, segue: async () => { if (cai) throw new Error("429"); return true } }
  const buscar = async () => ({ ok: true, status: 200, json: async () => ({ client_id: "app", login: "mau", user_id: "7" }) })
  const ver = criarTwitch({ clientId: "app", canal, buscar, agora: () => t, conhece: () => true, lembrados: { tem: (c) => sabe.has(c), por: (c, sim) => (sim ? sabe.add(c) : sabe.delete(c)) } }), f = "abcdefghij1"
  assert.deepEqual(await Promise.all([ver(f), ver(f)]), [{ banido: true }, { banido: true }]); assert.equal(pedidos, 1)
  for (let k = 0; k < 6; k++) await ver(f); assert.deepEqual(await ver(f), { calma: true }); assert.equal(pedidos, 1)
  t += 120e3; cai = true; assert.deepEqual(await ver(f), { banido: true })
  t += 120e3; cai = false; banido = false; assert.equal((await ver(f)).conta, "tw:7"); assert.equal(sabe.size, 0)
})

describe("as contas do mundo", { concurrency: 6 }, () => { for (const [nome, corpo] of lista) it(nome, { timeout: 15e3 }, corpo) })
