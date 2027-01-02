// What the Bomba's pages share to draw with: its colours and the puff of smoke (midia/fumaca.webp, 16 pictures of one
// puff's life, rendered by scripts/bomba/).
export const NAVY = "#001447"
export const PAPEL = "#f4f5f7"
export const OURO = "#ffd23f"

let folha = null
export function carregarFumaca() {
  if (folha) return folha
  folha = new Image()
  folha.src = new URL("midia/fumaca.webp", import.meta.url).href
  return folha
}
/** One puff on a canvas: its middle, half its size, how far into its life (0…1), how solid, its turn. */
export function baforada(g, x, y, s, k, alfa, giro = 0) {
  const f = carregarFumaca()
  if (!f.complete || !f.naturalWidth || k < 0 || k >= 1) return
  const n = Math.min(15, Math.floor(k * 16))
  const c = f.naturalWidth / 4
  const antes = g.globalAlpha
  g.save()
  g.globalAlpha = antes * alfa * Math.min(1, k * 12) * (1 - k) ** 0.6
  g.translate(x, y)
  g.rotate(giro)
  g.drawImage(f, (n % 4) * c, Math.floor(n / 4) * c, c, c, -s, -s, s * 2, s * 2)
  g.restore()
}
