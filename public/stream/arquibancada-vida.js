// The stand's own life (leila_m_30's idea, 2026-12-18; Luan: "dar um pouco mais de vida e naturalidade aos
// personagens", "não virar bagunça", the stand never pulling the eye off the game): what arquibancada3d.js needs to
// draw it, besides the fans' own pictures (personagem.js's life poses): the snacks in their hands, the vendors who
// sell them along the row with their trays, the popcorn flying on a goal, the Zzz over whoever dozes off and the
// "volto já" on an empty seat. Who does what, and when, is arquibancada3d.js's (its "A vida" section).
//
// Everything here is drawn on the stand's own canvas in its units: `k` is the pixels of one unit of the fan's frame
// (a bust is 4.6 units tall), so a snack keeps its size against a face however many people there are.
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
}
export const TIPOS = Object.keys(ITENS)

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

/**
 * A snack (or the phone) centred on (x, y), `u` px a unit: popcorn in its striped box, a burger, a cup of soda with a
 * straw, a slice of pizza, a phone lit. `mordido`: how much is gone (0…1; the burger and the pizza lose a corner, the
 * popcorn its top, the cup goes lighter).
 */
export function desenharItem(g, item, x, y, u, { mordido = 0, alpha = 1 } = {}) {
  g.save()
  g.globalAlpha *= alpha
  g.translate(x, y)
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
  } else if (item === "celular") {
    poli(g, [[-0.42, -0.85], [0.42, -0.85], [0.42, 0.85], [-0.42, 0.85]], "#1b1f2c")
    poli(g, [[-0.32, -0.7], [0.32, -0.7], [0.32, 0.62], [-0.32, 0.62]], "#85a7ff")
  }
  g.restore()
}

/** The colours a snack flies apart in on a goal (popcorn's white puffs, the rest in its own). */
export const MIGALHAS = {
  pipoca: ["#fff6d6", "#fff6d6", "#f5e1a4", "#d6332b"],
  hamburguer: ["#e8a33c", "#3fae4a", "#6b3a22", "#f5c518"],
  refri: ["#7fb6ea", "#1f7fd6", PAPEL],
  pizza: ["#f5c518", "#c0392b", "#c47a2c"],
}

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
  for (const dx of [-1.05, 0, 1.05]) desenharItem(g, tipo, x + dx * u, y - u * 0.35, u * 0.85)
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
