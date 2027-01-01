// The podium two games end on (batatinha.js, stop.js): its own steps come up out of the floor, third, second and first are
// called one by one, everyone else who played stands at its sides, and the picture is taken. (The bomb's was the first.)
import { sorte, um } from "./cena3d.js"

/**
 * `grupo` is the steps' object, its top three places in `degraus` ([{ x, y, z }] from the middle of it, first place first);
 * (`x`, `z`) where it stands. `poeira(p)` a puff where something lands, `ator(login)` somebody on the set.
 */
export function criarPodio({ c, som, plateia, etiquetas, gritar, grupo, degraus, x = 0, y = 0, z = 0, ator, poeira = () => {} }) {
  const { THREE } = c
  const V = (a, b, d) => new THREE.Vector3(a, b, d)
  c.cena.add(grupo)
  grupo.visible = false
  grupo.position.set(x, y, z)
  const sombras = degraus.map((d) => c.sombras({ w: 1.2, d: 1, x: x + d.x, y: y + d.y, z: z + d.z, forca: 0.3 }))
  const verSombras = (sim) => sombras.forEach((s) => (s.visible = sim))
  verSombras(false)
  const topo = (i) => V(x + degraus[i].x, y + degraus[i].y, z + degraus[i].z)
  /** Where the others stand: two blocks at its sides, three abreast, the rows behind in the gaps. */
  function aoLado(i) {
    const s = i % 2 ? 1 : -1
    const k = i >> 1
    const fila = Math.floor(k / 3)
    return { x: x + s * (2.3 + (k % 3) * 0.78 - (fila % 2) * 0.1), z: z + 1.6 - fila * 0.95 - (k % 3) * 0.1, giro: -s * 0.3 }
  }
  return {
    aoLado,
    /** The shot that holds it and `n` more at its sides, no wider than it takes: the faces are what it's for. */
    quadro(n) {
      const colunas = Math.min(3, Math.ceil(n / 2))
      const largo = colunas ? 2.8 + 0.78 * (colunas - 1) : 2.5
      const fov = (Math.atan(largo / (1.777 * 7.9)) * 360) / Math.PI
      return [[x, y + 2.5, z + 9.4], [x, y + 1.9 - (fov - 20) * 0.01, z], fov]
    },
    recolher() {
      grupo.visible = false
      verSombras(false)
    },
    /** Everyone to its sides (who'll be called too), then it comes up. */
    async montar(podio, outros) {
      const esperam = [...outros, ...podio].map(ator).filter(Boolean)
      esperam.forEach((a, i) => {
        const m = aoLado(i)
        a.onde = "podio"
        etiquetas.por(a, a.login, { classe: "miuda" })
        plateia.pular(a, V(m.x, y, m.z), { giro: m.giro, alto: 0.9, atraso: (i % 5) * 0.06, dur: 0.6 }).then((ok) => ok && a.tocar("aplaudir", { exp: "sorriso", de: sorte(0, 1) }))
      })
      c.desliza(...this.quadro(outros.length), 1.3)
      await c.espera(0.75)
      grupo.visible = true
      som?.rufo(1)
      c.treme(1.1)
      await c.anima(1.05, (k) => {
        grupo.position.y = y - 1.3 * (1 - k)
        if (k < 0.9 && Math.random() < 0.7) poeira(V(x + sorte(-2, 2), y, z + 0.6))
      }, { suave: "sai", fica: true })
      grupo.position.y = y
      verSombras(true)
      som?.espuma(0.3)
      c.treme(0.8)
    },
    /** Third, second, first: a roll, a name, and up they go. */
    async subir(podio) {
      for (const i of [2, 1, 0]) {
        const login = podio[i]
        if (!login) continue
        som?.rufo(i ? 0.9 : 1.9)
        await c.espera(i ? 0.9 : 1.9)
        const a = ator(login)
        if (i) gritar(`${i + 1}º ${login}`, "ganhou", 1500)
        if (a) {
          etiquetas.por(a, null)
          await plateia.pular(a, topo(i), { giro: [0, 0.12, -0.12][i], alto: 1.4, dur: 0.75 })
          a.onde = "podio"
          a.olha(V(x, y + 1.6, z + 9))
          poeira(a.pos)
          etiquetas.por(a, `${i + 1}º ${login}`, { classe: `lugar l${i + 1}` })
          a.cara(i ? "feliz" : "grito").tocar(["pular_de_alegria", "acenar_alto", "vibrar"][i], { transicao: 0.2 })
        }
        som?.aplauso(i ? 2.5 : 6, 0.8)
        // the three of them, close, before the picture with everybody
        if (!i) c.desliza([x + 0.2, y + 2.3, z + 7.6], [x, y + 1.82, z], 21, 1)
        if (i) c.confete({ x: topo(i).x, y: y + 4.2, z, w: 1.8, d: 1, n: 50 })
        await c.espera(i ? 0.7 : 0.1)
      }
    },
    /** Everybody poses, and the picture. */
    async retratar(podio, outros, foto) {
      c.desliza(...this.quadro(outros.length), 1.2)
      gritar("Olha a foto!", "ganhou", 1900)
      const todos = [...podio, ...outros].map((login, i) => ({ a: ator(login), login, lugar: i < podio.length && i < 3 ? i + 1 : null, embaixo: i >= podio.length && i < podio.length + 6 })).filter((p) => p.a)
      for (const { a, lugar } of todos) {
        a.olha(V(x, y + 2.4, z + 9))
        a.cara(lugar === 1 ? "grito" : "riso").tocar(lugar === 1 ? "erguer_taca" : lugar ? ["aplaudir", "vibrar"][lugar - 2] : um(["aplaudir", "vibrar", "acenar"]), { transicao: 0.25, de: sorte(0, 0.5) })
      }
      await c.espera(1.95)
      await foto?.({ gente: todos, pose: false })
      for (const { a, lugar } of todos) c.espera(sorte(0.2, 1.2)).then(() => a.cara("riso").tocar(um(["passinho", "aplaudir", "alegria", "vibrar"]), { transicao: 0.3, de: sorte(0, 1), vel: lugar === 1 ? 1.1 : sorte(0.9, 1.1) }))
    },
  }
}
