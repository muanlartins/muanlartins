// The birthday (festa.html; Luan, 2026-12-31: "consideravelmente melhorar a festa de aniversário, que vai ser o uso mais
// comum dessa cena… quero todo um preparo pra que seja um evento digno"), in the place of the first Parabéns round the
// kitchen's cake (2026-12-14). It happens on the dance floor, on a set of its own (scripts/festa/blender/aniversario.py,
// festa/casa/aniversario.glb), and the Sala dock's Festa tab runs it:
//
//   montando    the set comes in piece by piece (the table, the panels, the balloons one by one, PARABÉNS, the cake),
//               everyone comes to the floor and gets a party hat; the birthday's person behind the table, Luan by them
//   esperando   until the dock says sing, or its countdown ends: the chat brings gifts (!presente) and lets balloons
//               go (!balao)
//   apagando    the lights go down, the candles are lit one by one
//   cantando    the traditional tune, a band and a choir with no words (hinos.py's "parabens": the melody is free, the
//               Brazilian words aren't), everyone clapping
//   gritos      "É pique", "É hora", "Rá-tim-bum", the name: the room's shout (the narrator's voices, a crowd of them)
//   pedido      a wish, close on them; then they blow: the candles out, the lights, the confetti
//   festa       our song (sons/viva-voce.mp3, letra.js), everyone dancing, the words on the screen
//   foto        everyone turns to the camera: three, two, one; the picture on the screen, and in the dock to download
//   bolo        the cake's cut: the first slice to whoever they (or the dock) say, who comes up for it, then a plate
//               for each, in lines before the table (servir.js), the cake smaller as it goes
//   presentes   the gifts opened one by one on a stand, with their rarities and cards (presentes.js, sorteio.js)
//   brinde      a toast: everyone's glass up, and their story on the channel on the screen
//   solta       the party goes on round the set, which stays until the dock takes it down; the dock can have another
//               photo, late gifts or another toast from here (`refazer`)
//
// Whoever's birthday it is wears a crown, not a party hat. The photo carries everybody's name (foto.js) and stays
// hung in the yard for good (varal.js).
//
// The page closes whenever OBS leaves the scene, so what's on is kept in `festa:aniversario` and the set is back, up at
// once, when it opens again (up to 6 h).
//
// criarAniversario({ cena, casa, nav, gente, cam, base, dono, atividades }) → { preparar, cantar, proxima,
//   encerrar, refazer, presente, semRecado, balao, fatia, atualizar(t, dt), desenhar(hud, t, h), depoisDeDesenhar(canvas), estado(), … }
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { criarTinta } from "./casa_assada.js"
import { corDireta } from "./impostor.js"
import { ANIVERSARIO as T } from "./textos.js"
import { LETRA } from "./letra.js"
import { sortear, limparRecado, ITENS } from "./sorteio.js"
import { criarPresentes, QUEM_ABRE, VOLTA_DA_MESA } from "./presentes.js"
import { criarServico } from "./servir.js"
import { escreverNomes } from "./foto.js"
import { pendurar, reduzir } from "./varal.js"
import { HISTORIA } from "./textos.js"

// the set's middle on the dance floor (world), its front toward the yard (−z)
const ONDE = { x: 13.5, z: 37.75, y: 0.045 }
const RECUO = -0.6 // the panels farther back than they were baked: room for two behind the table
const mundo = (x, z, y = 0) => new THREE.Vector3(ONDE.x - x, ONDE.y + y, ONDE.z - z)
const DELE = [0.98, -0.92] // the birthday's person (clear of their name on the panel; by the cake for the song), and Luan
const LUAN = [-0.98, -0.92]
const NO_BOLO = 0.52
const OLHO_DA_FOTO = [0, 5.9]
const VARAL = { x0: 10.8, x1: 16.2, z0: 32.8, z1: 41.2 } // quintal.py's middle bay, its own beams at 33 and 41
const CORES_BALAO = ["#2a50c8", "#fbf3e4", "#f0b93c", "#f0805a", "#9db4ff"]
const BATIDA = 0.5 // the tune's beat (s), its first note 1.5 s in
const BPM = 128 // our song's
const GUARDADO = "festa:aniversario"
const FOTO = "festa:foto"
const suave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const mola = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2)
const acaso = (a, b) => a + Math.random() * (b - a)

// ---------------------------------------------------------------- the sound
const ARQUIVOS = {
  tradicional: new URL("./sons/tradicional.mp3", import.meta.url).href,
  nossa: new URL("./sons/viva-voce.mp3", import.meta.url).href,
  ovacao: new URL("../sons/torcida/palmas-ovacao.mp3", import.meta.url).href,
  buzina: new URL("../sons/torcida/buzina-festa.mp3", import.meta.url).href,
  // the room's own noise: real parties (brand/twitch/festa_sons.py)
  ...Object.fromEntries(
    ["conversa", "farra-assobio", "farra-palmas", "farra-yay", "farra-gritos", "farra-chegou", "farra-multidao", "lingua-1", "lingua-2", "lingua-3", "encher", "papel", "rufo", "oooh", "aaah", "risada", "susto", "tintim"]
      .map((n) => [n, new URL(`../sons/festa/${n}.mp3`, import.meta.url).href]),
  ),
}
function criarSom({ narrador }) {
  let ctx = null, saida = null
  const buffers = {}
  const vozes = new Map()
  function abrir() {
    if (!ctx) {
      ctx = new AudioContext()
      saida = ctx.createGain()
      saida.gain.value = 0.5
      saida.connect(ctx.destination)
      for (const [k, url] of Object.entries(ARQUIVOS))
        fetch(url).then((r) => r.arrayBuffer()).then((d) => ctx.decodeAudioData(d)).then((b) => (buffers[k] = b)).catch(() => {})
    }
    ctx.resume?.()
    return ctx
  }
  function buffer(b, { vol = 1, atraso = 0, tom = 1, some = 0, lado = 0 } = {}) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner()
    p.pan.value = lado
    s.buffer = b
    s.playbackRate.value = tom
    g.gain.value = vol
    s.connect(g).connect(p).connect(saida)
    const t = ctx.currentTime + atraso
    s.start(t)
    if (some) {
      g.gain.setValueAtTime(vol, t + some - 1)
      g.gain.linearRampToValueAtTime(0, t + some)
      s.stop(t + some)
    }
    return {
      parar(em = 1.2) {
        const a = ctx.currentTime
        g.gain.cancelScheduledValues(a)
        g.gain.setValueAtTime(g.gain.value, a)
        g.gain.linearRampToValueAtTime(0, a + em)
        try { s.stop(a + em) } catch {}
      },
      agora: () => ctx.currentTime - t,
    }
  }
  function tom(f0, f1, dur, { vol = 0.2, tipo = "sine", atraso = 0 } = {}) {
    if (!abrir()) return
    const t = ctx.currentTime + atraso
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = tipo
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(f1, t + dur)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur)
    o.connect(g).connect(saida)
    o.start(t)
    o.stop(t + dur + 0.02)
  }
  let ruidoB = null
  function ruido(dur, { vol = 0.3, de = 800, ate = 800, q = 0.8, ataque = 0.005, atraso = 0 } = {}) {
    if (!abrir()) return
    if (!ruidoB) {
      ruidoB = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const d = ruidoB.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    const t = ctx.currentTime + atraso
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = ruidoB
    f.type = "bandpass"
    f.Q.value = q
    f.frequency.setValueAtTime(de, t)
    f.frequency.exponentialRampToValueAtTime(ate, t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur)
    s.connect(f).connect(g).connect(saida)
    s.start(t, Math.random())
    s.stop(t + dur + 0.02)
  }
  // the room's shout: the narrator's plain voices (edge-tts's own, nobody's imitation), each line asked for ahead
  function pedirVoz(texto) {
    if (!narrador || narrador === "0" || !texto || vozes.has(texto)) return
    abrir()
    const um = (voz) =>
      fetch(`${narrador}/falar`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ texto, voz }), signal: AbortSignal.timeout(40000) })
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((d) => d && ctx.decodeAudioData(d))
        .then((b) => b && { b, inicio: comeco(b) })
        .catch(() => null)
    const lista = []
    vozes.set(texto, lista)
    for (const v of ["francisca", "antonio"]) um(v).then((b) => (b ? lista.push(b) : lista.length || vozes.delete(texto)))
  }
  // where the voice starts in its buffer (the reader leaves a silence first)
  function comeco(b) {
    const d = b.getChannelData(0)
    for (let i = 0; i < d.length; i += 32) if (Math.abs(d[i]) > 0.03) return Math.max(0, i / b.sampleRate - 0.01)
    return 0
  }
  function coro(texto, { vol = 0.34, n = 12 } = {}) {
    const lista = vozes.get(texto)
    if (!lista?.length) return
    for (let i = 0; i < n; i++) {
      const { b, inicio } = lista[i % lista.length]
      const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner()
      s.buffer = b
      s.playbackRate.value = acaso(0.94, 1.24)
      g.gain.value = vol * acaso(0.6, 1)
      p.pan.value = acaso(-0.8, 0.8)
      s.connect(g).connect(p).connect(saida)
      s.start(ctx.currentTime + acaso(0, 0.07), inicio)
    }
  }
  // the party's murmur while people arrive and wait: the take over itself, crossfaded, until told to stop
  let fundoAte = 0, fundos = []
  function fundo(vol) {
    if (!vol) {
      if (fundos.length) for (const f of fundos) f.parar(1.5)
      fundos = []
      fundoAte = 0
      return
    }
    if (!abrir() || !buffers.conversa || ctx.currentTime < fundoAte - 1.5) return
    fundos = [...fundos.slice(-1), buffer(buffers.conversa, { vol })]
    fundoAte = ctx.currentTime + buffers.conversa.duration
  }
  return {
    abrir,
    fundo,
    /** Several takes at once, each at its own time, side and pitch: [[name, volume, delay s], …]. */
    farra: (lista) => lista.forEach(([n, vol, atraso = 0]) => abrir() && buffers[n] && buffer(buffers[n], { vol, atraso, tom: acaso(0.96, 1.05), lado: acaso(-0.5, 0.5) })),
    pedirVoz,
    coro,
    tocar: (nome, o) => (abrir() && buffers[nome] ? buffer(buffers[nome], o) : null),
    duracao: (nome) => buffers[nome]?.duration ?? 0,
    estouro: (k = 1) => (tom(acaso(420, 760) * k, 140, 0.09, { vol: 0.16 }), ruido(0.05, { vol: 0.12, de: 2600, ate: 900 })),
    pousar: () => (tom(95, 48, 0.16, { vol: 0.16 }), ruido(0.1, { vol: 0.07, de: 420, ate: 180 })),
    plim: (i = 0) => [0, 0.07].forEach((a, k) => tom(880 * 2 ** ((i * 2 + k * 7) / 12), 870 * 2 ** ((i * 2 + k * 7) / 12), 0.5, { vol: 0.09, atraso: a, tipo: "triangle" })),
    palma: (vol = 0.4) => { for (let i = 0; i < 6; i++) ruido(0.07, { vol: vol * acaso(0.4, 1), de: acaso(1000, 2000), ate: 900, atraso: acaso(0, 0.03) }) },
    bumbo: (vol = 0.6) => tom(140, 44, 0.28, { vol }),
    sopro: () => ruido(0.9, { vol: 0.5, de: 1800, ate: 500, q: 0.5, ataque: 0.12 }),
    apagar: () => tom(520, 90, 0.7, { vol: 0.16, tipo: "triangle" }),
    acender: (i) => (ruido(0.18, { vol: 0.12, de: 3000, ate: 5200, ataque: 0.03 }), tom(660 * 2 ** (i / 6), 655 * 2 ** (i / 6), 0.6, { vol: 0.07, tipo: "triangle" })),
    bip: (alto) => tom(alto ? 1320 : 880, alto ? 1318 : 879, 0.16, { vol: 0.14, tipo: "square" }),
    camera: () => (ruido(0.05, { vol: 0.5, de: 4200, ate: 2400 }), ruido(0.07, { vol: 0.4, de: 2600, ate: 1500, atraso: 0.09 })),
    voo: () => ruido(0.5, { vol: 0.1, de: 500, ate: 2200, ataque: 0.2 }),
  }
}

