// node --test infra/sigma/pareamento.test.mjs: the viewers' matches (pareamento.mjs). CI's zip leaves this file out.

import assert from "node:assert/strict"
import { test } from "node:test"
import { acaoDoDock, chave, comandoDoChat, CORES, PALETA, corDe, corPorId, definirNick, desequilibrio, desfazer, escolhas, formatoDe, formatos, ITEM, limparNick, limparNome, MAX_INSCRITOS, mudar, NICKS_MAX, paraODiscord, publico, revelacao, SIGMA_VITORIA, daVez, definirSerie, editarJogo, jogarAgora, registrarJogo, sortear, substituir, valores, vencer } from "./pareamento.mjs"
import { lerRank, valorDe } from "./rank-rl.mjs"
import { conta, idDe, publicas, registro } from "./disputas.mjs"

const DONO = "muanlartins"
const AGORA = new Date("2026-11-28T23:00:00Z")
const pessoas = (n) => Array.from({ length: n }, (_, i) => ({ login: `p${i + 1}`, nome: `P${i + 1}` }))
const resumo = (n) => formatos(n).map((o) => `${o.tam}v${o.tam}${o.luan ? "+L" : ""}:${o.times}${o.sobram ? `-${o.sobram}` : ""}`)

/** The Σ table in memory: the one item, written only on the version read, and each login's Σ. */
function tabela() {
  const t = { item: null, sigma: new Map(), escritas: 0 }
  t.ler = async () => (t.item ? structuredClone(t.item) : null)
  t.gravar = async (estado, antes) => {
    if ((t.item?.versao ?? null) !== antes) return false
    t.item = structuredClone({ ...estado, login: ITEM })
    t.escritas++
    return true
  }
  t.somar = async (logins, n) => logins.forEach((l) => t.sigma.set(l, (t.sigma.get(l) ?? 0) + n))
  // The draws kept for good (disputas.mjs), by id.
  t.disputas = new Map()
  t.arquivar = async (sorteio, extra) => t.disputas.set(idDe(sorteio), registro(sorteio, extra))
  return t
}
const chat = (t, comando, login, extra = {}) => comandoDoChat(t, comando, { login, nome: login.toUpperCase(), ...extra }, DONO, AGORA)
const dock = (t, corpo, semente = 7) => acaoDoDock(t, corpo, DONO, AGORA, () => semente)

test("the suggested formats: the least wasted (left out and byes) first, Luan in when one more closes a match", () => {
  // Under three, no draw: casuals with Luan.
  assert.deepEqual(resumo(1), [])
  assert.deepEqual(resumo(2), [])
  assert.deepEqual(resumo(3), ["2v2+L:2", "1v1:2-1"])
  assert.deepEqual(resumo(4), ["2v2:2", "1v1:4"])
  assert.deepEqual(resumo(5), ["3v3+L:2", "2v2:2-1", "1v1:4-1"])
  assert.deepEqual(resumo(6), ["3v3:2", "2v2:3", "1v1:6"])
  // Seven: a 3v3 with one drawn out (Luan, 2026-12-04).
  assert.deepEqual(resumo(7), ["3v3:2-1", "1v1:7", "2v2:3-1"])
  // Eight: the brackets Luan named, 2v2 or 1v1.
  assert.deepEqual(resumo(8), ["2v2:4", "1v1:8", "3v3:2-2"])
  assert.equal(formatos(8)[0].partidas, 3)
  assert.equal(formatos(8)[0].tipo, "torneio")
  assert.equal(formatos(6)[0].tipo, "partida")
  assert.deepEqual(formatos(0), [])
})

test("any format the list fits can be picked, Luan in a tournament too", () => {
  assert.deepEqual(escolhas(2), [])
  const sete = escolhas(7)
  assert.ok(sete.every((o) => o.jogadores <= 7 && o.sobram === 7 - o.jogadores))
  // Luan may join a tournament (a 2v2 bracket of four with 7 on the list), but it's never the suggestion
  assert.ok(sete.some((o) => o.luan && o.tam === 2 && o.times === 4 && o.sobram === 0))
  assert.ok(formatos(7).every((o) => !(o.luan && o.times > 2)))
  assert.deepEqual(formatoDe(7, { tam: 3, times: 2, luan: false }), { tam: 3, luan: false, times: 2, jogadores: 6, sobram: 1, partidas: 1, tipo: "partida" })
  assert.equal(formatoDe(7, { tam: 1, times: 4, luan: false }).sobram, 3)
  assert.equal(formatoDe(7, { tam: 2, times: 4, luan: false }), null) // eight players
  assert.equal(formatoDe(7, { tam: 1, times: 4, luan: true }).sobram, 4) // a tournament with Luan in it
  // A bare team size (an older dock): that size's suggestion.
  assert.equal(formatoDe(7, { tam: 2 }).times, 3)
})

test("a list too long for a bracket draws a bracket's worth and leaves the rest", () => {
  assert.deepEqual(resumo(30), ["3v3:8-6", "2v2:8-14", "1v1:8-22"])
  assert.deepEqual(resumo(20), ["3v3:6-2", "2v2:8-4", "1v1:8-12"])
  const f = formatos(30).find((o) => o.tam === 2)
  assert.equal(f.jogadores, 16)
})

test("the bracket: the first drawn meet the byes, and every match but the byes waits for a winner", () => {
  const c = chave(6)
  assert.deepEqual(c.filter((p) => p.rodada === 0).map((p) => [p.a, p.b]), [[0, null], [3, 4], [1, null], [2, 5]])
  assert.deepEqual(c.filter((p) => p.bye).map((p) => p.vencedor), [0, 1])
  assert.deepEqual(c.filter((p) => p.rodada === 1).map((p) => [p.a, p.b]), [[0, null], [1, null]])
  assert.equal(c.filter((p) => !p.bye).length, 5)
  assert.deepEqual(chave(2), [{ id: "0-0", rodada: 0, a: 0, b: 1, vencedor: null, bye: false, melhorDe: 1, jogos: [] }])
  assert.equal(chave(4, 3)[2].melhorDe, 3)
})

test("a draw: everyone drawn once, the roulette a place of each team in turn, Luan in only when he plays", () => {
  const f = formatos(5)[0]
  const s = sortear(pessoas(5), f, 42, DONO, AGORA)
  assert.equal(s.ordem.length, 6)
  assert.ok(s.ordem.includes(DONO))
  assert.deepEqual([...s.ordem].sort(), [...pessoas(5).map((p) => p.login), DONO].sort())
  // The roulette fills the first place of every team, then the second…
  assert.deepEqual(s.ordem, [0, 1, 2].flatMap((j) => s.times.map((t) => t.logins[j])))
  assert.equal(s.equilibrado, false)
  assert.equal(s.nomes[DONO], "Luan")
  for (const t of s.times) {
    assert.notEqual(t.capitao, DONO)
    assert.equal(t.nome, `Time ${s.nomes[t.capitao]}`)
  }
  assert.deepEqual(s.times.map((t) => [t.cor, t.detalhe]), [["J4", "J6"], ["D4", "D6"]])
  // The same seed, the same draw.
  assert.deepEqual(sortear(pessoas(5), f, 42, DONO, AGORA).ordem, s.ordem)
  const sem = sortear(pessoas(4), formatos(4)[0], 42, DONO, AGORA)
  assert.ok(!sem.ordem.includes(DONO))
  // 1v1: each team is the person, named as they are.
  const um = sortear(pessoas(4), formatos(4).find((o) => o.tam === 1), 1, DONO, AGORA)
  assert.deepEqual(um.times.map((t) => t.nome).sort(), ["P1", "P2", "P3", "P4"])
})

test("ranks as the chat types them", () => {
  const id = (t) => lerRank(t).id ?? lerRank(t).erro
  assert.equal(id("ouro 2"), "gold-2")
  assert.equal(id("Diamante III"), "diamond-3")
  assert.equal(id("d3"), "diamond-3")
  assert.equal(id("GC1"), "grand-champion-1")
  assert.equal(id("Grande Campeão 2"), "grand-champion-2")
  assert.equal(id("champ 3"), "champion-3")
  assert.equal(id("plat1"), "platinum-1")
  assert.equal(id("prata 3 div 4"), "silver-3")
  assert.equal(id("ssl"), "supersonic-legend")
  assert.equal(id("sem rank"), "unranked")
  assert.equal(id("gold-2"), "gold-2")
  assert.equal(id("ouro"), "numero")
  assert.equal(id("ouro 4"), "desconhecido")
  assert.equal(id("banana"), "desconhecido")
  assert.equal(id(""), "vazio")
  assert.equal(valorDe("bronze-1"), 1)
  assert.equal(valorDe("grand-champion-3"), 21)
  assert.equal(valorDe("supersonic-legend"), 22)
  assert.equal(valorDe("unranked"), null)
})

test("with ranks the teams come out even, and still vary from draw to draw", () => {
  // Six of 3v3: two Diamante 3, two Ouro 1, two Bronze 1, a split as even as can be has one of each per team.
  const gente = pessoas(6)
  const rk = (ids) => Object.fromEntries(gente.map((p, i) => [p.login, { rank: ids[i] }]))
  const ranks = rk(["diamond-3", "diamond-3", "gold-1", "gold-1", "bronze-1", "bronze-1"])
  const v = valores(gente.map((p) => p.login), ranks)
  const vistos = new Set()
  for (let semente = 1; semente <= 30; semente++) {
    const s = sortear(gente, formatos(6)[0], semente, DONO, AGORA, ranks)
    assert.equal(s.equilibrado, true)
    const somas = s.times.map((t) => t.logins.reduce((x, l) => x + v[l], 0))
    assert.equal(somas[0], somas[1])
    vistos.add(JSON.stringify(s.times.map((t) => [...t.logins].sort()).sort()))
    assert.deepEqual(s.ranks, Object.fromEntries(gente.map((p) => [p.login, ranks[p.login].rank])))
  }
  assert.ok(vistos.size > 1, "the same list should make different even teams")
  // Without ranks, or told not to, it's the draw as it was.
  assert.equal(sortear(gente, formatos(6)[0], 5, DONO, AGORA, {}).equilibrado, false)
  assert.equal(sortear(gente, formatos(6)[0], 5, DONO, AGORA, ranks, false).equilibrado, false)
  // A bracket of eight 2v2 teams: every team within one rank step of the others.
  const dezesseis = pessoas(16)
  const ids = ["bronze-2", "silver-1", "silver-3", "gold-1", "gold-2", "gold-3", "platinum-1", "platinum-2", "platinum-3", "diamond-1", "diamond-2", "diamond-3", "champion-1", "champion-3", "grand-champion-2", "supersonic-legend"]
  const r16 = Object.fromEntries(dezesseis.map((p, i) => [p.login, { rank: ids[i] }]))
  const f = formatos(16).find((o) => o.tam === 2)
  const s = sortear(dezesseis, f, 9, DONO, AGORA, r16)
  const v16 = valores(dezesseis.map((p) => p.login), r16)
  const somas = s.times.map((t) => t.logins.reduce((x, l) => x + v16[l], 0))
  assert.ok(Math.max(...somas) - Math.min(...somas) <= 2, `teams ${somas}`)
  // 1v1: the first round pairs people of close ranks.
  const oito = pessoas(8)
  const r8 = Object.fromEntries(oito.map((p, i) => [p.login, { rank: ["bronze-1", "bronze-2", "gold-1", "gold-2", "diamond-1", "diamond-2", "grand-champion-1", "grand-champion-2"][i] }]))
  const um = sortear(oito, formatos(8).find((o) => o.tam === 1), 4, DONO, AGORA, r8)
  const v8 = valores(oito.map((p) => p.login), r8)
  const lugares = um.times.map((t) => t.logins[0])
  assert.ok(desequilibrio(lugares, 1, 8, v8) <= 5, `first round gaps ${desequilibrio(lugares, 1, 8, v8)}`)
  // Whoever has no rank counts as the middle of the known ones.
  assert.deepEqual(valores(["a", "b", "c"], { a: { rank: "gold-1" }, b: { rank: "gold-3" } }), { a: 7, b: 9, c: 8 })
  assert.equal(valores(["a", "b"], { a: { rank: "gold-1" } }), null)
})

