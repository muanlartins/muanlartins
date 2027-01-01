// Pedra, papel e tesoura on the live (Luan, 2026-12-30: "trazer um foco pra mão dos dois, jogo de câmera… uma atmosfera
// japonesa", and simple, with no powers): a temple's courtyard on a festival night (scripts/jogos/blender/templo.py), the
// two in short kimonos (jokenpo/roupa.js), the chat on the veranda and two of them at the drums. Whoever has picked puts
// a fist up; then jo, ken, pô on the drums, and on the last one the night is gone: a sheet of paper, the two hands huge
// on it, and the ink of what won. The hands are the characters' own fingers (jokenpo/mao.js).
import { limitar, sorte, um } from "./cena3d.js"
import { criarConvite, criarGrito, criarPlacas, el, mostrar } from "./tela.js"
import { criarMao } from "./jokenpo/mao.js"
import { vestirFestival } from "./jokenpo/roupa.js"
import { sonsDoTemplo } from "./jokenpo/som.js"
import { anel, folha, respingo, traco } from "./jokenpo/tinta.js"
import { MAOS } from "./maos.js"

export const ESCALA = 1.7
const MAX_PLATEIA = 20
const Z = 0.9
const CHAO = 0.02
const VAO = 0.3 // from each wrist to the middle, arms out
const ABERTO = 1.1 // how much of the face each one gives us, off a clean profile
const FRASES = { pedra: "Pedra quebra tesoura", papel: "Papel embrulha pedra", tesoura: "Tesoura corta papel" }
const SILABAS = ["Jo", "Ken", "Pô!"]
const s_ = (k) => (k ? 1 : -1)

