import assert from "node:assert/strict"
import test from "node:test"
import { readFile, access } from "node:fs/promises"
import { homedir } from "node:os"
import { join } from "node:path"
import * as THREE from "three"
import { criar, paraCamera } from "../public/stream/filtros/torcedor/index.js"
import { lerFace } from "../public/stream/filtros/torcedor/ator.js"
import { codigoDe, receitaDoCodigo } from "../public/stream/torcedor3d/receita.js"
import { configurarKit } from "../public/stream/torcedor3d/kit.js"

test("a piscadela não apaga a fala nem o sorriso", () => {
  const r = lerFace(new THREE.Matrix4().makeRotationY(0.5), {
    eyeBlinkLeft: 0.99,
    eyeBlinkRight: 0.08,
    jawOpen: 0.32,
    mouthSmileLeft: 0.7,
    mouthSmileRight: 0.8,
  })
  assert.equal(r.direita, 1)
  assert.equal(r.esquerda, 0)
  assert.ok(r.sorriso > 0.85 && r.boca > 0.5 && r.boca < 0.8)
  assert.equal(r.y, -0.5)
})

test("mãos livres, máscara opcional e receita original intacta", () => {
  const pecas = {
    mao: { id: "bandeira" },
    mao2: { id: "copo" },
    face: { id: "mascara" },
    chapeu: { id: "gorro" },
    oculos: { id: "lentes" },
  }
  const catalogo = {
    pecas: Object.entries(pecas).map(([slot, p]) => ({ ...p, slot })),
    mascaras: { mascara: { slot: "face", detalhes: { oculos: "lentes", chapeu: "outro" } } },
  }
  const ref = codigoDe({ pecas })
  const slots = (tirar) => Object.keys(receitaDoCodigo(paraCamera(ref, catalogo, tirar)).pecas).sort()
  assert.deepEqual(slots(true), ["chapeu"])
  assert.deepEqual(slots(false), ["chapeu", "face", "oculos"])
  assert.ok(receitaDoCodigo(ref).pecas.mao)
  assert.equal(paraCamera("KP:teste", catalogo, true), "KP:teste")
})

