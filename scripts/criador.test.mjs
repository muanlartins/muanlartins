// node --test scripts/criador.test.mjs: the character creator's recipe (receita.js) and who is drawn as what (elenco.js).
import assert from "node:assert/strict"
import { test } from "node:test"
import { slotsDaMascara, normalizar, codigoDe, receitaDoCodigo, receitaPadrao, mesmaForma, soAjustes, PADRAO, SLOTS, CAMADAS_DO_ROSTO } from "../public/stream/torcedor3d/receita.js"
import { exibido, ehReceita, receitaPadraoDe, receitaDoPronto, prontoDaReceita, PADROES, PRONTOS, ESPECIAIS, ANONIMO } from "../public/stream/torcedor3d/elenco.js"
import { famosos, idDoPersonagem, refDoPersonagem, PREFIXO } from "../public/stream/torcedor3d/famosos.js"

// a catalogue as the kit's (scripts/criador/ writes the real one): a few parts and face options
const CATALOGO = {
  pecas: [
    { id: "cabelo-curto", slot: "cabelo", cores: ["#3b2a20", "#2a1d16"], padrao: true },
    { id: "cabelo-longo", slot: "cabelo", cores: ["#3b2a20", "#2a1d16"], padrao: true, estilo: "feminino" },
    { id: "cabelo-espetado", slot: "cabelo", cores: ["#3b2a20", "#2a1d16"], padrao: true, estilo: "masculino" },
    { id: "camiseta", slot: "cima", cores: ["#3f5f9e", "#f2f2ee"], padrao: true },
    { id: "regata", slot: "cima", cores: ["#e8e6df", "#2f3442"], padrao: false },
    { id: "bermuda", slot: "baixo", cores: ["#2f3a52"], padrao: true },
    { id: "short", slot: "baixo", cores: ["#2f3a52"], padrao: true, estilo: "feminino" },
    { id: "tenis", slot: "pes", cores: ["#f2f2ee", "#c94b4b"], padrao: true },
  ],
  rosto: {
    olhos: [{ id: "redondo", padrao: true }, { id: "puxado", padrao: true }],
    iris: [{ id: "simples", padrao: true }],
    sobrancelha: [{ id: "reta", padrao: true }, { id: "brava", padrao: true }],
    cilios: [{ id: "nenhum", padrao: true }, { id: "longos", padrao: true }],
    nariz: [{ id: "ponto", padrao: true }, { id: "nenhum", padrao: false }],
    boca: [{ id: "sorriso", padrao: true }],
    marcas: [{ id: "sardas", padrao: true }, { id: "rubor", padrao: false }],
  },
}

test("normalizar: anything becomes a whole, safe recipe", () => {
  for (const lixo of [null, 42, "x", [], { corpo: "x", rosto: 5, pecas: [] }]) assert.deepEqual(normalizar(lixo), PADRAO)
  const r = normalizar({ pele: "#ABCDEF", corpo: { forte: 9, altura: 0.1, cabeca: "x" }, rosto: { olhos: "../x", marcas: ["a", "b", "c", "d", "e"], olhosTam: -3 },
    pecas: { cabelo: { id: "cabelo-curto", cores: ["#000000", "nada"] }, asas: { id: "asa" } }, livre: [{ forma: "esfera", osso: "cabeca", esc: [9, 0, 0.1] }, { forma: "bomba", osso: "cabeca" }] })
  assert.equal(r.pele, "#abcdef")
  assert.deepEqual([r.corpo.forte, r.corpo.altura, r.corpo.cabeca], [1, 0.9, 1])
  assert.equal(r.rosto.olhos, PADRAO.rosto.olhos)
  assert.equal(r.rosto.marcas.length, 4)
  assert.equal(r.rosto.olhosTam, -1)
  assert.deepEqual(Object.keys(r.pecas), ["cabelo"])
  assert.equal(r.pecas.cabelo.cores[1], "#ffffff")
  assert.deepEqual(r.livre.map((l) => [l.forma, l.esc]), [["esfera", [0.6, 0.01, 0.1]]])
})