// ---------------------------------------------------------------- paper and sparks
function criarConfete(cena, N = 760) {
  const malha = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.11), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N)
  malha.frustumCulled = false
  malha.visible = false
  const cores = ["#ffd166", "#85a7ff", "#f4f5f7", "#e0483f", "#6fbf73", "#ff9ac2", "#2a50c8"].map((c) => new THREE.Color(c))
  const ps = Array.from({ length: N }, (_, i) => (malha.setColorAt(i, cores[i % cores.length]), { p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), chao: true }))
  cena.add(malha)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), um = new THREE.Vector3(1, 1, 1)
  let prox = 0, ate = -1
  return {
    // `n` pieces out of a cannon at `de`, toward `dir`
    canhao(de, dir, n, forca, t) {
      malha.visible = true
      ate = t + 14
      for (let i = 0; i < n; i++) {
        const c = ps[prox++ % N]
        c.p.copy(de)
        c.v.copy(dir).multiplyScalar(forca * acaso(0.5, 1)).add(new THREE.Vector3(acaso(-1.4, 1.4), acaso(-0.8, 1.2), acaso(-1.4, 1.4)))
        c.r.set(acaso(0, 6), acaso(0, 6), acaso(0, 6))
        c.w.set(acaso(-5, 5), acaso(-5, 5), acaso(-5, 5))
        c.chao = false
      }
    },
    atualizar(t, dt) {
      if (!malha.visible) return
      if (t > ate) return void (malha.visible = false)
      ps.forEach((c, i) => {
        if (!c.chao) {
          c.v.y -= 9.8 * dt
          c.v.multiplyScalar(1 - Math.min(0.9, dt * 2.3))
          c.v.y = Math.max(-0.85, c.v.y)
          c.p.addScaledVector(c.v, dt)
          c.p.x += Math.sin(t * 3 + i) * dt * 0.35
          c.p.z += Math.cos(t * 2.3 + i * 1.7) * dt * 0.25
          c.r.x += c.w.x * dt
          c.r.y += c.w.y * dt
          if (c.p.y < ONDE.y + 0.012) {
            c.p.y = ONDE.y + 0.012 + (i % 7) * 0.001
            c.r.set(Math.PI / 2, 0, c.r.z)
            c.chao = true
          }
        }
        malha.setMatrixAt(i, m.compose(c.p, q.setFromEuler(c.r), um))
      })
      malha.instanceMatrix.needsUpdate = true
    },
  }
}
// gold sparks (the fountains by the cake, a ribbon off a gift), over the dark too
function criarFaiscas(cena, N = 900) {
  const geo = new THREE.BufferGeometry()
  const pos = new Float32Array(N * 3).fill(-99), vida = new Float32Array(N)
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3))
  geo.setAttribute("aVida", new THREE.BufferAttribute(vida, 1))
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aVida; varying float v; void main(){ v = aVida; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = (4.0 + 26.0 * v) / max(0.6, -p.z) * 2.2; }`,
    fragmentShader: `varying float v; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - r), 1.6) * smoothstep(0.0, 0.35, v); gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.93, 0.68), v), a); }`,
  }))
  pts.frustumCulled = false
  pts.renderOrder = 1002
  pts.visible = false
  cena.add(pts)
  const v = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, dur: 1 }))
  let prox = 0
  const fontes = []
  function soltar(p, n, forca, abre, dur) {
    for (let i = 0; i < n; i++) {
      const k = prox++ % N
      pos.set([p.x, p.y, p.z], k * 3)
      const a = acaso(0, Math.PI * 2), r = acaso(0, abre)
      v[k].x = Math.cos(a) * r * forca
      v[k].z = Math.sin(a) * r * forca
      v[k].y = forca * acaso(0.6, 1)
      v[k].dur = acaso(0.5, 1) * dur
      vida[k] = 1
    }
    pts.visible = true
  }
  return {
    soltar,
    fonte: (p, t, dur) => fontes.push({ p, ate: t + dur }),
    atualizar(t, dt) {
      for (let i = fontes.length - 1; i >= 0; i--) {
        if (t > fontes[i].ate) fontes.splice(i, 1)
        else soltar(fontes[i].p, 5, 3.1, 0.24, 0.85)
      }
      if (!pts.visible) return
      let viva = false
      for (let k = 0; k < N; k++) {
        if (vida[k] <= 0) continue
        viva = true
        vida[k] = Math.max(0, vida[k] - dt / v[k].dur)
        if (!vida[k]) pos[k * 3 + 1] = -99
        v[k].y -= 6.5 * dt
        pos[k * 3] += v[k].x * dt
        pos[k * 3 + 1] += v[k].y * dt
        pos[k * 3 + 2] += v[k].z * dt
      }
      geo.attributes.position.needsUpdate = geo.attributes.aVida.needsUpdate = true
      pts.visible = viva || fontes.length > 0
    },
  }
}

// The lights down: a sheet over the picture that multiplies it to a night blue, warm round the candles. The baked house
// has no light to turn off, so this is it; what glows (flames, sparks) draws over it.
function criarNoite(cena) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendEquation: THREE.AddEquation,
    uniforms: { uK: { value: 0 }, uLuz: { value: 0 }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uR: { value: 0.3 }, uT: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform float uK, uLuz, uR, uT; uniform vec2 uC; varying vec2 vUv;
      void main(){
        vec2 d = (vUv - uC) * vec2(16.0 / 9.0, 1.0);
        float treme = 1.0 + 0.03 * sin(uT * 11.0) + 0.02 * sin(uT * 23.0);
        float g = exp(-dot(d, d) / (uR * uR * treme)) * uLuz;
        vec3 noite = vec3(0.13, 0.15, 0.34);
        vec3 c = mix(noite, vec3(1.0, 0.86, 0.62), g);
        gl_FragColor = vec4(mix(vec3(1.0), c, uK), 1.0);
      }`,
  })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
  m.frustumCulled = false
  m.renderOrder = 1000
  m.visible = false
  cena.add(m)
  return { m, u: mat.uniforms }
}

let _brilho = null
function brilho() {
  if (_brilho) return _brilho
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, "rgba(255,225,160,1)")
  r.addColorStop(0.35, "rgba(255,190,90,0.45)")
  r.addColorStop(1, "rgba(255,170,60,0)")
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return (_brilho = new THREE.CanvasTexture(c))
}

// ---------------------------------------------------------------- the set
// The set's pieces out of one of its files: { pecas: { name: group }, marcas }
async function lerPecas(url, tinta) {
  const { scene } = await new GLTFLoader().loadAsync(url)
  const pecas = {}
  const marcas = {}
  scene.updateMatrixWorld(true)
  scene.traverse((o) => o.userData?.tipo && (marcas[o.name] = o))
  const mapa = new Map()
  for (const m of Object.values(marcas)) {
    if (m.userData.tipo !== "peca") continue
    const nome = m.userData.grupo
    const o = scene.getObjectByName(nome)
    if (!o) continue
    const p = new THREE.Group()
    const malhas = []
    o.traverse((x) => x.isMesh && malhas.push(x))
    for (const x of malhas) {
      const t = x.material.map
      if (t && !mapa.has(t.uuid)) {
        t.anisotropy = 8
        mapa.set(t.uuid, new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }))
      }
      const n = new THREE.Mesh(x.geometry, mapa.get(t?.uuid) ?? x.material)
      p.add(n)
      if (!/^(fatia|chapeu|coroa|copo|tapete|presente)/.test(nome)) p.add(new THREE.Mesh(x.geometry, tinta))
    }
    const u = m.userData
    const atras = /^(painel|arco|letra)/.test(nome)
    p.position.set(u.px ?? m.position.x, u.py ?? m.position.y, (u.pz ?? m.position.z) + (atras ? RECUO : 0))
    p.rotation.y = u.giro ?? 0
    p.rotation.z = u.pg ?? 0
    p.userData = { y: p.position.y }
    p.visible = false
    pecas[nome] = p
  }
  return { pecas, marcas }
}
async function montarCenario({ base }) {
  const grupo = new THREE.Group()
  grupo.position.set(ONDE.x, ONDE.y, ONDE.z)
  grupo.rotation.y = Math.PI
  const tinta = criarTinta(1.4)
  // the gifts' file missing takes nothing else down: closed boxes, no crown and no toast's glass then
  const [{ pecas, marcas }, lembrancas] = await Promise.all([
    lerPecas(`${base}aniversario.glb`, tinta),
    lerPecas(`${base}lembrancas.glb`, tinta).catch((e) => (console.error("lembrancas.glb", e), { pecas: {} })),
  ])
  Object.assign(pecas, lembrancas.pecas)
  pecas.bolo_cortado.position.copy(pecas.bolo.position)
  pecas.bolo_cortado.userData.y = pecas.bolo.userData.y
  for (const k of ["bolo_2", "bolo_3"]) pecas[k]?.position.copy(pecas.bolo.position)
  // the hat goes in the far guests' pictures too, which keep the screen's colours as written
  for (const k of ["chapeu", "coroa"]) pecas[k]?.traverse((x) => {
    if (!x.isMesh || !x.material.map) return
    const t = x.material.map.clone()
    t.colorSpace = THREE.NoColorSpace
    x.material = corDireta(new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }))
  })
  const moldes = Object.fromEntries(Object.entries(pecas).filter(([k]) => /^(fatia$|chapeu$|coroa$|copo$|presente_|caixa_|tampa_|item_)/.test(k)))
  for (const [k, p] of Object.entries(pecas)) if (!moldes[k]) grupo.add(p)

  // ---------- the flames
  const velas = JSON.parse(marcas.m_bolo.userData.velas).map(([x, z, y], i) => {
    const g = new THREE.Group()
    const mb = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })
    const fora = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 12, 10), mb("#ff9d2e", 0.9))
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), mb("#fff6cf"))
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    fora.renderOrder = 1001
    nucleo.renderOrder = 1002
    halo.renderOrder = 1001
    halo.scale.setScalar(0.17)
    g.add(fora, nucleo, halo)
    g.position.set(x, y + 0.004, z)
    g.visible = false
    pecas.bolo.add(g)
    // its smoke, once blown
    const fumo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), color: "#aab2c8", transparent: true, opacity: 0, depthWrite: false }))
    fumo.position.copy(g.position)
    pecas.bolo.add(fumo)
    return { g, fora, nucleo, halo, fumo, fase: i * 1.9, acesa: false, apagou: -1 }
  })

  // ---------- the balloons: each inflates on its own
  const lista = JSON.parse(marcas.baloes.userData.lista)
  const perfil = []
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI
    perfil.push(new THREE.Vector2(Math.max(0.0001, Math.sin(a) * (1 - 0.13 * Math.max(0, Math.cos(a)))), -Math.cos(a) * (Math.cos(a) > 0 ? 1.22 : 1)))
  }
  perfil[0].set(0.0001, -1)
  perfil.splice(16, 1, new THREE.Vector2(0.05, 1.2), new THREE.Vector2(0.12, 1.3), new THREE.Vector2(0.0001, 1.27))
  const geoBalao = new THREE.LatheGeometry(perfil, 20)
  geoBalao.rotateX(Math.PI)
  const matBalao = new THREE.MeshPhongMaterial({ shininess: 70, specular: "#8c8c8c" })
  const baloes = new THREE.InstancedMesh(geoBalao, matBalao, lista.length)
  baloes.frustumCulled = false
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3()
  const cor = new THREE.Color()
  const giros = lista.map(() => [acaso(-0.9, 0.9), acaso(0, 6), acaso(-0.9, 0.9)])
  lista.forEach(([, , z, , c], i) => baloes.setColorAt(i, cor.set(CORES_BALAO[c]).multiplyScalar(0.62 + 0.38 * suave((z + 0.02) / 0.26))))
  function encher(k) {
    // k: 0 none … 1 all full; each by its order along the garland
    lista.forEach(([x, y, z, r, , ordem], i) => {
      const u = mola(Math.min(1, Math.max(0, (k * 1.12 - ordem) / 0.12)))
      baloes.setMatrixAt(i, M.compose(P.set(x, y, z - 0.86 + RECUO), Q.setFromEuler(E3.set(...giros[i])), S.setScalar(Math.max(1e-4, r * 0.98 * u))))
    })
    baloes.instanceMatrix.needsUpdate = true
  }
  encher(0)
  grupo.add(baloes)

  // ---------- the name on the round panel
  const tela = document.createElement("canvas")
  tela.width = tela.height = 1024
  const tex = new THREE.CanvasTexture(tela)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const pp = marcas.m_painel.userData
  const placa = new THREE.Mesh(new THREE.CircleGeometry(pp.raio - 0.11, 64), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
  placa.position.set(0, pp.meio, 0.034)
  pecas.painel.add(placa)
  function escrever(nome, motivo) {
    const c = tela.getContext("2d")
    c.clearRect(0, 0, 1024, 1024)
    c.textAlign = "center"
    c.textBaseline = "middle"
    // small stars and dots round the edge
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2, r = 450 - (i % 3) * 26
      c.fillStyle = ["#f0b93c", "#f4f5f7", "#9db4ff", "#f2a0b5"][i % 4]
      c.beginPath()
      c.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 6 + (i % 3) * 3, 0, Math.PI * 2)
      c.fill()
    }
    // the name as big as it fits, broken in two at a space or an underscore if it's long
    const partes = nome.length > 11 && /[ _]/.test(nome.slice(2, -2)) ? partirNome(nome) : [nome]
    let tam = 230
    const larg = () => Math.max(...partes.map((p) => c.measureText(p).width))
    do c.font = `700 ${(tam -= 6)}px 'Space Grotesk', sans-serif`
    while (larg() > 730 && tam > 60)
    c.fillStyle = "#ffffff"
    // the middle of the panel stands behind the cake: the name goes in its upper half
    const y0 = 330 - ((partes.length - 1) * tam) / 2
    partes.forEach((p, i) => c.fillText(p, 512, y0 + i * tam * 0.98))
    if (motivo) {
      let tm = 74
      do c.font = `600 ${(tm -= 3)}px 'Space Grotesk', sans-serif`
      while (c.measureText(motivo).width > 700 && tm > 30)
      c.fillStyle = "#f0b93c"
      c.fillText(motivo, 512, y0 + (partes.length - 1) * tam + tam * 0.5 + 62)
    }
    tex.needsUpdate = true
  }
  return { grupo, pecas, moldes, velas, encher, escrever, baloes, geoBalao, matBalao }
}
function partirNome(nome) {
  const meio = nome.length / 2
  let k = -1
  for (let i = 2; i < nome.length - 2; i++) if (/[ _]/.test(nome[i]) && (k < 0 || Math.abs(i - meio) < Math.abs(k - meio))) k = i
  return nome[k] === "_" ? [nome.slice(0, k + 1), nome.slice(k + 1)] : [nome.slice(0, k), nome.slice(k + 1)]
}

