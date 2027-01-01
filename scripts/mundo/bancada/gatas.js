// Zosia (black nose, the sleepy one) and Lumi (pink nose, the curious one), Luan's cats: they live in the square.
// Lumi on the fountain's rim, Zosia asleep on the bench by the cinema; called, they come down and sit before you.
import { criarBicho } from "./bichos.js"

const rad = (g) => (g * Math.PI) / 180, volta = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const em = (r, g) => ({ x: Math.sin(rad(g)) * r, z: Math.cos(rad(g)) * r })
// where each lives, what it does there, and the floor at its feet
const CASA = {
  lumi: { ...em(2.55, 30), y: 0.6, giro: rad(24), faz: ["sentar", "sentar", "coçar", "sentar"], chao: em(3.7, 30), corre: 2.9 },
  zosia: { ...em(9.15, 82), y: 0.6, giro: rad(82 + 215), faz: ["dormir", "dormir", "deitar"], chao: em(8.1, 82), corre: 1.15 },
}

export function criarGatas({ cena, chao, acender, novaLuz }) {
  const gatas = {}
  for (const [id, c] of Object.entries(CASA)) {
    const luz = novaLuz(), b = criarBicho("gato", id, { luz }); acender(luz, c.x, c.z); cena.add(b.raiz)
    Object.assign(b, { x: c.x, y: c.y, z: c.z, giro: c.giro }); b.acao(c.faz[0], { mistura: 0.01 })
    gatas[id] = { id, b, c, luz, em: "casa", rumo: null, fim: null, troca: 9 + Math.random() * 9, salto: null }
  }
  const pular = (g, p, fim) => { const d = Math.hypot(p.x - g.b.x, p.z - g.b.z); g.salto = { de: { x: g.b.x, y: g.b.y, z: g.b.z }, ate: p, t: 0, s: 0.42 + d * 0.12, fim }; g.b.andar(0); g.b.giro = Math.atan2(p.x - g.b.x, p.z - g.b.z) }
  const noChao = (x, z) => { const [X, Z] = chao.perto(x, z) ?? [x, z]; return { x: X, z: Z, y: chao.altura(X, Z) ?? 0.13 } }
  const ir = (g, x, z, fim) => { const pts = chao.caminho([g.b.x, g.b.z], [x, z]); g.rumo = pts?.length ? pts.slice(1) : [[x, z]]; g.fim = fim }
  const api = {
    ...gatas,
    /** Comes to (x, z), then `fim`. */
    chamar(id, x, z, fim) {
      const g = gatas[id]; g.em = "vindo"
      const vai = () => ir(g, x, z, () => { g.em = "aqui"; g.b.andar(0); g.b.acao("sentar"); fim?.() })
      if (g.b.y > 0.4) pular(g, noChao(g.c.chao.x, g.c.chao.z), vai); else vai()
    },
    /** Back to where it lives. */
    voltar(id) { const g = gatas[id]; if (g.em === "casa") return; g.em = "voltando"; ir(g, g.c.chao.x, g.c.chao.z, () => pular(g, g.c, () => { g.em = "casa"; g.giroQuer = g.c.giro; g.b.acao(g.c.faz[0]) })) },
    encarar(id, x, z) { const g = gatas[id]; g.giroQuer = Math.atan2(x - g.b.x, z - g.b.z) },
    perto(x, z, r = 1.5) { return Object.values(gatas).find((g) => g.em !== "vindo" && !g.salto && !g.rumo && Math.hypot(g.b.x - x, g.b.z - z) < r && g.b.acaoAtual !== "carinho") ?? null },
    carinho(g) { const antes = g.em === "casa" ? g.c.faz[0] : "sentar"; g.b.carinho(4); g.afago = 4; g.depois = antes },
    passo(dt, camera) {
      for (const g of Object.values(gatas)) {
        const b = g.b
        if (g.salto) {
          const s = g.salto; s.t += dt; const k = Math.min(1, s.t / s.s)
          b.x = s.de.x + (s.ate.x - s.de.x) * k; b.z = s.de.z + (s.ate.z - s.de.z) * k; b.y = s.de.y + (s.ate.y - s.de.y) * k + Math.sin(k * Math.PI) * 0.3
          if (k === 1) { g.salto = null; s.fim?.() }
        } else if (g.rumo) {
          const p = g.rumo[0]
          if (!p) { g.rumo = null; b.andar(0); const f = g.fim; g.fim = null; f?.() }
          else {
            const d = Math.hypot(p[0] - b.x, p[1] - b.z), v = Math.min(g.c.corre, g.rumo.length > 1 ? 9 : 0.7 + d * 2)
            if (d < 0.1) g.rumo.shift(); else { b.andar(v); b.x += ((p[0] - b.x) / d) * Math.min(d, v * dt); b.z += ((p[1] - b.z) / d) * Math.min(d, v * dt); b.giro += volta(Math.atan2(p[0] - b.x, p[1] - b.z) - b.giro) * Math.min(1, dt * 9); g.giroQuer = null; b.y += ((chao.altura(b.x, b.z) ?? b.y) - b.y) * Math.min(1, dt * 12) }
          }
        } else if (g.afago) { g.afago = Math.max(0, g.afago - dt); if (!g.afago) b.acao(g.depois) }
        else if (g.em === "casa" && (g.troca -= dt) < 0) { g.troca = 12 + Math.random() * 18; b.acao(g.c.faz[Math.floor(Math.random() * g.c.faz.length)]) }
        if (g.giroQuer != null) b.giro += volta(g.giroQuer - b.giro) * Math.min(1, dt * 5)
        acender(g.luz, b.x, b.z); b.raiz.position.set(b.x, b.y, b.z); b.raiz.rotation.y = b.giro
        const d = b.raiz.position.distanceTo(camera.position); b.raiz.visible = d < 55; if (d < 55) { b.nivel(d < 9 ? 0 : 1); b.contorno(d < 20); b.atualizar(dt) }
      }
    },
  }
  return api
}