test("normalizar with the catalogue: parts and face options it lacks are dropped, a part in the wrong slot too", () => {
  const r = normalizar({ rosto: { olhos: "puxado", nariz: "batata", marcas: ["sardas", "tatuagem"] },
    pecas: { cabelo: { id: "camiseta" }, cima: { id: "camiseta" }, baixo: { id: "saia-que-nao-existe" } } }, CATALOGO)
  assert.equal(r.rosto.olhos, "puxado")
  assert.equal(r.rosto.nariz, PADRAO.rosto.nariz)
  assert.deepEqual(r.rosto.marcas, ["sardas"])
  assert.deepEqual(Object.keys(r.pecas), ["cima"])
  // a part without colours takes the catalogue's
  assert.deepEqual(r.pecas.cima.cores, ["#3f5f9e", "#f2f2ee"])
})

test("the K1 code goes and comes back, and refuses junk", () => {
  const r = receitaPadrao("fulano", CATALOGO)
  const c = codigoDe(r)
  assert.match(c, /^K1:[A-Za-z0-9_-]+$/)
  assert.deepEqual(receitaDoCodigo(c), normalizar(r))
  assert.deepEqual(receitaDoCodigo(` ${c} `), normalizar(r))
  for (const lixo of ["", "K1:", "K1:@@", "T1:abc", "K1:" + Buffer.from("não é json").toString("base64url"), null]) assert.equal(receitaDoCodigo(lixo), null)
})

test("the seasonal hat preference survives a recipe round trip", () => {
  assert.equal(receitaDoCodigo(codigoDe({ gorroAutomatico: false })).gorroAutomatico, false)
  for (const opcao of [undefined, true, "false"]) {
    assert.equal(codigoDe({ gorroAutomatico: opcao }), codigoDe({}))
  }
})

test("receitaPadrao: the same login draws the same plain character, others differ, and only parts marked padrao", () => {
  assert.deepEqual(receitaPadrao("Fulano ", CATALOGO), receitaPadrao("fulano", CATALOGO))
  const logins = Array.from({ length: 60 }, (_, i) => `torcedor${i}`)
  const todas = logins.map((l) => receitaPadrao(l, CATALOGO))
  const codigos = new Set(todas.map(codigoDe))
  assert.equal(codigos.size, logins.length)
  for (const r of todas) {
    for (const slot of ["cabelo", "cima", "baixo", "pes"]) assert.ok(r.pecas[slot], `${slot} em ${codigoDe(r)}`)
    assert.notEqual(r.pecas.cima.id, "regata")
    assert.notEqual(r.rosto.nariz, "nenhum")
    assert.ok(!r.rosto.marcas.includes("rubor"))
    // a masculine body never gets a feminine-only cut, and the other way round
    if (r.corpo.feminino === 0) assert.notEqual(r.pecas.cabelo.id, "cabelo-longo")
    else assert.notEqual(r.pecas.cabelo.id, "cabelo-espetado")
    assert.equal(r.rosto.corSobrancelha, r.pecas.cabelo.cores[0])
  }
  // variety: skin tones, eyes and hair all vary across 60 people
  for (const f of [(r) => r.pele, (r) => r.rosto.olhos, (r) => r.pecas.cabelo.id, (r) => r.pecas.cabelo.cores[0], (r) => r.pecas.cima.cores[0]])
    assert.ok(new Set(todas.map(f)).size > 1)
  // their team's colour on the shirt
  assert.equal(receitaPadrao("fulano", CATALOGO, { cor: "#123456" }).pecas.cima.cores[0], "#123456")
})

test("exibido: their character when they may use it, else their recipe, else the creator's default by login", () => {
  const [login, especial] = Object.entries(ESPECIAIS)[0]
  // a ready-made character is drawn as its recipe
  assert.equal(exibido({ personagem: PADROES[1] }, "qualquer"), PRONTOS[PADROES[1]])
  assert.equal(exibido({ personagem: especial }, login), PRONTOS[especial])
  // someone else's special isn't theirs
  assert.equal(exibido({ personagem: especial }, "outra_pessoa"), "KP:outra_pessoa")
  const codigo = codigoDe(receitaPadrao("x", CATALOGO))
  assert.equal(exibido({ receita: codigo }, "fulano"), codigo)
  assert.equal(exibido({ personagem: PADROES[0], receita: codigo }, "fulano"), PRONTOS[PADROES[0]])
  for (const a of [null, {}, { receita: "K1:@" }, { receita: "KP:outro" }, { personagem: "naoexiste" }]) assert.equal(exibido(a, "Fulano"), "KP:fulano")
  assert.equal(receitaPadraoDe(""), "KP:anonimo")
  assert.equal(receitaPadraoDe("A-b.c"), "KP:abc")
  assert.ok(ehReceita("KP:fulano") && ehReceita(codigo) && !ehReceita(PADROES[0]))
})

