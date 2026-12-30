// The tournaments beyond the plain bracket (torneio.js, and pareamento.mjs drawing them).
import { test } from "node:test"
import assert from "node:assert/strict"
import * as P from "./pareamento.mjs"
import * as T from "./torneio.mjs"

const DONO = "muanlartins"
const gente = (n) => Array.from({ length: n }, (_, i) => ({ login: `v${String(i).padStart(2, "0")}`, nome: `V${i}` }))
const agora = new Date("2026-12-29T20:00:00Z")
const sorteio = (n, pedido, extra = {}) => {
  const f = P.formatoDe(n, pedido)
  assert.ok(f, `formato ${JSON.stringify(pedido)} com ${n}`)
  return P.sortear(gente(n), { ...f, melhorDe: 1, ...extra }, 7, DONO, agora)
}
/** Plays match after match (side a wins unless `quem` says "b"), checking each one is playable. */
function jogar(s, quem = () => "a", ate = 99) {
  let n = 0
  const sigma = new Map()
  while (s.agora && n < ate) {
    const p = s.partidas.find((x) => x.id === s.agora)
    const lado = quem(p, n, s)
    const r = P.registrarJogo(s, p.id, lado === "a" ? 3 : 1, lado === "a" ? 1 : 3)
    assert.equal(r.erro, undefined)
    for (const { logins, n: x } of r.sigma) for (const l of logins) sigma.set(l, (sigma.get(l) ?? 0) + x)
    s = r.sorteio
    n++
  }
  return { s, n, sigma }
}
/** A table over a Map, for the dock's actions. */
function mesa(inscritos = 0) {
  const t = { item: null, sigma: new Map() }
  t.ler = async () => (t.item ? structuredClone(t.item) : null)
  t.gravar = async (e, antes) => ((t.item?.versao ?? null) !== antes ? false : ((t.item = JSON.parse(JSON.stringify(e))), true))
  t.somar = async (logins, n) => logins.forEach((l) => t.sigma.set(l, (t.sigma.get(l) ?? 0) + n))
  t.agir = async (corpo) => P.acaoDoDock(t, corpo, DONO, agora, () => 7)
  t.ok = async (corpo) => {
    const [status, r] = await t.agir(corpo)
    assert.equal(status, 200, r.erro)
    return r.sorteio
  }
  t.pronta = (async () => {
    for (const i of gente(inscritos)) await t.ok({ acao: "adicionar", ...i })
    return t
  })()
  return t.pronta
}

test("rodízio de 5 em 2v2: cinco partidas, quatro cada um, cada dupla junta uma vez só", () => {
  const s = sorteio(5, { estilo: "rodizio", tam: 2, times: 5 })
  assert.equal(s.partidas.length, 5)
  const duplas = s.partidas.flatMap((p) => [p.a, p.b]).map((t) => [...s.times[t].logins].sort().join())
  assert.equal(new Set(duplas).size, 10)
  for (const { login } of gente(5)) assert.equal(duplas.filter((d) => d.split(",").includes(login)).length, 4)
  for (const p of s.partidas) assert.equal(new Set([...s.times[p.a].logins, ...s.times[p.b].logins]).size, 4)
  assert.equal(s.formato.descricao, "rodízio de 2v2, 5 jogadores")
})

test("rodízio com todas as combinações: quinze partidas diferentes", () => {
  const s = sorteio(5, { estilo: "rodizio", tam: 2, times: 5, cadaUm: 12 })
  const marca = (p) => [p.a, p.b].map((t) => [...s.times[t].logins].sort().join()).sort().join("|")
  assert.equal(new Set(s.partidas.map(marca)).size, 15)
})

