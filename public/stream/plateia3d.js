// A crowd that's people (the Ringue's and the podium's; Luan, 2026-12-25: "a torcida levanta o braço, toda junta, de
// maneira artificial, e fica em uma pose de repouso esquisito"). Nobody here follows a common order: each fan has a
// temperament drawn once (how easily they get up, how late they react, how fast they move, their favourite gestures)
// and lives a small life of their own between the events: they watch, shift, talk to the neighbour, clap a while.
//
//   const plateia = criarPlateia({ cena })
//   plateia.adicionar(pessoa, { x, y, z, giro, sentado, lado, fila })   pessoa: { boneco: criarVivo, quadril, pronto }
//   plateia.assarLonge(render, distantes)   the far seats: pictures of the ones already here, one draw for them all
//   plateia.mudar(f, lugar)               f (what adicionar returned) goes to another place at once
//   plateia.fotografar(render)            the near ones' own pictures taken again, after people came or moved
//   plateia.esvaziar(i)                   the far seat `i` of assarLonge's list left empty (somebody whole takes it)
//   plateia.olharPara(ponto)                what they watch; every head follows in its own time
//   plateia.evento(lado, forca, tipo)       something happened for `lado` ("a", "b", null: everyone); tipo: "bom"
//                                           (theirs did well: the others wince), "festa" (as "bom", nobody winces),
//                                           "palmas", "susto" (hands to the head), "suspense" (still, leaning in)
//   criarPlateia({ aoReagir(pessoa, tipo) })  told when somebody starts to cheer ("festa", "palmas", "punho")
//   plateia.euforia(lado, clipes)           that side on its feet and jumping until told otherwise (null): a title won
//   plateia.longe.material.uniforms.uTinta  the far ones' brightness and tint (a dimmed hall)
//   plateia.atualizar(t, dt, { a, b })      the scene's clock (slow motion and frame-by-frame capture work)
//   plateia.enquadrar(camera, altura)       optional, each frame, once the camera is where it'll draw from (altura: the
//                                           page's height in pixels): only who shows is drawn, and who is small on
//                                           screen (after assarLonge) is their own picture. 44 whole characters were
//                                           2400 of the ring's 2650 draws
import * as THREE from "three"
import { medirAssento } from "./torcedor3d/assento.js"

const V = () => new THREE.Vector3()
const limitar = (x, a, b) => Math.min(b, Math.max(a, x))
const suave = (k) => k * k * (3 - 2 * k)
const angulo = (d) => Math.atan2(Math.sin(d), Math.cos(d))
const sorte = (a, b) => a + Math.random() * (b - a)
const um = (v) => v[Math.floor(Math.random() * v.length)]

// on their feet: [clip, from, to] in seconds of it, the good stretch of each
const FESTAS = ["vibrar", "alegria", "pular_de_alegria", "acenar_alto", "musculos", "rir"]
const PARADOS = ["trocar_peso", "em_pe", "trocar_peso", "chamar_da_grade"]
const UMA_VEZ = new Set(["levantar", "sentar", "pular_de_alegria", "acenar_alto", "acenar", "alegria", "rir", "sentado_pegando"])