test("!rank from the chat and the dock, kept across days, shown for whoever is on the list", async () => {
  const t = tabela()
  assert.match(await chat(t, "rank", "p1"), /^Manda o seu rank de 2v2 pro sorteio equilibrar os times: !rank ouro 2/)
  assert.equal(await chat(t, "rank", "p1", { texto: "Diamante 2" }), "P1: Diamante 2, anotado pro sorteio.")
  assert.equal(await chat(t, "rank", "p1"), "P1 está como Diamante 2 no sorteio. Pra mudar: !rank e o seu rank de 2v2.")
  assert.equal(await chat(t, "rank", "p1", { texto: "plat" }), "Platina quanto? Manda o número também: !rank plat 2.")
  assert.match(await chat(t, "rank", "p1", { texto: "banana" }), /^Não entendi esse rank/)
  assert.match(await chat(t, "rank", "p1", { texto: "", de: "discord" }), /\/rank e o seu rank/)
  assert.equal(t.item.ranks.p1.rank, "diamond-2")
  assert.equal(t.item.ranks.p1.de, "chat")
  // Not on the list: not in the public state.
  assert.deepEqual((await dock(t, { acao: "rank", login: "muanlartins", rank: "champion-1" }))[1].ranks, { muanlartins: "champion-1" })
  await chat(t, "jogar", "p1")
  assert.deepEqual(publico(t.item, AGORA).ranks, { p1: "diamond-2", muanlartins: "champion-1" })
  assert.equal((await dock(t, { acao: "rank", login: "p1", rank: "gold-9" }))[1].erro, "Esse rank não existe.")
  await dock(t, { acao: "rank", login: "p1", rank: "gold-3" })
  assert.equal(t.item.ranks.p1.de, "painel")
  await dock(t, { acao: "rank", login: "p1", rank: null })
  assert.equal(t.item.ranks.p1, undefined)
  await chat(t, "rank", "p2", { texto: "gc 3" })
  // A new day empties the list, not the ranks.
  const amanha = new Date(+AGORA + 86_400_000)
  const r = await comandoDoChat(t, "jogar", { login: "p2", nome: "P2" }, DONO, amanha)
  assert.equal(r, "P2 entrou no sorteio. Na lista: 1. Com 3 sai partida privada; até lá, a gente joga casual.")
  assert.deepEqual(publico(t.item, amanha).ranks, { p2: "grand-champion-3", muanlartins: "champion-1" })
})

test("the dock's draw balances by the ranks it knows, unless told not to", async () => {
  const t = tabela()
  const ids = ["diamond-3", "diamond-3", "gold-1", "gold-1", "bronze-1", "bronze-1"]
  for (const [i, p] of pessoas(6).entries()) {
    await chat(t, "jogar", p.login)
    await chat(t, "rank", p.login, { texto: lerRank(ids[i]).id })
  }
  const [, e] = await dock(t, { acao: "sortear", formato: { tam: 3 } })
  assert.equal(e.sorteio.equilibrado, true)
  assert.equal(Object.keys(e.sorteio.ranks).length, 6)
  await dock(t, { acao: "encerrar" })
  for (const p of pessoas(6)) await chat(t, "jogar", p.login)
  const [, sem] = await dock(t, { acao: "sortear", formato: { tam: 3 }, equilibrar: false })
  assert.equal(sem.sorteio.equilibrado, false)
})

test("a rank said after the draw shows on its teams, which stay as drawn", async () => {
  const t = tabela()
  for (const p of pessoas(4)) await chat(t, "jogar", p.login)
  await chat(t, "rank", "zeca", { texto: "gc 1" })
  const [, e] = await dock(t, { acao: "sortear", formato: { tam: 2 } })
  const { login } = pessoas(4)[0]
  assert.equal(e.sorteio.ranks[login], undefined)
  await chat(t, "rank", login, { texto: "ouro 2" })
  assert.equal(t.item.sorteio.ranks[login], "gold-2")
  assert.equal(publico(t.item, AGORA).sorteio.ranks[login], "gold-2")
  assert.deepEqual(t.item.sorteio.times, e.sorteio.times)
  await dock(t, { acao: "rank", login, rank: "diamond-1" })
  assert.equal(t.item.sorteio.ranks[login], "diamond-1")
  await dock(t, { acao: "rank", login, rank: null })
  assert.equal(login in t.item.sorteio.ranks, false)
  // Someone outside the draw: only their kept rank.
  assert.equal(t.item.sorteio.ranks.zeca, undefined)
  assert.equal(t.item.ranks.zeca.rank, "grand-champion-1")
})

test("winners go up the bracket, the final's is the champion, and a wrong click can be taken back", () => {
  let s = sortear(pessoas(8), formatos(8)[1], 3, DONO, AGORA) // 1v1, eight
  assert.equal(vencer(s, "1-0", "a").erro, "Essa partida ainda não tem os dois times.")
  const r = vencer(s, "0-0", "b")
  assert.deepEqual(r.ganhadores, s.times[s.partidas[0].b].logins)
  s = r.sorteio
  assert.equal(vencer(s, "0-0", "a").erro, "Essa partida já tem vencedor.")
  assert.equal(s.partidas.find((p) => p.id === "1-0").a, s.partidas[0].b)
  s = vencer(s, "0-1", "a").sorteio
  s = vencer(s, "1-0", "a").sorteio
  // Taking back a match whose next was played takes that one back too, its Σ with it.
  const tudo = desfazer(s, "0-0")
  assert.equal(tudo.sorteio.partidas.find((p) => p.id === "1-0").vencedor, null)
  assert.deepEqual(tudo.sigma.map((x) => x.n), [-SIGMA_VITORIA, -SIGMA_VITORIA])
  const volta = desfazer(s, "1-0")
  assert.equal(volta.sorteio.partidas.find((p) => p.id === "2-0").a, null)
  for (const id of ["0-2", "0-3", "1-1", "2-0"]) s = vencer(s, id, "a").sorteio
  assert.notEqual(s.campeao, null)
  assert.equal(s.campeao, s.partidas.find((p) => p.id === "2-0").vencedor)
})

test("names from the chat: one line, no @, short", () => {
  assert.equal(limparNome("  @@Os   Brabos\n do RL  "), "Os Brabos do RL")
  assert.equal(limparNome("x".repeat(40)).length, 24)
  assert.equal(limparNome("   "), "")
})

test("!jogar and !sair: the list, once each, the bot's line with the count", async () => {
  const t = tabela()
  assert.equal(await chat(t, "jogar", "ana"), "ANA entrou no sorteio. Na lista: 1. Com 3 sai partida privada; até lá, a gente joga casual.")
  assert.equal(await comandoDoChat(t, "jogar", { login: "bia", nome: "Bia" }, DONO, AGORA), "Bia entrou no sorteio. Na lista: 2. Com 3 sai partida privada; até lá, a gente joga casual.")
  assert.equal(await chat(t, "jogar", "ana"), "ANA já está no sorteio. Na lista: 2. Com 3 sai partida privada; até lá, a gente joga casual.")
  assert.equal(await chat(t, "jogar", DONO), "Eu entro quando precisar pra fechar os times.")
  assert.equal(await chat(t, "sair", "ana"), "ANA saiu do sorteio. Na lista: 1.")
  assert.equal(await chat(t, "sair", "ana"), "ANA não estava no sorteio.")
  assert.equal(await comandoDoChat(t, "jogar", { login: "não vale" }, DONO, AGORA), "Não deu pra saber quem mandou. Tenta de novo.")
  // A name that isn't theirs (someone else's display name) shows as their login.
  assert.equal(await comandoDoChat(t, "jogar", { login: "caio", nome: "Outro" }, DONO, AGORA), "caio entrou no sorteio. Na lista: 2. Com 3 sai partida privada; até lá, a gente joga casual.")
})

test("two !jogar at the same moment both land", async () => {
  const t = tabela()
  const ler = t.ler
  let pausa = true
  // Both read the empty list before either writes.
  const lidos = []
  t.ler = async () => {
    const v = await ler()
    if (pausa) {
      lidos.push(v)
      if (lidos.length < 2) await new Promise((r) => setTimeout(r, 5))
      else pausa = false
    }
    return v
  }
  await Promise.all([chat(t, "jogar", "ana"), chat(t, "jogar", "bia")])
  assert.deepEqual(t.item.inscritos.map((i) => i.login).sort(), ["ana", "bia"])
})

test("a new day starts with an empty list", async () => {
  const t = tabela()
  await chat(t, "jogar", "ana")
  const amanha = new Date(AGORA.getTime() + 24 * 3600_000)
  assert.equal(publico(t.item, amanha).inscritos.length, 0)
  assert.equal(publico(t.item, AGORA).inscritos.length, 1)
})

test("the list has a ceiling", async () => {
  const t = tabela()
  for (let i = 0; i < MAX_INSCRITOS; i++) await chat(t, "jogar", `p${i}`)
  assert.match(await chat(t, "jogar", "mais1"), /cheia/)
})

test("the dock draws: the drawn leave the list, a draw on screen must end before the next", async () => {
  const t = tabela()
  for (const p of pessoas(5)) await chat(t, "jogar", p.login)
  const [st, corpo] = await dock(t, { acao: "sortear", formato: { tam: 3 } })
  assert.equal(st, 200)
  assert.equal(corpo.sorteio.formato.luan, true)
  assert.equal(corpo.inscritos.length, 0)
  assert.equal(corpo.sorteio.ordem.length, 6)
  await chat(t, "jogar", "nova")
  assert.deepEqual((await dock(t, { acao: "sortear", formato: { tam: 1 } }))[1], { erro: "Ainda tem um sorteio na tela: encerra ele antes." })
  const [, fim] = await dock(t, { acao: "encerrar" })
  assert.equal(fim.sorteio, null)
  assert.equal(t.item.anteriores.length, 1)
  assert.deepEqual(fim.inscritos.map((i) => i.login), ["nova"])
})

