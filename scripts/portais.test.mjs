// node --test scripts/portais.test.mjs
import test from "node:test"
import { destinos as mundos } from "../public/stream/filtros/portais/destinos.js"
import { existsSync } from "node:fs"
import { criar as criarDestino, filtros as destinos } from "../public/stream/filtros/trovao/index.js"
import { criarViagem } from "../public/stream/filtros/portais/trovao.js"
import assert from "node:assert/strict"
import { criar, filtros } from "../public/stream/filtros/portais/index.js"
import { criarGesto, dedos, passagem, volta, W } from "../public/stream/filtros/portais/gesto.js"

function circulo(sinal, x = .42, r = .17) {
  return Array.from({ length: 37 }, (_, i) => {
    const t = i * Math.PI / 18 * sinal
    return { x: x + r * Math.sin(t), y: .49 - r * Math.cos(t) }
  })
}

function mao({ x, y }) {
  const h = [{ x, y: y + .31 }]
  for (let i = -1; i <= 3; i++) {
    for (const d of [0, .068, .119, .177]) {
      h.push({ x: x + (i - .5) * .033, y: y + .177 - (i === 0 || i === 1 ? d : Math.min(d, .1 - d)) })
    }
  }
  return h
}

test("clockwise from the person facing the camera, starting at the top", () => {
  for (const sentido of [1, -1]) {
    const pontos = circulo(sentido)
    const p = volta(pontos)
    assert.equal(p.horario, sentido === -1)
    assert.equal(volta(pontos, true).horario, !p.horario)
    assert.ok(Math.abs(p.r - .17) < .001)
  }
})

test("a swipe, a reversal and a partial turn cannot swallow the stream", () => {
  const path = circulo(1)
  assert.equal(volta(path.map(p => ({ ...p, y: .39 }))), null)
  assert.equal(volta(path.slice(0, 27)), null)
  assert.equal(volta([...path.slice(0, 21), ...path.slice(0, 21).reverse()]), null)
  assert.equal(volta(circulo(-1, .44, .03)), null)
  const g = criarGesto()
  path.forEach((p, i) => assert.equal(g.ler([mao(p)], i*35 + (i>18 ? 410 : 0)), undefined))
  const h = mao(path[0])
  assert.ok(dedos(h))
  h[16].y = h[12].y
  assert.equal(dedos(h), null)
})

test("the wrist locks the entry direction until retreat, from either end", () => {
  const par = [{ x: .36, y: .5, r: .15 }, { x: 1.37, y: .5, r: .22 }]
  for (const [i, p] of par.entries()) {
    const a = passagem(par, [mao(p)])
    assert.equal(a.i, i)
    assert.ok(a.n.y < -.98)
    let h = a
    for (const dy of [-.13, -.25, -.37, -.23, -.1, 0]) {
      h = passagem(par, [mao({ x: p.x, y: p.y + dy })], h)
      assert.equal(h.n, a.n)
    }
    assert.equal(passagem(par, [], h), null)
  }
})