test("every slot and face layer the recipe knows is in its default", () => {
  for (const k of CAMADAS_DO_ROSTO) assert.ok(k in PADRAO.rosto)
  assert.ok(SLOTS.includes("cabelo") && SLOTS.includes("cima"))
})

test("the examples (scripts/criador/exemplos/) are whole recipes: nothing dropped by normalizar, the code round-trips", async () => {
  const { readFile, readdir } = await import("node:fs/promises")
  const pasta = new URL("./criador/exemplos/", import.meta.url)
  for (const nome of await readdir(pasta)) {
    const r = JSON.parse(await readFile(new URL(nome, pasta), "utf8"))
    const n = normalizar(r)
    assert.equal(n.livre.length, r.livre.length, nome)
    assert.deepEqual(Object.keys(n.pecas).sort(), Object.keys(r.pecas).sort(), nome)
    for (const [i, l] of r.livre.entries()) assert.deepEqual(n.livre[i].pos, l.pos, `${nome} livre ${i}`)
    assert.deepEqual(receitaDoCodigo(codigoDe(n)), n, nome)
  }
})

test("the ready-made characters are their recipes (scripts/criador/prontos/), every one of PADROES", async () => {
  const { readFile } = await import("node:fs/promises")
  const ids = [...PADROES, ...Object.values(ESPECIAIS)]
  assert.deepEqual(Object.keys(PRONTOS).sort(), ids.sort())
  for (const id of ids) {
    const r = JSON.parse(await readFile(new URL(`./criador/${({"3e17f421": "exemplos/leila", "334a09c0": "exemplos/neila"})[id] ?? "prontos/"+id}.json`, import.meta.url), "utf8"))
    const n = normalizar(r)
    assert.equal(n.livre.length, r.livre.length, id)
    assert.deepEqual(Object.keys(n.pecas).sort(), Object.keys(r.pecas).sort(), id)
    // a recipe changed: elenco.js's PRONTOS takes the new code
    assert.equal(PRONTOS[id], codigoDe(n), `${id}: o código novo é ${codigoDe(n)}`)
    assert.ok(ehReceita(PRONTOS[id]))
    assert.equal(receitaDoPronto(id), PRONTOS[id])
    assert.equal(prontoDaReceita(PRONTOS[id]), id)
  }
  assert.equal(receitaDoPronto("toString"), null)
  for (const [login, id] of Object.entries(ESPECIAIS)) assert.equal(exibido({ personagem: id }, login), PRONTOS[id])
})

test("the anonymous Pix's ninja is its recipe (scripts/criador/exemplos/ninja-anonimo.json)", async () => {
  const { readFile } = await import("node:fs/promises")
  const r = JSON.parse(await readFile(new URL("./criador/exemplos/ninja-anonimo.json", import.meta.url), "utf8"))
  const n = normalizar(r)
  // every free piece and part survives normalizar (a mask or a band dropped would unmask the ninja)
  assert.equal(n.livre.length, r.livre.length)
  assert.deepEqual(Object.keys(n.pecas).sort(), Object.keys(r.pecas).sort())
  assert.equal(ANONIMO, codigoDe(n), `o código novo é ${codigoDe(n)}`)
  assert.ok(ehReceita(ANONIMO))
})

test("mesmaForma and soAjustes: what the editor's stage may change in place instead of rebuilding", () => {
  const a = receitaPadrao("ana", CATALOGO)
  const cor = structuredClone(a)
  cor.pele = "#123456"
  cor.rosto.corOlhos = "#654321"
  cor.pecas.cima.cores[0] = "#abcdef"
  assert.ok(mesmaForma(a, cor) && soAjustes(a, cor))
  const faixa = structuredClone(cor)
  faixa.corpo.altura = 1.07
  faixa.rosto.queixo = 0.4
  assert.ok(!mesmaForma(a, faixa) && soAjustes(a, faixa))
  const peca = structuredClone(a)
  peca.pecas.cima = { id: "regata", cores: ["#e8e6df", "#2f3442"] }
  assert.ok(!mesmaForma(a, peca) && !soAjustes(a, peca))
  const rosto = structuredClone(a)
  rosto.rosto.olhos = rosto.rosto.olhos === "puxado" ? "redondo" : "puxado"
  assert.ok(!soAjustes(a, rosto))
  assert.ok(!mesmaForma(a, null) && !soAjustes(null, a))
})

