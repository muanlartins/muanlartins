// The world's own camera, for the live (ilha.html?menu&camera): no interface, slow moves and a cut every ten seconds or
// so between the places and the people in them, as a documentary would. It only watches: to the server it's a visitor.
import * as THREE from "three"

// [from, looking at, where it has got to by the end, lens]
const LUGARES = {
  "Praça do Σ": [[[4.5, 6.2, 29], [-0.6, 3.9, 0], [3.2, 4.6, 23], 46], [[3.6, 2.2, 10.5], [-0.3, 2, 0], [-1.5, 2.4, 11.2], 40], [[-26, 15, -34], [0, 1, 0], [-18, 15, -38], 40]],
  Cinema: [[[1.5, 2.4, 0.5], [9.6, 3.2, -10.5], [3.1, 2.3, -1.4], 46]],
  Fliperama: [[[-1.5, 2.6, 0], [-9, 3.2, -11], [-3, 2.4, -2], 48]],
  "Torre do relógio": [[[2.5, 2, 2.5], [0, 6.4, -14], [1.2, 2.6, 0.8], 54]],
  Estação: [[[-9, 4.4, 13], [-20.5, 2.2, 0], [-11.5, 3.6, 10.5], 44]],
  Vizinhança: [[[46, 2.3, 15], [70, 2.3, 23.2], [49.5, 2.6, 16.2], 50], [[29.5, 4.6, 10.2], [52, 1.6, 17.2], [33, 4, 11.4], 46], [[58, 7.5, 20.5], [80, 2.4, 26], [61, 6.2, 21], 46]],
  Mirante: [[[26, 15.5, -58], [15, 9.6, -88], [20, 14.5, -62], 50], [[-6, 12, -79], [18, 10.6, -92], [-1, 11.6, -77.6], 52], [[16, 40, -50], [16, 8, -90], [4, 38, -54], 42]],
  "": [[[30, 13, 52], [-1, -1.5, -2], [22, 12, 54], 38], [[20, 34, 78], [32, -4, 8], [30, 33, 78], 42]],
}
const V = (a) => new THREE.Vector3(...a)

export function criarCamera({ gente, chao, perto, quantos, sorte = Math.random }) {
  const el = document.createElement("div"); el.className = "legenda-camera"; el.innerHTML = "<b></b><span></span>"; document.body.append(el)
  document.body.classList.add("so-camera")
  const lugares = Object.entries(LUGARES).flatMap(([nome, l]) => l.map((c) => [nome, c]))
  let plano = null, t = 0, dura = 0, n = 0, ultimo = -1
  /** Free air from `p` to `q`. */
  const livre = (p, q) => { const d = p.distanceTo(q), v = new THREE.Vector3(); for (let s = 0.4; s < d - 0.5; s += 0.25) { v.lerpVectors(p, q, s / d); const g = chao.altura(v.x, v.z); if (g === null ? chao.teto(v.x, v.z) > v.y - 0.1 : v.y < g + 0.2) return false } return true }
  function dePessoa() {
    const quem = gente.filter((p) => p.raiz.visible !== false && !p.foi && !p.escondida && !p.luzinha && !p.lugar && !p.dentro)
    for (let i = 0; i < 14 && quem.length; i++) {
      const p = quem[Math.floor(sorte() * quem.length)], lado = (sorte() < 0.5 ? -1 : 1) * (0.45 + sorte() * 0.5), d = 4.3 + sorte() * 1.3, alto = 1.15 + sorte() * 0.6
      const de = (a) => new THREE.Vector3(p.x + Math.sin(a) * d, p.y + alto, p.z + Math.cos(a) * d)
      if (!livre(new THREE.Vector3(p.x, p.y + 1, p.z), de(p.giro + lado))) continue
      let a = p.giro + lado
      const P = de(a), A = new THREE.Vector3(p.x, p.y + 0.78, p.z)
      return { nome: p.nome, sub: perto(p.raiz.position), de(k, dt) { const q = Math.atan2(Math.sin(p.giro + lado - a), Math.cos(p.giro + lado - a)); a += q * Math.min(1, dt * 0.5) + dt * 0.018 * Math.sign(lado); P.lerp(de(a), dt ? Math.min(1, dt * 3) : 1); A.lerp(new THREE.Vector3(p.x, p.y + 0.78, p.z), dt ? Math.min(1, dt * 4) : 1); return { p: P, a: A, f: 34 } } }
    }
    return null
  }
  function deLugar() {
    let i; do i = Math.floor(sorte() * lugares.length); while (i === ultimo); ultimo = i
    const [nome, [p, a, q, f]] = lugares[i], P = V(p), Q = V(q), A = V(a)
    return { nome: nome || "Mundo muanlartins", sub: nome ? "" : "A torcida mora aqui", de: (k) => ({ p: P.clone().lerp(Q, k), a: A, f }) }
  }
  return {
    passo(dt) {
      t += dt
      if (!plano || t > dura) { plano = (n++ % 2 ? dePessoa() : null) ?? deLugar(); t = 0; dura = 9 + sorte() * 5; el.classList.remove("vem"); void el.offsetWidth; el.classList.add("vem"); el.querySelector("b").textContent = plano.nome }
      el.querySelector("span").textContent = [plano.sub, quantos()].filter(Boolean).join(" · ")
      return plano.de(t / dura, t ? dt : 0)
    },
  }
}