test("the dock, both turns, the void, return and manual stop", async (t) => {
  const f = await criar({ sfx: { on: false }, lastHands: [], toScreen: (x,y) => [x/W, 1-y] })
  assert.equal(filtros[0].id, "portais")
  f.ligar()
  t.after(() => f.desligar())
  f.opcoes({ cenaPortais: "Conversa" })
  let now = 0
  function girar(sinal, x, r) {
    now += 720
    for (const p of circulo(sinal, x, r)) {
      now += 35
      f.maos({ landmarks: [mao(p)] }, now)
      f.atualizar(now)
    }
  }
  girar(-1, .46, .13)
  f.ligar()
  assert.equal(f.estado.filtroPortais.portais.length, 1)
  girar(-1, 1.28, .21)
  assert.equal(f.estado.filtroPortais.portais.length, 2)
  assert.ok(f.estado.filtroPortais.portais[0].r < f.estado.filtroPortais.portais[1].r)
  assert.equal(f.quer().corpo, true)
  girar(1, .7, .19)
  assert.equal(f.estado.filtroPortais.portais.length, 0)
  assert.equal(f.quer().maos, true)
  f.atualizar(now += 70000)
  assert.ok(f.estado.filtroPortais.queda >= 70)
  girar(-1, .72, .19)
  assert.ok(f.estado.filtroPortais.volta >= 0)
  f.atualizar(now += 2300)
  assert.equal(f.estado.filtroPortais.queda, -1)
  f.acao("voltar", now)
  assert.equal(f.estado.filtroPortais.portais.length, 0)
  f.acao("par", now)
  assert.equal(f.estado.filtroPortais.portais.length, 2)
  f.acao("colapso", now)
  f.atualizar(now += 2000)
  f.acao("fechar", now)
  assert.equal(f.estado.filtroPortais.queda, -1)
  f.acao("colapso", now)
  f.atualizar(now += 3000)
  f.opcoes({ cenaPortais: "Jogo" })
  assert.equal(f.estado.filtroPortais.queda, -1)
  f.acao("colapso", now)
  f.atualizar(now += 8000)
  f.desligar()
  assert.equal(f.estado.filtroPortais.queda, -1)
})

test("a slow hand tracker still leaves a trail and opens the portal", async (t) => {
  for (const atraso of [30, 100, 150]) {
    const f = await criar({ sfx: { on: false }, lastHands: [], toScreen: (x,y) => [x/W, 1-y] })
    f.ligar()
    t.after(() => f.desligar())
    f.opcoes({ cenaPortais: "Conversa" })
    // One frame at a time in the tracker, the page drawing at 60 a second, a lap in 2 s.
    const path = circulo(-1)
    let pedido = null, visivel = 0
    for (let now = 1000; now < 3400; now += 1000/60) {
      if (pedido && now - pedido.t >= atraso) {
        f.maos({ landmarks: [mao(pedido.p)] }, pedido.t)
        pedido = null
      }
      pedido ??= { t: now, p: path[Math.min(36, Math.round((now-1000)/2000*36))] }
      f.atualizar(now)
      if (f.estado.filtroPortais.pontos.length > 1) visivel++
    }
    assert.ok(visivel > 60, `${atraso} ms: trail on ${visivel} frames`)
    assert.equal(f.estado.filtroPortais.portais.length, 1, `${atraso} ms`)
  }
})

test("a mirrored webcam and an interrupted drawing", async (t) => {
  const f = await criar({ sfx: { on: false }, lastHands: [], toScreen: (x,y) => [x/W, 1-y] })
  f.ligar()
  t.after(() => f.desligar())
  f.opcoes({ portalEspelho: true })
  let now = 0
  for (const p of circulo(1)) f.maos({ landmarks: [mao(p)] }, now += 35)
  assert.equal(f.estado.filtroPortais.portais.length, 1)
  f.maos({ landmarks: [mao({ x: .8, y: .43 })] }, now += 1000)
  assert.equal(f.estado.filtroPortais.pontos.length, 1)
  f.atualizar(now += 350)
  assert.equal(f.estado.filtroPortais.pontos.length, 0)
})

test("a pair can collapse, but an open palm alone cannot trigger it", async (t) => {
  const f = await criar({ sfx: { on: false }, lastHands: [], toScreen: (x,y) => [x/W, 1-y] })
  f.ligar()
  t.after(() => f.desligar())
  f.acao("par", 0)
  const portal = f.estado.filtroPortais.portais[0]
  const h = mao(portal)
  h[16].y = h[20].y = h[8].y
  f.maos({ landmarks: [h] }, 1000)
  f.atualizar(1000)
  assert.equal(f.estado.filtroPortais.pontos.length, 0)
  assert.equal(f.estado.filtroPortais.queda, -1)
  f.acao("colapso", 1010)
  f.atualizar(1100)
  assert.equal(f.estado.filtroPortais.portais.length, 0)
  assert.ok(f.estado.filtroPortais.queda > 0)
})


