// A single transparent source over Conversa and Jogo. No webcam, websocket
// password or audio here. No GL context until a portal filter comes on, which
// builds the shader ahead: the first collapse used to stop every page for it.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.182.0/build/three.module.js"
import { criarUniformes, traco } from "./desenho.js"
import { universo } from "./universo.js"

const canal = new BroadcastChannel("filtros:portais")
const u = { ...criarUniformes(THREE), foto: { value: null } }
let renderer, tela, pronta, pulso, ultimo, id, frame, aviso
const camera = new THREE.Camera()

function preparar() {
  if (renderer) return
  renderer = new THREE.WebGLRenderer({ alpha: true })
  renderer.setClearColor(0x000000, 0)
  renderer.setSize(1920, 1080, false)
  document.body.append(renderer.domElement)
  const material = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D foto;
      vec3 cena(vec2 uv){return textureLod(foto,vec2(uv.x,1.-uv.y),0.).rgb;}
    ` + universo + /* glsl */ `
      void main(){
        vec4 c = colapso(vec2(vUv.x,1.-vUv.y)*tamanho);
        gl_FragColor = vec4(c.rgb*c.a,c.a);
      }
    `,
  })
  tela = new THREE.Scene()
  tela.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material))
  renderer.compileAsync(tela, camera).then(() => { pronta = true })
}

function fechar() {
  id = pulso = null
  cancelAnimationFrame(frame)
  renderer?.clear()
  u.foto.value?.dispose()
  u.foto.value = null
}

function animar(now) {
  if (now-ultimo > 1400) return fechar()
  frame = requestAnimationFrame(animar)
  if (!pulso || !u.foto.value || !pronta) return
  const dt = Math.max(0, (now-ultimo)/1000)
  u.tempo.value = now/1000
  u.queda.value = pulso.queda+dt
  u.volta.value = pulso.volta < 0 ? -1 : pulso.volta+dt
  renderer.render(tela, camera)
  if (now-aviso > 300) {
    aviso = now
    canal.postMessage({ tipo: "exibindo", id })
  }
}

canal.onmessage = async ({ data: d }) => {
  if (d.tipo === "preparar") return preparar()
  if (d.tipo === "inicio") {
    fechar()
    id = d.id
    ultimo = performance.now()
    aviso = -Infinity
    frame = requestAnimationFrame(animar)
  }
  if (!id || d.id !== id) return
  if (d.tipo === "fim") fechar()
  if (d.tipo === "foto") {
    const img = new Image()
    img.src = d.imagem
    try {
      await img.decode()
    } catch {
      if (id === d.id) fechar()
      return
    }
    if (id !== d.id) return
    preparar()
    u.jogo.value = d.cena === "Jogo"
    u.foto.value = new THREE.Texture(img)
    u.foto.value.generateMipmaps = false
    u.foto.value.minFilter = THREE.LinearFilter
    u.foto.value.needsUpdate = true
  }
  if (d.tipo === "pulso") {
    ultimo = performance.now()
    pulso = d
    const { x, y, r } = d.centro
    // The webcam fills its box (crop centred horizontally in Jogo).
    const jogo = u.jogo.value, h = jogo ? 270 : 576
    if (d.volta >= 0) u.centro.value.set(x, y, r)
    else u.centro.value.set(((jogo ? 160 : 576)+(x-8/9)*h)/1080, ((jogo ? 774 : 64)+y*h)/1080, r*h/1080)
    traco(u, d.pontos, d.sentido)
  }
}