// ---------------------------------------------------------------- the camera's shots, in the set's coordinates
// [from (x, z, y), to, looking at from, to, seconds]
const TOMADAS = {
  montando: [[[-3.4, 5.6, 1.7], [2.8, 6.2, 2.3], [0, -0.8, 1.0], [0, -0.8, 1.15], 17]],
  esperando: [
    [[0, 7.2, 2.9], [0, 6.2, 2.5], [0, -0.4, 1.0], [0, -0.4, 1.05], 11],
    [[1.3, -1.25, 2.15], [-1.1, -1.25, 2.2], [0.3, 2.9, 0.9], [-0.3, 2.9, 0.9], 10],
    [[-4.3, 3.0, 1.7], [-3.3, 3.3, 1.55], [-2.6, 0.7, 0.45], [-2.2, 0.4, 0.6], 9],
    [[1.8, 1.65, 1.75], [0.7, 1.6, 1.6], [0, -0.3, 1.0], [0, -0.3, 1.05], 10],
    [[4.4, 3.4, 1.6], [3.6, 3.7, 1.6], [2.0, 0.4, 0.75], [1.4, 0.2, 0.85], 9],
  ],
  apagando: [[[0, 5.6, 2.3], [0, 3.9, 1.9], [0, -0.4, 1.1], [0, -0.4, 1.2], 5]],
  cantando: [
    [[0, 3.9, 1.9], [0, 2.3, 1.62], [0, -0.4, 1.2], [0, -0.5, 1.28], 8.5],
    [[0.9, -1.25, 2.15], [-0.7, -1.25, 2.1], [0, 2.6, 1.0], [0, 2.6, 1.0], 8],
  ],
  gritos: [
    [[-2.3, 4.7, 2.3], [-1.6, 4.3, 2.1], [0, -0.2, 1.1], [0, -0.2, 1.1], 4.2],
    [[-0.9, -1.25, 2.1], [0.5, -1.25, 2.1], [0, 2.7, 1.0], [0, 2.7, 1.0], 4.2],
    [[1.7, 4.6, 2.2], [1.2, 4.0, 2.0], [0, -0.4, 1.15], [0, -0.4, 1.15], 6],
  ],
  pedido: [[[-0.25, 1.35, 1.6], [-0.05, 0.95, 1.56], [0.4, -0.75, 1.3], [0.42, -0.75, 1.34], 7]],
  festa: [
    [[0, 6.0, 2.6], [0, 5.0, 2.3], [0, 0.2, 1.0], [0, 0.2, 1.0], 9],
    [[1.6, -1.25, 2.1], [-1.4, -1.25, 2.15], [0.3, 2.8, 0.9], [-0.3, 2.8, 0.9], 9],
    [[-4.6, 2.2, 1.5], [-4.0, 3.0, 1.7], [0, 1.6, 0.9], [0.4, 1.4, 0.9], 8.5],
    [[1.7, 1.6, 1.65], [0.7, 1.55, 1.6], [0.2, -0.8, 1.15], [0.1, -0.8, 1.2], 8.5],
    [[1.9, 4.3, 2.3], [0.7, 4.9, 2.4], [0, 0.2, 0.9], [0, 0.2, 0.9], 9],
  ],
  foto: [
    [[0, 5.95, 2.5], [0, 5.8, 2.45], [0, 0.9, 1.0], [0, 0.9, 1.02], 12],
    // and then where it's hung (varal.js)
    [[-4.1, 1.75, 1.6], [-6.2, 1.25, 1.66], [-6.5, -0.5, 1.5], [-7.2, 0.15, 1.62], 4],
  ],
  bolo: [
    [[-0.35, 2.05, 1.5], [-0.15, 1.65, 1.42], [0.2, -0.1, 1.05], [0.26, -0.1, 1.06], 6.5],
    [[1.1, -1.25, 2.15], [-1.1, -1.25, 2.1], [0.2, 2.8, 0.9], [-0.2, 2.8, 0.9], 10],
    [[-1.45, -1.2, 1.7], [-1.3, -1.1, 1.62], [0.5, 1.2, 0.95], [0.6, 1.2, 0.95], 8],
    [[-1.1, -1.25, 1.75], [0.5, -1.25, 1.85], [-0.5, 2.6, 0.95], [0.4, 2.6, 0.95], 9],
    [[1.45, -1.2, 1.7], [1.3, -1.1, 1.62], [-0.5, 1.2, 0.95], [-0.6, 1.2, 0.95], 8],
  ],
  // the gifts on the mat, then the stand and whoever opens them: the shot changes with each (presentes.js says to
  // which), the last of them closing in on the best one
  presentes: [
    [[-3.0, 2.9, 1.75], [-2.0, 3.3, 1.75], [-2.65, 0.85, 0.4], [-0.3, 0.95, 0.85], 4.6],
    [[0.3, 3.35, 1.5], [0.1, 3.0, 1.42], [0, 1.05, 0.98], [0, 1.05, 1.0], 8],
    [[-0.85, 3.15, 1.4], [-0.6, 2.9, 1.36], [0.02, 1.05, 0.98], [0.02, 1.05, 1.0], 8],
    [[0.95, 3.1, 1.62], [0.65, 2.9, 1.5], [-0.04, 1.05, 0.96], [-0.04, 1.05, 0.98], 8],
    [[0, 3.5, 1.6], [-0.05, 2.6, 1.3], [0, 1.05, 0.98], [-0.1, 1.05, 1.02], 9],
  ],
  brinde: [
    [[0.5, 3.6, 1.6], [0.4, 2.5, 1.35], [0.25, 1.0, 1.0], [0.34, 1.0, 1.05], 8],
    [[0, 6.4, 2.7], [0, 5.4, 2.4], [0, 0.4, 1.0], [0, 0.4, 1.0], 12],
  ],
}
const TOMADAS_A_MAO = ["foto", "presentes", "brinde"] // the phase says when each comes

// The chants: [phase's word, shouts, seconds apart]
const GRITOS = [
  ["pique", 5, 0.5],
  ["hora", 5, 0.5],
  ["ratimbum", 1, 1.4],
  ["nome", 3, 0.85],
]
/** A mouth singing at beat `b`: open on it, closed (a smile again) between. */
const canto = (b) => Math.max(0, Math.abs(Math.cos(b * Math.PI)) - 0.35) * 1.15
// The photo's poses (gestos.js), the ones with a hand low and the ones that go up behind them
const POSES_DA_FRENTE = ["paz", "joinha", "palma", "paz_dupla", "hangloose", "punho", "paz"]
const POSES_DE_TRAS = ["palmas_no_alto", "paz_e_palma", "punhos", "palma", "paz_dupla", "punho"]
const ORDEM = ["montando", "esperando", "apagando", "cantando", "gritos", "pedido", "festa", "foto", "bolo", "presentes", "brinde", "solta"]

