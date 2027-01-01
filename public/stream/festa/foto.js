// The birthday's photograph with everybody's name on it (Luan, 2027-01-01: "aparecer o nome do pessoal na foto"):
// each name on a small paper tag by its own face, never over anybody's, as near to it as there's room.
//
// `colocarNomes` is the layout alone (a test runs it): rostos [{ nome, x, y, r, w, h, peso }] (the face's middle and
// radius on the picture, the tag's size) → the same with where its tag's middle goes, { tx, ty }.

const toca = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))
const caixa = (x, y, w, h) => ({ x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 })

export function colocarNomes(rostos, { W, H, margem = 8 } = {}) {
  const faces = rostos.map((f) => caixa(f.x, f.y, f.r * 1.5, f.r * 1.7))
  const postas = []
  const saida = new Map()
  // whoever it's for first, then the nearest (the biggest faces)
  for (const f of [...rostos].sort((a, b) => (b.peso ?? 0) - (a.peso ?? 0) || b.r - a.r)) {
    const i = rostos.indexOf(f)
    let melhor = null
    // on the chest, lower and to the sides of it, then over the head
    for (const [dy, custo] of [[1.25, 0], [1.6, 0.06], [2.0, 0.14], [2.45, 0.24], [-1.45, 0.2], [-1.85, 0.3], [-2.3, 0.45], [-2.8, 0.6], [-3.4, 0.8], [3.0, 0.5], [3.6, 0.8]])
      for (const dx of [0, -0.35, 0.35, -0.7, 0.7, -1.05, 1.05, -1.6, 1.6, -2.2, 2.2]) {
        const x = Math.min(W - margem - f.w / 2, Math.max(margem + f.w / 2, f.x + dx * f.r))
        const y = Math.min(H - margem - f.h / 2, Math.max(margem + f.h / 2, f.y + dy * f.r))
        const c = caixa(x, y, f.w, f.h), area = f.w * f.h
        let nota = custo + Math.abs(dx) * 0.16
        for (let k = 0; k < faces.length; k++) nota += ((k === i ? 6 : 4) * toca(c, faces[k])) / area
        for (const p of postas) nota += toca(c, caixa(p.x, p.y, p.w + 6, p.h + 4)) ? 5 + (9 * toca(c, caixa(p.x, p.y, p.w + 6, p.h + 4))) / area : 0
        if (!melhor || nota < melhor.nota) melhor = { x, y, nota, w: f.w, h: f.h }
      }
    postas.push(melhor)
    saida.set(f, { ...f, tx: melhor.x, ty: melhor.y })
  }
  return rostos.map((f) => saida.get(f))
}

/** The tags drawn on `g`, whose picture is W × H: pessoas [{ nome, x, y, r, tipo }], tipo "dele" (whose birthday it
 * is), "dono" (Luan) or none. */
export function escreverNomes(g, pessoas, { W, H, NAVY, PAPEL, OURO, KLEIN }) {
  const n = pessoas.length
  const tam = n <= 12 ? 26 : n <= 24 ? 23 : n <= 40 ? 20 : 17
  g.save()
  g.textAlign = "center"
  g.textBaseline = "middle"
  const letra = (p) => `700 ${p.tipo === "dele" ? Math.round(tam * 1.35) : tam}px 'Space Grotesk', sans-serif`
  const medidos = pessoas.map((p) => {
    g.font = letra(p)
    const t = p.tipo === "dele" ? tam * 1.35 : tam
    return { ...p, w: g.measureText(p.nome).width + t * 0.75, h: t * 1.36, peso: p.tipo === "dele" ? 2 : p.tipo === "dono" ? 1 : 0 }
  })
  for (const p of colocarNomes(medidos, { W, H })) {
    const [fundo, tinta] = p.tipo === "dele" ? [OURO, NAVY] : p.tipo === "dono" ? [KLEIN, PAPEL] : ["rgba(244,245,247,0.94)", NAVY]
    // a thread back to the face when the tag had to go far from it
    if (Math.hypot(p.tx - p.x, p.ty - p.y) > p.r * 2.1) {
      g.strokeStyle = fundo
      g.lineWidth = 2.5
      g.beginPath()
      g.moveTo(p.tx, p.ty)
      g.lineTo(p.x, p.y + p.r * 0.8 * Math.sign(p.ty - p.y))
      g.stroke()
    }
    g.fillStyle = "rgba(0,20,71,0.28)"
    g.beginPath()
    g.roundRect(p.tx - p.w / 2 + 1, p.ty - p.h / 2 + 3, p.w, p.h, 6)
    g.fill()
    g.fillStyle = fundo
    g.beginPath()
    g.roundRect(p.tx - p.w / 2, p.ty - p.h / 2, p.w, p.h, 6)
    g.fill()
    g.font = letra(p)
    g.fillStyle = tinta
    g.fillText(p.nome, p.tx, p.ty + 1)
  }
  g.restore()
}