test("a format the list doesn't allow is refused", async () => {
  const t = tabela()
  for (const p of pessoas(4)) await chat(t, "jogar", p.login)
  const [st, corpo] = await dock(t, { acao: "sortear", formato: { tam: 3 } })
  assert.equal(st, 400)
  assert.match(corpo.erro, /formato/)
  // Two on the list: casual with Luan, no draw.
  const dois = tabela()
  for (const p of pessoas(2)) await chat(dois, "jogar", p.login)
  assert.equal((await dock(dois, { acao: "sortear", formato: { tam: 1 } }))[1].erro, "Com menos de 3 na lista é casual: o sorteio começa com 3.")
})

test("a redraw, before any match, from the same list minus whoever left", async () => {
  const t = tabela()
  for (const p of pessoas(5)) await chat(t, "jogar", p.login)
  await dock(t, { acao: "sortear", formato: { tam: 3 } })
  // 3v3 doesn't close with four, so the suggestion for four: 2v2, Luan narrating.
  const [st, corpo] = await dock(t, { acao: "refazer", tirar: ["p1"], formato: { tam: 3 } }, 9)
  assert.equal(st, 200)
  assert.deepEqual([corpo.sorteio.formato.tam, corpo.sorteio.formato.luan], [2, false])
  assert.ok(!corpo.sorteio.ordem.includes("p1"))
  assert.equal(corpo.inscritos.length, 0)
  // Three of those: the team size stays when it still closes (2v2, now with Luan in).
  const [, outro] = await dock(t, { acao: "refazer", tirar: ["p2"], formato: { tam: 2 } }, 11)
  assert.deepEqual([outro.sorteio.formato.tam, outro.sorteio.formato.luan], [2, true])
  assert.equal(outro.sorteio.inscritos.length, 3)
  assert.equal((await dock(t, { acao: "refazer", tirar: ["p3", "p4", "p5"], formato: { tam: 2 } }))[1].erro, "Sobrou gente de menos pra sortear.")
  await dock(t, { acao: "vencer", partida: "0-0", lado: "a" })
  assert.match((await dock(t, { acao: "refazer", formato: { tam: 2 } }))[1].erro, /decidida/)
})

test("a win gives the winners Σ (never Luan), taking it back takes them back", async () => {
  const t = tabela()
  for (const p of pessoas(3)) await chat(t, "jogar", p.login)
  const [, d] = await dock(t, { acao: "sortear", formato: { tam: 2 } }, 5)
  const vencedores = d.sorteio.times[0].logins
  const [st, depois] = await dock(t, { acao: "vencer", partida: "0-0", lado: "a" })
  assert.equal(st, 200)
  assert.equal(depois.sorteio.campeao, 0)
  for (const l of vencedores) assert.equal(t.sigma.get(l), l === DONO ? undefined : SIGMA_VITORIA)
  assert.ok(!t.sigma.has(DONO))
  // Over: the chat can't rename it any more, but Luan can still take the win back.
  await dock(t, { acao: "desfazer", partida: "0-0" })
  for (const l of vencedores) if (l !== DONO) assert.equal(t.sigma.get(l), 0)
})

test("!time: only each team's first drawn, filtered names; no !cor any more", async () => {
  const t = tabela()
  for (const p of pessoas(4)) await chat(t, "jogar", p.login)
  assert.equal(await chat(t, "time", "p1", { texto: "Os Brabos" }), "Nenhum time sorteado agora.")
  const [, d] = await dock(t, { acao: "sortear", formato: { tam: 2 } })
  const [a, b] = d.sorteio.times
  const outro = a.logins.find((l) => l !== a.capitao)
  assert.equal(await chat(t, "time", outro, { texto: "X" }), "Quem escolhe o nome é o primeiro sorteado de cada time.")
  assert.equal(await chat(t, "time", a.capitao, { texto: "" }), "Pra dar nome ao seu time: !time e o nome.")
  assert.equal(await chat(t, "time", a.capitao, { texto: "Os Brabos" }), `Agora o time de ${a.capitao.toUpperCase()} é “Os Brabos”.`)
  assert.equal(await chat(t, "time", a.capitao, { texto: "Bando de viado" }), "Esse nome não passou no filtro. Tenta outro.")
  assert.equal(t.item.sorteio.times[0].nome, "Os Brabos")
  // The teams' colours aren't picked (2026-12-11): !cor says nothing and changes nothing.
  assert.equal(await chat(t, "cor", b.capitao, { texto: "j4" }), "")
  assert.equal(t.item.sorteio.times[1].cor, b.cor)
  // Luan names any team from the dock.
  const [st, r] = await dock(t, { acao: "nomear", time: 1, nome: "Visitantes" })
  assert.equal(st, 200)
  assert.equal(r.sorteio.times[1].nome, "Visitantes")
})

test("the dock adds and takes people by hand", async () => {
  const t = tabela()
  await dock(t, { acao: "adicionar", login: "@Zeca", nome: "Zeca" })
  assert.deepEqual(t.item.inscritos.map((i) => [i.login, i.nome]), [["zeca", "Zeca"]])
  assert.equal((await dock(t, { acao: "adicionar", login: DONO }))[0], 400)
  await dock(t, { acao: "tirar", login: "zeca" })
  assert.equal(t.item.inscritos.length, 0)
  assert.equal((await dock(t, { acao: "explodir" }))[0], 400)
})

test("mudar gives up after too many clashes rather than looping", async () => {
  const t = tabela()
  t.gravar = async () => false
  await assert.rejects(mudar(t, (e) => ({ estado: { ...e, inscritos: [{ login: "a" }] } })), /muitas escritas/)
})

test("the Discord server hears of a draw only once its roulette is over, and its hints say /time", async () => {
  const t = tabela()
  for (const l of ["ana", "bia", "caio", "duda"]) await chat(t, "jogar", l)
  const [, e] = await dock(t, { acao: "sortear", formato: { tam: 2 } })
  const s = e.sorteio
  assert.equal(Date.parse(s.revela) - Date.parse(s.em), revelacao(4))
  assert.equal(paraODiscord("sortear", e, AGORA), null)
  const depois = new Date(Date.parse(s.revela) + 1)
  assert.deepEqual(paraODiscord("sortear", e, depois), { sorteio: s, sigmaVitoria: SIGMA_VITORIA })
  assert.equal(paraODiscord("tirar", e, depois), null)
  assert.equal(paraODiscord("vencer", { ...e, sorteio: null }, depois), null)
  // The dock's "discord" action changes nothing.
  const escritas = t.escritas
  const [status, igual] = await dock(t, { acao: "discord" })
  assert.equal(status, 200)
  assert.deepEqual(igual.sorteio, s)
  assert.equal(t.escritas, escritas)
  const capitao = s.times[0].capitao
  assert.match(await chat(t, "time", capitao, { de: "discord" }), /\/time e o nome/)
  assert.match(await chat(t, "time", capitao), /!time e o nome/)
})

test("the dock draws a format leaving someone out: they're drawn at random and stay on the list", async () => {
  const t = tabela()
  for (const p of pessoas(7)) await chat(t, "jogar", p.login)
  const [st, e] = await dock(t, { acao: "sortear", formato: { tam: 3, times: 2, luan: false } })
  assert.equal(st, 200)
  assert.equal(e.sorteio.ordem.length, 6)
  assert.ok(!e.sorteio.ordem.includes(DONO))
  assert.equal(e.inscritos.length, 1)
  assert.deepEqual(e.sorteio.fora, e.inscritos.map((i) => i.login))
  assert.equal((await dock(t, { acao: "encerrar" }))[0], 200)
  assert.equal((await dock(t, { acao: "sortear", formato: { tam: 1, times: 2, luan: true } }))[1].erro, "Com menos de 3 na lista é casual: o sorteio começa com 3.")
})

test("substitutions: someone from outside takes a place, two of different teams swap, Luan can come in or out", () => {
  const s = sortear(pessoas(6), formatoDe(6, { tam: 3, times: 2, luan: false }), 5, DONO, AGORA)
  const [a, b] = s.times
  // The captain leaves: who comes in names the team from then on, and the drawn name follows them.
  let r = substituir(s, a.capitao, "zeca", "Zeca", DONO, "ouro-2")
  assert.equal(r.erro, undefined)
  let x = r.sorteio
  assert.deepEqual(x.times[0].logins, a.logins.map((l) => (l === a.capitao ? "zeca" : l)))
  assert.equal(x.times[0].capitao, "zeca")
  assert.equal(x.times[0].nome, "Time Zeca")
  assert.equal(x.nomes.zeca, "Zeca")
  assert.equal(x.ranks.zeca, "ouro-2")
  assert.ok(x.ordem.includes("zeca") && !x.ordem.includes(a.capitao))
  assert.ok(x.inscritos.some((i) => i.login === "zeca") && !x.inscritos.some((i) => i.login === a.capitao))
  // A name Luan or the chat gave stays.
  x = { ...x, times: x.times.map((t, i) => (i === 1 ? { ...t, nome: "Os Brabos" } : t)) }
  const outro = b.logins.find((l) => l !== b.capitao)
  r = substituir(x, b.capitao, "zeca", null, DONO)
  assert.deepEqual(r.sorteio.times[1].logins, b.logins.map((l) => (l === b.capitao ? "zeca" : l)))
  assert.ok(r.sorteio.times[0].logins.includes(b.capitao))
  assert.equal(r.sorteio.times[1].nome, "Os Brabos")
  assert.equal(r.sorteio.times[1].capitao, "zeca")
  assert.equal(r.sorteio.times[0].capitao, b.capitao)
  assert.equal(substituir(x, outro, b.capitao, null, DONO).erro, "Esses dois já estão no mesmo time.")
  assert.equal(substituir(x, "ninguem", "zeca", null, DONO).erro, "Quem sai não está em nenhum time.")
  // Luan in for someone who left, then out again.
  const luan = substituir(x, outro, DONO, null, DONO).sorteio
  assert.equal(luan.formato.luan, true)
  assert.equal(luan.nomes[DONO], "Luan")
  assert.ok(!luan.inscritos.some((i) => i.login === DONO))
  const sem = substituir(luan, DONO, "bia", "Bia", DONO).sorteio
  assert.equal(sem.formato.luan, false)
  assert.ok(sem.times[1].logins.includes("bia"))
})

test("the dock's substitution takes the newcomer off the list, keeps the results, and a rematch plays the same teams again", async () => {
  const t = tabela()
  for (const p of pessoas(5)) await chat(t, "jogar", p.login)
  const [, d] = await dock(t, { acao: "sortear", formato: { tam: 2, times: 2, luan: false } })
  const fora = d.inscritos[0].login
  const sai = d.sorteio.times[0].logins[1]
  const [st, e] = await dock(t, { acao: "substituir", sai, entra: fora })
  assert.equal(st, 200)
  assert.equal(e.inscritos.length, 0)
  assert.ok(e.sorteio.times[0].logins.includes(fora))
  assert.equal(e.sorteio.nomes[fora], d.inscritos[0].nome)
  assert.equal((await dock(t, { acao: "substituir", sai: fora, entra: "não vale" }))[1].erro, "Esse login não vale.")
  assert.equal((await dock(t, { acao: "revanche" }))[1].erro, "Esse sorteio ainda não acabou.")
  const [, venceu] = await dock(t, { acao: "vencer", partida: "0-0", lado: "a" })
  assert.equal(t.sigma.get(fora), SIGMA_VITORIA)
  assert.equal((await dock(t, { acao: "substituir", sai: fora, entra: "zeca" }))[1].erro, "Nenhum sorteio aberto.")
  const [, de] = await dock(t, { acao: "revanche" })
  assert.equal(de.sorteio.id, venceu.sorteio.id)
  assert.equal(de.sorteio.campeao, null)
  assert.deepEqual(de.sorteio.times, venceu.sorteio.times)
  assert.ok(de.sorteio.partidas.every((p) => p.vencedor === null))
  assert.equal(de.sorteio.revanches, 1)
  assert.equal(t.item.anteriores[0].campeao, 0)
  assert.notEqual(paraODiscord("substituir", de, new Date(Date.parse(de.sorteio.revela) + 1)), null)
})

