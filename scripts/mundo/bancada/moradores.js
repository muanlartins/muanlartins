// Everybody in the islands but you: made once, moved each frame by the routine (rotina.js) or by whoever asks (held for a
// gesture, turned to somebody), always walking to where they should be and never popping there.
import { carregarMovimentos, criarPessoa } from "./gente.js"
import * as THREE from "three"
import { criarRotina, lugaresDoMirante, lugaresDoMundo } from "./rotina.js"

const volta = (d) => Math.atan2(Math.sin(d), Math.cos(d))
export const MODELOS = 28 // the sample residents baked so far: gente/g0…g27

/** From the body as it was modelled to how tall it stands here, hat and all (measured on the picture). */
const ALTURA = 0.76
export async function criarMoradores({ cena, chao, rua, giroDaRua, quantos, novaLuz, acender, trem, eu = false, sozinhos = false }) {
  const mov = await carregarMovimentos("/modelos/movimentos.mundo")
  if (mov.clipes.nadar) mov.clipes.nadar.piso = mov.clipes.boiar.piso // a swimmer's and a floater's feet hang from the same water
  const obreiro = new Worker(new URL("./rumos.js", import.meta.url), { type: "module" }), pedidos = new Map()
  let n = 0
  obreiro.onmessage = ({ data }) => { pedidos.get(data.n)?.(data.rumo); pedidos.delete(data.n) }
  obreiro.postMessage({ url: new URL("/modelos/chao.mundo", location.href).href })
  const achar = (de, para, cb) => { pedidos.set(++n, cb); obreiro.postMessage({ n, de, para }) }
  const rotina = criarRotina({ lugares: lugaresDoMundo({ chao, rua, giroDaRua }), achar })
  const noAlto = criarRotina({ lugares: lugaresDoMirante({ chao }), achar }), ALTO = [5, 14, 18, 20, 25, 29] // those who live up there, two by two: each island has its own round
  const passada = (c, escala) => (mov.clipes[c]?.passada ?? 0.5) * escala

  // where people are being put: the islands, or the room one is in
  const palco = { cena, acender, chao }
  /** `modelo`: a sample resident's name, or the address of somebody's own body. */
  async function nova(modelo) {
    const luz = novaLuz(), g = await criarPessoa(modelo.startsWith("/") ? modelo : `/modelos/gente/${modelo}.mundo`, mov, { luz })
    const p = { g, luz, raiz: g.raiz, x: 0, z: 0, y: 0, giro: 0, altura: g.altura * ALTURA, solto: 0, naLuz: [1e9, 0] }
    palco.cena.add(g.raiz); p.dentro = palco.cena !== cena
    return p
  }
  /** Somebody whose body is still on its way: they live their day all the same, unseen, and are dressed when it comes. */
  function porVir(modelo) {
    const raiz = new THREE.Group(), nada = () => {}, g = { raiz, falando: false, altura: 1, escala: 1, clipe: "", ultimo: null, tem: (n) => n in mov.clipes, duracao: (n) => mov.clipes[n]?.dur ?? 0, tocar(n, o) { g.clipe = n; g.ultimo = [n, o] }, olhar: nada, rosto: nada, atualizar: nada, nivel: nada, contorno: nada, descartar: nada }
    cena.add(raiz)
    return { g, luz: novaLuz(), raiz, x: 0, z: 0, y: 0, giro: 0, altura: 1.55, solto: 0, naLuz: [1e9, 0], modelo }
  }
  async function vestir(p) {
    const g = await criarPessoa(`/modelos/gente/${p.modelo}.mundo`, mov, { luz: p.luz }), de = p.g
    g.raiz.visible = de.raiz.visible; g.raiz.position.copy(de.raiz.position); g.raiz.rotation.copy(de.raiz.rotation)
    for (const o of [...de.raiz.children]) g.raiz.add(o)
    de.raiz.parent?.add(g.raiz); de.raiz.removeFromParent()
    Object.assign(p, { g, raiz: g.raiz, altura: g.altura * ALTURA, naLuz: [1e9, 0], modelo: null })
    if (de.ultimo) g.tocar(de.ultimo[0], { ...de.ultimo[1], mistura: 0 })
    g.falando = de.falando
  }
  /** The others' bodies, four at a time, the first ones first. */
  async function vestirTodos() {
    const fila = gente.filter((p) => p.modelo)
    await Promise.all(Array.from({ length: 4 }, async () => { for (let p; (p = fila.shift()); ) await vestir(p).catch((e) => console.warn(e.message)) }))
  }
  /** Puts someone where their numbers say. */
  function assentar(p) {
    p.raiz.position.set(p.x, p.y + (p.acima ?? 0), p.z); p.raiz.rotation.set(p.tomba ?? 0, p.giro, p.rola ?? 0, "YXZ")
    if (Math.hypot(p.x - p.naLuz[0], p.z - p.naLuz[1]) > 0.3) { p.naLuz = [p.x, p.z]; palco.acender(p.luz, p.x, p.z) }
  }
  /** Standing still, or afloat. */
  const parado = (p, mistura = 0.26) => p.g.tocar(chao.agua?.(p.x, p.z) && p.g.tem("boiar") ? "boiar" : "em_pe", { mistura })
  /** The clip for a speed, its feet on the ground. */
  function andando(p, v) {
    if (chao.agua?.(p.x, p.z) && p.g.tem("nadar")) return p.g.tocar("nadar", { velocidade: Math.max(0.7, Math.min(1.5, v / 1.5)), mistura: 0.3 })
    // three gaits, each kept a little past where it began so nobody flickers between two; in step with each other (`fase`)
    const era = p.g.clipe, c = v > (era === "corrida" ? 3.1 : 3.5) ? "corrida" : v > (era === "passear" ? 1.75 : 1.5) ? "trote" : "passear"
    // a run spends most of its stride in the air, where no foot tells how fast the floor goes by
    p.g.tocar(c, { velocidade: Math.max(0.6, Math.min(2.1, v / (c === "corrida" ? 2 * p.g.escala : passada(c, p.g.escala)))), mistura: 0.24, fase: true })
  }

  // a few never get off: they love the train
  const viajantes = trem && quantos > 20 ? { 7: { t: 0, c: 0, a: 0 }, 8: { t: 0, c: 0, a: 1 }, 15: { t: 0, c: 1, a: 2 }, 16: { t: 0, c: 1, a: 3 } } : {}
  const gente = (await Promise.all(Array.from({ length: Math.min(quantos, rotina.quantos + (eu ? 1 : 0)) }, async (_, i) => {
    const p = i || !eu ? porVir("g" + (i % MODELOS)) : await nova("g0").catch((e) => console.warn(e.message)); if (p) p.k = i - (eu ? 1 : 0)
    if (p && viajantes[p.k]) { p.lugar = viajantes[p.k]; trem.ocupado.add(trem.nome(p.lugar)); p.g.tocar(p.k % 2 ? "sentado_quieto" : "sentado_falando") }
    return p
  }))).filter(Boolean)
  { let a = 0, b = 0; gente.forEach((p, i) => { const sobe = ALTO.includes(i) && noAlto.quantos; p.ilha = sobe ? noAlto : rotina; p.vez = sobe ? a++ : eu && !i ? -1 : b++; p.noAlto = Boolean(sobe) }) }
  // the soft dark under everybody's feet, one draw for all
  const manchas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 u; void main(){ float a = 1.0 - smoothstep(0.1, 1.0, length(u)); gl_FragColor = vec4(0.13, 0.09, 0.3, a * a * 0.62); }",
  }), 160)
  manchas.frustumCulled = false; manchas.renderOrder = 1; cena.add(manchas)
  const MM = new THREE.Matrix4()
  let proxima = 0
  const chaoEm = (x, z, y) => chao.altura(x, z) ?? y
  function viver(dt, { segundo: s, camera, olhos, so, falta = null }) {
    if (so) { for (const p of gente) if (p === so || (p.dentro && !p.foi && !p.escondida)) { p.g.atualizar(dt); p.g.nivel(0); p.g.contorno(true) } return } // indoors: nobody else is seen
    // with no server, the ones aboard go for a ride now and then, never with you in it
    if (trem && !trem.remoto && gente.some((p) => p.lugar?.t === 0 && p.k >= 0) && s > proxima) { const de = trem.parada({ t: 0 }); if (de !== null && gente[0]?.lugar?.t !== 0) trem.partir(0, (de + 1 + (Math.floor(s) % 2)) % 3); proxima = s + 46 }
    let m = 0
    for (const p of gente) {
      if (p.foi || p.escondida || p.dentro || (falta && !p.lugar && !(eu && p === gente[0]) && falta(p.x, p.z))) { p.raiz.visible = false; continue }
      if (p.lugar && trem.some(p.lugar)) { p.raiz.visible = false; continue }
      if (p.lugar) { const l = trem.assento(p.lugar); Object.assign(p, { x: l.x, y: l.y, z: l.z, giro: l.giro, sentado: false }); p.g.falando = p.k % 2 === 0 && Math.floor(s / 4) % 3 !== 0; if (p.preso > 0) p.preso -= dt; assentar(p) }
      else if (p.k >= 0 && !sozinhos) {
        const r = p.ilha.agora(p.vez, s)
        if (p.preso > 0) { p.preso -= dt; if (p.gesto) { p.g.tocar(p.gesto, { denovo: p.novo }); p.novo = false } else p.g.tocar("em_pe"); p.g.falando = false; if (p.preso <= 0) p.gesto = null }
        else if (r) {
          const dx = r.x - p.x, dz = r.z - p.z, d = Math.hypot(dx, dz)
          // in their place from the start, once the way is known; who was held up goes after the routine by a real way, never through the air
          if (!p.chegou || r.pula) { p.x = r.x; p.z = r.z; p.giro = r.giro; p.chegou = !r.pensando; p.atras = null; p.nasceu = false }
          else if (d > 1.6 && !p.atras) { const f = (p.atras = { fim: r.fim ?? [r.x, r.z], i: 1 }); achar([p.x, p.z], f.fim, (pts) => { if (pts) f.pts = pts; else { p.chegou = false; p.atras = null } }) }
          if (p.atras && d > 0.5) {
            const f = p.atras, a = f.pts?.[f.i], v = (r.velocidade ?? 1.15) + 1.1
            if (f.pts && !a) p.atras = null
            else if (a) { const ax = a[0] - p.x, az = a[1] - p.z, l = Math.hypot(ax, az), k = Math.min(1, (v * dt) / Math.max(l, 1e-4)); p.x += ax * k; p.z += az * k; p.quer = Math.atan2(ax, az); if (k === 1) f.i++; andando(p, v) } else p.g.tocar("em_pe")
            p.sentado = false; p.base = undefined; p.alto = 0; p.g.falando = false; p.andando = true
          } else { p.atras = null
          const passo = (r.velocidade ?? 0) + (d > 0.25 ? 1.1 : 0)
          if (d > 0.25) { const k = Math.min(1, (passo * dt) / d); p.x += dx * k; p.z += dz * k; p.quer = Math.atan2(dx, dz); andando(p, passo) }
          else { p.x = r.x; p.z = r.z; p.quer = r.giro; if (r.parado) p.g.tocar(r.clipe, { mistura: 0.35, velocidade: 1 }); else andando(p, r.velocidade) }
          p.sentado = Boolean(r.sentado && d <= 0.25); p.base = r.base; p.alto = p.sentado ? r.alto : 0; p.g.falando = Boolean(r.fala); p.andando = !r.parado }
        }
        p.giro += volta((p.quer ?? p.giro) - p.giro) * Math.min(1, dt * 8)
        const y = (p.sentado ? p.base ?? 0.13 : chaoEm(p.x, p.z, p.y)) + (p.alto ?? 0)
        p.y = p.nasceu ? p.y + (y - p.y) * Math.min(1, dt * 12) : y; p.nasceu = true
        // eyes on whoever comes close
        let o = 0
        if (olhos && !p.andando) { const ax = olhos.x - p.x, az = olhos.z - p.z; if (ax * ax + az * az < 12) { o = volta(Math.atan2(ax, az) - p.giro); if (Math.abs(o) > 1.7) o = 0 } }
        p.g.olhar(o)
        assentar(p)
      }
      p.g.atualizar(dt)
      const d = p.raiz.position.distanceTo(camera.position) * (camera.fov / 46)
      if (d < 45 && !p.lugar && !p.luzinha && p.raiz.visible && m < 160) { const h = p.sentado ? p.base ?? p.sentado.base ?? 0.13 : chaoEm(p.x, p.z, p.y), r = 0.82 / (1 + Math.max(0, p.y - h) * 1.2); MM.makeScale(r, 1, r).setPosition(p.x, h + 0.025, p.z); manchas.setMatrixAt(m++, MM) }
      p.g.nivel(d < 9 ? 0 : d < 18 ? 1 : d < 36 ? 2 : 3); p.g.contorno(d < 26)
    }
    manchas.count = m; manchas.instanceMatrix.needsUpdate = true
  }
  return { gente, palco, mov, vestirTodos, viver, assentar, andando, parado, achar, nova, passada }
}