export async function montar({ c, som, hud, sala, atraso, foto }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  let nomes = []
  c.vestir((ref, login) => vestirFestival(ref, login, { lado: nomes.includes(login) ? nomes.indexOf(login) : null }))
  const set = await c.cenario("templo")
  const templo = som ? sonsDoTemplo(som) : null
  c.sombras({ w: 12, d: 4.6, z: 0.9, y: CHAO + 0.012, forca: 0.55, luz: [-3.2, 7, 5], alcance: 6 })

  // ---------- the night ----------
  c.cena.fog = new THREE.Fog("#2a2f6e", 22, 95)
  const ceu = new THREE.Mesh(
    new THREE.SphereGeometry(110, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `varying vec3 d; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          vec3 v = normalize(d); float y = max(v.y, 0.);
          vec3 c = mix(vec3(.62,.33,.55), vec3(.24,.22,.56), smoothstep(0.,.16,y));
          c = mix(c, vec3(.07,.09,.33), smoothstep(.12,.5,y));
          vec3 m = normalize(vec3(-.36,.40,-1.));
          float s = distance(v, m);
          c += vec3(.75,.72,1.) * exp(-s*5.) * .42;
          float cra = n(v.xy*46.) * .5 + n(v.xy*90.+7.) * .5;
          c = mix(c, mix(vec3(1.,.96,.82), vec3(.9,.82,.72), smoothstep(.5,.72,cra)), smoothstep(.118,.113,s));
          vec2 g = vec2(atan(v.x, -v.z)*46., v.y*60.); vec2 q = floor(g); float e = h(q);
          float br = step(.955, e) * smoothstep(.32,.0, length(fract(g)-.5)) * smoothstep(.12,.3,y) * step(.14,s);
          c += br * (.45 + .4*sin(t*(1.+e*3.)+e*90.));
          for (int i=0;i<2;i++){ float k=float(i);
            float b = n(vec2(atan(v.x,-v.z)*(4.+k*2.)+t*.006*(k+1.)+k*9., y*(26.+k*8.)));
            c = mix(c, vec3(.42,.35,.68), smoothstep(.6,.72,b) * smoothstep(.04,.1,y) * smoothstep(.55,.25,y) * .55); }
          gl_FragColor = vec4(c,1.);
        }`,
    }),
  )
  ceu.renderOrder = -10
  c.cena.add(ceu)
  // a soft round glow for the lanterns
  const brilho = (() => {
    const t = document.createElement("canvas")
    t.width = t.height = 64
    const g = t.getContext("2d")
    const r = g.createRadialGradient(32, 32, 1, 32, 32, 32)
    r.addColorStop(0, "rgba(255,255,255,1)")
    r.addColorStop(0.35, "rgba(255,255,255,.32)")
    r.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = r
    g.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(t)
  })()
  const lanternas = set.de("lanterna").map((m, i) => {
    const o = set.soltos[m.tipo ? "lanternab" : "lanternav"].clone()
    o.position.set(m.x, m.y, m.z)
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho, color: m.tipo ? "#ffdf9a" : "#ff7a4a", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.4, fog: false }))
    s.position.set(0, -0.22, 0)
    s.scale.setScalar(1.15)
    o.add(s)
    c.cena.add(o)
    return { o, s, f: i * 1.7 }
  })
  set.soltos.lanternav.visible = set.soltos.lanternab.visible = false

  // ---------- the petals ----------
  const N = 130
  const petala = (() => {
    const f = new THREE.Shape()
    f.moveTo(0, -1)
    f.bezierCurveTo(0.9, -0.6, 0.9, 0.5, 0.22, 1)
    f.lineTo(0, 0.72)
    f.lineTo(-0.22, 1)
    f.bezierCurveTo(-0.9, 0.5, -0.9, -0.6, 0, -1)
    return new THREE.ShapeGeometry(f, 4)
  })()
  const petalas = new THREE.InstancedMesh(petala, new THREE.MeshBasicMaterial({ color: "#ffb7d0", side: THREE.DoubleSide }), N)
  petalas.frustumCulled = false
  const ps = Array.from({ length: N }, () => ({ p: V(sorte(-8, 8), sorte(0, 6), sorte(-3, 4.6)), v: sorte(0.35, 0.7), f: sorte(0, 9), r: V(sorte(0, 6), sorte(0, 6), sorte(0, 6)), k: sorte(0.022, 0.042) }))
  c.cena.add(petalas)
  const molde = new THREE.Object3D()
  let rajada = 0
  c.aCada((dt, t) => {
    ceu.material.uniforms.t.value = t
    rajada *= Math.exp(-dt * 0.9)
    for (const l of lanternas) {
      l.o.rotation.z = Math.sin(t * 1.1 + l.f) * (0.05 + rajada * 0.12)
      l.o.rotation.x = Math.sin(t * 0.8 + l.f * 2) * 0.03
      l.s.material.opacity = 0.36 + 0.06 * Math.sin(t * 5 + l.f * 3) + 0.04 * Math.sin(t * 13 + l.f)
    }
    ps.forEach((q, i) => {
      q.p.x += (0.35 + 0.3 * Math.sin(t * 0.7 + q.f) + rajada * 3) * dt
      q.p.y -= q.v * (1 - Math.min(0.9, rajada * 0.8)) * dt
      q.p.z += Math.sin(t * 0.9 + q.f * 2) * 0.12 * dt
      if (q.p.y < 0.02 || q.p.x > 8.5) q.p.set(sorte(-9, 7), sorte(4.5, 6.5), sorte(-3, 4.6))
      molde.position.copy(q.p)
      molde.rotation.set(q.r.x + t * 1.7, q.r.y + t * 1.1, q.r.z + Math.sin(t + q.f))
      molde.scale.setScalar(q.p.distanceTo(c.camera.position) < 2 ? 0 : q.k) // none against the lens
      molde.updateMatrix()
      petalas.setMatrixAt(i, molde.matrix)
    })
    petalas.instanceMatrix.needsUpdate = true
  })

  // ---------- the sheet that takes the night's place ----------
  const papel = folha()
  c.cena.add(papel)
  const frente = V(0, 0, 0)
  c.aCada(() => {
    if (!papel.visible) return
    const { camera, cam } = c
    camera.getWorldDirection(frente)
    const longe = cam.olho.distanceTo(cam.alvo) + 1.5
    papel.position.copy(camera.position).addScaledVector(frente, longe)
    papel.quaternion.copy(camera.quaternion)
    papel.scale.setScalar(2 * longe * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * 1.12)
  })
  let escondidos = []
  const noPapel = (sim) => {
    if (sim === papel.visible) return
    papel.visible = sim
    // nothing of the courtyard shows round its edges
    if (sim) {
      escondidos = c.cena.children.filter((o) => o.visible && o !== papel && !o.isLight && !dupla.some((a) => a?.raiz === o))
      escondidos.forEach((o) => (o.visible = false))
    } else escondidos.forEach((o) => (o.visible = true))
    document.body.classList.toggle("j-papel", sim)
  }

  // ---------- the crowd ----------
  // (nobody before the great drum and its Σ)
  const lugares = set.de("varanda").filter((l) => Math.abs(l.x) > 1).sort((a, b) => (a.fila ?? 0) - (b.fila ?? 0) || Math.abs(a.x) - Math.abs(b.x))
  // the drums get their players as soon as there's a few people
  const tambores = set.de("tambor").map((m) => ({ ...m, y: 0.42 })) // on a step behind the drum, which hides it
  const ordem = [...lugares.slice(0, 2), ...tambores, ...lugares.slice(2)]
  const ocupado = new Map()
  let animo = "espera" // espera, tensao, festa
  function animar(a) {
    if (a.lugar.nome === "tambor") a.tocar("em_pe", { vel: 1, transicao: 0.3, exp: animo === "festa" ? "grito" : um(["sorriso", "confiante"]) })
    else if (animo === "tensao") a.tocar(um(["em_pe", "trocar_peso"]), { vel: 0.7, transicao: 0.5, exp: um(["neutro", "confiante", "grito2"]) })
    else if (animo === "festa") a.tocar(um(["vibrar", "alegria", "acenar_alto", "pular_de_alegria", "palmas"]), { vel: sorte(0.9, 1.15), transicao: 0.25, exp: um(["grito", "riso", "sorriso"]) })
    else a.tocar(um(["em_pe", "trocar_peso", "conversar", "palmas"]), { vel: sorte(0.85, 1.1), transicao: 0.4, exp: um(["sorriso", "neutro"]) })
    a.vida = c.relogio.t + sorte(3, 8)
  }
  const todos = (humor, ja = 0.5) => {
    animo = humor
    for (const l of ocupado.keys()) {
      const a = c.gente.get(l)?.ator
      if (a?.lugar) a.vida = c.relogio.t + sorte(0, ja)
    }
  }
  c.aCada((dt, t) => {
    for (const l of ocupado.keys()) {
      const a = c.gente.get(l)?.ator
      if (a?.lugar && t > a.vida) animar(a)
    }
  })
  // the drummers: a stick in each hand, up and down on the beat
  let compasso = 0 // seconds a beat, 0 quiet
  let golpe = -9 // when both hit together
  function tamborileiro(a) {
    const maos = ["L", "R"].map((l) => {
      const m = criarMao(a, l)
      m.fazer("pedra", true)
      const b = set.soltos.baqueta.clone()
      b.visible = true
      c.cena.add(b)
      return { m, b, lado: l === "L" ? -1 : 1 }
    })
    a.baquetas = maos.map((x) => x.b)
    const pulso = V(0, 0, 0)
    const rumo = V(0, 0, 0)
    a.ossos = (dt) => {
      const t = c.relogio.t
      for (const { m, b, lado } of maos) {
        const o = m.ombro()
        let q = 0.35 // how high the stick is
        if (t - golpe < 0.5) q = limitar((t - golpe) / 0.3) * 0.8
        else if (golpe > t) q = 1
        else if (compasso) {
          const f = ((t / compasso + (lado > 0 ? 0.5 : 0)) % 1 + 1) % 1
          q = f < 0.12 ? f * 2 : f < 0.75 ? 0.24 + (f - 0.12) * 1.2 : 1 - (f - 0.75) * 4
        }
        const e = m.estado
        e.peso = 1
        e.escala = 1.15
        e.frente.set(-lado * 0.25, -0.35 + q * 0.9, 1).normalize()
        const alc = m.alcance()
        e.alvo.set(o.x + lado * alc * 0.18, o.y - alc * (0.62 - q * 0.75), o.z + alc * (0.68 - q * 0.12))
        m.aplicar(dt)
        m.mao.updateWorldMatrix(true, false)
        m.mao.getWorldPosition(pulso)
        rumo.set(-lado * 0.35, -0.75 + q * 1.5, 1).normalize()
        b.position.copy(pulso).addScaledVector(e.frente, 0.07)
        b.quaternion.setFromUnitVectors(ACIMA, rumo)
      }
    }
  }
  const ACIMA = V(0, 1, 0)
  set.soltos.baqueta.visible = false
  function despedir(l) {
    c.gente.get(l)?.ator?.baquetas?.forEach((b) => b.removeFromParent())
    c.sair(l)
  }
  async function chegar(login) {
    const livre = ordem.find((l) => ![...ocupado.values()].includes(l))
    if (!livre || ocupado.size >= MAX_PLATEIA) return
    ocupado.set(login, livre)
    const a = await c.pessoa(login)
    if (!a || !ocupado.has(login)) return void ocupado.delete(login)
    a.lugar = livre
    a.pos.set(livre.x, livre.y, livre.z)
    a.giro = livre.nome === "tambor" ? 0 : -livre.x * 0.08
    if (livre.nome === "tambor") tamborileiro(a)
    else c.semSombra(a)
    a.olha(V(0, 1, Z))
    a.raiz.visible = true
    animar(a)
  }
  function gente(lista) {
    const quer = new Set(lista.filter((l) => !nomes.includes(l)))
    for (const l of [...ocupado.keys()])
      if (!quer.has(l)) {
        ocupado.delete(l)
        if (!nomes.includes(l)) despedir(l)
      }
    for (const l of quer) if (!ocupado.has(l) && !c.gente.has(l)) chegar(l)
  }

  // ---------- the two ----------
  const dupla = [null, null]
  async function escalar(quem) {
    if (nomes.join() === quem.join()) return
    const antes = nomes
    nomes = [...quem]
    // whoever goes in or out changes clothes: they're built again
    for (const l of new Set([...antes, ...quem]))
      if (antes.indexOf(l) !== quem.indexOf(l)) {
        ocupado.delete(l)
        despedir(l)
      }
    antes.forEach((l, k) => quem[k] !== l && (dupla[k] = null))
    gente(sala.estado.gente)
    await Promise.all(
      quem.map(async (l, k) => {
        const a = await c.pessoa(l)
        if (!a || nomes[k] !== l) return
        a.lugar = null
        a.rente = true
        a.mao = criarMao(a, k ? "L" : "R")
        a.br = { peso: 0, estica: 0.4, sobe: 0, avanca: 0, perto: 0, escala: 1 }
        a.ossos = (dt) => {
          const { estado } = a.mao
          const o = a.mao.ombro()
          const alc = a.mao.alcance()
          const d = -s_(k)
          estado.peso = a.br.peso
          estado.escala = 1 + (a.br.escala - 1) * a.br.peso
          estado.frente.set(d, 0.1 + a.br.sobe * 0.5, 0).normalize()
          // where the shoulder is from the feet, whatever the clip does with it
          a.desvio += (o.x - a.pos.x - a.desvio) * Math.min(1, dt * 6)
          a.yMao = o.y
          // out, both fists meet at the same height, `VAO` from the middle
          const e = a.br.estica
          const y = o.y + (alturaDaMao() - o.y) * e
          estado.alvo.set(o.x + d * alc * 0.3 + (s_(k) * VAO + d * a.br.avanca - o.x - d * alc * 0.3) * e, y - alc * 0.05 + a.br.sobe * alc * 0.75, Z + (o.z + 0.04 - Z) * (1 - e * 0.6) + a.br.perto)
          a.mao.aplicar(dt)
        }
        a.raiz.visible = true
        a.giro = -s_(k) * (Math.PI / 2 - ABERTO)
        a.desvio = 0
        dupla[k] = a
        aoLugar(a, k)
        c.anima(0.6, (q) => (a.pos.y = CHAO + (1 - q) * 1.5), { suave: "quica", fica: true })
      }),
    )
  }
  /** Each at arm's length: the wrists, arms out, stop `VAO` from the middle whatever their size. */
  function aoLugar(a, k) {
    a.x0 = a.mao.alcance() * 0.88 + VAO + Math.max(-0.4, Math.min(0.4, -s_(k) * a.desvio))
    a.pos.set(s_(k) * a.x0, CHAO, Z)
    a.giro = -s_(k) * (Math.PI / 2 - ABERTO)
    a.olha(V(-s_(k) * 0.35, 1, Z + 1.5)) // at the other, but three quarters to us
    Object.assign(a.br, { peso: 0, estica: 0.4, sobe: 0, avanca: 0, perto: 0, escala: 1 })
    a.mao.fazer("solta", true)
    a.pronto = false
    a.tocar(um(["em_pe", "trocar_peso"]), { transicao: 0.3, exp: "confiante" })
  }
  /** Picked: the fist comes up and stays. */
  function punho(a) {
    if (a.pronto) return
    a.pronto = true
    a.mao.fazer("pedra")
    a.tocar("em_pe", { transicao: 0.25, exp: "confiante" })
    const de = { ...a.br }
    c.anima(0.42, (q) => {
      a.br.peso = de.peso + (1 - de.peso) * limitar(q)
      a.br.estica = 0.12 * q + de.estica * (1 - q)
      a.br.sobe = 0.05 * q
      a.br.escala = 1 + 0.3 * q
    }, { suave: "mola" })
  }
  const alturaDaMao = () => dupla.reduce((s, a) => s + (a?.yMao ?? 1), 0) / 2

  // ---------- the page ----------
  const tela = el("canvas", "j-tinta")
  tela.width = 1920
  tela.height = 1080
  const pena = tela.getContext("2d")
  const clarao = el("div", "j-clarao")
  hud.append(tela, clarao)
  const placas = criarPlacas(hud)
  const relogio = el("div", "j-relogio")
  const arco = el("canvas")
  arco.width = arco.height = 260
  const seg = el("b", "", "")
  relogio.append(arco, seg)
  const estados = [0, 1].map((k) => el("div", `j-estado cortado lado${k}`))
  const jogadas = [0, 1].map((k) => el("div", `j-jogada cortado lado${k}`))
  hud.append(relogio, ...estados, ...jogadas)
  const convidar = criarConvite(hud)
  const gritar = criarGrito(hud)
  const NS = "http://www.w3.org/2000/svg"
  function icone(j) {
    const s = document.createElementNS(NS, "svg")
    s.setAttribute("viewBox", MAOS[j].viewBox)
    const p = document.createElementNS(NS, "path")
    p.setAttribute("d", MAOS[j].d)
    p.setAttribute("fill-rule", "evenodd")
    s.append(p)
    return s
  }
  // strokes on their way: { pinta, de, dur }
  let tracos = []
  let sujo = false
  c.aCada(() => {
    if (!tracos.length && !sujo) return
    pena.clearRect(0, 0, 1920, 1080)
    sujo = false
    const t = c.relogio.t
    for (const x of tracos) {
      const k = limitar((t - x.de) / x.dur)
      if (k > 0) x.pinta(pena, 1 - (1 - k) ** 2)
    }
  })
  const riscar = (pinta, dur = 0.3, atraso = 0) => tracos.push({ pinta, de: c.relogio.t + atraso, dur })
  const enxugar = () => {
    tracos = []
    sujo = true
  }
  const roda = anel(130, 130, 84, { cor: "#f3efe4", semente: 5 })
  const pArco = arco.getContext("2d")
  let fim = 0
  let ultimo = 0
  c.aCada(() => {
    if (!fim) return
    const falta = Math.max(0, fim - performance.now())
    pArco.clearRect(0, 0, 260, 260)
    roda(pArco, limitar(falta / total))
    const n = Math.ceil(falta / 1000)
    if (n === ultimo) return
    ultimo = n
    seg.textContent = n
    relogio.classList.toggle("pouco", n <= 3)
  })
  let total = 1
  function limpar() {
    noPapel(false)
    enxugar()
    convidar(null)
    gritar("")
    fim = 0
    mostrar(relogio, false)
    ;[...estados, ...jogadas].forEach((e) => mostrar(e, false))
    placas.mostrar(false)
    placas.frente(-1)
    c.relogio.ritmo = 1
    c.segue(null)
  }

  // ---------- the shots ----------
  const LARGA = [[0, 1.45, 6.9], [0, 1.2, 0], 34]
  const CONVITE = [[-1.0, 1.5, 6.4], [-1.0, 1.42, 0], 33]
  const FRENTE = [[0, 1.2, 4.75], [0, 1.06, Z], 32]
  const rosto = (k) => {
    const a = dupla[k]
    const y = CHAO + (a?.altura ?? 1.7) * 0.78
    const x = s_(k) * (a?.x0 ?? 0.9)
    return [[x * 0.72, y - 0.2, Z + 2.15], [x * 1.02, y + 0.06, Z], 28]
  }
  const perto = () => {
    const y = alturaDaMao()
    return [[0, y + 0.02, Z + 2.4], [0, y - 0.01, Z], 22.5]
  }

  // ---------- the phases ----------
  let jogo = null
  let fecho = 0
  let empates = 0
  const vivo = (j) => jogo?.id === j.id && jogo.rodada === j.rodada
  const osDois = async (j) => {
    while (vivo(j) && !(dupla[0] && dupla[1])) await c.espera(0.15)
  }
  const FASES = {
    chamada(j) {
      limpar()
      empates = 0
      todos("espera")
      compasso = 60 / 112
      escalar(j.lutadores)
      dupla.forEach((a, k) => a && aoLugar(a, k))
      convidar("Pedra, papel e tesoura! Entra pra jogar")
      placas.por(j.lutadores, j.pontos, j.ate)
      placas.chamar(j.prontos)
      placas.mostrar(true)
      c.corte([-4.2, 3.0, 9.2], [-1.0, 2.2, -1], 34)
      c.desliza(...CONVITE, 4.5)
      templo?.tema(0.5)
    },
    async escolha(j) {
      limpar()
      todos("tensao")
      compasso = 0
      escalar(j.lutadores)
      dupla.forEach((a, k) => a && aoLugar(a, k))
      placas.por(j.lutadores, j.pontos, j.ate)
      placas.mostrar(true)
      total = Math.max(1000, j.fecha - performance.now())
      fim = j.fecha
      ultimo = -1
      mostrar(relogio, true)
      estados.forEach((e) => mostrar(e, true))
      conferir(j, true)
      templo?.pensa(total / 1000)
      gritar(j.rodada > 1 ? (empates ? "De novo!" : `Rodada ${j.rodada}`) : "Escolham!", "letreiro", 1500)
      clearTimeout(fecho)
      fecho = setTimeout(() => sala.acao("fechar"), total + 700)
      // from one face to the other, then the two
      c.corte(...LARGA)
      c.desliza(...FRENTE, 1.3)
      await c.espera(1.7)
      await osDois(j)
      for (let i = 0; ; i++) {
        const k = i % 2
        const [o, al, f] = rosto(k)
        c.corte(o, al, f)
        c.desliza([o[0] - s_(k) * 0.12, o[1], o[2] - 0.25], al, f, 2.4, "linear")
        await c.espera(2.2)
        if (k) {
          c.corte(...FRENTE)
          c.desliza([0, 1.2, 4.4], FRENTE[1], 32, 3, "linear")
          await c.espera(2.6)
        }
      }
    },
    async revelada(j) {
      clearTimeout(fecho)
      limpar()
      templo?.silencio()
      todos("tensao", 0.1)
      escalar(j.lutadores)
      const { escolhas, vencedor: v, sorteadas } = j.resultado
      placas.por(j.lutadores, j.pontos.map((p, k) => p - (v === k ? 1 : 0)), j.ate)
      await osDois(j)
      compasso = 0
      c.corte([0, 1.2, 4.4], FRENTE[1], 32)
      for (const [k, a] of dupla.entries()) {
        a.pos.set(s_(k) * a.x0, CHAO, Z)
        a.giro = -s_(k) * (Math.PI / 2 - ABERTO)
        a.pronto = false
        punho(a)
      }
      await c.espera(0.5)
      // a tie before makes this one faster
      await batidas(Math.max(0.36, 0.66 - 0.13 * empates), escolhas)
      await c.espera(0.55)
      if (v === null) await empate()
      else await vence(v, escolhas)
      empates = v === null ? empates + 1 : 0
      placas.por(j.lutadores, j.pontos, j.ate)
      placas.frente(v ?? -1)
      placas.mostrar(true)
      jogadas.forEach((e, k) => {
        e.replaceChildren(icone(escolhas[k]), ...(sorteadas[k] ? [el("p", "", "Não escolheu: sorteio")] : []))
        e.classList.toggle("ganhou", v === k)
        mostrar(e, true)
      })
      await c.espera((v === null ? 1.0 : 2.3) + atraso)
      sala.acao("mostrar")
    },
    async placar() {
      await c.espera(empates ? 0.5 : 1.1)
      sala.acao("comecar")
    },
    async fim(j) {
      limpar()
      escalar(j.lutadores)
      placas.por(j.lutadores, j.pontos, j.ate)
      await osDois(j)
      const v = j.pontos[0] > j.pontos[1] ? 0 : 1
      const a = dupla[v]
      const o = dupla[1 - v]
      dupla.forEach((x, k) => aoLugar(x, k))
      placas.frente(v)
      placas.mostrar(true)
      compasso = 60 / 124
      a.pos.set(s_(v) * 0.75, CHAO, Z + 0.55)
      a.giro = s_(v) * 0.12
      a.olha(null)
      o.pos.set(-s_(v) * 1.2, CHAO, Z - 0.1)
      o.giro = -s_(v) * 0.45
      o.olha(null)
      rajada = 1.6
      c.corte([s_(v) * 0.5, 0.75, 4.7], [s_(v) * 0.5, 1.1, 0], 35)
      c.desliza([s_(v) * 0.05, 1.3, 6.3], [s_(v) * 0.05, 1.25, 0], 35, 3.5)
      gritar(`${j.lutadores[v]} ganhou!`, "letreiro", 5000)
      templo?.vitoria()
      som?.delirio(8, 0.5)
      todos("festa", 0.4)
      c.espera(5.2).then(() => foto?.({ gente: [{ a, login: j.lutadores[v], lugar: 1 }, { a: o, login: j.lutadores[1 - v], lugar: 2 }] }))
      a.tocar("pular_de_alegria", { uma: true, exp: "grito", depois: () => a.tocar("vibrar", { exp: "riso" }) })
      o.tocar("triste", { exp: "triste" })
      c.espera(3.4).then(() => {
        a.tocar("reverencia", { uma: true, exp: "sorriso", depois: () => a.tocar("vibrar", { exp: "riso" }) })
        o.tocar("reverencia", { uma: true, exp: "sorriso", depois: () => o.tocar("palmas", { exp: "sorriso" }) })
      })
      for (let i = 0; i < 3; i++) c.espera(0.3 + i * 1.3).then(() => c.confete({ x: 0, y: 4.4, z: Z, w: 6, d: 2, n: 100, cores: ["#ffb7d0", "#f3efe4", "#ffc94d", "#e2483d"] }))
      clearTimeout(fecho)
      fecho = setTimeout(() => sala.acao("encerrar"), 14000)
    },
  }

  /** Who has picked, on the plates and on the two. */
  function conferir(j, comeco = false) {
    j.prontos?.forEach((sim, k) => {
      const e = estados[k]
      const antes = e.classList.contains("pronto")
      e.textContent = sim ? "Escolheu" : "Escolhendo…"
      e.classList.toggle("pronto", sim)
      if (!sim) return
      if (dupla[k]) punho(dupla[k])
      if (!antes && !comeco) templo?.pronto(k)
    })
  }

  /** Jo, ken, pô: the fists up between the beats and down on them; on the last one, the sheet and what each one has. */
  async function batidas(passo, escolhas) {
    const [olhoF] = FRENTE
    for (let i = 0; i < 3; i++) {
      const de = dupla.map((a) => ({ ...a.br }))
      golpe = c.relogio.t + passo
      await c.anima(passo * 0.62, (q) => dupla.forEach((a, k) => {
        a.br.sobe = de[k].sobe + (0.62 - de[k].sobe) * q
        a.br.estica = de[k].estica + (0.3 - de[k].estica) * q
        a.br.escala = de[k].escala + (1.5 - de[k].escala) * q
      }), { suave: "suave" })
      const alto = dupla.map((a) => ({ ...a.br }))
      await c.anima(passo * 0.24, (_, q) => dupla.forEach((a, k) => {
        const w = q * q
        a.br.sobe = alto[k].sobe * (1 - w)
        a.br.estica = alto[k].estica + ((i === 2 ? 1 : 0.62) - alto[k].estica) * w
      }), { suave: "linear" })
      templo?.batida(i)
      gritar(SILABAS[i], `silaba s${i}`, i === 2 ? 620 : passo * 900)
      if (i < 2) {
        c.corte([0, 1.2, olhoF[2] - 0.75 - i * 0.65], [0, 1.03 + 0.03 * i, Z], 32)
        c.treme(0.7)
        await c.espera(passo * 0.14)
      }
    }
    // the night's gone
    dupla.forEach((a, k) => {
      // the cut hides the step that puts each exactly at arm's length
      a.x0 = a.mao.alcance() * 0.88 + VAO - s_(k) * a.desvio
      a.pos.x = s_(k) * a.x0
      a.mao.fazer(escolhas[k], true)
      Object.assign(a.br, { peso: 1, sobe: 0, estica: 1, escala: 2.35 })
      a.cara("grito2")
    })
    noPapel(true)
    c.corte(...perto())
    c.treme(1.6)
    clarao.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-out" })
    const p = perto()
    c.desliza([0, p[0][1], p[0][2] - 0.22], p[1], p[2], 2.4, "linear")
  }
  const naTela = (a) => c.naTela(a.mao.mao.getWorldPosition(V(0, 0, 0)))

  async function empate() {
    templo?.empate()
    som?.oh(0.6)
    dupla.forEach((a) => a.cara("grito2"))
    const meio = c.naTela(V(0, alturaDaMao(), Z))
    riscar(traco([[meio.x - 60, meio.y - 390], [meio.x + 14, meio.y - 60], [meio.x - 22, meio.y + 380]], 74, { semente: 11 }), 0.28)
    gritar("Empate!", "letreiro", 1500)
    await c.espera(1.25)
    recuar()
    c.corte(...FRENTE)
    dupla.forEach((a) => a.tocar("rir", { uma: true, exp: "riso", transicao: 0.15, depois: () => a.tocar("em_pe", { exp: "confiante" }) }))
    await c.espera(0.3)
  }
  function recuar() {
    noPapel(false)
    enxugar()
    dupla.forEach((a) => {
      const de = { ...a.br }
      a.mao.fazer("solta")
      c.anima(0.35, (q) => {
        a.br.peso = de.peso * (1 - q)
        a.br.avanca = de.avanca * (1 - q)
        a.br.perto = de.perto * (1 - q)
      })
    })
  }

  /** What won, in ink: paper wraps, scissors cut, rock breaks. */
  async function vence(v, escolhas) {
    const a = dupla[v]
    const o = dupla[1 - v]
    const d = -s_(v)
    const j = escolhas[v]
    const alvo = naTela(o)
    // the hand's middle, past the wrist
    alvo.x += s_(v) * 105
    // the winner's hand goes to the other's, the whole body behind it
    const indo = { papel: 0.4, tesoura: 0.2, pedra: 0.3 }[j]
    const x = a.pos.x
    c.anima(j === "pedra" ? 0.12 : 0.26, (q) => {
      a.br.avanca = indo * q
      a.br.perto = (j === "papel" ? 0.13 : 0) * q
      a.pos.x = x + d * indo * q
    }, { suave: "suave", atraso: j === "pedra" ? 0.12 : 0 })
    if (j === "papel") {
      templo?.papel()
      templo?.pincel(0.7, 0.35)
      // round and round the fist, until it's a parcel
      // the open hand closes over the fist, and one ring round the two
      c.espera(0.2).then(() => a.mao.fazer("solta"))
      riscar(anel(alvo.x - d * 10, alvo.y - 10, 245, { semente: 21 }), 0.45, 0.12)
      await c.espera(0.6)
    } else if (j === "tesoura") {
      templo?.tesoura()
      const corte = (dx, dy, l, s, atraso) => riscar(traco([[alvo.x - d * l, alvo.y - dy], [alvo.x + dx, alvo.y], [alvo.x + d * l, alvo.y + dy]], 58, { semente: s, ponta: 0.3 }), 0.12, atraso)
      corte(10, 250, 330, 31, 0.06)
      corte(-10, -250, 330, 32, 0.24)
      c.espera(0.46).then(() => templo?.pincel(0.2, 0.3))
      await c.espera(0.3)
      c.treme(1)
    } else {
      await c.espera(0.22)
      templo?.pedra()
      c.treme(2)
      const p = { x: alvo.x - s_(v) * 60, y: alvo.y }
      riscar(respingo(p.x, p.y, 330, { semente: 41 }), 0.16)
      for (let i = 0; i < 5; i++) {
        const g = -1.1 + i * 0.55 + (d > 0 ? 0 : Math.PI)
        const pts = [[p.x, p.y]]
        for (let n = 1; n < 5; n++) pts.push([p.x + Math.cos(g + sorte(-0.22, 0.22)) * n * 125, p.y + Math.sin(g + sorte(-0.22, 0.22)) * n * 110])
        riscar(traco(pts, 24, { semente: 50 + i, ponta: 0.5 }), 0.16, 0.03)
      }
      await c.espera(0.1)
    }
    som?.oh(0.6)
    a.cara("grito")
    o.cara("triste")
    gritar(FRASES[j], "letreiro", 2100)
    c.anima(0.3, (q) => (o.br.avanca = -0.05 * q), { suave: "sai" })
    await c.espera(1.75)
    // the night again, and how each one took it
    recuar()
    rajada = 1
    const y = CHAO + a.altura * 0.74
    a.giro = s_(v) * 0.22
    a.olha(null)
    c.corte([s_(v) * a.x0 * 0.7, y - 0.2, Z + 2.7], [s_(v) * a.x0 * 0.92, y, Z], 30)
    c.desliza([s_(v) * a.x0 * 0.7, y - 0.14, Z + 2.4], [s_(v) * a.x0 * 0.92, y, Z], 30, 1.5, "linear")
    som?.rugido(3, 0.4)
    todos("festa", 0.3)
    compasso = 0.27
    a.tocar(um(["vibrar", "pular_de_alegria", "alegria"]), { transicao: 0.12, exp: "grito" })
    o.giro = -s_(v) * 0.75
    o.tocar(um(["triste", "emburrado"]), { transicao: 0.2, exp: "triste" })
    await c.espera(1.35)
    c.corte(...FRENTE)
    c.desliza([0, 1.25, 5.1], [0, 1.1, Z], 32, 2.6)
  }

  let visto = ""
  return {
    mudou(j) {
      const agora = `${j.id}/${j.rodada}/${j.fase}`
      jogo = j
      if (agora === visto) {
        if (j.fase === "escolha") conferir(j)
        if (j.fase === "chamada") placas.chamar(j.prontos)
        return
      }
      visto = agora
      c.fase()
      FASES[j.fase]?.(j)
    },
    gente,
    /** The room open with no game: the courtyard and its drums. */
    vazio() {
      visto = ""
      jogo = null
      c.fase()
      clearTimeout(fecho)
      limpar()
      todos("espera")
      compasso = 60 / 112
      escalar([])
      convidar("Entra pra jogar")
      c.corte(...CONVITE)
      templo?.tema(0.4)
    },
    apresentador: () => null,
    descartar() {
      clearTimeout(fecho)
      noPapel(false)
      templo?.fechar()
      som?.pararLaco()
      hud.replaceChildren()
    },
  }
}
