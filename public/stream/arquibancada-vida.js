// The stand's own life (leila_m_30's idea, 2026-12-18; Luan: "dar um pouco mais de vida e naturalidade aos
// personagens", "não virar bagunça", the stand never pulling the eye off the game): what arquibancada3d.js needs to
// draw it, besides the fans' own pictures (torcedor3d/sequencias.js's moves): the snacks in their hands, the vendors who
// sell them along the row with their trays, the popcorn flying on a goal, the Zzz over whoever dozes off and the
// "volto já" on an empty seat. Who does what, and when, is arquibancada3d.js's (its "A vida" section).
//
// Everything here is drawn on the stand's own canvas in its units: `k` is the pixels of one unit of the fan's frame
// (a bust is 4.6 units tall), so a snack keeps its size against a face however many people there are.
import { CORES_VIP, ITENS_VIP, desenharItemVip } from "./camarote.js"
import { codigoDe } from "./torcedor3d/receita.js"

const NAVY = "#001447"
const KLEIN = "#002fa7"
const PAPEL = "#f4f5f7"

/** What a vendor sells, how it's eaten (`come`, held at the chest and bitten, or `bebe`, sipped) and its vendor. */
export const ITENS = {
  pipoca: { nome: "Pipoca", jeito: "come", grito: ["Olha a pipoca!", "Pipoca quentinha!", "Pipoca, pipoca!"], cor: "#d6332b" },
  hamburguer: { nome: "Hambúrguer", jeito: "come", grito: ["Olha o hambúrguer!", "Hambúrguer, hambúrguer!", "Tem hambúrguer!"], cor: "#e8a33c" },
  refri: { nome: "Refri", jeito: "bebe", grito: ["Olha o refri!", "Refri gelado!", "Refri, refri!"], cor: "#1f7fd6" },
  pizza: { nome: "Pizza", jeito: "come", grito: ["Olha a pizza!", "Pizza quentinha!", "Pedaço de pizza!"], cor: "#2f9e5b" },
  // 2026-12-29 (Luan): sushi, a juice of any flavour, and a beer whoever sells it asks an ID for
  sushi: { nome: "Sushi", jeito: "come", grito: ["Olha o sushi!", "Sushi fresquinho!", "Sushi, sushi!"], cor: "#1b1f2c" },
  suco: { nome: "Suco", jeito: "bebe", grito: ["Olha o suco!", "Suco natural!", "Suco de tudo que é sabor!"], cor: "#e8631a" },
  cerveja: { nome: "Cerveja", jeito: "bebe", grito: ["Olha a gelada!", "Cerveja, só pra maiores!", "Documento na mão, hein!"], cor: "#b8740f" },
}
/** What a vendor walks along with (what whoever the beer refuses gets, ACHOCOLATADO, has no vendor of its own). */
export const TIPOS = Object.keys(ITENS)
export const ACHOCOLATADO = "achocolatado"

/** The juice's flavours: "suco:uva" is an item, drawn in its colour. */
export const SABORES = {
  laranja: ["laranja", "#f59a1b"], uva: ["uva", "#6d2f8f"], morango: ["morango", "#e23a4e"], limao: ["limão", "#b9d64a"],
  maracuja: ["maracujá", "#f2b90f"], abacaxi: ["abacaxi", "#f7dc4b"], melancia: ["melancia", "#f0524f"], manga: ["manga", "#f78f1e"],
  goiaba: ["goiaba", "#ea6a7a"], caju: ["caju", "#f3c46a"], acerola: ["acerola", "#d8312a"], acai: ["açaí", "#3d1f4d"],
  melao: ["melão", "#cfe08a"], pessego: ["pêssego", "#f7a773"], maca: ["maçã", "#d9b23c"], verde: ["couve com limão", "#4c9a3a"],
}
const APELIDOS_DE_SABOR = { detox: "verde", couve: "verde", mexerica: "laranja", tangerina: "laranja", limonada: "limao" }
/** The flavour someone asked for ("!suco de maracujá" → "maracuja"), or null. */
export function saborDe(texto) {
  for (const w of String(texto ?? "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").split(/[^a-z]+/)) {
    const s = APELIDOS_DE_SABOR[w] ?? w
    if (Object.hasOwn(SABORES, s)) return s
  }
  return null
}
export const tipoDe = (item) => String(item).split(":")[0]
export const bebida = (item) => tipoDe(item) === ACHOCOLATADO || (ITENS[tipoDe(item)] ?? ITENS_VIP[tipoDe(item)])?.jeito === "bebe"
const corDoSuco = (item) => SABORES[String(item).split(":")[1]]?.[1] ?? SABORES.laranja[1]