// `festas`: how this crowd celebrates on its feet, when not FESTAS
export function criarPlateia({ cena, assento = 0.405, aoReagir = null, escala = 1, festas = FESTAS }) {
  // `escala`: the characters' raiz.scale in the scene; the measures here are for 1 (about a metre tall)
  const E = escala
  assento *= E
  const gente = []
  const foco = V().set(0, 0.9, 0)
  const tmp = V()
  let longe = null
  let fotos = null
  const NADA = new THREE.Matrix4().makeScale(0, 0, 0)
  let quadro = 0

  function tocar(f, nome, { transicao = 0.35, de = 0, ritmo = f.ritmo } = {}) {
    const b = f.p.boneco
    if (!b.tem(nome)) nome = f.sentado ? "sentado_quieto" : "em_pe"
    b.acao(nome, { transicao })
    f.clipe = nome
    f.vel = ritmo
    f.troca = Math.max(0.05, transicao)
    f.t = de
    f.dur = b.duracao(nome) || 1
  }
  /** At rest again, in a clip and at a moment that are only theirs. */
  function sossegar(f) {
    f.estado = "quieto"
    f.maos = null
    if (f.sentado) tocar(f, Math.random() < 0.8 ? "sentado_quieto" : "sentado_falando", { de: sorte(0, 3), ritmo: sorte(0.75, 1.05), transicao: 0.5 })
    else tocar(f, um(PARADOS), { de: sorte(0, 4), ritmo: sorte(0.8, 1.05), transicao: 0.5 })
    f.ate = f.agora + sorte(4, 13)
  }
  /** Some small thing to do, on nobody's cue. */
  function passatempo(f) {
    const d = Math.random()
    if (d < 0.3) {
      // a word with whoever is beside
      f.vizinho = Math.random() < 0.5 ? -1 : 1
      f.conversa = f.agora + sorte(1.6, 4)
      if (f.sentado) tocar(f, "sentado_falando", { de: sorte(0, 2), ritmo: sorte(0.8, 1), transicao: 0.5 })
      f.ate = f.conversa + 0.4
    } else if (d < 0.45) palmas(f, sorte(1.5, 3.5), 0.6)
    else sossegar(f)
  }
  function palmas(f, dur, forca) {
    f.estado = "palmas"
    f.maos = { tipo: "palmas", desde: f.agora, ate: f.agora + dur, freq: sorte(2.1, 3.4), alto: sorte(-0.13, -0.02) + forca * 0.05, amp: sorte(0.05, 0.085), fase: sorte(0, 6) }
    f.ate = f.maos.ate + 0.2
    if (forca > 0.6) aoReagir?.(f.p, "palmas")
  }
  function festejar(f, forca) {
    if (f.sentado) {
      // a seated one gets up only for something big, and only some of them; the rest clap or shake their fists
      if (forca * f.calor > sorte(0.25, 0.9)) {
        f.estado = "levantando"
        f.empe = true
        f.maos = null
        tocar(f, "levantar", { ritmo: sorte(1.3, 1.9), transicao: 0.25 })
        f.ate = f.agora + f.dur / f.vel
        f.festa = forca
      } else if (Math.random() < 0.6) palmas(f, sorte(1.2, 3.2), forca)
      else {
        f.estado = "punho"
        f.maos = { tipo: "punho", mao: Math.random() < 0.6 ? "R" : "L", desde: f.agora, ate: f.agora + sorte(0.9, 2), freq: sorte(1.6, 2.6), fase: sorte(0, 6) }
        f.ate = f.maos.ate
        aoReagir?.(f.p, "punho")
      }
    } else if (Math.random() < 0.3) palmas(f, sorte(1.5, 3), forca)
    else pularDe(f, forca)
  }
  function pularDe(f, forca) {
    f.estado = "festa"
    f.maos = null
    const nome = f.euforia ? um(f.euforia.length > 1 ? f.euforia.filter((c) => c !== f.clipe) : f.euforia) : Math.random() < 0.55 ? f.preferido : um(festas)
    tocar(f, nome, { de: UMA_VEZ.has(nome) ? 0 : sorte(0, 1.5), ritmo: f.ritmo * sorte(0.95, 1.2), transicao: 0.3 })
    f.ate = f.agora + (UMA_VEZ.has(nome) ? Math.min(f.dur / f.vel, 2 + forca * 2) : sorte(1.4, 2.4) + forca * 1.5)
    aoReagir?.(f.p, "festa")
  }
  function lamentar(f, forca) {
    if (Math.random() > 0.35 + forca * 0.4) return
    f.estado = "lamento"
    f.maos = Math.random() < 0.55 ? { tipo: "cabeca", desde: f.agora, ate: f.agora + sorte(1.2, 2.6), fase: 0 } : null
    f.triste = f.agora + sorte(1.5, 3.5)
    f.ate = f.triste
  }

  function decidir(f) {
    if (f.euforia) {
      f.reacao = null
      if (f.agora < f.ate) return
      if (!f.sentado || f.empe) return pularDe(f, 1)
      f.estado = "levantando"
      f.empe = true
      f.maos = null
      f.festa = 1
      tocar(f, "levantar", { ritmo: sorte(1.4, 2), transicao: 0.25 })
      f.ate = f.agora + f.dur / f.vel
      return
    }
    if (f.reacao && f.agora >= f.reacao.em) {
      const r = f.reacao
      f.reacao = null
      if (["levantando", "sentando"].includes(f.estado)) return
      if (r.tipo === "palmas") palmas(f, sorte(1.8, 4.5), r.forca)
      else if (r.tipo === "suspense") {
        // whatever they were at stops; they lean in and watch
        if (f.sentado && f.empe) return
        sossegar(f)
        f.preso = f.agora + sorte(2, 4)
        f.ate = f.preso + sorte(0.5, 3)
      } else r.bom ? festejar(f, r.forca) : lamentar(f, r.forca)
      return
    }
    if (f.agora < f.ate) return
    switch (f.estado) {
      case "levantando":
        pularDe(f, f.festa)
        break
      case "festa":
      case "palmas":
      case "punho":
      case "lamento":
        // still hot: again, in some other way
        if (f.festa > 0.8 && Math.random() < 0.45) {
          f.festa *= 0.55
          if (!f.sentado || f.empe) return pularDe(f, f.festa)
          return palmas(f, sorte(1, 2.5), f.festa)
        }
        if (f.sentado && f.empe) {
          f.estado = "sentando"
          f.maos = null
          tocar(f, "sentar", { ritmo: sorte(1, 1.4), transicao: 0.35 })
          f.ate = f.agora + f.dur / f.vel
          break
        }
        sossegar(f)
        break
      case "sentando":
        f.empe = false
        sossegar(f)
        break
      default:
        passatempo(f)
    }
  }

  function mexer(f, dt, animo) {
    const b = f.p.boneco
    const r = b.raiz
    f.agora += dt
    decidir(f)
    f.t += dt * f.vel
    const umaVez = UMA_VEZ.has(f.clipe) || f.clipe === "levantar" || f.clipe === "sentar"
    const t = umaVez ? Math.min(f.t, f.dur - 0.002) : f.t % f.dur
    if (!f.viva) return
    // where the hips are asked to be: on the seat, or on the feet in front of it; from one to the other as
    // the clips blend (a seated clip is placed by its hips, one on the feet, getting up and sitting down included, by
    // the floor)
    const alvo = f.clipe.startsWith("sentado") ? 0 : 1
    f.pe += limitar(alvo - f.pe, -dt / f.troca, dt / f.troca)
    const k = suave(f.pe)
    const L = f.lugar
    const adiante = f.sentado ? f.curva.levantar.recuo * k : 0
    const ySentado = L.y + 0.05 * E
    let yEmPe = (f.sentado ? L.y - assento : L.y) + f.p.quadril
    const curva = f.sentado && f.curva[f.clipe]
    if (curva) yEmPe = ySentado - curva.baixo + (yEmPe - ySentado + curva.baixo) * curva.subida(t)
    // whoever never sits: this body's feet on the floor in every clip (vivo.js's chao)
    if (!f.sentado) {
      f.chao += ((b.chao?.(f.clipe) ?? 0) * E - f.chao) * (1 - Math.exp(-dt * 9))
      yEmPe -= f.chao
    }
    r.position.set(L.x + Math.sin(L.giro) * adiante, f.sentado ? ySentado + (yEmPe - ySentado) * k : yEmPe, L.z + Math.cos(L.giro) * adiante)
    // the head: late, a little off, and sometimes to the neighbour
    tmp.copy(foco)
    let rel = angulo(Math.atan2(tmp.x - r.position.x, tmp.z - r.position.z) - r.rotation.y)
    if (f.conversa > f.agora) rel = f.vizinho * 0.85
    f.olhar += (limitar(rel + f.desvio, -1.05, 1.05) - f.olhar) * (1 - Math.exp(-dt * f.atencao))
    const corpo = f.sentado ? 0 : limitar(rel, -0.5, 0.5) * 0.5
    f.corpo += (corpo - f.corpo) * (1 - Math.exp(-dt * 1.2))
    r.rotation.y = L.giro + f.corpo
    b.olhar(f.olhar - f.corpo, f.triste > f.agora ? 0.16 : -0.04)
    f.inclina += ((f.preso > f.agora ? 0.16 : 0) - f.inclina) * (1 - Math.exp(-dt * 2.5))
    b.curvar(f.inclina)
    maosDe(f, r)
    b.atualizar(t)
    const lado = L.lado ? animo[L.lado] : Math.max(animo.a, animo.b) * 0.7
    b.emocao(f.triste > f.agora ? "triste" : ["festa", "levantando", "punho"].includes(f.estado) ? (f.gritou ? "grito" : "feliz") : lado > 0.35 + f.frieza || f.estado === "palmas" || f.conversa > f.agora || f.frieza < 0.09 ? "sorriso" : "neutro")
  }
  function maosDe(f, r) {
    const b = f.p.boneco
    const m = f.maos
    if (!m) return b.alcancar({})
    const cab = b.osso("cabeca", tmp)
    if (!cab) return
    // eased in and out, from the clip's own arms
    const peso = Math.min(1, (f.agora - m.desde) / 0.3, Math.max(0, (m.ate - f.agora) / 0.3))
    if (peso <= 0.02) return b.alcancar({})
    const g = r.rotation.y
    const lado = V().set(Math.cos(g), 0, -Math.sin(g))
    const diante = V().set(Math.sin(g), 0, Math.cos(g))
    const em = (S, x, y, z) => {
      const p = cab.clone().addScaledVector(lado, (S === "L" ? 1 : -1) * x * E).addScaledVector(diante, z * E)
      p.y += y * E
      // from the hand's rest near the lap, so it doesn't jump
      const casa = cab.clone().addScaledVector(lado, (S === "L" ? 1 : -1) * 0.12 * E).addScaledVector(diante, 0.14 * E)
      casa.y -= 0.32 * E
      return casa.lerp(p, suave(peso))
    }
    if (m.tipo === "palmas") {
      const x = 0.022 + m.amp * Math.pow(Math.abs(Math.sin(f.agora * m.freq * Math.PI + m.fase)), 0.7)
      b.alcancar({ L: em("L", x, -0.2 + m.alto * 0.6, 0.23), R: em("R", x, -0.2 + m.alto * 0.6, 0.23) })
    } else if (m.tipo === "punho") {
      const y = 0.1 + 0.09 * Math.sin(f.agora * m.freq * Math.PI * 2 + m.fase)
      b.alcancar({ [m.mao]: em(m.mao, 0.25, y, 0.08) })
    } else b.alcancar({ L: em("L", 0.2, 0.05, 0.05), R: em("R", 0.2, 0.05, 0.05) })
  }

  // ---------- the far seats ----------
  // Pictures of the fans already in the scene, from three sides and in five poses, on one texture; every far seat is a
  // card that turns to the camera and picks its own picture and moment in the shader.
  const POSES = [["sentado_quieto", 0.6], ["sentado_falando", 1.3], ["vibrar", 0.9], ["alegria", 1.4], ["vibrar", 2.1]]
  const GIROS = [-0.8, 0, 0.8]
  const CW = 144
  const CH = 208
  function assarLonge(render, lugares, { luz = { a: "#ff9a94", b: "#94a8ff", n: "#a9b4e6" }, brilho = 0.62, luzPerto = 0.8, quantos = 48, emPe = false, perto = true, traco = false } = {}) {
    // `quantos` different people in the pictures; `emPe`: a stand where nobody sits; `perto`: pictures of the near ones
    // too, for when they're small; `traco`: for a page that draws with personagem.js's criarDesenho, the ink round them
    const prontos = gente.filter((f) => f.p.pronto && f.p.boneco.tem("vibrar"))
    if (!prontos.length || lugares?.length === 0) return null
    const por = { a: prontos.filter((f) => f.lugar.lado === "a"), b: prontos.filter((f) => f.lugar.lado === "b"), n: prontos.filter((f) => !f.lugar.lado) }
    const poses = emPe ? [["trocar_peso", 0.6], ["trocar_peso", 2.6], ...POSES.slice(2)] : POSES
    const quem = prontos.slice(0, quantos)
    const estudio = new THREE.Scene()
    estudio.add(new THREE.HemisphereLight("#ffffff", "#6a6480", 1.7))
    const sol = new THREE.DirectionalLight("#fff3e0", 1.4)
    sol.position.set(1, 4, 4)
    estudio.add(sol)
    const alto = 1.24 * E
    const cam = new THREE.OrthographicCamera((-alto * CW) / CH / 2, (alto * CW) / CH / 2, alto, 0, 0.1, 20)
    cam.position.set(0, 0, 10)
    const cols = quem.length
    const rows = poses.length * GIROS.length
    // each person on a smooth little sheet of their own, copied into the big one: the big one with samples of its own
    // would hold half a gigabyte of the GPU
    const folha = new THREE.WebGLRenderTarget(CW, rows * CH, { samples: 4, colorSpace: THREE.NoColorSpace })
    const copia = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: folha.texture } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor = texture2D(t, u); }", depthTest: false, depthWrite: false, blending: THREE.NoBlending }))
    copia.frustumCulled = false
    const rt = new THREE.WebGLRenderTarget(cols * CW, rows * CH, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.NoColorSpace })
    const antes = { alvo: render.getRenderTarget(), limpa: render.autoClear, cor: render.getClearColor(new THREE.Color()), alfa: render.getClearAlpha(), sombra: render.shadowMap.enabled, tom: render.toneMapping }
    render.shadowMap.enabled = false
    render.toneMapping = THREE.NoToneMapping
    render.setClearColor("#000000", 0)
    render.autoClear = false
    folha.scissorTest = true
    rt.scissorTest = true
    quem.forEach((f, c) => {
      const b = f.p.boneco
      estudio.add(b.raiz)
      folha.viewport.set(0, 0, CW, rows * CH)
      folha.scissor.copy(folha.viewport)
      render.setRenderTarget(folha)
      render.clear()
      poses.forEach(([clipe, t], i) => {
        const senta = clipe.startsWith("sentado")
        b.alcancar({})
        b.olhar(0, 0)
        b.emocao(senta ? "neutro" : "feliz")
        if (emPe) b.chao?.(clipe)
        b.acao(b.tem(clipe) ? clipe : "em_pe", { transicao: 0 })
        GIROS.forEach((g, j) => {
          b.raiz.position.set(0, senta ? assento + 0.05 * E : f.p.quadril - (emPe ? (b.chao?.(clipe) ?? 0) * E : 0), 0)
          b.raiz.rotation.y = g
          b.atualizar(t, { pronta: true })
          folha.viewport.set(0, (i * GIROS.length + j) * CH, CW, CH)
          folha.scissor.copy(folha.viewport)
          render.setRenderTarget(folha)
          render.render(estudio, cam)
        })
      })
      rt.viewport.set(c * CW, 0, CW, rows * CH)
      rt.scissor.copy(rt.viewport)
      render.setRenderTarget(rt)
      render.render(copia, cam)
      cena.add(b.raiz)
      sossegar(f)
    })
    folha.dispose()
    render.setRenderTarget(antes.alvo)
    render.autoClear = antes.limpa
    render.setClearColor(antes.cor, antes.alfa)
    render.shadowMap.enabled = antes.sombra
    render.toneMapping = antes.tom
    const cartoes = (lugares) => {
      const geo = new THREE.PlaneGeometry((alto * CW) / CH, alto).translate(0, alto / 2, 0)
      const n = lugares.length
      const at = { aQuem: new Float32Array(n), aFase: new Float32Array(n), aGiro: new Float32Array(n), aLado: new Float32Array(n), aCalor: new Float32Array(n), aLuz: new Float32Array(n * 3) }
      const malha = new THREE.InstancedMesh(geo, null, n)
      const cor = new THREE.Color()
      const ultimo = {}
      lugares.forEach((l, i) => {
        const s = l.lado ?? "n"
        const lista = por[s].length ? por[s] : prontos
        let q = l.quem ?? quem.indexOf(um(lista))
        // never the same person twice in a row
        for (let r = 0; r < 6 && l.quem === undefined && (q < 0 || q === ultimo[s]); r++) q = quem.indexOf(um(lista))
        if (q < 0) q = Math.floor(Math.random() * quem.length)
        ultimo[s] = q
        at.aQuem[i] = q
        at.aFase[i] = Math.random() * 100
        at.aGiro[i] = l.giro
        at.aLado[i] = s === "a" ? 0 : s === "b" ? 1 : 2
        at.aCalor[i] = Math.random()
        if (l.quem === undefined) cor.set(luz[s]).multiplyScalar(brilho * sorte(0.75, 1.1))
        else cor.set("#ffffff").multiplyScalar(luzPerto)
        cor.toArray(at.aLuz, i * 3)
        const e = sorte(0.94, 1.08)
        malha.setMatrixAt(i, new THREE.Matrix4().makeScale(e, e, e).setPosition(l.x, l.y, l.z))
      })
      for (const [k, v] of Object.entries(at)) geo.setAttribute(k, new THREE.InstancedBufferAttribute(v, k === "aLuz" ? 3 : 1))
      malha.material = new THREE.ShaderMaterial({
        uniforms: { uMapa: { value: rt.texture }, uT: { value: 0 }, uTinta: { value: new THREE.Color(1, 1, 1) }, uAnimo: { value: V() }, uCols: { value: cols }, uRows: { value: rows }, uNevoa: { value: cena.fog?.color ?? new THREE.Color(0) }, uDe: { value: cena.fog?.near ?? 1e3 }, uAte: { value: cena.fog?.far ?? 1e4 } },
        vertexShader: /* glsl */ `
          attribute float aQuem, aFase, aGiro, aLado, aCalor; attribute vec3 aLuz;
          uniform float uT, uCols, uRows; uniform vec3 uAnimo;
          varying vec2 vUv; varying vec3 vLuz; varying float vD;
          float h(float x){ return fract(sin(x * 91.7) * 43758.5); }
          void main(){
            vec3 c = instanceMatrix[3].xyz; float e = length(instanceMatrix[0].xyz);
            vec3 p = cameraPosition - c; float g = atan(p.x, p.z);
            // which side of them the camera sees: the picture turned the other way
            float r = aGiro - g; r = atan(sin(r), cos(r));
            float j = r < -0.4 ? 0.0 : r > 0.4 ? 2.0 : 1.0;
            float animo = aLado < 0.5 ? uAnimo.x : aLado < 1.5 ? uAnimo.y : uAnimo.z;
            // each their own beat, and their own share of the noise that gets them up
            float passo = 0.55 + aCalor * 0.7;
            float tic = floor(uT / passo + aFase);
            float limite = 0.25 + 0.75 * h(aFase + floor(uT / (2.5 + aCalor * 3.0) + aFase) * 0.37);
            float de_pe = step(limite, animo);
            float pose = de_pe > 0.5 ? 2.0 + floor(h(tic + aFase) * 2.999) : step(0.72, h(floor(tic / 5.0) + aFase));
            float pulo = de_pe * max(0.0, sin(uT * (5.0 + aCalor * 3.0) + aFase * 7.0)) * ${(0.07 * E).toFixed(3)};
            vec2 q = position.xy * e;
            vec3 w = c + vec3(cos(g) * q.x, q.y + pulo, -sin(g) * q.x);
            w += vec3(sin(aGiro), 0.0, cos(aGiro)) * ${(0.12 * E).toFixed(3)} * de_pe;
            vUv = vec2((aQuem + clamp(uv.x, 0.01, 0.99)) / uCols, (pose * 3.0 + j + clamp(uv.y, 0.005, 0.995)) / uRows);
            vLuz = aLuz * (0.85 + 0.5 * animo);
            vec4 mv = viewMatrix * vec4(w, 1.0); vD = -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMapa; uniform vec3 uNevoa, uTinta; uniform float uDe, uAte;
          varying vec2 vUv; varying vec3 vLuz; varying float vD;
          void main(){
            vec4 t = texture2D(uMapa, vUv);
            if (t.a < 0.45) discard;
            vec3 c = (t.rgb / t.a) * vLuz * uTinta;
            c = mix(c, uNevoa, smoothstep(uDe, uAte, vD));
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      })
      if (traco) {
        malha.userData.cor = malha.material
        malha.userData.g = new THREE.ShaderMaterial({
          uniforms: malha.material.uniforms,
          vertexShader: malha.material.vertexShader.replace("void main(){", "varying float vId; void main(){ vId = (600.0 + float(gl_InstanceID)) * 16.0 + 1.0;"),
          fragmentShader: "uniform sampler2D uMapa; varying vec2 vUv; varying float vD; varying float vId; void main(){ if (texture2D(uMapa, vUv).a < 0.45) discard; gl_FragColor = vec4(0.0, 0.0, vId, vD); }",
        })
      }
      malha.frustumCulled = false
      cena.add(malha)
      return malha
    }
    if (lugares) longe = lugares.length ? cartoes(lugares) : null
    if (fotos) {
      cena.remove(fotos)
      fotos.geometry.dispose()
      fotos.material.uniforms.uMapa.value !== longe?.material.uniforms.uMapa.value && fotos.material.uniforms.uMapa.value.dispose()
      fotos.material.dispose()
      for (const f of gente) {
        f.foto = undefined
        f.comoFoto = false
      }
    }
    // the ones near, each with their own pictures for when they're small on screen
    if (!perto) return longe
    const comFoto = gente.filter((f) => quem.includes(f))
    fotos = cartoes(comFoto.map((f) => ({ ...f.lugar, y: f.sentado ? f.lugar.y - assento : f.lugar.y, quem: quem.indexOf(f) })))
    comFoto.forEach((f, i) => {
      f.foto = i
      f.fotoM = new THREE.Matrix4()
      fotos.getMatrixAt(i, f.fotoM)
      fotos.setMatrixAt(i, NADA)
    })
    return longe
  }

  // ---------- who is drawn, and how ----------
  const tronco = new THREE.Frustum()
  const pv = new THREE.Matrix4()
  const bola = new THREE.Sphere(V(), 0.75 * E)
  let animoAgora = { a: 0, b: 0 }
  function enquadrar(camera, altura) {
    camera.updateMatrixWorld()
    tronco.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const escalaPx = altura / (2 * Math.tan((camera.fov * Math.PI) / 360))
    for (const f of gente) {
      const L = f.lugar
      bola.center.set(L.x, L.y + (f.sentado ? 0.2 : 0.55) * E, L.z)
      const px = (E * escalaPx) / Math.max(0.1, bola.center.distanceTo(camera.position))
      const dentro = tronco.intersectsSphere(bola)
      // some slack, so nobody flickers between the two at the line
      const foto = dentro && f.foto !== undefined && px < (f.comoFoto ? 225 : 200)
      const viva = dentro && !foto
      if (foto !== f.comoFoto) {
        f.comoFoto = foto
        if (f.foto !== undefined) {
          fotos.setMatrixAt(f.foto, foto ? f.fotoM : NADA)
          fotos.instanceMatrix.needsUpdate = true
        }
      }
      if (viva !== f.viva) {
        f.viva = viva
        f.p.boneco.raiz.visible = viva
        f.p.boneco.raiz.matrixWorldAutoUpdate = viva
        if (viva) mexer(f, 0, animoAgora) // in place and in pose from this very frame
      }
      const traco = px > 300
      if (viva && traco !== f.traco) {
        f.traco = traco
        for (const c of f.cascas) c.visible = traco
      }
    }
  }

  return {
    gente,
    get longe() {
      return longe
    },
    /** The near ones' own pictures (their uTinta, like the far ones'). */
    get fotos() {
      return fotos
    },
    adicionar(p, lugar, { sombra = false } = {}) {
      const calor = Math.random()
      const f = {
        p, lugar, sentado: Boolean(lugar.sentado), empe: false, pe: lugar.sentado ? 0 : 1,
        calor: 0.35 + calor * 0.65, frieza: Math.random() * 0.3, atraso: sorte(0.08, 0.35) + (1 - calor) * sorte(0.1, 0.7),
        ritmo: sorte(0.88, 1.14), preferido: um(festas), gritou: Math.random() < 0.4,
        atencao: sorte(1.4, 5), desvio: sorte(-0.09, 0.09), olhar: 0, corpo: 0, agora: Math.random() * 20,
        estado: "quieto", ate: 0, festa: 0, triste: 0, preso: 0, inclina: 0, conversa: 0, vizinho: 1, reacao: null, maos: null, t: 0, vel: 1, dur: 1, troca: 0.3, clipe: "", sobra: 0, chao: 0,
        turno: gente.length, viva: true, comoFoto: false, traco: true, cascas: [],
      }
      if (p.pronto && !f.sentado) for (const c of new Set([...festas, ...PARADOS])) p.boneco.chao?.(c) // measured now, or it'd jolt its first change of clip
      gente.push(f)
      if (p.pronto) {
        p.boneco.raiz.traverse((o) => {
          if (!o.isMesh) return
          if (o.material.side === THREE.BackSide && o.renderOrder === -1 && o.visible) f.cascas.push(o)
          if (!sombra) o.castShadow = false
        })
        p.boneco.raiz.rotation.y = lugar.giro
        if (f.sentado) f.curva = { levantar: medirAssento(p.boneco, "levantar"), sentar: medirAssento(p.boneco, "sentar") }
        sossegar(f)
      }
      f.ate = f.agora + sorte(0, 9) // not all at their first change together
      return f
    },
    olharPara(p) {
      foco.copy(p)
    },
    evento(lado, forca = 1, tipo = "bom") {
      for (const f of gente) {
        const meu = !lado || f.lugar.lado === lado
        const neutro = Boolean(lado) && !f.lugar.lado
        // how much of it reaches them; some never even look up
        const chega = forca * (meu ? 1 : neutro ? 0.6 : 0.8) * (0.5 + f.calor * 0.7)
        if (Math.random() > chega * 1.25) continue
        const bom = tipo === "festa" || (tipo === "bom" && (meu || neutro))
        if (f.reacao && f.reacao.forca > chega) continue
        f.reacao = { em: f.agora + f.atraso * sorte(0.5, 1.5), forca: Math.min(1, chega), bom, tipo }
        f.festa = bom ? Math.max(f.festa, chega) : 0
      }
    },
    euforia(lado, clipes) {
      for (const f of gente) {
        if (lado && f.lugar.lado !== lado) continue
        f.euforia = clipes
        if (clipes) f.ate = Math.min(f.ate, f.agora + f.atraso)
      }
    },
    assarLonge,
    fotografar: (render, o) => assarLonge(render, null, o),
    esvaziar(i) {
      if (!longe) return
      longe.setMatrixAt(i, NADA)
      longe.instanceMatrix.needsUpdate = true
    },
    /** f's own picture gone (they're leaving). */
    tirarFoto(f) {
      if (f.foto === undefined) return
      fotos.setMatrixAt(f.foto, NADA)
      fotos.instanceMatrix.needsUpdate = true
    },
    mudar(f, lugar) {
      this.tirarFoto(f)
      Object.assign(f, { lugar, sentado: Boolean(lugar.sentado), empe: false, pe: lugar.sentado ? 0 : 1, foto: undefined, comoFoto: false, corpo: 0, reacao: null })
      f.p.boneco.raiz.rotation.y = lugar.giro
      if (f.sentado) f.curva ??= { levantar: medirAssento(f.p.boneco, "levantar"), sentar: medirAssento(f.p.boneco, "sentar") }
      sossegar(f)
    },
    enquadrar,
    /** `calma`: how many times rarer they are posed, for a stand out of focus. */
    atualizar(t, dt, animo = { a: 0, b: 0 }, { calma = 1 } = {}) {
      quadro++
      animoAgora = animo
      for (const f of gente) {
        if (!f.p.pronto) continue
        // the back rows at a third of the frames, in turns: nobody sees it, and it's most of the cost
        const passo = ((f.lugar.fila ?? 0) === 0 ? 1 : 2) * calma
        f.sobra += dt
        // out of the picture they go on living, unposed, now and then
        if ((quadro + f.turno) % (f.viva ? passo : 6)) continue
        mexer(f, f.sobra, animo)
        f.sobra = 0
      }
      for (const m of [longe, fotos]) {
        if (!m) continue
        const u = m.material.uniforms
        u.uT.value = t
        u.uAnimo.value.set(animo.a, animo.b, Math.max(animo.a, animo.b) * 0.75)
      }
    },
  }
}
