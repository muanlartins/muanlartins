// The viewers on the far balcony as living pictures: each is drawn small on a sheet of their own, three people a frame
// in turns (some fifteen times a second each, at 60), and shown as a card. Twelve whole characters cost three times the
// rest of the scene, and this is a game of reflexes. The close shots show the real ones (aoVivo).
const LADO = 320 // the card's pixels
const METROS = 3.0 // what fits in it
export function criarRetratos(c, n, { porQuadro = 3 } = {}) {
  const { THREE, render } = c
  const filas = Math.max(2, Math.ceil(n / 8))
  const cols = Math.ceil(n / filas) || 1
  const folha = new THREE.WebGLRenderTarget(cols * LADO, filas * LADO, { type: THREE.HalfFloatType, samples: 4 })
  folha.scissorTest = true
  const estudio = new THREE.Scene()
  const luz = new THREE.DirectionalLight("#ffffff", 1)
  luz.position.set(1, 11, 3)
  estudio.add(luz)
  const cam = new THREE.OrthographicCamera(-METROS / 2, METROS / 2, METROS / 2, -METROS / 2, 0.1, 12)
  // the characters' own shader writes the screen's colours already: the card passes them on as they are
  const material = new THREE.ShaderMaterial({
    uniforms: { t: { value: folha.texture } },
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D t; varying vec2 u; void main(){ gl_FragColor = texture2D(t, u); }",
    transparent: true, premultipliedAlpha: true, depthWrite: false,
  })
  const todos = []
  let vivos = false
  let vez = 0
  const cor = new THREE.Color()
  function tirar(r) {
    const { a, i } = r
    a.atualizar(r.dt, c.relogio.t)
    r.dt = 0
    for (const o of estudio.children) if (o !== luz) o.visible = o === a.raiz
    cam.position.set(a.pos.x, a.pos.y + METROS * 0.34, a.pos.z + 5)
    const x = (i % cols) * LADO
    const y = Math.floor(i / cols) * LADO
    folha.viewport.set(x, y, LADO, LADO)
    folha.scissor.set(x, y, LADO, LADO)
    render.setRenderTarget(folha)
    render.clear()
    render.render(estudio, cam)
  }
  return {
    por(a, i) {
      a.raiz.visible = vivos
      const g = new THREE.PlaneGeometry(METROS, METROS).translate(0, METROS * 0.34, 0)
      const uv = g.attributes.uv
      for (let k = 0; k < 4; k++) uv.setXY(k, ((i % cols) + uv.getX(k)) / cols, (Math.floor(i / cols) + uv.getY(k)) / filas)
      const cartao = new THREE.Mesh(g, material)
      cartao.visible = !vivos
      c.cena.add(cartao)
      ;(vivos ? c.cena : estudio).add(a.raiz)
      todos.push({ a, i, cartao, dt: 0 })
    },
    tirar(i) {
      const k = todos.findIndex((r) => r.i === i)
      const [r] = todos.splice(k, 1)
      r.cartao.removeFromParent()
      r.cartao.geometry.dispose()
      c.cena.add(r.a.raiz)
    },
    /** The real people in the scene (a close shot), or their cards. */
    aoVivo(sim) {
      if (sim === vivos) return
      vivos = sim
      for (const r of todos) {
        ;(sim ? c.cena : estudio).add(r.a.raiz)
        r.a.raiz.visible = sim
        r.cartao.visible = !sim
      }
    },
    quadro(dt) {
      if (vivos || !todos.length) return
      const alvo = render.getRenderTarget()
      render.getClearColor(cor)
      const alfa = render.getClearAlpha()
      render.setClearColor("#000000", 0)
      for (const r of todos) {
        r.dt += dt
        r.cartao.position.copy(r.a.pos)
        r.cartao.renderOrder = 10 + r.a.pos.z // who is behind, first
      }
      for (let k = 0; k < Math.min(porQuadro, todos.length); k++) tirar(todos[vez++ % todos.length])
      for (const r of todos) r.a.raiz.visible = false
      render.setRenderTarget(alvo)
      render.setClearColor(cor, alfa)
    },
  }
}