// The beer's ID check. A draw, never the viewer's real age: nobody is asked it, nothing is kept (the page says so too).
// Whoever is turned away comes back in a false moustache.
export const DOCUMENTOS = {
  passa: [["RG", "Nasceu em 1987"], ["Boletos", "Cinco, todos pagos"], ["Exame", "Joelho de 40 anos"], ["RG", "Viu o penta ao vivo"], ["Carnê", "12x sem juros"], ["Agenda", "Dorme às 21h30"]],
  barra: [["Creche", "Turma do Jardim II"], ["RG", "Feito de giz de cera"], ["RG", "Nasceu ontem"], ["Carteirinha", "Clube da Chupeta"], ["Bilhete", "“Minha mãe deixou”"], ["RG", "A foto é do pai"]],
  disfarce: [["RG", "Sr. Adulto da Silva"], ["Crachá", "Gerente de Boletos"], ["RG", "Idade: sim"]],
}

// --- The vendors: characters of the kit, like any fan (their look is a recipe; the oven bakes them the same way) ---
// Caps, aprons and shirts of the vendor's colour, so each reads as "the popcorn one" from across the stand.
const corpo = (feminino, forte, cheinho = 0) => ({ feminino, forte, cheinho, altura: 1, cabeca: 1, barriga: cheinho * 0.6, quadril: 0, pernas: 0, compacto: 0 })
const rosto = (olhos, boca, sobrancelha = "reta", marcas = []) => ({ olhos, iris: "simples", sobrancelha, cilios: "nenhum", nariz: "ponto", boca, marcas, corOlhos: "#3b2a20", corSobrancelha: "#2b211d", olhosTam: 0, narizTam: 0, queixo: 0, bochecha: 0 })
const RECEITAS = {
  pipoca: {
    v: 1, pele: "#c68a5e", corpo: corpo(0.1, 0.4, 0.5), rosto: rosto("redondo", "sorriso", "grossa", ["bigode-curto"]),
    pecas: {
      cabelo: { id: "cabelo-curto", cores: ["#2b211d", "#2b211d"] },
      chapeu: { id: "bone", cores: ["#d6332b", PAPEL] },
      cima: { id: "camiseta-listras-largas", cores: ["#d6332b", PAPEL] },
      baixo: { id: "calca", cores: ["#3b3f4c", "#3b3f4c"] },
      pes: { id: "tenis", cores: [PAPEL, "#d6332b"] },
    },
    livre: [],
  },
  hamburguer: {
    v: 1, pele: "#f2c9a8", corpo: corpo(0.85, 0.2), rosto: rosto("sereno", "sorriso"),
    pecas: {
      cabelo: { id: "cabelo-rabo", cores: ["#7a4f2e", "#7a4f2e"] },
      chapeu: { id: "bone", cores: ["#e8a33c", "#c0392b"] },
      cima: { id: "camiseta", cores: ["#e8a33c", "#c0392b"] },
      baixo: { id: "calca", cores: ["#3b3f4c", "#3b3f4c"] },
      pes: { id: "tenis", cores: [PAPEL, "#c0392b"] },
    },
    livre: [],
  },
  refri: {
    v: 1, pele: "#8d5a3a", corpo: corpo(0.2, 0.5), rosto: rosto("redondo", "sorriso"),
    pecas: {
      cabelo: { id: "cabelo-black", cores: ["#17181d", "#17181d"] },
      chapeu: { id: "bone", cores: ["#1f7fd6", PAPEL] },
      cima: { id: "camiseta-gola-v", cores: ["#1f7fd6", PAPEL] },
      baixo: { id: "bermuda", cores: ["#3b3f4c", "#3b3f4c"] },
      pes: { id: "tenis", cores: [PAPEL, "#1f7fd6"] },
    },
    livre: [],
  },
  pizza: {
    v: 1, pele: "#e9b48a", corpo: corpo(0.15, 0.3, 0.8), rosto: rosto("redondo", "sorriso", "grossa"),
    pecas: {
      cabelo: { id: "cabelo-curto", cores: ["#17181d", "#17181d"] },
      chapeu: { id: "chapeu-cozinheiro", cores: [PAPEL, PAPEL] },
      cima: { id: "camisa-com-colete", cores: [PAPEL, "#2f9e5b", "#d6332b"] },
      pescoco: { id: "lenco-pescoco", cores: ["#d6332b"] },
      baixo: { id: "calca", cores: ["#3b3f4c", "#3b3f4c"] },
      pes: { id: "tenis", cores: [PAPEL, "#2f9e5b"] },
    },
    livre: [],
  },
  sushi: {
    v: 1, pele: "#f0c8a4", corpo: corpo(0.2, 0.3), rosto: rosto("fino", "sorriso", "reta", ["cavanhaque-curto"]),
    pecas: {
      cabelo: { id: "coque-com-risca", cores: ["#17181d", "#17181d"] },
      cima: { id: "tunica-cruzada", cores: [PAPEL, "#1b2a55", "#1b2a55"] },
      baixo: { id: "calca", cores: ["#1b2a55", "#1b2a55"] },
      pes: { id: "tenis", cores: ["#1b1f2c", PAPEL] },
    },
    livre: [],
  },
  suco: {
    v: 1, pele: "#a86a42", corpo: corpo(0.9, 0.2, 0.3), rosto: rosto("grande", "sorriso", "arqueada"),
    pecas: {
      cabelo: { id: "cabelo-cachos", cores: ["#3a2218", "#3a2218"] },
      chapeu: { id: "fita-de-laco", cores: ["#4c9a3a", "#4c9a3a"] },
      cima: { id: "camiseta-gola-v", cores: ["#f59a1b", "#4c9a3a"] },
      baixo: { id: "short", cores: ["#4c9a3a", "#4c9a3a"] },
      pes: { id: "tenis", cores: [PAPEL, "#f59a1b"] },
    },
    livre: [],
  },
  cerveja: {
    v: 1, pele: "#efc3a0", corpo: corpo(0, 0.7, 0.9), rosto: rosto("redondo", "larga", "grossa", ["bigode-curto"]),
    pecas: {
      cabelo: { id: "cabelo-curto", cores: ["#8a4a1f", "#8a4a1f"] },
      chapeu: { id: "chapeu-de-aba-curta", cores: ["#2f5d3a", "#b8740f"] },
      cima: { id: "camiseta-com-suspensorio", cores: [PAPEL, "#2f5d3a", "#b8740f"] },
      baixo: { id: "bermuda", cores: ["#5b3a22", "#5b3a22"] },
      pes: { id: "tenis", cores: ["#5b3a22", PAPEL] },
    },
    livre: [],
  },
}
/** Each vendor's character, as the creator's code (personagem.js draws it as any fan's). */
export const VENDEDORES = Object.fromEntries(TIPOS.map((t) => [t, codigoDe(RECEITAS[t])]))