test("rodízio: cada tamanho dá partidas válidas, todos com o mesmo número", () => {
  for (const tam of [2, 3])
    for (let n = 2 * tam; n <= 12; n++)
      for (const o of T.opcoesDoRodizio(n, tam)) {
        const quem = [...Array(n).keys()]
        const ms = T.sortearRodizio(quem, tam, o.cadaUm, P.aleatorio(n * 100 + o.cadaUm))
        assert.equal(ms.length, o.partidas)
        for (const m of ms) assert.equal(new Set(m.flat()).size, 2 * tam)
        for (const q of quem) assert.equal(ms.filter((m) => m.flat().includes(q)).length, o.cadaUm)
      }
})

test("rodízio: o campeão é quem mais venceu, e o pódio são três pessoas", () => {
  // v00 always wins; the rest as it goes.
  const { s, sigma } = jogar(sorteio(5, { estilo: "rodizio", tam: 2, times: 5 }), (p, _, x) => (x.times[p.b].logins.includes("v00") ? "b" : "a"))
  assert.deepEqual(s.times[s.campeao].logins, ["v00"])
  assert.equal(s.podio.length, 3)
  assert.ok(s.podio.every(([t]) => s.times[t].logins.length === 1 && !s.times[t].dupla))
  const [{ linhas }] = s.tabela
  assert.equal(linhas[0].v, 4)
  assert.equal(linhas.reduce((n, x) => n + x.v, 0), 10)
  assert.equal(sigma.get("v00"), 4 * P.SIGMA_VITORIA)
})

test("rodízio: alguém entra e alguém sai no meio, o que foi jogado fica", async () => {
  const t = await mesa(6)
  let s = await t.ok({ acao: "sortear", formato: { estilo: "rodizio", tam: 2, times: 5, luan: false } })
  s = await t.ok({ acao: "jogo", partida: s.agora, a: 2, b: 1 })
  const antes = s.partidas[0]
  const ladoA = s.times[antes.a].logins
  const deFora = gente(6).find((i) => !s.ordem.includes(i.login)).login
  s = await t.ok({ acao: "novo-time", logins: [deFora] })
  assert.equal(s.formato.times, 6)
  assert.deepEqual(s.times[s.partidas[0].a].logins, ladoA)
  assert.equal(s.partidas[0].vencedor, s.partidas[0].a)
  const jogos = (l) => s.partidas.filter((p) => [p.a, p.b].some((x) => s.times[x].logins.includes(l))).length
  assert.ok(jogos(deFora) >= 4)
  // Whoever played and left stays in the table and plays no more.
  s = await t.ok({ acao: "tirar-do-time", login: ladoA[0] })
  assert.equal(jogos(ladoA[0]), 1)
  assert.equal(s.tabela[0].linhas.find((x) => s.times[x.time].logins[0] === ladoA[0]).v, 1)
  assert.equal(jogar(s).s.campeao !== null, true)
})

test("rodízio: substituir troca a pessoa em todas as duplas", () => {
  const s = sorteio(5, { estilo: "rodizio", tam: 2, times: 5 })
  const r = P.substituir(s, "v01", "novo", "Novo", DONO)
  assert.equal(r.erro, undefined)
  assert.ok(!JSON.stringify(r.sorteio.times).includes("v01"))
  assert.equal(r.sorteio.times.filter((t) => t.dupla && t.nome.includes("Novo")).length, 4)
  // Two who are both in it change places in the match being played, and nowhere else.
  const p = s.partidas.find((x) => x.id === s.agora)
  const [joga] = s.times[p.a].logins
  const jogam = [...s.times[p.a].logins, ...s.times[p.b].logins]
  const fora = s.ordem.find((l) => !jogam.includes(l))
  const t = P.substituir(s, joga, fora, "", DONO).sorteio
  assert.ok(t.times[t.partidas[0].a].logins.includes(fora))
  assert.ok(!t.times[t.partidas[0].a].logins.includes(joga))
  assert.deepEqual(t.partidas.slice(1), s.partidas.slice(1))
  assert.ok(P.substituir(s, fora, joga, "", DONO).erro)
})

