/**
 * The pictures of a made-to-measure character: cut from the sheets baked with it (public/stream/torcedor3d/folhas.js)
 * or, for a character still without them, rendered from its GLB (personagem.js) one batch at a time on the page's one
 * hidden canvas for them; as PNGs behind blob URLs, cached by id, variant, frame, height and pose. Nothing here runs in
 * Node.
 */
import type { Choice } from "@/lib/profile"
import type { Pose, Quadro } from "@/lib/torcedor3d-fotos"
import type { Picture } from "@/components/site/fan/estudio"
import { ehReceita, exibido } from "@/public/stream/torcedor3d/elenco.js"

const ID = /^[a-z0-9]{4,16}$/
/** The character someone's profile saved (`aparencia.personagem`), published or not, or null. */
export function personagemDe(a: Choice | null | undefined): string | null {
  const id = a && typeof a === "object" ? (a as { personagem?: unknown }).personagem : null
  return typeof id === "string" && ID.test(id) ? id : null
}
/** The character someone is drawn as: the one they saved when they may use it, else their default (elenco.js). */
export function exibidoDe(a: Choice | null | undefined, login?: string | null): string {
  return exibido(a, login)
}

type Modulo = typeof import("@/public/stream/torcedor3d/personagem.js")
type Folhas = typeof import("@/public/stream/torcedor3d/folhas.js")
let folhas: Promise<Folhas> | null = null
const carregarFolhas = () => (folhas ??= import("@/public/stream/torcedor3d/folhas.js"))

/** The variant a picture wears: December's Santa hat, or none. */
export type Variante = "normal" | "gorro" | "elfo"

/** The frames the sheets have; the rest (`olhos`) is rendered from the GLB. */
const NA_FOLHA = new Set<Quadro>(["inteiro", "cabeca", "alto", "corpo"])

/** Each frame's width over its height (boneco.js's FOTO, personagem.js's QUADROS): the box <Torcedor3D> draws in. */
const ASPECTO: Partial<Record<Quadro, number>> = { inteiro: 4.5 / 5.3, cabeca: 3.0 / 3.4, alto: 3.6 / 4.4, corpo: 1 }

/** A sheet's cell as the whole frame: as tall as the cell, centred across the frame's width (never stretched). */
async function bitmapPng(b: ImageBitmap, quadro: Quadro): Promise<Picture> {
  const c = document.createElement("canvas")
  c.height = b.height
  c.width = Math.max(1, Math.round(b.height * (ASPECTO[quadro] ?? b.width / b.height)))
  c.getContext("2d")!.drawImage(b, Math.round((c.width - b.width) / 2), 0)
  return png(c)
}

/** A picture cut from the character's sheet, or null when it has none yet (the GLB then draws it). */
async function daFolha(id: string, quadro: Quadro, pose: Pose, variante: Variante, cor?: string, altura?: number): Promise<Picture | null> {
  // a creator's character (K1:/KP:) has no sheets: it's built from the kit and photographed
  if (!NA_FOLHA.has(quadro) || ehReceita(id)) return null
  const F = await carregarFolhas()
  // `altura` (device pixels): a picture shown big is cut from the big sheet when the character has one
  const c = await F.celula(id, { quadro, pose, variante, cor, altura })
  return c ? bitmapPng(c.bitmap, quadro) : null
}

/** The ball's map from bola.webp, drawn on a canvas `2·altura × altura`, or null when the character has none yet. */
export async function bolaDoPersonagem(id: string, altura: number, natal = false, cor = ""): Promise<HTMLCanvasElement | null> {
  if (ehReceita(id)) return (await carregar()).mapaDaBola(id, altura, natal ? "gorro" : null, cor)
  const F = await carregarFolhas()
  const b = await F.bola(id)
  if (!b) return null
  const c = document.createElement("canvas")
  c.width = altura * 2
  c.height = altura
  const g = c.getContext("2d")!
  g.imageSmoothingQuality = "high"
  g.drawImage(b, 0, 0, c.width, c.height)
  return c
}
let modulo: Promise<Modulo> | null = null
const carregar = () => (modulo ??= import("@/public/stream/torcedor3d/personagem.js"))

const feitas = new Map<string, Promise<Picture>>()
/** Pictures kept at most; past it the oldest go, their blob URLs revoked (an <img> already showing one keeps it). */
const GUARDAR = 400
function guardar(chave: string, f: Promise<Picture>) {
  feitas.set(chave, f)
  for (const [velha, v] of feitas) {
    if (feitas.size <= GUARDAR) break
    feitas.delete(velha)
    v.then((p) => URL.revokeObjectURL(p.src), () => {})
  }
}
let fila: Promise<unknown> = Promise.resolve()

async function png(c: HTMLCanvasElement): Promise<Picture> {
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png"))
  if (!blob) throw new Error("png")
  return { src: URL.createObjectURL(blob), w: c.width, h: c.height }
}

/**
 * One promise per pose, the same for whoever asks again: cut from the character's sheet when it has one (no GLB, no
 * WebGL), else baked from its GLB (without the variant's hat).
 */
export function fotosDoPersonagem(id: string, quadro: Quadro, altura: number, poses: Pose[], variante: Variante = "normal", cor?: string): Promise<Picture>[] {
  const chave = (p: Pose) => `${id}|${variante}|${quadro}|${altura}|${p}|${cor ?? ""}`
  const faltam = poses.filter((p, i) => poses.indexOf(p) === i && !feitas.has(chave(p)))
  if (faltam.length) {
    // The sheet first; what it can't give comes from the GLB, in one batch on the shared queue.
    const folha = faltam.map((p) => daFolha(id, quadro, p, variante, cor, altura).catch(() => null))
    const doGlb = Promise.all(folha).then((fs) => faltam.filter((_, i) => !fs[i]))
    const lote = fila.then(async () => {
      const resto = await doGlb
      if (!resto.length) return {} as Record<Pose, HTMLCanvasElement>
      const M = await carregar()
      await new Promise((r) => requestAnimationFrame(r))
      // the team's colour, for a creator's character's plain shirt (the key carries it without its "#")
      // and December's hat, on a creator's character (a made-to-measure one has it on its sheet)
      const chapeu = variante !== "normal" ? variante : null
      const fotos = await M.fotos(id, resto, { altura, quadro, cor: cor ? `#${cor.replace("#", "")}` : "", chapeu })
      if (!fotos) throw new Error(`personagem ${id}`)
      return fotos as Record<Pose, HTMLCanvasElement>
    })
    fila = lote.catch(() => null)
    faltam.forEach((p, i) => {
      const f = folha[i].then((pronta) => pronta ?? lote.then((fotos) => png(fotos[p])))
      f.catch(() => feitas.delete(chave(p)))
      guardar(chave(p), f)
    })
  }
  return poses.map((p) => feitas.get(chave(p))!)
}
