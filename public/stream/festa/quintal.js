// The veranda's and the garden's life (festa/_projeto, stage 5), on the marks and parts of casa/varanda.glb and
// casa/quintal.glb (scripts/festa/blender/varanda.py, quintal.py):
// - the pool's water (a toon shader: light lines drifting, foam at the coping, deeper and bluer past the prainha);
//   swimmers doing laps, bathers chatting in the prainha's shallow water, the inflatables floating;
// - the dance floor's tiles lit in time by the page, dancers on it, the DJ at the decks nodding;
// - the barbecue's smoke and embers, the churrasqueiro at the grill turning the skewers, a beer in the other hand;
// - a guest lying in the hammock as it sways; one on the swing under the mango tree; sunbathers on the loungers.
//
// criarQuintal(cena, sala, marcas, { pedir, banho }) → { partes, atualizar(t) }. `pedir(n, { banho })` gives n new
// guests (in swimwear when banho), already in the scene.
import * as THREE from "three"
import { atorDe, V, liso, sorteio, criarNaMao } from "./jogos.js"
import { medirSentado, poseNoAssento } from "./sentar.js"

const CLIPES = ["em_pe", "andar", "beber", "conversar", "passinho", "nadar", "boiar"]
const BPM = 118

let _brilho = null
function brilho() {
  if (_brilho) return _brilho
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, "rgba(255,255,255,1)")
  r.addColorStop(0.45, "rgba(255,255,255,0.45)")
  r.addColorStop(1, "rgba(255,255,255,0)")
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return (_brilho = new THREE.CanvasTexture(c))
}
const giroDe = (m) => new THREE.Euler().setFromQuaternion(m.getWorldQuaternion(new THREE.Quaternion()), "YXZ").y
const frenteDe = (g) => V(Math.sin(g), 0, Math.cos(g))
const direitaDe = (g) => V(Math.cos(g), 0, -Math.sin(g))

// how high the hips sit over the lowest point of a pose (measured once per character and clip, still)
function alturaDoQuadril(b, clip) {
  b.__quadril ??= {}
  if (b.__quadril[clip] == null) {
    const r = b.raiz, p = r.position.clone(), q = r.quaternion.clone(), pai = r.parent
    if (pai) pai.remove(r)
    b.acao(clip, { transicao: 0 })
    b.atualizar(0)
    r.position.set(0, 0, 0)
    r.quaternion.identity()
    r.updateMatrixWorld(true)
    r.traverse((m) => { if (m.isSkinnedMesh) m.skeleton.update() })
    b.__quadril[clip] = -new THREE.Box3().setFromObject(r, true).min.y
    r.position.copy(p)
    r.quaternion.copy(q)
    if (pai) pai.add(r)
  }
  return b.__quadril[clip]
}

// ---------------------------------------------------------------- the pool's water
function criarAgua(malha, u) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uT: { value: 0 },
      uCentro: { value: new THREE.Vector2((u.x0 + u.x1) / 2, (u.z0 + u.z1) / 2) },
      uMeia: { value: new THREE.Vector2((u.x1 - u.x0) / 2, (u.z1 - u.z0) / 2) },
      uRaio: { value: u.raio ?? 0.8 },
      uPrainha: { value: u.prainha ?? u.x0 },
    },
    vertexShader: `uniform float uT; varying vec3 vP;
      void main(){
        vec3 p = position;
        p.y += 0.006 * sin(p.x * 1.7 + uT * 1.3) * sin(p.z * 1.3 - uT * 1.1);
        vP = p;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform float uT; uniform vec2 uCentro; uniform vec2 uMeia; uniform float uRaio; uniform float uPrainha; varying vec3 vP;
      float caixa(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
      vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
      // the caustics' net: the edges between drifting cells (Voronoi's second nearest minus the nearest)
      float rede(vec2 x, float t){
        vec2 n = floor(x), f = fract(x);
        float m1 = 8.0, m2 = 8.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 g = vec2(float(i), float(j));
          vec2 o = 0.5 + 0.45 * sin(t + 6.2831 * h2(n + g));
          vec2 r = g + o - f;
          float d = dot(r, r);
          if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) m2 = d;
        }
        return sqrt(m2) - sqrt(m1);
      }
      void main(){
        vec2 p = vP.xz;
        float e = rede(p * 1.35, uT * 0.5);
        float e2 = rede(p * 2.1 + 7.3, uT * 0.65 + 2.0);
        float linha = (1.0 - smoothstep(0.02, 0.09, e)) * 0.8 + (1.0 - smoothstep(0.015, 0.06, e2)) * 0.35;
        // deeper past the prainha: bluer and less clear
        float fundo = smoothstep(uPrainha, uPrainha + 1.4, p.x);
        vec3 cor = mix(vec3(0.42, 0.84, 0.90), vec3(0.16, 0.58, 0.80), fundo);
        float alfa = mix(0.42, 0.62, fundo);
        // foam at the coping
        float d = -caixa(p - uCentro, uMeia, uRaio);
        float espuma = 1.0 - smoothstep(0.03, 0.12, d + 0.02 * sin(p.x * 9.0 + p.y * 7.0 + uT * 2.0));
        cor = mix(cor, vec3(0.92, 0.99, 1.0), max(linha * 0.55, espuma * 0.8));
        alfa = max(alfa, max(linha * 0.6, espuma * 0.85));
        gl_FragColor = vec4(cor, alfa);
      }`,
  })
  malha.material = mat
  malha.renderOrder = 3
  return { nome: "agua", atualizar(t) { mat.uniforms.uT.value = t } }
}