export function criarAniversario({ cena, nav, gente, cam, camera, base, dono, bonecoDoDono = null, atividades = () => null, narrador = "http://127.0.0.1:8788", chapeus = true, historia = async () => null, aoFotografar = () => {} }) {
  const som = criarSom({ narrador })
  const confete = criarConfete(cena)
  const faiscas = criarFaiscas(cena)
  const noite = criarNoite(cena)
  let cenario = null, carregando = null
  let a = null // what's on: { nome, login, motivo, fase, desde, presentes: [login], primeiro, contagem }
  let abrir = null // the walking grid's cells back
  let pulsoAnt = -1
  let avisarApagar = null
  let chapeuDoDono = null // takes his party hat off
  const presentes = criarPresentes({ cena, gente, mundo, som, faiscas, confete })
  const servico = criarServico({ gente, mundo, som, faiscas, cena, fatia: () => novaFatia(), cortar: (f) => mostrarBolo(f) })
  let moverDono = null // the page's: Luan's character by some points, then facing a way
  let naFrente = false // whoever it's for has come round the table
  let contos = [] // the toast's lines about them
  let maoDoDono = null // { o, tipo, desde }: a plate or a glass in Luan's hand
  const soltos = [] // the chat's balloons in the air: { login, g, x, z, desde }
  let musica = null
  let foto = null // { tela, desde }
  let tirarFoto = false, flash = -9
  let escuro = 0, luzDasVelas = 0
  const agoraS = () => performance.now() / 1000

  const carregar = () => (carregando ??= montarCenario({ base }).then((c) => {
    cenario = c
    cena.add(c.grupo)
    c.grupo.visible = false
    presentes.ligar(c)
    return c
  }).catch((e) => (console.error("aniversario.glb", e), (carregando = null))))

  // ---------- the pergola's lights over the table: the middle bay's two strings would cross PARABÉNS in every shot
  // from the front, so they come off with the set up (one mesh with the whole yard's furniture: its triangles there)
  let varal = null // [{ malha, com, sem }]
  function semVaral(sim) {
    if (!varal) {
      varal = []
      const feitas = new Map()
      cena.updateMatrixWorld(true)
      cena.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry.index) return
        o.geometry.boundingBox ?? o.geometry.computeBoundingBox()
        const cx = new THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
        if (cx.max.x - cx.min.x < 30 || cx.max.z < 38 || cx.min.z < 10) return
        if (!feitas.has(o.geometry)) {
          const g = o.geometry, pos = g.attributes.position, ix = g.index
          const dentro = new Uint8Array(pos.count), p = new THREE.Vector3()
          for (let i = 0; i < pos.count; i++) {
            p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
            dentro[i] = p.x > VARAL.x0 && p.x < VARAL.x1 && p.z > VARAL.z0 && p.z < VARAL.z1 && p.y > 2.1 && p.y < (p.z > 33.12 && p.z < 40.88 ? 2.985 : 2.785) ? 1 : 0
          }
          const novo = []
          for (let i = 0; i < ix.count; i += 3) {
            const a0 = ix.getX(i), b0 = ix.getX(i + 1), c0 = ix.getX(i + 2)
            if (!(dentro[a0] && dentro[b0] && dentro[c0])) novo.push(a0, b0, c0)
          }
          const sem = new THREE.BufferGeometry()
          for (const [k, at] of Object.entries(g.attributes)) sem.setAttribute(k, at)
          sem.setIndex(novo)
          sem.boundingBox = g.boundingBox
          sem.boundingSphere = g.boundingSphere
          feitas.set(g, novo.length < ix.count ? sem : null)
        }
        const sem = feitas.get(o.geometry)
        if (sem) varal.push({ malha: o, com: o.geometry, sem })
      })
    }
    for (const v of varal) v.malha.geometry = sim ? v.sem : v.com
  }

  // ---------- where everyone stands: rows in arcs round the front, an aisle in the middle so the cake is seen
  function lugares() {
    const out = []
    const giroPara = (x, z) => { const p = mundo(x, z), m = mundo(0, -0.2); return Math.atan2(m.x - p.x, m.z - p.z) }
    if (a.login && a.login !== dono) out.push({ ...ponto(...DELE), giro: Math.PI, para: a.login })
    ;[2.05, 2.75, 3.45, 4.15, 4.85].forEach((r, fila) => {
      const abre = [1.02, 1.0, 1.0, 0.95, 0.85][fila], n = Math.floor((abre * 2 * r) / 0.68)
      const meio = []
      for (let i = 0; i <= n; i++) {
        const g = -abre + (i / n) * abre * 2
        const x = Math.sin(g) * r, z = Math.cos(g) * r
        if (Math.abs(x) < 0.5) continue
        meio.push({ ...ponto(x, z), giro: giroPara(x, z), lx: x })
      }
      // from the middle out, so a small party stands together before the cake
      meio.sort((p, q) => Math.abs(p.lx) - Math.abs(q.lx))
      out.push(...meio)
    })
    return out.filter((s) => s.para || nav.andavel(s.x, s.z)).map((s) => ({ comodo: "pista", ...s }))
    function ponto(x, z) { const p = mundo(x, z); return { x: p.x, z: p.z } }
  }

  // ---------- the picture: rows before the table, the cake and whoever it's for seen through the middle, each one
  // walking to the nearest place, all facing the camera
  function arrumarNaFoto() {
    const olho = mundo(...OLHO_DA_FOTO)
    const todos = gente.comLugar(), gentes = todos.filter((p) => p.login !== a.login)
    // again when somebody else gets there while the count runs
    if (a.naFoto === todos.length) return
    a.naFoto = todos.length
    const filas = gentes.length <= 7 ? 1 : gentes.length <= 14 ? 2 : gentes.length <= 21 ? 3 : 4
    const porFila = Math.ceil(gentes.length / filas)
    const vagas = []
    for (let i = 0; i < gentes.length; i++) {
      const fila = Math.floor(i / porFila), k = i % porFila
      // the row nearest the table first (they stand behind), from the aisle out, every other row half a place over
      const lado = k % 2 ? 1 : -1, x = lado * (0.78 + (fila % 2) * 0.27 + Math.floor(k / 2) * 0.54) + (lado > 0 ? 0.18 : 0)
      const m = mundo(x, 1.1 + fila * 0.54)
      vagas.push({ x: m.x, z: m.z })
    }
    porNasVagas(gentes, vagas, (p) => olho, todos)
  }
  // for the gifts and the toast: two wings beside the stand, the middle open to the camera, everyone half turned to it;
  // a big party's last ones go behind the camera
  function abrirAlas() {
    const gentes = gente.comLugar().filter((p) => p.login !== a.login)
    if (a.alas === gentes.length) return
    a.alas = gentes.length
    const vagas = gentes.map((_, i) => {
      if (i < 20) {
        // five a row, two of them on the mat's side; each row stands wider, as the camera sees
        const fila = Math.floor(i / 5), n = i % 5, lado = n % 2 ? -1 : 1
        const m = mundo(lado * ((lado > 0 ? 1.12 : 1.05) + fila * 0.17 + Math.floor(n / 2) * 0.5), 0.84 + fila * 0.45)
        return { x: m.x, z: m.z }
      }
      const k = i - 20, m = mundo(-3 + (k % 11) * 0.6, 4.4 + Math.floor(k / 11) * 0.55)
      return { x: m.x, z: m.z }
    })
    porNasVagas(gentes, vagas, () => mundo(0, 2.1))
  }
  // each one to the nearest of the places, turned to a point
  function porNasVagas(gentes, vagas, paraOnde, todos = gentes) {
    gente.fazerTodos((p) => {
      p.lugar.antes ??= { x: p.lugar.x, z: p.lugar.z, giro: p.lugar.giro }
      return null
    })
    for (const p of [...gentes].sort((p, q) => q.z - p.z)) {
      let melhor = 0
      vagas.forEach((v, i) => Math.hypot(v.x - p.x, v.z - p.z) < Math.hypot(vagas[melhor].x - p.x, vagas[melhor].z - p.z) && (melhor = i))
      Object.assign(p.lugar, vagas.splice(melhor, 1)[0])
    }
    for (const p of todos) {
      const o = paraOnde(p)
      p.lugar.giro = Math.atan2(o.x - p.lugar.x, o.z - p.lugar.z)
    }
  }

  const falas = [] // the room's shouts still to come: [when, words]
  // ---------- the show's steps
  function ir(fase, t = agoraS()) {
    a.fase = fase
    a.desde = t
    a.passo = -1
    a.tomada = { i: 0, desde: t }
    pulsoAnt = -1
    falas.length = 0
    ENTRAR[fase]?.(t)
    guardar()
  }
  const ENTRAR = {
    esperando() {
      gente.fazerTodos(() => null)
    },
    apagando(t) {
      a.contagem = null
      gente.puxar()
      avisarApagar?.()
      gente.fazerTodos(() => null)
      a.gente = t
      // the lights go out and the room goes wild, as in any Brazilian house: "Apaga a luz!", whistles, party blowers
      som.farra([["farra-chegou", 0.6], ["farra-gritos", 0.75, 0.25], ["farra-assobio", 0.9, 0.5], ["farra-multidao", 0.5, 0.9], ["lingua-2", 0.6, 1.1], ["lingua-3", 0.5, 2.6], ["farra-yay", 0.8, 3.1], ["lingua-1", 0.5, 4.2]])
      for (const at of [0.15, 1.15]) falas.push([t + at, T.apaga])
      falas.push([t + 3.5, T.parabens])
      gente.rosto = "grito"
      gente.fazerTodos((p, i) => ["em_pe|punhos", "comemora|palmas_no_alto", null, "em_pe|palmas_no_alto", "comemora|punhos", null][i % 6])
      gente.palmas = (t2) => (t2 - t) / 0.27
    },
    cantando(t) {
      // the noise runs into the tune's first notes, and a shout goes up between its lines
      som.farra([["farra-palmas", 0.42], ["farra-gritos", 0.3, 5.6], ["lingua-2", 0.35, 7.3], ["farra-assobio", 0.32, 9.6]])
      gente.fazerTodos(() => null)
      musica = som.tocar("tradicional", { vol: 1 })
      gente.palmas = (t2) => (t2 - t - 1.5) / BATIDA
      gente.canta = (t2) => (t2 < t + 1.5 ? 0 : canto((t2 - t - 1.5) / BATIDA))
      gente.rosto = "alegre"
    },
    gritos() {
      gente.canta = null
      a.grito = 0
      a.gritoDesde = agoraS() + 0.25
    },
    pedido() {
      gente.palmas = gente.canta = null
      gente.fazerTodos(() => null)
    },
    festa(t) {
      musica?.parar(0.3)
      musica = som.tocar("nossa", { vol: 1 })
      a.durFesta = (musica && som.duracao("nossa")) || LETRA.at(-1)[1] + 2
      gente.compasso = (t2) => ((t2 - t) * BPM) / 60
      gente.canta = (t2) => (LETRA.some(([d0, d1]) => t2 - t >= d0 && t2 - t < d1) ? canto(((t2 - t) * BPM) / 60) : 0)
      dancar(0)
      a.canhao = t
    },
    foto() {
      musica?.parar(1)
      musica = null
      foto = null
      gente.compasso = gente.canta = null
      a.pose = a.cheios = false
      a.naFoto = -1
      arrumarNaFoto()
    },
    bolo() {
      gente.fazerTodos((p) => (p.lugar.antes && (Object.assign(p.lugar, p.lugar.antes), (p.lugar.antes = null)), null))
      a.cortado = true
      mostrarBolo(0)
      som.pousar()
      som.plim(3)
      gente.rosto = "alegre"
      // Luan's own pick when nobody said: him, or on his birthday somebody near
      const perto = gente.reunidos().filter((p) => p.login !== a.login)
      a.primeiro ??= a.login === dono ? (perto[Math.floor(Math.random() * Math.min(6, perto.length))]?.login ?? null) : dono
      const servem = [{ lado: 1, boneco: quemSopra() }]
      if (a.login !== dono) servem.push({ lado: -1, boneco: bonecoDoDono })
      servico.comecar(agoraS(), { primeiro: a.primeiro, servem, fora: a.login })
      if (a.primeiro === dono) naMaoDoDono("prato")
    },
    presentes(t) {
      // Luan brings one too, never a poor one
      if (a.login !== dono && !a.presentes.some((p) => p.login === dono)) porPresente(dono, "", null, 3)
      if (!a.presentes.some((p) => !p.aberto)) return seguir(t)
      praFrente()
      gente.rosto = "alegre"
      // whoever still has cake finishes it while they watch
      for (const p of gente.reunidos()) p.acaba = t + acaso(5, 26)
      a.quantos = presentes.comecar(t)
    },
    brinde(t) {
      praFrente()
      naMaoDoDono(cenario.moldes.copo ? "copo" : null)
      a.passo = 0
      for (const p of gente.comLugar()) gente.tirarPrato(p)
      a.durBrinde = 3 + contos.length * 2.3 + 4.6
      som.tocar("tintim", { vol: 0.5, atraso: 1.1 })
      void t
    },
    solta() {
      servico.parar()
      presentes.parar()
      for (const p of gente.comLugar()) gente.tirarCopo(p)
      if (maoDoDono?.tipo === "copo") naMaoDoDono(null)
      naFrente = false
      gente.dispersar()
      gente.em3D()
      gente.palmas = gente.compasso = gente.canta = gente.rosto = null
      atividades()?.recolher(false)
      cam.estado.evento = null
      escuro = 0
    },
  }
  const PASSOS = ["passinho", "danca", "comemora|palmas_no_alto", "danca", "passinho|palmas", "danca", "em_pe|palmas", "passinho"] // all in the kit (kit.js): one it lacks leaves them standing
  const dancar = (vez) => gente.fazerTodos((p, i) => PASSOS[(i * 3 + vez) % PASSOS.length])

  // ---------- the dock's hand
  async function preparar({ nome, motivo = "", minutos = 0 }, { ja = false, guardado = null } = {}) {
    nome = String(nome ?? "").trim().replace(/^@/, "").slice(0, 32)
    if (!nome || a) return false
    const login = /^[a-zA-Z0-9_]{3,25}$/.test(nome) ? nome.toLowerCase() : null
    a = { nome, login, motivo: String(motivo).trim().slice(0, 60), fase: "carregando", desde: agoraS(), presentes: [], primeiro: null, id: Date.now(), contagem: minutos > 0 ? Date.now() + minutos * 60e3 : null, passo: -1, tomada: { i: 0, desde: agoraS() }, ...guardado }
    som.abrir()
    contos = []
    if (login) historia(login).then((h) => a?.login === login && (contos = contar(h))).catch(() => {})
    for (const x of [T.apaga, T.parabens, T.pique, T.hora, T.ratimbum, T.viva]) som.pedirVoz(x)
    som.pedirVoz(`${falado(nome)}!`)
    const minha = a
    antesO.set(0, 0, 0)
    await carregar()
    if (a !== minha) return false
    if (!cenario) {
      a = null
      return false
    }
    cenario.escrever(nome, a.motivo || T.motivoPadrao)
    cenario.grupo.visible = true
    semVaral(true)
    for (const p of Object.values(cenario.pecas)) p.visible = false
    abrir = nav.fechar([caixa(-1.85, -0.55, 1.85, 0.55), caixa(-2.9, -1.8, 2.9, -1.45), caixa(2.35, 0.55, 3.2, 1.2), caixa(-3.4, 0.2, -2.1, 1.5)])
    if (ja) {
      montar(1)
      cenario.pecas.bolo.visible = !a.cortado
      if (a.cortado) mostrarBolo(1)
      a.presentes.forEach((p) => presentes.por(p, { ja: true }))
      gente.naoAnda = login
      if (a.fase !== "solta") reunir()
      const fase = a.fase === "solta" ? "solta" : "esperando"
      a.fase = fase
      a.desde = agoraS()
      if (fase === "solta") cam.estado.evento = null
      return true
    }
    gente.naoAnda = login
    reunir()
    ir("montando")
    return true
  }
  // a login as it's shouted: underscores and the numbers at its end left out
  const falado = (nome) => nome.replace(/_+/g, " ").replace(/\d+$/, "").trim() || nome
  const caixa = (x0, z0, x1, z1) => { const p = mundo(x0, z0), q = mundo(x1, z1); return { x0: Math.min(p.x, q.x), x1: Math.max(p.x, q.x), z0: Math.min(p.z, q.z), z1: Math.max(p.z, q.z) } }
  function reunir() {
    atividades()?.recolher(true)
    gente.reunir(lugares())
    gente.em3D(18)
    cam.estado.evento = evento
    cam.modo = "drone"
  }
  function cantar() {
    if (!a || a.fase === "carregando") return false
    if (a.fase === "solta") {
      // again: another song for the same birthday, the cake whole
      a.cortado = false
      mostrarBolo(null)
      a.primeiro = null
      reunir()
    } else if (ORDEM.indexOf(a.fase) > 1) return false
    montar(1)
    ir("apagando")
    return true
  }
  function proxima() {
    if (!a || a.fase === "carregando" || a.fase === "solta") return
    const i = ORDEM.indexOf(a.fase)
    if (a.fase === "montando") montar(1)
    if (["cantando", "gritos", "pedido", "apagando"].includes(a.fase)) {
      musica?.parar(0.5)
      musica = null
      gente.palmas = null
      if (ORDEM[i + 1] === "festa") soprar(agoraS())
    }
    if (a.fase === "festa") musica?.parar(1.2)
    if (a.fase === "bolo") servico.parar()
    if (a.fase === "presentes") presentes.parar()
    seguir(agoraS())
  }
  // the next phase, or back to the loose party after one the dock asked for alone
  function seguir(t) {
    const so = a.so
    a.so = false
    ir(so ? "solta" : ORDEM[ORDEM.indexOf(a.fase) + 1], t)
  }
  // from the loose party, one of its moments again (the dock's): "foto", "presentes" (the ones still closed), "brinde"
  function refazer(fase) {
    if (!a || a.fase !== "solta" || a.depois || !["foto", "presentes", "brinde"].includes(fase)) return false
    if (fase === "presentes" && !a.presentes.some((p) => !p.aberto)) return false
    gente.naoAnda = a.login
    reunir()
    a.depois = { fase, desde: agoraS() }
    return true
  }
  const proximoPresente = () => a?.fase === "presentes" && presentes.seguinte(agoraS())
  function encerrar() {
    if (!a) return
    som.fundo(0)
    falas.length = 0
    musica?.parar(1)
    musica = null
    if (a.fase !== "solta" && a.fase !== "carregando") ENTRAR.solta()
    gente.tirarChapeus()
    chapeuDoDono?.()
    chapeuDoDono = null
    abrir?.()
    abrir = null
    if (cenario) {
      cenario.grupo.visible = false
      semVaral(false)
      cenario.encher(0)
      for (const v of cenario.velas) v.acesa = v.g.visible = false
    }
    presentes.limpar()
    naMaoDoDono(null)
    for (const b of soltos.splice(0)) b.g.removeFromParent()
    foto = null
    a = null
    noite.m.visible = false
    localStorage.removeItem(GUARDADO)
  }
  function guardar() {
    if (!a) return
    const { id, nome, login, motivo, fase, presentes, primeiro, contagem, cortado } = a
    localStorage.setItem(GUARDADO, JSON.stringify({ id, nome, login, motivo, fase, presentes, primeiro, contagem, cortado, em: Date.now() }))
  }
  // what was on when the scene closed, back at once
  function restaurar() {
    try {
      const g = JSON.parse(localStorage.getItem(GUARDADO) ?? "null")
      if (!g || Date.now() - g.em > 6 * 3600e3) return false
      const depois = ORDEM.indexOf(g.fase) >= ORDEM.indexOf("festa")
      const contagem = g.contagem && g.contagem > Date.now() ? g.contagem : null
      preparar(g, { ja: true, guardado: { id: g.id ?? g.em, presentes: (g.presentes ?? []).map((p) => (typeof p === "string" ? { login: p, item: sortear([]), recado: "", aberto: false } : p)).filter((p) => p.item in ITENS), primeiro: g.primeiro ?? null, cortado: !!g.cortado, contagem, fase: depois ? "solta" : "esperando" } })
      return true
    } catch {
      return false
    }
  }

  // ---------- the pieces coming in: k 0 → 1
  const CHEGADAS = [["tapete", 0.02], ["mesa", 0.05], ["painel", 0.14], ["arco_esq", 0.2], ["arco_dir", 0.24], ["pipoca", 0.32], ...Array.from({ length: 8 }, (_, i) => [`letra_${i}`, 0.66 + i * 0.025]), ["bolo", 0.92]]
  // the room cheers what comes in: the table, the panel, the last letter of PARABÉNS, the cake
  const FESTEJAM = {
    mesa: [["farra-chegou", 0.5]],
    painel: [["lingua-1", 0.5], ["farra-gritos", 0.28, 0.2]],
    pipoca: [["lingua-3", 0.4]],
    letra_7: [["farra-yay", 0.4], ["lingua-2", 0.45, 0.6]],
    bolo: [["farra-assobio", 0.7], ["farra-gritos", 0.5, 0.15], ["lingua-1", 0.5, 0.9]],
  }
  const caiu = new Set()
  function montar(k, t = 0) {
    if (!cenario) return
    for (const [nome, em] of CHEGADAS) {
      const p = cenario.pecas[nome]
      const u = (k - em) / (nome === "bolo" ? 0.05 : 0.035)
      if (nome === "bolo" && a.cortado) continue
      p.visible = u > 0
      if (u <= 0) {
        caiu.delete(nome)
        continue
      }
      const e = Math.min(1, u)
      if (nome.startsWith("letra")) p.scale.setScalar(Math.max(0.001, mola(e)))
      else {
        // down from above, a squash as it lands
        p.position.y = p.userData.y + (1 - e * e) * (nome === "bolo" ? 1.1 : 2.6)
        const s = u > 1 ? Math.exp(-(u - 1) * 2.2) * Math.cos((u - 1) * 5) * 0.09 : 0
        p.scale.set(1 + s, 1 - s, 1 + s)
        if (k >= 1) p.scale.set(1, 1, 1)
      }
      if (u >= 1 && !caiu.has(nome)) {
        caiu.add(nome)
        if (k < 1 && !nome.startsWith("letra")) som.pousar()
        if (k < 1) som.farra(FESTEJAM[nome] ?? [])
        if (k < 1 && nome === "bolo") for (const s of [-1, 1]) faiscas.soltar(mundo(s * 0.4, 0, 0.8), 40, 2.6, 0.6, 0.8)
      }
    }
    const b = Math.max(0, Math.min(1, (k - 0.3) / 0.36))
    if (b !== montar.b) cenario.encher((montar.b = b))
    if (k < 1 && b > 0 && b < 0.8 && t - (montar.som ?? -9) > 5.6) {
      montar.som = t
      som.tocar("encher", { vol: 0.8 })
    }
  }

  // ---------- the chat's gifts (presentes.js) and balloons
  function porPresente(login, ja = false) {
    const i = presentes.length
    if (i >= 40) return
    const g = cenario.moldes[`presente_${i % 4}`].clone()
    g.visible = true
    // on the mat in a spiral, a second layer over it once it's full
    const camada = Math.floor(i / 16), k = i % 16
    const r = k ? 0.17 * Math.sqrt(k) * (camada ? 0.8 : 1) : 0, ang = k * 2.4 + camada
    const para = mundo(-2.75 + Math.sin(ang) * r, 0.85 + Math.cos(ang) * r, 0.02 + camada * 0.27)
    g.rotation.y = ang * 1.7
    const p = gente.pessoas.get(login)
    const de = p ? new THREE.Vector3(p.x, p.y + 1.5, p.z) : para.clone().add(new THREE.Vector3(0, 3, 0))
    g.position.copy(ja ? para : de)
    cena.add(g)
    presentes.push({ login, g, de, para, desde: ja ? -99 : agoraS(), pousou: ja })
    if (!ja) som.voo()
  }
  // `recado`, what they wrote after the command; `id`, the chat line's (semRecado)
  function presente(login, recado = "", id = null) {
    if (!a || !cenario || a.fase === "carregando") return null
    if (login === a.login) return "dele"
    const deles = a.presentes.find((p) => p.login === login)
    if (deles) {
      // the gift is on the mat already: the card can still go with it
      const r = limparRecado(recado)
      if (deles.aberto || deles.recado || !r) return "ja"
      Object.assign(deles, { recado: r, id })
      guardar()
      return "ok"
    }
    if (a.presentes.length >= 40) return null
    porPresente(login, recado, id)
    return "ok"
  }
  function porPresente(login, recado, id, minimo = 0) {
    const dado = { login, item: sortear(a.presentes.map((p) => p.item), { minimo }), recado: limparRecado(recado), id, aberto: false }
    a.presentes.push(dado)
    presentes.por(dado)
    guardar()
  }
  // a moderator took the line (`id`) or everything of someone's (`login`, null: the whole chat) off the chat: their
  // card goes, the gift stays
  function semRecado({ id = null, login = undefined }) {
    if (!a) return
    for (const p of a.presentes) if (id ? p.id === id : login === null || p.login === login) p.recado = ""
    guardar()
  }

  // ---------- the cake by how much of it went (0 just cut … 1), or whole (null)
  function mostrarBolo(f) {
    const c = cenario.pecas
    const qual = f == null ? "bolo" : f > 0.7 && c.bolo_3 ? "bolo_3" : f > 0.3 && c.bolo_2 ? "bolo_2" : "bolo_cortado"
    for (const k of ["bolo", "bolo_cortado", "bolo_2", "bolo_3"]) if (c[k]) c[k].visible = k === qual
  }

  // ---------- whoever it's for, round the table to the front of it
  function praFrente() {
    a.alas = -1
    abrirAlas()
    if (naFrente) return
    naFrente = true
    gente.naoAnda = null
    const fim = mundo(...QUEM_ABRE), pontos = VOLTA_DA_MESA.map((p) => mundo(...p)).map((p) => [p.x, p.z])
    if (a.login === dono) return void moverDono?.([...pontos, [fim.x, fim.z]], Math.PI)
    const p = gente.pessoas.get(a.login)
    if (!p?.lugar?.evento) return
    Object.assign(p.lugar, { x: fim.x, z: fim.z, giro: Math.PI, rota: pontos })
  }

  // ---------- a plate or a glass in Luan's hand: his character is the page's, not a guest
  function naMaoDoDono(tipo) {
    if (maoDoDono) maoDoDono.o.removeFromParent(), bonecoDoDono?.alcancar({})
    maoDoDono = null
    if (!tipo || !bonecoDoDono) return
    const o = tipo === "prato" ? novaFatia() : novoCopo()
    cena.add(o)
    maoDoDono = { o, tipo, desde: agoraS() }
  }
  function segurar(t) {
    if (!maoDoDono) return
    const { o, tipo, desde } = maoDoDono
    const r = bonecoDoDono.raiz, g = r.rotation.y, s = Math.sin(g), c = Math.cos(g)
    if (tipo === "prato") {
      if (t - desde > 30) return naMaoDoDono(null)
      const peito = (bonecoDoDono.osso("cabeca", v3)?.y ?? 1) - 0.3, k = Math.max(0, Math.sin((t - desde) * 1.6)) ** 3
      const { x, z } = r.position
      bonecoDoDono.alcancar({ R: new THREE.Vector3(x + s * 0.3 - c * 0.12, peito, z + c * 0.3 + s * 0.12), L: new THREE.Vector3(x + s * (0.3 - 0.08 * k), peito + 0.04 + 0.2 * k, z + c * (0.3 - 0.08 * k)) })
    }
    if (bonecoDoDono.pegada("R", v3)) o.position.set(v3.x, v3.y + (tipo === "prato" ? 0.03 : -0.05), v3.z)
    o.rotation.y = g + Math.PI
  }
  function novoCopo() {
    const c = new THREE.Group(), o = cenario.moldes.copo.clone()
    o.visible = true
    o.position.set(0, -0.08, 0) // held by its bowl's foot
    o.scale.setScalar(1.5)
    c.add(o)
    return c
  }
  // their story on the channel, from what the site shows of them (the Σ API's GET /pessoa)
  function contar(h) {
    const s = h?.stats
    if (!s) return []
    const out = []
    if (/^\d{4}-\d\d-\d\d$/.test(h.primeira ?? "")) out.push(HISTORIA.desde(new Date(`${h.primeira}T12:00:00Z`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: "UTC", ...(Number(h.primeira.slice(0, 4)) !== new Date().getFullYear() && { year: "numeric" }) })))
    if (s.lives > 0) out.push(HISTORIA.lives(s.lives))
    if (s.minutos >= 60) out.push(HISTORIA.horas(Math.floor(s.minutos / 60)))
    if (s.recorde >= 3) out.push(HISTORIA.seguidas(s.recorde))
    return out
  }
  const matFio = new THREE.LineBasicMaterial({ color: "#f4f5f7" })
  function balao(login) {
    if (!a || !cenario || soltos.length >= 14 || soltos.some((b) => b.login === login)) return null
    const p = gente.pessoas.get(login)
    const base = p ? { x: p.x, z: p.z } : mundo(acaso(-2, 2), acaso(1.5, 3.5))
    const g = new THREE.Group()
    const b = new THREE.Mesh(cenario.geoBalao, cenario.matBalao.clone())
    b.material.color.set(CORES_BALAO[Math.floor(Math.random() * CORES_BALAO.length)])
    b.scale.setScalar(0.17)
    const fio = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.22, 0), new THREE.Vector3(0.02, -0.4, 0), new THREE.Vector3(-0.01, -0.6, 0)]), matFio)
    g.add(b, fio)
    g.position.set(base.x, 1.6, base.z)
    cena.add(g)
    soltos.push({ login, g, x: base.x, z: base.z, desde: agoraS(), fase: Math.random() * 6 })
    som.estouro(0.7)
    return "ok"
  }
  // the first slice: the birthday's own pick (!fatia nick), or the dock's
  function fatia(de, para, { painel = false } = {}) {
    para = String(para ?? "").trim().replace(/^@/, "").toLowerCase()
    if (!a || !para || (!painel && de !== a.login)) return false
    a.primeiro = para
    guardar()
    return true
  }

  // ---------- the camera
  const d0 = new THREE.Vector3(), d1 = new THREE.Vector3(), antesO = new THREE.Vector3(), antesA = new THREE.Vector3()
  const evento = { quadro, cortou: false } // camera.js's: where to look from, and whether this frame cut to it
  function quadro(t, o, alvo) {
    const lista = TOMADAS[a?.fase] ?? TOMADAS.esperando
    if (!a) return
    const k = a.tomada
    evento.cortou = false
    let tm = lista[k.i % lista.length]
    if (t - k.desde > tm[4] && !TOMADAS_A_MAO.includes(a.fase) && (lista.length > 1 || a.fase === "esperando")) {
      k.i++
      k.desde = t
      k.de = { o: antesO.clone(), a: antesA.clone() }
      tm = lista[k.i % lista.length]
    }
    const e = Math.min(1, (t - k.desde) / tm[4])
    o.copy(mundo(...tm[0])).lerp(d0.copy(mundo(...tm[1])), e)
    alvo.copy(mundo(...tm[2])).lerp(d1.copy(mundo(...tm[3])), e)
    k.de ??= { o: antesO.clone(), a: antesA.clone() }
    if (antesO.lengthSq() > 0) {
      // a glide between shots that look the same way, a cut to one that looks back: turning through it swept the floor
      if (k.corte == null || k.cortou !== k.desde) {
        k.cortou = k.desde
        k.corte = d0.subVectors(k.de.a, k.de.o).setY(0).normalize().dot(d1.subVectors(alvo, o).setY(0).normalize()) < 0.3
        evento.cortou = k.corte
      }
      const g = k.corte ? 1 : suave((t - k.desde) / 1.5)
      o.lerpVectors(k.de.o, o, g)
      alvo.lerpVectors(k.de.a, alvo, g)
    }
    antesO.copy(o)
    antesA.copy(alvo)
  }

  // the phase's `i`-th shot from now
  function tomar(i, t) {
    a.tomada = { i, desde: t, de: { o: antesO.clone(), a: antesA.clone() } }
  }

  function soprar(t) {
    for (const v of cenario.velas) {
      if (v.acesa) v.apagou = t
      v.acesa = false
    }
    som.sopro()
  }
  const estourar = (t, n = 190) => {
    for (const s of [-1, 1]) confete.canhao(mundo(s * 2.3, -0.9, 0.4), new THREE.Vector3(s * 0.28, 1, -0.42), n, 9.5, t)
    som.estouro(0.4)
    som.bumbo(0.7)
  }

  // ---------- once a frame
  const v3 = new THREE.Vector3()
  function atualizar(t, dt) {
    confete.atualizar(t, dt)
    faiscas.atualizar(t, dt)
    if (!a || !cenario || a.fase === "carregando") return
    const k = t - a.desde
    const reunidos = gente.reunidos()
    // the hats, as each one arrives
    if (chapeus && a.fase !== "solta") {
      const p = reunidos.find((p) => !p.chapeu && p.carregado)
      // a crown on whoever it's for
      const chapeuDe = (login) => ((login === a.login && cenario.moldes.coroa) || cenario.moldes.chapeu).children[0].clone()
      if (p) gente.porChapeu(p, () => chapeuDe(p.login))
      if (bonecoDoDono && !chapeuDoDono) chapeuDoDono = gente.chapeuNo(bonecoDoDono, chapeuDe(dono))
    }
    if (a.contagem && Date.now() >= a.contagem && a.fase === "esperando") return void cantar()

    // by the cake for the song and the candles, a step aside so their name shows for the rest
    const dele = gente.pessoas.get(a.login)
    if (dele?.lugar?.evento && dele.estado === "no_lugar" && !naFrente) {
      const x = mundo(["apagando", "cantando", "gritos", "pedido"].includes(a.fase) ? NO_BOLO : DELE[0], 0).x
      dele.x += Math.sign(x - dele.x) * Math.min(Math.abs(x - dele.x), dt * 0.5)
    }

    while (falas.length && t >= falas[0][0]) {
      const [em, x] = falas.shift()
      if (t - em < 0.5) som.coro(x, { vol: 0.3 })
    }
    let querEscuro = 0, querLuz = 0, luzEm = null
    segurar(t)
    som.fundo(["montando", "esperando"].includes(a.fase) ? 2.2 : 0)
    if (a.fase === "montando") {
      montar(Math.min(1, k / 15), t)
      if (k > 16) ir("esperando", t)
    } else if (a.fase === "esperando") {
      // someone cheers now and then
      if (Math.floor(k / 2.5) !== a.passo) {
        a.passo = Math.floor(k / 2.5)
        const p = reunidos[Math.floor(Math.random() * reunidos.length)]
        if (p) p.lugar.faz = p.lugar.faz ? null : ["em_pe|palma", "comemora|punhos", "risada", "conversar", "em_pe|palmas", "em_pe|hangloose"][a.passo % 6]
        if (p) gente.refazer(p)
      }
    } else if (a.fase === "apagando") {
      querEscuro = k > 1.3 ? 1 : 0.25 // the shouting is seen before the dark
      querLuz = Math.max(0, Math.min(1, (k - 1.8) / 2))
      const n = Math.floor((k - 1.9) / 0.36)
      if (n !== a.passo && n >= 0 && n < cenario.velas.length) {
        a.passo = n
        cenario.velas[n].acesa = true
        som.acender(n)
      }
      if (k > 5.4) {
        for (const v of cenario.velas) v.acesa = true
        ir("cantando", t)
      }
    } else if (a.fase === "cantando") {
      querEscuro = querLuz = 1
      const compasso = Math.floor((k - 1.5) / (BATIDA * 3))
      if (compasso !== a.passo) {
        a.passo = compasso
        reunidos.forEach((p, i) => (i + compasso) % 3 === 0 && gente.pular(p, t + Math.random() * 0.08, 0.1))
      }
      if (k > 16) ir("gritos", t)
    } else if (a.fase === "gritos") {
      querEscuro = querLuz = 1
      const g = GRITOS[a.grito]
      const b = Math.floor((t - a.gritoDesde) / g[2])
      if (b !== a.passo && b >= 0 && b < g[1]) {
        a.passo = b
        a.pulso = t
        const texto = g[0] === "nome" ? `${falado(a.nome)}!` : T[g[0]]
        som.coro(texto)
        som.bumbo(0.6)
        som.palma(0.5)
        const forte = g[0] === "ratimbum" || g[0] === "nome"
        reunidos.forEach((p, i) => (forte || (i + b) % 2 === 0) && gente.pular(p, t + Math.random() * 0.06, forte ? 0.34 : 0.2))
        if (b === 0) {
          const desde = a.gritoDesde
          gente.palmas = (t2) => (t2 - desde) / g[2]
          gente.rosto = forte ? "grito" : "alegre"
          gente.fazerTodos((p, i) => (forte ? ["em_pe|punhos", "comemora|palmas_no_alto", "em_pe|palmas_no_alto", "comemora|punhos", "em_pe|punho", null][i % 6] : null))
        }
        if (g[0] === "ratimbum") som.tocar("buzina", { vol: 0.6, some: 1.8 }), som.farra([["farra-yay", 0.55, 0.3], ["farra-gritos", 0.5, 0.5], ["lingua-3", 0.5, 0.7]])
      }
      if (b >= g[1] + (g[0] === "nome" ? 1 : 0)) {
        a.grito++
        a.gritoDesde = t + 0.12
        a.passo = -1
        if (a.grito >= GRITOS.length) ir("pedido", t)
      }
    } else if (a.fase === "pedido") {
      querEscuro = querLuz = 1
      const p = quemSopra()
      if (k > 3 && k < 4.6) p?.curvar?.(0.42 * suave((k - 3) / 0.7))
      if (k > 3.8 && a.passo < 1) {
        a.passo = 1
        soprar(t)
      }
      if (k > 3.95) {
        querEscuro = k > 4.6 ? 0 : 1
        querLuz = 0
      }
      if (k > 4.6) {
        p?.curvar?.(0)
        ir("festa", t)
        estourar(t)
        for (const s of [-1, 1]) faiscas.fonte(mundo(s * 1.72, -0.3, 0.72), t, 7)
        som.tocar("ovacao", { vol: 0.75, some: 6 })
      }
    } else if (a.fase === "festa") {
      const tempo = Math.floor((k * BPM) / 60)
      if (tempo !== pulsoAnt) {
        pulsoAnt = tempo
        if (tempo % 2 === 0) reunidos.forEach((p, i) => (i + tempo / 2) % 4 === 0 && !p.lugar.faz?.startsWith("pular") && gente.pular(p, t, 0.12))
        if (tempo % 16 === 0) dancar(tempo / 16)
      }
      // paper again on each chorus
      const refrao = LETRA.findIndex(([d0, , x]) => k >= d0 && k < d0 + 0.4 && x.startsWith("Viva"))
      if (refrao >= 0 && refrao !== a.refrao) {
        a.refrao = refrao
        estourar(t, 90)
      }
      if (k > a.durFesta) ir("foto", t)
    } else if (a.fase === "foto") {
      if (k < 3.4) arrumarNaFoto()
      const n = Math.floor(k - 2.6)
      if (n !== a.passo && n >= 0 && n < 3) {
        a.passo = n
        som.bip(false)
      }
      // each strikes a pose as the count ends
      if (k > 4 && !a.pose) {
        a.pose = true
        gente.rosto = "alegre"
        // whoever is nearest the camera keeps their hands low, so the ones behind show; no two side by side the same
        const olho = mundo(...OLHO_DA_FOTO)
        const perto = [...reunidos].sort((p, q) => Math.hypot(p.x - olho.x, p.z - olho.z) - Math.hypot(q.x - olho.x, q.z - olho.z))
        const frente = new Set(perto.slice(0, Math.ceil(perto.length * 0.55)))
        const desde = Math.floor(Math.random() * 9)
        let baixo = desde, alto = desde
        gente.fazerTodos((p) => `em_pe|${frente.has(p) ? POSES_DA_FRENTE[baixo++ % POSES_DA_FRENTE.length] : POSES_DE_TRAS[alto++ % POSES_DE_TRAS.length]}`)
      }
      // everyone in 3D for the picture, whatever that frame costs
      if (k > 5.1 && !a.cheios) gente.em3D(80), (a.cheios = true)
      if (k > 5.6 && a.passo < 9) {
        a.passo = 9
        tirarFoto = true
        flash = t
        som.camera()
      }
      if (k > 6 && a.cheios) gente.em3D(18), (a.cheios = false)
      // the picture put away, and where it stays: the string in the yard
      if (k > 12.4 && a.tomada.i === 0) tomar(1, t)
      if (k > 16.4) seguir(t)
    } else if (a.fase === "bolo") {
      // the first slice, then everyone's in lines; whoever's still waiting after a minute gets theirs where they are
      const s = servico.atualizar(t)
      if (s.primeiro && a.passo < 1) {
        a.passo = 1
        if (a.primeiro !== dono && a.tomada.i === 0) tomar(1, t)
        const p = gente.pessoas.get(a.primeiro)
        if (p) gente.pular(p, t, 0.3)
        if (dele) gente.pular(dele, t + 0.15, 0.25)
        som.plim(5)
        som.tocar("ovacao", { vol: 0.5, some: 4 })
      }
      if ((s.fim && k > 7) || k > 62) {
        servico.parar()
        seguir(t)
      }
    } else if (a.fase === "presentes") {
      abrirAlas()
      const s = presentes.atualizar(t, dt)
      if (s?.corte != null) tomar(s.corte, t), guardar()
      if (s?.escuro) querEscuro = 0.9, querLuz = 1, luzEm = s.centro
      // what the one opening them makes of it
      const quer = presentes.reage
      if (dele?.lugar?.evento && !dele.andava && (dele.lugar.faz ?? null) !== quer) {
        dele.lugar.faz = quer
        gente.refazer(dele)
        if (quer) gente.pular(dele, t, 0.22)
      }
      for (const p of reunidos) if (p.prato && p.acaba < t) gente.tirarPrato(p)
      if (!s || s.fim) guardar(), seguir(t)
    } else if (a.fase === "brinde") {
      const FIM = a.durBrinde
      // the glasses up together, and up again at the cheers
      if (k > 0.9 && a.passo < 1) {
        a.passo = 1
        gente.rosto = "alegre"
        if (cenario.moldes.copo) for (const p of gente.comLugar()) gente.darCopo(p, novoCopo())
        gente.fazerTodos(() => "em_pe|brinde")
      }
      const viva = Math.floor((k - (FIM - 4.4)) / 1.05)
      if (viva >= 0 && viva < 3 && a.passo < 2 + viva) {
        a.passo = 2 + viva
        a.pulso = t
        if (!viva) tomar(1, t), som.tocar("tintim", { vol: 0.9 })
        som.coro(viva < 2 ? T.viva : `${falado(a.nome)}!`, { vol: 0.36 })
        som.bumbo(0.5)
        gente.rosto = "grito"
        gente.palmas = null
        reunidos.forEach((p) => gente.pular(p, t + Math.random() * 0.08, viva === 2 ? 0.34 : 0.2))
        if (viva === 2) {
          estourar(t, 160)
          som.farra([["farra-gritos", 0.5, 0.2], ["farra-assobio", 0.5, 0.4], ["lingua-3", 0.5, 0.9]])
          som.tocar("ovacao", { vol: 0.6, some: 6 })
        }
      }
      if (k > FIM) seguir(t)
    } else if (a.fase === "solta" && a.depois) {
      // called together again: once most of them are there
      const todos = gente.comLugar().length
      if ((t - a.depois.desde > 2.5 && reunidos.length >= todos * 0.75) || t - a.depois.desde > 16) {
        const { fase } = a.depois
        a.depois = null
        a.so = true
        gente.puxar()
        ir(fase, t)
      }
    }
    if (a.fase !== "presentes") presentes.atualizar(t, dt)

    // ---------- the lights and the flames
    escuro += (querEscuro - escuro) * Math.min(1, dt * (querEscuro ? 2.2 : 7))
    luzDasVelas += (querLuz - luzDasVelas) * Math.min(1, dt * 5)
    noite.m.visible = escuro > 0.004
    if (noite.m.visible) {
      const c = luzEm?.clone() ?? mundo(0, 0, 1.35)
      const dist = camera.position.distanceTo(c)
      c.project(camera)
      noite.u.uC.value.set((c.x + 1) / 2, (c.y + 1) / 2)
      // seen from behind the table, the light falls on the faces before it
      const deTras = camera.position.z > ONDE.z
      if (deTras) noite.u.uC.value.set(0.5, 0.42)
      noite.u.uR.value = deTras ? 0.62 : Math.min(0.9, 1.5 / dist)
      noite.u.uK.value = escuro
      noite.u.uLuz.value = luzDasVelas * (deTras ? 0.62 : 1)
      noite.u.uT.value = t
    }
    for (const v of cenario.velas) {
      v.g.visible = v.acesa
      if (v.acesa) {
        const s = 1 + Math.sin(t * 17 + v.fase) * 0.12 + Math.sin(t * 29 + v.fase * 2) * 0.08
        v.fora.scale.set(s, 1.9 * s, s)
        v.nucleo.scale.set(1, 1.7, 1)
        v.fora.position.x = Math.sin(t * 9 + v.fase) * 0.002
        v.halo.material.opacity = 0.62 + Math.sin(t * 13 + v.fase) * 0.12
      }
      const f = t - v.apagou
      v.fumo.visible = v.apagou > 0 && f < 2.4
      if (v.fumo.visible) {
        v.fumo.position.y = v.g.position.y + f * 0.22
        v.fumo.position.x = v.g.position.x + Math.sin(f * 4 + v.fase) * 0.02
        v.fumo.scale.setScalar(0.03 + f * 0.05)
        v.fumo.material.opacity = 0.5 * Math.max(0, 1 - f / 2.4)
      }
    }

    // ---------- balloons up
    for (let i = soltos.length - 1; i >= 0; i--) {
      const b = soltos[i], e = t - b.desde
      b.g.position.set(b.x + Math.sin(e * 0.7 + b.fase) * 0.25, 1.6 + e * 0.32 + e * e * 0.012, b.z + Math.cos(e * 0.6 + b.fase) * 0.2)
      b.g.rotation.z = Math.sin(e * 1.1 + b.fase) * 0.12
      if (e > 16) {
        b.g.removeFromParent()
        soltos.splice(i, 1)
      }
    }
  }
  const quemSopra = () => a.login === dono ? bonecoDoDono : (gente.pessoas.get(a.login)?.boneco ?? null)
  function novaFatia() {
    const f = cenario.moldes.fatia.clone()
    f.visible = true
    f.scale.setScalar(1.35)
    return f
  }

  // ---------- the picture, right after the page drew the frame (the canvas keeps nothing after it)
  function depoisDeDesenhar(canvas) {
    if (!tirarFoto || !a) return
    tirarFoto = false
    const w = 1600, h = 900, b = 44, pe = 130
    const c = document.createElement("canvas")
    c.width = w + b * 2
    c.height = h + b + pe
    const g = c.getContext("2d")
    g.fillStyle = "#fbfaf6"
    g.fillRect(0, 0, c.width, c.height)
    // closer than the live's own shot: everyone from head to feet with the set's name over them
    const todos = naFoto(w, h), q = { x: 0, y: 0, w, h }
    if (todos.length) {
      const arco = mundo(0, -0.9, 2.62).project(camera)
      const x0 = Math.min(...todos.map((p) => p.x - p.r * 2.2)), x1 = Math.max(...todos.map((p) => p.x + p.r * 2.2))
      const y0 = Math.min(((1 - arco.y) / 2) * h, ...todos.map((p) => p.y - p.r * 3.5)), y1 = Math.max(...todos.map((p) => p.y + p.r * 5.4))
      q.w = Math.min(w, Math.max(w * 0.5, x1 - x0, ((y1 - y0) * w) / h))
      q.h = (q.w * h) / w
      q.x = Math.min(w - q.w, Math.max(0, (x0 + x1 - q.w) / 2))
      q.y = Math.min(h - q.h, Math.max(0, (y0 + y1 - q.h) / 2))
    }
    const k = w / q.w, e = canvas.width / w
    g.imageSmoothingQuality = "high"
    g.drawImage(canvas, q.x * e, q.y * e, q.w * e, q.h * e, b, b, w, h)
    g.save()
    g.translate(b, b)
    escreverNomes(g, todos.map((p) => ({ ...p, x: (p.x - q.x) * k, y: (p.y - q.y) * k, r: p.r * k })), { W: w, H: h, NAVY: "#001447", PAPEL: "#f4f5f7", OURO: "#f0b93c", KLEIN: "#002fa7" })
    g.restore()
    g.fillStyle = "#001447"
    g.textBaseline = "middle"
    g.font = "700 58px 'Space Grotesk', sans-serif"
    g.fillText(T.titulo.replace("{nome}", a.nome), b, b + h + pe / 2, w - 330)
    g.textAlign = "right"
    g.font = "500 32px 'Space Grotesk', sans-serif"
    g.fillStyle = "#002fa7"
    g.fillText(new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }), b + w, b + h + pe / 2)
    foto = { tela: c, desde: agoraS() + 0.35 }
    try {
      localStorage.setItem(FOTO, JSON.stringify({ nome: a.nome, em: Date.now(), dados: c.toDataURL("image/jpeg", 0.86) }))
    } catch {}
    // and hung in the yard for good
    pendurar({ nome: a.nome, dados: reduzir(c), festa: a.id })
    aoFotografar()
  }
  // everybody in the picture: where their face is on it (w × h) and how big
  function naFoto(w, h) {
    const out = []
    const meio = new THREE.Vector3(), borda = new THREE.Vector3(), cima = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
    const por = (boneco, login) => {
      if (!boneco?.osso("cabeca", meio)) return
      meio.y += 0.2
      borda.copy(meio).addScaledVector(cima, 0.25).project(camera)
      meio.project(camera)
      if (meio.z > 1 || Math.abs(meio.x) > 1.02 || Math.abs(meio.y) > 1.02) return
      out.push({ nome: login === a.login ? a.nome : login, tipo: login === a.login ? "dele" : login === dono ? "dono" : null, x: ((meio.x + 1) / 2) * w, y: ((1 - meio.y) / 2) * h, r: Math.max(8, ((borda.y - meio.y) / 2) * h) })
    }
    for (const p of gente.pessoas.values()) if (p.carregado && p.lugar?.evento && !p.saindo) por(p.boneco, p.login)
    if (bonecoDoDono) por(bonecoDoDono, dono)
    return out
  }

  // ---------- the screen
  // `h`: { W, H, placa, naTela, OURO, NAVY, PAPEL, KLEIN } of the page
  function desenhar(hud, t, h) {
    if (!a || a.fase === "carregando") return
    const { W, H, OURO, NAVY, PAPEL, KLEIN } = h
    const k = t - a.desde
    const pos = {}
    for (const b of soltos) {
      h.naTela(b.g.position, pos)
      if (!pos.atras) h.placa(b.login, pos.x, pos.y - 34, { tam: 20, fundo: PAPEL, tinta: NAVY, peso: 700 })
    }
    const fonte = (tam, peso = 700) => (hud.font = `${peso} ${tam}px 'Space Grotesk', sans-serif`)
    const contorno = (texto, x, y, tam, cor) => {
      fonte(tam)
      hud.lineJoin = "round"
      hud.lineWidth = tam / 6
      hud.strokeStyle = NAVY
      hud.strokeText(texto, x, y)
      hud.fillStyle = cor
      hud.fillText(texto, x, y)
    }
    presentes.desenhar(hud, t, { ...h, contorno })
    if (a.fase === "solta") return
    // `tam`, or less so the words fit the screen
    const caber = (texto, tam) => (fonte(tam), Math.min(tam, (tam * W * 0.86) / Math.max(1, hud.measureText(texto).width)))
    hud.save()
    hud.textAlign = "center"
    hud.textBaseline = "middle"
    // the banner while the party gathers, dances and eats; the song in the dark keeps the picture clean
    if (["montando", "esperando", "festa", "bolo"].includes(a.fase) && (a.fase !== "bolo" || k > 6.6)) {
      const titulo = T.titulo.replace("{nome}", a.nome)
      const sub = a.fase === "montando" ? T.montando : a.fase === "esperando" ? (a.contagem ? T.contagem.replace("{tempo}", tempo(a.contagem - Date.now())) : T.esperando) : a.fase === "bolo" ? T.servindo : a.motivo
      fonte(46)
      const w = Math.max(hud.measureText(titulo).width, sub ? (fonte(25, 600), hud.measureText(sub).width) : 0) + 90
      const alt = sub ? 116 : 84
      hud.fillStyle = OURO
      hud.beginPath()
      hud.roundRect(W / 2 - w / 2, 40, w, alt, 20)
      hud.fill()
      hud.fillStyle = NAVY
      fonte(46)
      hud.fillText(titulo, W / 2, 84)
      if (sub) {
        fonte(25, 600)
        hud.fillText(sub, W / 2, 129)
      }
    }
    // how to take part, and how many gifts so far
    if (a.fase === "esperando" || a.fase === "montando") {
      let x = 44
      const y = H - 100
      const n = a.presentes.length
      for (const [cmd, diz] of [["!presente", n ? T.presentes(n) : T.presenteDiz], ["!balao", T.balaoDiz]]) {
        fonte(30)
        const w1 = hud.measureText(cmd).width + 32
        fonte(25, 500)
        const w2 = hud.measureText(diz).width + 34
        hud.fillStyle = "rgba(0,20,71,0.86)"
        hud.beginPath()
        hud.roundRect(x, y, w1 + w2, 56, 14)
        hud.fill()
        hud.fillStyle = KLEIN
        hud.beginPath()
        hud.roundRect(x, y, w1, 56, 14)
        hud.fill()
        hud.fillStyle = PAPEL
        fonte(30)
        hud.fillText(cmd, x + w1 / 2, y + 30)
        fonte(25, 500)
        hud.fillText(diz, x + w1 + w2 / 2 - 2, y + 30)
        x += w1 + w2 + 16
      }
    }
    if (a.fase === "gritos" && a.passo >= 0) {
      const g = GRITOS[a.grito]
      if (g) {
        const p = Math.max(0, 0.22 - (t - a.pulso)) / 0.22
        const texto = g[0] === "nome" ? `${a.nome.toUpperCase()}!` : T[g[0]].toUpperCase()
        let tam = 170
        fonte(tam)
        const larg = hud.measureText(texto).width
        if (larg > W * 0.8) tam *= (W * 0.8) / larg
        hud.translate(W / 2, H * 0.8)
        hud.rotate((a.passo % 2 ? 1 : -1) * 0.025)
        contorno(texto, 0, 0, tam * (1 + p * 0.22), g[0] === "nome" ? OURO : PAPEL)
      }
    } else if (a.fase === "pedido" && k < 3.6) {
      hud.globalAlpha = Math.min(1, k / 0.5, (3.6 - k) / 0.4)
      contorno(T.pedido, W / 2, H * 0.86, 76, PAPEL)
    } else if (a.fase === "festa") {
      // the words, sung along: the line fills as it's sung
      const i = LETRA.findIndex(([d0, d1]) => k >= d0 - 0.25 && k < d1 - 0.25)
      if (i >= 0) {
        const [d0, d1, texto] = LETRA[i]
        const e = Math.min(1, Math.max(0, (k - d0) / ((d1 - d0) * 0.86)))
        const y = H - 118
        contorno(texto, W / 2, y, 64, PAPEL)
        const w = hud.measureText(texto).width
        hud.save()
        hud.beginPath()
        hud.rect(W / 2 - w / 2 - 4, y - 60, (w + 8) * e, 120)
        hud.clip()
        hud.fillStyle = OURO
        hud.fillText(texto, W / 2, y)
        hud.restore()
      }
    } else if (a.fase === "foto") {
      if (k < 2.6) contorno(T.foto, W / 2, H * 0.86, 76, PAPEL)
      else if (k < 5.6) contorno(String(3 - Math.floor(k - 2.6)), W / 2, H * 0.82, 200 * (1 + Math.max(0, 0.2 - ((k - 2.6) % 1))), OURO)
    } else if (a.fase === "bolo" && k > 0.6 && k < 6.4 && a.primeiro) {
      hud.globalAlpha = Math.min(1, (k - 0.6) / 0.3, (6.4 - k) / 0.4)
      contorno(T.primeiro.replace("{nome}", a.primeiro), W / 2, H * 0.86, 68, OURO)
    } else if (a.fase === "brinde") {
      hud.globalAlpha = Math.min(1, k / 0.4, Math.max(0, a.durBrinde - k) / 0.4)
      const fim = k > a.durBrinde - 4.4
      const p = fim ? Math.max(0, 0.22 - (t - (a.pulso ?? 0))) / 0.22 : 0
      const titulo = !fim ? T.brinde.replace("{nome}", a.nome) : a.passo < 4 ? T.viva : `${a.nome}!`
      contorno(titulo, W / 2, H * (fim ? 0.82 : 0.77), caber(titulo, fim ? 150 * (1 + p * 0.2) : 84), OURO)
      // their story, a line at a time
      const i = Math.floor((k - 2.4) / 2.3)
      if (!fim && contos[i]) {
        const u = k - 2.4 - i * 2.3
        hud.globalAlpha *= Math.min(1, u / 0.3, (2.3 - u) / 0.25)
        contorno(contos[i], W / 2, H * 0.89 + (1 - suave(u / 0.35)) * 26, caber(contos[i], 66), PAPEL)
      }
    }
    hud.restore()
    // the picture, laid on the screen
    if (foto && a.fase === "foto" && t > foto.desde && k < 12.6) {
      const e = suave((t - foto.desde) / 0.6) * (1 - suave((k - 12) / 0.5))
      const w = 1560, alt = (w * foto.tela.height) / foto.tela.width
      hud.save()
      hud.fillStyle = `rgba(0,20,71,${0.55 * e})`
      hud.fillRect(0, 0, W, H)
      hud.translate(W / 2, H / 2 + (1 - e) * 500)
      hud.rotate(-0.02 + (1 - e) * 0.2)
      hud.shadowColor = "rgba(0,0,0,0.45)"
      hud.shadowBlur = 40
      hud.shadowOffsetY = 14
      hud.drawImage(foto.tela, -w / 2, -alt / 2, w, alt)
      hud.restore()
    }
    const f = 1 - (t - flash) / 0.5
    if (f > 0) {
      hud.fillStyle = `rgba(255,255,255,${f})`
      hud.fillRect(0, 0, W, H)
    }
  }
  const tempo = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` }

  return {
    /** Called as the lights go down (the page puts Luan in his place). */
    set aoApagar(f) { avisarApagar = f },
    preparar,
    cantar,
    proxima,
    encerrar,
    restaurar,
    refazer,
    proximoPresente,
    semRecado,
    set moverDono(f) { moverDono = f },
    get itemNoAr() { return !!presentes.reage },
    atrasDaMesa: (o) => Math.abs(ONDE.x - o.x) < 2.3 && ONDE.z - o.z < 0 && ONDE.z - o.z > -2,
    presente,
    balao,
    fatia,
    atualizar,
    desenhar,
    depoisDeDesenhar,
    get LUAN() {
      const p = mundo(...(a?.login === dono ? DELE : LUAN))
      return { x: p.x, z: p.z, giro: Math.PI }
    },
    get ativo() { return a },
    /** The show is on (the page keeps its own signs off the screen). */
    get emCena() { return !!a && a.fase !== "solta" && a.fase !== "carregando" },
    get login() { return a?.login ?? null },
    /** What Luan's character does standing, or null. */
    get clipeDoLuan() {
      if (!a) return null
      if (a.fase === "presentes" && a.login === dono) return presentes.reage?.split("|")[0] ?? null
      return a.fase === "festa" ? "passinho" : null
    },
    /** And his hands: { palmas: the beat } or { pose }, or null (gestos.js). */
    gestoDoLuan(t) {
      if (!a) return null
      const k = t - a.desde
      if (a.fase === "cantando") return { palmas: (t2) => (t2 - a.desde - 1.5) / BATIDA }
      if (a.fase === "gritos") return a.grito < 2 ? { palmas: (t2) => (t2 - a.gritoDesde) / 0.5 } : { pose: "punhos" }
      if (a.fase === "foto" && k > 4) return { pose: "paz" }
      if (a.fase === "brinde" && k > 0.9) return { pose: "brinde" }
      if (a.fase === "presentes" && a.login === dono) {
        const g = presentes.reage?.split("|")[1]
        return !g ? null : g === "palmas" ? { palmas: (t2) => t2 * 3 } : { pose: g }
      }
      return null
    },
    estado() {
      return a && { nome: a.nome, motivo: a.motivo, fase: a.fase, presentes: a.presentes.length, fechados: a.presentes.filter((p) => !p.aberto).length, abrindo: presentes.abrindo, depois: a.depois?.fase ?? null, contagem: a.contagem, primeiro: a.primeiro, reunidos: gente.reunidos().length }
    },
    // for the previews
    __ir: (f) => ir(f),
  }
}