test("Trovão opens once, calls a bolt with a raised palm and requires release", () => {
  const f = criarViagem(), e = f.estado
  let t = 0
  for (const p of circulo(-1)) f.ler([mao(p)], t += 35, false)
  f.atualizar(t)
  assert.ok(e.idade >= 0 && e.idade < .4)
  assert.equal(e.queda, -1)
  f.acao("raio", t)
  assert.equal(e.alvo, null)
  t += 2600
  const h = mao({ x: 1.4, y: .1 })
  h[16].y = h[20].y = h[8].y
  for (let i = 0; i < 10; i++) f.ler([h], t += 32, false)
  f.atualizar(t)
  assert.ok(e.descarga >= 0 && e.descarga < .3)
  assert.ok(Math.abs(e.alvo.x - 1.4) < .05)
  assert.equal(e.som, "trovao")
  f.ler([h], t += 2400, false)
  f.atualizar(t)
  assert.ok(e.descarga > 2)
  f.ler([], t += 35)
  f.ler([], t += 400)
  f.ler([h], t += 35)
  f.ler([h], t += 215)
  f.atualizar(t)
  assert.equal(e.descarga, 0)
  f.acao("voltar", t)
  f.atualizar(t += 1200)
  assert.equal(e.idade, -1)
  assert.equal(e.alvo, null)
})

test("Trovão keeps the wrong direction and the clockwise escape from the void", () => {
  for (const espelho of [true, false]) {
    const f = criarViagem(), e = f.estado
    let t = 0
    const sentido = espelho ? -1 : 1
    for (const p of circulo(sentido)) f.ler([mao(p)], t += 35, espelho)
    f.atualizar(t)
    assert.ok(e.queda >= 0)
    assert.equal(e.idade, -1)
    assert.equal(e.som, "colapso")
    f.atualizar(t += 6800)
    assert.equal(e.som, "vazio")
    for (const p of circulo(-sentido)) f.ler([mao(p)], t += 35, espelho)
    f.atualizar(t)
    assert.ok(e.volta >= 0)
    f.atualizar(t += 2300)
    assert.equal(e.queda, -1)
    assert.equal(e.idade, -1)
  }
})

test("Trovão buttons and emergency exit also work without landmarks", () => {
  const f = criarViagem(), e = f.estado
  f.acao("par", 0)
  f.atualizar(2700)
  assert.equal(e.idade, 2.7)
  f.acao("raio", 2700)
  f.atualizar(2900)
  assert.equal(e.descarga, .2)
  f.acao("colapso", 3000)
  f.atualizar(4200)
  assert.equal(e.som,"colapso")
  f.acao("fechar", 4200)
  assert.equal(e.queda, -1)
  assert.equal(e.idade, -1)
  assert.equal(e.som, null)
})

test("Asgard → counterclockwise collapse survives brief hand loss and slow tracking", () => {
  for (const espelho of [false, true]) {
    for (const caso of ["indicador", "atraso", "perda", "medio dobra"]) {
      const f = criarViagem(), e = f.estado
      const sinal = espelho ? -1 : 1
      let t = 0
      for (const p of circulo(-sinal)) {
        f.ler([mao(p)], t += 40, espelho)
        f.atualizar(t, espelho)
      }
      f.atualizar(t += 4000, espelho)
      assert.ok(e.idade > 3.9)
      for (const [i,p] of circulo(sinal).entries()) {
        const h = mao(p)
        if (caso === "indicador" || (caso === "medio dobra" && i >= 12)) h[12].y = h[10].y + .03
        const falhou = caso === "perda" && i >= 16 && i <= 19
        f.ler(falhou ? [] : [h], t += 48, espelho)
        f.atualizar(t + (caso === "atraso" ? 218 : 0), espelho)
        assert.equal(e.descarga, -1)
      }
      assert.ok(e.queda >= 0, caso)
      assert.equal(e.som, "colapso")
      assert.equal(e.pontos.length, 0)
      f.atualizar(t += 7200)
      assert.equal(e.som, "vazio")
      for (const p of circulo(-sinal)) f.ler([mao(p)], t += 40, espelho)
      f.atualizar(t += 2400)
      assert.equal(e.idade, -1)
      assert.equal(e.queda, -1)
    }
  }
})