test("a series: games with their goals, the side that wins enough takes it, no draws, no game counted twice", () => {
  let s = sortear(pessoas(4), { ...formatoDe(4, { tam: 2, times: 2, luan: false }), melhorDe: 3 }, 2, DONO, AGORA)
  assert.equal(s.formato.melhorDe, 3)
  assert.equal(s.agora, "0-0")
  assert.equal(registrarJogo(s, "0-0", 2, 2).erro, "Não tem empate no Rocket League: confere o placar.")
  assert.equal(registrarJogo(s, "0-0", "", 1).erro, "Põe os gols dos dois times.")
  let r = registrarJogo(s, "0-0", 3, 1, "guid-1")
  assert.deepEqual(r.sigma, [])
  s = r.sorteio
  assert.equal(registrarJogo(s, "0-0", 1, 0, "guid-1").erro, "Esse jogo já foi anotado.")
  s = registrarJogo(s, "0-0", 0, 2).sorteio
  assert.equal(s.campeao, null)
  r = registrarJogo(s, "0-0", 4, 3)
  s = r.sorteio
  assert.equal(s.campeao, 0)
  assert.equal(s.agora, null)
  assert.deepEqual(r.sigma, [{ logins: s.times[0].logins, n: SIGMA_VITORIA }])
  assert.match(registrarJogo(s, "0-0", 1, 0).erro, /já acabou/)
  // Game 3 was really 3–4: 1–2 so far, the series open again, the Σ back.
  r = editarJogo(s, "0-0", 2, 3, 4)
  assert.equal(r.sorteio.campeao, 1)
  assert.deepEqual(r.sigma.map((x) => x.n), [-SIGMA_VITORIA, SIGMA_VITORIA])
  r = editarJogo(s, "0-0", 2, null)
  assert.equal(r.sorteio.campeao, null)
  assert.equal(r.sorteio.partidas[0].jogos.length, 2)
  assert.deepEqual(r.sigma, [{ logins: s.times[0].logins, n: -SIGMA_VITORIA }])
})

test("the series' length per match or for all, and a shorter one someone already won is theirs", () => {
  let s = sortear(pessoas(8), formatoDe(8, { tam: 1, times: 8, luan: false }), 3, DONO, AGORA)
  s = definirSerie(s, null, 3).sorteio
  assert.ok(s.partidas.every((p) => p.melhorDe === 3))
  s = definirSerie(s, "2-0", 5).sorteio
  assert.equal(s.partidas.find((p) => p.id === "2-0").melhorDe, 5)
  s = registrarJogo(s, "0-0", 1, 0).sorteio
  const r = definirSerie(s, "0-0", 1)
  assert.equal(r.sorteio.partidas[0].vencedor, r.sorteio.partidas[0].a)
  assert.equal(r.sigma[0].n, SIGMA_VITORIA)
  assert.equal(definirSerie(r.sorteio, "0-0", 3).erro, "Essa partida já acabou.")
  assert.equal(definirSerie(s, "0-0", 4).erro, "A série é de 1, 3, 5 ou 7 jogos.")
})

test("Luan picks the match to play; once it's decided, the next to play is the first pending", () => {
  let s = sortear(pessoas(8), formatoDe(8, { tam: 1, times: 8, luan: false }), 3, DONO, AGORA)
  assert.equal(s.agora, "0-0")
  assert.equal(jogarAgora(s, "1-0").erro, "Essa partida ainda não tem os dois times.")
  s = jogarAgora(s, "0-2").sorteio
  assert.equal(daVez(s), "0-2")
  s = registrarJogo(s, "0-2", 2, 1).sorteio
  assert.equal(s.agora, "0-0")
  assert.equal(jogarAgora(s, "0-2").erro, "Essa partida já acabou.")
})

test("the dock's series: a game from the game, a correction that starts the next matches over, Σ following", async () => {
  const t = tabela()
  for (const p of pessoas(4)) await chat(t, "jogar", p.login)
  const [, d] = await dock(t, { acao: "sortear", formato: { tam: 1, times: 4, luan: false, melhorDe: 1 } })
  assert.equal(d.sorteio.formato.melhorDe, 1)
  const time = (s, id, l) => s.times[s.partidas.find((p) => p.id === id)[l]].logins
  await dock(t, { acao: "jogo", partida: "0-0", a: 2, b: 0, origem: "g1" })
  await dock(t, { acao: "jogo", partida: "0-1", a: 1, b: 3, origem: "g2" })
  assert.equal((await dock(t, { acao: "jogo", partida: "0-1", a: 1, b: 3, origem: "g2" }))[1].erro, "Essa partida já acabou: edita um jogo dela pra mudar.")
  const [, semi] = await dock(t, { acao: "jogo", partida: "1-0", a: 5, b: 4 })
  const campeao = time(semi.sorteio, "1-0", "a")
  assert.equal(semi.sorteio.campeao, semi.sorteio.partidas[0].vencedor)
  assert.equal(t.sigma.get(campeao[0]), 2 * SIGMA_VITORIA)
  // The first game was 0–2: the other side goes through, the final starts over.
  const [, corrigido] = await dock(t, { acao: "editar-jogo", partida: "0-0", jogo: 0, a: 0, b: 2 })
  assert.equal(corrigido.sorteio.campeao, null)
  assert.deepEqual(corrigido.sorteio.partidas.find((p) => p.id === "1-0").jogos, [])
  assert.equal(t.sigma.get(campeao[0]), 0)
  assert.equal(corrigido.sorteio.agora, "1-0")
  const [st] = await dock(t, { acao: "jogar", partida: "1-0" })
  assert.equal(st, 200)
})

test("every draw is kept for good: its games with each player's numbers and the MVP, a redraw marked, a rematch its own", async () => {
  const t = tabela()
  for (const p of pessoas(6)) await chat(t, "jogar", p.login)
  const [, primeiro] = await dock(t, { acao: "sortear", formato: { tam: 3, times: 2, luan: false, melhorDe: 3 } })
  const [, d] = await dock(t, { acao: "refazer" }, 9)
  assert.equal(t.disputas.get(idDe(primeiro.sorteio)).refeito, true)
  assert.equal(conta(t.disputas.get(idDe(primeiro.sorteio))), false)
  const [a, b] = d.sorteio.times.map((x) => x.logins)
  const jogadores = [
    { login: a[0], nome: "A0", lado: "a", gols: 2, assistencias: 0, defesas: 1, chutes: 3, pontos: 420 },
    { login: a[1], nome: "A1", lado: "a", gols: 1, assistencias: 1, defesas: 0, chutes: 2, pontos: 500 },
    { login: "intruso", nome: "Fulano", lado: "a", gols: 0, assistencias: 0, defesas: 0, chutes: 0, pontos: 90 },
    { login: b[0], nome: "B0", lado: "b", gols: 1, assistencias: 0, defesas: 4, chutes: 1, pontos: 610 },
  ]
  const em = +AGORA - 3_600_000
  await dock(t, { acao: "jogo", partida: "0-0", a: 3, b: 1, origem: "g1", jogadores, em })
  let k = t.disputas.get(idDe(d.sorteio))
  assert.equal(conta(k), true)
  const [jogo] = k.partidas[0].jogos
  assert.equal(jogo.em, em)
  // The MVP is the winning side's most points; a login not in the match is only a name.
  assert.deepEqual(jogo.jogadores.filter((j) => j.mvp).map((j) => j.login), [a[1]])
  assert.equal(jogo.jogadores[2].login, null)
  assert.deepEqual(k.inscritos.sort(), pessoas(6).map((p) => p.login).sort())
  await dock(t, { acao: "jogo", partida: "0-0", a: 2, b: 0, origem: "g2" })
  k = t.disputas.get(idDe(d.sorteio))
  assert.equal(k.campeao, k.partidas[0].vencedor)
  // A game noted by hand without a time is now's.
  assert.equal(k.partidas[0].jogos[1].em, +AGORA)
  const [, r] = await dock(t, { acao: "revanche" })
  assert.equal(t.disputas.size, 3)
  assert.deepEqual(publicas([...t.disputas.values()]).map((x) => x.id), [idDe(d.sorteio)])
  assert.equal(conta(t.disputas.get(idDe(r.sorteio))), false)
})

test("nicks: an in-game name tied to a login from the dock, kept across days, public, not news for Discord", async () => {
  const t = tabela()
  const [st, e] = await dock(t, { acao: "nick", nick: "  DirectLion5518 ", login: "@PaulinhoGC8" })
  assert.equal(st, 200)
  assert.deepEqual(e.nicks, { DirectLion5518: "paulinhogc8" })
  assert.equal(paraODiscord("nick", t.item, AGORA), null)
  // The name stays as the game writes it, without control characters, at most 32.
  assert.equal(limparNick("Panzer IV.\u0000\n"), "Panzer IV.")
  assert.equal(limparNick("胖的 傾斜"), "胖的 傾斜")
  assert.equal(limparNick("x".repeat(40)).length, 32)
  assert.equal((await dock(t, { acao: "nick", nick: " ", login: "p1" }))[1].erro, "Diz o nick do jogo.")
  assert.equal((await dock(t, { acao: "nick", nick: "Fulano", login: "não vale" }))[1].erro, "Esse login não vale.")
  await dock(t, { acao: "nick", nick: "Panzer IV.", login: "duoiinggoo" })
  // A new day keeps them, as the ranks.
  const amanha = new Date(+AGORA + 86_400_000)
  assert.deepEqual(publico(t.item, amanha).nicks, { DirectLion5518: "paulinhogc8", "Panzer IV.": "duoiinggoo" })
  // Set again, it moves; null or "" unties it.
  await dock(t, { acao: "nick", nick: "DirectLion5518", login: "paulinhogc8" })
  assert.deepEqual(Object.keys(t.item.nicks), ["Panzer IV.", "DirectLion5518"])
  await dock(t, { acao: "nick", nick: "Panzer IV.", login: null })
  await dock(t, { acao: "nick", nick: "Ninguém", login: "" })
  assert.deepEqual(t.item.nicks, { DirectLion5518: "paulinhogc8" })
  // An item from before nicks has none.
  assert.deepEqual(publico({ ...t.item, nicks: undefined }, AGORA).nicks, {})
  // The map has a ceiling: the oldest go.
  let estado = { nicks: {} }
  for (let i = 0; i < NICKS_MAX + 5; i++) estado = definirNick(estado, `Nick_${i}`, `p${i}`).estado
  assert.equal(Object.keys(estado.nicks).length, NICKS_MAX)
  assert.equal(estado.nicks.Nick_4, undefined)
  assert.equal(estado.nicks[`Nick_${NICKS_MAX + 4}`], `p${NICKS_MAX + 4}`)
})

