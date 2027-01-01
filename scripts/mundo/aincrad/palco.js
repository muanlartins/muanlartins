// The stage of a fight: the floor's model, its light, the people and creatures on it, and a camera that moves like
// somebody filming. Everything follows one clock, `passo(dt)`, so a test can play it a frame at a time.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"
import { HORAS, LUZ, c, carregarPintura, criarAr, criarCeu, criarFinal, criarMateriais, mapaDeLuz, plantar, tempo } from "../bancada/visual.js"
import { carregarMovimentos, criarPessoa } from "../bancada/gente.js"
import { carregarBichos } from "./bichos.js"

const V = (a) => new THREE.Vector3(...a)
// The compressed file's three short numbers a vertex, opened once: Direct3D has no such format and converts at each draw.
function alinhar(geo) {
  for (const nome of ["position", "normal", "color"]) {
    const a = geo.attributes[nome]
    if (!a || (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute)) continue
    const k = a.itemSize, v = new Float32Array(a.count * k)
    for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) v[i * k + j] = a.getComponent(i, j)
    geo.setAttribute(nome, nome === "color" ? new THREE.BufferAttribute(Uint8Array.from(v, (x) => Math.round(x * 255)), k, true) : new THREE.BufferAttribute(v, k))
  }
}

export async function criarPalco({ alvo = document.body, hora = "tarde", dpr = null } = {}) {
  const H = HORAS[hora]
  const render = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: !!navigator.webdriver, powerPreference: "high-performance" })
  render.outputColorSpace = THREE.LinearSRGBColorSpace; render.shadowMap.enabled = true; render.shadowMap.type = THREE.PCFShadowMap
  alvo.prepend(render.domElement)
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.2, 900), final = criarFinal(render, H)
  let largura = 1, altura = 1
  const ajustar = () => {
    largura = innerWidth; altura = innerHeight
    const k = dpr ?? Math.min(devicePixelRatio, 1.5), w = Math.round(largura * k), h = Math.round(altura * k)
    camera.aspect = largura / altura; render.setSize(w, h, false); Object.assign(render.domElement.style, { position: "fixed", inset: 0, width: "100%", height: "100%", display: "block" }); final.tamanho(w, h)
  }
  ajustar(); addEventListener("resize", ajustar)
  const sol = new THREE.DirectionalLight(0xffffff, 1)
  sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 30, bottom: -22, near: 10, far: 150 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.05
  sol.position.copy(LUZ).multiplyScalar(75); cena.add(sol, sol.target)

  const leitor = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const [pintura, andar, mov] = await Promise.all([carregarPintura("/modelos/pintura.webp"), leitor.loadAsync("/modelos/aincrad-andar1-leve.glb").then((g) => g.scene), carregarMovimentos("/modelos/movimentos.mundo")])
  andar.updateMatrixWorld(true)
  const luzes = []
  andar.traverse((o) => { const u = o.userData; if (u.tipo === "luz" || u.tipo === "janela") luzes.push({ p: o.getWorldPosition(new THREE.Vector3()), cor: c(u.cor).lerp(c("#ff9a3c"), 0.3), raio: u.raio, forca: u.tipo === "luz" ? 1.25 : 0.75 }) })
  const LM = mapaDeLuz(luzes), M = criarMateriais({ H, pintura, luzes: LM }), mats = M.de(0)
  andar.traverse((o) => { if (!o.isMesh) return; const n = o.name.replace(/^m_/, ""); alinhar(o.geometry); o.material = mats[n] ?? mats.solido; o.receiveShadow = ["solido", "pedra"].includes(n); o.castShadow = ["solido", "vento"].includes(n) })
  // the next floor overhead: no shadow from it, or the whole garden would be in the dark
  const teto = (await leitor.loadAsync("/modelos/aincrad-teto-leve.glb")).scene; teto.position.z = -21.5
  teto.traverse((o) => { if (!o.isMesh) return; const n = o.name.replace(/^m_/, ""); alinhar(o.geometry); o.material = mats[n] ?? mats.solido }); cena.add(teto)
  const ceu = criarCeu({ H, pintura }), foco = new THREE.Vector3(), ar = criarAr({ H, fumacas: [], alvo: foco })
  cena.add(andar, ceu, ar, await plantar("/modelos/aincrad-andar1.grama", { comuns: M.comuns, matriz: andar.matrixWorld }))
  const bichos = await carregarBichos(leitor, { mats: M })

  // the hour's light on somebody
  const S0 = c(H.sombra).lerp(c("#ffffff"), 0.14), L0 = c(H.luz), LAMP = new THREE.Color()
  const pessoa = async (url) => {
    LM.em(-3, 0, LAMP).multiplyScalar(H.lampadas * 0.55)
    return criarPessoa(url, mov, { luz: { uSombra: { value: S0.clone().add(LAMP) }, uRim: { value: c(H.rim) }, uCorLuz: { value: L0.clone().add(LAMP) }, uPontos: { value: 0 } } })
  }

  // ---------------------------------------------------------------- the camera
  const de = { p: new THREE.Vector3(0, 4, 14), a: new THREE.Vector3(0, 1.4, 0), f: 40 }, para = { p: de.p.clone(), a: de.a.clone(), f: 40 }
  let pressa = 3, abalo = 0, soco = 0, t = 0
  const olho = new THREE.Vector3(), mira = new THREE.Vector3(), P = new THREE.Vector3()
  const R = (k) => Math.sin(t * 47 + k * 11.3) * 0.6 + Math.sin(t * 83 + k * 5.1) * 0.4
  const palco = {
    cena, camera, render, final, mats, M, luz: LM, bichos, pessoa, H, tempo,
    get retrato() { return largura / altura < 0.85 }, get tela() { return [largura, altura] },
    /** A shot: where from, at what, how wide; `corte` goes there at once, `v` how fast it glides. */
    plano(p, a, f = 40, { corte = false, v = 3 } = {}) { para.p.copy(Array.isArray(p) ? V(p) : p); para.a.copy(Array.isArray(a) ? V(a) : a); para.f = f; pressa = v; if (corte) { de.p.copy(para.p); de.a.copy(para.a); de.f = f } },
    /** A blow felt: `k` 0…1 shakes, and the lens jumps in a little. */
    tremer(k) { abalo = Math.min(1, Math.max(abalo, k)); soco = Math.max(soco, k) },
    /** Where a point of the world is on the screen, in pixels; null behind the camera. */
    projetar(v) { P.copy(v).project(camera); return P.z > 1 ? null : [(P.x * 0.5 + 0.5) * largura, (0.5 - P.y * 0.5) * altura] },
    passo(dt, real = dt) {
      t += real; tempo.value += dt
      const k = 1 - Math.exp(-pressa * real)
      de.p.lerp(para.p, k); de.a.lerp(para.a, k); de.f += (para.f - de.f) * k
      abalo = Math.max(0, abalo - real * 2.6); soco = Math.max(0, soco - real * 5)
      const q = abalo * abalo, calma = 1 - Math.min(1, abalo * 2)
      olho.copy(de.p); olho.x += Math.sin(t * 0.37) * 0.07 * calma + R(1) * q * 0.28; olho.y += Math.sin(t * 0.53 + 1) * 0.045 * calma + R(2) * q * 0.26
      mira.copy(de.a); mira.x += R(3) * q * 0.16; mira.y += R(4) * q * 0.16
      camera.position.copy(olho); camera.up.set(R(5) * q * 0.03, 1, 0); camera.lookAt(mira); camera.fov = de.f - soco * 2.2; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
      ceu.position.copy(camera.position); foco.copy(camera.position).addScaledVector(camera.getWorldDirection(P), 12)
    },
    desenhar() { final.desenhar(cena, camera) },
  }
  return palco
}
