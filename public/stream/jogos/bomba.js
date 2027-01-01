// The bomb on the live (Luan, 2026-12-31: the word game with the bombs, "todos os personagens ali, em ciranda ou seja lá
// qual for o cenário, vestidos pra ocasião"): a São João at night (scripts/jogos/blender/arraial.py), everyone in straw
// hats (bomba/roupa.js), whoever signed up in a ring by the bonfire with a lit firework going from hand to hand. Whoever
// has it types a word with the syllable, letter by letter on the screen; it goes off with whoever is late. Each
// one's turn has its own time, and it's seen: the wick burns down, the card has a bar and the seconds, and the last three
// go red (Luan: "explícito… na live inclusive"). At the end a podium of straw comes up where the ring was
// (scripts/jogos/blender/arraial_podio.py), the last three out are called up to it and everybody poses for the picture.
import { limitar, sorte, um } from "./cena3d.js"
import { criarEtiquetas, criarPlateia } from "./plateia.js"
import { criarConvite, criarGrito, el, mostrar } from "./tela.js"
import { vestirCaipira } from "./bomba/roupa.js"
import { sonsDoArraial } from "./bomba/som.js"
import { emPe } from "../torcedor3d/vivo.js"
import { juntarMovimentos } from "../torcedor3d/kit.js"

export const ESCALA = 1.7
const RAIO = 0.3 // the bomb's, before its scale
const MAO = 0.62 // its scale in the hands
const CX = 4.7
const CZ = 2.5
const Z0 = 0.9
const VIDAS_MAX = 3
const CHEGANDO = 450 // a word sent on the last instant is still on its way
const LARGA = [[0, 2.75, 10.2], [0, 1.35, -0.6], 34]
const PODIO_Z = -0.45
const CONVITE = [[-0.9, 2.3, 9.4], [-0.9, 1.9, -1.4], 36]
// TODO(Luan): rascunho
const PORQUE = { silaba: "não tem a sílaba", usada: "essa já foi", palavra: "não está no dicionário" }
const semAcento = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
const BOMBINHA = '<svg viewBox="0 0 26 30" aria-hidden="true"><path d="M15 8c0-4 3-6 7-5" fill="none" stroke="#ffd166" stroke-width="3"/><circle cx="12" cy="18" r="10.5" fill="#0b1026" stroke="#f4f5f7" stroke-width="2"/><circle cx="22.500" cy="3.500" r="3.500" fill="#ff7a2f"/></svg>'

/** The word with the syllable lit, compared without accents. */
function acesa(texto, s) {
  const f = document.createDocumentFragment()
  const i = s ? semAcento(texto).indexOf(s) : -1
  if (i < 0) f.append(texto || "…")
  else f.append(texto.slice(0, i), el("mark", "", texto.slice(i, i + s.length)), texto.slice(i + s.length))
  return f
}
function vidas(n, de = VIDAS_MAX) {
  const e = el("span", "b-vidas")
  e.innerHTML = Array.from({ length: Math.max(de, n) }, (_, i) => (i < n ? BOMBINHA : BOMBINHA.replace("<svg", '<svg class="gasta"'))).join("")
  return e
}