test("a substitution mid-series: the games noted keep who played them, the next ones count whoever came in, Luan too", async () => {
  const t = tabela()
  for (const p of pessoas(4)) await chat(t, "jogar", p.login)
  const [, d] = await dock(t, { acao: "sortear", formato: { tam: 2, times: 2, luan: false, melhorDe: 3 } })
  const [a, b] = d.sorteio.times.map((x) => x.logins)
  const numeros = { gols: 1, assistencias: 0, defesas: 0, chutes: 1, pontos: 100 }
  const jogo1 = [...a.map((l) => ({ login: l, nome: l.toUpperCase(), lado: "a", ...numeros })), ...b.map((l) => ({ login: l, nome: l.toUpperCase(), lado: "b", ...numeros }))]
  await dock(t, { acao: "jogo", partida: "0-0", a: 2, b: 1, origem: "g1", jogadores: jogo1 })
  // a[1] dropped: Luan plays in their place from game 2 on.
  const [st, e] = await dock(t, { acao: "substituir", sai: a[1], entra: DONO })
  assert.equal(st, 200)
  assert.deepEqual(e.sorteio.times[0].logins, [a[0], DONO])
  assert.equal(e.sorteio.formato.luan, true)
  const p = e.sorteio.partidas[0]
  assert.equal(p.jogos.length, 1)
  assert.deepEqual(p.jogos[0].jogadores.map((j) => j.login), [...a, ...b])
  assert.equal(e.sorteio.agora, "0-0")
  const jogo2 = jogo1.map((j) => (j.login === a[1] ? { ...j, login: DONO, nome: "Luan" } : j))
  const [, f] = await dock(t, { acao: "jogo", partida: "0-0", a: 3, b: 0, origem: "g2", jogadores: jogo2 })
  const [, j2] = f.sorteio.partidas[0].jogos
  assert.deepEqual(j2.jogadores.map((j) => j.login), [a[0], DONO, ...b])
  assert.equal(f.sorteio.campeao, 0)
  // Σ to the viewers of the winning team as it is now, never Luan.
  assert.equal(t.sigma.get(a[0]), SIGMA_VITORIA)
  assert.equal(t.sigma.get(DONO), undefined)
})

test("the colour grid (each team's default, the draws from before) still reads; the dock picks none any more", async () => {
  assert.equal(PALETA.length, 105)
  assert.equal(new Set(PALETA.map((c) => c.id)).size, 105)
  assert.equal(PALETA.filter((c) => c.primaria).length, 90)
  assert.deepEqual(["A1", "A7", "J4", "D4"].map((id) => [PALETA.find((c) => c.id === id).nome, PALETA.find((c) => c.id === id).hex]), [["branco", "#e5e5e5"], ["preto", "#050505"], ["azul", "#0061ff"], ["laranja", "#ff9f00"]])
  assert.deepEqual(CORES.map((c) => c.id), ["J4", "D4", "G5", "L4", "E4", "N4", "B4", "I4"])
  assert.equal(corPorId("azul").id, "J4")
  assert.equal(corDe("Azul Escuro").id, "J5")
  assert.equal(corDe("ciano").id, "I4")
  assert.equal(corDe("p9"), null)
  const t = tabela()
  for (const login of ["ana", "bia", "caio", "duda"]) await dock(t, { acao: "adicionar", login })
  const [, r] = await dock(t, { acao: "sortear", formato: { tam: 2, times: 2, luan: false } })
  assert.equal(r.cores.find((c) => c.id === "laranja").hex, "#ff9f00")
  assert.equal((await dock(t, { acao: "colorir", time: 0, cor: "K6" }))[0], 400)
})

test("the latest draw's players come back on the list (substitutes in, Luan out), from the open draw or the last put away", async () => {
  const t = tabela()
  assert.equal((await dock(t, { acao: "trazer" }))[1].erro, "Não tem sorteio anterior.")
  for (const p of pessoas(3)) await chat(t, "jogar", p.login)
  const [, d] = await dock(t, { acao: "sortear", formato: { tam: 2, times: 2, luan: true } })
  assert.equal(d.inscritos.length, 0)
  // Someone new comes in for a drawn player: the newcomer plays, the one who left doesn't come back.
  const sai = d.sorteio.times.flatMap((t) => t.logins).find((l) => l !== DONO)
  await dock(t, { acao: "substituir", sai, entra: "zeca", nome: "Zeca" })
  const [, aberto] = await dock(t, { acao: "trazer" })
  const esperado = aberto.sorteio.times.flatMap((x) => x.logins).filter((l) => l !== DONO)
  assert.deepEqual(aberto.inscritos.map((i) => i.login).sort(), [...esperado].sort())
  assert.ok(!aberto.inscritos.some((i) => i.login === sai || i.login === DONO))
  assert.equal(aberto.inscritos.find((i) => i.login === "zeca").nome, "Zeca")
  assert.equal((await dock(t, { acao: "trazer" }))[1].erro, "Os jogadores do último sorteio já estão na lista.")
  // Put away and the list emptied: they come from the last draw kept, with their names, after whoever typed !jogar.
  await dock(t, { acao: "encerrar" })
  await dock(t, { acao: "limpar" })
  await chat(t, "jogar", "novato")
  const [, e] = await dock(t, { acao: "trazer" })
  assert.deepEqual(e.inscritos.map((i) => i.login), ["novato", ...esperado])
  assert.equal(e.inscritos.find((i) => i.login === "zeca").nome, "Zeca")
  assert.deepEqual(e.ultimos.map((x) => x.login), esperado)
  // And they draw again, as anyone on the list.
  assert.equal((await dock(t, { acao: "sortear", formato: { tam: 2, times: 2, luan: false } }))[0], 200)
})

test("a 3rd place match: the semifinals' losers, before the final, never the champion's", async () => {
  const { terceiroLugar } = await import("./pareamento.mjs")
  const ins = ["a1", "a2", "b1", "b2", "c1", "c2", "d1", "d2"].map((login) => ({ login, nome: login }))
  let s = sortear(ins, formatoDe(8, { tam: 2, times: 4, luan: false }), 7, "muanlartins", new Date(), {}, false)
  assert.equal(terceiroLugar(sortear(ins.slice(0, 6), formatoDe(6, { tam: 2, times: 3, luan: false }), 7, "muanlartins", new Date(), {}, false), true).erro !== undefined, true)
  s = terceiroLugar(s, true).sorteio
  const t = s.partidas.find((p) => p.terceiro)
  assert.deepEqual([t.a, t.b], [null, null])
  s = vencer(s, "0-0", "a").sorteio
  s = vencer(s, "0-1", "b").sorteio
  const t2 = s.partidas.find((p) => p.terceiro)
  const semi = (id) => s.partidas.find((p) => p.id === id)
  assert.deepEqual([t2.a, t2.b], [semi("0-0").b, semi("0-1").a])
  // the 3rd place match comes before the final
  assert.equal(s.agora, "terceiro")
  s = vencer(s, "terceiro", "a").sorteio
  assert.equal(s.campeao, null)
  assert.equal(s.agora, "1-0")
  const fim = vencer(s, "1-0", "a")
  assert.equal(fim.sorteio.campeao, semi("0-0").vencedor)
  // undoing a semifinal starts the 3rd place match over, its Σ back
  const volta = desfazer(fim.sorteio, "0-1")
  assert.equal(volta.sorteio.partidas.find((p) => p.terceiro).vencedor, null)
  assert.ok(volta.sigma.some((x) => x.n < 0))
  // the final first, then the 3rd place: the champion is set and the draw stays open for it
  let f = terceiroLugar(vencer(vencer(sortear(ins, formatoDe(8, { tam: 2, times: 4, luan: false }), 7, "muanlartins", new Date(), {}, false), "0-0", "a").sorteio, "0-1", "a").sorteio, true).sorteio
  f = vencer(jogarAgora(f, "1-0").sorteio, "1-0", "b").sorteio
  assert.notEqual(f.campeao, null)
  assert.equal(f.agora, "terceiro")
  // and from the dock once the final is already over: the draw opens again for it
  const tab = tabela()
  for (const i of ins) await chat(tab, "jogar", i.login)
  await dock(tab, { acao: "sortear", formato: { tam: 2, times: 4, luan: false } })
  for (const id of ["0-0", "0-1", "1-0"]) await dock(tab, { acao: "vencer", partida: id, lado: "a" })
  const [st, depois] = await dock(tab, { acao: "terceiro" })
  assert.equal(st, 200)
  assert.equal(depois.sorteio.agora, "terceiro")
  assert.equal((await dock(tab, { acao: "vencer", partida: "terceiro", lado: "b" }))[0], 200)
})

test("the 3rd place match picked with the format: in the draw from the start, kept by a redraw, never in 3 teams", async () => {
  const tab = tabela()
  for (const l of ["a1", "a2", "b1", "b2", "c1", "c2", "d1", "d2"]) await chat(tab, "jogar", l)
  const [st, e] = await dock(tab, { acao: "sortear", formato: { tam: 2, times: 4, luan: false }, terceiro: true })
  assert.equal(st, 200)
  assert.ok(e.sorteio.partidas.some((p) => p.terceiro))
  const [, r] = await dock(tab, { acao: "refazer", formato: { tam: 2, times: 4, luan: false } })
  assert.ok(r.sorteio.partidas.some((p) => p.terceiro))
  // three teams have one real semifinal: the draw goes on without it
  const tres = tabela()
  for (const l of ["a1", "a2", "b1", "b2", "c1", "c2"]) await chat(tres, "jogar", l)
  const [st3, e3] = await dock(tres, { acao: "sortear", formato: { tam: 2, times: 3, luan: false }, terceiro: true })
  assert.equal(st3, 200)
  assert.ok(!e3.sorteio.partidas.some((p) => p.terceiro))
})

// --- The bolão ---------------------------------------------------------------------------------------------------

const { abrirPalpites, bolao, lerPalpite, palpitar, PREMIO_BOLAO, rankingDoBolao } = await import("./pareamento.mjs")
/** A 2v2 match of exp0nja, hartzws (blue, a) against lufe, o_jkxss (orange, b), or a bracket of four 1v1 teams. */
function dupla(melhorDe = 1) {
  const ins = ["exp0nja", "hartzws", "lufe", "o_jkxss"].map((login) => ({ login, nome: login === "exp0nja" ? "Exp0nja" : login }))
  const s = sortear(ins, { ...formatoDe(4, { tam: 2, times: 2, luan: false }), melhorDe }, 7, DONO, AGORA, {}, false)
  s.times = [
    { ...s.times[0], nome: "Time exp0nja", logins: ["exp0nja", "hartzws"], capitao: "exp0nja" },
    { ...s.times[1], nome: "Os Brabos", logins: ["lufe", "o_jkxss"], capitao: "lufe" },
  ]
  return s
}
/** The table with that match drawn (through the dock), for the routes. */
async function mesaDupla(melhorDe = 1) {
  const t = tabela()
  t.item = { versao: 1, dia: "2026-11-28", inscritos: [], sorteio: dupla(melhorDe), anteriores: [], ranks: {}, nicks: {} }
  return t
}
const palpite = (t, login, texto, quando = AGORA) => palpitar(t, { login, nome: login.toUpperCase(), texto }, DONO, quando)
const depois = (min) => new Date(+AGORA + min * 60_000)