// --- The snacks, drawn flat in the stand's shapes (straight lines, 45° cuts) --------------------------------------
function poli(g, pts, cor) {
  g.beginPath()
  for (const [x, y] of pts) g.lineTo(x, y)
  g.closePath()
  g.fillStyle = cor
  g.fill()
}
const contorno = (g, pts, larg = 1.5) => {
  g.beginPath()
  for (const [x, y] of pts) g.lineTo(x, y)
  g.closePath()
  g.lineWidth = larg
  g.strokeStyle = NAVY
  g.stroke()
}

/** A sushi roll seen from the front: the seaweed, the rice, the fish. */
function rolinho(g, x, y, r) {
  for (const [f, cor] of [[1, "#17301f"], [0.78, PAPEL], [0.36, "#f58a5c"]]) {
    g.beginPath()
    g.arc(x, y, r * f, 0, Math.PI * 2)
    g.fillStyle = cor
    g.fill()
  }
}

/**
 * A snack (or the phone) centred on (x, y), `u` px a unit: popcorn in its striped box, a burger, a cup of soda with a
 * straw, a slice of pizza, a phone lit. `mordido`: how much is gone (0…1; the burger and the pizza lose a corner, the
 * popcorn its top, the cup goes lighter).
 */
export function desenharItem(g, completo, x, y, u, { mordido = 0, alpha = 1, rot = 0 } = {}) {
  const item = tipoDe(completo)
  g.save()
  g.globalAlpha *= alpha
  g.translate(x, y)
  if (rot) g.rotate(rot)
  const s = u * 0.62
  g.scale(s, s)
  if (item === "pipoca") {
    // the box narrowing to its foot, red and paper stripes, popcorn heaped over the top
    const caixa = [[-0.9, -0.6], [0.9, -0.6], [0.65, 1.1], [-0.65, 1.1]]
    poli(g, caixa, PAPEL)
    for (let i = 0; i < 3; i++) {
      const a = -0.9 + i * 0.6
      const b = a + 0.3
      const pe = (t) => t * (0.65 / 0.9)
      poli(g, [[a, -0.6], [b, -0.6], [pe(b), 1.1], [pe(a), 1.1]], "#d6332b")
    }
    contorno(g, caixa, 0.09)
    const monte = Math.max(0, 1 - mordido)
    if (monte > 0)
      for (const [px, py, r] of [[-0.55, -0.7, 0.32], [-0.15, -0.85, 0.36], [0.3, -0.78, 0.34], [0.62, -0.66, 0.28], [0.08, -1.12, 0.3], [-0.38, -1.02, 0.26], [0.42, -1.06, 0.26]].slice(0, Math.ceil(7 * monte))) {
        g.beginPath()
        g.arc(px, py + 0.1 * (1 - monte), r, 0, Math.PI * 2)
        g.fillStyle = "#fff6d6"
        g.fill()
        g.lineWidth = 0.06
        g.strokeStyle = "#e3c27a"
        g.stroke()
      }
  } else if (item === "hamburguer") {
    // bun, lettuce, meat, cheese, bun; a bite out of the right
    const corte = mordido > 0.3 ? 0.5 : 0
    poli(g, [[-1, -0.2], [-0.8, -0.75], [0.8 - corte * 0.4, -0.75], [1 - corte, -0.2]], "#e8a33c")
    poli(g, [[-1.05, -0.2], [1.05 - corte, -0.2], [0.9 - corte, 0.05], [-0.9, 0.05]], "#3fae4a")
    poli(g, [[-0.95, 0.05], [0.95 - corte, 0.05], [0.95 - corte, 0.4], [-0.95, 0.4]], "#6b3a22")
    poli(g, [[-1, 0.3], [1 - corte, 0.3], [0.7 - corte, 0.5], [-0.7, 0.5]], "#f5c518")
    poli(g, [[-0.95, 0.45], [0.95 - corte, 0.45], [0.8 - corte, 0.8], [-0.8, 0.8]], "#d9902f")
    contorno(g, [[-1, -0.2], [-0.8, -0.75], [0.8 - corte * 0.4, -0.75], [1 - corte, -0.2], [0.95 - corte, 0.45], [0.8 - corte, 0.8], [-0.8, 0.8], [-0.95, 0.45]], 0.09)
    g.fillStyle = PAPEL
    for (const [px, py] of [[-0.4, -0.55], [0.1, -0.6], [0.45, -0.45]]) g.fillRect(px, py, 0.12, 0.07)
  } else if (item === "refri") {
    // a cup, its lid and a straw; it lightens as it empties
    const copo = [[-0.7, -0.7], [0.7, -0.7], [0.5, 1.15], [-0.5, 1.15]]
    poli(g, copo, mordido > 0.6 ? "#7fb6ea" : "#1f7fd6")
    poli(g, [[-0.62, 0.05], [0.62, 0.05], [0.56, 0.55], [-0.56, 0.55]], PAPEL)
    contorno(g, copo, 0.09)
    poli(g, [[-0.85, -0.95], [0.85, -0.95], [0.75, -0.7], [-0.75, -0.7]], PAPEL)
    contorno(g, [[-0.85, -0.95], [0.85, -0.95], [0.75, -0.7], [-0.75, -0.7]], 0.08)
    poli(g, [[0.08, -0.95], [0.24, -0.95], [0.62, -1.75], [0.46, -1.75]], "#d6332b")
  } else if (item === "pizza") {
    // a slice, its point down, the crust on top; bites take the point
    const ponta = 1.2 - Math.min(0.9, mordido * 1.1)
    const fatia = [[-0.95, -0.7], [0.95, -0.7], [ponta * 0.12, ponta], [-ponta * 0.12, ponta]]
    poli(g, fatia, "#f5c518")
    poli(g, [[-1.05, -1], [1.05, -1], [0.95, -0.62], [-0.95, -0.62]], "#c47a2c")
    contorno(g, [[-1.05, -1], [1.05, -1], [0.95, -0.62], [ponta * 0.12, ponta], [-ponta * 0.12, ponta], [-0.95, -0.62]], 0.09)
    g.fillStyle = "#c0392b"
    for (const [px, py] of [[-0.45, -0.35], [0.3, -0.4], [-0.05, 0.1]].filter(([, py]) => py < ponta - 0.15)) {
      g.beginPath()
      g.arc(px, py, 0.17, 0, Math.PI * 2)
      g.fill()
    }
  } else if (item === "grao") {
    // a few kernels between the fingers, on their way to the mouth
    for (const [px, py, r] of [[-0.15, 0, 0.28], [0.2, -0.1, 0.25], [0.02, -0.32, 0.22]]) {
      g.beginPath()
      g.arc(px, py, r, 0, Math.PI * 2)
      g.fillStyle = "#fff6d6"
      g.fill()
      g.lineWidth = 0.06
      g.strokeStyle = "#e3c27a"
      g.stroke()
    }
  } else if (item === "sushi") {
    // a dark tray with two rolls and a salmon nigiri; they go one by one
    const pecas = Math.ceil(3 * (1 - mordido))
    if (pecas > 2) {
      poli(g, [[0.32, -0.05], [1.12, -0.05], [1.18, 0.3], [0.26, 0.3]], PAPEL)
      poli(g, [[0.2, -0.32], [1.16, -0.32], [1.26, 0], [0.12, 0]], "#f58a5c")
      for (const px of [0.42, 0.72, 1]) poli(g, [[px, -0.32], [px + 0.09, -0.32], [px + 0.03, 0], [px - 0.06, 0]], "#ffd2ba")
      contorno(g, [[0.2, -0.32], [1.16, -0.32], [1.26, 0], [1.18, 0.3], [0.26, 0.3], [0.12, 0]], 0.08)
    }
    if (pecas > 1) rolinho(g, -0.18, 0.02, 0.36)
    if (pecas > 0) rolinho(g, -0.88, 0.02, 0.36)
    const bandeja = [[-1.4, 0.32], [1.4, 0.32], [1.2, 0.68], [-1.2, 0.68]]
    poli(g, bandeja, "#a3241f")
    poli(g, [[-1.4, 0.32], [1.4, 0.32], [1.35, 0.42], [-1.35, 0.42]], "#d6532f")
    contorno(g, bandeja, 0.09)
  } else if (item === "hashi") {
    // the chopsticks with a roll between them, on its way up
    for (const [a, b] of [[-0.04, 0.1], [0.14, 0.26]]) {
      g.beginPath()
      g.moveTo(0.95 + a, 1.05)
      g.lineTo(-0.3 + b, -0.35)
      g.lineWidth = 0.13
      g.strokeStyle = "#d9a45b"
      g.stroke()
    }
    rolinho(g, -0.3, -0.42, 0.38)
  } else if (item === "suco") {
    // a tall clear glass in the fruit's colour, a slice on its edge and a straw
    const cor = corDoSuco(completo)
    const copo = [[-0.62, -0.85], [0.62, -0.85], [0.46, 1.15], [-0.46, 1.15]]
    poli(g, copo, "rgba(244,245,247,.55)")
    const y0 = -0.6 + mordido * 1.45
    const l = (yy) => 0.62 - (0.16 * (yy + 0.85)) / 2
    poli(g, [[-l(y0) + 0.05, y0], [l(y0) - 0.05, y0], [0.42, 1.08], [-0.42, 1.08]], cor)
    poli(g, [[-0.42, -0.6], [-0.24, -0.6], [-0.2, 0.9], [-0.33, 0.9]], "rgba(255,255,255,.4)")
    contorno(g, copo, 0.09)
    poli(g, [[-0.02, 0.2], [0.13, 0.2], [0.4, -1.65], [0.25, -1.65]], KLEIN)
    g.beginPath()
    g.arc(-0.6, -0.9, 0.42, 0, Math.PI * 2)
    g.fillStyle = PAPEL
    g.fill()
    g.beginPath()
    g.arc(-0.6, -0.9, 0.33, 0, Math.PI * 2)
    g.fillStyle = cor
    g.fill()
    g.lineWidth = 0.07
    g.strokeStyle = NAVY
    g.beginPath()
    g.arc(-0.6, -0.9, 0.42, 0, Math.PI * 2)
    g.stroke()
  } else if (item === "cerveja") {
    // a mug, its handle, the foam over the rim; the beer goes down, the foam with it
    g.lineWidth = 0.26
    g.strokeStyle = NAVY
    g.strokeRect(0.6, -0.42, 0.55, 0.95)
    g.lineWidth = 0.12
    g.strokeStyle = "#dfe6f2"
    g.strokeRect(0.6, -0.42, 0.55, 0.95)
    const caneca = [[-0.75, -0.75], [0.72, -0.75], [0.72, 1.05], [-0.75, 1.05]]
    poli(g, caneca, "#dfe6f2")
    const y0 = -0.62 + mordido * 1.45
    poli(g, [[-0.66, y0], [0.63, y0], [0.63, 0.96], [-0.66, 0.96]], "#f2a71b")
    for (const px of [-0.42, -0.02, 0.36]) if (y0 < 0.6) poli(g, [[px, y0 + 0.3], [px + 0.11, y0 + 0.3], [px + 0.11, 0.8], [px, 0.8]], "#ffd36b")
    contorno(g, caneca, 0.09)
    g.fillStyle = PAPEL
    for (const [px, r] of [[-0.52, 0.27], [-0.15, 0.32], [0.24, 0.3], [0.52, 0.24]]) {
      g.beginPath()
      g.arc(px, y0 - 0.1, r, 0, Math.PI * 2)
      g.fill()
      if (mordido < 0.2) {
        g.lineWidth = 0.07
        g.strokeStyle = NAVY
        g.beginPath()
        g.arc(px, y0 - 0.1, r, Math.PI * 1.1, Math.PI * 1.9)
        g.stroke()
      }
    }
  } else if (item === ACHOCOLATADO) {
    // a little carton with its straw: the door's consolation
    const caixa = [[-0.6, -0.65], [0.6, -0.65], [0.6, 1.05], [-0.6, 1.05]]
    poli(g, caixa, "#8a4f2a")
    poli(g, [[-0.6, 0.05], [0.6, -0.25], [0.6, 0.45], [-0.6, 0.75]], PAPEL)
    poli(g, [[-0.6, -0.65], [0.6, -0.65], [0.45, -0.95], [-0.45, -0.95]], "#b8763f")
    contorno(g, [[-0.6, -0.65], [-0.45, -0.95], [0.45, -0.95], [0.6, -0.65], [0.6, 1.05], [-0.6, 1.05]], 0.09)
    poli(g, [[0.1, -0.85], [0.24, -0.85], [0.42, -1.6], [0.28, -1.6]], "#e23a4e")
  } else if (item === "documento") {
    poli(g, [[-0.8, -0.55], [0.8, -0.55], [0.8, 0.55], [-0.8, 0.55]], "#bfe3c4")
    contorno(g, [[-0.8, -0.55], [0.8, -0.55], [0.8, 0.55], [-0.8, 0.55]], 0.1)
    poli(g, [[-0.62, -0.35], [-0.12, -0.35], [-0.12, 0.35], [-0.62, 0.35]], KLEIN)
    poli(g, [[0.05, -0.25], [0.6, -0.25], [0.6, -0.1], [0.05, -0.1]], NAVY)
    poli(g, [[0.05, 0.08], [0.5, 0.08], [0.5, 0.23], [0.05, 0.23]], NAVY)
  } else if (item === "celular") {
    poli(g, [[-0.42, -0.85], [0.42, -0.85], [0.42, 0.85], [-0.42, 0.85]], "#1b1f2c")
    poli(g, [[-0.32, -0.7], [0.32, -0.7], [0.32, 0.62], [-0.32, 0.62]], "#85a7ff")
  } else desenharItemVip(g, item, mordido)
  g.restore()
}