test("the biggest recipe normalizar lets through still fits the code's limit (API, refs, oven)", async () => {
  const { RECEITA_MAX } = await import("../infra/perfil/rotas.mjs")
  const id = (c) => c.repeat(32)
  const cores = ["#abcdef", "#123456", "#fedcba"]
  const r = normalizar({
    pele: "#123456",
    corpo: { barriga: 0.123, quadril: 0.234, pernas: 0.345, compacto: 0.456, feminino: 0.123, forte: 0.456, cheinho: 0.789, altura: 1.023, cabeca: 0.987 },
    rosto: { ...Object.fromEntries(CAMADAS_DO_ROSTO.map((k) => [k, id("o")])), marcas: ["a", "b", "c", "d"].map(id),
      corOlhos: "#123456", corSobrancelha: "#654321", olhosTam: -0.123, narizTam: -0.456, queixo: -0.789, bochecha: -0.321 },
    pecas: Object.fromEntries(SLOTS.map((s) => [s, { id: id("p"), cores }])),
    livre: Array.from({ length: 20 }, () => ({ forma: "coracao", osso: "antebracoE", pos: [-0.123, -0.234, -0.345],
      rot: [-123.456, -98.765, -176.543], esc: [0.123, 0.234, 0.345], cor: "#abcdef", espelho: true })),
  })
  const codigo = codigoDe(r)
  assert.ok(codigo.length <= RECEITA_MAX, `${codigo.length} > ${RECEITA_MAX}`)
  assert.ok(ehReceita(codigo))
})

test("props that take another slot: a fixed order when drawn, the last pick in the editor", async () => {
  const { semConflitos, tiradosPor } = await import("../public/stream/torcedor3d/receita.js")
  const defs = [
    { id: "bone", slot: "chapeu", encaixe: { ponto: "topo" } },
    { id: "fone", slot: "orelhas", encaixe: { ponto: "topo" } },
    { id: "skate", slot: "mao", encaixe: { ponto: "maoE" } },
    { id: "capacete", slot: "chapeu", encaixe: { ponto: "topo", ocupa: ["oculos", "orelhas"] } },
    { id: "oculos", slot: "oculos", encaixe: { ponto: "rosto" } },
  ]
  const porId = new Map(defs.map((d) => [d.id, d]))
  const usar = (...ids) => Object.fromEntries(ids.map((id) => [porId.get(id).slot, { id, cores: [] }]))
  // the Skatista: cap, headset and skateboard together, nothing taken
  const skatista = usar("bone", "fone", "skate")
  assert.deepEqual(semConflitos(skatista, porId), { pecas: skatista, fora: [] })
  // a helmet over glasses and headset: the head comes first (SLOTS), the others aren't drawn, the recipe stays
  const r = usar("capacete", "oculos", "fone")
  assert.deepEqual(semConflitos(r, porId).fora, ["oculos", "orelhas"])
  assert.equal(Object.keys(r).length, 3)
  // in the editor the pick wins either way
  assert.deepEqual(tiradosPor(usar("oculos", "fone"), "chapeu", porId.get("capacete"), porId).sort(), ["oculos", "orelhas"])
  assert.deepEqual(tiradosPor(usar("capacete"), "oculos", porId.get("oculos"), porId), ["chapeu"])
  assert.deepEqual(tiradosPor(usar("fone", "skate"), "chapeu", porId.get("bone"), porId), [])
})

test("vivo.js places every retargeted move (movimentos.json) where the idle stands, or by its hips when seated", async () => {
  const { readFile } = await import("node:fs/promises")
  const lista = JSON.parse(await readFile(new URL("./criador/movimentos.json", import.meta.url), "utf8"))
  const vivo = await readFile(new URL("../public/stream/torcedor3d/vivo.js", import.meta.url), "utf8")
  const dePe = JSON.parse(vivo.match(/const DE_PE = new Set\((\[[^\]]*\])\)/)[1])
  const sentados = JSON.parse(vivo.match(/const SENTADOS = new Set\((\[[^\]]*\])\)/)[1])
  assert.deepEqual([...dePe, ...sentados].sort(), Object.keys(lista.clipes).sort())
})