export async function montar({ c, som, hud, sala, atraso, auto, foto }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  c.vestir(vestirCaipira)
  // the jump of a fright is the western's
  const [set, palanque] = await Promise.all([c.cenario("arraial"), c.cenario("arraial_podio"), juntarMovimentos(new URL("./faroeste/movimentos.glb", import.meta.url).href).then(() => emPe(["susto"]))])
  const festa = som ? sonsDoArraial(som) : null
  c.sombras({ w: 13, d: 7, z: 0.4, y: 0.02, forca: 0.45, luz: [-3.2, 7, 5.5], alcance: 7.5 })

  // the podium, under the square until someone wins
  const podio = palanque.grupo
  podio.position.set(0, 0, PODIO_Z)
  podio.visible = false
  const degraus = palanque.de("degrau").sort((a, b) => a.lugar - b.lugar).map((m) => V(m.x, m.y, m.z + PODIO_Z))
  for (const m of palanque.de("degrau")) podio.add(c.sombras({ w: 1.3, d: 1.2, x: m.x, y: m.y, z: m.z - 0.1, forca: 0.35 }))
  for (const m of palanque.mats.values()) if (m.map) c.render.initTexture(m.map) // (or its first frame would stall)
  // the corn's leaves are strips of one side: from behind, pieces of them hung in the air
  for (const m of [...set.mats.values(), ...palanque.mats.values()]) m.side = THREE.DoubleSide

  // ---------- the night: sky, moon and stars; the fire; sparks ----------
  c.cena.fog = new THREE.Fog("#16245c", 16, 70)
  const ceu = new THREE.Mesh(
    new THREE.SphereGeometry(100, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `varying vec3 d; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        void main(){
          vec3 v = normalize(d); float y = max(v.y, 0.);
          vec3 c = mix(vec3(.17,.20,.50), vec3(.05,.08,.30), smoothstep(0.,.35,y));
          c = mix(c, vec3(.02,.03,.16), smoothstep(.3,.9,y));
          c += vec3(.55,.25,.12) * exp(-y*9.) * .35;
          vec2 g = vec2(atan(v.x, -v.z) * 26., v.y * 30.);
          vec2 i = floor(g); vec2 f = fract(g) - .5; float r = h(i);
          vec2 o = vec2(h(i+3.1), h(i+7.7)) * .6 - .3;
          float s = smoothstep(.07*(.4+r), 0., length(f-o)) * step(.72, r) * (.65 + .35*sin(t*(1.+r*3.)+r*40.));
          c += s * vec3(.9,.93,1.) * smoothstep(.03,.14,y);
          vec3 m = normalize(vec3(-.52,.36,-1.));
          float q = distance(v, m);
          c += vec3(.35,.42,.8) * exp(-q*7.) * .6;
          c = mix(c, vec3(1.,.97,.86), smoothstep(.062,.058,q));
          c = mix(c, vec3(.93,.88,.76), smoothstep(.062,.058,q) * smoothstep(.02,.015,distance(v, normalize(m+vec3(.018,.012,0.)))));
          gl_FragColor = vec4(c,1.);
        }`,
    }),
  )
  ceu.renderOrder = -10
  c.cena.add(ceu)
  const mancha = (() => {
    const t = document.createElement("canvas")
    t.width = t.height = 64
    const g = t.getContext("2d")
    const r = g.createRadialGradient(32, 32, 1, 32, 32, 32)
    r.addColorStop(0, "rgba(255,255,255,1)")
    r.addColorStop(0.45, "rgba(255,255,255,0.5)")
    r.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(t)
  })()
  // the bonfire: two crossed sheets of flame, licked by the same noise as seen from the camera
  const mf = set.de("fogo")[0]
  const chama = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, f: { value: 1 } },
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `varying vec2 u; uniform float t, f;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h(i),h(i+vec2(1,0)),q.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x), q.y); }
      void main(){
        float y = u.y; float x = (u.x-.5)*2.;
        x += (n(vec2(x*1.5, y*2.2-t*1.7))-.5) * y * 1.1;
        float larg = mix(.82,.05, pow(y,.72));
        float corpo = 1. - abs(x)/larg;
        float l = corpo + (n(vec2(x*3.2+7., y*3.4-t*2.6))-.5) * 1.15 * (.25+y) - y*.42/f;
        float a = smoothstep(.02,.1,l) * smoothstep(0.,.06,y);
        if (a < .01) discard;
        vec3 c = l > .66 ? vec3(1.,.95,.62) : l > .36 ? vec3(1.,.74,.2) : l > .16 ? vec3(1.,.46,.1) : vec3(.92,.24,.09);
        gl_FragColor = vec4(c, a*.96);
      }`,
  })
  const fogo = new THREE.Group()
  for (const [g, w, h] of [[0, 1.05, 1.25], [Math.PI / 2, 0.95, 1.1]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), chama)
    p.rotation.y = g
    fogo.add(p)
  }
  fogo.position.set(mf.x, 0.12, mf.z)
  c.cena.add(fogo)
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: mancha, color: "#ff8a3a", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.2, fog: false }))
  brilho.position.set(mf.x, 0.65, mf.z + 0.1)
  brilho.scale.setScalar(3.4)
  c.cena.add(brilho)

  /** Soft puffs and glowing sparks, from one pool. */
  const graos = Array.from({ length: 130 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mancha, transparent: true, depthWrite: false, opacity: 0, fog: false }))
    s.visible = false
    c.cena.add(s)
    return { s, t: 9, vida: 1, v: V(0, 0, 0), k: [0.1, 0.5], o: 0.5, g: 0, ar: 1.6 }
  })
  function grao(p, { v = [0, 0.2, 0], vida = 1.4, k = [0.15, 0.7], o = 0.5, cor = "#5b5f78", luz = false, g = 0, ar = 1.6 } = {}) {
    const n = graos.reduce((a, b) => (b.t / b.vida > a.t / a.vida ? b : a))
    Object.assign(n, { t: 0, vida, k, o, g, ar })
    n.v.set(...v)
    n.s.position.copy(p)
    n.s.material.color.set(cor)
    n.s.material.blending = luz ? THREE.AdditiveBlending : THREE.NormalBlending
    n.s.visible = true
  }
  const fumaca = (p, n = 3, f = 1) => {
    for (let i = 0; i < n; i++) grao(V(p.x + sorte(-0.12, 0.12), p.y + sorte(-0.05, 0.1), p.z + sorte(-0.1, 0.1)), { v: [sorte(-0.3, 0.3) * f, sorte(0.3, 0.9), sorte(-0.2, 0.3) * f], vida: sorte(1.1, 2.4), k: [0.16, sorte(0.5, 1) * f], o: 0.55, cor: um(["#4a4e66", "#6a6d84", "#33364d"]) })
  }
  const faisca = (p, f = 1) => grao(p, { v: [sorte(-1, 1) * f, sorte(0.4, 1.9) * f, sorte(-0.7, 0.9) * f], vida: sorte(0.2, 0.5), k: [0.07, 0.015], o: 1, cor: um(["#fff3b0", "#ffd166", "#ff9a3d"]), luz: true, g: 5, ar: 1 })

  // ---------- the bomb and its wick ----------
  const bomba = new THREE.Group()
  const corpo = set.soltos.bomba
  corpo.position.set(0, 0, 0)
  bomba.add(corpo)
  const CURVA_DO_PAVIO = new THREE.CatmullRomCurve3([V(0, 0.35, 0), V(0.03, 0.47, 0.02), V(0.13, 0.56, 0.03), V(0.25, 0.55, 0.02)])
  const pavio = new THREE.Mesh(new THREE.TubeGeometry(CURVA_DO_PAVIO, 40, 0.026, 7), new THREE.MeshBasicMaterial({ color: "#e9d3a2" }))
  bomba.add(pavio)
  const casca = new THREE.Mesh(new THREE.SphereGeometry(RAIO * 1.05, 28, 20), new THREE.MeshBasicMaterial({ color: "#071033", side: THREE.BackSide }))
  bomba.add(casca)
  const ponta = new THREE.Sprite(new THREE.SpriteMaterial({ map: mancha, color: "#ffd98a", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }))
  bomba.add(ponta)
  bomba.visible = false
  c.cena.add(bomba)
  let dono = null // whoever's hands it's in; null in the air
  let ritmo = 0 // how much of the turn is gone, 0…1
  let aperto = false // its last seconds
  const NAVY = new THREE.Color("#071033")
  const PERIGO = new THREE.Color("#ff2b2b")
  let fase = 0
  let jogo = null
  /** The turn's time, on the card and in `ritmo`. */
  function contar() {
    if (jogo?.fase !== "vez" || !jogo.fecha) return
    const falta = Math.max(0, jogo.fecha - performance.now())
    ritmo = limitar(1 - falta / (jogo.prazo ?? 12000))
    aperto = falta <= 3000
    barra.style.transform = `scaleX(${1 - ritmo})`
    brasa.style.left = `${(1 - ritmo) * 100}%`
    const s = String(Math.ceil(falta / 1000))
    if (segundos.textContent !== s) {
      segundos.textContent = s
      if (aperto) segundos.animate([{ scale: 1.5 }, { scale: 1 }], { duration: 300, easing: "ease-out" })
    }
    if (silaba.classList.contains("perigo") !== aperto) {
      silaba.classList.toggle("perigo", aperto)
      if (aperto) dono?.cara("grito2")
    }
  }
  const naPonta = V(0, 0, 0)
  const alvoE = V(0, 0, 0)
  const alvoD = V(0, 0, 0)
  const lugarDaBomba = (a, em) => em.set(a.pos.x + Math.sin(a.giro) * 0.4, a.pos.y + a.altura * 0.36, a.pos.z + Math.cos(a.giro) * 0.4)
  c.aCada((dt, t) => {
    ceu.material.uniforms.t.value = chama.uniforms.t.value = t
    brilho.material.opacity = 0.19 + 0.035 * Math.sin(t * 9) + 0.025 * Math.sin(t * 23)
    if (Math.random() < dt * 5) grao(V(mf.x + sorte(-0.25, 0.25), 0.7, mf.z), { v: [sorte(-0.2, 0.2), sorte(0.9, 1.7), sorte(-0.1, 0.1)], vida: sorte(1, 2.2), k: [0.05, 0.02], o: 1, cor: "#ffb04a", luz: true, ar: 0.3 })
    for (const n of graos) {
      if (!n.s.visible) continue
      n.t += dt
      const q = n.t / n.vida
      if (q >= 1) {
        n.s.visible = false
        continue
      }
      n.v.y -= n.g * dt
      n.v.multiplyScalar(Math.exp(-dt * n.ar))
      n.s.position.addScaledVector(n.v, dt)
      n.s.scale.setScalar(n.k[0] + (n.k[1] - n.k[0]) * (1 - (1 - q) ** 2))
      n.s.material.opacity = n.o * Math.min(1, q * 12) * (1 - q)
    }
    contar()
    if (!bomba.visible) return
    fase += dt * (aperto ? 22 : 5 + ritmo * 7)
    const pulso = Math.sin(fase)
    bomba.scale.setScalar(MAO * (1 + (aperto ? 0.11 : 0.02 + ritmo * 0.03) * pulso))
    casca.material.color.lerpColors(NAVY, PERIGO, aperto ? 0.55 + 0.45 * pulso : 0)
    casca.scale.setScalar(aperto ? 1.07 : 1)
    // the wick burns down to the bomb as the turn does
    const resta = 1 - ritmo * 0.94
    pavio.geometry.setDrawRange(0, Math.max(1, Math.ceil(resta * 40)) * 7 * 6)
    if (dono) {
      bomba.position.lerp(lugarDaBomba(dono, naPonta), 1 - Math.exp(-dt * 16))
      bomba.rotation.y = dono.giro
      bomba.rotation.z = Math.sin(t * 7) * 0.05 * (1 + ritmo)
      bomba.rotation.x = 0
    }
    ponta.position.copy(CURVA_DO_PAVIO.getPointAt(resta))
    ponta.scale.setScalar((0.32 + 0.12 * Math.random()) * (1 + ritmo * 0.4))
    bomba.updateMatrixWorld(true)
    bomba.localToWorld(naPonta.copy(CURVA_DO_PAVIO.getPointAt(resta)))
    if (Math.random() < dt * (38 + ritmo * 30)) faisca(naPonta.clone(), 0.8)
    if (Math.random() < dt * 5) grao(naPonta.clone(), { v: [0, 0.5, 0], vida: 0.9, k: [0.05, 0.28], o: 0.3, cor: "#b9bdd6" })
  })
  /** Both hands round it while it's theirs. */
  function segurar(a) {
    a.segura = 0
    a.antes = (dt) => {
      a.segura += ((dono === a ? 1 : 0) - a.segura) * (1 - Math.exp(-dt * 13))
      if (a.segura < 0.02) return a.boneco.alcancar({ peso: { L: 0, R: 0 } })
      const g = a.giro
      const r = RAIO * MAO * 0.92
      const p = dono === a ? bomba.position : lugarDaBomba(a, naPonta)
      alvoE.set(p.x + Math.cos(g) * r, p.y - r * 0.35, p.z - Math.sin(g) * r)
      alvoD.set(p.x - Math.cos(g) * r, p.y - r * 0.35, p.z + Math.sin(g) * r)
      a.boneco.alcancar({ L: alvoE, R: alvoD, peso: { L: a.segura, R: a.segura } })
    }
  }

  // ---------- the people ----------
  const olhar = V(0, 0.9, 1.2)
  // every other place of a row, the rows in a chequer; past that the ones between
  const marcas = set.de("plateia").sort((a, b) => a.fila - b.fila || a.x - b.x)
  const filas = [0, 1, 2].map((f) => marcas.filter((m) => m.fila === f))
  const nota = (m, i, f) => Math.abs(m.x) * 0.6 + f * 1.5 + ((i + f) % 2 ? 9 : 0)
  const lugares = filas.flatMap((l, f) => l.map((m, i) => ({ ...m, giro: Math.atan2(-m.x * 0.5, 4.5 - m.z), nota: nota(m, i, f) }))).sort((a, b) => a.nota - b.nota)
  const plateia = criarPlateia({ c, som, lugares, max: 26, olhar, aoChegar: (a) => (c.semSombra(a), roda.has(a.login) && (entrarNaRoda(a), true)) })
  const etiquetas = criarEtiquetas({ c, hud })
  let roda = new Map() // login → { i, n, vidas }
  /** The place of `i` among `n`: along a half ellipse open to the camera, even steps along its length. */
  function posto(i, n) {
    const abre = Math.min(1.42, 0.24 * (n - 1))
    // the arc's length, by a table
    const N = 60
    const q = (k) => {
      const th = -abre + (2 * abre * k) / N
      return [CX * Math.sin(th), Z0 - CZ * Math.cos(th)]
    }
    const s = [0]
    for (let k = 1; k <= N; k++) s.push(s[k - 1] + Math.hypot(q(k)[0] - q(k - 1)[0], q(k)[1] - q(k - 1)[1]))
    const quer = n < 2 ? s[N] / 2 : (s[N] * i) / (n - 1)
    let k = s.findIndex((x) => x >= quer - 1e-6)
    k = Math.max(0, k)
    const [x, z] = n < 2 ? [0, Z0 - CZ] : q(k)
    return { x, z, giro: Math.atan2(-x * 0.62, 5.2 - z) }
  }
  const naRoda = (l) => {
    const a = plateia.ator(l)
    return a && roda.has(l) ? a : null
  }
  const vivos = () => [...roda].filter(([, p]) => p.vidas > 0).map(([l]) => naRoda(l)).filter(Boolean)
  async function entrarNaRoda(a) {
    const p = roda.get(a.login)
    const m = posto(p.i, roda.size)
    a.onde = "roda"
    if (!a.antes) segurar(a)
    a.olha(olhar)
    if (Math.hypot(a.pos.x - m.x, a.pos.z - m.z) > 0.03 || a.pos.y > 0.05) {
      if (!(await plateia.pular(a, V(m.x, 0, m.z), { giro: m.giro, alto: 1.1, atraso: p.i * 0.06, dur: 0.6 }))) return
      fumacaDeTerra(a.pos)
    }
    if (a.onde === "roda" && roda.has(a.login)) descansar(a)
  }
  const fumacaDeTerra = (p) => {
    for (let i = 0; i < 4; i++) grao(V(p.x + sorte(-0.2, 0.2), 0.06, p.z + 0.1), { v: [sorte(-0.8, 0.8), sorte(0.1, 0.4), sorte(0, 0.5)], vida: sorte(0.5, 1), k: [0.12, 0.5], o: 0.35, cor: "#a8744c" })
  }
  function descansar(a) {
    const p = roda.get(a.login)
    if (!p) return
    if (p.vidas === 0 && jogo?.fase !== "chamada") a.cara("triste").tocar("emburrado", { transicao: 0.3 })
    else a.cara(um(["sorriso", "neutro", "confiante"])).tocar(um(["em_pe", "trocar_peso"]), { de: sorte(0, 2), vel: sorte(0.9, 1.15), transicao: 0.35 })
  }
  /** Who's in the ring now, by the room's order. */
  function porRoda(lista) {
    const antes = roda
    roda = new Map(lista.map((p, i) => [p.login, { ...p, i }]))
    const mudou = antes.size !== roda.size || [...roda].some(([l, p]) => antes.get(l)?.i !== p.i)
    for (const l of antes.keys())
      if (!roda.has(l)) {
        const a = plateia.ator(l)
        if (a) etiquetas.por(a, null), voltarACor(a), plateia.casa(a)
      }
    plateia.gente(sala.estado.gente, [...roda.keys()])
    if (mudou) for (const l of roda.keys()) naRoda(l) && entrarNaRoda(naRoda(l))
  }
  function rotular() {
    for (const [l, p] of roda) {
      const a = naRoda(l)
      if (!a) continue
      const e = el("span")
      e.append(l)
      const vez = jogo?.fase === "vez" && jogo.roda[jogo.vez]?.login === l
      const quem = jogo?.fase === "chamada" ? [e] : [e, vidas(p.vidas, 0)]
      if (vez) {
        etiquetas.por(a, null) // (the card says who)
        continue
      }
      const caixa = document.createDocumentFragment()
      caixa.append(...quem)
      etiquetas.por(a, caixa, { classe: `vidas${p.vidas === 0 && jogo?.fase !== "chamada" ? " miuda" : ""}` })
    }
  }

  // ---------- the page's pieces ----------
  const clarao = el("div", "b-clarao")
  hud.append(clarao)
  const silaba = el("div", "b-silaba cortado")
  const silabaT = el("b")
  const silabaP = el("p")
  const segundos = el("i", "b-seg")
  const trilho = el("div", "b-pavio")
  const barra = el("span")
  const brasa = el("em")
  trilho.append(barra, brasa)
  silaba.append(silabaP, silabaT, segundos, trilho)
  const escreve = el("div", "b-escreve cortado")
  const porque = el("div", "b-porque")
  const lista = el("ol", "b-roda")
  const exemplo = el("div", "b-exemplo cortado")
  hud.append(silaba, escreve, porque, lista, exemplo)
  const gritar = criarGrito(hud)
  const convidar = criarConvite(hud)
  function porLista(j) {
    const max = Math.max(...j.roda.map((p) => p.vidas), 2)
    lista.replaceChildren(...j.roda.map((p, i) => {
      const li = el("li", `cortado${j.fase === "vez" && i === j.vez ? " vez" : ""}${p.vidas <= 0 ? " fora" : ""}`)
      const n = el("span", "n", p.login)
      if (p.palavras) n.append(el("small", "", String(p.palavras)))
      li.append(n, vidas(Math.max(0, p.vidas), Math.min(VIDAS_MAX, max)))
      return li
    }))
  }
  function limpar() {
    for (const e of [silaba, escreve, lista, exemplo]) mostrar(e, false)
    porque.style.opacity = 0
    convidar(null)
    gritar("")
  }

  // ---------- the camera ----------
  /** Close on whoever has it, a little from the fire's side so the ring stays behind them. */
  function perto(a, d = 4.7, corta = false, lado = 0.55) {
    const s = -Math.sign(a.pos.x) * Math.min(1, Math.abs(a.pos.x) / 3)
    const y = a.altura
    const olho = [a.pos.x + s * 1.35, y * 0.86, a.pos.z + d]
    // they sit right of the middle, off the list
    const alvo = [a.pos.x + s * 0.35 - lado, y * 0.62, a.pos.z]
    olho[0] -= lado
    corta ? c.corte(olho, alvo, 30) : c.desliza(olho, alvo, 30, 0.55, "sai")
  }
  const abrir = (seg = 0.9) => c.desliza(...LARGA, seg)

  // ---------- the bomb's trips ----------
  let voo = 0
  async function jogar(de, para) {
    const vez = ++voo
    dono = null
    if (de) de.cara("grito").tocar("arremessar", { uma: true, vel: 1.9, transicao: 0.06, depois: () => descansar(de) })
    para.cara("grito2").tocar("em_pe", { transicao: 0.2 })
    festa?.passa()
    const p0 = bomba.position.clone()
    const p1 = lugarDaBomba(para, V(0, 0, 0)).clone()
    const d = p0.distanceTo(p1)
    const dur = limitar(0.26 + d * 0.055, 0.3, 0.75)
    await c.anima(dur, (k) => {
      if (vez !== voo) return
      bomba.position.lerpVectors(p0, p1, k)
      bomba.position.y += Math.sin(k * Math.PI) * (0.35 + d * 0.16)
      bomba.rotation.set(k * 6.28, 0, 0)
    }, { suave: "linear", fica: true })
    if (vez !== voo) return
    dono = para
    festa?.pega()
    para.cara(um(["grito2", "triste", "confiante"])).tocar("em_pe", { vel: 1.8, transicao: 0.15 })
  }
  function sumir() {
    voo++
    dono = null
    bomba.visible = false
    ritmo = 0
    aperto = false
    silaba.classList.remove("perigo")
    festa?.pavio(null)
  }
  const PRETO = 0.22
  const voltarACor = (a) => (a.luz = 1)

  async function explodir(a, fora) {
    sumir()
    const p = a.pos.clone().setY(a.altura * 0.45)
    festa?.bum()
    som?.abaixa(2.6)
    gritar("BUM!", "bum", 1300)
    clarao.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 420, easing: "ease-out" })
    c.treme(2.4)
    c.estouro(p, { n: 90, forca: 4.2, cima: 5, k: 1.3, vida: 1.6, peso: 6, cores: ["#ffd166", "#ff7a2f", "#e2383f", "#2f6bff", "#f4f5f7", "#2fb562"] })
    for (let i = 0; i < 26; i++) faisca(p, 3.4)
    fumaca(p, 14, 1.9)
    a.luz = PRETO
    a.cara("gole")
    // the ones beside it jump
    for (const o of vivos()) if (o !== a && o.pos.distanceTo(a.pos) < 2.4) o.cara("grito2").tocar("susto", { uma: true, transicao: 0.05, depois: () => descansar(o) })
    if (!fora) {
      a.solto = true
      a.tocar("apanhar_forte", { uma: true, transicao: 0.04, depois: () => a.tocar("inconformado", { exp: "gole" }) })
      await c.anima(0.5, (k) => (a.pos.y = Math.sin(k * Math.PI) * 0.7), { suave: "linear" })
      a.solto = false
      fumaca(a.pos.clone().setY(a.altura), 4)
      return
    }
    // out: up like a firework, a burst over the square, and down on their seat
    festa?.voo()
    a.solto = true
    a.cara("grito").tocar("pulo_ar", { transicao: 0.05 })
    const g0 = a.giro
    const x0 = a.pos.clone()
    c.desliza([x0.x * 0.4, 1.7, 9.8], [x0.x * 0.75, 3.1, x0.z], 40, 0.7, "sai")
    await c.anima(1.05, (k) => {
      a.pos.y = k * 7.4
      a.giro = g0 + k * 17
      if (Math.random() < 0.8) faisca(V(a.pos.x, a.pos.y, a.pos.z), 1.2), fumaca(V(a.pos.x, a.pos.y - 0.1, a.pos.z), 1, 0.7)
    }, { suave: (k) => k * (2 - k) })
    festa?.foguete()
    fogos(V(x0.x * 0.8, 5.3, x0.z - 1.5), 2)
    festa?.queda()
    await c.anima(0.75, (k) => {
      a.pos.y = 7.4 * (1 - k)
      a.giro = g0 + 17 * (1 - k)
    }, { suave: (k) => k * k })
    a.giro = g0
    a.solto = false
    festa?.palha()
    c.treme(0.9)
    fumacaDeTerra(a.pos)
    fumacaDeTerra(a.pos)
    a.tocar("desmaiado", { uma: true, transicao: 0.08, exp: "gole" })
    await c.espera(1.5)
    a.tocar("levantar_do_chao", { uma: true, vel: 1.2, depois: () => a.tocar("emburrado", { exp: "triste" }) })
  }
  /** Fireworks: rings of sparks in the party's colours. */
  function fogos(p, n = 1) {
    for (let k = 0; k < n; k++) {
      const cor = um(["#ffd166", "#ff7a6b", "#85a7ff", "#7be0b0", "#ff9ad5"])
      const o = p.clone().add(V(sorte(-0.9, 0.9) * k, sorte(-0.4, 0.6) * k, 0))
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * 6.283
        const f = i % 2 ? 3 : 1.9
        grao(o, { v: [Math.cos(a) * f, Math.sin(a) * f + 0.5, sorte(-0.4, 0.4)], vida: sorte(0.9, 1.4), k: [0.17, 0.05], o: 1, cor, luz: true, g: 1.2, ar: 1.3 })
      }
    }
  }

  // ---------- the phases ----------
  let fecho = 0
  let voltas = -1
  let ultimoTique = 0
  let texto = ""
  /** Typing, relayed letter by letter; an error shakes it and says why. */
  let volta = 0
  function digitar(m) {
    if (!jogo || m.rodada !== jogo.rodada || jogo.fase !== "vez" || jogo.roda[jogo.vez].login !== m.login) return
    clearTimeout(volta)
    escreve.className = `b-escreve cortado vai${m.erro ? " errada" : ""}`
    texto = String(m.texto ?? "")
    escreve.replaceChildren(acesa(texto, jogo.silaba.s))
    if (m.erro) {
      festa?.negada()
      naRoda(m.login)?.cara("triste")
      porque.textContent = PORQUE[m.erro] ?? PORQUE.palavra
      porque.style.opacity = 1
      volta = setTimeout(() => {
        porque.style.opacity = 0
        escreve.className = "b-escreve cortado vai"
        escreve.replaceChildren(acesa("", ""))
      }, 1100)
    } else {
      porque.style.opacity = 0
      if (texto) festa?.tique(limitar(texto.length / 14))
    }
  }

  // ---------- the podium ----------
  const OURO = ["l1", "l2", "l3"]
  /** Where the others stand, in two blocks at its sides, turned to it: `i` of `n`. */
  function aoLado(i) {
    const s = i % 2 ? 1 : -1
    const k = i >> 1
    const fila = Math.floor(k / 3) // (the one behind shows in the gaps: the perspective does most of it)
    return { x: s * (2.5 + (k % 3) * 0.86 - (fila % 2) * 0.08), z: 1.3 - fila * 0.95 - (k % 3) * 0.1, giro: -s * 0.3 }
  }
  /** The shot that holds the podium and `n` more beside it, no wider than it takes: the faces are what it's for. */
  function quadroDoPodio(n) {
    const colunas = Math.min(3, Math.ceil(n / 2))
    const largo = colunas ? 2.95 + 0.86 * (colunas - 1) : 2.7
    const fov = (Math.atan(largo / (1.777 * 8.1)) * 360) / Math.PI
    return [[0, 3.3, 9.4], [0, 1.78 - (fov - 22) * 0.022, -0.4], fov]
  }
  function recolherPodio() {
    chama.uniforms.f.value = 1
    if (!podio.visible) return
    podio.visible = false
    for (const l of roda.keys()) naRoda(l) && entrarNaRoda(naRoda(l))
  }
  async function montarPodio(j) {
    const outros = j.podio.slice(3).map(naRoda).filter(Boolean)
    // everyone off the spot first, whoever will be called too
    const esperam = [...outros, ...j.podio.slice(0, 3).map(naRoda).filter(Boolean)]
    esperam.forEach((a, i) => {
      const m = aoLado(i)
      a.onde = "podio"
      etiquetas.por(a, a.login, { classe: "miuda" })
      plateia.pular(a, V(m.x, 0, m.z), { giro: m.giro, alto: 0.9, atraso: (i % 5) * 0.06, dur: 0.6 }).then((ok) => ok && a.tocar("aplaudir", { exp: "sorriso", de: sorte(0, 1) }))
    })
    // nor does anyone watch from behind it
    for (const a of plateia.atores()) if (a.onde === "casa" && Math.abs(a.pos.x) < 2.7) plateia.mudar(a, (l) => Math.abs(l.x) > 2.7)
    c.desliza(...quadroDoPodio(outros.length), 1.3)
    await c.espera(0.75)
    chama.uniforms.f.value = 0.34 // (the fire's in front of it)
    podio.visible = true
    som?.rufo(1)
    c.treme(1.1)
    await c.anima(1.05, (k) => {
      podio.position.y = -3.5 * (1 - k)
      if (k < 0.9 && Math.random() < 0.7) fumacaDeTerra(V(sorte(-2.1, 2.1), 0, PODIO_Z + 0.5))
    }, { suave: "sai", fica: true })
    podio.position.y = 0
    festa?.palha()
    c.treme(0.8)
    for (let i = 0; i < 4; i++) fumacaDeTerra(V(-1.8 + i * 1.2, 0, PODIO_Z + 0.5))
  }
  /** Third, second, first: a roll, a name, and up they go. */
  async function subirAoPodio(j) {
    for (const i of [2, 1, 0]) {
      const login = j.podio[i]
      if (!login) continue
      som?.rufo(i ? 0.9 : 1.9)
      await c.espera(i ? 0.9 : 1.9)
      const a = naRoda(login)
      if (i) gritar(`${i + 1}º ${login}`, "ganhou", 1500)
      if (a) {
        etiquetas.por(a, null)
        await plateia.pular(a, degraus[i], { giro: [0, 0.12, -0.12][i], alto: 1.5, dur: 0.75 })
        a.onde = "podio"
        a.olha(V(0, 1.6, 9))
        for (let k = 0; k < 8; k++) grao(V(a.pos.x + sorte(-0.5, 0.5), a.pos.y + 0.03, a.pos.z + 0.4), { v: [sorte(-0.5, 0.5), sorte(0.2, 0.7), 0.3], vida: 0.8, k: [0.06, 0.2], o: 0.6, cor: "#e5b95c" })
        festa?.palha()
        etiquetas.por(a, `${i + 1}º ${login}`, { classe: `lugar ${OURO[i]}` })
        a.cara(i ? "feliz" : "grito").tocar(["pular_de_alegria", "acenar_alto", "vibrar"][i], { transicao: 0.2 })
      }
      som?.aplauso(i ? 2.5 : 6, 0.8)
      if (i) c.confete({ x: degraus[i].x, y: 4.2, z: PODIO_Z, w: 1.8, d: 1, n: 50 })
      await c.espera(i ? 0.7 : 0.1)
    }
  }

  const FASES = {
    chamada(j) {
      limpar()
      sumir()
      recolherPodio()
      festa?.forro()
      plateia.humor("espera")
      for (const a of plateia.atores()) voltarACor(a)
      convidar("Entra na roda da bomba")
      c.desliza(...CONVITE, 1.1)
    },
    async vez(j) {
      limpar()
      recolherPodio()
      festa?.roda()
      const eu = j.roda[j.vez]
      const u = j.ultima
      porLista(j)
      plateia.humor("atenta")
      silabaP.replaceChildren(el("span", "", eu.login), ", uma palavra com")
      silabaT.textContent = j.silaba.texto
      mostrar(silaba, true)
      silaba.animate([{ scale: 1.16 }, { scale: 1 }], { duration: 260, easing: "ease-out" })
      const nova = !bomba.visible
      // the word that took it over stays a moment, gold
      if (u && !nova) {
        escreve.className = "b-escreve cortado vai certa"
        escreve.replaceChildren(acesa(u.palavra, u.s))
        festa?.certa(u.palavra.length)
        if (u.bonus) {
          festa?.vida()
          gritar("+1 vida!", "ganhou", 1300)
        }
        clearTimeout(volta)
        volta = setTimeout(() => {
          if (escreve.classList.contains("certa")) {
            escreve.className = "b-escreve cortado vai"
            escreve.replaceChildren(acesa("", ""))
          }
        }, 850)
      } else {
        escreve.className = "b-escreve cortado vai"
        escreve.replaceChildren(acesa("", ""))
      }
      // the turn is on, even if whoever has it is still loading: the bomb goes to them as they come
      let a = naRoda(eu.login)
      for (; !a; a = naRoda(eu.login)) await c.espera(0.1)
      if (nova) {
        // out of the fire, lit
        bomba.visible = true
        bomba.position.set(mf.x, 0.6, mf.z)
        for (let i = 0; i < 14; i++) faisca(bomba.position, 1.8)
        abrir(0.4)
      }
      jogar(dono, a)
      // every lap opens on the whole ring
      const daVolta = nova || j.voltas !== voltas
      voltas = j.voltas
      mostrar(lista, !daVolta) // (in the wide shot everyone wears their own, and it'd cover two of them)
      if (!daVolta) return perto(a)
      if (!nova) abrir(0.6)
      await c.espera(1.4)
      mostrar(lista, true)
      perto(a)
    },
    async estouro(j) {
      const r = j.resultado
      const a = naRoda(r.login)
      clearTimeout(volta)
      mostrar(silaba, false)
      mostrar(escreve, false)
      porque.style.opacity = 0
      porLista(j)
      const fora = r.vidas <= 0
      if (a) {
        perto(a, 5.6, true, 0)
        const p = explodir(a, fora)
        plateia.humor("festa", 0.2)
        await c.espera(0.5)
        fora ? som?.oh(0.8) : som?.susto(0.7)
        if (fora) gritarDepois(r.login)
        await p
      }
      if (r.exemplo) {
        const pr = el("p", "", "Dava pra usar")
        const b = el("b")
        b.append(acesa(r.exemplo, r.silaba.s))
        exemplo.replaceChildren(pr, b)
        mostrar(exemplo, true)
      }
      await c.espera(fora ? 1.9 : 2.1)
      if (!fora && a) voltarACor(a), descansar(a)
      mostrar(exemplo, false)
      if (j.acabou) return sala.acao("mostrar")
      mostrar(lista, false)
      abrir(0.7)
      await c.espera(0.5)
      sala.acao("comecar")
    },
    async fim(j) {
      sumir()
      limpar()
      festa?.forro()
      plateia.humor("festa", 0.3)
      for (const l of roda.keys()) {
        const a = naRoda(l)
        if (a) voltarACor(a), (a.antes = null), a.boneco.alcancar({ peso: { L: 0, R: 0 } })
      }
      // reloaded in the middle of it, whoever plays may still be on their way
      for (let t = 0; t < 40 && !j.podio.slice(0, 3).every(naRoda); t++) await c.espera(0.1)
      const sozinho = j.podio.length < 2
      await montarPodio(j)
      await subirAoPodio(j)
      const campeao = j.podio[0]
      const v = naRoda(campeao)
      som?.fanfarra()
      som?.delirio(8)
      gritar(sozinho ? `${campeao} foi longe!` : `${campeao} venceu!`, "ganhou", 5200)
      const soltarFogos = () => (festa?.foguete(), c.espera(0.55).then(() => fogos(V(sorte(-4, 4), sorte(4.2, 5.4), -5), 2)))
      for (let k = 0; k < 3; k++) {
        c.confete({ y: 4.6, z: 0.6, w: 7, d: 2.5, n: 110 })
        soltarFogos()
        await c.espera(1.1)
      }
      const p = j.roda.find((x) => x.login === campeao)
      if (v && p?.maior) {
        // the winner up close, and what they did
        c.desliza([0.7, 2.5, 4.3], [0, 1.85, PODIO_Z], 32, 1.3)
        const b = el("b")
        b.append(p.maior)
        exemplo.replaceChildren(el("p", "", `${p.palavras} ${p.palavras === 1 ? "palavra" : "palavras"}. A maior:`), b)
        mostrar(exemplo, true)
        await c.espera(4)
        mostrar(exemplo, false)
      }
      // everybody in it
      c.desliza(...quadroDoPodio(j.podio.length - 3), 1.2)
      gritar("Olha a foto!", "ganhou", 1900)
      const todos = j.podio.map((login, i) => ({ a: naRoda(login), login, lugar: i < 3 ? i + 1 : null, embaixo: i >= 3 && i < 9 })).filter((x) => x.a)
      for (const { a, lugar } of todos) {
        a.olha(V(0, 2.4, 9))
        a.cara(lugar === 1 ? "grito" : "riso").tocar(lugar === 1 ? "erguer_taca" : lugar ? ["aplaudir", "vibrar"][lugar - 2] : um(["aplaudir", "vibrar", "acenar"]), { transicao: 0.25, de: sorte(0, 0.5) })
      }
      soltarFogos()
      await c.espera(1.95)
      await foto?.({ gente: todos, pose: false })
      for (const { a, lugar } of todos) c.espera(sorte(0.2, 1.2)).then(() => a.cara("riso").tocar(um(["passinho", "aplaudir", "alegria", "vibrar"]), { transicao: 0.3, de: sorte(0, 1), vel: lugar === 1 ? 1.1 : sorte(0.9, 1.1) }))
      for (let k = 0; k < 8; k++) {
        await c.espera(sorte(0.8, 1.6))
        soltarFogos()
      }
    },
  }
  function gritarDepois(login) {
    setTimeout(() => jogo?.fase === "estouro" && gritar(`${login} está fora`, "ganhou", 2600), 1300)
  }

  // the hiss follows the wick, and time runs out by the room's clock
  c.aCada(() => {
    if (bomba.visible) festa?.pavio(ritmo)
    if (bomba.visible && c.relogio.t - ultimoTique > (aperto ? 0.25 : ritmo > 0.5 ? 0.5 : 1)) {
      ultimoTique = c.relogio.t
      som?.tique(aperto)
    }
  })

  let visto = ""
  return {
    mudou(j) {
      jogo = j
      porRoda(j.roda)
      rotular()
      const agora = `${j.id}:${j.rodada}:${j.fase}`
      if (agora === visto) return
      visto = agora
      c.fase()
      clearTimeout(fecho)
      if (j.fase === "vez") fecho = setTimeout(() => sala.acao("fechar"), Math.max(0, (j.fecha ?? performance.now()) - performance.now()) + CHEGANDO)
      FASES[j.fase]?.(j)
    },
    recado(m) {
      if (m.t === "digita") digitar(m)
    },
    gente: (l) => (plateia.gente(l, [...roda.keys()]), rotular()),
    lobby: [[0, 2.5, 9.6], [0, 2.0, -1.5], 34],
    vazio() {
      visto = ""
      jogo = null
      c.fase()
      clearTimeout(fecho)
      limpar()
      sumir()
      podio.visible = false
      chama.uniforms.f.value = 1
      for (const l of roda.keys()) {
        const a = plateia.ator(l)
        if (a) etiquetas.por(a, null), voltarACor(a), plateia.casa(a)
      }
      roda = new Map()
      plateia.humor("espera")
      convidar("Entra pra jogar")
      c.corte(...CONVITE)
      festa?.forro()
    },
    descartar() {
      clearTimeout(fecho)
      clearTimeout(volta)
      festa?.fechar()
      som?.pararLaco()
      hud.replaceChildren()
    },
  }
}
