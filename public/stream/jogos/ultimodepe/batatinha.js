// Último de Pé's first trial, "batatinha frita 1, 2, 3": a walled playground with a painted sky
// (scripts/jogos/blender/campo.py), everybody at the start line, and a wind-up tin cat as tall as a house, who sings with
// her back turned and looks on "três". People walk as their phones say, as it happens; whoever moved while her eyes were
// lit goes down a trapdoor.
//
// The phones decide (infra/sala/ultimodepe.mjs): this only turns her at the room's time and shows who was caught. The
// faces while she sings, from behind them as she turns.
import { limitar, sorte, um } from "../cena3d.js"
import { el, mostrar } from "../tela.js"
import { criarAlcapoes } from "./alcapao.js"

const LARGADA = -9
const CHEGADA = 2.3
export const MEIO = -0.7 // the lanes' middle
const LARGO = 6.4
const MURO = -11.3
const BX = 4 // clear of the tree, from behind the runners
const BZ = 1.7
export const CONVITE = [[-0.7, 2.0, -1.6], [-0.7, 1.2, -9.5], 40]
export const CHAMADA = [[-1.95, 2.0, -1.6], [-1.95, 1.2, -9.5], 40] // all of them clear of the invitation
// TODO(Luan): rascunho
const SILABAS = ["Ba", "ta", "ti", "nha", "fri", "ta", "um,", "dois,", "três!"]
const PALAVRA = [4, 6, 7, 8] // where a word begins