/** The colours a snack flies apart in on a goal (popcorn's white puffs, the rest in its own). */
export const MIGALHAS = {
  pipoca: ["#fff6d6", "#fff6d6", "#f5e1a4", "#d6332b"],
  hamburguer: ["#e8a33c", "#3fae4a", "#6b3a22", "#f5c518"],
  refri: ["#7fb6ea", "#1f7fd6", PAPEL],
  pizza: ["#f5c518", "#c0392b", "#c47a2c"],
  sushi: [PAPEL, "#17301f", "#f58a5c", PAPEL],
  suco: ["#f59a1b", "#f7dc4b", PAPEL],
  cerveja: ["#f2a71b", PAPEL, "#ffd36b"],
  achocolatado: ["#8a4f2a", "#b8763f", PAPEL],
}
/** An item's own (a juice's are its flavour's). */
export const migalhasDe = (item) => (tipoDe(item) === "suco" ? [corDoSuco(item), corDoSuco(item), PAPEL] : MIGALHAS[tipoDe(item)] ?? CORES_VIP[tipoDe(item)] ?? MIGALHAS.pipoca)

/**
 * A vendor's tray hanging at their chest: a box of their colour with its snacks standing in it and its name on the
 * front, cut at 45°, the strap up to the shoulders. (x, y): the box's top middle.
 */
