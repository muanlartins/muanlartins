/**
 * A made-to-measure character's pictures, read from the sheets baked with it (no GLB, no WebGL): the site's cards and
 * every OBS photo screen (the stand, the credits, the draw, the race's balls) use these, so a crowd of 60 downloads 60
 * small WebPs and never a model.
 *
 * /personagens/<id>/folha.json:
 *   { folhas: { normal|gorro|elfo: { arquivo, celulas: { "<quadro>_<pose>": { xywh: [x, y, w, h],
 *       ancoras: { cabeca, olhos, peito, maoL, maoR: [u, v] } } } } } }
 * the anchors relative to the cell, from its top left (a hand out of the crop can fall outside 0–1).
 * /personagens/<id>/bola.webp: the ball's map, equirectangular 2:1 (THREE.SphereGeometry's UVs).
 *
 * Plain fetch + createImageBitmap: runs on a page or in a worker. A sheet that isn't there yet (404) is `null`, and
 * the caller keeps its old picture; a network failure is retried, and if it still fails the next call tries again.
 */
export const ID = /^[a-z0-9]{4,16}$/
export const VARIANTES = ["normal", "gorro", "elfo"]
export const QUADROS = ["inteiro", "cabeca", "alto", "corpo"]
export const POSES = ["parado", "cima", "aceno", "palmas", "triste", "pisca", "comemora2", "danca1", "danca2"]
/** A pose a sheet lacks: the nearest it surely has. */
const RESERVA = { comemora2: "cima", danca1: "cima", danca2: "palmas", pisca: "parado", palmas: "cima", aceno: "parado", cima: "parado", triste: "parado" }

let pasta = "/personagens"
/** Where the characters' folders are (the site: "/personagens"; an OBS page served elsewhere: its full URL). */
export function configurar(opcoes = {}) {
  if (typeof opcoes.pasta === "string") pasta = opcoes.pasta.replace(/\/$/, "")
}

// At most this many downloads at once: a stand of 60 asks for them all in the same frame.
const AO_MESMO_TEMPO = 4
let correndo = 0
const esperando = []
async function baixar(url, tipo) {
  if (correndo >= AO_MESMO_TEMPO) await new Promise((ok) => esperando.push(ok))
  correndo++
  try {
    for (let tentativa = 0; ; tentativa++) {
      try {
        const r = await fetch(url)
        if (r.status === 404) return null
        if (!r.ok) throw new Error(`${url}: ${r.status}`)
        return tipo === "json" ? await r.json() : await r.blob()
      } catch (erro) {
        if (tentativa >= 2) throw erro
        await new Promise((ok) => setTimeout(ok, 400 * 2 ** tentativa))
      }
    }
  } finally {
    correndo--
    esperando.shift()?.()
  }
}

/** A small LRU: `fechar` runs on what falls out (ImageBitmap.close, so the decoded pixels go). */
function lru(max, fechar = () => {}) {
  const m = new Map()
  return {
    get(k) {
      const v = m.get(k)
      if (v !== undefined) {
        m.delete(k)
        m.set(k, v)
      }
      return v
    },
    set(k, v) {
      m.delete(k)
      m.set(k, v)
      while (m.size > max) {
        const [velha, valor] = m.entries().next().value
        m.delete(velha)
        fechar(valor)
      }
    },
    apagar(filtro) {
      for (const [k, v] of [...m])
        if (filtro(k)) {
          m.delete(k)
          fechar(v)
        }
    },
  }
}
const quandoPronto = (fn) => (p) => p.then((v) => v && fn(v), () => {})
const fecharBitmap = quandoPronto((v) => (v.bitmap ?? v).close?.())

const manifestos = lru(200)
const blobs = lru(80) // the sheets as downloaded (tens of KB each), so a new cell doesn't download again
const celulas = lru(600, fecharBitmap)
const bolas = lru(120, fecharBitmap)

