// The living room's TV (festa.html; Luan, 2026-12-14: what's on it "poderia ser algo de verdade ao invés desse rocket
// league improvisado 2D"): the channel's own plays, the Museu's works (public/museu/<id>-momento.mp4, the game alone,
// names already blurred), in a loop: each work's card, then the play with its plate. Drawn on the TV's own canvas
// (640×360) from JPEG frame sheets (scripts/festa/tv_programa.sh: 12 × 12 frames of 320×180 at 10 fps), never a
// <video>, which froze inside a 3D page in OBS's browser (2026-12-11/12 lives). While two guests sit with the
// sofa's controllers, their names in a bug in the corner. The titles and authors are content/museu.ts's.
import { TV } from "./textos.js"

const W = 640, H = 360
const FW = 320, FH = 180, COLS = 12, POR_FOLHA = 144, FPS = 10
const CARTAO = 2.6 // the work's card, before its play
const PROGRAMA = [
  { id: "this-is-rocket", quadros: 182, titulo: "This is Rocket", autor: "Mukkal13", tecnica: "Double tap com leitura de bounce" },
  { id: "esponja-se-consagra-campeao", quadros: 340, titulo: "O Esponja se consagra campeão", autor: "ExponjaBR", tecnica: "Gol na prorrogação que fechou a MD5 em 3–2" },
  { id: "girada-puramente-estetica", quadros: 182, titulo: "Girada puramente estética", autor: "muanlartins", tecnica: "Gol aéreo saindo da parede" },
]

export function criarTv(canvas, { KLEIN, KLEIN_CLARO, PAPEL, NAVY }) {
  const g = canvas.getContext("2d")
  const base = new URL("./tv/", import.meta.url)
  const folhas = new Map() // "<id>-<n>" → Image, loaded as its work comes near
  function folha(id, n) {
    const k = `${id}-${n}`
    if (!folhas.has(k)) {
      const im = new Image()
      im.src = new URL(`${k}.jpg`, base).href
      folhas.set(k, im)
    }
    return folhas.get(k)
  }
  const duracao = (o) => CARTAO + o.quadros / FPS
  const total = PROGRAMA.reduce((s, o) => s + duracao(o), 0)

  function selo(x, y, tam = 15) {
    g.font = `700 ${tam}px 'Space Grotesk', sans-serif`
    g.fillStyle = "#e8b33a"
    g.textAlign = "left"
    g.textBaseline = "alphabetic"
    g.fillText(TV.selo, x, y)
  }

  function cartao(o, k, t) {
    g.fillStyle = NAVY
    g.fillRect(0, 0, W, H)
    // the Museu's wall: a gold frame round the work's first frame
    const im = folha(o.id, 1)
    const fw = 336, fh = 189, fx = (W - fw) / 2, fy = 34
    g.fillStyle = "#c99a2e"
    g.fillRect(fx - 12, fy - 12, fw + 24, fh + 24)
    g.fillStyle = "#8a6418"
    g.fillRect(fx - 4, fy - 4, fw + 8, fh + 8)
    if (im.complete && im.naturalWidth) g.drawImage(im, 0, 0, FW, FH, fx, fy, fw, fh)
    else { g.fillStyle = KLEIN; g.fillRect(fx, fy, fw, fh) }
    const a = Math.min(1, k * 3)
    g.globalAlpha = a
    g.textAlign = "center"
    g.font = "700 15px 'Space Grotesk', sans-serif"
    g.fillStyle = "#e8b33a"
    g.fillText(TV.selo, W / 2, 268)
    g.font = "700 30px 'Space Grotesk', sans-serif"
    g.fillStyle = PAPEL
    g.fillText(o.titulo, W / 2, 304)
    g.font = "500 18px 'Space Grotesk', sans-serif"
    g.fillStyle = KLEIN_CLARO
    g.fillText(`${o.autor} · ${o.tecnica}`, W / 2, 334)
    g.globalAlpha = 1
  }

  function jogada(o, tj) {
    const q = Math.min(o.quadros - 1, Math.floor(tj * FPS))
    const n = Math.floor(q / POR_FOLHA) + 1, i = q % POR_FOLHA
    const im = folha(o.id, n)
    // the next sheet, ahead of time
    if (i > POR_FOLHA - 30 && (n * POR_FOLHA) < o.quadros) folha(o.id, n + 1)
    if (im.complete && im.naturalWidth) g.drawImage(im, (i % COLS) * FW, Math.floor(i / COLS) * FH, FW, FH, 0, 0, W, H)
    // the plate, for the first seconds
    if (tj < 5) {
      const a = Math.min(1, tj * 3, (5 - tj) * 2)
      g.globalAlpha = a
      g.fillStyle = "rgba(0,20,71,0.82)"
      g.fillRect(18, H - 74, Math.max(260, g.measureText(o.titulo).width + 60), 56)
      selo(30, H - 52, 12)
      g.font = "700 20px 'Space Grotesk', sans-serif"
      g.fillStyle = PAPEL
      g.fillText(o.titulo, 30, H - 28)
      g.globalAlpha = 1
    }
  }

  function bug(quem) {
    const txt = `${quem[0]} e ${quem[1]} ${TV.controle}`
    g.font = "700 15px 'Space Grotesk', sans-serif"
    const w = g.measureText(txt).width + 28
    g.fillStyle = "rgba(47,79,184,0.92)"
    g.fillRect(W - w - 14, 14, w, 30)
    g.fillStyle = PAPEL
    g.textAlign = "left"
    g.textBaseline = "middle"
    g.fillText(txt, W - w, 30)
    g.textBaseline = "alphabetic"
  }

  // each frame: `quem` the two on the sofa's controllers (logins, or null), t in seconds
  return function atualizar(t, quem = []) {
    let r = ((t % total) + total) % total
    let o = PROGRAMA[0]
    for (const p of PROGRAMA) {
      if (r < duracao(p)) { o = p; break }
      r -= duracao(p)
    }
    // the next work's first sheet, while this one plays
    folha(PROGRAMA[(PROGRAMA.indexOf(o) + 1) % PROGRAMA.length].id, 1)
    if (r < CARTAO) cartao(o, r / CARTAO, t)
    else jogada(o, r - CARTAO)
    if (quem[0] && quem[1]) bug(quem)
  }
}