test("old and imported recipes keep the chibi head and independently adjustable body volumes", () => {
  for (const cabeca of [0.85, 1.15, 99]) {
    const r = normalizar({ corpo: { cabeca, barriga: 9, pernas: .2, quadril: .5, compacto: -3 } })
    assert.deepEqual([r.corpo.cabeca, r.corpo.barriga, r.corpo.pernas, r.corpo.quadril, r.corpo.compacto], [1,1,.2,.5,0])
    assert.deepEqual(receitaDoCodigo(codigoDe(r)), r)
  }
})

test("shared recipes preserve leg proportions for both classic and short mascot bodies", () => {
  for (const compacto of [0, .45, 1, 1.79, 2.4]) {
    const r = normalizar({ corpo: { compacto } })
    assert.equal(receitaDoCodigo(codigoDe(r)).corpo.compacto, compacto)
    assert.equal(r.corpo.cabeca, 1)
  }
  assert.equal(normalizar({ corpo: { compacto: 10 } }).corpo.compacto, 2.4)
})

test("famosos: the kit's bases and every ready-made character, each once with a drawable ref, named as p:<id>", () => {
  const sem = famosos({})
  assert.equal(sem.length, new Set([...Object.values(ESPECIAIS), ...PADROES]).size)
  const cat = { ...CATALOGO, bases: [{ id: "base-teste", nome: "Teste", universo: "Um universo", receita: { pele: "#f2c9a8", pecas: { cabelo: { id: "cabelo-curto" } } } }, { id: "../fora", nome: "x", receita: {} }] }
  const lista = famosos(cat)
  assert.equal(lista.length, sem.length + 1)
  assert.equal(new Set(lista.map((f) => f.id)).size, lista.length)
  for (const f of lista) assert.ok(ehReceita(f.ref), f.id)
  const base = lista.find((f) => f.id === "base-teste")
  assert.equal(base.universo, "Um universo")
  assert.equal(receitaDoCodigo(base.ref).pecas.cabelo.id, "cabelo-curto")
  assert.equal(refDoPersonagem(`${PREFIXO}base-teste`, cat), base.ref)
  assert.equal(refDoPersonagem(`${PREFIXO}${PADROES[0]}`, {}), receitaDoPronto(PADROES[0]))
  assert.equal(refDoPersonagem("leila_m_30", cat), null)
  assert.equal(idDoPersonagem("p:../x"), null)
  assert.equal(idDoPersonagem("muanlartins"), null)
})

test("cada assinatura de uma base tem um gesto público e um efeito no kit", async () => {
  const { readFile } = await import("node:fs/promises")
  const { temAssinatura } = await import("../public/stream/torcedor3d/assinaturas.js")
  const ler = async (nome) => JSON.parse(await readFile(new URL("./criador/" + nome, import.meta.url), "utf8"))
  const bases = await ler("bases.json")
  const { clipes } = await ler("movimentos.json")
  for (const { nome, assinatura } of bases.filter(b => b.assinatura)) {
    assert.ok(clipes[assinatura]?.acao?.rotulo, nome + " precisa de um botão de ação")
    assert.ok(temAssinatura(assinatura), nome + " precisa de um efeito")
  }
  for (const nome of Object.keys(clipes).filter(temAssinatura)) {
    assert.ok(bases.some(b => b.assinatura === nome), nome + " precisa de uma receita para sua miniatura")
  }
})

test("a miniatura de um corte e a reprodução contínua desenham o mesmo rastro", async () => {
  const { Group, Bone } = await import("three")
  const { amostradorDeLaminas } = await import("../public/stream/torcedor3d/rastros.js")
  const raiz = new Group()
  const ossos = new Map()
  for (const dedo of ["Index1", "Middle1", "Little1"]) {
    const osso = new Bone()
    raiz.add(osso)
    ossos.set("J_Bip_R_" + dedo, osso)
  }
  function tocar(nome, t) {
    for (const [i, osso] of [...ossos.values()].entries()) osso.position.set(Math.sin(t) + i*.02, t*t, Math.cos(t))
  }
  const aoVivo = amostradorDeLaminas(raiz, ossos)
  for (let i=0; i<24; i++) aoVivo("respiracao_agua", i/60, 2, tocar)
  const emMovimento = aoVivo("respiracao_agua", .4, 2, tocar)
  const direto = amostradorDeLaminas(raiz, ossos)("respiracao_agua", .4, 2, tocar)
  assert.deepEqual(emMovimento, direto)
  const agora = direto.at(-1)[0].inicio
  assert.equal(agora.x, Math.sin(.4)+.02)
  assert.ok(agora.distanceTo(direto[0][0].inicio) > .1)
})