test("todos contra todos: cada par uma vez, a tabela decide, a final é opcional", () => {
  for (let n = 3; n <= 8; n++) {
    const s = sorteio(n, { estilo: "pontos", tam: 1, times: n })
    assert.equal(s.partidas.length, (n * (n - 1)) / 2)
    assert.equal(new Set(s.partidas.map((p) => [p.a, p.b].sort().join())).size, s.partidas.length)
    const f = jogar(s, (p) => (p.a < p.b ? "a" : "b")).s
    assert.deepEqual(f.podio, [[0], [1], [2]])
  }
  const { s, n } = jogar(sorteio(4, { estilo: "pontos", tam: 1, times: 4, final: true }), (p) => (p.nome === "Final" ? "b" : p.a < p.b ? "a" : "b"))
  assert.equal(n, 7)
  assert.deepEqual(s.podio, [[1], [0], [2]])
})

test("corrigir um jogo da tabela refaz a final quando ela muda", () => {
  const { s } = jogar(sorteio(4, { estilo: "pontos", tam: 1, times: 4, final: true }), (p) => (p.a < p.b ? "a" : "b"))
  assert.equal(s.campeao, 0)
  const p = s.partidas.find((x) => [x.a, x.b].sort().join() === "1,2")
  const r = P.inverterJogo(s, p.id, 0)
  const final = r.sorteio.partidas.at(-1)
  assert.equal(r.sorteio.campeao, null)
  assert.deepEqual([final.a, final.b, final.vencedor, final.jogos.length], [0, 2, null, 0])
  assert.equal(r.sorteio.podio, undefined)
  // The champion's Σ for the final go back.
  assert.ok(r.sigma.some((x) => x.n < 0 && x.logins.join() === s.times[0].logins.join()))
})

test("grupos: os dois primeiros de cada cruzam na semifinal", () => {
  for (let n = 5; n <= 12; n++) {
    const inicio = sorteio(n, { estilo: "grupos", tam: 1, times: n })
    const comT = P.terceiroLugar(inicio, true)
    assert.equal(comT.erro, undefined)
    const { s } = jogar(comT.sorteio, (p) => (p.a < p.b ? "a" : "b"))
    const meio = Math.ceil(n / 2)
    const semis = s.partidas.filter((p) => p.nome === "Semifinal")
    assert.deepEqual(semis.map((p) => [p.a, p.b]), [[0, meio + 1], [meio, 1]])
    assert.equal(s.tabela.length, 2)
    assert.deepEqual(s.podio, [[0], [1], [meio]])
  }
})

test("quem ganha fica: o vencedor segue e o último desafio vale o título", () => {
  const { s, n } = jogar(sorteio(5, { estilo: "escada", tam: 1, times: 5 }), (p, i) => (i === 3 ? "b" : "a"))
  assert.equal(n, 4)
  assert.deepEqual(s.podio, [[4], [0], [3]])
  assert.deepEqual(s.partidas.map((p) => p.nome), ["Abertura", "Desafio 1", "Desafio 2", "Último desafio"])
})

test("repescagem: ninguém (ou só um) passa direto, e os melhores perdedores voltam", () => {
  for (const n of [3, 5, 6, 9, 10, 11, 12]) {
    const s0 = sorteio(n, { tam: 1, times: n, repescagem: true })
    assert.ok(s0.formato.repescagem)
    const { s } = jogar(s0, (p, i) => (i % 2 ? "b" : "a"))
    assert.notEqual(s.campeao, null, `${n} times`)
    for (const p of s.partidas) if (!p.bye) assert.ok(p.a !== null && p.b !== null && p.a !== p.b, `${n}: ${p.id}`)
    assert.ok(s.partidas.filter((p) => p.bye && p.repescagem === undefined).length <= 1)
    assert.equal(P.formatoDe(n, { tam: 1, times: n, repescagem: true }).repescagem, true)
  }
  // Four, seven and eight don't need it.
  for (const n of [4, 7, 8]) assert.equal(P.formatoDe(n, { tam: 1, times: n, repescagem: true }).repescagem, undefined)
})

