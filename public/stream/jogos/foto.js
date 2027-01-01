// The picture of a game's podium (Luan, 2027-01-01: "deixar o momento registrado … tipo como uma foto do pódio"): the
// scene as it's drawn, without what the page lays over it (nor Luan's camera), each one's name over their head and a
// strip with the game and the day. It's kept with the game (registro.js) and shown in the Museu and on their pages.
import { el } from "./tela.js"

const W = 1600
const CENA = 900 // the scene, whole; the strip goes under it
const FAIXA = 76
const H = CENA + FAIXA
const COR = { navy: "#001447", klein: "#002fa7", papel: "#f4f5f7", 1: "#ffd166", 2: "#d5ddf2", 3: "#e0a070" }
const FONTE = '"Space Grotesk", sans-serif'

/** A box with two cut corners, as all of the channel's. */
function caixa(g, x, y, w, h, k, cor) {
  g.fillStyle = cor
  g.beginPath()
  for (const [i, [px, py]] of [[x + k, y], [x + w, y], [x + w, y + h - k], [x + w - k, y + h], [x, y + h], [x, y + k]].entries()) i ? g.lineTo(px, py) : g.moveTo(px, py)
  g.closePath()
  g.fill()
}
const comAnon = (login) => login.replace(/ \(anon\)$/, "")

/**
 * The flash, the shutter and the picture, a WebP Blob (null if it couldn't). `gente`: [{ a (the actor), login, lugar }],
 * the podium first; who has no place gets a small label (`embaixo`: under their feet, for a front row).
 * `pose` has them look at the camera first (a scene that poses them itself leaves it out).
 */
export async function fotografar({ c, hud, som, titulo, gente, pose = true }) {
  const tela = document.createElement("canvas")
  tela.width = W
  tela.height = H
  const g = tela.getContext("2d")
  await document.fonts.load(`700 30px ${FONTE}`).catch(() => {})
  if (pose) {
    for (const { a, lugar } of gente) {
      a?.olha(c.camera.position.clone())
      a?.cara(lugar === 1 ? "riso" : "sorriso").tocar(lugar === 1 ? "vibrar" : "aplaudir", { transicao: 0.25 })
    }
    await c.espera(0.7)
  }
  await new Promise((ok) => {
    // right after a frame is drawn, before the browser takes it: the picture is still there to be read
    const sair = c.depois(() => {
      sair()
      const k = W / 1920
      g.drawImage(c.render.domElement, 0, 0, W, CENA)
      const postas = []
      for (const { a, login, lugar, embaixo } of gente) {
        if (!a?.raiz.visible) continue
        const p = c.naTela([a.pos.x, embaixo ? a.pos.y - 0.04 : a.pos.y + a.altura + 0.06, a.pos.z + (embaixo ? 0.2 : 0)])
        if (!p.frente || p.x < 0 || p.x > 1920) continue
        const t = lugar ? 34 - 3 * Math.min(3, lugar) + 3 : 19
        g.font = `${lugar ? 700 : 600} ${t}px ${FONTE}`
        const texto = `${lugar ? `${lugar}º ` : ""}${comAnon(login)}`
        const w = g.measureText(texto).width + t * 1.1
        const h = t * 1.5
        let x = Math.min(W - w - 8, Math.max(8, p.x * k - w / 2))
        // two of the podium's side by side make room for each other before one goes over the other
        for (const o of lugar ? postas : []) {
          const y = p.y * k - h
          const falta = Math.min(o.x + o.w, x + w) - Math.max(o.x, x) + 8
          if (falta > 8 && falta < 110 && y < o.y + o.h && o.y < y + h) x += x < o.x ? -falta : falta
        }
        let y = embaixo ? p.y * k : Math.max(8, p.y * k - h)
        for (let i = 0; i < 12; i++) {
          const o = postas.find((o) => x < o.x + o.w + 4 && o.x < x + w + 4 && y < o.y + o.h + 3 && o.y < y + h + 3)
          if (!o) break
          y = o.y - h - 4
        }
        postas.push({ x, y, w, h })
        caixa(g, x, y, w, h, t * 0.3, COR[lugar] ?? COR.navy)
        g.fillStyle = COR[lugar] ? COR.navy : COR.papel
        g.textBaseline = "middle"
        g.fillText(texto, x + t * 0.55, y + h * 0.53)
      }
      g.fillStyle = COR.navy
      g.fillRect(0, H - FAIXA, W, FAIXA)
      g.fillStyle = COR[1]
      g.fillRect(0, H - FAIXA, W, 5)
      g.textBaseline = "middle"
      const y = H - FAIXA / 2 + 3
      const dia = new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" })
      g.font = `500 28px ${FONTE}`
      const direita = `${dia} · muanlartins`
      const wd = g.measureText(direita).width
      g.fillStyle = COR.papel
      g.fillText(direita, W - 36 - wd, y)
      g.font = `700 38px ${FONTE}`
      g.fillText(titulo, 36, y, W - wd - 120)
      ok()
    })
  })
  const luz = el("div", "foto-luz")
  hud.append(luz)
  luz.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: "ease-out" }).onfinish = () => luz.remove()
  if (som) {
    const t = som.agora()
    for (const d of [0, 0.09]) som.chiado(t + d, 0.05, { freq: 3800, tipo: "bandpass", q: 1.2, ganho: 0.5 }), som.tom(d ? 900 : 1500, t + d, 0.03, { tipo: "square", ganho: 0.1, corte: 5000 })
    som.tom(2600, t + 0.16, 0.9, { ganho: 0.03, ate: 5200, ataque: 0.1 })
  }
  return new Promise((ok) => tela.toBlob(ok, "image/webp", 0.86))
}