test("a palpite: azul is a, laranja b, a team by its name or a player, a reversed score is the named side's win", () => {
  const s = dupla()
  const ler = (texto) => {
    const r = lerPalpite(s, texto, "zeca", DONO)
    return r.erro ?? `${r.vence} ${r.a}-${r.b}`
  }
  assert.equal(ler("azul 2-1"), "a 2-1")
  assert.equal(ler("laranja 3x0"), "b 0-3")
  assert.equal(ler("Laranja 0-3"), "b 0-3")
  assert.equal(ler("azul 1-2"), "a 2-1")
  assert.equal(ler("exp0nja 4:2"), "a 4-2")
  assert.equal(ler("time exp0nja 2 a 1"), "a 2-1")
  assert.equal(ler("os brabos 5 3"), "b 3-5")
  assert.equal(ler("@O_JKXSS 2-1"), "b 1-2")
  assert.equal(ler("2-1 pro hartzws"), "a 2-1")
  // two named, each takes its number
  assert.equal(ler("exp0nja 1-2 lufe"), "b 1-2")
  assert.equal(lerPalpite(s, "azul 3-1", "zeca", DONO).texto, "Time exp0nja 3–1 Os Brabos")
  assert.equal(lerPalpite(s, "azul 3-1", "zeca", DONO).partida, "0-0")
})

test("a palpite's score: an MD1's goals (no draw, up to 20), a series' games won", () => {
  const um = dupla(1)
  assert.match(lerPalpite(um, "azul 2-2", "zeca", DONO).erro, /empate/)
  assert.match(lerPalpite(um, "azul 21-3", "zeca", DONO).erro, /até 20/)
  assert.equal(lerPalpite(um, "azul 20-19", "zeca", DONO).a, 20)
  assert.match(lerPalpite(um, "azul", "zeca", DONO).erro, /Faltou o placar/)
  assert.match(lerPalpite(um, "3-1", "zeca", DONO).erro, /Qual time/)
  assert.match(lerPalpite(um, "flamengo 3-1", "zeca", DONO).erro, /Qual time/)
  const md3 = dupla(3)
  assert.equal(lerPalpite(md3, "azul 2-1", "zeca", DONO).a, 2)
  assert.equal(lerPalpite(md3, "laranja 2-0", "zeca", DONO).b, 2)
  assert.match(lerPalpite(md3, "azul 3-1", "zeca", DONO).erro, /MD3: quem vence faz 2/)
  assert.match(lerPalpite(md3, "azul 1-0", "zeca", DONO).erro, /MD3/)
  assert.equal(lerPalpite(dupla(5), "azul 3-2", "zeca", DONO).b, 2)
})

test("palpites refused: Luan, a player of the match, no draw, a closed match", async () => {
  const s = dupla()
  assert.match(lerPalpite(s, "azul 2-1", DONO, DONO).erro, /fico de fora/)
  assert.match(lerPalpite(s, "laranja 2-1", "hartzws", DONO).erro, /Quem joga/)
  assert.match(lerPalpite(null, "azul 2-1", "zeca", DONO).erro, /Nenhuma partida/)
  assert.match(lerPalpite(abrirPalpites(s, "0-0", false, AGORA).sorteio, "azul 2-1", "zeca", DONO).erro, /Nenhuma partida/)
  assert.match(lerPalpite(registrarJogo(s, "0-0", 1, 0).sorteio, "azul 2-1", "zeca", DONO).erro, /Nenhuma partida/)
  const t = tabela()
  assert.deepEqual(await palpite(t, "zeca", "azul 2-1"), [200, { ok: false, erro: "Nenhuma partida aberta pra palpite agora." }])
  assert.equal((await palpite(t, "Não é login", "azul 2-1"))[0], 400)
})

test("one palpite per person per match, a new one replaces it; the bolão counts them", async () => {
  const t = await mesaDupla()
  const [st, r] = await palpite(t, "zeca", "azul 2-1")
  assert.equal(st, 200)
  assert.deepEqual(r, { ok: true, texto: "Time exp0nja 2–1 Os Brabos", partida: "0-0", vence: "a", a: 2, b: 1, trocou: false })
  assert.equal((await palpite(t, "zeca", "laranja 3-0", depois(1)))[1].trocou, true)
  await palpite(t, "bia", "laranja 3-0", depois(2))
  await palpite(t, "duda", "azul 4-1", depois(3))
  const s = t.item.sorteio
  assert.deepEqual(Object.keys(s.palpites["0-0"]).sort(), ["bia", "duda", "zeca"])
  assert.deepEqual(s.palpites["0-0"].zeca, { nome: "ZECA", vence: "b", a: 0, b: 3, em: depois(1).toISOString() })
  const b = publico(t.item, AGORA).bolao
  assert.equal(b.premio, PREMIO_BOLAO)
  assert.equal(b.vez, "0-0")
  assert.deepEqual(b.partidas["0-0"], {
    aberto: true,
    total: 3,
    a: 1,
    b: 2,
    placares: [
      { placar: "0-3", n: 2 },
      { placar: "4-1", n: 1 },
    ],
    ultimos: [
      { login: "duda", nome: "DUDA", a: 4, b: 1, vence: "a", pontos: null },
      { login: "bia", nome: "BIA", a: 0, b: 3, vence: "b", pontos: null },
      { login: "zeca", nome: "ZECA", a: 0, b: 3, vence: "b", pontos: null },
    ],
  })
  assert.equal(b.ganhadores, null)
  // the same again writes nothing
  const escritas = t.escritas
  await palpite(t, "duda", "azul 4-1", depois(4))
  assert.equal(t.escritas, escritas)
})

test("scoring: the exact score 3, the winner 1, else 0; an MD1 by its goals, a series by its games", () => {
  let s = dupla()
  s.palpites = { "0-0": { a1: { nome: "A1", vence: "a", a: 3, b: 1, em: AGORA.toISOString() }, a2: { nome: "A2", vence: "a", a: 2, b: 1, em: AGORA.toISOString() }, a3: { nome: "A3", vence: "b", a: 1, b: 3, em: AGORA.toISOString() } } }
  s = registrarJogo(s, "0-0", 3, 1, null, { em: +AGORA + 60_000 }).sorteio
  assert.deepEqual(rankingDoBolao(s).map((x) => [x.login, x.pontos, x.exatos, x.acertos, x.palpites]), [["a1", 3, 1, 1, 1], ["a2", 1, 0, 1, 1], ["a3", 0, 0, 0, 1]])
  // a series: games won, whatever the goals
  let md3 = dupla(3)
  md3.palpites = { "0-0": { a1: { nome: "A1", vence: "b", a: 1, b: 2, em: AGORA.toISOString() }, a2: { nome: "A2", vence: "b", a: 0, b: 2, em: AGORA.toISOString() } } }
  for (const [a, b] of [[5, 0], [1, 2], [0, 3]]) md3 = registrarJogo(md3, "0-0", a, b, null, { em: +AGORA + 60_000 }).sorteio
  assert.deepEqual(rankingDoBolao(md3).map((x) => [x.login, x.pontos]), [["a1", 3], ["a2", 1]])
  // a walkover has no score: the winner only
  const wo = vencer(dupla(), "0-0", "a").sorteio
  wo.palpites = { "0-0": { a1: { nome: "A1", vence: "a", a: 1, b: 0, em: AGORA.toISOString() } } }
  assert.equal(rankingDoBolao(wo)[0].pontos, 1)
})

test("closing: the dock closes and reopens, the first game closes it for good, a palpite after it doesn't count", async () => {
  const t = await mesaDupla()
  await palpite(t, "zeca", "azul 2-1")
  const [st, e] = await dock(t, { acao: "palpites", partida: "0-0", aberto: false })
  assert.equal(st, 200)
  assert.equal(e.bolao.partidas["0-0"].aberto, false)
  assert.equal(e.bolao.partidas["0-0"].total, 1)
  assert.equal(e.sorteio.palpitesFechados["0-0"], AGORA.toISOString())
  assert.match((await palpite(t, "bia", "azul 2-1", depois(1)))[1].erro, /Nenhuma partida/)
  // closing again changes nothing; reopening takes palpites again
  const escritas = t.escritas
  await dock(t, { acao: "palpites", partida: "0-0", aberto: false })
  assert.equal(t.escritas, escritas)
  const [, aberto] = await dock(t, { acao: "palpites", partida: "0-0", aberto: true })
  assert.equal(aberto.bolao.partidas["0-0"].aberto, true)
  assert.equal(aberto.sorteio.palpitesFechados["0-0"], undefined)
  assert.equal((await palpite(t, "bia", "azul 2-1", depois(1)))[1].ok, true)
  // the first game closes it, as of the game's end (noted a bit later); a palpite made after that end never counts
  await acaoDoDock(t, { acao: "jogo", partida: "0-0", a: 2, b: 1, em: +depois(5) }, DONO, depois(7))
  assert.equal(t.item.sorteio.palpitesFechados["0-0"], depois(5).toISOString())
  const s = structuredClone(t.item.sorteio)
  s.palpites["0-0"].tarde = { nome: "TARDE", vence: "a", a: 2, b: 1, em: depois(6).toISOString() }
  assert.deepEqual(rankingDoBolao(s).map((x) => x.login), ["bia", "zeca"])
  // and undoing it doesn't reopen it, nor can the dock while a game is there
  const [, desfeito] = await dock(t, { acao: "desfazer", partida: "0-0" })
  assert.equal(desfeito.bolao.partidas["0-0"].aberto, false)
  await dock(t, { acao: "jogo", partida: "0-0", a: 2, b: 1 })
  assert.equal((await dock(t, { acao: "palpites", partida: "0-0", aberto: true }))[0], 400)
})

test("the prize: the leaders get 10 Σ when the tournament ends (a tie splits it), taken back by a Desfazer", async () => {
  const t = await mesaDupla()
  await palpite(t, "zeca", "azul 2-1")
  await palpite(t, "bia", "azul 3-0")
  await palpite(t, "duda", "laranja 2-1")
  const [, e] = await dock(t, { acao: "jogo", partida: "0-0", a: 2, b: 1 })
  // zeca exact (3), bia the winner (1): zeca alone
  assert.deepEqual(e.bolao.ganhadores, [{ login: "zeca", nome: "ZECA", sigma: PREMIO_BOLAO }])
  assert.deepEqual(e.bolao.ranking.map((x) => [x.login, x.pontos]), [["zeca", 3], ["bia", 1], ["duda", 0]])
  assert.deepEqual(e.bolao.partidas["0-0"].ultimos.find((x) => x.login === "zeca").pontos, 3)
  assert.equal(t.sigma.get("zeca"), PREMIO_BOLAO)
  assert.equal(t.sigma.get("bia"), undefined)
  // editing the game to 3-0 moves the prize to bia
  await dock(t, { acao: "editar-jogo", partida: "0-0", jogo: 0, a: 3, b: 0 })
  assert.equal(t.sigma.get("zeca"), 0)
  assert.equal(t.sigma.get("bia"), PREMIO_BOLAO)
  // undoing the result takes it back
  const [, d] = await dock(t, { acao: "desfazer", partida: "0-0" })
  assert.equal(d.bolao.ganhadores, null)
  assert.equal(t.sigma.get("bia"), 0)
  // a tie splits it, rounded up; nobody with a point, nobody gets it
  const s = dupla()
  s.palpites = { "0-0": { a1: { nome: "A1", vence: "a", a: 2, b: 1, em: AGORA.toISOString() }, a2: { nome: "A2", vence: "a", a: 2, b: 1, em: AGORA.toISOString() }, a3: { nome: "A3", vence: "a", a: 2, b: 1, em: AGORA.toISOString() } } }
  assert.deepEqual(bolao(registrarJogo(s, "0-0", 2, 1).sorteio).ganhadores.map((x) => x.sigma), [4, 4, 4])
  assert.deepEqual(bolao(registrarJogo(s, "0-0", 0, 1).sorteio).ganhadores, [])
})