test("repescagem: volta quem perdeu por menos", () => {
  let s = sorteio(6, { tam: 1, times: 6, repescagem: true })
  const placares = [[5, 0], [3, 2], [4, 0]]
  for (const [a, b] of placares) s = P.registrarJogo(s, s.agora, a, b).sorteio
  const perdeuPorPouco = s.partidas.filter((p) => p.rodada === 0 && !p.bye)[1].b
  assert.ok(s.partidas.filter((p) => p.rodada === 1).some((p) => p.a === perdeuPorPouco || p.b === perdeuPorPouco))
})

test("reservas: quem sobra entra nos times", () => {
  const s = sorteio(7, { tam: 2, times: 3 }, { reservas: true })
  assert.deepEqual(s.times.map((t) => t.logins.length), [3, 2, 2])
  assert.deepEqual(s.fora, [])
  assert.equal(new Set(s.ordem).size, 7)
})

test("times na mão: quem foi escolhido fica no time, o resto é sorteado e equilibrado", async () => {
  const ranks = Object.fromEntries(gente(8).map((i, k) => [i.login, { rank: ["bronze-1", "gold-2", "champion-1", "diamond-3"][k % 4] }]))
  for (let semente = 0; semente < 20; semente++) {
    const s = P.sortear(gente(8), { ...P.formatoDe(8, { tam: 2, times: 4 }), melhorDe: 1 }, semente, DONO, agora, ranks, true, { v00: 2, v01: 2, v05: 0 })
    assert.deepEqual([...s.times[2].logins].sort(), ["v00", "v01"])
    assert.ok(s.times[0].logins.includes("v05"))
    assert.equal(new Set(s.ordem).size, 8)
  }
  const t = await mesa(4)
  const s = await t.ok({ acao: "sortear", formato: { tam: 2, times: 2 }, fixos: { v00: 0, v01: 0, v02: 1, v03: 1 } })
  assert.equal(s.semRoleta, true)
  await t.ok({ acao: "encerrar" })
  for (const i of gente(4)) await t.ok({ acao: "adicionar", ...i })
  assert.equal((await t.agir({ acao: "sortear", formato: { tam: 2, times: 2 }, fixos: { v00: 0, v01: 0, v02: 0 } }))[0], 400)
})

test("time novo: ocupa a vaga de quem passaria direto, ou abre uma rodada", async () => {
  const t = await mesa(3)
  let s = await t.ok({ acao: "sortear", formato: { tam: 1, times: 3 } })
  s = await t.ok({ acao: "novo-time", logins: ["novo1"], nome: "Os Atrasados" })
  assert.equal(s.partidas.filter((p) => p.bye).length, 0)
  assert.equal(s.times[3].nome, "Os Atrasados")
  // One semifinal played and a guess on the other: the fifth goes in without touching either.
  const [p1, p2] = s.partidas.filter((p) => p.rodada === 0)
  s = await t.ok({ acao: "jogo", partida: p1.id, a: 2, b: 0 })
  const venceu = s.partidas.find((p) => p.id === p1.id).vencedor
  s = await t.ok({ acao: "novo-time", logins: ["novo2"], contra: p2.a })
  const pre = s.partidas.filter((p) => p.rodada === 0 && !p.bye)
  assert.equal(pre.length, 1)
  assert.deepEqual([pre[0].a, pre[0].b], [p2.a, 4])
  assert.equal(s.agora, pre[0].id)
  assert.equal(s.partidas.find((p) => p.id === "1-0").vencedor ?? s.partidas.find((p) => p.id === "1-1").vencedor, venceu)
  const f = jogar(s)
  assert.notEqual(f.s.campeao, null)
  assert.equal(f.n, 3)
})