// ---------------------------------------------------------------- the dance floor's light
function criarPista(cena, m, u) {
  const L = u.largura, F = u.fundo, lad = u.ladrilho ?? 0.5
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uBatida: { value: 0 }, uN: { value: new THREE.Vector2(Math.round(L / lad), Math.round(F / lad)) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uBatida; uniform vec2 uN; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      vec3 paleta(float k){
        if (k < 0.25) return vec3(0.24, 0.39, 1.0);
        if (k < 0.5) return vec3(1.0, 0.78, 0.29);
        if (k < 0.75) return vec3(1.0, 0.42, 0.33);
        return vec3(0.89, 0.35, 0.60);
      }
      void main(){
        vec2 c = vUv * uN, id = floor(c), q = fract(c);
        float b = floor(uBatida), k = fract(uBatida);
        float modo = mod(floor(b / 8.0), 3.0);
        float liga;
        if (modo < 1.0) liga = step(0.62, h(id + b));                                   // tiles at random on each beat
        else if (modo < 2.0) liga = step(0.5, fract((id.x + id.y) / 6.0 - b / 4.0));     // a diagonal wave
        else liga = step(0.5, fract(length(id - uN / 2.0) / 3.0 - b / 4.0));            // rings out of the middle
        float pulso = 0.35 + 0.65 * exp(-k * 3.0);
        float borda = smoothstep(0.0, 0.08, q.x) * smoothstep(0.0, 0.08, q.y) * smoothstep(0.0, 0.08, 1.0 - q.x) * smoothstep(0.0, 0.08, 1.0 - q.y);
        vec3 cor = paleta(h(id * 1.7 + floor(b / 2.0)));
        gl_FragColor = vec4(cor * liga * pulso * borda * 0.75, 1.0);
      }`,
  })
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(L, F), mat)
  plano.rotation.x = -Math.PI / 2
  const p = m.getWorldPosition(V())
  plano.position.set(p.x, p.y + 0.004, p.z)
  plano.rotation.z = giroDe(m)
  cena.add(plano)
  return { nome: "pista", atualizar(t) { mat.uniforms.uBatida.value = (t * BPM) / 60 } }
}
const batida = (t) => (t * BPM) / 60

// ---------------------------------------------------------------- the barbecue
function criarChurrasco(cena, mGrelha, mLugar, a) {
  const u = mGrelha.userData
  const g = giroDe(mGrelha)
  const centro = mGrelha.getWorldPosition(V())
  const f = frenteDe(g), dir = direitaDe(g)
  const L = u.largura ?? 1.5
  const espetos = u.espetos ?? []
  const fundo = u.fundo ?? 0.75
  // the local frame: x along the grill (dir), z out of the wall (f); the mark's z is the grill's middle
  const ponto = (x, z, y) => V(centro.x, y, centro.z).addScaledVector(dir, x).addScaledVector(f, z - fundo / 2)
  // smoke over the coals and out of the chimney, embers' glow
  const fumaca = Array.from({ length: 12 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), color: "#e9e4dc", transparent: true, opacity: 0, depthWrite: false }))
    cena.add(s)
    return { s, fase: i / 12, x: sorteio(-L / 2 + 0.25, L / 2 - 0.25) }
  })
  const chamine = Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), color: "#d9d4cc", transparent: true, opacity: 0, depthWrite: false }))
    cena.add(s)
    return { s, fase: i / 6 }
  })
  const brasas = Array.from({ length: 4 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), color: "#ff7a2a", transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }))
    s.position.copy(ponto(-L / 2 + 0.3 + (i * (L - 0.6)) / 3, fundo / 2, centro.y - 0.22))
    s.scale.setScalar(0.5)
    cena.add(s)
    return { s, fase: i * 1.3 }
  })
  // the churrasqueiro: in front, a little to the handles' side, a beer in the left hand
  if (a) {
    const lugar = mLugar.getWorldPosition(V())
    a.pos.copy(lugar).addScaledVector(dir, 0.25)
    a.pos.y = 0
    a.giro = a.giroAlvo = giroDe(mLugar)
    a.fazer("em_pe", 0)
  }
  const cerveja = a ? criarNaMao(cena, a, "churrasqueiro", "bebida") : null
  let vira = { proxima: sorteio(1, 3), desde: -1, espeto: 0 }
  let gole = sorteio(5, 9)
  return {
    nome: "churrasco",
    atualizar(t, dt) {
      for (const p of fumaca) {
        const k = (t * 0.22 + p.fase) % 1
        p.s.position.copy(ponto(p.x + Math.sin(k * 5 + p.fase * 8) * 0.08, fundo / 2 + k * 0.25, centro.y + 0.05 + k * 1.1))
        p.s.scale.setScalar(0.18 + k * 0.55)
        p.s.material.opacity = 0.32 * Math.sin(k * Math.PI) * (1 - k * 0.4)
      }
      for (const p of chamine) {
        const k = (t * 0.15 + p.fase) % 1
        p.s.position.copy(ponto(Math.sin(k * 3 + p.fase * 5) * 0.15 + k * 0.4, 0.2, (u.topo ?? centro.y + 2.95) + k * 1.4))
        p.s.scale.setScalar(0.3 + k * 0.9)
        p.s.material.opacity = 0.22 * Math.sin(k * Math.PI)
      }
      for (const b of brasas) b.s.material.opacity = 0.28 + 0.12 * Math.sin(t * 7 + b.fase) + 0.06 * Math.sin(t * 17 + b.fase * 3)
      if (!a) return
      // turning a skewer now and then: the right hand to its handle, a few twists, back; a sip between
      if (vira.desde < 0 && t > vira.proxima) { vira.desde = t; vira.espeto = Math.floor(Math.random() * Math.max(1, espetos.length)) }
      const k = vira.desde >= 0 ? (t - vira.desde) / 2.6 : -1
      if (k > 1) { vira.desde = -1; vira.proxima = t + sorteio(2.5, 5) }
      const ida = k >= 0 ? liso(k / 0.25) * liso((1 - k) / 0.25) : 0
      const z = espetos[vira.espeto] ?? fundo / 2
      const cabo = ponto(L / 2 + 0.2, z, centro.y).addScaledVector(V(0, 1, 0), 0.02 * Math.sin(t * 9) * ida)
      const repouso = a.pos.clone().add(V(0, 0.42, 0)).addScaledVector(dir, 0.16).addScaledVector(f, 0.05)
      a.b.alcancar(ida > 0.02 ? { R: repouso.lerp(cabo, ida) } : {})
      a.b.curvar(0.12 * ida)
      a.olharPara = ponto(0, fundo / 2, 0)
      if (!cerveja.ocupado && ida < 0.02 && t > gole) { cerveja.comer(t); gole = t + sorteio(6, 11) }
      a.atualizar(t, dt)
      cerveja.atualizar(t)
    },
  }
}

// a character a place lets go (another guest took it): back in the scene's own frame where it is, its hands and back free
function soltarDe(b) {
  const r = b.raiz
  let cena = r
  while (cena.parent) cena = cena.parent
  if (r.parent !== cena) cena.attach(r)
  r.rotation.set(0, new THREE.Euler().setFromQuaternion(r.quaternion, "YXZ").y, 0)
  b.alcancar({})
  b.curvar?.(0)
}

// ---------------------------------------------------------------- someone lying in the hammock, swaying it
function criarRede(objeto, m, boneco) {
  const eixo = V(1, 0, 0).applyQuaternion(objeto.getWorldQuaternion(new THREE.Quaternion())).normalize()
  const lado = V().crossVectors(eixo, V(0, 1, 0)).normalize()
  const q0 = objeto.quaternion.clone()
  let pronto = false
  let barriga = null
  const vaga = { b: boneco, trocar: null }
  const deitar = (b) => b.pronto.then((ok) => {
    if (!ok || vaga.b !== b) return
    // placed with the hammock at rest (it's been swaying while the character loaded)
    objeto.quaternion.copy(q0)
    objeto.updateMatrixWorld(true)
    b.acao("deitado", { transicao: 0 })
    b.curvar(0.12)
    b.atualizar(0)
    const r = b.raiz
    // which way the body lies in its own clip, turned along the hammock (the head toward its +x hook)
    const e = b.eixo() ?? V(0, 0, 1)
    r.rotation.set(0, 0, 0)
    r.rotation.y = Math.atan2(eixo.x, eixo.z) - Math.atan2(e.x, e.z)
    r.updateMatrixWorld(true)
    // the head end up a little, as the bed rises to its hooks (the sign by where the head ends up)
    const quadril = V(), cabeca = V()
    const medir = () => { b.osso("quadril", quadril); b.osso("cabeca", cabeca) }
    medir()
    r.rotateOnWorldAxis(lado, 0.2)
    r.updateMatrixWorld(true)
    const antes = cabeca.y - quadril.y
    medir()
    if (cabeca.y - quadril.y < antes) { r.rotateOnWorldAxis(lado, -0.4); r.updateMatrixWorld(true); medir() }
    // the hips a little toward the feet from the middle (the head is half the chibi), the lowest point in the sag
    const centro = m.getWorldPosition(V())
    const dir = cabeca.clone().sub(quadril).setY(0).normalize()
    const alvo = centro.clone().addScaledVector(dir, -0.18)
    r.position.x += alvo.x - quadril.x
    r.position.z += alvo.z - quadril.z
    r.updateMatrixWorld(true)
    r.position.y += centro.y - 0.05 - new THREE.Box3().setFromObject(r, true).min.y
    r.updateMatrixWorld(true)
    medir()
    // the hands resting on the belly, in the hammock's own frame (they sway with it)
    const meio = quadril.clone().lerp(cabeca, 0.3).add(V(0, 0.1, 0))
    barriga = { L: objeto.worldToLocal(meio.clone().addScaledVector(lado, 0.05)), R: objeto.worldToLocal(meio.clone().addScaledVector(lado, -0.05)) }
    objeto.attach(r)
    pronto = true
  })
  deitar(boneco)
  // another guest in the hammock: the one in it gets up where they lay
  vaga.trocar = (novo) => {
    const velho = vaga.b
    if (!novo || novo === velho) return null
    pronto = false
    vaga.b = novo
    soltarDe(velho)
    deitar(novo)
    return velho
  }
  return {
    nome: "rede",
    vagas: [vaga],
    atualizar(t) {
      const ang = 0.09 * Math.sin(t * 1.25) + 0.02 * Math.sin(t * 0.47)
      objeto.quaternion.copy(q0).premultiply(new THREE.Quaternion().setFromAxisAngle(eixo, ang))
      objeto.updateMatrixWorld(true)
      if (pronto) {
        const b = vaga.b
        b.curvar(0.12)
        b.alcancar({ L: objeto.localToWorld(barriga.L.clone()), R: objeto.localToWorld(barriga.R.clone()) })
        b.atualizar(0)
      }
    },
  }
}

// ---------------------------------------------------------------- the swing
function criarBalanco(objeto, m, boneco) {
  const g = giroDe(m)
  const eixo = direitaDe(g)
  const q0 = objeto.quaternion.clone()
  let pronto = false
  const vaga = { b: boneco, trocar: null }
  const sentar = (b) => b.pronto.then((ok) => {
    if (!ok || vaga.b !== b) return
    objeto.quaternion.copy(q0)
    objeto.updateMatrixWorld(true)
    const v = m.getWorldPosition(V())
    const med = medirSentado(b, "balanco", "sentado_quieto")
    b.acao("sentado_quieto", { transicao: 0 })
    const pose = poseNoAssento({ x: v.x, z: v.z, giro: g, sentado: v.y, encosto: 0, beira: 0.12 }, med)
    b.raiz.position.set(pose.x, pose.y, pose.z)
    b.raiz.rotation.set(0, g, 0)
    objeto.attach(b.raiz)
    const alto = v.clone().add(V(0, 0.42, 0))
    cordas = { [-1]: objeto.worldToLocal(alto.clone().addScaledVector(eixo, -0.22)), [1]: objeto.worldToLocal(alto.clone().addScaledVector(eixo, 0.22)) }
    pronto = true
  })
  sentar(boneco)
  vaga.trocar = (novo) => {
    const velho = vaga.b
    if (!novo || novo === velho) return null
    pronto = false
    vaga.b = novo
    soltarDe(velho)
    sentar(novo)
    return velho
  }
  // the hands on the ropes, a little above the seat: the points in the swing's own frame, taken at rest
  let cordas = null
  const corda = (lado) => objeto.localToWorld(cordas[lado].clone())
  return {
    nome: "balanco",
    vagas: [vaga],
    atualizar(t) {
      const ang = 0.42 * Math.sin(t * 2.35)
      objeto.quaternion.copy(q0).premultiply(new THREE.Quaternion().setFromAxisAngle(eixo, ang))
      objeto.updateMatrixWorld(true)
      if (pronto) {
        const b = vaga.b
        b.alcancar({ L: corda(1), R: corda(-1) }) // direitaDe is the facing one's left
        // leaning back on the way forward, in on the way back
        b.curvar(-0.18 * Math.cos(t * 2.35))
        b.atualizar(t)
      }
    },
  }
}

// ---------------------------------------------------------------- the loungers
function criarDeitado(m, boneco) {
  const u = m.userData
  let pronto = false
  const vaga = { b: boneco, trocar: null }
  const deitar = (b) => b.pronto.then((ok) => {
    if (!ok || vaga.b !== b) return
    b.acao("deitado", { transicao: 0 })
    const h = alturaDoQuadril(b, "deitado")
    const p = m.getWorldPosition(V())
    b.raiz.position.set(p.x, p.y + h * 0.55, p.z)
    b.raiz.rotation.set(0, giroDe(m), 0, "YXZ")
    pronto = true
  })
  deitar(boneco)
  vaga.trocar = (novo) => {
    const velho = vaga.b
    if (!novo || novo === velho) return null
    pronto = false
    vaga.b = novo
    soltarDe(velho)
    deitar(novo)
    return velho
  }
  return {
    nome: "deitado",
    vagas: [vaga],
    atualizar() {
      if (!pronto) return
      const b = vaga.b
      // the back up with the lounger's (the spine bent forward is the chest up, lying)
      b.curvar(Math.min(0.9, (u.inclina ?? 0.6) * 0.9))
      b.atualizar(0)
    },
  }
}

// ---------------------------------------------------------------- the inflatables
function criarBoia(objeto, piscina, i) {
  const p0 = objeto.position.clone()
  const g0 = objeto.rotation.y
  return {
    nome: "boia",
    atualizar(t) {
      objeto.position.set(p0.x + Math.sin(t * 0.07 + i * 2) * 0.7, p0.y + 0.015 * Math.sin(t * 1.4 + i), p0.z + Math.sin(t * 0.05 + i * 3) * 0.5)
      objeto.rotation.set(0.04 * Math.sin(t * 1.1 + i), g0 + t * 0.04 * (i % 2 ? 1 : -1), 0.04 * Math.sin(t * 0.9 + i * 2))
    },
  }
}

// ---------------------------------------------------------------- the pool's people
function criarBanhistas(u, atores) {
  const nivel = u.nivel, fundoRaso = -0.32
  const dx = u.dx ?? 0
  const raias = [[V(11.2 + dx, 0, u.z0 + 1.6), V(u.x1 - 1.2, 0, u.z0 + 1.6)], [V(u.x1 - 1.2, 0, u.z1 - 1.9), V(11.2 + dx, 0, u.z1 - 1.9)]]
  const papeis = atores.map((a, i) => {
    if (i < 2) {
      // laps along a lane
      const [ida, volta] = raias[i]
      a.pos.copy(ida.clone().lerp(volta, Math.random()))
      a.fazer("nadar", 0)
      return { a, tipo: "nada", ida, volta, alvo: i % 2 ? ida : volta }
    }
    // in the prainha, standing in the shallow water and talking, or treading water in the deep
    if (i < 4) {
      const p = V(u.x0 + 1.4 + (i - 2) * 0.55, 0, u.z1 - 1.6 + (i - 2) * 0.3)
      a.pos.copy(p)
      a.fazer(i === 2 ? "conversar" : "beber", 0)
      a.virarPara(V(u.x0 + 1.65, 0, u.z1 - 1.1))
      a.giro = a.giroAlvo
      return { a, tipo: "raso" }
    }
    a.pos.set(14.5 + dx + (i - 4) * 1.1, 0, u.z0 + 3.6 + (i - 4) * 0.6)
    a.fazer("boiar", 0)
    a.giro = a.giroAlvo = sorteio(0, 6.28)
    return { a, tipo: "boia" }
  })
  const cabeca = V()
  return {
    nome: "banhistas",
    papeis,
    atualizar(t, dt) {
      for (const p of papeis) {
        const a = p.a
        if (p.tipo === "nada") {
          const d = V(p.alvo.x - a.pos.x, 0, p.alvo.z - a.pos.z)
          const L = d.length()
          if (L < 0.2) p.alvo = p.alvo === p.ida ? p.volta : p.ida
          else a.pos.addScaledVector(d, Math.min(L, 0.55 * dt) / L)
          a.giroAlvo = Math.atan2(d.x, d.z)
        }
        a.atualizar(t, dt)
        if (p.tipo === "raso") {
          // standing on the prainha's floor
          a.b.raiz.position.y = a.h + fundoRaso
        } else if (a.b.osso("cabeca", cabeca)) {
          // the head over the water: osso() reads the pose just placed (without last frame's shift), so the shift is
          // what it lacks, eased
          const quer = nivel + (p.tipo === "nada" ? 0.12 : 0.2) + 0.02 * Math.sin(t * 2 + a.pos.x) - cabeca.y
          p.dy = p.dy == null ? quer : p.dy + (quer - p.dy) * Math.min(1, dt * 3)
          a.b.raiz.position.y += p.dy
        }
      }
    },
  }
}

// ---------------------------------------------------------------- the DJ and the dancers
function criarDj(m, a) {
  const u = m.userData
  const g = giroDe(m)
  const f = frenteDe(g), dir = direitaDe(g)
  const p = m.getWorldPosition(V())
  a.pos.set(p.x, 0, p.z)
  a.giro = a.giroAlvo = g
  a.fazer("em_pe", 0)
  const mesa = u.mesa ?? 0.82
  const centro = p.clone().addScaledVector(f, 0.55)
  // the booth's own right (its +x) is the DJ's left: the platter on each side, the mixer between
  const prato = (lado) => centro.clone().addScaledVector(dir, -lado * 0.47).add(V(0, mesa + 0.09, 0))
  return {
    nome: "dj",
    atualizar(t, dt) {
      const b = batida(t)
      const k = b % 1
      const arranha = Math.sin(t * 7) * 0.04 * (Math.floor(b / 4) % 2)
      const L = prato(-1).addScaledVector(f, arranha), R = centro.clone().add(V(0, mesa + 0.1, 0)).addScaledVector(dir, 0.04 * Math.sin(t * 0.9))
      a.b.alcancar({ L, R })
      a.b.curvar(0.16 + 0.1 * Math.exp(-k * 5))
      a.olharPara = null
      a.atualizar(t, dt)
    },
  }
}

function criarDancarinos(m, atores) {
  const u = m.userData
  const c = m.getWorldPosition(V())
  const g = giroDe(m)
  const f = frenteDe(g), dir = direitaDe(g)
  const L = u.largura, F = u.fundo
  // spots scattered over the floor, facing the DJ (the floor's −z side, the booth's) or each other in pairs
  const dj = c.clone().addScaledVector(f, F / 2 + 1)
  const dancas = atores.map((a, i) => {
    const col = i % 4, lin = Math.floor(i / 4)
    const pos = c.clone().addScaledVector(dir, (col - 1.5) * (L / 4.5) + sorteio(-0.3, 0.3)).addScaledVector(f, (lin - 0.5) * (F / 3) + sorteio(-0.3, 0.3))
    a.pos.set(pos.x, 0, pos.z)
    a.virarPara(i % 3 === 2 && atores[i - 1] ? atores[i - 1].pos : dj)
    a.giro = a.giroAlvo
    a.fazer("passinho", 0)
    a.t0 = -sorteio(0, 3)
    return { a, pula: i % 3 === 0, fase: sorteio(0, 1) }
  })
  return {
    nome: "danca",
    atualizar(t, dt) {
      const b = batida(t)
      for (const d of dancas) {
        d.a.atualizar(t, dt)
        // some bounce on the beat
        if (d.pula) d.a.b.raiz.position.y += 0.05 * Math.abs(Math.sin((b + d.fase) * Math.PI))
      }
    },
  }
}

// ---------------------------------------------------------------- all of it
export function criarQuintal(cena, sala, marcas, { pedir }) {
  const partes = []
  const por = (tipo) => marcas.filter((m) => m.userData.tipo === tipo)
  // the moving parts by their group's name (Blender gives the mesh "rede.001" beside its mark "rede", and three.js
  // drops the dot): the one that isn't a mark
  const objeto = (nome) => {
    let achado = null
    const re = new RegExp(`^(anim_)?${nome}(\\d{3})?$`)
    sala.traverse((o) => { if (!achado && re.test(o.name) && !o.userData?.tipo) achado = o })
    return achado
  }
  const preparar = (lista, clipes = CLIPES) => Promise.all(lista.map((a) => a.b.pronto)).then(() => { for (const a of lista) { a.medir(clipes); a.tocar("em_pe", 0) } })

  // the water and the floor's light need nobody
  const piscina = por("piscina")[0]
  if (piscina) {
    const agua = objeto("agua_piscina")
    if (agua) partes.push(criarAgua(agua.isMesh ? agua : agua.children.find((c) => c.isMesh) ?? agua, piscina.userData))
  }
  for (const m of por("pista")) partes.push(criarPista(cena, m, m.userData))
  por("boia").forEach((m, i) => { const o = objeto(m.userData.grupo); if (o) partes.push(criarBoia(o, piscina, i)) })

  // the barbecue and its cook
  const grelha = por("churrasqueira")[0], lugarChurras = por("churrasqueiro")[0]
  if (grelha) {
    const [a] = pedir(1).map(atorDe)
    preparar([a]).then(() => partes.push(Object.assign(criarChurrasco(cena, grelha, lugarChurras, a), { vagas: [a] })))
  }
  // the hammock, the swing, the loungers: one guest each
  for (const m of por("rede")) { const o = objeto(m.userData.grupo); if (o) partes.push(criarRede(o, m, pedir(1)[0])) }
  for (const m of por("balanco")) { const o = objeto(m.userData.grupo); if (o) partes.push(criarBalanco(o, m, pedir(1)[0])) }
  por("deitar").forEach((m, i) => { if (i % 3 !== 2) partes.push(Object.assign(criarDeitado(m, pedir(1, { banho: true })[0]), { banho: true })) })
  // the pool's people
  if (piscina) {
    const atores = pedir(6, { banho: true }).map(atorDe)
    // the mark's measures are its room's (the quintal's lot): in the party's house that room sits 19 m on, so the
    // swimmers get them in the world's (they swam in the hall, sunk to the water's level, until 2026-12-15)
    const lote = new THREE.Vector3()
    for (let o = piscina.parent; o; o = o.parent) if (/^sala_/.test(o.name)) { o.getWorldPosition(lote); break }
    const u = piscina.userData
    const noMundo = { ...u, x0: u.x0 + lote.x, x1: u.x1 + lote.x, z0: u.z0 + lote.z, z1: u.z1 + lote.z, dx: lote.x }
    preparar(atores).then(() => partes.push(Object.assign(criarBanhistas(noMundo, atores), { vagas: atores, banho: true })))
  }
  // the DJ and the dancers
  const dj = por("dj")[0]
  if (dj) {
    const [a] = pedir(1).map(atorDe)
    preparar([a]).then(() => partes.push(Object.assign(criarDj(dj, a), { vagas: [a] })))
  }
  for (const m of por("pista")) {
    const atores = pedir(8).map(atorDe)
    preparar(atores).then(() => partes.push(Object.assign(criarDancarinos(m, atores), { vagas: atores })))
  }
  let antes = null
  return {
    partes,
    atualizar(t) {
      const dt = antes == null ? 0 : Math.min(0.05, t - antes)
      antes = t
      for (const p of partes) p.atualizar(t, dt)
    },
  }
}