test("a bracket's bolão: the next match takes palpites, the prize waits for the 3rd place match, a semifinal undone drops the final's", async () => {
  const t = tabela()
  for (const l of ["a1", "a2", "b1", "b2", "c1", "c2", "d1", "d2"]) await chat(t, "jogar", l)
  const [, e] = await dock(t, { acao: "sortear", formato: { tam: 2, times: 4, luan: false }, terceiro: true })
  assert.equal(e.bolao.vez, "0-0")
  assert.ok(!e.bolao.partidas["1-0"])
  await palpite(t, "zeca", "azul 1-0")
  // the first match closes (the scene shows it live): palpites go to the next
  await dock(t, { acao: "palpites", partida: "0-0", aberto: false })
  assert.equal((await palpite(t, "zeca", "laranja 1-0"))[1].partida, "0-1")
  await dock(t, { acao: "vencer", partida: "0-0", lado: "a" })
  await dock(t, { acao: "vencer", partida: "0-1", lado: "b" })
  // the 3rd place match first, then the final
  assert.equal((await palpite(t, "zeca", "azul 2-1"))[1].partida, "terceiro")
  await dock(t, { acao: "vencer", partida: "terceiro", lado: "a" })
  const [, f] = await palpite(t, "bia", "azul 3-2")
  assert.equal(f.partida, "1-0")
  assert.ok(t.item.sorteio.palpites["1-0"].bia)
  // a semifinal undone: the final's teams change, its palpites go
  await dock(t, { acao: "desfazer", partida: "0-1" })
  assert.equal(t.item.sorteio.palpites["1-0"], undefined)
  await dock(t, { acao: "vencer", partida: "0-1", lado: "b" })
  await dock(t, { acao: "vencer", partida: "terceiro", lado: "a" })
  await palpite(t, "bia", "azul 3-2")
  const [, fim] = await dock(t, { acao: "vencer", partida: "1-0", lado: "a" })
  assert.notEqual(fim.sorteio.campeao, null)
  // zeca: 0-0 and 0-1 right (1 each, no score; the 3rd place's went with the undone semifinal) = 2; bia: the final, 1
  assert.deepEqual(fim.bolao.ranking.map((x) => [x.login, x.pontos]), [["zeca", 2], ["bia", 1]])
  assert.deepEqual(fim.bolao.ganhadores, [{ login: "zeca", nome: "ZECA", sigma: PREMIO_BOLAO }])
  assert.equal(t.sigma.get("zeca"), PREMIO_BOLAO)
  // undoing the final un-finishes the tournament: the prize goes back
  await dock(t, { acao: "desfazer", partida: "1-0" })
  assert.equal(t.sigma.get("zeca"), 0)
})

test("a redraw drops the palpites, a rematch starts a fresh bolão (the prize stays), a series' length changed drops its own", async () => {
  const t = await mesaDupla()
  await palpite(t, "zeca", "azul 2-1")
  // a series' length changed: those palpites were about something else
  const [, md] = await dock(t, { acao: "serie", partida: "0-0", melhorDe: 3 })
  assert.equal(md.sorteio.palpites["0-0"], undefined)
  await palpite(t, "zeca", "azul 2-1")
  t.item.sorteio.inscritos = ["exp0nja", "hartzws", "lufe", "o_jkxss"].map((login) => ({ login, nome: login }))
  const [, r] = await dock(t, { acao: "refazer", formato: { tam: 2, times: 2, luan: false } })
  assert.equal(r.sorteio.palpites, undefined)
  assert.equal(r.bolao.partidas["0-0"].total, 0)
  // played to the end, then a rematch
  await palpite(t, "zeca", "azul 2-0")
  await dock(t, { acao: "jogo", partida: "0-0", a: 3, b: 0 })
  await dock(t, { acao: "jogo", partida: "0-0", a: 2, b: 1 })
  assert.equal(t.sigma.get("zeca"), PREMIO_BOLAO)
  const [, rev] = await dock(t, { acao: "revanche" })
  assert.equal(rev.sorteio.palpites, undefined)
  assert.equal(rev.bolao.ganhadores, null)
  assert.equal(rev.bolao.partidas["0-0"].aberto, true)
  assert.equal(t.sigma.get("zeca"), PREMIO_BOLAO)
})

// --- The dock's corrections by hand (2026-12-12) -------------------------------------------------------------------

test("a missing game put in its place: a series decided 2–0 that was 2–1, never one that would have ended before", async () => {
  const { inserirJogo } = await import("./pareamento.mjs")
  const ins = ["a1", "a2", "b1", "b2"].map((login) => ({ login, nome: login }))
  let s = sortear(ins, { ...formatoDe(4, { tam: 2, times: 2, luan: false }), melhorDe: 3 }, 7, DONO, AGORA, {}, false)
  s = registrarJogo(s, "0-0", 3, 1, null, { em: 1000 }).sorteio
  s = registrarJogo(s, "0-0", 2, 0, null, { em: 3000 }).sorteio
  assert.equal(s.campeao, s.partidas[0].a)
  // 12-11's semifinal: game 2 was the other side's 4–3, lost
  const r = inserirJogo(s, "0-0", 1, 3, 4)
  assert.deepEqual(r.sorteio.partidas[0].jogos.map((j) => [j.a, j.b]), [[3, 1], [3, 4], [2, 0]])
  assert.equal(r.sorteio.partidas[0].jogos[1].em, 2000)
  assert.equal(r.sorteio.campeao, s.partidas[0].a)
  assert.deepEqual(r.sigma, [])
  // a third win for a before the last game can't be
  assert.match(inserirJogo(s, "0-0", 2, 1, 0).erro, /já teria acabado no jogo 2/)
  assert.equal(inserirJogo(s, "0-0", 0, 0, 2).sorteio.campeao, s.partidas[0].a)
})

test("a game's score turned round: the series and its Σ follow", async () => {
  const { inverterJogo } = await import("./pareamento.mjs")
  const ins = ["a1", "b1"].map((login) => ({ login, nome: login }))
  let s = sortear([...ins, { login: "c1", nome: "c1" }].slice(0, 2), { tam: 1, times: 2, luan: false, jogadores: 2, sobram: 0, partidas: 1, tipo: "partida" }, 7, DONO, AGORA, {}, false)
  const jogadores = [
    { login: s.times[0].logins[0], nome: "X", lado: "a", gols: 2, pontos: 300 },
    { login: s.times[1].logins[0], nome: "Y", lado: "b", gols: 1, pontos: 200 },
  ]
  const r1 = registrarJogo(s, "0-0", 2, 1, "g", { jogadores })
  s = r1.sorteio
  assert.equal(s.campeao, 0)
  const r = inverterJogo(s, "0-0", 0)
  assert.equal(r.sorteio.campeao, 1)
  const j = r.sorteio.partidas[0].jogos[0]
  assert.deepEqual([j.a, j.b, j.origem], [1, 2, "g"])
  assert.deepEqual(j.jogadores.map((x) => [x.nome, x.lado, !!x.mvp]), [["X", "b", true], ["Y", "a", false]])
  assert.deepEqual(r.sigma.map((x) => x.n), [-SIGMA_VITORIA, SIGMA_VITORIA])
})

test("a game moved to the match it belonged to: both series follow", async () => {
  const { moverJogo } = await import("./pareamento.mjs")
  const ins = pessoas(4)
  let s = sortear(ins, formatoDe(4, { tam: 1, times: 4, luan: false }), 7, DONO, AGORA, {}, false)
  // noted on 0-0 while 0-1 was being played
  s = registrarJogo(s, "0-0", 3, 2, "g1").sorteio
  assert.equal(s.partidas.find((p) => p.id === "0-0").vencedor, s.partidas[0].a)
  const r = moverJogo(s, "0-0", 0, "0-1")
  const de = r.sorteio.partidas.find((p) => p.id === "0-0")
  const para = r.sorteio.partidas.find((p) => p.id === "0-1")
  assert.deepEqual([de.vencedor, de.jogos.length], [null, 0])
  assert.deepEqual([para.vencedor, para.jogos[0].origem], [para.a, "g1"])
  // and turned round on the way
  const virado = moverJogo(s, "0-0", 0, "0-1", true).sorteio.partidas.find((p) => p.id === "0-1")
  assert.equal(virado.vencedor, virado.b)
  assert.equal(moverJogo(s, "0-0", 0, "1-0").erro, "Essa partida ainda não tem os dois times.")
})

test("a walkover mid-series: its games kept, turned to the other side or taken back", () => {
  const ins = ["a1", "b1"].map((login) => ({ login, nome: login }))
  let s = sortear(ins, { tam: 1, times: 2, luan: false, jogadores: 2, sobram: 0, partidas: 1, tipo: "partida", melhorDe: 5 }, 7, DONO, AGORA, {}, false)
  s = registrarJogo(s, "0-0", 3, 1).sorteio
  const wo = vencer(s, "0-0", "b")
  assert.deepEqual([wo.sorteio.campeao, wo.sorteio.partidas[0].wo, wo.sorteio.partidas[0].jogos.length], [1, "b", 1])
  // a game can't be added to it, but its games can still be edited, and the walkover stays
  assert.equal(registrarJogo(wo.sorteio, "0-0", 1, 0).erro, "Essa partida já acabou: edita um jogo dela pra mudar.")
  assert.equal(editarJogo(wo.sorteio, "0-0", 0, 4, 1).sorteio.campeao, 1)
  const outro = vencer(wo.sorteio, "0-0", "a")
  assert.equal(outro.sorteio.campeao, 0)
  const sem = vencer(outro.sorteio, "0-0", null)
  assert.deepEqual([sem.sorteio.campeao, sem.sorteio.partidas[0].wo], [null, undefined])
  assert.equal(desfazer(wo.sorteio, "0-0").sorteio.partidas[0].wo, undefined)
})