test("a assinatura conserva as três katanas do Zoro e devolve os acessórios do outro ator ao sair", async () => {
  const T = await import("three")
  const { instrumentosDoAtor, instrumentosDe } = await import("../public/stream/torcedor3d/instrumentos.js")
  const rig = new T.Group()
  const pontos = { maoE: "L", maoD: "R", rosto: "Head" }
  const ossos = new Map(Object.values(pontos).map(nome => {
    const osso = new T.Bone()
    rig.add(osso)
    return [nome, osso]
  }))
  const med = { ponto: () => new T.Matrix4() }
  const equipados = Object.entries(instrumentosDe.tres_espadas).map(([slot,id]) => ({slot,id}))
  const partes = new Map(equipados.map(p => [p, [new T.Object3D()]]))
  const fonte = new T.Group()
  const kit = new Map(equipados.map(p => [p.id, { scene: fonte }]))
  const ator = instrumentosDoAtor(rig, ossos, med, pontos, equipados, partes, kit, () => {})
  for (const malhas of partes.values()) malhas[0].visible = false // a camada das mãos livres
  ator.mostrar("tres_espadas")
  assert.ok([...partes.values()].every(([m]) => m.visible))
  assert.equal(ossos.get("Head").children[0].children.length, 0)
  ator.restaurar()
  assert.ok([...partes.values()].every(([m]) => !m.visible))
  const outro = instrumentosDoAtor(rig, ossos, med, pontos, [], new Map(), kit, () => {})
  for (let i = 0; i < 2; i++) {
    outro.mostrar("tres_espadas")
    for (const osso of ossos.values()) {
      const copias = osso.children[1].children
      assert.equal(copias.length, 1)
      assert.ok(copias[0].visible)
    }
    outro.restaurar()
    for (const osso of ossos.values()) assert.equal(osso.children[1].children[0].visible, false)
  }
  assert.equal(fonte.parent, null)
})

test("códigos antigos recebem as releituras do catálogo sem apagar as escolhas do torcedor", async () => {
  const { readFile } = await import("node:fs/promises")
  const ler = async nome => JSON.parse(await readFile(new URL("./criador/" + nome + ".json", import.meta.url), "utf8"))
  const anteriores = await ler("receitas-anteriores")
  const lista = await ler("bases")
  const bases = await Promise.all(Object.keys(anteriores).map(async id => {
    const base = lista.find(b => b.id === id)
    return { id, receita: base.receita ?? await ler("prontos/" + base.pronto) }
  }))
  const pecas = bases.flatMap(b => Object.entries(b.receita.pecas).map(([slot, p]) => ({ ...p, slot: slot === "mao2" ? "mao" : slot })))
  const kit = { anteriores, bases, pecas, rosto: {
    ...Object.fromEntries(CAMADAS_DO_ROSTO.map(k => [k, bases.map(b => ({ id: b.receita.rosto[k] ?? PADRAO.rosto[k] }))])),
    marcas: bases.flatMap(b => (b.receita.rosto.marcas ?? []).map(id => ({ id }))),
  } }
  for (const { id, receita } of bases) {
    const codigo = codigoDe(anteriores[id])
    const salva = receitaDoCodigo(codigo)
    const nova = normalizar(salva, kit)
    assert.deepEqual(nova, normalizar(receita), id)
    assert.deepEqual(normalizar(nova, kit), nova)
    assert.equal(codigoDe(salva), codigo)
    if (anteriores[id].pecas.cima?.id.startsWith("traje-de-")) {
      for (const slot of ["cima", "baixo", "pes"]) assert(nova.pecas[slot], id)
    }
  }
  const personalizada = structuredClone(anteriores.kevin)
  personalizada.rosto.corOlhos = "#453819"
  assert.equal(normalizar(personalizada, kit).rosto.corOlhos, "#453819")
  const mix = structuredClone(anteriores.bulbasaur)
  mix.pecas.mao = anteriores["hector-salamanca"].pecas.mao
  mix.pele = "#c45132"
  const vestido = normalizar(mix, kit)
  assert.equal(vestido.pele, mix.pele)
  assert.deepEqual(vestido.pecas.mao, mix.pecas.mao)
  assert.equal(vestido.pecas.cima.id, "camiseta")
  assert(!vestido.pecas.chapeu)
})