export function criarBatatinha(R, set) {
  const { c, som, sons, hud, etiquetas, gritar, ator, corrida, plateia, V } = R
  const { THREE } = c
  const alcapoes = criarAlcapoes({ c, cores: { folha: "#dcbf8a", borda: "#9a7444" } })
  // ---------- the sky over the walls ----------
  const ceu = new THREE.Mesh(
    new THREE.SphereGeometry(100, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: "varying vec3 d; void main(){ float y = max(normalize(d).y, 0.); gl_FragColor = vec4(mix(vec3(.80,.91,.98), vec3(.30,.56,.90), smoothstep(0.,.6,y)), 1.); }",
    }),
  )
  ceu.renderOrder = -10
  c.cena.add(ceu)

  // ---------- the cat ----------
  const gata = new THREE.Group()
  const corpo = set.soltos.gata_corpo
  const cabeca = new THREE.Group()
  corpo.position.set(0, 0, 0)
  set.soltos.gata_cabeca.position.set(0, 0, 0)
  cabeca.add(set.soltos.gata_cabeca)
  cabeca.position.y = 3.05
  gata.add(corpo, cabeca)
  c.cena.add(gata)
  corpo.castShadow = set.soltos.gata_cabeca.castShadow = true
  const mancha = (cores) => {
    const t = document.createElement("canvas")
    t.width = t.height = 128
    const g = t.getContext("2d")
    const r = g.createRadialGradient(64, 64, 2, 64, 64, 64)
    cores.forEach(([k, cor]) => r.addColorStop(k, cor))
    g.fillStyle = r
    g.fillRect(0, 0, 128, 128)
    return new THREE.CanvasTexture(t)
  }
  const IRIS = new THREE.Color("#2f9e62")
  const BRASA = new THREE.Color("#ffc21a")
  const iris = new THREE.MeshBasicMaterial({ color: IRIS.clone() })
  const pupila = new THREE.MeshBasicMaterial({ color: "#140a26" })
  const branco = new THREE.MeshBasicMaterial({ color: "#ffffff" })
  const halo = new THREE.SpriteMaterial({ map: mancha([[0, "rgba(255,240,170,1)"], [0.3, "rgba(255,190,40,.55)"], [1, "rgba(255,170,0,0)"]]), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })
  const feixe = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { f: { value: 0 } },
    vertexShader: "varying float k; void main(){ k = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: "varying float k; uniform float f; void main(){ gl_FragColor = vec4(1., .78, .2, f * .26 * k * k); }",
  })
  const bola = new THREE.SphereGeometry(1, 28, 18)
  for (const s of [-1, 1]) {
    const olho = new THREE.Group()
    olho.position.set(s * 0.325, 0.82, 0.772)
    olho.rotation.y = s * 0.1
    for (const [m, r, z, x, y] of [[iris, 0.135, 0, 0, 0], [pupila, 0.072, 0.014, 0, 0], [branco, 0.032, 0.024, 0.045, 0.055]]) {
      const b = new THREE.Mesh(bola, m)
      b.scale.set(r, r * 1.08, r * 0.3)
      b.position.set(x, y, z)
      olho.add(b)
    }
    const h = new THREE.Sprite(halo)
    h.scale.setScalar(0.95)
    h.position.z = 0.12
    const raio = new THREE.Mesh(new THREE.ConeGeometry(1.5, 15, 28, 1, true).translate(0, -7.5, 0).rotateX(-Math.PI / 2), feixe)
    raio.rotation.x = 0.3
    olho.add(h, raio)
    cabeca.add(olho)
  }
  // she sings facing the camera, her back to them; her head alone goes round to look
  const CANTANDO = -0.42
  const OLHANDO = -2.5
  let giroDela = CANTANDO
  let olha = 0 // 0…1: her eyes lit
  let pulo = 0
  let viradaEm = 0
  const assentar = () => (gata.position.set(BX, 0, BZ), (gata.rotation.y = CANTANDO))
  assentar()
  const virar = () => {
    viradaEm = c.relogio.t
    sons?.vira()
    c.treme(0.7)
    olha = 1
    return c.anima(0.26, (k) => (giroDela = CANTANDO + (OLHANDO - CANTANDO) * k), { suave: "mola", fica: true })
  }
  const desvirar = () => {
    if (olha === 0 && Math.abs(giroDela - CANTANDO) < 0.01) return
    sons?.desvira()
    olha = 0
    const de = giroDela
    c.anima(0.45, (k) => (giroDela = de + (CANTANDO - de) * k), { fica: true })
  }
  const areia = (p, n = 9) => c.estouro(V(p.x, 0.06, p.z), { n, forca: 1.1, cima: 1, k: 0.6, vida: 0.6, peso: 4, cores: ["#e9cf9c", "#d9b97e", "#f6e6c2"] })

  // ---------- the lanes: each `r` has { x, quer, z0, v (walked, ms, as shown), anda, onde: "pista" | "chegou" } ----------
  const pista = () => R.jogo()?.pista ?? 14000
  const zDe = (r) => r.z0 + (CHEGADA + 0.35 - r.z0) * limitar((r.v ?? 0) / pista())
  const todos = () => [...corrida.values()].filter((r) => R.esta(r))
  const naPista = () => todos().filter((r) => r.onde === "pista")
  let passaram = 0
  function raias(quem, ja = true) {
    const n = quem.length
    const filas = n > 6 ? 2 : 1
    const cols = Math.ceil(n / filas)
    const vao = Math.min(0.92, LARGO / Math.max(1, cols - 1 + (filas > 1 ? 0.5 : 0)))
    quem.sort((a, b) => a.i - b.i).forEach((r, i) => {
      const f = i % filas
      r.quer = MEIO + (Math.floor(i / filas) - (cols - 1) / 2 + (f ? 0.5 : 0) - (filas > 1 ? 0.25 : 0)) * vao
      if (!ja && r.x !== undefined) return
      r.x = r.quer
      r.z0 = LARGADA - 0.25 - f * 0.95
    })
  }
  const l1 = (t) => (t.length > 16 ? `${t.slice(0, 15)}…` : t)
  const nomear = (r, a) => etiquetas.por(a, R.jogo().fase === "chamada" ? `${R.num(r.p.numero)} ${l1(r.p.login)}` : l1(r.p.login), { classe: corrida.size > 10 ? "miuda" : "" })
  async function entrar(r, a) {
    R.numerar(a, r.p.numero)
    a.olha(null)
    if (r.x === undefined) raias(todos(), false)
    r.v = r.p.andou + r.p.agora
    if (r.p.chegou !== null) return chegar(r, a, true)
    r.onde = "pista"
    a.onde = "pista"
    nomear(r, a)
    const z = zDe(r)
    if (Math.hypot(a.pos.x - r.x, a.pos.z - z) > 0.05 || a.pos.y > 0.05) {
      r.pulando = true
      const ok = await plateia.pular(a, V(r.x, 0, z), { giro: 0, alto: 1.2, atraso: (r.i % 6) * 0.05, dur: 0.6 })
      r.pulando = false
      if (!ok) return
      areia(a.pos)
    }
    r.modo = ""
  }
  /** Across: to the corner past the line, at the cat's feet. */
  async function chegar(r, a, direto) {
    r.onde = a.onde = "chegou"
    const k = passaram++
    if (!direto) {
      sons?.passou()
      som?.aplauso(2, 0.6)
      c.confete({ x: a.pos.x, y: 3, z: a.pos.z, w: 1.4, d: 1, n: 36 })
    }
    etiquetas.por(a, `${r.p.login} passou!`, { classe: `atravessou ${corrida.size > 10 ? "miuda" : ""}` })
    const p = V(1.9 + (k % 6) * 0.84 + (Math.floor(k / 6) % 2) * 0.4, 0, 3.55 - Math.floor(k / 6) * 0.8)
    if (await plateia.pular(a, p, { giro: -0.25, alto: 1.3, dur: 0.8 })) a.cara("grito").tocar(um(["vibrar", "alegria", "pular_de_alegria"]), { de: sorte(0, 1) })
  }

  // ---------- the page's pieces ----------
  const olhos = el("div", "t-olhos")
  const letra = el("div", "t-canto cortado")
  const spans = SILABAS.map((s, i) => el("span", PALAVRA.includes(i) ? "meio" : "", s))
  letra.append(...spans)
  hud.prepend(olhos)
  hud.append(letra)
  let cantou = -1
  let inicio = 0
  /** The words as she sings them, by the room's clock. */
  function cantarNaTela(j) {
    const ms = performance.now() - inicio
    const i = j.canto.tempos.findLastIndex((x) => x <= ms)
    if (i === cantou) return
    cantou = i
    pulo = 1
    spans.forEach((s, k) => (s.classList.toggle("foi", k <= i), s.classList.toggle("agora", k === i)))
  }

  // ---------- the shots ----------
  const meioDaPista = () => {
    const l = naPista().length ? naPista() : todos()
    const zs = l.map(zDe)
    const xs = l.map((r) => r.x)
    if (!zs.length) return { frente: LARGADA, tras: LARGADA, x: MEIO, largo: 3 }
    return { frente: Math.max(...zs), tras: Math.min(...zs), x: (Math.min(...xs) + Math.max(...xs)) / 2, largo: Math.max(...xs) - Math.min(...xs) }
  }
  /** Their faces, as near as holds them all. */
  function rostos(mais = 0) {
    const m = meioDaPista()
    const fov = 32
    const d = Math.max(4.4, (m.largo + 1.5) / 2 / (Math.tan((fov * Math.PI) / 360) * 1.777)) + mais
    return [[m.x * 0.8 - 0.4, 1.55 + d * 0.1, m.frente + d], [m.x - 0.4, 0.8, m.frente - 1.2], fov]
  }
  const acompanhar = () => c.segue((cam, dt) => {
    const [o, a] = rostos()
    const k = 1 - Math.exp(-dt * 2.5)
    cam.olho.lerp(V(...o), k)
    cam.alvo.lerp(V(...a), k)
  })
  /** From behind them, low, and her over everybody. */
  function porTras() {
    const m = meioDaPista()
    // (at the start that's outside the gate: what's nearer than the yard isn't drawn, `passo`)
    return [[limitar(m.x + 1.9, -2, 2.4), 2.75, m.tras - 4.7], [limitar(m.x + 1.9, -2, 2.4) * 0.45 + 0.9, 1.75, BZ], 38]
  }
  const GERAL = [[-2.2, 2.9, 9.6], [1.15, 2.05, -2], 36]
  const ROSTO_DELA = [[1.2, 3.1, 8.6], [3.1, 3.3, 1.7], 30]
  const perna = new Map()
  let bateu = 0

  return {
    set, gata, areia,
    nome: "batatinha",
    titulo: "Batatinha frita 1, 2, 3",
    // TODO(Luan): rascunho
    regra: "Anda enquanto a gata canta. Quando ela virar, ninguém se mexe.",
    lugares: set.de("plateia").map((m) => ({ ...m, giro: 0.72, nota: Math.abs(m.z + 2.2) * 0.5 + m.fila * 1.1 })).sort((a, b) => a.nota - b.nota),
    olhar: V(0, 1, -2),
    sol: [-5, 9, 2.5],
    solEm: V(0, 0, -2.5),
    objetos: [ceu, gata],
    sombras: [-5.5, 2.5].map((z) => ({ w: 17, d: 8, x: -0.5, z, y: 0.02, forca: 0.34 })),
    entrar, desvirar,
    montar() {
      for (const r of todos()) r.x = undefined
      raias(todos())
    },
    largar(r) {
      r.x = undefined
      r.onde = null
    },
    limpar() {
      for (const e of [letra, olhos]) mostrar(e, false)
      letra.classList.remove("virou")
      for (const r of corrida.values()) Object.assign(r, { x: undefined, onde: null, v: 0, anda: false, caindo: false })
      passaram = 0
      alcapoes.limpar()
      sons?.calar()
      assentar()
      desvirar()
    },
    /** At the end she sits behind whoever is left. */
    posar(x, z) {
      gata.position.set(x, 0, z)
      gata.rotation.y = 0
      giroDela = 0
      olha = 0
    },
    encarar() {
      olha = 1
      viradaEm = c.relogio.t + 1e6
    },
    apresentar() {
      c.corte(...ROSTO_DELA)
      const [o, a, f] = GERAL
      c.desliza(o, a, f, 4.5)
    },
    pessoa(r, a) {
      if (r.onde === "pista" && r.p.chegou !== null) chegar(r, a)
    },
    mudou(mexeu) {
      if (mexeu && R.jogo().fase === "chamada") {
        raias(todos())
        for (const r of naPista()) r.a && entrar(r, r.a)
      }
    },
    recado(m) {
      const r = corrida.get(m.login)
      if (r) r.anda = Boolean(m.anda)
    },
    fases: {
      async anda(j) {
        for (const r of corrida.values()) r.anda = false
        raias(naPista(), false)
        som?.pararLaco(0.3)
        desvirar()
        mostrar(olhos, false)
        letra.classList.remove("virou")
        plateia.humor("atenta")
        inicio = j.fecha - j.canto.dura
        cantou = -1
        spans.forEach((s) => s.classList.remove("foi", "agora"))
        sons?.cantar(inicio, j.canto.tempos)
        mostrar(letra, true)
        const total = j.canto.dura / 1000
        const passou = Math.max(0, (performance.now() - inicio) / 1000)
        // her, singing; then them; then from behind as the last word comes
        c.segue(null)
        if (passou < total * 0.3) {
          const [o, a, f] = j.musica % 2 ? GERAL : ROSTO_DELA
          c.corte(o, a, f)
          c.desliza([o[0] + 0.5, o[1] - 0.2, o[2] - 0.9], a, f, total * 0.5, "linear")
          await c.espera(total * 0.36 - passou)
        }
        c.corte(...rostos(0.5))
        acompanhar()
        await c.espera(Math.max(0, total - 0.42 - (performance.now() - inicio) / 1000))
        c.segue(null)
        const [o, a, f] = porTras()
        c.corte(o, a, f)
        c.desliza([o[0] + 0.25, o[1] - 0.1, o[2] + 0.35], a, f - 3, 2.2, "linear")
      },
      async parada(j) {
        c.segue(null)
        spans.forEach((s, i) => (s.classList.add("foi"), s.classList.toggle("agora", i === 8)))
        letra.classList.add("virou")
        mostrar(letra, true)
        mostrar(olhos, true)
        plateia.humor("tensa", 0.2)
        virar()
        sons?.varre()
        const dura = Math.max(0.5, ((j.fecha ?? performance.now()) - performance.now()) / 1000)
        await c.espera(0.55)
        mostrar(letra, false)
        await c.espera(Math.min(0.9, dura * 0.3))
        // along their faces, nobody breathing
        const [o, a, f] = rostos(-0.4)
        c.corte([o[0] - 0.7, o[1] - 0.25, o[2]], [a[0] - 0.5, a[1], a[2]], f)
        c.desliza([o[0] + 0.7, o[1] - 0.25, o[2]], [a[0] + 0.5, a[1], a[2]], f, dura, "linear")
      },
      async tiros(j) {
        c.segue(null)
        mostrar(letra, false)
        mostrar(olhos, true)
        const r = j.resultado
        const de = (l) => l.map((x) => corrida.get(x)).filter((x) => x?.a && R.esta(x) && x.onde === "pista")
        const pegos = de(r.fora)
        const tarde = de(r.tarde)
        for (const x of [...pegos, ...tarde]) x.caindo = true
        // one at a time while there's time for it; a crowd goes faster
        const derrubar = async (l) => {
          const ritmo = limitar(3.6 / l.length, 0.3, 1)
          for (const x of l) {
            const p = x.a.pos
            const perto = l.length < 5
            if (perto) c.desliza([p.x * 0.85 + 0.4, 1.9, p.z + 4.4], [p.x, 0.65, p.z], 32, 0.3, "sai")
            const some = R.eliminar(x, alcapoes, ritmo)
            await (perto ? some : c.espera(0.34))
          }
          await c.espera(l.length < 5 ? 0.3 : 1.7)
        }
        if (pegos.length) {
          if (pegos.length >= 5) c.corte(...rostos(0.9))
          await derrubar(pegos)
          som?.oh(0.7)
        } else if (!tarde.length) {
          olha = 0.4
          gritar(um(["Ninguém se mexeu!", "Todo mundo virou estátua!"]), "ganhou", 1500)
          som?.aplauso(2, 0.5)
          await c.espera(0.7)
        }
        if (tarde.length) {
          await c.espera(0.4)
          gritar("Acabou o tempo!", "virou", 1500)
          sons?.alarme()
          c.corte(...rostos(0.9))
          await c.espera(1.2)
          await derrubar(tarde)
          som?.oh(0.9)
        }
        mostrar(olhos, false)
        desvirar()
        await c.espera(0.5)
        R.seguir()
      },
    },
    async balanco(j, voltam) {
      const [o, a] = GERAL
      c.corte([2.6, 1.75, 9.2], [3.4, 0.75, 3], 36)
      if (!todos().some((r) => r.onde === "chegou")) c.corte(o, a, 40)
      for (const r of voltam) {
        r.onde = "chegou"
        const k = passaram++
        if (r.a) await alcapoes.devolver(r.a, V(1.9 + (k % 6) * 0.84, 0, 3.55 - Math.floor(k / 6) * 0.8), { plateia, som: sons })
      }
    },
    // ---------- each frame: who walks, walks; who stops under her eyes stays as they were ----------
    passo(dt, t) {
      const fora = Math.max(0, MURO - c.cam.olho.z)
      const corta = fora ? fora + 0.7 : 0.1
      if (Math.abs(c.camera.near - corta) > 0.01) (c.camera.near = corta), c.camera.updateProjectionMatrix()
      if (set.fixos.frente) set.fixos.frente.visible = c.cam.olho.z < 8.7
      const j = R.jogo()
      const canta = j?.fase === "anda"
      const olhando = j?.fase === "parada" || j?.fase === "tiros"
      for (const r of corrida.values()) {
        const a = r.a
        if (!a || r.onde !== "pista" || r.pulando || a.onde !== "pista" || r.caindo) continue
        const v0 = r.v
        const certo = r.p.andou + r.p.agora
        if (r.anda && (canta || olhando)) r.v += dt * 1000
        else if (certo > r.v) r.v += Math.min(certo - r.v, dt * 2200)
        const z = zDe(r)
        const passo = (z - a.pos.z) / Math.max(dt, 1e-3)
        const anda = r.v > v0 + 0.01
        if (anda) r.x += limitar(r.quer - r.x, -dt * 0.35, dt * 0.35)
        a.pos.set(r.x, 0, z)
        const modo = anda ? "anda" : olhando ? "estatua" : canta ? "parado" : "espera"
        if (!perna.has(a)) perna.set(a, a.boneco.passada("andar") || 1)
        if (anda) a.vel = limitar(passo / perna.get(a), 0.55, 2)
        if (modo === r.modo) continue
        const era = r.modo
        r.modo = modo
        if (modo === "anda") a.cara(um(["confiante", "sorriso", "neutro"])).tocar("andar", { transicao: 0.16, de: sorte(0, 1), vel: a.vel })
        else if (modo === "estatua") {
          // mid-step, if that's where it caught them
          a.cara(um(["grito2", "gole", "neutro", "confiante"]))
          if (era !== "anda" && era !== "parado") a.tocar("em_pe", { transicao: 0.1, de: sorte(0, 2) })
          a.vel = 0
        } else if (modo === "parado") era === "anda" ? (a.vel = 0) : a.cara("neutro").tocar("em_pe", { transicao: 0.3, de: sorte(0, 2) })
        else a.cara(um(["sorriso", "neutro", "confiante"])).tocar(um(["em_pe", "trocar_peso"]), { transicao: 0.35, de: sorte(0, 2), vel: sorte(0.9, 1.1) })
      }
      // the cat: a bounce on each syllable, and her look from side to side
      pulo *= Math.exp(-dt * 9)
      cabeca.position.y = 3.05 + pulo * 0.13
      cabeca.rotation.z = canta ? Math.sin(t * 2.2) * 0.05 : cabeca.rotation.z * Math.exp(-dt * 10)
      const varre = olha > 0.5 ? Math.sin((t - viradaEm) * 1.5) * 0.36 * limitar((t - viradaEm) * 2 - 0.6) : 0
      cabeca.rotation.y = giroDela + varre - gata.rotation.y
      iris.color.lerpColors(IRIS, BRASA, olha)
      halo.opacity = olha * (0.8 + 0.2 * Math.sin(t * 17))
      feixe.uniforms.f.value = olha
      if (canta) cantarNaTela(j)
      if (j?.fase === "parada" && t - bateu > 0.62) (bateu = t), sons?.coracao()
    },
    sair() {
      if (c.camera.near !== 0.05) (c.camera.near = 0.05), c.camera.updateProjectionMatrix()
    },
    estado: (j) => {
      const conta = (f) => j.corrida.filter(f).length
      return [
        ["", "Música", `${j.musica}/${j.cantos}`],
        ["", "Na pista", conta((p) => p.fora === null && p.chegou === null)],
        ["passou", "Passaram", conta((p) => p.chegou !== null && p.fora === null)],
        ["fora", "Caíram", conta((p) => p.fora !== null)],
      ]
    },
  }
}