/** The character's folha.json, or null when it has none yet (or the id isn't one). */
export function manifesto(id) {
  if (!ID.test(id ?? "")) return Promise.resolve(null)
  let p = manifestos.get(id)
  if (!p) {
    p = baixar(`${pasta}/${id}/folha.json`, "json").then((m) => (m && typeof m.folhas === "object" ? m : null))
    p.catch(() => manifestos.apagar((k) => k === id))
    manifestos.set(id, p)
  }
  return p
}

/** Past this many times the small cell's height, a picture is cut from the big sheet when the character has one. */
const GRANDE_A_PARTIR = 1.25
/**
 * Which cell answers for a frame and pose, falling back to a nearby pose and to the plain variant. `altura` (the
 * frame's height as shown, in device pixels) picks the big sheet (`grandes`, 3× the small) when the small cell would be
 * stretched past GRANDE_A_PARTIR and the big one has that pose; the same framing, so the anchors hold in both.
 */
export function escolher(m, { quadro = "inteiro", pose = "parado", variante = "normal", altura = 0 } = {}) {
  const pequena = escolherPequena(m, { quadro, pose, variante })
  if (!pequena || !(altura > pequena.celula.xywh[3] * GRANDE_A_PARTIR)) return pequena
  const g = m?.grandes?.[pequena.variante]?.quadros?.[quadro]
  const c = g?.celulas?.[pequena.pose]
  return c?.xywh?.length === 4 ? { variante: pequena.variante, arquivo: g.arquivo, mascara: g.mascara, pose: pequena.pose, celula: c, grande: true } : pequena
}
function escolherPequena(m, { quadro, pose, variante }) {
  for (const v of variante === "normal" ? ["normal"] : [variante, "normal"]) {
    const folha = m?.folhas?.[v]
    if (!folha?.celulas) continue
    for (let p = pose, n = 0; p && n < 4; p = RESERVA[p], n++) {
      const c = folha.celulas[`${quadro}_${p}`]
      if (c?.xywh?.length === 4) return { variante: v, arquivo: folha.arquivo, mascara: folha.mascara, pose: p, celula: c }
    }
    const c = folha.celulas[`${quadro}_parado`]
    if (c) return { variante: v, arquivo: folha.arquivo, mascara: folha.mascara, pose: "parado", celula: c }
  }
  return null
}

function folhaBlob(id, arquivo) {
  const k = `${id}/${arquivo}`
  let p = blobs.get(k)
  if (!p) {
    p = baixar(`${pasta}/${id}/${arquivo}`, "blob")
    p.catch(() => blobs.apagar((x) => x === k))
    blobs.set(k, p)
  }
  return p
}

const HEX = /^#?([0-9a-f]{6})$/i
/**
 * The cell with the team's colour on its clothes: the sheet's twin `mascara` (same grid; its red channel is how much
 * of each pixel is the garment that takes the colour). The garment is dyed (tingir, shared with personagem.js's
 * live model): the team's own colour where it's lit, its folds and shade kept, the outlines left alone. On a page or
 * in a worker (OffscreenCanvas).
 */
async function pintar(base, mascara, [x, y, w, h], cor) {
  const m = await createImageBitmap(mascara, x, y, w, h)
  const c = new OffscreenCanvas(w, h)
  const g = c.getContext("2d", { willReadFrequently: true })
  g.drawImage(m, 0, 0)
  m.close()
  const peso = g.getImageData(0, 0, w, h).data
  g.clearRect(0, 0, w, h)
  g.drawImage(base, 0, 0)
  const px = g.getImageData(0, 0, w, h)
  tingir(px.data, peso, cor)
  g.putImageData(px, 0, 0)
  return createImageBitmap(c)
}

const luz = (d, i) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]
/**
 * Dyes RGBA pixels `d` where `peso` (RGBA, its red channel) says, in place: each pixel takes the colour `cor`
 * ("#rrggbb" or "rrggbb") times its lightness over the garment's lit tone (the 90th percentile of the dyed pixels'
 * lightness), so a white shirt in Flamengo's red is red, not pink, and a fold stays a fold.
 */
