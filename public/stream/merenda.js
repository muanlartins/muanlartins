// The Aula's snack break (Luan, 2026-12-12: "Hora da merenda na sala de aula… um 'break'… onde todo mundo tira um
// lanchinho da bolsa, variados e aleatórios"): the snacks, how one is drawn for each person, and each snack in 3D.
// Shared by the class (aula.html: every fan takes one out of their bag), the Sala dock (sala-painel.html: who got
// what) and the camera filters (lanche-na-mao.js: Luan's own, in his real hand).
//
// Every snack is built from code (three.js primitives and small canvas labels), in the fans' toon look with a navy
// outline, never a real brand's packet. Units: metres of a Klein Toon Chibi (the whole body is 0.96 high), held at
// the origin: the hand's grip is (0, 0, 0), +y up, the part that's bitten or sipped on top.

/** Rarity: how likely, its label and its colour (the plates and the dock's list). */
export const RARIDADES = {
  comum: { peso: 70, rotulo: "Comum", cor: "#f4f5f7" },
  raro: { peso: 24, rotulo: "Raro", cor: "#85a7ff" },
  lendario: { peso: 6, rotulo: "Lendário", cor: "#ffcf4a" },
}

/**
 * The snacks. `tipo`: "comer" (bitten: it gets smaller), "beber" (a straw: it doesn't). `tamanho`: how big in the
 * hand against the others (1 is an apple's ~10 cm, a chibi's caricature). Ids never change (the dock and the filters keep them), only names do.
 */
export const LANCHES = [
  { id: "pao_mortadela", nome: "Pão com mortadela", raridade: "comum", tipo: "comer" },
  { id: "biscoito", nome: "Biscoito recheado", raridade: "comum", tipo: "comer" },
  { id: "achocolatado", nome: "Achocolatado de caixinha", raridade: "comum", tipo: "beber" },
  { id: "suco", nome: "Suco de caixinha", raridade: "comum", tipo: "beber" },
  { id: "maca", nome: "Maçã", raridade: "comum", tipo: "comer" },
  { id: "banana", nome: "Banana", raridade: "comum", tipo: "comer" },
  { id: "salgadinho", nome: "Salgadinho", raridade: "comum", tipo: "comer" },
  { id: "pao_de_queijo", nome: "Pão de queijo", raridade: "comum", tipo: "comer" },
  { id: "coxinha", nome: "Coxinha", raridade: "raro", tipo: "comer" },
  { id: "brigadeiro", nome: "Brigadeiro", raridade: "raro", tipo: "comer" },
  { id: "pacoca", nome: "Paçoca", raridade: "raro", tipo: "comer" },
  { id: "sanduiche", nome: "Sanduíche natural", raridade: "raro", tipo: "comer" },
  { id: "pipoca", nome: "Pipoca", raridade: "raro", tipo: "comer" },
  { id: "miojo", nome: "Miojo cru com tempero", raridade: "lendario", tipo: "comer" },
  { id: "marmita", nome: "Marmita da vó", raridade: "lendario", tipo: "comer" },
  { id: "melancia", nome: "Melancia inteira", raridade: "lendario", tipo: "comer" },
  { id: "ovo", nome: "Ovo cozido", raridade: "lendario", tipo: "comer" },
]
export const LANCHE = Object.fromEntries(LANCHES.map((l) => [l.id, l]))
/** How big each one is held, against an apple's. */
const TAMANHO = { melancia: 1.9, marmita: 1.35, pipoca: 1.15, salgadinho: 1.1, banana: 1.1 }
export const tamanhoDe = (id) => TAMANHO[id] ?? 1

/** Forgot it at home (no snack: a sad face until a neighbour shares), out of every hundred. */
export const ESQUECEU = 5
/** A note from home with the snack, out of every hundred. */
export const BILHETE = 10
// Drafts for Luan (brand/voz.md: no emoji on the live's screens).
export const BILHETES = ["Come tudo, viu? Beijo, mãe", "Não troca o lanche com ninguém. Mãe", "Bom recreio. Te amo, mãe", "Lembra de beber água. Mãe", "Divide com o coleguinha. Mãe"]

