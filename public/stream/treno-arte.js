// Santa's sleigh as a cartoon, drawn on a 2D canvas: four reindeer in single file (Rudolph leading, his nose lit) on
// reins with bells, the red sleigh with gold runners, Santa waving and his sack of presents, and the gold sparkles of
// its trail. Shared by the camera's sleigh (treno.js) and the stand's Christmas Pix (caos-natal.js).
//
//   const { equipe, faisca, COMPRIMENTO, SACO } = arteDoTreno(ctx)
//   equipe(t)                     the team at the context's origin, facing +x, t its clock in seconds
//   faisca(x, y, r, cor, alfa)    one four-pointed sparkle
//   COMPRIMENTO                   its length in its own units, from the sack's back to Rudolph's nose
//   SACO                          where the sack's mouth is, in its own units (presents come out of it)

const NAVY = "#001447"

export function arteDoTreno(g) {
  // --- The drawing: everything faces +x (where it flies), in units of about a pixel at scale 1 ------------------------
  function linha(w = 2.6) {
    g.lineWidth = w
    g.strokeStyle = NAVY
    g.lineJoin = "round"
    g.lineCap = "round"
  }
  function elipse(x, y, rx, ry, cor, rot = 0) {
    g.beginPath()
    g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
    g.fillStyle = cor
    g.fill()
    g.stroke()
  }
  function perna(x, y, ang, joelho, cor) {
    // Thigh then shin, the knee bending `joelho`, a dark hoof.
    const a = x + Math.sin(ang) * 13
    const b = y + Math.cos(ang) * 13
    const c = a + Math.sin(ang + joelho) * 13
    const d = b + Math.cos(ang + joelho) * 13
    g.lineWidth = 9.5
    g.strokeStyle = NAVY
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(a, b)
    g.lineTo(c, d)
    g.stroke()
    g.lineWidth = 5.5
    g.strokeStyle = cor
    g.stroke()
    g.fillStyle = "#3b2414"
    g.beginPath()
    g.arc(c, d, 3.4, 0, Math.PI * 2)
    g.fill()
  }
  function galho(pts) {
    g.beginPath()
    g.moveTo(...pts[0])
    for (const p of pts.slice(1)) g.lineTo(...p)
    g.lineWidth = 6
    g.strokeStyle = NAVY
    g.stroke()
    g.lineWidth = 3
    g.strokeStyle = "#e3c48d"
    g.stroke()
  }
  // One reindeer, its body's centre at 0,0; `f` the gallop's phase (radians), `nariz` Rudolph's.
  function rena(f, nariz, t) {
    const COR = "#9b6234"
    const s = Math.sin(f)
    // The far legs first, darker.
    perna(-20, 4, 0.9 + 0.55 * s, -0.5 - 0.4 * Math.max(0, -s), "#7a4a24")
    perna(17, 5, -0.9 + 0.55 * s, 0.6 + 0.4 * Math.max(0, s), "#7a4a24")
    linha()
    // Tail: a white tuft.
    elipse(-33, -6, 7, 4.5, "#f4f5f7", -0.5)
    // Neck, up to the head.
    g.beginPath()
    g.moveTo(14, -10)
    g.quadraticCurveTo(26, -22, 31, -34)
    g.lineTo(41, -30)
    g.quadraticCurveTo(34, -14, 26, 6)
    g.closePath()
    g.fillStyle = COR
    g.fill()
    g.stroke()
    elipse(0, 0, 31, 15, COR)
    g.save()
    g.beginPath()
    g.ellipse(0, 0, 31, 15, 0, 0, Math.PI * 2)
    g.clip()
    g.fillStyle = "#d9b48a"
    g.beginPath()
    g.ellipse(2, 12, 26, 9, 0, 0, Math.PI * 2)
    g.fill()
    g.restore()
    // The harness: a red strap with a gold bell.
    g.save()
    g.beginPath()
    g.ellipse(0, 0, 31, 15, 0, 0, Math.PI * 2)
    g.clip()
    g.fillStyle = "#c81e2e"
    g.fillRect(-8, -16, 8, 32)
    g.restore()
    linha(2)
    elipse(-4, 10, 4, 4, "#ffd23f")
    // The near legs.
    perna(-17, 6, 0.9 - 0.55 * s, -0.5 - 0.4 * Math.max(0, s), COR)
    perna(20, 6, -0.9 - 0.55 * s, 0.6 + 0.4 * Math.max(0, -s), COR)
    // Antlers, then the head over them.
    galho([[33, -40], [28, -54], [20, -62]])
    galho([[29, -51], [36, -60]])
    galho([[24, -58], [22, -66]])
    linha()
    elipse(30, -40, 6, 3.5, "#7a4a24", -0.6)
    elipse(39, -36, 12, 9, COR, 0.2)
    elipse(49, -32, 8.5, 6.5, "#b37a48", 0.15)
    g.fillStyle = "#f4f5f7"
    g.beginPath()
    g.arc(41, -40, 3.6, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = NAVY
    g.beginPath()
    g.arc(42.2, -40, 1.9, 0, Math.PI * 2)
    g.fill()
    if (nariz) {
      const brilho = 0.75 + 0.25 * Math.sin(t * 9)
      const halo = g.createRadialGradient(57, -33, 1, 57, -33, 22)
      halo.addColorStop(0, `rgba(255,80,80,${0.75 * brilho})`)
      halo.addColorStop(1, "rgba(255,60,60,0)")
      g.fillStyle = halo
      g.beginPath()
      g.arc(57, -33, 22, 0, Math.PI * 2)
      g.fill()
      linha(2)
      elipse(57, -33, 5.2, 5.2, "#ff2d2d")
      g.fillStyle = "rgba(255,255,255,.8)"
      g.beginPath()
      g.arc(55.6, -34.6, 1.6, 0, Math.PI * 2)
      g.fill()
    } else {
      g.fillStyle = "#2a1a10"
      g.beginPath()
      g.arc(56.5, -33, 3.2, 0, Math.PI * 2)
      g.fill()
    }
  }
  // The sleigh, Santa and his sack; its front at about x 45, the runners' bottom at y 34.
  function treno(t) {
    linha()
    // The sack behind Santa, presents peeking out.
    elipse(-58, -22, 22, 26, "#a0703f", -0.3)
    linha(2)
    for (const [x, y, w, cor, laco] of [[-70, -52, 16, "#3ddc97", "#e03131"], [-52, -56, 14, "#4dd4ff", "#ffd23f"], [-62, -44, 12, "#ffd23f", "#e03131"]]) {
      g.fillStyle = cor
      g.fillRect(x, y, w, w)
      g.strokeRect(x, y, w, w)
      g.fillStyle = laco
      g.fillRect(x + w / 2 - 2, y, 4, w)
    }
    linha()
    // Santa: body, belt, arm waving, face, beard, hat.
    elipse(-18, -26, 22, 24, "#d42a2a")
    g.fillStyle = "#1d1d1d"
    g.fillRect(-39, -20, 42, 6)
    g.strokeRect(-39, -20, 42, 6)
    g.fillStyle = "#ffd23f"
    g.fillRect(-21, -21, 8, 8)
    const aceno = -0.9 + 0.5 * Math.sin(t * 6)
    g.save()
    g.translate(-4, -36)
    g.rotate(aceno)
    g.beginPath()
    g.roundRect(-5, -26, 10, 28, 5)
    g.fillStyle = "#d42a2a"
    g.fill()
    g.stroke()
    elipse(0, -26, 6.5, 4, "#f4f5f7")
    elipse(0, -32, 6, 6, "#2a6b3a")
    g.restore()
    elipse(-14, -58, 12, 12, "#f2c39c")
    // The beard: a cloud.
    g.fillStyle = "#f4f5f7"
    g.beginPath()
    for (const [x, y, r] of [[-22, -50, 7], [-15, -46, 8.5], [-7, -50, 7], [-12, -40, 7], [-20, -42, 6]]) {
      g.moveTo(x + r, y)
      g.arc(x, y, r, 0, Math.PI * 2)
    }
    g.fill()
    g.stroke()
    g.fill()
    elipse(-4, -60, 3, 2.6, "#e8907f")
    g.fillStyle = NAVY
    g.beginPath()
    g.arc(-8, -63, 1.8, 0, Math.PI * 2)
    g.fill()
    // The hat flops back in the wind.
    g.beginPath()
    g.moveTo(-26, -66)
    g.quadraticCurveTo(-18, -86, -4, -68)
    g.quadraticCurveTo(-28, -80, -42, -66 + 3 * Math.sin(t * 7))
    g.closePath()
    g.fillStyle = "#d42a2a"
    g.fill()
    g.stroke()
    elipse(-43, -65 + 3 * Math.sin(t * 7), 5, 5, "#f4f5f7")
    g.beginPath()
    g.roundRect(-28, -70, 26, 7, 3.5)
    g.fillStyle = "#f4f5f7"
    g.fill()
    g.stroke()
    // The sleigh's body: red, a gold rim, its front curling up.
    g.beginPath()
    g.moveTo(-82, -18)
    g.lineTo(-74, 22)
    g.lineTo(30, 22)
    g.quadraticCurveTo(52, 20, 50, -6)
    g.quadraticCurveTo(48, -20, 36, -18)
    g.quadraticCurveTo(30, -4, 14, -4)
    g.lineTo(-40, -4)
    g.quadraticCurveTo(-52, -4, -60, -22)
    g.closePath()
    g.fillStyle = "#c81e2e"
    g.fill()
    g.stroke()
    g.strokeStyle = "#ffd23f"
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(-72, 14)
    g.lineTo(30, 14)
    g.quadraticCurveTo(44, 12, 44, -4)
    g.stroke()
    // Runners: gold, curling up in front.
    linha(7.5)
    const patim = () => {
      g.beginPath()
      g.moveTo(-80, 34)
      g.lineTo(40, 34)
      g.quadraticCurveTo(62, 34, 60, 18)
      g.quadraticCurveTo(58, 8, 49, 13)
      g.moveTo(-50, 22)
      g.lineTo(-50, 34)
      g.moveTo(12, 22)
      g.lineTo(12, 34)
    }
    patim()
    g.stroke()
    g.lineWidth = 3.5
    g.strokeStyle = "#ffd23f"
    patim()
    g.stroke()
  }
  // A four-pointed sparkle.
  function faisca(x, y, r, cor, a) {
    g.globalAlpha = a
    g.fillStyle = cor
    g.beginPath()
    g.moveTo(x, y - r)
    g.quadraticCurveTo(x, y, x + r, y)
    g.quadraticCurveTo(x, y, x, y + r)
    g.quadraticCurveTo(x, y, x - r, y)
    g.quadraticCurveTo(x, y, x, y - r)
    g.fill()
    g.globalAlpha = 1
  }

  // The team: the sleigh at 0, the reindeer ahead of it in single file, Rudolph leading.
  const RENAS = [110, 190, 270, 350]
  const COMPRIMENTO = 470 // from the sack's back to Rudolph's nose
  function equipe(t) {
    // The reins: from the sleigh's front along the reindeer's backs, with bells on them.
    linha(2.2)
    g.strokeStyle = "#6b3a1f"
    g.beginPath()
    g.moveTo(44, -4)
    let x0 = 44
    let y0 = -4
    RENAS.forEach((x, i) => {
      const y = -6 + Math.sin(t * 10 + i * 1.3) * 3
      g.quadraticCurveTo((x0 + x) / 2, (y0 + y) / 2 + 8, x - 6, y)
      x0 = x
      y0 = y
    })
    g.stroke()
    RENAS.forEach((x, i) => {
      g.save()
      g.translate(x, Math.sin(t * 10 + i * 1.3) * 3)
      rena(t * 10 + i * 1.3, i === RENAS.length - 1, t)
      g.restore()
    })
    g.save()
    g.translate(0, Math.sin(t * 5) * 2)
    treno(t)
    g.restore()
  }

  return { equipe, faisca, COMPRIMENTO, SACO: { x: -60, y: -46 } }
}
