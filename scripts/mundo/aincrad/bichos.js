// The floor's creatures, moved here: each is a handful of parts on joints (blender/bichos.py). A move is a list of poses
// with their times and `marcas`, the seconds its blows land; what hangs (a bell, a tail, antennae) swings by itself.
//
//   const k = await carregarBichos(leitor, { mats }) ; const b = k.criar("sineiro")
//   b.atuar("patada", { alcance: 5 }) → { marcas, dur } ; b.atualizar(dt) ; b.ferir(1) ; b.segurar("aberto") ; b.sumir()
import * as THREE from "three"

const mola = (k) => (k < 0 ? 0 : k > 1 ? 1 : k)
const E = { l: (k) => k, io: (k) => k * k * (3 - 2 * k), i: (k) => k * k * k, o: (k) => 1 - (1 - k) ** 3, volta: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, bate: (k) => k ** 5 }
// a pose: { joint: [turn x, y, z, move x, y, z, size] }, in radians and metres; "raiz" is the whole body, `a` how far to its prey
const Z7 = [0, 0, 0, 0, 0, 0, 1]
const q = (t, p = {}, e = "io", a) => ({ t, p, e: E[e], a })

const MOVES = {
  pedrusco: {
    rolar: { marcas: [1.22], q: [q(0), q(0.34, { raiz: [0.1, 0, 0, 0, -0.06, -0.3], corpo: [-0.22, 0, 0, 0, 0.02, 0], cabeca: [0.3, 0, 0] }, "io", 0), q(0.52, { raiz: [0, 0, 0, 0, 0.5, -0.42], corpo: [1.2, 0, 0], cabeca: [1.2, 0, 0, 0, -0.1, -0.24, 0.4], rabo: [1.2, 0, 0, 0, 0, 0, 0.5], pata1: [0, 0, 0, 0, 0.2, 0, 0.02], pata2: [0, 0, 0, 0, 0.2, 0, 0.02], pata3: [0, 0, 0, 0, 0.2, 0, 0.02], pata4: [0, 0, 0, 0, 0.2, 0, 0.02] }, "o", -0.05),
      q(0.7, { bola: 1, raiz: [0, 0, 0, 0, -0.06, -0.5], corpo: [6.3, 0, 0] }, "i", -0.05), q(1.22, { bola: 1, corpo: [25.1, 0, 0], raiz: [0, 0, 0, 0, 0.08, 0] }, "i", 1), q(1.5, { bola: 1, corpo: [20, 0, 0], raiz: [0, 0, 0, 0, 1.0, 0] }, "o", 0.55), q(1.86, { raiz: [0, 0, 0, 0, 0, 0], corpo: [12.57, 0, 0], bola: 0.6 }, "i", 0.05), q(2.05, { raiz: [0, 0, 0, 0, -0.1, 0], corpo: [12.57, 0, 0] }, "o", 0), q(2.35, { corpo: [12.57, 0, 0] }, "io", 0)] },
    firmar: { marcas: [], q: [q(0), q(0.3, { raiz: [0, 0, 0, 0, 0.12, 0], corpo: [-0.2, 0, 0], cabeca: [-0.3, 0, 0] }), q(0.5, { raiz: [0, 0, 0, 0, -0.17, 0], corpo: [0.1, 0, 0], cabeca: [0.55, 0, 0, 0, -0.08, -0.14, 0.9] }, "bate"), q(1.1, { raiz: [0, 0, 0, 0, -0.16, 0], cabeca: [0.5, 0, 0, 0, -0.08, -0.14, 0.9] }), q(1.4)] },
    dano: { marcas: [], q: [q(0), q(0.07, { raiz: [-0.16, 0.1, 0.1, 0, 0.05, -0.28], cabeca: [-0.4, 0.2, 0] }, "o"), q(0.5, {}, "volta")] },
  },
  lampiro: {
    piscar: { marcas: [0.95, 1.55], q: [q(0), q(0.45, { raiz: [-0.35, 0, 0, 0, 0.35, -0.3], lanterna: [-0.5, 0, 0], cabeca: [0.3, 0, 0] }), q(0.95, { raiz: [0.5, 0, 0, 0, 0.1, 0.15], lanterna: [0.9, 0, 0] }, "bate", 0.35), q(1.2, { raiz: [-0.3, 0, 0, 0, 0.4, -0.1], lanterna: [-0.4, 0, 0] }, "io", 0.3), q(1.55, { raiz: [0.5, 0, 0, 0, 0.1, 0.15], lanterna: [0.9, 0, 0] }, "bate", 0.5), q(2.2, {}, "io", 0)] },
    po: { marcas: [], q: [q(0), q(0.4, { raiz: [0, 0, 0, 0, 0.5, 0] }), q(1.2, { raiz: [0, 6.283, 0, 0, 0.7, 0], lanterna: [0, 0, 0, 0, 0, 0, 1.15] }), q(1.7, { raiz: [0, 6.283, 0] })] },
    dano: { marcas: [], q: [q(0), q(0.07, { raiz: [-0.5, 0.2, 0.2, 0, 0.12, -0.4], cabeca: [-0.4, 0, 0.2] }, "o"), q(0.6, {}, "volta")] },
  },
  sineiro: {
    patada: { marcas: [1.3], q: [q(0), q(0.5, { torso: [-0.12, 0.34, 0.06], bracoE: [-1.9, 0, 0.3], anteE: [-0.5, 0, 0], cabeca: [0.2, -0.25, 0], bracoD: [0.25, 0, -0.1] }, "io", 0.1), q(1.08, { torso: [-0.2, 0.46, 0.08], bracoE: [-2.5, 0, 0.35], anteE: [-0.7, 0, 0], cabeca: [0.28, -0.35, 0], bracoD: [0.35, 0, -0.1] }, "io", 0.3), q(1.3, { torso: [0.34, -0.3, -0.06, 0, -0.12, 0.25], bracoE: [-0.75, 0, 0.1], anteE: [0.1, 0, 0], cabeca: [-0.1, 0.1, 0], bracoD: [0.5, 0, -0.1] }, "bate", 0.62), q(1.75, { torso: [0.3, -0.26, -0.05, 0, -0.1, 0.25], bracoE: [-0.7, 0, 0.1], cabeca: [-0.1, 0.1, 0], bracoD: [0.45, 0, -0.1] }, "o", 0.62), q(2.5, {}, "io", 0)] },
    cabecada: { marcas: [1.0, 1.75], q: [q(0), q(0.6, { raiz: [0, 0, 0, 0, 0, -0.5], torso: [-0.22, 0, 0], cabeca: [-0.55, 0, 0], bracoE: [0.35, 0, 0], bracoD: [0.35, 0, 0] }, "io", 0), q(1.0, { torso: [0.52, 0, 0, 0, -0.15, 0.3], cabeca: [0.55, 0, 0], bracoE: [-0.6, 0, 0.1], bracoD: [-0.6, 0, -0.1] }, "bate", 0.62), q(1.38, { torso: [-0.1, 0.18, 0.05], cabeca: [-0.5, 0.2, 0.15], bracoE: [0.1, 0, 0], bracoD: [0, 0, 0] }, "io", 0.5), q(1.75, { torso: [0.5, -0.12, -0.05, 0, -0.15, 0.3], cabeca: [0.6, -0.1, -0.1], bracoE: [-0.6, 0, 0.1], bracoD: [-0.6, 0, -0.1] }, "bate", 0.66), q(2.7, {}, "io", 0)] },
    trovao: { marcas: [1.05, 1.7, 2.2], q: [q(0), q(0.7, { torso: [-0.28, 0, 0], cabeca: [-0.4, 0, 0], bracoE: [-0.5, 0, 0.5], bracoD: [-0.5, 0, -0.5], anteE: [-0.8, 0, 0], anteD: [-0.8, 0, 0] }), q(1.05, { torso: [0.22, 0.08, 0], cabeca: [0.2, 0, 0], bracoE: [0.1, 0, 0.35], bracoD: [0.1, 0, -0.35] }, "bate"), q(1.35, { torso: [-0.25, -0.06, 0], cabeca: [-0.4, 0, 0], bracoE: [-0.4, 0, 0.5], bracoD: [-0.4, 0, -0.5], anteE: [-0.7, 0, 0], anteD: [-0.7, 0, 0] }), q(1.7, { torso: [0.24, -0.08, 0], cabeca: [0.2, 0, 0], bracoE: [0.1, 0, 0.35], bracoD: [0.1, 0, -0.35] }, "bate"), q(1.93, { torso: [-0.2, 0, 0], cabeca: [-0.4, 0, 0], bracoE: [-0.4, 0, 0.5], bracoD: [-0.4, 0, -0.5] }), q(2.2, { torso: [0.34, 0, 0], cabeca: [0.3, 0, 0], bracoE: [0.1, 0, 0.3], bracoD: [0.1, 0, -0.3] }, "bate"), q(3.0)] },
    armar: { marcas: [], fica: "armado", q: [q(0), q(0.5, { torso: [0.15, 0, 0], cabeca: [0.1, 0, 0] }), q(1.3, { torso: [-0.34, 0, 0, 0, 0.1, -0.15], cabeca: [-0.32, 0, 0], bracoE: [-1.1, 0.5, 0.5], bracoD: [-1.1, -0.5, -0.5], anteE: [-1.25, 0, -0.5], anteD: [-1.25, 0, 0.5] }, "io")] },
    badalada: { marcas: [1.75], de: "armado", q: [q(0, { torso: [-0.34, 0, 0, 0, 0.1, -0.15], cabeca: [-0.32, 0, 0], bracoE: [-1.1, 0.5, 0.5], bracoD: [-1.1, -0.5, -0.5], anteE: [-1.25, 0, -0.5], anteD: [-1.25, 0, 0.5] }), q(0.9, { raiz: [0, 0, 0, 0, 0.1, -0.2], torso: [-0.55, 0, 0, 0, 0.28, -0.25], cabeca: [-0.5, 0, 0], bracoE: [-2.5, 0, 0.5], bracoD: [-2.5, 0, -0.5], anteE: [-0.8, 0, 0], anteD: [-0.8, 0, 0] }), q(1.5, { raiz: [0, 0, 0, 0, 0.16, -0.25], torso: [-0.62, 0, 0, 0, 0.32, -0.3], cabeca: [-0.55, 0, 0], bracoE: [-2.7, 0, 0.5], bracoD: [-2.7, 0, -0.5], anteE: [-0.9, 0, 0], anteD: [-0.9, 0, 0] }), q(1.75, { torso: [0.58, 0, 0, 0, -0.3, 0.35], cabeca: [-0.1, 0, 0], bracoE: [-1.0, 0, 0.15], bracoD: [-1.0, 0, -0.15], anteE: [0.1, 0, 0], anteD: [0.1, 0, 0] }, "bate", 0.3), q(2.4, { torso: [0.54, 0, 0, 0, -0.28, 0.35], bracoE: [-0.95, 0, 0.15], bracoD: [-0.95, 0, -0.15] }, "o", 0.3), q(3.3, {}, "io", 0)] },
    dano: { marcas: [], q: [q(0), q(0.08, { torso: [-0.14, 0.12, 0.03, 0, 0, -0.12], cabeca: [-0.25, 0.25, 0.1] }, "o"), q(0.6, {}, "volta")] },
    furia: { marcas: [], q: [q(0), q(0.5, { torso: [0.3, 0, 0, 0, -0.1, 0], cabeca: [0.5, 0, 0], bracoE: [-0.3, 0, 0.1], bracoD: [-0.3, 0, -0.1] }), q(0.95, { torso: [-0.5, 0, 0, 0, 0.2, 0], cabeca: [-0.65, 0, 0], bracoE: [-0.7, 0, 1.0], bracoD: [-0.7, 0, -1.0], anteE: [-0.9, 0, 0], anteD: [-0.9, 0, 0] }, "o"), q(1.9, { torso: [-0.46, 0.05, 0, 0, 0.2, 0], cabeca: [-0.6, 0.1, 0], bracoE: [-0.7, 0, 0.95], bracoD: [-0.7, 0, -0.95], anteE: [-0.9, 0, 0], anteD: [-0.9, 0, 0] }, "l"), q(2.6)] },
  },
}
// how each stands when something holds it there
const FICAR = {
  armado: MOVES.sineiro.badalada.q[0].p,
  aberto: { pedrusco: { raiz: [0, 0, 0.35, 0, -0.1, 0], corpo: [0.15, 0, 0.3], cabeca: [0.45, 0, 0.3] }, lampiro: { raiz: [0.5, 0, 0.3, 0, -0.5, 0], cabeca: [0.5, 0, 0.2], lanterna: [0.2, 0, 0] }, sineiro: { raiz: [0, 0, 0, 0, -0.08, 0], torso: [0.48, 0.1, 0.06, 0, -0.38, 0.1], cabeca: [0.55, 0.15, 0.1], bracoE: [-0.75, 0, 0.15], bracoD: [-0.55, 0, -0.1], anteE: [-0.15, 0, 0], anteD: [0, 0, 0] } },
}
const PENDE = { sineiro: { sino: [7.5, 0.5], badalo: [13, 0.5] }, pedrusco: { rabo: [60, 5] }, lampiro: { lanterna: [26, 1.6] } } // [pull, drag]