test("an open-palm misclassification during a lap cannot fire a bolt", () => {
  const f = criarViagem()
  f.acao("par", 0)
  let t = 4000
  for (const [i,p] of circulo(1,.4,.135).entries()) {
    const h = mao({ x:p.x, y:p.y-.22 })
    if (i >= 12 && i < 17) h[16].y = h[20].y = h[8].y
    f.ler([h], t += 50)
    f.atualizar(t)
    assert.equal(f.estado.descarga, -1)
  }
  assert.ok(f.estado.queda >= 0)
})

test("a long interruption still cancels the circle inside Asgard", () => {
  const f = criarViagem()
  f.acao("par", 0)
  let t = 4000
  for (const [i,p] of circulo(1).entries()) {
    t += i === 18 ? 600 : 42
    f.ler([mao(p)], t)
    f.atualizar(t)
  }
  f.atualizar(t + 700)
  assert.equal(f.estado.queda, -1)
  assert.equal(f.estado.pontos.length, 0)
})

function motorTrovao() {
  class Vetor {
    set(...v) { this.v = v }
  }
  const THREE = {
    Vector2: Vetor, Vector3: Vetor, Vector4: Vetor,
    ShaderMaterial: class { constructor({ uniforms, fragmentShader }) { this.u = uniforms; this.shader = fragmentShader } },
    ImageBitmapLoader: class { setOptions() {} load(url, pronto) { pronto({ url, close() {} }) } },
    Texture: class {
      constructor(imagem) { this.image = imagem }
      get url() { return this.image.url }
      addEventListener(_, soltar) { this.soltar = soltar }
      dispose() { this.soltar() }
    },
    DataTexture: class {}, DataUtils: { toHalfFloat: v => v },
    WebGLRenderTarget: class {
      texture = {}
      dispose() { this.texture.solta = true }
    },
  }
  return {
    THREE, lastHands: [], q: new URLSearchParams(), quad: m => m, sfx: { on: false },
    GLSL_COMMON: "", ortho: {},
    // Built at once, unlike the real one: `then` runs straight away.
    renderer: { compileAsync: () => ({ then(pronto) { pronto() } }), initTexture() {} },
    pose: { seen: true, em: performance.now(), left: { x: .7, y: .25 }, right: { x: .3, y: .25 }, dz: 8 },
  }
}

test("Trovão uses the dock's armour setting, fits both shoulders and releases the frozen frame", t => {
  globalThis.window = {}
  globalThis.window.parent = globalThis.window
  t.after(() => { delete globalThis.window })
  const motor = motorTrovao(), f = criarDestino(motor)
  let u, destino = null
  const r = { renderer: {
    render(m) { u = m.u },
    getRenderTarget: () => destino,
    setRenderTarget: d => { destino = d },
  } }
  assert.ok(destinos.some(d => d.id === "trovao"))
  f.ligar()
  t.after(() => f.desligar())
  f.opcoes({ cenaPortais: "Conversa" })
  f.acao("par", 0)
  f.atualizar(3000)
  f.desenhar("frente", r)
  assert.equal(f.porCima, false)
  motor.lastHands.push(mao({ x: .6, y: .8 }))
  assert.equal(f.porCima, true)
  f.desenhar("frente", r)
  assert.equal(u.cobrir.value, true)
  assert.equal(u.vestir.value, true)
  assert.match(u.armadura.value.url, /armadura.webp$/)
  assert.deepEqual(u.ombroE.value.v, [.3*W,.75])
  assert.equal(u.giroCorpo.value, .2)
  f.opcoes({ cenaPortais: "Conversa", trovaoArmadura: false })
  f.desenhar("frente", r)
  assert.equal(u.vestir.value, false)
  f.acao("colapso", 3100)
  f.atualizar(3110)
  f.desenhar("frente", r)
  const quadro = u.quadroAsgard.value
  assert.ok(quadro)
  assert.equal(destino, null)
  f.opcoes({ cenaPortais: "Jogo" })
  assert.equal(quadro.solta, true)
  assert.equal(f.estado.trovao.queda, -1)
  assert.equal(f.estado.trovao.idade, -1)
})