export function desenharBandeja(g, tipo, x, y, u, { pescoco = null } = {}) {
  const it = ITENS[tipo]
  // As wide as its name needs (HAMBÚRGUER is the longest), never narrower than its three snacks.
  const fonte = `700 ${Math.max(10, Math.round(u * 0.62))}px "Space Grotesk", sans-serif`
  g.font = fonte
  const w = Math.max(u * 3.4, g.measureText(it.nome.toUpperCase()).width + u * 1.1)
  const h = u * 1.05
  if (pescoco) {
    g.strokeStyle = NAVY
    g.lineWidth = Math.max(1.5, u * 0.12)
    g.beginPath()
    g.moveTo(x - w * 0.42, y)
    g.lineTo(pescoco.x - u * 0.35, pescoco.y)
    g.moveTo(x + w * 0.42, y)
    g.lineTo(pescoco.x + u * 0.35, pescoco.y)
    g.stroke()
  }
  // (the juices: three of the flavours, so the tray shows there's a choice)
  const naBandeja = tipo === "suco" ? ["suco:uva", "suco:laranja", "suco:limao"] : [tipo, tipo, tipo]
  // the sushi's trays are wider than any cup: two of them
  if (tipo === "sushi") for (const dx of [-0.85, 0.85]) desenharItem(g, tipo, x + dx * u, y - u * 0.3, u * 0.85)
  else naBandeja.forEach((item, i) => desenharItem(g, item, x + (i - 1) * 1.05 * u, y - u * 0.35, u * 0.85))
  const c = Math.min(h * 0.45, u * 0.45)
  const caixa = [[x - w / 2 + c, y], [x + w / 2, y], [x + w / 2, y + h - c], [x + w / 2 - c, y + h], [x - w / 2, y + h], [x - w / 2, y + c]]
  poli(g, caixa, it.cor)
  contorno(g, caixa, Math.max(1.5, u * 0.1))
  g.font = fonte
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillStyle = PAPEL
  g.fillText(it.nome.toUpperCase(), x, y + h / 2 + 1)
}