test("the teams by hand: a player moved, taken out, put in; two teams' places in the bracket swapped", async () => {
  const { moverJogador, tirarDoTime, colocarNoTime, trocarLugares } = await import("./pareamento.mjs")
  const ins = ["a1", "a2", "b1", "b2", "c1", "c2", "d1", "d2"].map((login) => ({ login, nome: login }))
  const s = sortear(ins, formatoDe(8, { tam: 2, times: 4, luan: false }), 7, DONO, AGORA, {}, false)
  const [x, y] = s.times[0].logins
  const movido = moverJogador(s, x, 1, DONO).sorteio
  assert.deepEqual(movido.times[0].logins, [y])
  assert.equal(movido.times[1].logins.length, 3)
  assert.equal(movido.times[0].capitao, s.times[0].capitao === x ? y : s.times[0].capitao)
  assert.match(moverJogador(movido, y, 2, DONO).erro, /ficaria vazio/)
  const tirado = tirarDoTime(s, x, DONO).sorteio
  assert.deepEqual(tirado.times[0].logins, [y])
  assert.ok(!tirado.ordem.includes(x))
  const comLuan = colocarNoTime(tirado, 0, DONO, "", DONO).sorteio
  assert.deepEqual(comLuan.times[0].logins, [y, DONO])
  assert.equal(comLuan.formato.luan, true)
  assert.equal(comLuan.times[0].capitao, y)
  assert.match(colocarNoTime(comLuan, 1, y, "", DONO).erro, /já está num time/)
  // places: team 0 and the team it meets swap, so 0 meets someone else
  const p0 = s.partidas.find((p) => p.id === "0-0")
  const outro = s.partidas.find((p) => p.id === "0-1").a
  const trocado = trocarLugares(s, p0.a, outro).sorteio
  assert.deepEqual([trocado.partidas[0].a, trocado.partidas[1].a], [outro, p0.a])
  const jogou = registrarJogo(s, "0-0", 1, 0).sorteio
  assert.match(trocarLugares(jogou, p0.a, outro).erro, /já jogou/)
})

test("Voltar: each dock action taken back, newest first, its Σ the other way, the list as it was, the palpites kept", async () => {
  const t = tabela()
  for (const p of pessoas(5)) await chat(t, "jogar", p.login)
  await chat(t, "jogar", "fora")
  const [, d] = await dock(t, { acao: "sortear", formato: { tam: 2, times: 2, luan: false, melhorDe: 1 } })
  assert.equal(d.historico[0].acao, "sortear")
  assert.equal(d.historico[0].rotulo, "Sorteio")
  assert.ok(!("antes" in d.historico[0]))
  const ganham = d.sorteio.times[0].logins
  const [, j] = await dock(t, { acao: "jogo", partida: "0-0", a: 3, b: 1, origem: "g1" })
  assert.equal(j.historico[0].rotulo, `${d.sorteio.times[0].nome} × ${d.sorteio.times[1].nome}: 3 × 1`)
  assert.equal(j.historico[0].origem, "g1")
  assert.equal(t.sigma.get(ganham[0]), SIGMA_VITORIA)
  // someone typed !jogar since: they stay through every Voltar
  await chat(t, "jogar", "novato")
  // a stale id (another dock already went back) changes nothing
  assert.equal((await dock(t, { acao: "voltar", id: "velho" }))[1].erro, "Isso já voltou (ou mudou outra coisa): olha o histórico de novo.")
  const [, v1] = await dock(t, { acao: "voltar", id: j.historico[0].id })
  assert.deepEqual(v1.sorteio.partidas[0].jogos, [])
  assert.equal(v1.sorteio.campeao, null)
  assert.equal(t.sigma.get(ganham[0]), 0)
  assert.equal(v1.historico[0].acao, "sortear")
  const [, v2] = await dock(t, { acao: "voltar", id: v1.historico[0].id })
  assert.equal(v2.sorteio, null)
  assert.deepEqual(v2.inscritos.map((i) => i.login).sort(), [...pessoas(5).map((p) => p.login), "fora", "novato"].sort())
  assert.equal((await dock(t, { acao: "voltar" }))[1].erro, "Nada pra voltar.")
  // the draw taken back is kept as a redraw, never shown
  assert.equal([...t.disputas.values()].find((x) => x.id.startsWith(d.sorteio.id)).refeito, true)
})

test("Voltar keeps the chat's palpites made since; the history has a ceiling, the newest step always kept", async () => {
  const { anotarPalpite, guardarPasso, voltar } = await import("./pareamento.mjs")
  const ins = ["a1", "b1"].map((login) => ({ login, nome: login }))
  const s = sortear(ins, { tam: 1, times: 2, luan: false, jogadores: 2, sobram: 0, partidas: 1, tipo: "partida" }, 7, DONO, AGORA, {}, false)
  let e = { inscritos: [], sorteio: s, anteriores: [], historico: [] }
  e = guardarPasso(e, { ...e, sorteio: jogarAgora(s, "0-0").sorteio }, "jogar", { partida: "0-0" }, [], AGORA)
  e = anotarPalpite(e, "zé", "zé", "azul 2-1").estado
  const r = voltar(e, e.historico[0].id)
  assert.ok(r.sorteio === undefined && r.estado.sorteio.palpites["0-0"]["zé"])
  let h = { inscritos: [], sorteio: s, anteriores: [], historico: [] }
  for (let i = 0; i < 40; i++) h = guardarPasso(h, { ...h }, "jogar", { partida: "0-0" }, [], AGORA)
  assert.equal(h.historico.length, 15)
  const grande = { ...s, enorme: "x".repeat(200_000) }
  const g = guardarPasso({ ...h, sorteio: grande }, { ...h, sorteio: grande }, "jogar", { partida: "0-0" }, [], AGORA)
  assert.equal(g.historico.length, 1)
})

test("the dock's new actions through the API: refused without an open draw, noted in the history", async () => {
  const t = tabela()
  for (const p of pessoas(4)) await chat(t, "jogar", p.login)
  assert.equal((await dock(t, { acao: "mover-jogador", login: "p1", time: 1 }))[1].erro, "Nenhum sorteio aberto.")
  const [, d] = await dock(t, { acao: "sortear", formato: { tam: 2, times: 2, luan: false } })
  const x = d.sorteio.times[0].logins[0]
  const [, m] = await dock(t, { acao: "mover-jogador", login: x, time: 1 })
  assert.equal(m.historico[0].rotulo, `${x.toUpperCase()} pro ${m.sorteio.times[1].nome}`)
  const [, c] = await dock(t, { acao: "colocar", login: "muanlartins", time: 0 })
  assert.equal(c.historico[0].rotulo, `Pôs Luan no ${c.sorteio.times[0].nome}`)
  const [, tl] = await dock(t, { acao: "trocar-lugares", x: 0, y: 1 })
  assert.deepEqual([tl.sorteio.partidas[0].a, tl.sorteio.partidas[0].b], [1, 0])
  const [, v] = await dock(t, { acao: "voltar", id: tl.historico[0].id })
  assert.deepEqual([v.sorteio.partidas[0].a, v.sorteio.partidas[0].b], [0, 1])
})

test("montar: teams made by hand, no draw, of different sizes, anyone in them (Luan, 2026-12-31: 2v4)", async () => {
  const t = tabela()
  await chat(t, "jogar", "ana")
  await chat(t, "jogar", "fica")
  const [st, d] = await dock(t, { acao: "montar", times: [{ nome: "Os Dois", logins: ["muanlartins", "@Ana"] }, { logins: ["b1", "b2", "b3", "b4"] }], formato: { melhorDe: 3 } })
  assert.equal(st, 200)
  const s = d.sorteio
  assert.deepEqual(s.times.map((x) => [x.nome, x.capitao, x.logins.length]), [["Os Dois", "ana", 2], ["Time b1", "b1", 4]])
  assert.deepEqual([s.formato.tipo, s.formato.tam, s.formato.tamanhos, s.formato.descricao, s.formato.luan, s.formato.melhorDe], ["partida", 4, [2, 4], "2v4", true, 3])
  assert.equal(s.semRoleta, true)
  assert.deepEqual(d.inscritos.map((i) => i.login), ["fica"])
  assert.equal(d.historico[0].rotulo, "Times na mão: 2v4")
  // the sides swapped, the label too; a player moved makes it even
  assert.equal((await dock(t, { acao: "trocar-lugares", x: 0, y: 1 }))[1].sorteio.formato.descricao, "4v2")
  const [, m] = await dock(t, { acao: "mover-jogador", login: "b4", time: 0 })
  assert.deepEqual([m.sorteio.formato.descricao, m.sorteio.formato.tamanhos, m.sorteio.formato.tam], ["3v3", undefined, 3])
  assert.match((await dock(t, { acao: "refazer" }))[1].erro, /na mão/)
  assert.match((await dock(t, { acao: "montar", times: [] }))[1].erro, /encerra/)
  // the series goes on as any other: the Σ to the winners, Luan aside, and the same teams again
  await dock(t, { acao: "jogo", partida: "0-0", a: 1, b: 3 })
  const [, f] = await dock(t, { acao: "jogo", partida: "0-0", a: 1, b: 3 })
  assert.equal(f.sorteio.campeao, 0)
  assert.deepEqual([t.sigma.get("ana"), t.sigma.get("b4"), t.sigma.get("b1"), t.sigma.get("muanlartins")], [SIGMA_VITORIA, SIGMA_VITORIA, undefined, undefined])
  assert.equal((await dock(t, { acao: "revanche" }))[1].sorteio.formato.descricao, "3v3")
})

test("montar: a tournament of uneven teams, changed before it starts, taken back; what it refuses", async () => {
  const t = tabela()
  const times = [["a1"], ["b1", "b2"], ["c1", "c2", "c3"], ["d1", "d2"]].map((logins) => ({ logins }))
  const [, d] = await dock(t, { acao: "montar", times, formato: {}, terceiro: true })
  assert.equal(d.sorteio.formato.descricao, "torneio, 4 times de 1 a 3")
  assert.deepEqual(d.sorteio.partidas.filter((p) => p.rodada === 0).map((p) => [p.a, p.b]), [[0, 3], [1, 2]])
  assert.ok(d.sorteio.partidas.some((p) => p.terceiro))
  const [, p] = await dock(t, { acao: "formato", formato: { estilo: "pontos", final: true } })
  assert.deepEqual([p.sorteio.formato.livre, p.sorteio.formato.descricao], [true, "todos contra todos e final, 4 times de 1 a 3"])
  let v = p
  for (let i = 0; i < 2; i++) [, v] = await dock(t, { acao: "voltar" })
  assert.equal(v.sorteio, null)
  const nega = async (times, formato, erro) => assert.match((await dock(t, { acao: "montar", times: times.map((logins) => ({ logins })), formato }))[1].erro, erro)
  await nega([["a"]], {}, /pelo menos 2/)
  await nega([["a"], []], {}, /time 2 está sem/)
  await nega([["a"], ["b", "c", "d", "e", "f"]], {}, /no máximo 4/)
  await nega([["a"], ["b", "a"]], {}, /dois times/)
  await nega([["a"], ["b b"]], {}, /não vale/)
  await nega([["a"], ["b"], ["c"]], { estilo: "rodizio" }, /na mão/)
  await nega([["a"], ["b"], ["c"]], { estilo: "grupos" }, /de 5 a 12/)
  assert.equal((await dock(t, { acao: "montar", times: [{ logins: ["a"] }, { logins: ["b"] }], formato: { estilo: "pontos" } }))[1].sorteio.times[0].nome, "a")
})