test("only OBS requests a full scene and the overlay clears when Trovão stops", t => {
  const mensagens = []
  const canais = []
  globalThis.window = {}
  globalThis.window.parent = globalThis.window
  t.after(() => { delete globalThis.window })
  t.mock.property(globalThis, "BroadcastChannel", class {
    constructor(nome) { assert.equal(nome, "filtros:portais"); canais.push(this) }
    postMessage(m) { mensagens.push(m) }
    close() { canais.pop() }
  })
  const f = criarDestino(motorTrovao())
  f.ligar()
  f.acao("colapso", 0)
  f.atualizar(20)
  assert.equal(canais.length, 0)
  f.desligar()
  globalThis.obsstudio = {}
  t.after(() => { delete globalThis.obsstudio })
  f.ligar()
  f.opcoes({ cenaPortais: "Conversa" })
  f.acao("colapso", 0)
  f.atualizar(20)
  f.atualizar(80)
  assert.deepEqual(mensagens.map(m => m.tipo), ["preparar", "inicio", "pulso"])
  const id = mensagens[1].id
  canais[0].onmessage({ data: { tipo: "exibindo", id } })
  f.desenhar("frente", { renderer: { render: () => assert.fail("double collapse") } })
  f.acao("fechar", 120)
  assert.equal(mensagens.at(-1).tipo, "fim")
  assert.equal(mensagens.at(-1).id, id)
  f.desligar()
  assert.equal(canais.length, 0)
})

test("each portal has a dock button, a matching world, suit, power and emergency exit", t => {
  globalThis.window = {}
  globalThis.window.parent = globalThis.window
  t.after(() => { delete globalThis.window })
  const f = criarDestino(motorTrovao())
  t.after(() => f.desligar())
  let u, shader
  const r = { renderer: { render(m) { u = m.u; shader = m.shader } } }
  assert.deepEqual(destinos.filter(d => !d.fora).map(d => d.id), ["surpresa"])
  assert.deepEqual(destinos.map(d => d.id), ["surpresa", "trovao", "teia", "escudo", "reator", "furia", "arcano"])
  for (const d of mundos) {
    const botao = destinos.find(x => x.id === d.id)
    assert.ok(existsSync(new URL("../public/stream/"+botao.rosto, import.meta.url)))
    assert.equal(botao.acoes.find(([a]) => a === "raio")[2], d.acao)
    f.ligar(d.id)
    assert.equal(f.hud(), d.nome)
    f.acao("par", 0)
    f.atualizar(3000)
    f.ligar(d.id)
    assert.equal(f.hud(), d.mundo)
    f.acao("raio", 3100)
    f.atualizar(3620)
    f.desenhar("frente", r)
    assert.equal(u.descarga.value, .52)
    assert.ok(shader.includes(`const int estilo = ${d.estilo};`))
    for (const [tex, nome] of [[u.armadura, d.traje ?? d.id], [u.reino,d.fundo]]) {
      assert.ok(tex.value.url.endsWith("/"+nome+".webp"))
      assert.ok(existsSync(new URL(tex.value.url)))
    }
    f.acao("voltar", 3700)
    f.atualizar(3750)
    assert.equal(f.estado.trovao.descarga, -1)
    f.atualizar(5000)
    f.acao("par", 5100)
    f.atualizar(8000)
    f.acao("colapso", 8100)
    f.atualizar(15000)
    assert.equal(f.estado.trovao.som, "vazio")
    f.acao("fechar", 15500)
    assert.equal(f.estado.trovao.queda, -1)
  }
})