/** The vendor's call over their head: paper, navy edge, cut at 45°, Klein letters. (x, y): its bottom middle. */
export function desenharGrito(g, texto, x, y, { alpha = 1, largura = Infinity } = {}) {
  g.save()
  g.globalAlpha *= alpha
  g.font = '700 16px "Space Grotesk", sans-serif'
  const w = Math.ceil(g.measureText(texto).width) + 20
  const h = 28
  const bx = Math.max(6, Math.min(largura - w - 6, x - w / 2))
  const by = y - h
  const caixa = (d) => [[bx + 8 - d, by - d], [bx + w + d, by - d], [bx + w + d, by + h - 8 + d], [bx + w - 8 + d, by + h + d], [bx - d, by + h + d], [bx - d, by + 8 - d]]
  poli(g, caixa(2), NAVY)
  poli(g, caixa(0), PAPEL)
  const px = Math.max(bx + 12, Math.min(bx + w - 12, x))
  poli(g, [[px - 7, by + h + 1], [px + 7, by + h + 1], [px, by + h + 9]], NAVY)
  g.fillStyle = KLEIN
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText(texto, bx + w / 2, by + h / 2 + 1)
  g.restore()
}

/** "Volto já" on an empty seat's back, small, in the riser's paper. (x, y): its middle. */
export function desenharVoltoJa(g, x, y, u) {
  const t = Math.max(9, Math.round(u * 0.4))
  g.font = `700 ${t}px "Space Grotesk", sans-serif`
  const w = Math.ceil(g.measureText("VOLTO JÁ").width) + t
  const h = t + 8
  const c = 4
  poli(g, [[x - w / 2 + c, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2 - c], [x + w / 2 - c, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2, y - h / 2 + c]], PAPEL)
  g.fillStyle = KLEIN
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText("VOLTO JÁ", x, y + 1)
}

