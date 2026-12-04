/**
 * The Retrospectiva's share image: a 1080×1920 story with their fan, arms up, over the stand's strip, and their year in
 * six tiles, drawn on a canvas in the brand's tokens (read from the page, never retyped) and Space Grotesk.
 */
import { pedir, soltar, vestido, type Quem } from "@/components/site/fan/estudio"
import { retrospectiva as T, ANO } from "@/content/retrospectiva"

export const W = 1080
export const H = 1920

export interface Tile {
  value: string
  label: string
  /** An emblem drawn before the value (the Σ rank's). */
  icon?: string
}

const token = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

function carregarImagem(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, nao) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = nao
    img.src = src
  })
}

/** The 45° cut on two opposite corners, as the site's `cut`. */
function cortado(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: number) {
  ctx.beginPath()
  ctx.moveTo(x + c, y)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x + w, y + h - c)
  ctx.lineTo(x + w - c, y + h)
  ctx.lineTo(x, y + h)
  ctx.lineTo(x, y + c)
  ctx.closePath()
}

/**
 * The picture as a PNG: the fan from `quem`, `login` big, their best places as chips (`selos`, first place in gold),
 * and the tiles (up to six, two columns).
 */
export async function fazerCartao({ quem, login, tiles, selos = [] }: { quem: Quem; login: string; tiles: Tile[]; selos?: string[] }): Promise<Blob> {
  const klein = token("--color-klein", "#002fa7")
  const claro = token("--color-klein-claro", "#85a7ff")
  const paper = token("--color-paper", "#f4f5f7")
  const navy = token("--color-navy", "#001447")
  const ouro = token("--color-ouro", "#ffd166")
  const fonte = getComputedStyle(document.body).fontFamily
  await document.fonts.ready

  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")!

  // The ground: Klein and the lattice, 48 px here (the site's 24 at twice the size).
  ctx.fillStyle = klein
  ctx.fillRect(0, 0, W, H)
  ctx.save()
  ctx.strokeStyle = claro
  ctx.globalAlpha = 0.22
  ctx.lineWidth = 2
  const passo = 48 * Math.SQRT2
  for (let d = -H; d < W + H; d += passo) {
    ctx.beginPath()
    ctx.moveTo(d, 0)
    ctx.lineTo(d + H, H)
    ctx.moveTo(d, H)
    ctx.lineTo(d + H, 0)
    ctx.stroke()
  }
  ctx.restore()

  // On top: the eyebrow and their name.
  ctx.fillStyle = claro
  ctx.font = `500 34px ${fonte}`
  ctx.letterSpacing = "5px"
  ctx.fillText(T.title.toUpperCase(), 80, 150)
  ctx.letterSpacing = "0px"
  ctx.fillStyle = paper
  let tamanho = 104
  ctx.font = `600 ${tamanho}px ${fonte}`
  while (ctx.measureText(login).width > W - 160 && tamanho > 48) ctx.font = `600 ${(tamanho -= 4)}px ${fonte}`
  ctx.letterSpacing = "-2px"
  ctx.fillText(login, 80, 150 + 24 + tamanho)
  ctx.letterSpacing = "0px"

  // Their best places, as chips in a row under the name (as many as fit).
  let x = 80
  ctx.font = `600 36px ${fonte}`
  for (const t of selos) {
    const w = ctx.measureText(t).width + 48
    if (x + w > W - 80) break
    ctx.fillStyle = t.startsWith("1º") ? ouro : paper
    cortado(ctx, x, 322, w, 64, 12)
    ctx.fill()
    ctx.fillStyle = t.startsWith("1º") ? navy : klein
    ctx.fillText(t, x + 24, 322 + 45)
    x += w + 16
  }

  // Their fan, arms up, on the stand's strip (its end a true 45°).
  const topo = selos.length ? 420 : 330
  const alturaFan = selos.length ? 610 : 700
  const faixa = 72
  ctx.fillStyle = navy
  ctx.beginPath()
  ctx.moveTo(0, topo + alturaFan - 20)
  ctx.lineTo(W - faixa, topo + alturaFan - 20)
  ctx.lineTo(W, topo + alturaFan - 20 + faixa)
  ctx.lineTo(0, topo + alturaFan - 20 + faixa)
  ctx.closePath()
  ctx.fill()
  try {
    const { look, codigo } = await vestido(JSON.stringify(quem))
    const { chave, fotos } = pedir(look, codigo, "inteiro", alturaFan, ["cima"])
    try {
      const foto = await fotos[0]
      const img = await carregarImagem(foto.src)
      const largura = (img.width / img.height) * alturaFan
      ctx.drawImage(img, (W - largura) / 2, topo, largura, alturaFan)
    } finally {
      soltar(chave)
    }
  } catch {
    // Without WebGL there's no fan: the strip stays, the numbers carry the picture.
  }

  // The tiles: two columns, cut like the site's cards, navy over the Klein.
  const y0 = topo + alturaFan + faixa + 40
  const gap = 24
  const tw = (W - 160 - gap) / 2
  const th = 190
  for (const [i, tile] of tiles.slice(0, 6).entries()) {
    const x = 80 + (i % 2) * (tw + gap)
    const y = y0 + Math.floor(i / 2) * (th + gap)
    ctx.save()
    ctx.globalAlpha = 0.55
    ctx.fillStyle = navy
    cortado(ctx, x, y, tw, th, 24)
    ctx.fill()
    ctx.restore()
    let vx = x + 36
    if (tile.icon) {
      try {
        const icone = await carregarImagem(tile.icon)
        ctx.drawImage(icone, vx, y + 34, 76, 76)
        vx += 92
      } catch {}
    }
    ctx.fillStyle = paper
    ctx.font = `600 84px ${fonte}`
    ctx.letterSpacing = "-1px"
    ctx.fillText(tile.value, vx, y + 102)
    ctx.letterSpacing = "0px"
    ctx.fillStyle = claro
    ctx.font = `500 30px ${fonte}`
    ctx.fillText(tile.label, x + 36, y + 152)
  }

  // At the foot: where to make yours.
  ctx.fillStyle = paper
  ctx.font = `500 32px ${fonte}`
  ctx.textAlign = "center"
  ctx.fillText(T.card.site, W / 2, H - 70)

  return new Promise((ok, nao) => canvas.toBlob((b) => (b ? ok(b) : nao(new Error("toBlob"))), "image/png"))
}

/** The file's name: "retrospectiva-2026-<login>.png". */
export const nomeDoArquivo = (login: string) => `retrospectiva-${ANO}-${login}.png`
