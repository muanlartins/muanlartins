// The Christmas Pix on the stand ("caos do donate", 2026-12-03; the sleigh is neilahm's idea, the presents and the elves
// Luan's: "a gente não possa colocar uns elfos pra recolher esses presentes e ir lá na árvore de natal da meta do pix
// colocar os presentes recolhidos na árvore?"). A Pix of the Christmas goal, in a game scene, plays here while its band
// plays on the Pix overlay:
//
//   1. The goal's tree jumps out of the column (pix.html hides its own) and stands big at the band's left corner.
//   2. Santa's sleigh (treno-arte.js) flies across over the stand, right to left, its bells ringing, throwing presents
//      out of the sack: one a real, at most CAIXAS; past that a big present comes last, for three elves to carry.
//   3. The stand's own fans jump off in an elf's hat (arquibancada3d.js bakes it: green, red brim), on little legs in
//      striped tights, pick the presents up (each carries up to PILHA over its head; more follow it hopping), and walk
//      them to the tree, a character in its whole body, turned the way it goes (personagem.js's `elfo_anda` and
//      `elfo_carrega`, four frames of the kit's walk each, mirrored going right; a classic fan's bust on drawn legs), where they go onto a pile at its foot. With nobody on the stand, the presents hop there alone.
//   4. Once all are in, the Pix's own ornament (the one the viewer picked on /pix) drops onto the tree, the elves cheer
//      with both arms up, hopping (`elfo_vibra` and `elfo_cima` in turn; until 2026-12-11 a wave, whose one raised arm read as a
//      salute), and walk back to their seats, and the tree shrinks back into the column, the pile with it. pix.html shows its
//      tree again, the ornament on it.
//
// Everything is drawn on one canvas over the whole screen (the tree is an SVG of presente.js in its own element), in
// the screen's pixels: torcida.html is a 1920×1080 source at (0, 0), as pix.html is, so the column's tree is where
// pix.html says it is. One Pix at a time: the next waits for this one to end.
//
//   criarCaos({ tela, arvore, stand, origem, som })
//     tela     the canvas (1920×1080), arvore the tree's element, stand the stand (its `elfos`, `visiveis`)
//     origem() where the stand's canvas is on the screen ({ left, top })
//     som      an AudioContext for the bells (or null)
//   tocar(pedido, { fim })   pedido: { id, centavos, lista, progresso, novo, rect } (pix.html's); fim() once the tree
//                            is back in the column
//   ocupado                  while one is playing or waiting

import { arteDoTreno } from "./treno-arte.js"
import { FOTO } from "./fas3d.js"
import { sinos } from "./filtros/papai-noel/sinos.js"

const W = 1920
const H = 1080
const NAVY = "#001447"
const CAIXAS = 30 // at most, one a real
const PILHA = 3 // on one elf's head; the rest follow it
const ELFOS = 14 // at most
// The big tree, at the band's left corner: its box (the SVG is 200×250) and how far down its floor is.
const ARV = { x: 345, w: 270 }
ARV.h = (ARV.w * 250) / 200
ARV.y = H - 4 - ARV.h
const CHAO_ARVORE = ARV.y + ARV.h * 0.955
const CHAO = H - 5 // the elves' feet, on the stand's front rail
const POUSO = H - 28 // where a present lands: the rail's top
const G = 1900 // px/s² for what falls
const ANDA = 300 // px/s
const SANTA = { y: 800, vel: 440, escala: 0.8 }
const MAX_MS = 45000
// A character's whole body at the stand's scale: k px a unit is 5.3 k for the bust's 0.55 m (personagem.js's QUADROS),
// so `metro` k a metre, and the bust's base (its frame's bottom, 0.495 m up, less the stand's 0.06 k) `pe` k over its feet
const CORPO = { metro: 5.3 / 0.55 }
CORPO.pe = 0.495 * CORPO.metro + 0.06