test("switching destinations clears a collapse and drops texture requests that finish late", t => {
  globalThis.window = {}
  globalThis.window.parent = globalThis.window
  t.after(() => { delete globalThis.window })
  const pedidos = [], descartes = []
  const motor = motorTrovao()
  motor.THREE.ImageBitmapLoader = class {
    setOptions() {}
    load(url, pronto) {
      const id = url.split("/").pop()
      pedidos.push(() => pronto({ id, close() { descartes.push(id) } }))
    }
  }
  const f = criarDestino(motor)
  f.ligar("teia")
  f.acao("colapso", 0)
  f.atualizar(7000)
  f.ligar("escudo")
  assert.equal(f.estado.trovao.queda, -1)
  assert.equal(f.estado.trovao.som, null)
  pedidos.reverse().forEach(pronto => pronto())
  assert.deepEqual(descartes, ["cidade.webp","fibra.webp"])
  f.acao("par", 7000)
  f.atualizar(7100)
  let desenhos = 0
  f.desenhar("frente", { renderer: { render({ u }) {
    desenhos++
    assert.equal(u.armadura.value.image.id, "vigia.webp")
    assert.equal(u.reino.value.image.id, "hangar.webp")
  } } })
  assert.equal(desenhos, 1)
  f.desligar()
  assert.deepEqual(descartes.slice(-2), ["hangar.webp","vigia.webp"])
})

test("the surprise stays hidden until a real opening and never repeats on a return", t => {
  const mensagens = []
  globalThis.window = { parent: { postMessage(m) { mensagens.push(m.trovao) } } }
  globalThis.location = { origin: "http://localhost" }
  t.after(() => { delete globalThis.window; delete globalThis.location })
  const sorteios = t.mock.method(Math, "random", () => 0)
  const motor = motorTrovao(), f = criarDestino(motor)
  t.after(() => f.desligar())
  f.ligar("surpresa")
  f.atualizar(0)
  assert.deepEqual(f.quer(), { maos: true })
  assert.equal(mensagens.at(-1).destino, "surpresa")
  assert.equal(f.hud(), "Aleatório")
  // Wrong-way opening and return from the void before the first journey.
  f.acao("colapso", 100)
  f.atualizar(6750)
  f.acao("voltar", 6800)
  f.atualizar(9300)
  assert.equal(sorteios.mock.callCount(), 1)
  for (const [i,id] of ["trovao","teia","trovao"].entries()) {
    const agora = 10000+i*13000
    f.acao("par", agora)
    f.atualizar(agora+2400)
    f.ligar("surpresa")
    assert.equal(mensagens.at(-1).modo, "surpresa")
    assert.equal(mensagens.at(-1).destino, id)
    assert.equal(f.quer().ombros, true)
    f.acao("raio", agora+2600)
    f.atualizar(agora+2650)
    assert.equal(sorteios.mock.callCount(), i+1)
    if (i===1) {
      f.acao("colapso", agora+2700)
      f.atualizar(agora+9200)
    }
    f.acao(i===2 ? "fechar" : "voltar", agora+9300)
    f.atualizar(agora+12000)
    assert.equal(mensagens.at(-1).destino, "surpresa")
    assert.equal(sorteios.mock.callCount(), i+2)
  }
})

test("sparse samples still require a full lap and leave the hand free for aiming", () => {
  for (const sinal of [1,-1]) {
    const f = criarViagem()
    for (let i=0; i<=7; i++) {
      const a = sinal*i*Math.PI*2/7
      const h = mao({ x: .48+.30*Math.sin(a), y: .46-.30*Math.cos(a) })
      f.ler([h], i*119)
      f.atualizar(i*119)
      if (i<7) assert.equal(f.estado.idade+f.estado.queda, -2)
    }
    assert.equal(f.estado.queda>=0, sinal>0)
    assert.equal(f.estado.idade>=0, sinal<0)
  }
})