export function tingir(d, peso, cor) {
  const n = parseInt(String(cor).replace("#", ""), 16)
  const alvo = [n >> 16, (n >> 8) & 255, n & 255]
  const luzes = []
  for (let i = 0; i < d.length; i += 4) if (peso[i] > 127 && d[i + 3] > 0) luzes.push(luz(d, i))
  if (!luzes.length) return
  luzes.sort((a, b) => a - b)
  const ref = Math.max(1, luzes[Math.floor(0.9 * (luzes.length - 1))])
  for (let i = 0; i < d.length; i += 4) {
    const a = peso[i] / 255
    if (!a || !d[i + 3]) continue
    const k = luz(d, i) / ref
    for (let c = 0; c < 3; c++) d[i + c] = Math.round(d[i + c] * (1 - a) + Math.min(255, alvo[c] * k) * a)
  }
}

/**
 * One picture: `{ bitmap, w, h, ancoras, pose, variante }` (an ImageBitmap of the cell alone, its size in pixels, the
 * anchors [u, v] in the cell), or null when the character has no sheet or no such frame. `cor` ("#rrggbb", their
 * shirt's) paints the clothes of a character whose sheet has a `mascara` (the defaults; a special keeps its own look).
 * Don't close the bitmap: it is shared and the cache closes it.
 */
export async function celula(id, opcoes = {}) {
  const { quadro = "inteiro", pose = "parado", variante = "normal" } = opcoes
  const cor = HEX.exec(opcoes.cor ?? "")?.[1]?.toLowerCase()
  const altura = opcoes.altura > 0 ? opcoes.altura : 0
  const m = await manifesto(id)
  const e = escolher(m, { quadro, pose, variante, altura })
  if (!e) return null
  // Cached by what's cut (sheet, cell, colour), not by what was asked: every size of the same cell shares it.
  const base = `${id}|${e.arquivo}|${e.celula.xywh.join(",")}`
  const simples = () => {
    let p = celulas.get(base)
    if (!p) {
      p = folhaBlob(id, e.arquivo).then(async (blob) => {
        if (!blob) return null
        const [x, y, w, h] = e.celula.xywh
        const bitmap = await createImageBitmap(blob, x, y, w, h)
        return { bitmap, w, h, ancoras: e.celula.ancoras ?? {}, pose: e.pose, variante: e.variante, grande: !!e.grande }
      })
      p.catch(() => celulas.apagar((k) => k === base))
      celulas.set(base, p)
    }
    return p
  }
  // their shirt's colour, only on a sheet with a mask (a default's; a special keeps its own look)
  if (!cor || !e.mascara) return simples()
  const k = `${base}|${cor}`
  let p = celulas.get(k)
  if (!p) {
    p = Promise.all([simples(), folhaBlob(id, e.mascara)]).then(async ([c, blob]) =>
      c && blob ? { ...c, bitmap: await pintar(c.bitmap, blob, e.celula.xywh, cor) } : null,
    )
    p.catch(() => celulas.apagar((x) => x === k))
    celulas.set(k, p)
  }
  return (await p) ?? simples()
}

/** The ball's map (bola.webp) as an ImageBitmap, or null. */
export function bola(id) {
  if (!ID.test(id ?? "")) return Promise.resolve(null)
  let p = bolas.get(id)
  if (!p) {
    p = baixar(`${pasta}/${id}/bola.webp`, "blob").then((b) => (b ? createImageBitmap(b) : null))
    p.catch(() => bolas.apagar((x) => x === id))
    bolas.set(id, p)
  }
  return p
}

/** Forget a character (a scene that's done with it): its bitmaps are closed. */
export function soltar(id) {
  celulas.apagar((k) => k.startsWith(`${id}|`))
  bolas.apagar((k) => k === id)
  blobs.apagar((k) => k.startsWith(`${id}/`))
  manifestos.apagar((k) => k === id)
}