/** A number in 0..1 from a string (a login and the break), the same every time. */
export function semente(texto) {
  let h = 2166136261
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

/**
 * What `login` takes out of their bag in the break that began at `desde`: { id, raridade, bilhete } or { esqueceu:
 * true }. The same login and break always draw the same, so the class, the dock and a reload agree. `ninguemEsquece`
 * for Luan (the teacher always brings his).
 */
export function sortearLanche(login, desde, { ninguemEsquece = false } = {}) {
  const r = semente(`${login}:${desde}`)
  if (!ninguemEsquece && r() * 100 < ESQUECEU) return { esqueceu: true }
  const total = Object.values(RARIDADES).reduce((s, x) => s + x.peso, 0)
  let k = r() * total
  let raridade = "comum"
  for (const [id, x] of Object.entries(RARIDADES)) {
    if (k < x.peso) {
      raridade = id
      break
    }
    k -= x.peso
  }
  const daqui = LANCHES.filter((l) => l.raridade === raridade)
  const l = daqui[Math.floor(r() * daqui.length)]
  const bilhete = r() * 100 < BILHETE ? BILHETES[Math.floor(r() * BILHETES.length)] : null
  return { id: l.id, raridade, bilhete }
}

// ---------- the snacks in 3D ----------

const NAVY = 0x001447
const telas = new Map()
function rotulo(THREE, chave, w, h, desenhar) {
  if (telas.has(chave)) return telas.get(chave)
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  desenhar(c.getContext("2d"), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  telas.set(chave, t)
  return t
}
const FONTE = "700 {px}px 'Space Grotesk', 'Arial Black', sans-serif"
const letra = (g, px) => (g.font = FONTE.replace("{px}", px))

/** A bit of a packet's label: a band, a word, a drawing. */
const ROTULOS = {
  achocolatado: (g, w, h) => {
    g.fillStyle = "#6b3b1f"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#f6efdd"
    g.beginPath()
    g.moveTo(0, h * 0.55)
    for (let x = 0; x <= w; x += 8) g.lineTo(x, h * 0.55 + Math.sin(x / 18) * 10)
    g.lineTo(w, h)
    g.lineTo(0, h)
    g.fill()
    g.fillStyle = "#f6efdd"
    letra(g, 44)
    g.textAlign = "center"
    g.fillText("CHOCO", w / 2, h * 0.36)
    g.fillStyle = "#6b3b1f"
    letra(g, 22)
    g.fillText("200 ml", w / 2, h * 0.86)
  },
  suco: (g, w, h) => {
    g.fillStyle = "#ff9b2e"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#3f9d4b"
    g.fillRect(0, h * 0.78, w, h * 0.22)
    g.fillStyle = "#ffd36b"
    g.beginPath()
    g.arc(w / 2, h * 0.5, w * 0.22, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = "#ff9b2e"
    g.lineWidth = 4
    for (let a = 0; a < 6; a++) {
      g.beginPath()
      g.moveTo(w / 2, h * 0.5)
      g.lineTo(w / 2 + Math.cos(a) * w * 0.2, h * 0.5 + Math.sin(a) * w * 0.2)
      g.stroke()
    }
    g.fillStyle = "#fff"
    letra(g, 40)
    g.textAlign = "center"
    g.fillText("SUCO", w / 2, h * 0.2)
  },
  salgadinho: (g, w, h) => {
    g.fillStyle = "#d8262f"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#ffcf4a"
    g.beginPath()
    for (let a = 0; a < 16; a++) {
      const r = a % 2 ? w * 0.18 : w * 0.34
      g.lineTo(w / 2 + Math.cos((a / 16) * Math.PI * 2) * r, h * 0.45 + Math.sin((a / 16) * Math.PI * 2) * r)
    }
    g.fill()
    g.fillStyle = "#d8262f"
    letra(g, 42)
    g.textAlign = "center"
    g.fillText("CROC!", w / 2, h * 0.49)
    g.fillStyle = "#fff"
    letra(g, 24)
    g.fillText("sabor queijo", w / 2, h * 0.86)
  },
  biscoito: (g, w, h) => {
    g.fillStyle = "#2f5bd6"
    g.fillRect(0, 0, w, h)
    for (const [x, y] of [[0.3, 0.45], [0.62, 0.55]]) {
      g.fillStyle = "#3b2214"
      g.beginPath()
      g.arc(w * x, h * y, w * 0.17, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = "#f6efdd"
      g.fillRect(w * (x - 0.17), h * y - 4, w * 0.34, 8)
    }
    g.fillStyle = "#fff"
    letra(g, 30)
    g.textAlign = "center"
    g.fillText("RECHEADO", w / 2, h * 0.2)
  },
  miojo: (g, w, h) => {
    g.fillStyle = "#f2d58a"
    g.fillRect(0, 0, w, h)
    g.strokeStyle = "#d9b25a"
    g.lineWidth = 5
    for (let y = 6; y < h; y += 12) {
      g.beginPath()
      for (let x = 0; x <= w; x += 6) g.lineTo(x, y + Math.sin(x / 7 + y) * 4)
      g.stroke()
    }
  },
  pipoca: (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#d8262f"
      g.fillRect((i * w) / 8, 0, w / 8 + 1, h)
    }
  },
  melancia: (g, w, h) => {
    g.fillStyle = "#3f9d4b"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#1f5f2c"
    for (let i = 0; i < 10; i++) {
      g.beginPath()
      for (let y = 0; y <= h; y += 8) g.lineTo((i * w) / 10 + Math.sin(y / 14 + i) * 6, y)
      for (let y = h; y >= 0; y -= 8) g.lineTo((i * w) / 10 + 14 + Math.sin(y / 14 + i) * 6, y)
      g.fill()
    }
  },
  mortadela: (g, w, h) => {
    g.fillStyle = "#f2a3a8"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#fbe1df"
    const r = semente("mortadela")
    for (let i = 0; i < 26; i++) {
      g.beginPath()
      g.arc(r() * w, r() * h, 4 + r() * 5, 0, Math.PI * 2)
      g.fill()
    }
  },
  granulado: (g, w, h) => {
    g.fillStyle = "#4a2716"
    g.fillRect(0, 0, w, h)
    const r = semente("granulado")
    for (let i = 0; i < 160; i++) {
      g.fillStyle = r() < 0.5 ? "#2a140b" : "#6b3b1f"
      g.save()
      g.translate(r() * w, r() * h)
      g.rotate(r() * 3)
      g.fillRect(-4, -1.5, 8, 3)
      g.restore()
    }
  },
  pintas: (g, w, h) => {
    g.fillStyle = "#f2c46b"
    g.fillRect(0, 0, w, h)
    const r = semente("pintas")
    g.fillStyle = "#d99a3e"
    for (let i = 0; i < 40; i++) {
      g.beginPath()
      g.arc(r() * w, r() * h, 2 + r() * 4, 0, Math.PI * 2)
      g.fill()
    }
  },
  farelo: (g, w, h) => {
    g.fillStyle = "#d9b37a"
    g.fillRect(0, 0, w, h)
    const r = semente("farelo")
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.5 ? "#c39a5e" : "#ead0a0"
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4)
    }
  },
  empanado: (g, w, h) => {
    g.fillStyle = "#d9893a"
    g.fillRect(0, 0, w, h)
    const r = semente("empanado")
    for (let i = 0; i < 220; i++) {
      g.fillStyle = r() < 0.5 ? "#b8691f" : "#efaa58"
      g.fillRect(r() * w, r() * h, 3 + r() * 3, 3 + r() * 3)
    }
  },
}

/**
 * Builds snack `id` as a THREE.Group (see the units above). `opcoes`: `toon(cor, mapa)` gives a material (a page's
 * own toon; by default MeshToonMaterial), `linha` the outline's width in its units (0 none).
 * Returns { grupo, comer(k) } where comer(k), 0..1, is how much of it is eaten (it shrinks from the top), and a
 * drink's straw stays.
 */
export function construirLanche(THREE, id, { toon = null, linha = 0.004, contorno = NAVY } = {}) {
  const grad = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 4, 1)
  grad.minFilter = grad.magFilter = THREE.NearestFilter
  grad.needsUpdate = true
  const mat = toon ?? ((cor, mapa) => new THREE.MeshToonMaterial({ color: mapa ? 0xffffff : cor, map: mapa ?? null, gradientMap: grad }))
  const tinta = new THREE.MeshBasicMaterial({ color: contorno, side: THREE.BackSide })
  const grupo = new THREE.Group()
  const corpo = new THREE.Group() // what's eaten (shrinks); the rest (a straw, a cup, a tray) stays
  grupo.add(corpo)
  const tex = (nome, w = 256, h = 256) => rotulo(THREE, nome, w, h, ROTULOS[nome])
  function parte(geo, cor, { p = [0, 0, 0], r = [0, 0, 0], s = null, mapa = null, pai = corpo, fino = false } = {}) {
    const m = new THREE.Mesh(geo, mat(cor, mapa))
    m.position.set(...p)
    m.rotation.set(...r)
    if (s) m.scale.set(...s)
    m.castShadow = true
    if (linha) {
      const casco = geo.clone()
      const pos = casco.attributes.position
      const nor = casco.attributes.normal
      const w = fino ? linha * 0.5 : linha
      for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + nor.getX(i) * w, pos.getY(i) + nor.getY(i) * w, pos.getZ(i) + nor.getZ(i) * w)
      m.add(new THREE.Mesh(casco, tinta))
    }
    pai.add(m)
    return m
  }
  const esfera = (r, n = 20) => new THREE.SphereGeometry(r, n, Math.round(n * 0.75))
  const cilindro = (r1, r2, h, n = 20, aberto = false) => new THREE.CylinderGeometry(r1, r2, h, n, 1, aberto)
  const caixa = (w, h, d) => new THREE.BoxGeometry(w, h, d)
  // a box with its label on its two big faces (front and back), the rest of the label's colour
  function caixaRotulada(w, h, d, nome, corLado, opts = {}) {
    const lado = mat(corLado)
    const frente = mat(0xffffff, tex(nome, 256, Math.round((256 * h) / w)))
    const m = new THREE.Mesh(caixa(w, h, d), [lado, lado, lado, lado, frente, frente])
    m.position.set(...(opts.p ?? [0, 0, 0]))
    m.castShadow = true
    if (linha) {
      const casco = new THREE.Mesh(caixa(w + linha * 2, h + linha * 2, d + linha * 2), tinta)
      m.add(casco)
    }
    ;(opts.pai ?? corpo).add(m)
    return m
  }
  function canudo(x, y, z, inclina = -0.25) {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.rotation.z = inclina
    parte(cilindro(0.004, 0.004, 0.07, 8), 0xffffff, { p: [0, 0.035, 0], pai: g, fino: true })
    parte(cilindro(0.0042, 0.0042, 0.012, 8), 0xe04848, { p: [0, 0.05, 0], pai: g, fino: true })
    parte(cilindro(0.0042, 0.0042, 0.012, 8), 0xe04848, { p: [0, 0.02, 0], pai: g, fino: true })
    grupo.add(g)
  }

  switch (id) {
    case "pao_mortadela":
      // a French roll cut open, the mortadela hanging out of it on every side
      parte(esfera(0.05), 0xe0a95f, { p: [0, 0.03, 0], s: [1.15, 0.42, 0.8] })
      parte(cilindro(0.062, 0.062, 0.014, 24), 0xffffff, { p: [0, 0.012, 0], s: [1.1, 1, 0.82], mapa: tex("mortadela") })
      parte(esfera(0.05), 0xd99a50, { p: [0, -0.002, 0], s: [1.15, 0.3, 0.8] })
      corpo.rotation.x = 0.35
      break
    case "biscoito": {
      caixaRotulada(0.075, 0.1, 0.028, "biscoito", 0x2f5bd6, { p: [0, -0.01, 0], pai: grupo })
      for (const [x, y, a] of [[-0.016, 0.05, 0.15], [0.016, 0.044, -0.1]]) {
        const b = new THREE.Group()
        b.position.set(x, y, 0)
        b.rotation.set(Math.PI / 2, 0, a)
        parte(cilindro(0.026, 0.026, 0.007, 20), 0x3b2214, { p: [0, -0.006, 0], pai: b })
        parte(cilindro(0.024, 0.024, 0.005, 20), 0xf6efdd, { p: [0, 0, 0], pai: b })
        parte(cilindro(0.026, 0.026, 0.007, 20), 0x3b2214, { p: [0, 0.006, 0], pai: b })
        corpo.add(b)
      }
      break
    }
    case "achocolatado":
    case "suco":
      caixaRotulada(0.055, 0.09, 0.036, id, id === "suco" ? 0xff9b2e : 0x6b3b1f, { p: [0, 0.02, 0], pai: grupo })
      canudo(0.012, 0.065, 0)
      break
    case "maca":
      parte(esfera(0.045), 0xd8262f, { p: [0, 0.03, 0], s: [1, 0.92, 1] })
      parte(cilindro(0.003, 0.004, 0.024, 6), 0x6b3b1f, { p: [0.002, 0.08, 0], r: [0, 0, -0.2], fino: true })
      parte(esfera(0.012, 10), 0x3f9d4b, { p: [0.014, 0.08, 0], s: [1.4, 0.35, 0.7], r: [0, 0, 0.5], fino: true })
      break
    case "banana": {
      const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0.018, -0.07, 0), new THREE.Vector3(-0.006, -0.02, 0), new THREE.Vector3(-0.008, 0.035, 0), new THREE.Vector3(0.016, 0.085, 0)])
      parte(new THREE.TubeGeometry(curva, 24, 0.016, 10, false), 0xffd94a)
      parte(esfera(0.0165, 10), 0xffd94a, { p: [0.016, 0.085, 0] })
      parte(cilindro(0.005, 0.008, 0.018, 8), 0x6b4a1f, { p: [0.019, -0.078, 0], r: [0, 0, 0.4], fino: true })
      break
    }
    case "salgadinho":
      caixaRotulada(0.085, 0.11, 0.032, "salgadinho", 0xd8262f, { p: [0, 0.0, 0], pai: grupo })
      for (let i = 0; i < 5; i++) parte(new THREE.TorusGeometry(0.009, 0.0045, 6, 10, Math.PI * 1.4), 0xffa13a, { p: [-0.028 + i * 0.014, 0.06 + (i % 2) * 0.006, 0], r: [i, i * 2, i * 0.7], fino: true })
      break
    case "pao_de_queijo":
      parte(esfera(0.037), 0xffffff, { p: [0, 0.025, 0], s: [1, 0.82, 1], mapa: tex("pintas") })
      break
    case "coxinha": {
      const perfil = [[0, -0.02], [0.03, -0.017], [0.04, 0], [0.036, 0.022], [0.024, 0.045], [0.011, 0.065], [0.003, 0.075], [0, 0.077]]
      parte(new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), 20), 0xffffff, { p: [0, 0.01, 0], mapa: tex("empanado") })
      break
    }
    case "brigadeiro":
      parte(cilindro(0.03, 0.022, 0.02, 16), 0x8a4a2a, { p: [0, 0.0, 0], pai: grupo })
      parte(esfera(0.028), 0xffffff, { p: [0, 0.03, 0], mapa: tex("granulado") })
      break
    case "pacoca":
      // the round one, in its paper, standing up
      parte(cilindro(0.032, 0.03, 0.026, 20), 0xffffff, { p: [0, 0.035, 0], r: [Math.PI / 2, 0, 0], mapa: tex("farelo") })
      break
    case "sanduiche": {
      // a triangle cut, standing on its point: bread, lettuce, tomato, cheese, bread
      const fatia = (cor, z, h, r = 0.055) => parte(new THREE.CylinderGeometry(r, r, h, 3), cor, { p: [0, 0.03, z], r: [Math.PI / 2, Math.PI / 2, 0] })
      fatia(0xf3e3c0, -0.02, 0.014)
      fatia(0x6cc04a, -0.009, 0.008, 0.059)
      fatia(0xd8262f, -0.001, 0.008, 0.05)
      fatia(0xffd94a, 0.007, 0.006, 0.057)
      fatia(0xf3e3c0, 0.018, 0.014)
      corpo.rotation.y = 0.9
      break
    }
    case "pipoca":
      parte(cilindro(0.04, 0.03, 0.09, 20), 0xffffff, { p: [0, 0.0, 0], mapa: tex("pipoca"), pai: grupo })
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 * 2.3
        const rr = 0.012 + (i % 3) * 0.009
        parte(new THREE.IcosahedronGeometry(0.011 + (i % 2) * 0.003, 0), 0xfff6d8, { p: [Math.cos(a) * rr, 0.05 + (i % 4) * 0.006, Math.sin(a) * rr], r: [i, i * 1.7, 0], fino: true })
      }
      break
    case "miojo":
      parte(caixa(0.09, 0.03, 0.07), 0xffffff, { p: [0, 0.02, 0], mapa: tex("miojo"), r: [0.4, 0, 0] })
      parte(caixa(0.032, 0.004, 0.026), 0xff7a1a, { p: [0.01, 0.042, 0.004], r: [0.4, 0.3, 0], fino: true })
      break
    case "marmita":
      parte(caixa(0.13, 0.04, 0.095), 0xc9ccd6, { p: [0, 0, 0], pai: grupo })
      parte(caixa(0.06, 0.012, 0.085), 0xf6f3ea, { p: [-0.032, 0.024, 0] })
      parte(caixa(0.06, 0.012, 0.085), 0x5a2e1c, { p: [0.032, 0.024, 0] })
      parte(cilindro(0.022, 0.022, 0.004, 16), 0xfdfbf3, { p: [0.03, 0.032, 0.012], fino: true })
      parte(esfera(0.01, 10), 0xffb020, { p: [0.03, 0.035, 0.012], s: [1, 0.5, 1], fino: true })
      parte(caixa(0.13, 0.004, 0.095), 0xc9ccd6, { p: [0, 0.07, -0.06], r: [-1.2, 0, 0], pai: grupo, fino: true })
      break
    case "melancia":
      parte(esfera(0.085, 24), 0xffffff, { p: [0, 0.04, 0], s: [1.25, 1, 1], mapa: tex("melancia") })
      break
    case "ovo":
      parte(esfera(0.026), 0xfbf8ef, { p: [0, 0.03, 0], s: [1, 1.3, 1] })
      break
    default:
      parte(esfera(0.04), 0xcccccc)
  }
  let comido = 0
  const ajuste = new THREE.Box3()
  return {
    grupo,
    /** k of it eaten (0..1): the part that's eaten shrinks to a last bite. */
    comer(k) {
      if (LANCHE[id]?.tipo === "beber") return
      comido = Math.max(0, Math.min(1, k))
      const e = 1 - comido * 0.65
      corpo.scale.setScalar(e)
    },
    get comido() {
      return comido
    },
    caixa() {
      return ajuste.setFromObject(grupo)
    },
    descartar() {
      grupo.traverse((o) => {
        if (!o.isMesh) return
        o.geometry.dispose()
        for (const m of [o.material].flat()) if (m !== tinta && !toon) m.dispose()
      })
      tinta.dispose()
      grad.dispose()
    },
  }
}