// The kit lives outside Git. Exercise the actual skin, skeleton and clips when
// available, with local files instead of a browser, profile API or webcam.
const pasta = process.env.KIT_TORCEDOR || join(homedir(), ".local/share/muanlartins/criador/kit")
const local = await access(join(pasta, "base.glb")).then(
  () => true,
  () => false,
)
test("avatar, palmas, perda de rosto, trocas e eventos de partida", { skip: !local }, async (t) => {
  const eventos = new EventTarget()
  const fetchLocal = globalThis.fetch
  const originais = Object.getOwnPropertyDescriptors(globalThis)
  const fakes = {
    self: globalThis,
    ProgressEvent: Event,
    addEventListener: eventos.addEventListener.bind(eventos),
    createImageBitmap: async () => ({ width: 512, height: 512, close() {} }),
    OffscreenCanvas: class {
      getContext() {
        return new Proxy({}, { get: () => () => {} })
      }
    },
    fetch: async (req) => {
      const url = new URL(req.url ?? req, "https://local.test")
      if (url.protocol === "blob:") return fetchLocal(req)
      if (url.pathname === "/perfil/torcedores") return Response.json({})
      const bytes = await readFile(join(pasta, url.pathname))
      return new Response(bytes, { headers: { "Content-Length": String(bytes.length) } })
    },
  }
  Object.assign(globalThis, fakes)
  t.after(() => {
    for (const k of Object.keys(fakes)) {
      if (originais[k]) Object.defineProperty(globalThis, k, originais[k])
      else delete globalThis[k]
    }
  })
  configurarKit({ pasta: "https://local.test" })
  const motor = {
    VERT: "void main(){}",
    q: new URLSearchParams("natal=0&quem=teste"),
    quad: (material) => ({ children: [{ material }] }),
    cabeca: new THREE.Matrix4(),
    expressoes: { jawOpen: 0.36, eyeBlinkLeft: 1 },
    rostoEm: 0,
    fail: (_, e) => assert.fail(String(e)),
  }
  const filtro = criar(motor)
  const st = filtro.estado.torcedor
  const desenhos = []
  const R = { renderer: { extensions: { has: () => false }, render: (obj) => desenhos.push(obj) } }
  let now = 0
  function quadro(n = 1) {
    for (let i = 0; i < n; i++) {
      now += 1000 / 60
      filtro.atualizar(now, 1 / 60)
    }
    desenhos.length = 0
    filtro.desenhar("substituir", R)
    return desenhos.at(-1)
  }
  async function esperar(alvo) {
    for (let i = 0; i < 200; i++) {
      const cena = quadro()
      if (st.alvo === alvo && cena?.isScene) return cena
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    assert.fail(filtro.hud())
  }
  assert.ok(filtro.substituiCamera)
  filtro.ligar()
  quadro()
  assert.equal(desenhos.length, 1)
  const cena = await esperar("teste")
  motor.rostoEm = now
  quadro(17)
  assert.ok(st.boca > 0.6 && st.direita > 0.95 && st.esquerda === 0)
  let rosto
  cena.traverse((o) => {
    if (o.morphTargetDictionary?.Fcl_MTH_A != null) rosto = o
  })
  const peso = (nome) => rosto.morphTargetInfluences[rosto.morphTargetDictionary[nome]]
  assert.ok(peso("Fcl_MTH_A") > 0.6 && peso("Fcl_EYE_Close_R") > 0.95)
  // A stalled webcam can leave the last head matrix in place.
  quadro(40)
  assert.ok(!st.rastreando && peso("Fcl_MTH_A") < 0.01)
  motor.cabeca = null
  assert.equal(quadro(32), cena)
  assert.ok(!st.rastreando && st.boca < 0.01 && st.direita < 0.01)
  assert.equal(desenhos.length, 2)
  motor.recorte = true
  assert.equal(quadro(), cena)
  assert.equal(desenhos.length, 1)
  filtro.acao("palmas", now)
  const mao = (lado) => cena.getObjectByName("J_Bip_" + lado + "_Hand").getWorldPosition(new THREE.Vector3())
  const escala = cena.getObjectByName("J_Bip_L_Hand").getWorldScale(new THREE.Vector3()).x
  let batidas = 0,
    contato = false
  for (let i = 0; i < 96; i++) {
    quadro()
    const distancia = mao("L").distanceTo(mao("R")) / escala
    if (distancia < 0.061 && !contato) batidas++
    contato = distancia < 0.061
  }
  assert.equal(batidas, 4)
  const emitir = (tipo, detail) => eventos.dispatchEvent(new CustomEvent("muanlartins-" + tipo, { detail }))
  emitir("torcida", { tipo: "gol", nosso: true })
  quadro(21)
  assert.ok(st.aberto > 0.85 && st.acao === "parado")
  quadro(6)
  assert.equal(st.acao, "comemora")
  quadro(180)
  assert.ok(st.aberto < 0.01)
  emitir("torcida", { tipo: "gol", nosso: false })
  quadro()
  assert.equal(st.acao, "triste")
  const fim = { dados: JSON.stringify({ jogo: "rocket-league", fim: { em: Date.now(), result: "win" } }) }
  emitir("estatisticas", fim)
  quadro(35)
  assert.equal(st.acao, "danca")
  quadro(190)
  emitir("estatisticas", fim)
  filtro.opcoes({ torcedorJogo: false, torcedorInteiro: true })
  emitir("torcida", { tipo: "gol", nosso: true })
  quadro(50)
  assert.ok(st.aberto > 0.98 && st.acao === "parado")
  filtro.opcoes({ torcedor: "outro" })
  assert.equal(quadro(), cena)
  filtro.opcoes({ torcedor: "p:kt23d88bf6a5" })
  assert.notEqual(await esperar("p:kt23d88bf6a5"), cena)
  filtro.opcoes({ torcedor: "" })
  const inicial = await esperar(null)
  assert.ok(inicial.getObjectByName("J_Bip_C_Head"))
  // The ink pass uses two private targets and then the camera's renderer.
  const alvos = []
  Object.assign(R.renderer, {
    extensions: { has: () => true },
    setClearColor() {},
    clear() {},
    getDrawingBufferSize: (v) => v.set(1280, 720),
    setRenderTarget: (a) => alvos.push(a),
  })
  const tela = quadro()
  assert.equal(alvos.length, 3)
  assert.equal(alvos[2], null)
  assert.ok(tela.material.transparent && tela.material.premultipliedAlpha)
  filtro.desligar()
  assert.equal(st.alvo, null)
})