/** Three Z's rising from a dozing head, each fading as it goes. (x, y): the top of the head. */
export function desenharZzz(g, x, y, u, agora) {
  g.save()
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillStyle = PAPEL
  for (let i = 0; i < 3; i++) {
    const t = ((agora / 2400 + i / 3) % 1 + 1) % 1
    g.globalAlpha = Math.sin(Math.PI * t) * 0.95
    g.font = `700 ${Math.round(u * (0.7 + t * 0.5))}px "Space Grotesk", sans-serif`
    g.fillText("Z", x + u * (0.25 + t * 0.9), y - u * (0.1 + t * 1.6))
  }
  g.restore()
}

/**
 * The document someone shows the beer's vendor, over their head: a card with a face, its two lines, and (from
 * `carimbo` ≥ 0, the ms since) the stamp slamming on it: LIBERADO or BARRADO. (x, y): its bottom middle; `abre` 0…1.
 */
export function desenharDocumento(g, { titulo, linha, passa }, x, y, { abre = 1, carimbo = -1, largura = Infinity } = {}) {
  g.save()
  const F = (px) => `700 ${px}px "Space Grotesk", sans-serif`
  g.font = F(16)
  const w = Math.ceil(Math.max(g.measureText(linha).width, 120)) + 74
  const h = 62
  const cx = Math.max(6 + w / 2, Math.min(largura - 6 - w / 2, x))
  g.translate(cx, y - h / 2)
  g.scale(abre, abre)
  // the stamp shakes the card as it lands
  if (carimbo >= 0 && carimbo < 160) g.translate(Math.sin(carimbo / 14) * 2.5, 0)
  const caixa = (d) => [[-w / 2 + 8 - d, -h / 2 - d], [w / 2 + d, -h / 2 - d], [w / 2 + d, h / 2 - 8 + d], [w / 2 - 8 + d, h / 2 + d], [-w / 2 - d, h / 2 + d], [-w / 2 - d, -h / 2 + 8 - d]]
  poli(g, caixa(2), NAVY)
  poli(g, caixa(0), "#d9efdc")
  // the picture: a head and shoulders in Klein
  const fx = -w / 2 + 31
  poli(g, [[fx - 19, -21], [fx + 19, -21], [fx + 19, 21], [fx - 19, 21]], PAPEL)
  g.fillStyle = KLEIN
  g.beginPath()
  g.arc(fx, -4, 9, 0, Math.PI * 2)
  g.fill()
  poli(g, [[fx - 15, 21], [fx - 10, 9], [fx + 10, 9], [fx + 15, 21]], KLEIN)
  g.textAlign = "left"
  g.textBaseline = "middle"
  g.fillStyle = KLEIN
  g.font = F(14)
  g.fillText(titulo.toUpperCase(), fx + 29, -11)
  g.fillStyle = NAVY
  g.font = F(16)
  g.fillText(linha, fx + 29, 9)
  if (carimbo >= 0) {
    const t = Math.min(1, carimbo / 130)
    const cor = passa ? "#1d8a3e" : "#d6332b"
    const texto = passa ? "+18 LIBERADO" : "BARRADO"
    // over the bottom edge, so the line stays readable
    g.translate(w * 0.16, h / 2 + 1)
    g.rotate(-0.09)
    g.scale(2.2 - 1.2 * t, 2.2 - 1.2 * t)
    g.globalAlpha *= t
    g.font = F(19)
    const l = g.measureText(texto).width + 18
    poli(g, [[-l / 2, -15], [l / 2, -15], [l / 2, 15], [-l / 2, 15]], "rgba(244,245,247,.92)")
    g.lineWidth = 3
    g.strokeStyle = cor
    g.strokeRect(-l / 2, -15, l, 30)
    g.textAlign = "center"
    g.fillStyle = cor
    g.fillText(texto, 0, 1.5)
  }
  g.restore()
}

