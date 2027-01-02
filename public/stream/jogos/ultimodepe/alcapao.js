// The trapdoor: how whoever is out leaves Último de Pé's first two trials. A red ring finds them, two leaves drop open under
// their feet, they run on air for a moment, and down they go. The hole is real to the camera without being in the set:
// its circle marks the picture (stencil), forgets the floor's depth there, and a shaft is drawn inside; people, drawn
// after it, are seen through it and nowhere else. Needs the floors drawn first: `chaoPrimeiro(grupo)`.
import { sorte } from "../cena3d.js"

export const RAIO = 0.56
const FUNDO = 2.6

export const chaoPrimeiro = (grupo) => grupo.traverse((o) => o.isMesh && (o.renderOrder = -8))

/** `cores`: { folha, borda } of the floor it's in. { abrir(p) → { fechar() }, mirar(p) → { sair() } } */
export function criarAlcapoes({ c, cores }) {
  const { THREE } = c
  const disco = new THREE.CircleGeometry(RAIO, 40).rotateX(-Math.PI / 2)
  const meia = [0, 1].map((k) => new THREE.CircleGeometry(RAIO, 24, k ? -Math.PI / 2 : Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(k ? -RAIO : RAIO, 0, 0))
  const poco = new THREE.CylinderGeometry(RAIO, RAIO * 0.92, FUNDO, 40, 6, true).translate(0, -FUNDO / 2, 0)
  {
    const p = poco.attributes.position
    const cor = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      const k = Math.max(0, 1 + p.getY(i) / FUNDO) ** 1.6
      const lado = 0.75 + 0.25 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) + 2)
      cor.set([0.16 * k * k * lado, 0.085 * k * k * lado, 0.05 * k * k * lado + 0.004], i * 3)
    }
    poco.setAttribute("color", new THREE.BufferAttribute(cor, 3))
  }
  const dentro = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }
  const marca = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp })
  const longe = new THREE.ShaderMaterial({
    ...dentro, depthFunc: THREE.AlwaysDepth,
    vertexShader: "void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "void main(){ gl_FragColor = vec4(.02, .01, .05, 1.); gl_FragDepth = .99999; }",
  })
  const parede = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, ...dentro })
  const folha = new THREE.MeshBasicMaterial({ color: cores.folha, side: THREE.DoubleSide, ...dentro })
  const borda = new THREE.MeshBasicMaterial({ color: cores.borda, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const aro = new THREE.RingGeometry(RAIO - 0.005, RAIO + 0.05, 48).rotateX(-Math.PI / 2)
  const anel = new THREE.RingGeometry(0.44, 0.56, 48).rotateX(-Math.PI / 2)
  const abertos = new Set()

  function abrir(p) {
    const g = new THREE.Group()
    g.position.set(p.x, p.y + 0.014, p.z)
    const por = (geo, mat, ordem, y = 0) => {
      const m = new THREE.Mesh(geo, mat)
      m.renderOrder = ordem
      m.position.y = y
      g.add(m)
      return m
    }
    por(disco, marca, -6)
    por(disco, longe, -5)
    por(poco, parede, -4)
    por(aro, borda, -7, 0.002)
    const folhas = [0, 1].map((k) => {
      const dobra = new THREE.Group()
      dobra.position.x = k ? RAIO : -RAIO
      const m = new THREE.Mesh(meia[k], folha)
      m.renderOrder = -3
      dobra.add(m)
      g.add(dobra)
      return dobra
    })
    const girar = (k) => folhas.forEach((f, i) => (f.rotation.z = (i ? 1 : -1) * k * 1.5))
    c.cena.add(g)
    c.anima(0.2, girar, { suave: "sai", fica: true })
    const este = {
      async fechar() {
        if (!abertos.delete(este)) return
        await c.anima(0.3, (k) => girar(1 - k), { fica: true })
        g.removeFromParent()
      },
      ja() {
        abertos.delete(este)
        g.removeFromParent()
      },
    }
    abertos.add(este)
    return este
  }
  /** The red ring that closes on somebody. */
  function mirar(p) {
    const m = new THREE.Mesh(anel, new THREE.MeshBasicMaterial({ color: "#ff2b2b", transparent: true, depthWrite: false, toneMapped: false }))
    m.position.set(p.x, p.y + 0.03, p.z)
    c.cena.add(m)
    c.anima(0.28, (k) => (m.scale.setScalar(2.6 - 1.6 * k), (m.material.opacity = k)), { suave: "sai", fica: true })
    return { sair: () => c.anima(0.15, (k) => ((m.material.opacity = 1 - k), k >= 1 && (m.removeFromParent(), m.material.dispose())), { fica: true }) }
  }
  return {
    abrir, mirar,
    limpar: () => [...abertos].forEach((a) => a.ja()),
    /** Somebody goes down one: `ritmo` 1 with all its beats, less when there are many. Gone from sight at the end. */
    async engolir(a, { ritmo = 1, som, poeira = () => {} } = {}) {
      const alvo = mirar(a.pos)
      som?.mira()
      a.vel = 1
      a.cara("grito2")
      await c.espera(0.42 * ritmo, { fica: true })
      alvo.sair()
      const chao = a.pos.y
      const aqui = a.pos.clone()
      const buraco = abrir(aqui)
      som?.alcapao()
      a.solto = true
      a.olha(null)
      // on nothing at all, and it takes them a moment to see it
      a.tocar("boiar", { transicao: 0.1, vel: 3.2, de: sorte(0, 1) })
      const g0 = a.giro
      await c.anima(0.5 * Math.max(0.6, ritmo), (_, k) => ((a.pos.y = chao + 0.05 + Math.sin(k * 9) * 0.02), (a.giro = g0 + Math.sin(k * 14) * 0.12)), { fica: true })
      a.cara("grito")
      som?.queda()
      await c.anima(0.62, (_, k) => ((a.pos.y = chao + 0.05 - 3.4 * k * k), (a.giro = g0 + k * 1.4)), { fica: true })
      a.raiz.visible = false
      a.solto = false
      a.giro = g0
      poeira(aqui)
      som?.fecha()
      await buraco.fechar()
    },
    /** And back up it, for who was called back. */
    async devolver(a, p, { plateia, som, giro = 0 } = {}) {
      const buraco = abrir(p)
      som?.alcapao()
      a.pos.set(p.x, p.y - 1.9, p.z)
      a.raiz.visible = true
      await plateia.pular(a, p, { giro, alto: 1.9, dur: 0.85, cara: "feliz" })
      await buraco.fechar()
    },
  }
}
