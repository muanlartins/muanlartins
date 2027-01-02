// What the cinema tells the world. node --test scripts/mundo/servidor/cinema.test.mjs
import assert from "node:assert/strict"
import { test } from "node:test"
import { VALE, conteudoPublico, sessaoPublica } from "./cinema.js"
import { Registro } from "./disco.mjs"
import { Mundo } from "./mundo.mjs"

test("only a channel or a video goes through; the rest is watched on the live", () => {
  const C = (tipo, valor, etapa = "conteudo") => conteudoPublico({ tipo, valor }, etapa)
  assert.deepEqual(C("twitch", "https://www.twitch.tv/RocketLeague"), { tipo: "twitch", valor: "rocketleague" })
  assert.deepEqual(C("youtube", "https://youtu.be/dQw4w9WgXcQ?t=3"), { tipo: "youtube", valor: "dQw4w9WgXcQ" })
  for (const [t, v] of [["pagina", "https://exemplo.com"], ["video", "http://localhost/x.mp4"], ["obs", ""], ["twitch", "a b<script>"], ["youtube", "javascript:alert(1)"], ["youtube", "https://youtu.be/dQw4w9WgXcQQQ"], [undefined, undefined]]) assert.equal(C(t, v).tipo, "live", `${t} ${v}`)
  assert.equal(C("twitch", "rocketleague", "fita").tipo, "live") // a tape goes at his pace
  assert.equal(conteudoPublico(null, "antes").tipo, "live")
})
test("a session carries nothing else", () => {
  assert.deepEqual(sessaoPublica({ sessao: "livre", etapa: "antes", conteudo: null, agito: 5, segredo: "x" }), { sessao: "livre", etapa: "antes", conteudo: { tipo: "live", valor: "" }, agito: 5 })
  for (const d of [null, 3, {}, { sessao: "livre" }, { sessao: "<b>", etapa: "antes" }, { sessao: "livre", etapa: "outra" }]) assert.equal(sessaoPublica(d), null)
  assert.equal(sessaoPublica({ sessao: "livre", etapa: "antes", agito: "9" }).agito, 0)
})
test("everybody hears of it, whoever comes later too, and it ends when the live goes quiet", () => {
  let t = 0
  const m = new Mundo({ registro: new Registro(null), agora: () => t }), con = () => { const r = []; return { r, texto: (l) => r.push(...l), binario() {}, fechar() {}, congestionada: () => false } }
  const ouviu = (c) => c.r.filter((x) => x.t === "cinema").map((x) => x.sessao?.etapa ?? null)
  const a = con(), v = con(), b = con(), s = { sessao: "livre", etapa: "antes" }
  m.entrar(a, { conta: "dev:a", nome: "a", visual: "x" }, "praca"); m.entrar(v, null, "praca"); m.passo()
  assert.equal(a.r.find((x) => x.t === "sala").cinema, undefined)
  assert.equal(m.passarNoCinema({ sessao: "livre", etapa: "nada" }), false)
  m.passarNoCinema(s); m.passarNoCinema(s); m.passo(); assert.deepEqual([ouviu(a), ouviu(v)], [["antes"], ["antes"]]) // said twice, told once
  m.entrar(b, { conta: "dev:b", nome: "b", visual: "x" }, "praca"); m.passo(); assert.equal(b.r.find((x) => x.t === "sala").cinema.etapa, "antes")
  t += VALE - 1; m.faxina(); m.passo(); assert.equal(ouviu(a).length, 1)
  t += 2; m.faxina(); m.passo(); assert.deepEqual(ouviu(a), ["antes", null]); assert.equal(m.cinema, null)
})
test("the page may ask from our addresses only, and the key still decides", async () => {
  const { criarServidor } = await import("./rede.mjs"), s = criarServidor({ identificar: async () => null, chaveAdmin: "chave", origens: ["http://nossa"] })
  const porta = await s.ouvir(0, "127.0.0.1"), U = `http://127.0.0.1:${typeof porta === "number" ? porta : s.http?.address().port}/admin/`
  const pede = (o, c = "cinema") => fetch(U + c, { method: "OPTIONS", headers: { origin: o } }), manda = (k, corpo) => fetch(U + "cinema", { method: "POST", headers: { origin: "http://nossa", "x-mundo-admin": k }, body: JSON.stringify(corpo) })
  try {
    const sim = await pede("http://nossa"); assert.equal(sim.status, 204); assert.equal(sim.headers.get("access-control-allow-origin"), "http://nossa")
    for (const r of [await pede("http://outra"), await pede("http://nossa", "expulsar")]) { assert.equal(r.status, 404); assert.equal(r.headers.get("access-control-allow-headers"), null) }
    assert.equal((await manda("errada", { sessao: "livre", etapa: "antes" })).status, 404)
    assert.equal((await manda("chave", { sessao: "livre" })).status, 400)
    assert.equal((await (await manda("chave", { sessao: "livre", etapa: "antes" })).json()).sessao.etapa, "antes")
  } finally { await s.fechar() }
})