/** The false moustache, over the mouth. (x, y): the mouth; `u`: a unit of the fan. */
export function desenharBigode(g, x, y, u, rot = 0) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  g.scale(u, u)
  g.beginPath()
  g.moveTo(0, -0.16)
  g.quadraticCurveTo(0.3, -0.3, 0.52, -0.06)
  g.quadraticCurveTo(0.66, 0.02, 0.8, -0.2)
  g.quadraticCurveTo(0.76, 0.26, 0.42, 0.2)
  g.quadraticCurveTo(0.16, 0.18, 0, 0.02)
  g.quadraticCurveTo(-0.16, 0.18, -0.42, 0.2)
  g.quadraticCurveTo(-0.76, 0.26, -0.8, -0.2)
  g.quadraticCurveTo(-0.66, 0.02, -0.52, -0.06)
  g.quadraticCurveTo(-0.3, -0.3, 0, -0.16)
  g.closePath()
  g.fillStyle = "#1b1410"
  g.fill()
  g.lineWidth = 0.05
  g.strokeStyle = PAPEL
  g.stroke()
  g.restore()
}

/** The beach ball: six gores turning, a light on it. */
const GOMOS = [KLEIN, PAPEL, "#ffd23f", PAPEL, "#e23a4e", PAPEL]
export function desenharBola(g, x, y, r, giro) {
  g.save()
  g.translate(x, y)
  g.rotate(giro)
  GOMOS.forEach((cor, i) => {
    g.beginPath()
    g.moveTo(r * 0.12, -r * 0.18)
    g.arc(0, 0, r, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3)
    g.closePath()
    g.fillStyle = cor
    g.fill()
  })
  g.beginPath()
  g.arc(r * 0.12, -r * 0.18, r * 0.17, 0, Math.PI * 2)
  g.fillStyle = PAPEL
  g.fill()
  g.rotate(-giro)
  g.beginPath()
  g.arc(0, 0, r, 0, Math.PI * 2)
  g.lineWidth = Math.max(1.5, r * 0.09)
  g.strokeStyle = NAVY
  g.stroke()
  g.beginPath()
  g.arc(0, 0, r * 0.74, Math.PI * 1.08, Math.PI * 1.42)
  g.lineWidth = r * 0.14
  g.strokeStyle = "rgba(255,255,255,.75)"
  g.stroke()
  g.restore()
}

/** Two glasses touching: a little burst of straight strokes. `t` 0…1. */
export function desenharTimtim(g, x, y, u, t) {
  g.save()
  g.translate(x, y)
  g.globalAlpha *= 1 - t
  g.strokeStyle = PAPEL
  g.lineWidth = Math.max(2, u * 0.12)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2
    g.beginPath()
    g.moveTo(Math.cos(a) * u * (0.3 + t * 0.6), Math.sin(a) * u * (0.3 + t * 0.6))
    g.lineTo(Math.cos(a) * u * (0.6 + t * 0.9), Math.sin(a) * u * (0.6 + t * 0.9))
    g.stroke()
  }
  g.restore()
}