test("the web starts at the wrist and a fist only fires the shock wave", () => {
  const h = mao({ x: .35, y: .11 })
  h[12].y = h[16].y
  h[20].y = h[8].y
  h[18].y = h[6].y
  function disparar(id) {
    const f = criarViagem()
    f.acao("par",0)
    for (let t=3000;t<=3400;t+=40) {
      f.ler([h],t,false,id)
      f.atualizar(t)
    }
    return f.estado.alvo
  }
  assert.deepEqual(disparar("teia"), h[0])
  assert.equal(disparar("escudo"), null)
  h[20].y = h[8].y = h[16].y
  assert.equal(disparar("teia"), null)
  assert.ok(disparar("furia"))
})

test("trail boxes overlap across all eight-segment seams, including the resampled tip", async () => {
  const { criarUniformes, traco } = await import("../public/stream/filtros/portais/desenho.js")
  const u = criarUniformes(motorTrovao().THREE)
  for (const n of [1,8,9,10,17,48,110]) {
    const ps = Array.from({ length: n }, (_, i) => ({ x: .01*i, y: .5+Math.sin(i)*.16 }))
    traco(u,ps,1)
    const m = u.pontos.value
    assert.deepEqual(u.rastro.value[m-1].v,[ps[n-1].x,ps[n-1].y])
    for (let i=1;i<m;i++) {
      const [l,t,r,b] = u.faixas.value[Math.floor((i-1)/8)].v
      for (const k of [i-1,i]) {
        const [x,y] = u.rastro.value[k].v
        assert.ok(x>=l && x<=r && y>=t && y<=b)
      }
    }
  }
})

test("nothing is drawn while idle or while a shader is being built, and the journey waits for it", t => {
  globalThis.window = {}
  globalThis.window.parent = globalThis.window
  t.after(() => { delete globalThis.window })
  const motor = motorTrovao(), prontos = []
  motor.renderer.compileAsync = () => ({ then(pronto) { prontos.push(pronto) } })
  const f = criarDestino(motor)
  t.after(() => f.desligar())
  let desenhos = 0
  const r = { renderer: { render() { desenhos++ } } }
  f.ligar("trovao")
  f.atualizar(0)
  f.desenhar("frente", r)
  f.acao("par", 0)
  for (let now = 100; now <= 5000; now += 100) f.atualizar(now)
  f.desenhar("frente", r)
  assert.equal(desenhos, 0)
  assert.ok(f.estado.trovao.idade < .11)
  prontos.forEach(pronto => pronto())
  for (let now = 5100; now <= 8000; now += 100) f.atualizar(now)
  f.desenhar("frente", r)
  assert.equal(desenhos, 1)
  assert.ok(Math.abs(f.estado.trovao.idade - 3) < .11)
})

test("the page's noise and arcs match the table the shader reads", async () => {
  const { poeira, tabela } = await import("../public/stream/filtros/portais/ruido.js")
  const { relampagos, MAX } = await import("../public/stream/filtros/portais/relampagos.js")
  assert.equal(poeira(3, 2), tabela[2*256+3])
  assert.equal(poeira(-1, 256), tabela[255])
  const e = { idade: 4, poder: 1, giroCorpo: .1, vestir: true, alvo: { x: 1.4, y: .3 }, ombroE: { x: .5, y: .7 }, ombroD: { x: 1.2, y: .72 } }
  let mais = 0
  for (let tempo = 0; tempo < 60; tempo += .05) for (const carga of [0, 1]) {
    const lista = relampagos({ ...e, tempo, carga })
    mais = Math.max(mais, lista.length)
    assert.ok(lista.flat(2).every(Number.isFinite))
  }
  assert.ok(mais > 20 && mais <= MAX)
})