const entre = (x, a, b) => Math.min(b, Math.max(a, x))
const suave = (t) => {
  const u = entre(t, 0, 1)
  return u * u * (3 - 2 * u)
}
const volta = (t) => {
  // easeOutBack
  const u = entre(t, 0, 1) - 1
  return 1 + 2.4 * u * u * u + 1.4 * u * u
}
function acaso(n) {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

export function criarCaos({ tela, arvore, stand, origem, som = null }) {
  tela.width = W
  tela.height = H
  const g = tela.getContext("2d")
  const arte = arteDoTreno(g)
  const fila = []
  // The ornaments already brought this session: a Pix that waited for another's sees theirs on the tree too.
  const trazidos = []
  let atual = null
  let quadro = 0

  // --- One present, as presente.js's box: its colour and ribbon, a bow -----------------------------------------------
  const CORES = window.Presente?.CORES ?? ["#e03131", "#ffd23f", "#3ddc97", "#4dd4ff", "#85a7ff", "#ff5c9a", "#c792ea"]
  function caixa(x, y, l, cor, fita, giro = 0, alfa = 1) {
    // (x, y) is the middle of its bottom.
    g.save()
    g.globalAlpha = alfa
    g.translate(x, y)
    g.rotate(giro)
    const h = l * 0.78
    g.lineWidth = Math.max(1.2, l / 16)
    g.strokeStyle = NAVY
    g.lineJoin = "round"
    g.fillStyle = cor
    g.fillRect(-l / 2, -h, l, h)
    g.fillStyle = fita
    g.fillRect(-l * 0.09, -h, l * 0.18, h)
    g.strokeRect(-l / 2, -h, l, h)
    g.fillStyle = cor
    g.fillRect(-l * 0.56, -h - l * 0.2, l * 1.12, l * 0.22)
    g.strokeRect(-l * 0.56, -h - l * 0.2, l * 1.12, l * 0.22)
    g.fillStyle = fita
    g.fillRect(-l * 0.09, -h - l * 0.2, l * 0.18, l * 0.22)
    for (const s of [1, -1]) {
      g.beginPath()
      g.moveTo(0, -h - l * 0.2)
      g.bezierCurveTo(-s * l * 0.12, -h - l * 0.5, -s * l * 0.42, -h - l * 0.44, -s * l * 0.3, -h - l * 0.26)
      g.closePath()
      g.fill()
      g.stroke()
    }
    g.restore()
  }

  // --- A fan as an elf: their picture (as the stand draws it) on two legs in striped tights and pointed shoes --------
  function pernas(x, pe, k, fase, lado, parado, deLado = false) {
    const L = 1.15 * k
    for (const s of [-1, 1]) {
      const a = parado ? 0 : Math.sin(fase + (s > 0 ? Math.PI : 0)) * (deLado ? 0.55 : 0.45)
      const x0 = x + s * (deLado ? 0.12 : 0.42) * k
      const x1 = x0 + Math.sin(a) * L
      const y1 = pe + Math.cos(a) * L
      // Navy edge, then white, then the red stripes.
      g.lineCap = "round"
      g.strokeStyle = NAVY
      g.lineWidth = 0.42 * k + 2
      g.beginPath()
      g.moveTo(x0, pe)
      g.lineTo(x1, y1)
      g.stroke()
      g.strokeStyle = "#f4f5f7"
      g.lineWidth = 0.42 * k
      g.stroke()
      g.setLineDash([0.2 * k, 0.2 * k])
      g.strokeStyle = "#e03131"
      g.stroke()
      g.setLineDash([])
      // The shoe, its toe curling up in front.
      g.fillStyle = "#1d8a3e"
      g.strokeStyle = NAVY
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(x1 - lado * 0.3 * k, y1 - 0.12 * k)
      g.quadraticCurveTo(x1 + lado * 0.5 * k, y1 + 0.32 * k, x1 + lado * 0.75 * k, y1 - 0.28 * k)
      g.quadraticCurveTo(x1 + lado * 0.45 * k, y1 + 0.05 * k, x1 - lado * 0.3 * k, y1 + 0.22 * k)
      g.closePath()
      g.fill()
      g.stroke()
      g.fillStyle = "#ffd23f"
      g.beginPath()
      g.arc(x1 + lado * 0.75 * k, y1 - 0.28 * k, Math.max(1.5, 0.1 * k), 0, Math.PI * 2)
      g.fill()
    }
  }
  function foto(f, x, pe, k, espelho = false) {
    // As arquibancada3d.js's desenharFoto: the picture cut to the fan, its bust's base at `pe` (mirrored round x).
    const w = FOTO.inteiro.w * k
    const h = FOTO.inteiro.h * k
    const ex = w / f.W
    const ey = h / f.H
    if (espelho) {
      g.save()
      g.translate(x, 0)
      g.scale(-1, 1)
      x = 0
    }
    g.drawImage(f.img, x - w / 2 + f.x * ex, pe - h + 0.06 * k + f.y * ey, f.img.width * ex, f.img.height * ey)
    if (espelho) g.restore()
  }
  // How far over the rail an elf's bust's base is: on the drawn legs; or a character in the whole body, its feet on the
  // rail (the bust's frame starts 0.495 m up a character, 9.64 k a metre: personagem.js's QUADROS)
  const pernaDe = (k, corpo = false) => (corpo ? CORPO.pe * k : 1.15 * k + 0.2 * k)
  const ehCorpo = (fotos) => Boolean(fotos?.elfo_parado?.ancoras?.chao)
  // An elf's whole-body picture (arquibancada3d.js bakes a character's): k px a unit, as the bust's; drawn its floor
  // at `chao` (its feet), `espelho` facing right
  function corpo(f, x, chao, k, espelho = false) {
    const s = (CORPO.metro * k) / Math.max(1, f.ancoras.metro)
    const [cx, cy] = f.ancoras.chao
    g.save()
    g.translate(x, chao)
    if (espelho) g.scale(-1, 1)
    g.drawImage(f.img, (f.x - cx) * s, (f.y - cy) * s, f.img.width * s, f.img.height * s)
    g.restore()
  }

  // --- Particles: the trail's and the hat's puff -------------------------------------------------------------------
  function faiscas(p, agora, dt) {
    for (const f of p.faiscas) {
      f.v += dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.vy += 30 * dt
    }
    p.faiscas = p.faiscas.filter((f) => f.v < f.vida)
    for (const f of p.faiscas) arte.faisca(f.x, f.y, f.r * (1 - 0.4 * (f.v / f.vida)), f.cor, Math.min(1, 3 * (1 - f.v / f.vida)))
  }
  function puff(p, x, y, r) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      p.faiscas.push({ x, y, vx: Math.cos(a) * r * 2.2, vy: Math.sin(a) * r * 2.2, r: 3 + Math.random() * 4, v: 0, vida: 0.6, cor: i % 2 ? "#3ddc97" : "#ffd23f" })
    }
  }

  // --- Planning a Pix ----------------------------------------------------------------------------------------------
  function planejar(pedido, agora) {
    const reais = Math.max(1, Math.floor((pedido.centavos ?? 100) / 100))
    const n = Math.min(CAIXAS, reais)
    const grande = reais > CAIXAS
    const o = origem()
    // Santa flies from off the right edge to off the left, the sack throwing while it's over the stand.
    const esc = SANTA.escala
    const x0 = W + arte.COMPRIMENTO * esc
    // Flying left (drawn mirrored), the sack is behind the sleigh, to its right.
    const tempoEm = (xSaco) => (x0 - (xSaco + arte.SACO.x * esc)) / SANTA.vel
    // (Over the stand, but right of the tree: the elves walk them left to it.)
    const [de, ate] = [Math.min(W - 40, o.left + o.width - 30), Math.max(o.left + 60, ARV.x + ARV.w + 60)]
    const caixas = []
    const total = n + (grande ? 1 : 0)
    for (let i = 0; i < total; i++) {
      const e = grande && i === total - 1
      // The big one over the middle of the stand, the rest evenly from right to left, a little jitter.
      const xs = e ? (de + ate) / 2 : de + ((ate - de) * (i + 0.5)) / n + (acaso(i + 7) - 0.5) * 30
      const t = tempoEm(xs)
      const vx = -SANTA.vel * 0.25 + (acaso(i + 3) - 0.5) * 120
      const vy = -180 - acaso(i + 5) * 120
      const y0 = SANTA.y + arte.SACO.y * esc
      // When it reaches the rail: y0 + vy t + G t²/2 = POUSO.
      const queda = (-vy + Math.sqrt(vy * vy + 2 * G * (POUSO - y0))) / G
      caixas.push({
        i, grande: e, solta: 600 + t * 1000, pousa: 600 + (t + queda) * 1000, x0: xs, y0, vx, vy, xp: xs + vx * queda,
        l: e ? 64 : 24 + 6 * acaso(i + 11), cor: CORES[Math.floor(acaso(i + 13) * CORES.length)], fita: CORES[Math.floor(acaso(i + 17) * CORES.length)],
        giro: (acaso(i + 19) - 0.5) * 6, estado: "saco", grupo: null, x: xs, y: y0, quando: 0,
      })
    }
    caixas.forEach((c) => (c.fita = c.fita === c.cor ? "#f4f5f7" : c.fita))
    // The elves: whoever is on the stand with pictures, spread along it; the big present's three nearest to it first.
    const lugares = stand.visiveis().map((login) => ({ login, fa: stand.elfos.fa(login) })).filter((x) => x.fa).sort((a, b) => a.fa.x - b.fa.x)
    const grupos = []
    const usados = new Set()
    if (grande && lugares.length) {
      const big = caixas.at(-1)
      const perto = [...lugares].sort((a, b) => Math.abs(o.left + a.fa.x - big.xp) - Math.abs(o.left + b.fa.x - big.xp)).slice(0, 3)
      perto.forEach((x) => usados.add(x.login))
      grupos.push({ membros: perto.sort((a, b) => a.fa.x - b.fa.x).map((x) => x.login), caixas: [big], grande: true })
      big.grupo = grupos[0]
    }
    const livres = lugares.filter((x) => !usados.has(x.login))
    const quantos = Math.min(livres.length, n, ELFOS - (grande ? 3 : 0))
    for (let i = 0; i < quantos; i++) {
      const x = livres[Math.floor(((i + 0.5) * livres.length) / quantos)]
      grupos.push({ membros: [x.login], caixas: [], grande: false })
    }
    // Each small present to the elf nearest to where it lands, evening out the loads (the big one's team only takes
    // them when there's nobody else).
    const casa = (gr) => o.left + (stand.elfos.fa(gr.membros[0])?.x ?? 0)
    const pequenos = grupos.filter((gr) => !gr.grande)
    const quem = pequenos.length ? pequenos : grupos
    for (const c of caixas.filter((c) => !c.grande).sort((a, b) => b.xp - a.xp)) {
      if (!quem.length) break
      let melhor = quem[0]
      let custo = Infinity
      for (const gr of quem) {
        const v = Math.abs(c.xp - casa(gr)) + 220 * gr.caixas.length
        if (v < custo) [melhor, custo] = [gr, v]
      }
      melhor.caixas.push(c)
      c.grupo = melhor
    }
    // Each group picks its presents up from the right, on its way left to the tree; the big one's team, the big one first.
    for (const gr of grupos) {
      gr.caixas.sort((a, b) => (b.grande - a.grande) || b.xp - a.xp)
      gr.pilha = []
      gr.estado = "espera"
      gr.alvo = null
      gr.desde = agora
      // Where each member stands under a big present.
      const meio = (gr.membros.length - 1) / 2
      gr.membrosEstado = gr.membros.map((login, i) => {
        const fa = stand.elfos.fa(login)
        return { login, off: gr.grande ? (i - meio) * 46 : 0, x: o.left + fa.x, sentado: { x: fa.x, pe: fa.pe }, fase: acaso(i + caixas.length) * 6, chapeu: false, pulo: null, lado: -1 }
      })
    }
    stand.elfos.pedir(grupos.flatMap((gr) => gr.membros))
    // The pile at the tree's foot: rows from the bottom, each narrower, the middle first.
    const vagas = []
    for (let r = 0, y = CHAO_ARVORE; vagas.length < CAIXAS; r++) {
      const porFila = Math.max(3, 9 - 2 * r)
      for (let i = 0; i < porFila; i++) {
        const lado = i % 2 ? 1 : -1
        const passo = Math.ceil(i / 2)
        vagas.push({ x: ARV.x + ARV.w / 2 + lado * passo * 27 + (r % 2) * 13 - (r % 2 && !i ? 13 : 0), y })
      }
      y -= 20
    }
    return {
      pedido, inicio: agora, n, caixas, grupos, vagas, entregues: 0, faiscas: [], fim: null, enfeite: false, sinos: false,
      santa: { x0 }, arvore: { de: pedido.rect, t: 0, saindo: null }, ultimo: agora,
    }
  }

  // --- The tree, as presente.js draws it, moved from the column to the corner and back ----------------------------
  function desenharArvore(p, comNovo) {
    const lista = [...(p.pedido.lista ?? [])]
    for (const t of trazidos) if (!lista.some((x) => x.id === t.id) && t.id !== p.pedido.novo?.id) lista.push(t)
    if (comNovo && p.pedido.novo) lista.push(p.pedido.novo)
    arvore.innerHTML = window.Presente ? window.Presente.arvore(lista, { progresso: p.pedido.progresso ?? 0, novo: comNovo ? p.pedido.novo?.id : null }) : ""
  }
  // 0 = in the column (where pix.html had it), 1 = big in the corner.
  function posArvore(p, agora) {
    const de = p.pedido.rect ?? { x: 228, y: 140, width: 64, height: 80 }
    const t = p.arvore.saindo ? 1 - suave((agora - p.arvore.saindo) / 800) : volta((agora - p.inicio) / 900)
    const s0 = de.width / ARV.w
    const s = s0 + (1 - s0) * t
    const x = de.x + (ARV.x - de.x) * t
    const y = de.y + (ARV.y - de.y) * t
    return { s, x, y, t }
  }

  // --- A frame ---------------------------------------------------------------------------------------------------
  function passo(agora) {
    const p = atual
    if (!p) return
    const dt = Math.min(0.05, (agora - p.ultimo) / 1000)
    p.ultimo = agora
    const t = agora - p.inicio
    const o = origem()
    g.clearRect(0, 0, W, H)

    // The tree.
    const pa = posArvore(p, agora)
    arvore.style.transform = `translate(${pa.x}px, ${pa.y}px) scale(${pa.s})`
    arvore.style.visibility = "visible"

    // Santa.
    const xs = p.santa.x0 - SANTA.vel * Math.max(0, t / 1000 - 0.6)
    if (t > 600 && xs > -arte.COMPRIMENTO * SANTA.escala * 1.2) {
      if (!p.sinos && som) {
        p.sinos = true
        const ganho = som.createGain()
        ganho.gain.value = 0.4
        ganho.connect(som.destination)
        sinos(som, ganho, 4.5)
      }
      const y = SANTA.y + Math.sin(t / 260) * 6
      for (let i = 0; i < 3; i++)
        p.faiscas.push({ x: xs + 80 * SANTA.escala + Math.random() * 20, y: y + 28 * SANTA.escala + (Math.random() - 0.5) * 12, vx: 20 + Math.random() * 30, vy: 10 + Math.random() * 20, r: 3 + Math.random() * 5, v: 0, vida: 1 + Math.random() * 0.8, cor: Math.random() < 0.7 ? "#ffd23f" : "#f4f5f7" })
      g.save()
      g.translate(xs, y)
      g.scale(-SANTA.escala, SANTA.escala)
      g.rotate(-0.04)
      arte.equipe(t / 1000)
      g.restore()
    }

    // The presents: falling, on the rail, carried, following, flying to the pile, on it.
    for (const c of p.caixas) {
      if (c.estado === "saco" && t >= c.solta) c.estado = "cai"
      if (c.estado === "cai") {
        const s = (t - c.solta) / 1000
        c.x = c.x0 + c.vx * s
        c.y = c.y0 + c.vy * s + 0.5 * G * s * s
        c.ang = c.giro * s
        if (t >= c.pousa) {
          c.estado = "chao"
          c.y = POUSO
          c.x = c.xp
          c.ang = 0
          c.quando = t
          // No elf for it: it hops to the tree alone after a moment.
          if (!c.grupo) c.estado = "sozinha"
        }
      }
      if (c.estado === "sozinha" && t - c.quando > 500) pularSozinha(p, c, t)
      if (c.estado === "voa") {
        const u = entre((t - c.voo.em) / c.voo.ms, 0, 1)
        c.x = c.voo.x0 + (c.voo.x1 - c.voo.x0) * u
        c.y = c.voo.y0 + (c.voo.y1 - c.voo.y0) * u - Math.sin(Math.PI * u) * c.voo.alto
        c.ang = c.voo.giro * (1 - u)
        if (u >= 1) {
          c.estado = c.voo.depois
          c.ang = 0
          if (c.estado === "pilha") p.entregues++
          else c.quando = t
        }
      }
    }

    // The elves.
    for (const gr of p.grupos) moverGrupo(p, gr, t, dt, o)

    // Done: the ornament, then everyone back.
    const todas = p.caixas.every((c) => c.estado === "pilha")
    if (todas && !p.fim) p.fim = t
    if (p.fim && !p.enfeite && t - p.fim > 300) {
      p.enfeite = true
      if (p.pedido.novo) trazidos.push(p.pedido.novo)
      if (trazidos.length > 50) trazidos.shift()
      desenharArvore(p, true)
      puff(p, ARV.x + ARV.w / 2, ARV.y + ARV.h * 0.4, 60)
    }
    if (p.fim && !p.arvore.saindo && t - p.fim > 2600) p.arvore.saindo = agora

    // Draw: the pile (moving with the tree), then the elves and what they carry, then the rest.
    const pilha = p.caixas.filter((c) => c.estado === "pilha").sort((a, b) => (a.grande - b.grande) || b.vaga.y - a.vaga.y)
    const mapa = (x, y) => [pa.x + (x - ARV.x) * pa.s, pa.y + (y - ARV.y) * pa.s]
    const alfaPilha = p.arvore.saindo ? 1 - suave((agora - p.arvore.saindo) / 600) : 1
    for (const c of pilha) {
      const [x, y] = mapa(c.vaga.x, c.vaga.y)
      caixa(x, y, c.l * pa.s, c.cor, c.fita, 0, alfaPilha)
    }
    for (const c of p.caixas) if (c.estado === "chao" || c.estado === "segue" || c.estado === "sozinha") caixa(c.x, c.y, c.l, c.cor, c.fita, c.ang ?? 0)
    for (const gr of p.grupos) desenharGrupo(p, gr, agora)
    for (const c of p.caixas) if (c.estado === "carregada") caixa(c.x, c.y, c.l, c.cor, c.fita, c.ang ?? 0)
    for (const c of p.caixas) if (c.estado === "cai" || c.estado === "voa") caixa(c.x, c.y, c.l, c.cor, c.fita, c.ang ?? 0)
    faiscas(p, agora, dt)

    // The tree back in the column: pix.html takes over; the elves may still be hopping back.
    if (p.arvore.saindo && agora - p.arvore.saindo >= 800 && !p.devolvida) {
      p.devolvida = true
      arvore.style.visibility = "hidden"
      p.aoFim?.()
    }
    const sentados = p.grupos.every((gr) => gr.estado === "fim")
    if ((p.devolvida && sentados) || t > MAX_MS) acabar()
  }

  function pularSozinha(p, c, t) {
    // Toward the tree in hops of up to 260 px, then onto the pile.
    const alvoX = ARV.x + ARV.w / 2 + 40
    const longe = c.x - alvoX
    if (Math.abs(longe) < 30) {
      c.vaga = vagaPara(p, c)
      c.voo = { em: t, ms: 450, x0: c.x, y0: c.y, x1: c.vaga.x, y1: c.vaga.y, alto: 60, giro: 0, depois: "pilha" }
    } else {
      const x1 = c.x - Math.sign(longe) * Math.min(260, Math.abs(longe))
      c.voo = { em: t, ms: 420, x0: c.x, y0: c.y, x1, y1: POUSO, alto: 70, giro: -0.6, depois: "sozinha" }
    }
    c.estado = "voa"
  }
  function vagaPara(p, c) {
    if (c.grande) return { x: ARV.x + ARV.w / 2, y: CHAO_ARVORE + 4 }
    p.entreguesPlanejados = (p.entreguesPlanejados ?? 0) + 1
    return p.vagas[p.entreguesPlanejados - 1]
  }

  // A group of elves (one, or the big present's three): out of the seat, to each of its presents, to the tree, back.
  function moverGrupo(p, gr, t, dt, o) {
    const membros = gr.membrosEstado.filter((m) => !m.perdido)
    // Someone who left the stand: their presents go alone.
    for (const m of gr.membrosEstado) {
      if (m.perdido || stand.elfos.fa(m.login)) continue
      m.perdido = true
      puff(p, m.x, CHAO - 60, 30)
    }
    if (!gr.membrosEstado.some((m) => !m.perdido)) {
      if (gr.estado !== "fim") {
        for (const c of [...gr.caixas, ...gr.pilha])
          if (c.estado !== "pilha" && c.estado !== "voa") Object.assign(c, { estado: "sozinha", quando: t, y: POUSO })
        gr.estado = "fim"
      }
      return
    }
    const fa0 = stand.elfos.fa(membros[0].login)
    const k = fa0?.k ?? 20
    const pe = CHAO - pernaDe(k, fa0?.elfo && ehCorpo(fa0.fotos))
    const proxima = gr.caixas.find((c) => !gr.pilha.includes(c))
    if (gr.estado === "espera") {
      // Up when its first present is about to land.
      const primeira = gr.caixas[0]
      // (and once its elves' pictures are baked, for 3 s at most: the presents wait on the rail)
      const prontos = membros.every((m) => stand.elfos.fa(m.login)?.elfo) || t - gr.desde > 3000
      if (primeira && prontos && t >= primeira.pousa - 700 - 150 * acaso(gr.membros.length + gr.caixas.length)) {
        gr.estado = "pulo"
        for (const m of membros) {
          m.pulo = { em: t, de: { x: o.left + m.sentado.x, y: o.top + m.sentado.pe }, para: { x: o.left + m.sentado.x, y: pe } }
          stand.elfos.emprestar(m.login, true)
        }
      } else if (!primeira) gr.estado = "fim"
    }
    if (gr.estado === "pulo" || gr.estado === "sobe") {
      let todos = true
      for (const m of membros) {
        const u = entre((t - m.pulo.em) / 550, 0, 1)
        m.x = m.pulo.de.x + (m.pulo.para.x - m.pulo.de.x) * u
        m.y = m.pulo.de.y + (m.pulo.para.y - m.pulo.de.y) * u - Math.sin(Math.PI * u) * 1.4 * k
        // The hat changes mid-jump, in a puff.
        if (gr.estado === "pulo" && u > 0.35 && !m.chapeu) {
          m.chapeu = true
          puff(p, m.x, m.y - 4.2 * k, k)
        }
        if (u < 1) todos = false
      }
      if (todos) {
        if (gr.estado === "pulo") gr.estado = "anda"
        else {
          gr.estado = "fim"
          for (const m of membros) stand.elfos.emprestar(m.login, false)
        }
      }
    }
    if (gr.estado === "anda") {
      // To the next present (waiting for it to land), or with all of them to the tree.
      const indo = proxima ? proxima.xp : ARV.x + ARV.w + 16 + 34 * (p.grupos.indexOf(gr) % 4)
      let chegou = true
      for (const m of membros) {
        const alvo = indo + m.off
        const d = alvo - m.x
        m.lado = Math.sign(d) || m.lado
        m.anda = Math.abs(d) > 2
        if (m.anda) {
          m.x += Math.sign(d) * Math.min(Math.abs(d), ANDA * (gr.pilha.length > 2 ? 0.8 : 1) * dt)
          m.fase += dt * 13
          chegou = false
        } else m.fase = 0
        m.y = pe
      }
      if (chegou && proxima && (proxima.estado === "chao")) {
        // Picked up: onto the stack (the big one first, the small ones on it), or following when the stack is full.
        if (gr.pilha.filter((c) => c.estado === "carregada").length < (gr.grande ? 1 + PILHA : PILHA)) proxima.estado = "carregada"
        else proxima.estado = "segue"
        gr.pilha.push(proxima)
      } else if (chegou && !proxima) gr.estado = "entrega"
    }
    if (gr.estado === "entrega") {
      // One present a moment onto the pile, the top of the stack first, then the ones following.
      if (!gr.ultimaEntrega || t - gr.ultimaEntrega > 160) {
        const c = [...gr.pilha].reverse().find((c) => c.estado === "carregada" || c.estado === "segue")
        if (c) {
          gr.ultimaEntrega = t
          c.vaga = vagaPara(p, c)
          c.voo = { em: t, ms: 480, x0: c.x, y0: c.y, x1: c.vaga.x, y1: c.vaga.y, alto: 70, giro: 0.8, depois: "pilha" }
          c.estado = "voa"
        } else if (gr.pilha.every((c) => c.estado === "pilha")) gr.estado = "festa"
      }
    }
    if (gr.estado === "festa" && p.fim && t - p.fim > 1500) gr.estado = "volta"
    if (gr.estado === "volta") {
      let chegou = true
      for (const m of membros) {
        const d = o.left + m.sentado.x - m.x
        m.lado = Math.sign(d) || m.lado
        m.anda = Math.abs(d) > 2
        if (m.anda) {
          m.x += Math.sign(d) * Math.min(Math.abs(d), ANDA * 1.2 * dt)
          m.fase += dt * 15
          chegou = false
        }
        m.y = pe
      }
      if (chegou) {
        gr.estado = "sobe"
        for (const m of membros) {
          const fa = stand.elfos.fa(m.login)
          m.pulo = { em: t, de: { x: m.x, y: m.y }, para: { x: o.left + (fa?.x ?? m.sentado.x), y: o.top + (fa?.pe ?? m.sentado.pe) } }
        }
      }
    }
    // The stack rides on raised hands, the ones following hop behind.
    const carregadas = gr.pilha.filter((c) => c.estado === "carregada")
    if (carregadas.length) {
      const cx = membros.reduce((s, m) => s + m.x, 0) / membros.length
      const passo = Math.abs(Math.sin(membros[0].fase)) * 0.3 * k
      // (a character's whole body: in its hands, as high as they reach in its carrying picture)
      const f0 = fa0?.elfo && ehCorpo(fa0.fotos) && fa0.fotos.elfo_carrega0
      const maos = f0 ? (((f0.ancoras.chao[1] - f0.ancoras.mao) / Math.max(1, f0.ancoras.metro)) * CORPO.metro + 0.5 - CORPO.pe) * k : 4.8 * k
      let y = Math.min(...membros.map((m) => m.y)) - maos - (f0 ? 0 : passo)
      for (const c of carregadas) {
        c.x = cx + (c.grande ? 0 : Math.sin(t / 300 + c.i) * 2)
        c.y = y
        c.ang = gr.estado === "anda" ? Math.sin(t / 180 + c.i) * 0.04 : 0
        y -= c.l * 0.95
      }
    }
    const seguindo = gr.pilha.filter((c) => c.estado === "segue")
    seguindo.forEach((c, i) => {
      const lado = membros[0].lado || -1
      const alvo = membros[0].x - lado * (1.6 * k + 30 * (i + 1))
      c.x += (alvo - c.x) * Math.min(1, dt * 6)
      c.y = POUSO - Math.abs(Math.sin(t / 140 + i)) * 18
    })
  }

  // Each elf's picture: walking, turned the way it goes (the pictures face left, mirrored going right), empty-handed or
  // with the stack over its head; standing, from the front; done, cheering with both arms up, V and straight up in
  // turn, hopping (Luan, 2026-12-11: the wave read as a salute). A classic fan, which has only `parado` and `cima`,
  // stays facing front.
  function desenharGrupo(p, gr, agora) {
    if (gr.estado === "espera" || gr.estado === "fim") return
    for (const m of gr.membrosEstado) {
      if (m.perdido) continue
      const fa = stand.elfos.fa(m.login)
      if (!fa) continue
      const k = fa.k
      const carregando = gr.pilha.some((c) => c.estado === "carregada") && gr.estado !== "entrega"
      const andando = (gr.estado === "anda" || gr.estado === "volta") && m.anda
      const festa = gr.estado === "festa"
      const vibra = (agora / 460 + m.fase) % 1 // one cheer: up in a V, then straight up at the hop's top
      const pose = festa ? (vibra < 0.5 ? "vibra" : "cima") : andando ? (carregando ? "carrega" : "anda") : carregando ? "cima" : "parado"
      // The seat's pictures until the elf's are baked (and before the puff).
      const fotos = m.chapeu ? fa.fotos : stand.fotos(m.login) ?? fa.fotos
      const pulando = gr.estado === "pulo" || gr.estado === "sobe"
      if (ehCorpo(fotos)) {
        // The whole body: the walk's frames (a cycle each 2π of `fase`, as the drawn legs'), no bob.
        const passo = Math.floor((m.fase / (2 * Math.PI)) * 4) % 4
        const nome = pulando ? "elfo_vibra" : festa ? (vibra < 0.5 ? "elfo_vibra" : "elfo_cima") : andando ? `elfo_${carregando ? "carrega" : "anda"}${passo}` : carregando ? "elfo_cima" : "elfo_parado"
        const f = fotos[nome] ?? fotos.elfo_parado
        const salto = festa ? Math.sin(Math.PI * vibra) * 0.6 * k : 0
        corpo(f, m.x, m.y + CORPO.pe * k - salto, k, andando && (m.lado || -1) > 0)
        continue
      }
      const f = fotos[pose] ?? fotos[pose === "parado" || pose === "anda" ? "parado" : "cima"] ?? fotos.parado
      const deLado = andando && f === fotos[pose]
      const salto = pulando ? 0 : festa ? Math.sin(Math.PI * vibra) * 0.5 * k : Math.abs(Math.sin(m.fase)) * 0.3 * k
      const y = m.y - salto
      // In the air the legs hang together (drawn once the hat is on); walking side-on they step one behind the other.
      if (!pulando || m.chapeu) pernas(m.x, y - 0.05 * k, k, m.fase, m.lado || -1, festa || pulando, deLado)
      if (f) foto(f, m.x, y, k, deLado && (m.lado || -1) > 0)
    }
  }

  function acabar() {
    const p = atual
    if (!p) return
    if (!p.devolvida) {
      arvore.style.visibility = "hidden"
      p.aoFim?.()
    }
    stand.elfos.soltar()
    g.clearRect(0, 0, W, H)
    atual = null
    cancelAnimationFrame(quadro)
    if (fila.length) comecar(fila.shift())
  }
  function laco(agora) {
    quadro = requestAnimationFrame(laco)
    try {
      passo(agora)
    } catch (e) {
      console.error("caos de natal", e)
      acabar()
    }
  }
  function comecar({ pedido, fim }) {
    const agora = performance.now()
    atual = planejar(pedido, agora)
    atual.aoFim = fim
    desenharArvore(atual, false)
    quadro = requestAnimationFrame(laco)
  }

  return {
    tocar(pedido, { fim } = {}) {
      fila.push({ pedido, fim })
      if (!atual) comecar(fila.shift())
    },
    get ocupado() {
      return !!atual || fila.length > 0
    },
  }
}