test("time novo guarda os palpites das partidas que mudaram de lugar", async () => {
  const t = await mesa(4)
  let s = await t.ok({ acao: "sortear", formato: { tam: 1, times: 4 } })
  await P.palpitar(t, { login: "zeca", nome: "zeca", texto: "azul 2-0" }, DONO, new Date(+agora - 1000))
  s = await t.ok({ acao: "jogo", partida: s.agora, a: 2, b: 0, em: +agora })
  s = await t.ok({ acao: "novo-time", logins: ["novo"] })
  assert.equal(P.rankingDoBolao(s)[0]?.pontos, 3)
})

test("time novo em todos contra todos, grupos e quem ganha fica, no meio", () => {
  for (const [estilo, n] of [["pontos", 3], ["pontos", 4], ["grupos", 5], ["grupos", 6], ["escada", 4]])
    for (const jogadas of [0, 2]) {
      const pedido = { estilo, tam: 1, times: n, final: estilo === "pontos" && n === 4 }
      const { s } = jogar(sorteio(n, pedido), () => "a", jogadas)
      const r = P.novoTime(s, [{ login: "novo", nome: "Novo" }], "", null, DONO)
      assert.equal(r.erro, undefined, `${estilo} ${n} ${jogadas}`)
      assert.equal(r.sorteio.partidas.filter((p) => p.jogos.length).length, jogadas)
      assert.equal(new Set(r.sorteio.partidas.map((p) => p.id)).size, r.sorteio.partidas.length)
      const { s: f } = jogar(r.sorteio)
      assert.notEqual(f.campeao, null)
      assert.ok(f.partidas.some((p) => [p.a, p.b].includes(n)))
      if (estilo === "pontos") assert.equal(f.tabela[0].linhas.every((x) => x.j === n), true)
    }
})

test("tirar um time que não jogou, e os jogadores voltam pra lista", async () => {
  const t = await mesa(6)
  await t.ok({ acao: "sortear", formato: { estilo: "pontos", tam: 1, times: 6 } })
  await t.ok({ acao: "jogo", partida: t.item.sorteio.agora, a: 1, b: 0 })
  const s0 = t.item.sorteio
  const sai = s0.times.findIndex((_, i) => !T.timeJogou(s0, i))
  const login = s0.times[sai].logins[0]
  const s = await t.ok({ acao: "tirar-time", time: sai })
  assert.equal(s.times.length, 5)
  assert.equal(s.partidas.length, 10)
  assert.ok(t.item.inscritos.some((i) => i.login === login))
  assert.equal(jogar(s).s.tabela[0].linhas.every((x) => x.j === 4), true)
  for (const n of [3, 4, 5, 6, 8]) {
    const { s: x } = jogar(sorteio(n, { tam: 1, times: n }), () => "a", 1)
    const quem = x.partidas.find((p) => p.rodada === 0 && !p.bye && p.vencedor === null)
    if (!quem) continue
    const r = P.tirarOTime(x, quem.b, DONO)
    assert.equal(r.erro, undefined)
    assert.notEqual(jogar(r.sorteio).s.campeao, null)
  }
})

test("mudar o formato com os mesmos times, só antes do primeiro jogo", async () => {
  const t = await mesa(5)
  let s = await t.ok({ acao: "sortear", formato: { tam: 1, times: 5 } })
  const times = s.times
  for (const formato of [{ estilo: "pontos" }, { estilo: "grupos", terceiro: true, mdFinal: 3 }, { estilo: "escada" }, { estilo: "mata", repescagem: true }]) {
    s = await t.ok({ acao: "formato", formato })
    assert.deepEqual(s.times, times)
    assert.equal(s.formato.estilo ?? "mata", formato.estilo)
    if (formato.mdFinal) assert.equal(T.decisiva(s).melhorDe, 3)
  }
  assert.equal(s.formato.repescagem, true)
  await t.ok({ acao: "jogo", partida: s.agora, a: 1, b: 0 })
  assert.equal((await t.agir({ acao: "formato", formato: { estilo: "escada" } }))[0], 400)
  // Voltar brings back the shape before.
  await t.ok({ acao: "voltar" })
  s = await t.ok({ acao: "voltar" })
  assert.equal(s.formato.estilo, "escada")
})

