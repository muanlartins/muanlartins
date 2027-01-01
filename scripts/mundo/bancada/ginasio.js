// The gym: the Ringue's own arena (public/stream/ringue/arena.js, baked in Blender) as a place one goes into, with two
// residents training in the ring all day. The training is a sum over the world's clock, like the trains: everybody sees
// the same punch at the same time and the server sends nothing. In the arena's axes, K times bigger for the world's people.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { montarArena } from "/stream/ringue/arena.js"
import { abrirVista, noMundo } from "./assado.js"
import { criarPessoa } from "./gente.js"
import { criarSala } from "./sala.js"
import { c, relogio } from "./visual.js"

export const K = 1.35
const LONA = 0.5 * K, QUADRIL = 0.33, CICLO = 49, NOMES = ["BENTO", "PITANGA", "KIKO", "CACAU", "TUCA", "JUBA"]
const sorte = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }
/** Rectangles nobody walks through: [x, z, half a width, half a depth]. */
const CHEIO = [[0, 0, 2.62, 2.62], [0.55, -3.42, 2.5, 0.52]]

/** One training, second by second: what each does, from when. [second, clip, goes round?] for the red and the blue. */
function treino(n) {
  const a = [[0, "em_pe", 1], [1.2, "reverencia"], [3.6, "boxe_guarda", 1]], b = [[0, "em_pe", 1], [1.35, "reverencia"], [3.7, "boxe_guarda", 1]], f = [a, b], golpes = []
  let t = 5
  for (let i = 0; t < 33; i++) {
    const at = i % 3 === 2 ? f[Math.floor(sorte(n * 31 + i) * 2)] : f[i % 2], df = at === a ? b : a, pega = sorte(n * 17 + i * 3) < 0.55
    at.push([t, "boxe_um_dois"], [t + 1.02, "boxe_guarda", 1])
    if (pega) df.push([t + 0.3, "apanhar_peito"], [t + 0.62, "boxe_guarda", 1]); else df.push([t + 0.06, "boxe_bloqueio"], [t + 0.96, "boxe_guarda", 1])
    golpes.push([t + 0.31, df === a ? 0 : 1, pega])
    t += 1.35 + sorte(n * 7 + i) * 1.5
  }
  const ganha = sorte(n * 3 + 1) < 0.5 ? 0 : 1, g = f[ganha], p = f[1 - ganha]
  g.push([t, "boxe_um_dois"], [t + 1.02, "boxe_guarda", 1], [t + 2.2, "comemora", 1], [t + 7.4, "em_pe", 1], [t + 9.2, "reverencia"], [t + 11.6, "em_pe", 1])
  p.push([t + 0.52, "nocaute"], [t + 5.6, "levantar_do_chao"], [t + 7.1, "em_pe", 1], [t + 9.3, "reverencia"], [t + 11.7, "em_pe", 1])
  golpes.push([t + 0.55, 1 - ganha, true])
  return { f, golpes, queda: t + 0.5, ganha, nomes: [NOMES[n % 6], NOMES[(n + 1 + Math.floor(sorte(n) * 4)) % 6]] }
}