test("a máscara sai com os detalhes originais e preserva os acessórios trocados", () => {
  const catalogo = { mascaras: {
    casca: { slot: "chapeu", detalhes: { oculos: "olhar", face: "bico" } },
    visor: { slot: "face", detalhes: {} },
  } }
  const pecas = { chapeu: { id: "casca" }, oculos: { id: "olhar", cores: ["#330099"] },
    face: { id: "bico" }, mao: { id: "banana" } }
  assert.deepEqual(slotsDaMascara(pecas, catalogo, "chapeu"), ["chapeu", "oculos", "face"])
  assert.deepEqual(slotsDaMascara(pecas, catalogo, "oculos"), [])
  assert.deepEqual(slotsDaMascara(pecas, {}, "chapeu"), [])
  pecas.oculos.id = "aviador"
  for (const s of slotsDaMascara(pecas, catalogo, "chapeu")) delete pecas[s]
  assert.deepEqual(Object.keys(pecas), ["oculos", "mao"])
  pecas.face = { id: "visor" }
  assert.deepEqual(slotsDaMascara(pecas, catalogo, "face"), ["face"])
})

test("uma arquibancada aberta aprende as peças e marcas de uma receita nova antes da foto", async t => {
  const { completarCatalogo, prepararReceita } = await import("../public/stream/torcedor3d/kit.js")
  const catalogo = structuredClone(CATALOGO)
  const local = { id: "da-cena", slot: "mao", cores: [], url: "local.glb" }
  catalogo.pecas.push(local)
  const kit = {
    catalogo, porId: new Map(catalogo.pecas.map(p => [p.id, p])), acoesPublicas: {},
    peca: id => kit.porId.get(id)?.arquivo,
  }
  const nova = { id: "couraca", slot: "cima", cores: ["#613210"], arquivo: "couro.glb" }
  const marca = { id: "faixa" }
  const atualizado = structuredClone(CATALOGO)
  atualizado.pecas.push(nova)
  atualizado.rosto.marcas.push(marca)
  atualizado.rosto.iris.push({ id: "luminosa", luminosa: true })
  const ler = t.mock.method(globalThis, "fetch", async () => Response.json(atualizado))
  await completarCatalogo(kit, receitaPadrao("teste", catalogo))
  assert.equal(ler.mock.callCount(), 0)
  const roupa = normalizar({ pecas: { cima: nova } })
  const pintura = normalizar({ rosto: { marcas: [marca.id], iris: "luminosa" } })
  await Promise.all([completarCatalogo(kit, pintura), completarCatalogo(kit, roupa)])
  assert.equal(ler.mock.callCount(), 1)
  assert.equal(ler.mock.calls[0].arguments[1].cache, "no-store")
  const { r, gltfs } = await prepararReceita(kit, { ...roupa, rosto: pintura.rosto })
  assert.deepEqual(r.pecas, roupa.pecas)
  assert.deepEqual(r.rosto.marcas, [marca.id])
  assert.equal(r.rosto.iris, "luminosa")
  assert.equal(catalogo.rosto.iris.find(i => i.id === r.rosto.iris).luminosa, true)
  assert.equal(gltfs.get(nova.id), nova.arquivo)
  assert.equal(kit.porId.get(local.id), local)
  assert.equal(catalogo.pecas.length, CATALOGO.pecas.length + 2)
})

test("peça desconhecida e rede indisponível preservam as conhecidas e não geram uma consulta por pessoa", async t => {
  const { completarCatalogo } = await import("../public/stream/torcedor3d/kit.js")
  const kit = { catalogo: CATALOGO, porId: new Map(CATALOGO.pecas.map(p => [p.id, p])) }
  const ler = t.mock.method(globalThis, "fetch", async () => { throw new Error("offline") })
  const r = normalizar({ pecas: { cima: { id: "regata" }, mao: { id: "inexistente" } } })
  await completarCatalogo(kit, r)
  await completarCatalogo(kit, r)
  assert.equal(ler.mock.callCount(), 1)
  assert.equal(normalizar(r, kit.catalogo).pecas.cima.id, "regata")
})
