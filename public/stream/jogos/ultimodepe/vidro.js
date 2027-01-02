// Último de Pé's last trial, the glass bridge: under the dome of a circus at night (scripts/jogos/blender/ponte.py), rows
// of two panes coming towards the camera. Whoever is ahead jumps to the side they pick, with everybody's votes on it; the
// pane holds, or it doesn't. Left and right are the picture's, on the phones too.
import { limitar, sorte, um } from "../cena3d.js"
import { el, mostrar } from "../tela.js"

const PASSO = 1.5
const LARGO = 1.12
const MEIO = LARGO / 2 + 0.09
const SUSPENSE = 0.85
// TODO(Luan): rascunho
const LADOS = ["Esquerda", "Direita"]

export function criarVidro(R, set) {
  const { c, som, sons, hud, etiquetas, gritar, ator, corrida, plateia, V } = R
  const { THREE } = c
  const ponte = new THREE.Group()
  const saida = set.soltos.saida
  ponte.add(saida)
  c.cena.add(ponte)
  let filas = 0
  let paineis = [] // [row][side] → { malha, borda, inteiro }
  const cacos = []

  // ---------- the glass ----------
  const reflexo = (() => {
    const t = document.createElement("canvas")
    t.width = t.height = 256
    const g = t.getContext("2d")
    g.fillStyle = "rgb(150 196 255 / .34)"
    g.fillRect(0, 0, 256, 256)
    for (const [x, w, a] of [[30, 46, 0.5], [96, 14, 0.42], [170, 60, 0.26]]) {
      g.fillStyle = `rgb(255 255 255 / ${a})`
      g.beginPath()
      g.moveTo(x + 60, 0), g.lineTo(x + 60 + w, 0), g.lineTo(x - 40 + w, 256), g.lineTo(x - 40, 256)
      g.fill()
    }
    g.strokeStyle = "rgb(235 246 255 / .95)"
    g.lineWidth = 9
    g.strokeRect(4, 4, 248, 248)
    const m = new THREE.CanvasTexture(t)
    m.colorSpace = THREE.SRGBColorSpace
    return m
  })()
  const vidro = new THREE.BoxGeometry(LARGO, 0.05, PASSO - 0.2)
  const quina = new THREE.EdgesGeometry(vidro)
  const novoMat = () => new THREE.MeshBasicMaterial({ map: reflexo, transparent: true, depthWrite: false })
  const zDaFila = (k) => -(filas - 1 - k) * PASSO
  const lugarDe = (fila, lado) => V(lado ? MEIO : -MEIO, 0.03, zDaFila(fila) - 0.1)
  const beira = () => V(0, 0, zDaFila(0) - PASSO / 2 - 0.55)
  function erguer(n) {
    if (n === filas) return
    for (const f of paineis.flat()) f.malha.removeFromParent(), f.malha.material.dispose(), f.borda.material.dispose()
    for (const o of [...ponte.children]) if (o !== saida) o.removeFromParent()
    filas = n
    saida.position.set(0, 0, zDaFila(0) - PASSO / 2 - 0.1)
    paineis = Array.from({ length: n }, (_, k) => {
      const aco = new THREE.Mesh(set.soltos.trecho.geometry, set.soltos.trecho.material)
      aco.position.set(0, 0, zDaFila(k))
      ponte.add(aco)
      return [0, 1].map((lado) => {
        const malha = new THREE.Mesh(vidro, novoMat())
        malha.position.copy(lugarDe(k, lado)).setY(-0.02).setZ(zDaFila(k))
        const borda = new THREE.LineSegments(quina, new THREE.LineBasicMaterial({ color: "#dcefff", transparent: true, opacity: 0.8 }))
        malha.add(borda)
        ponte.add(malha)
        return { malha, borda, inteiro: true }
      })
    })
  }
  /** The panes as the jumps left them: the one that held is gold, the false one gone. */
  function marcar(feitas) {
    piscando = null
    paineis.forEach((par, k) => {
      const f = feitas[k]
      const certo = f ? (f.caiu ? 1 - f.lado : f.lado) : null
      par.forEach((p, lado) => {
        p.inteiro = !(f?.caiu && f.lado === lado)
        p.malha.visible = p.inteiro
        p.malha.material.color.set(certo === lado ? "#ffd166" : certo === null ? "#ffffff" : "#7486bd")
        p.borda.material.color.set(certo === lado ? "#ffd166" : "#dcefff")
      })
    })
  }
  const certoDe = (j, k) => (j.ponte.feitas[k].caiu ? 1 - j.ponte.feitas[k].lado : j.ponte.feitas[k].lado)
  const geoCaco = [0, 1, 2].map((k) => {
    const g = new THREE.BufferGeometry()
    const a = [[0, 0.16], [-0.12, -0.08], [0.1, -0.1]].map(([x, y]) => [x * (1 + k * 0.3), 0, y * (1.3 - k * 0.25)])
    g.setAttribute("position", new THREE.Float32BufferAttribute(a.flat(), 3))
    return g
  })
  const matCaco = new THREE.MeshBasicMaterial({ color: "#d8ecff", transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })
  function estilhacar(fila, lado) {
    const p = paineis[fila][lado]
    p.inteiro = p.malha.visible = false
    sons?.estilhaca()
    c.treme(1.4)
    for (let i = 0; i < 46; i++) {
      const m = new THREE.Mesh(um(geoCaco), matCaco)
      const x = sorte(-0.5, 0.5) * LARGO
      const z = sorte(-0.5, 0.5) * (PASSO - 0.2)
      m.position.copy(p.malha.position).add(V(x, 0, z))
      m.rotation.set(sorte(-0.3, 0.3), sorte(0, 6), sorte(-0.3, 0.3))
      c.cena.add(m)
      cacos.push({ m, v: V(x * sorte(1, 3), sorte(-0.5, 2.2), z * sorte(1, 3)), g: V(sorte(-8, 8), sorte(-4, 4), sorte(-8, 8)) })
    }
  }

  // ---------- where everybody stands ----------
  const naFila = (j) => (j.ponte?.ordem ?? [...corrida.keys()]).map((l) => corrida.get(l)).filter((r) => r && R.esta(r))
  function esperar(i, n) {
    const cols = Math.min(6, Math.max(3, Math.ceil(n / 3)))
    const f = Math.floor(i / cols)
    const nesta = Math.min(cols, n - f * cols)
    return V(((i % cols) - (nesta - 1) / 2) * 0.88, 0, saida.position.z - 1.35 - f * 1.0)
  }
  function entrar(r, a) {
    const j = R.jogo()
    const l = naFila(j)
    const p = esperar(Math.max(0, l.indexOf(r)), l.length)
    a.onde = "ponte"
    a.solto = false
    a.raiz.visible = true
    a.pos.copy(p)
    a.giro = 0
    a.olha(null)
    R.numerar(a, r.p.numero)
    a.cara("neutro").tocar(um(["em_pe", "trocar_peso"]), { de: sorte(0, 2) })
    etiquetas.por(a, r.p.login, { classe: "miuda" })
    r.naPonte = null
  }
  /** Who still waits, closing ranks; `menos` is the one on the bridge. */
  function arrumar(j, menos) {
    const l = naFila(j).filter((r) => r.p.login !== menos)
    l.forEach((r, i) => {
      const p = esperar(i, l.length)
      if (!r.a || r.a.pos.distanceTo(p) < 0.1 || r.naPonte !== null) return
      plateia.pular(r.a, p, { giro: 0, alto: 0.35, dur: 0.45, atraso: i * 0.05, cara: "neutro" })
    })
  }

  // ---------- the page's pieces ----------
  const relogio = el("div", "u-relogio cortado")
  const placas = LADOS.map((t, k) => {
    const e = el("div", `u-lado cortado l${k}`)
    const n = el("b", "", "0")
    e.append(el("span", "", t), n)
    hud.append(e)
    return { e, n }
  })
  hud.append(relogio)
  let fecha = null
  let segundo = -1
  let filaAgora = null
  let piscando = null // while they learn the way: when it began
  const verPlacas = (sim) => placas.forEach((p) => mostrar(p.e, sim))
  function porVotos(j) {
    const v = j.votos ?? [0, 0]
    placas.forEach((p, k) => {
      p.n.textContent = String(v[k])
      p.e.classList.toggle("ganha", v[k] > v[1 - k])
    })
  }

  // ---------- the shots ----------
  const GERAL = () => [[0, 3.6, 6.4], [0, 0.2, zDaFila(0) * 0.55 - 0.8], 38]
  const deFrente = (z, mais = 0) => [[0.25, 2.35, z + 5.1 + mais], [0, 0.36, z + 0.6], 32]
  /** Their face, while the glass makes up its mind. */
  const suspense = (p, a) => [[p.x * 0.5, a.altura * 0.95 + 0.15, p.z + 1.2 + a.altura * 1.35], [p.x, a.altura * 0.6, p.z], 32]

  return {
    set,
    nome: "vidro",
    titulo: "Ponte de vidro",
    // TODO(Luan): rascunho
    regra: "Um vidro aguenta, o outro não. Quem está de pé decora o caminho no celular!",
    lugares: set.de("plateia").map((m) => ({ ...m, nota: Math.abs(m.z + 4) * 0.5 + m.fila })).sort((a, b) => a.nota - b.nota),
    olhar: V(0, 0.5, -3),
    sol: [2, 9, 4],
    solEm: V(0, 0, -5),
    fundo: "#050b2c",
    objetos: [ponte],
    sombras: [],
    entrar,
    montar(j) {
      erguer(j.ponte?.filas ?? (naFila(j).length < 2 ? 6 : Math.min(9, naFila(j).length + 5)))
      marcar(j.ponte?.feitas ?? [])
      for (const r of corrida.values()) r.naPonte = null
    },
    largar(r) {
      r.naPonte = null
    },
    limpar() {
      verPlacas(false)
      mostrar(relogio, false)
      for (const x of cacos.splice(0)) x.m.removeFromParent()
      for (const r of corrida.values()) r.naPonte = null
      fecha = filaAgora = piscando = null
    },
    apresentar() {
      c.corte([-3.4, 1.1, 2.6], [0.6, 0.3, zDaFila(0) - 1], 40)
      const [o, a, f] = GERAL()
      c.desliza(o, a, f, 4.8)
    },
    pessoa() {},
    mudou(_, j) {
      if (j.fase === "vez") porVotos(j)
    },
    recado() {},
    fases: {
      /** The phones show the way; here a light runs down the rows, both panes alike, so nobody takes it for the answer. */
      async decora(j) {
        erguer(j.ponte.filas)
        marcar(j.ponte.feitas)
        sons?.circo()
        plateia.humor("tensa", 0.5)
        piscando = performance.now()
        gritar("Decora na sua tela!", "ganhou", Math.max(1500, j.fecha - performance.now() - 300))
        c.corte([0, 4.4, 5.6], [0, 1.5, zDaFila(0) * 0.5], 42)
        c.desliza([0, 2.1, zDaFila(0) + 3.4], [0, 1.25, zDaFila(0) - 2], 38, Math.max(2, (j.fecha - performance.now()) / 1000), "linear")
      },
      async vez(j) {
        erguer(j.ponte.filas)
        marcar(j.ponte.feitas)
        sons?.circo()
        fecha = j.fecha
        segundo = -1
        mostrar(relogio, true)
        plateia.humor("tensa", 0.5)
        const r = corrida.get(j.vez)
        const k = j.ponte.feitas.length
        filaAgora = k
        porVotos(j)
        verPlacas(true)
        arrumar(j, j.vez)
        const a = r?.a
        const para = k ? lugarDe(k - 1, certoDe(j, k - 1)) : beira()
        const nova = !r || r.naPonte === null
        if (nova) gritar(`Vez de ${j.vez}`, "ganhou", 1500)
        if (a && r.naPonte !== k) {
          etiquetas.por(a, r.p.login)
          if (k > 1 && nova) c.corte(...GERAL())
          else c.corte(...deFrente(para.z, 0.6))
          // over what's already known, quickly
          const de = r.naPonte ?? -1
          r.naPonte = k
          if (de < 0) await plateia.pular(a, beira(), { giro: 0, alto: 0.4, dur: 0.35, cara: "gole" })
          for (let i = Math.max(0, de); i < k; i++) {
            if (!(await plateia.pular(a, lugarDe(i, certoDe(j, i)), { giro: 0, alto: 0.5, dur: 0.34, cara: "gole" }))) break
          }
        }
        if (a) a.cara("gole").tocar("trocar_peso", { transicao: 0.3 })
        const [o, al, f] = deFrente(para.z, 0.5)
        c.desliza(o, al, f, 0.7)
        await c.espera(0.8)
        c.desliza([o[0] * -1, o[1] - 0.15, o[2] - 0.7], al, f, 9, "linear")
      },
      async pulo(j) {
        const { login, fila, lado, caiu, empurrao } = j.resultado
        erguer(j.ponte.filas)
        marcar(j.ponte.feitas)
        fecha = null
        mostrar(relogio, false)
        placas.forEach((p, k) => p.e.classList.toggle("foi", k === lado))
        const r = corrida.get(login)
        const a = r?.a
        if (empurrao) {
          gritar(empurrao === "torcida" ? `A torcida mandou: ${LADOS[lado].toLowerCase()}!` : "Foi na sorte!", "ganhou", 1500)
          await c.espera(1.1)
        }
        som?.rufo(1.1)
        const p = lugarDe(fila, lado)
        if (!a) return R.seguir()
        a.cara("grito2")
        c.desliza(...deFrente(p.z - 0.4, -0.5), 0.8)
        await c.espera(0.35)
        verPlacas(false)
        await plateia.pular(a, p, { giro: 0, alto: 0.75, dur: 0.6, cara: "grito2" })
        r.naPonte = fila + 1
        sons?.calar()
        a.tocar("em_pe", { transicao: 0.15 })
        c.corte(...suspense(p, a))
        const [so, sa] = suspense(p, a)
        c.desliza([so[0], so[1], so[2] - 0.3], sa, 31, SUSPENSE, "linear")
        const malha = paineis[fila][lado].malha
        await c.anima(SUSPENSE, (_, k) => (malha.position.y = -0.02 - Math.abs(Math.sin(k * 16)) * 0.012))
        malha.position.y = -0.02
        if (caiu) {
          som?.pararLaco(0.1)
          estilhacar(fila, lado)
          etiquetas.por(a, null)
          a.cara("grito").tocar("boiar", { vel: 3, transicao: 0.1 })
          a.solto = true
          r.saiu = true
          a.onde = "caindo"
          sons?.queda()
          const g0 = a.giro
          c.corte([p.x + 0.35, 3.1, p.z + 1.5], [p.x, -3, p.z], 46)
          await c.anima(1.7, (_, k) => ((a.pos.y = -11 * k ** 2.2), (a.giro = g0 + k * 3)), { fica: true })
          R.sumir(r)
          som?.oh(1)
          gritar(`${login} caiu`, "virou", 1300)
          await c.espera(1.2)
        } else {
          sons?.segura()
          paineis[fila][lado].malha.material.color.set("#ffd166")
          paineis[fila][lado].borda.material.color.set("#ffd166")
          a.cara("grito").tocar(um(["vibrar", "alegria"]), { transicao: 0.15 })
          c.corte(...deFrente(p.z - 0.1, -0.3))
          som?.aplauso(1.8, 0.7)
          gritar("Aguentou!", "ganhou", 1000)
          await c.espera(1.15)
        }
        placas.forEach((x) => x.e.classList.remove("foi"))
        R.seguir()
      },
    },
    async balanco() {
      c.corte(...GERAL())
    },
    passo(dt, t) {
      for (let i = cacos.length - 1; i >= 0; i--) {
        const x = cacos[i]
        x.v.y -= 9 * dt
        x.m.position.addScaledVector(x.v, dt)
        x.m.rotation.x += x.g.x * dt
        x.m.rotation.z += x.g.z * dt
        if (x.m.position.y < -14) x.m.removeFromParent(), cacos.splice(i, 1)
      }
      const j = R.jogo()
      if (piscando !== null)
        paineis.forEach((par, k) =>
          par.forEach((p) => {
            const luz = Math.max(0, Math.sin(t * 5 - k * 0.9)) ** 4
            p.borda.material.color.setRGB(0.5 + 0.5 * luz, 0.58 + 0.24 * luz, 0.75 - 0.35 * luz)
            p.malha.material.color.setRGB(0.55 + 1.5 * luz, 0.6 + 0.95 * luz, 0.75 - 0.35 * luz)
          }),
        )
      if (filaAgora !== null && paineis[filaAgora]) {
        const brilha = j?.fase === "vez" ? 0.62 + 0.38 * Math.sin(t * 5) : 0.8
        paineis[filaAgora].forEach((p, k) => {
          p.borda.material.opacity = brilha
          const q = c.naTela([k ? MEIO : -MEIO, 0.05, zDaFila(filaAgora) + 0.3])
          q.y = Math.min(q.y, 955)
          const s = limitar(1.05 - Math.abs(c.cam.olho.z - zDaFila(filaAgora) - 4.2) * 0.07, 0.55, 1.05)
          placas[k].e.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, 0) scale(${s.toFixed(3)})`
        })
      }
      if (fecha !== null) {
        const s = Math.max(0, Math.ceil((fecha - performance.now()) / 1000))
        if (s !== segundo) {
          segundo = s
          relogio.textContent = String(s)
          relogio.classList.toggle("acaba", s <= 3)
          if (s <= 5 && s > 0) sons?.tique()
        }
      }
    },
    estado: (j) => {
      const de = j.corrida.filter((p) => p.fora === null).length
      return [
        ["", "Fileira", `${Math.min(j.ponte?.filas ?? 0, (j.ponte?.feitas.length ?? 0) + 1)}/${j.ponte?.filas ?? 0}`],
        ["passou", "De pé", de],
        ["fora", "Caíram", j.corrida.filter((p) => p.fora?.prova === "vidro").length],
      ]
    },
  }
}