export async function criarGinasio(k, { pintura, hora, render, mov, novaLuz, mundo }) {
  const sala = criarSala({ pintura, hora, w: 8, d: 8, meiaLuz: 0.86, mundo }), tone = render.toneMapping, sombra = render.shadowMap.type
  const arena = await montarArena({ THREE, cena: sala.cena, render, leve: true, base: "/stream/ringue/arena/" })
  render.toneMapping = tone; render.shadowMap.type = sombra; sala.cena.fog = null; sala.cena.background = null // the page's own, not the world's
  const [OX, , OZ] = mundo.origem
  arena.grupo.scale.setScalar(K); noMundo(arena.grupo)
  // inside the building's eight walls; and, coming in by the tunnel, nothing of it between the camera and you
  const uNE = { value: 99 }
  const vista = abrirVista(arena.grupo, { acima: 1, raio: 1.25, corte: { uniforms: { uNE }, declara: "uniform float uNE;", glsl: `{ vec2 l = vTubo.xz - vec2(${OX.toFixed(2)}, ${OZ.toFixed(2)}), q = abs(l); if (max(q.x, q.y) > 15.7 || q.x + q.y > 22.0 || ((l.x - l.y) * 0.7071 > uNE && vTubo.y > 0.1)) discard; }` } })
  const canto = new THREE.MeshBasicMaterial({ color: c("#131a45") })
  for (const g of [1, 3, 5, 7]) { // its slanting corners, closed
    const a = (g * Math.PI) / 4, porta = g === 3 // the tunnel's
    for (const [x, y, w, h] of porta ? [[-4.05, 5, 5, 10], [4.05, 5, 5, 10], [0, 6.6, 3.2, 6.8]] : [[0, 5, 13.1, 10]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), canto); m.position.set(Math.sin(a) * 15.5 + Math.cos(a) * x, y, Math.cos(a) * 15.5 - Math.sin(a) * x); m.rotation.y = a + Math.PI; sala.cena.add(m) }
  }
  const [PX, PZ] = [4.75, -4.75] // in by the blue tunnel

  // ---------------------------------------------------------------- the floor, the chairs at the ringside
  const livre = (X, Z) => {
    const x = X / K, z = Z / K, canto = Math.abs(x) + Math.abs(z) > 8.3 && z < 0 && Math.abs(Math.abs(x) + z) < 0.75
    if (!(Math.abs(x) < 4.45 && Math.abs(z) < 4.45) && !(canto && Math.abs(x) < 5.9)) return false
    return !CHEIO.some(([a, b, w, d]) => Math.abs(x - a) < w && Math.abs(z - b) < d) && !arena.lugares.some((l) => l.sentado && Math.abs(l.x - x) < 0.2 && Math.abs(l.z - z) < 0.2)
  }
  sala.marcarChao(-9, -9, 9, 9, livre)
  for (const l of arena.lugares) if (l.sentado) sala.assentos.push({ x: l.x * K, z: l.z * K, giro: l.giro, alto: Math.max(0, l.y * K - QUADRIL), texto: "Sentar", r: 1.5, plateia: true })
  sala.luzes([{ p: new THREE.Vector3(0, 4.4, 0), cor: c("#fff0d8"), raio: 8.5, forca: 0.72 }, { p: new THREE.Vector3(-7, 2.4, 0), cor: c("#ff5a6c"), raio: 5.5, forca: 0.5 }, { p: new THREE.Vector3(7, 2.4, 0), cor: c("#5a8cff"), raio: 5.5, forca: 0.5 }])

  // ---------------------------------------------------------------- the two in the ring, gloves on
  const luva = (await new GLTFLoader().loadAsync("/stream/ringue/luva.glb")).scene
  const lutador = async (modelo, cor) => {
    const luz = novaLuz(), g = await criarPessoa(`/modelos/gente/${modelo}.mundo`, mov, { luz }), maos = []
    sala.cena.add(g.raiz)
    for (const lado of ["L", "R"]) {
      const m = luva.clone(true), base = new THREE.Group()
      m.traverse((o) => { if (!o.isMesh || o.userData.casca) return; const n = o.material.name, k = c(n === "couro" ? cor : n === "costura" ? cor : "#eef0f6"); if (n === "costura") k.multiplyScalar(0.35)
        o.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { k: { value: k } }, vertexShader: "varying vec3 n; varying vec3 v; void main(){ n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); v = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "uniform vec3 k; varying vec3 n; varying vec3 v; void main(){ vec3 N = normalize(n); if (!gl_FrontFacing) N = -N; float l = smoothstep(-0.1, 0.25, N.y * 0.8 + 0.2); vec3 h = normalize(normalize(v) + vec3(0.0, 1.0, 0.0)); gl_FragColor = vec4(k * mix(vec3(0.5, 0.42, 0.66), vec3(1.08, 1.03, 0.96), l) + 0.5 * smoothstep(0.93, 0.97, dot(N, h)), 1.0); }" }) })
      if (lado === "R") m.scale.x = -1
      base.add(m); base.scale.setScalar(0.082); g.raiz.add(base)
      maos.push({ base, mao: g.repouso(lado + "_Hand"), braco: g.repouso(lado + "_LowerArm") })
    }
    return { g, luz, maos, x: 0, z: 0, giro: 0, clipe: null }
  }
  const dupla = await Promise.all([lutador("g4", "#ff2f48"), lutador("g11", "#2f74ff")])
  const A = new THREE.Vector3(), B = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), LADO = new THREE.Vector3(), FRENTE = new THREE.Vector3(), M = new THREE.Matrix4()
  function calcar(p) {
    for (const m of p.maos) {
      p.g.osso(m.mao.i, m.mao.v, A); p.g.osso(m.braco.i, m.braco.v, B)
      B.subVectors(A, B).normalize(); LADO.crossVectors(CIMA, B); if (LADO.lengthSq() < 0.01) LADO.set(1, 0, 0); LADO.normalize(); FRENTE.crossVectors(LADO, B)
      m.base.quaternion.setFromRotationMatrix(M.makeBasis(LADO, B, FRENTE)); m.base.position.copy(A).addScaledVector(B, 0.012)
    }
  }

  // ---------------------------------------------------------------- the stands: portraits of the residents, standing at the far seats
  const W = 128, H = 224, N = 12, alvo = new THREE.WebGLRenderTarget(W * N, H * 2, { samples: 4, type: THREE.HalfFloatType })
  {
    const estudio = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.53, 0.53, 1.86, 0, 0.1, 10); cam.position.set(0, 0, 4)
    const antes = render.getRenderTarget(), auto = render.autoClear, cor = render.getClearColor(new THREE.Color()), alfa = render.getClearAlpha(); render.setRenderTarget(alvo); render.setClearColor(0, 0); render.clear(); render.autoClear = false
    await Promise.all(Array.from({ length: N }, async (_, i) => {
      const luz = novaLuz(), g = await criarPessoa(`/modelos/gente/g${(i * 2 + 1) % 28}.mundo`, mov, { luz, casca: 0.008 }); sala.acender(luz, OX + (i % 2 ? 2 : -2), OZ + 2)
      return g
    })).then((gs) => gs.forEach((g, i) => { for (let l = 0; l < 2; l++) { estudio.add(g.raiz); g.tocar(l ? ["comemora", "vibrar", "bater_palmas"][i % 3] : ["em_pe", "conversar", "trocar_peso"][i % 3], { denovo: true, mistura: 0, desde: l ? 0.55 + (i % 4) * 0.16 : i * 0.3 }); g.atualizar(0); g.raiz.updateMatrixWorld(true); alvo.viewport.set(i * W, l * H, W, H); alvo.scissor.set(i * W, l * H, W, H); alvo.scissorTest = true; render.setRenderTarget(alvo); render.render(estudio, cam); g.raiz.removeFromParent() } g.descartar() }))
    alvo.scissorTest = false; alvo.viewport.set(0, 0, W * N, H * 2); render.setRenderTarget(antes); render.autoClear = auto; render.setClearColor(cor, alfa)
  }
  const torcida = arena.distantes.filter((_, i) => sorte(i * 3.7) < 0.62), plano = new THREE.PlaneGeometry(1.06, 1.86).translate(0, 0.93, 0), dado = new Float32Array(torcida.length * 4)
  torcida.forEach((d, i) => dado.set([Math.floor(sorte(i) * N), sorte(i + 50), d.lado === "a" ? 0 : d.lado === "b" ? 1 : sorte(i + 9) < 0.5 ? 0 : 1, 1.02 - d.fila * 0.1], i * 4))
  plano.setAttribute("dado", new THREE.InstancedBufferAttribute(dado, 4))
  const uT = { t: { value: alvo.texture }, s: { value: 0 }, animo: { value: new THREE.Vector2() }, uDe: { value: new THREE.Vector3() }, uAte: { value: new THREE.Vector3() } }
  const multidao = new THREE.InstancedMesh(plano, new THREE.ShaderMaterial({ uniforms: uT, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 dado; uniform float s; uniform vec2 animo; varying vec2 u; varying float k; varying vec3 w; void main(){
      float a = dado.z < 0.5 ? animo.x : animo.y, pula = step(dado.y, a * 1.25) ;
      u = vec2((dado.x + uv.x) / ${N}.0, (uv.y + pula) * 0.5); k = dado.w; vec3 p = position; p.y += pula * abs(sin(s * 6.0 + dado.y * 40.0)) * 0.14 + (1.0 - pula) * sin(s * 1.3 + dado.y * 40.0) * 0.008;
      // each turns to the camera as far as a picture can; from behind there's nobody
      mat4 m = modelMatrix * instanceMatrix; vec2 f = normalize(m[2].xz), v = normalize(cameraPosition.xz - m[3].xz); float de = dot(f, v), e = length(m[0].xyz);
      vec2 l = de > 0.15 ? vec2(v.y, -v.x) : vec2(f.y, -f.x);
      vec4 q = de > 0.15 ? vec4(m[3].xyz + vec3(l.x * p.x, p.y, l.y * p.x) * e, 1.0) : vec4(0.0, -99.0, 0.0, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
    fragmentShader: `uniform sampler2D t; uniform vec3 uDe; uniform vec3 uAte; varying vec2 u; varying float k; varying vec3 w; void main(){ vec4 x = texture2D(t, u); if (x.a < 0.5) discard; vec3 d = uAte - uDe; float q = dot(w - uDe, d) / dot(d, d); if (q < 0.94 && length(w - uDe - d * clamp(q, 0.0, 1.0)) < 1.5) discard; gl_FragColor = vec4(x.rgb / x.a * vec3(0.74, 0.76, 0.96) * k, 1.0); }` }), torcida.length)
  multidao.frustumCulled = false
  torcida.forEach((d, i) => multidao.setMatrixAt(i, M.compose(A.set(d.x * K, d.y * K, d.z * K), Q.setFromAxisAngle(CIMA, d.giro), B.setScalar(0.94 + sorte(i + 3) * 0.12))))
  sala.cena.add(multidao)

  // the front of the house is made of residents (mundo.js puts them there when there's no server): some in the chairs, every other one left free, some on their feet
  const gente = [...sala.assentos.filter((_, i) => i % 2).map((b, i) => ({ ...b, clipe: i % 3 ? "sentado_quieto" : "sentado_falando" })), ...arena.lugares.filter((l) => !l.sentado && Math.abs(l.z) > 4).map((l, i) => ({ x: l.x * K, z: l.z * K, giro: l.giro, alto: l.y * K, clipe: ["trocar_peso", "bater_palmas", "em_pe", "vibrar"][i % 4] }))]

  // ---------------------------------------------------------------- the clock's training
  let n = -1, T = null, dito = "", ante = 0; const animo = { a: 0, b: 0 }, meio = new THREE.Vector3(), olhar = new THREE.Vector3()
  const ensaiar = (seg, dt) => {
    const m = Math.floor(seg / CICLO), s = seg - m * CICLO
    if (m !== n) { n = m; T = treino(m); dito = "" }
    // round each other, slowly, closer to trade and apart to bow
    const perto = Math.min(1, Math.max(0, (s - 3) / 1.6)) * (1 - Math.min(1, Math.max(0, (s - T.queda - 6.8) / 1.4))), giro = 0.5 + m * 1.9 + Math.sin(s * 0.16) * 0.9 * perto, d = 1.15 - 0.62 * perto, cx = Math.sin(s * 0.21 + m) * 0.55 * perto, cz = Math.cos(s * 0.17 + m * 2) * 0.5 * perto
    dupla.forEach((p, i) => {
      const l = T.f[i]; let e = 0; while (e + 1 < l.length && l[e + 1][0] <= s) e++
      const [de, clipe, volta] = l[e], chave = m * 1000 + e
      if (p.clipe !== chave) { p.clipe = chave; p.g.tocar(clipe, { denovo: true, vez: !volta, desde: volta ? (s - de) % p.g.duracao(clipe) : Math.min(s - de, p.g.duracao(clipe)), mistura: clipe.startsWith("apanhar") || clipe === "nocaute" ? 0.07 : 0.16 }) }
      const lado = i ? 1 : -1; p.x = cx + Math.sin(giro) * d * lado; p.z = cz + Math.cos(giro) * d * lado; p.giro = giro + (i ? Math.PI : 0)
      p.g.raiz.position.set(p.x, LONA, p.z); p.g.raiz.rotation.y = p.giro; p.g.atualizar(dt); sala.acender(p.luz, p.x + OX, p.z + OZ); calcar(p)
    })
    const caiu = s > T.queda && s < T.queda + 7, a = caiu ? 1 : Math.max(0, ...T.golpes.map(([q, , pega]) => (pega && s > q && s < q + 1.1 ? 0.42 : 0)))
    for (const [q, i] of [["a", 0], ["b", 1]]) animo[q] += ((caiu && T.ganha !== i ? 0.3 : a) - animo[q]) * Math.min(1, dt * 5)
    const novo = s < 3.6 ? "TREINO ABERTO" : s < T.queda ? T.nomes.join(" × ") : s < T.queda + 7 ? `${T.nomes[T.ganha]} DERRUBOU!` : "BOA LUTA!"
    if (novo !== dito) { dito = novo; arena.desenharTelao(novo, s < 3.6 ? T.nomes.join(" × ") : s < T.queda ? "vermelho contra azul" : "amigos como sempre"); if (s < 4) arena.batida() }
    for (const [q, i] of T.golpes) if (ante < q && s >= q && s - ante < 1) { const p = dupla[i]; if (Math.hypot(p.x, p.z) > 1.3) arena.corda(A.set(p.x / K, 1, p.z / K), 0.6) }
    ante = s; arena.atualizar(seg, dt, animo); uT.s.value = seg; uT.animo.value.set(animo.a, animo.b)
  }
  ensaiar(relogio.segundo, 0)
  return {
    ...k, id: "ginasio", sala, porta: { x: PX * K, z: PZ * K }, entrada: { x: PX * K - 0.7, z: PZ * K + 0.7, giro: -Math.PI / 4 }, filme: null, gente, dupla,
    passar() {}, sair() {},
    passo(camera, seg, eu) {
      const dt = Math.min(0.1, Math.max(0, seg - (this.antes ?? seg))); this.antes = seg; sala.passo(camera, seg); ensaiar(relogio.segundo, dt)
      if (eu) meio.set(eu.x, eu.y + 1, eu.z); else { camera.getWorldDirection(olhar); meio.copy(camera.position).addScaledVector(olhar, 5) }
      if (eu) { const e = (eu.x - OX - eu.z + OZ) * 0.7071; uNE.value = e > 8.5 ? Math.min(e + 0.8, 11.5) : 99 } else uNE.value = 99
      vista.mirar(camera, meio); uT.uDe.value.copy(camera.position); uT.uAte.value.copy(meio)
    },
  }
}