test("jogar de novo repete o formato do começo", () => {
  for (const pedido of [{ estilo: "rodizio", tam: 2, times: 5 }, { estilo: "pontos", tam: 1, times: 5 }, { estilo: "grupos", tam: 1, times: 5 }, { estilo: "escada", tam: 1, times: 5 }]) {
    const { s } = jogar(sorteio(5, pedido))
    const r = P.revanche(s)
    assert.equal(r.campeao, null)
    assert.equal(r.podio, undefined)
    assert.equal(r.partidas.length, s.partidas.length)
    assert.ok(r.partidas.every((p) => !p.jogos.length))
    assert.notEqual(r.agora, null)
  }
})

test("trocar de lugar vale em qualquer formato de times", () => {
  for (const pedido of [{ estilo: "grupos", tam: 1, times: 6 }, { tam: 1, times: 6, repescagem: true }, { estilo: "escada", tam: 1, times: 6 }]) {
    const s = sorteio(6, pedido)
    const r = P.trocarLugares(s, 0, 5)
    assert.equal(r.erro, undefined)
    const onde = (x, t) => x.partidas.filter((p) => p.a === t || p.b === t).map((p) => p.id)
    assert.deepEqual(onde(r.sorteio, 0), onde(s, 5))
  }
})

test("o plano bate com o sorteio", () => {
  for (const [n, f] of [[5, { tam: 1, times: 5 }], [6, { tam: 1, times: 6, repescagem: true }], [6, { estilo: "grupos", tam: 1, times: 6 }], [5, { estilo: "rodizio", tam: 2, times: 5 }], [4, { estilo: "pontos", tam: 1, times: 4, final: true }]]) {
    const { n: jogadas } = jogar(sorteio(n, f))
    assert.equal(T.plano({ ...f, melhorDe: 1 }).partidas, jogadas)
  }
  assert.equal(T.plano({ tam: 1, times: 5 }).diretos, 3)
  assert.equal(T.plano({ estilo: "grupos", tam: 1, times: 4 }), null)
})

test("as ideias pra cada tamanho de lista podem mesmo ser sorteadas", () => {
  assert.deepEqual(T.ideias(2), [])
  for (let n = 3; n <= 30; n++) {
    const ideias = T.ideias(n)
    assert.ok(ideias.length, `${n} na lista`)
    for (const { formato, jogam } of ideias) {
      const f = P.formatoDe(n, formato)
      assert.ok(f, `${n}: ${JSON.stringify(formato)}`)
      const s = P.sortear(gente(n), { ...f, reservas: formato.reservas, melhorDe: 1 }, n, DONO, agora)
      assert.equal(s.ordem.filter((l) => l !== DONO).length, jogam, `${n}: ${JSON.stringify(formato)}`)
    }
  }
  assert.equal(T.ideias(5)[0].formato.estilo, "rodizio")
})

test("the API loads as the Lambda has it: links turned into files, no package.json, so an ES module must be .mjs", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs")
  const { execFileSync } = await import("node:child_process")
  const { tmpdir } = await import("node:os")
  const { join } = await import("node:path")
  const pasta = mkdtempSync(join(tmpdir(), "sigma-lambda-"))
  try {
    // as deploy.yml copies it
    execFileSync("cp", ["-rL", `${import.meta.dirname}/.`, pasta])
    execFileSync(process.execPath, ["--no-experimental-detect-module", "--input-type=module", "-e", 'await import("./pareamento.mjs"); await import("./texto.mjs"); await import("./duelo.mjs"); await import("./corrida.mjs")'], { cwd: pasta, stdio: "pipe" })
  } finally {
    rmSync(pasta, { recursive: true, force: true })
  }
})