export async function carregarBichos(leitor, { mats, url = "/modelos/aincrad-bichos-leve.glb" }) {
  const g = await leitor.loadAsync(url), fixos = mats.de(0)
  // the painted materials read the world's place for their strokes: on something that moves they would swim
  const vivo = (x) => {
    const m = mats.pintado(x, 0), troca = (s, a, b) => { if (!s.includes(a)) throw Error("visual.js mudou: " + a.slice(0, 40)); return s.replace(a, b) }
    m.vertexShader = troca(troca(m.vertexShader, "varying vec4 vCor;", "varying vec4 vCor; varying vec3 vP; varying vec3 vO;"), "vec3 transformed = position;", "vec3 transformed = position; vP = position; vO = normal;")
    let f = troca(m.fragmentShader, "varying vec4 vCor; varying vec3 vN;", "varying vec4 vCor; varying vec3 vP; varying vec3 vO; uniform vec3 uClarao; varying vec3 vN;")
    f = troca(f, "(vW.xz + vW.y * vec2(0.7, 0.4)) / 13.0", "(vP.xz + vP.y * vec2(0.7, 0.4)) / 2.6")
    f = troca(troca(f, "vec3(vW.x * co - vW.z * se, vW.y, -vW.x * se - vW.z * co) / TAM[tx]", "vP * 2.2 / TAM[tx]"), "vec3(N.x * co - N.z * se, N.y, -N.x * se - N.z * co)", "normalize(vO)")
    f = troca(f, "gl_FragColor = vec4(comBruma(min(cor, vec3(uAgua > 0.5 ? 2.0 : 1.25)), vW), 1.0);", "gl_FragColor = vec4(mix(min(cor, vec3(1.25)), uClarao * 1.5, uClarao.b * 0.75), 1.0);")
    m.fragmentShader = f.replace("sm = getShadowMask() * 1.0;", "sm = mix(1.0, getShadowMask(), 0.55);").replace("* sombraDaNuvem(vW)", "")
    return m
  }
  const TINTA = { vertexShader: "uniform float uCasca; varying vec3 vCor; attribute vec4 color; void main(){ vCor = color.rgb; vec4 w = modelMatrix * vec4(position, 1.0); w.xyz += normalize(mat3(modelMatrix) * normal) * clamp(distance(w.xyz, cameraPosition) * 0.0012, uCasca, 0.02); gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "varying vec3 vCor; void main(){ gl_FragColor = vec4(mix(vec3(0.0, 0.078, 0.278), vCor * 0.5, 0.3), 1.0); }" }
  function criar(tipo) {
    const uClarao = { value: new THREE.Color(0, 0, 0) }, todos = [], solido = vivo({}), vento = vivo({ uMacio: 0.16, uFolha: 1 }), brilho = fixos.brilho.clone()
    for (const m of [solido, vento]) { m.uniforms.uClarao = uClarao; todos.push(m) }
    brilho.uniforms.uForca = { value: 1.25 }
    const tinta = new THREE.ShaderMaterial({ ...TINTA, side: THREE.BackSide, uniforms: { uCasca: { value: tipo === "sineiro" ? 0.011 : 0.006 } } })
    const raiz = new THREE.Group(), corpo = new THREE.Group(), J = { raiz: corpo }; raiz.add(corpo)
    const nos = {}; g.scene.traverse((o) => { if (o.name.startsWith(tipo + "__")) nos[o.name] = o })
    const nova = (o, pai) => { // the joints copied with their meshes
      const [, nome, grupo] = o.name.split("__")
      if (!grupo) {
        const j = new THREE.Group(); j.position.copy(o.position); pai.add(j); J[nome] = j; j.userData.pouso = o.position.clone()
        for (const f of o.children) nova(f, j)
      } else {
        const cru = o.isMesh ? o : o.children.find((x) => x.isMesh), mg = grupo.replace(/\.?\d+$/, ""), m = new THREE.Mesh(cru.geometry, { solido, pedra: solido, vento, brilho, magia: fixos.magia, sigma: fixos.magia }[mg] ?? solido)
        // the compressed file keeps a scale and a place in the mesh
        m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.castShadow = true; m.receiveShadow = mg === "solido"
        pai.add(m)
        if (!["brilho", "magia", "vento"].includes(mg)) { const c = new THREE.Mesh(cru.geometry, tinta); c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.copy(m.scale); pai.add(c) }
      }
    }
    for (const o of Object.values(nos)) if (!o.parent?.name.startsWith(tipo + "__") && !o.name.split("__")[2]) nova(o, corpo)
    J.raiz.userData.pouso = new THREE.Vector3()

    const nomes = Object.keys(J), atual = Object.fromEntries(nomes.map((n) => [n, [...Z7]])), antes = {}, balanco = {}
    let t = Math.random() * 9, move = null, tm = 0, alcance = 3, aFim = null, mistura = 0, ficar = null, kFica = 0, clarao = 0, avanco = 0, avancoDe = 0, piscar = 2, pesoFica = {}, bola = 0, tempo = 1
    for (const [n, [k, d]] of Object.entries(PENDE[tipo] ?? {})) balanco[n] = { k, d, a: 0, v: 0, b: 0, w: 0 }
    const de = (a, n, i) => a?.[n]?.[i] ?? Z7[i]
    const b = {
      tipo, raiz, J, falta: () => (move ? move.q.at(-1).t - tm : 0),
      atuar(nome, { alcance: l = alcance, fim = null, ritmo = 1 } = {}) {
        const m = MOVES[tipo][nome]; if (!m) { if (fim) fim(); return { marcas: [], dur: 0 } }
        for (const n of nomes) antes[n] = [...atual[n]]
        // turns of a roll are undone, so what comes next starts upright
        for (const n of nomes) for (let i = 0; i < 3; i++) antes[n][i] = Math.atan2(Math.sin(antes[n][i]), Math.cos(antes[n][i]))
        avancoDe = avanco; move = m; tm = 0; alcance = l; aFim = fim; mistura = 0.14; tempo = ritmo; if (m.de) ficar = null
        return { marcas: m.marcas.map((x) => x / ritmo), dur: m.q.at(-1).t / ritmo }
      },
      segurar(n) { ficar = n; pesoFica = n ? (FICAR[n][tipo] ?? FICAR[n]) : pesoFica },
      tocarSino(f = 3) { if (balanco.sino) { balanco.sino.v += f; balanco.badalo.v -= f * 1.6 } },
      ferir(k = 1) { clarao = 0.14 * k; if (!move) b.atuar("dano"); b.tocarSino(1.2) },
      brilhar(k) { brilho.uniforms.uForca.value = k },
      onde(alvo, n = "cabeca") { return J[n].getWorldPosition(alvo) },
      sumir(k) { raiz.scale.setScalar(Math.max(0.001, 1 - k)) },
      atualizar(dt) {
        t += dt; kFica += ((ficar ? 1 : 0) - kFica) * Math.min(1, dt * 7); clarao = Math.max(0, clarao - dt); uClarao.value.setRGB(0.8, 0.9, 1).multiplyScalar(mola(clarao / 0.1) * (tipo === "sineiro" ? 0.45 : 0.75)); mistura = Math.max(0, mistura - dt)
        const alvo = {}; let av = 0; bola = 0
        if (move) {
          tm += dt * tempo
          const Q = move.q; let i = 1; while (i < Q.length - 1 && Q[i].t < tm) i++
          const A = Q[i - 1], B = Q[i], k = B.e(mola((tm - A.t) / (B.t - A.t)))
          for (const n of nomes) { alvo[n] = Z7.map((_, c) => { const a = de(A.p, n, c), z = de(B.p, n, c); return a + (z - a) * k }); if (mistura) { const m = E.io(mistura / 0.14); for (let c = 0; c < 7; c++) alvo[n][c] += (antes[n][c] - alvo[n][c]) * m } }
          av = (A.a ?? 0) + ((B.a ?? 0) - (A.a ?? 0)) * k; if (mistura) av += (avancoDe - av) * E.io(mistura / 0.14)
          bola = Math.max(A.p.bola ?? 0, 0) * (1 - k) + (B.p.bola ?? 0) * k
          if (tm >= Q.at(-1).t) { const f = aFim; if (move.fica) { ficar = move.fica; kFica = 1; pesoFica = FICAR[move.fica] } move = null; aFim = null; f?.() }
        } else for (const n of nomes) alvo[n] = Z7.map((z, c) => z + (de(pesoFica, n, c) - z) * kFica)
        avanco = av
        // breathing, looking about, wings: under whatever it does
        const r = Math.sin(t * 1.9), calmo = move ? 0.35 : 1 - 0.5 * kFica, s = (n, i, v) => { if (alvo[n]) alvo[n][i] += v }
        if (tipo === "pedrusco") { s("corpo", 6, r * 0.014 * calmo); s("corpo", 4, r * 0.012 * calmo); s("cabeca", 1, Math.sin(t * 0.7) * 0.22 * calmo * (1 - bola)); s("cabeca", 0, Math.sin(t * 1.3) * 0.05 * calmo); if (bola > 0.01) for (const n of ["pata1", "pata2", "pata3", "pata4", "cabeca", "rabo"]) alvo[n][6] = Math.min(alvo[n][6], 1 - bola * 0.985) }
        if (tipo === "lampiro") {
          const f = Math.sin(t * 21) * (ficar ? 0.25 : 1), f2 = Math.sin(t * 21 - 0.7) * (ficar ? 0.25 : 1)
          s("raiz", 4, 0.35 + Math.sin(t * 2.1) * 0.09); s("raiz", 3, Math.sin(t * 1.1) * 0.10); s("raiz", 2, Math.sin(t * 1.1 + 1) * 0.06)
          s("asa1", 1, 0.25 + f * 0.55); s("asa2", 1, -0.25 - f * 0.55); s("asa3", 1, 0.15 + f2 * 0.42); s("asa4", 1, -0.15 - f2 * 0.42); s("cabeca", 2, Math.sin(t * 1.6) * 0.08)
        }
        if (tipo === "sineiro") {
          s("torso", 4, r * 0.022 * calmo); s("torso", 2, Math.sin(t * 0.8) * 0.018 * calmo); s("cabeca", 1, Math.sin(t * 0.55) * 0.14 * calmo); s("cabeca", 0, Math.sin(t * 0.95 + 1) * 0.05 * calmo)
          s("bracoE", 0, r * 0.022); s("bracoD", 0, r * 0.022); s("bracoE", 4, r * 0.012 * calmo); s("bracoD", 4, r * 0.012 * calmo)
          // the knuckles stay on the ground while the body rises and falls
          if (!move && kFica < 0.1) { s("anteE", 4, -r * 0.034); s("anteD", 4, -r * 0.034) }
        }
        piscar -= dt; if (piscar < -0.13) piscar = 2 + Math.random() * 3.5
        for (const n of nomes) {
          const a = alvo[n], j = J[n], v = atual[n]
          for (let c = 0; c < 7; c++) v[c] = a[c]
          j.rotation.set(v[0], v[1], v[2], "YXZ"); j.position.copy(j.userData.pouso); j.position.x += v[3]; j.position.y += v[4]; j.position.z += v[5] + (n === "raiz" ? av * alcance : 0); j.scale.setScalar(Math.max(0.001, v[6]))
        }
        if (J.olhos) J.olhos.scale.y = piscar < 0 ? 0.08 : ficar === "aberto" ? 0.35 : 1
        // what hangs: a pendulum pushed by how its parent turns
        for (const [n, m] of Object.entries(balanco)) {
          const pai = J[n].parent, px = pai.rotation.x + (pai.parent?.rotation?.x ?? 0), ac = m.px === undefined ? 0 : px - m.px; m.px = px
          m.v += (-m.k * (m.a + px * (n === "sino" ? 1 : 0)) - m.d * m.v) * dt - ac * (n === "rabo" ? 3 : 1.2); m.a += m.v * dt; m.a = Math.max(-1.1, Math.min(1.1, m.a))
          J[n].rotation.x += m.a
        }
      },
    }
    b.atualizar(0)
    return b
  }
  return { criar, MOVES }
}
