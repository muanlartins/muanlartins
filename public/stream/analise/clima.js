// The studio's air: over the picture criarDesenho draws (its colours, normals and depth), the people lit as the room
// is (the blue wing behind them on the left, the orange on the right, the video wall at their backs, the table's glow
// from in front once the room goes down), then the glow of what shines, a soft background in the close shots and the
// grade.
import * as THREE from "three"
import { LUZ } from "./cenario.js"

const TELA = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

export function criarClima(desenho, w, h, mesa) {
  const { renderer } = desenho
  const alvo = (k, tipo = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(Math.round(w / k), Math.round(h / k), { type: tipo, depthBuffer: false })
  const cru = alvo(1), luz = alvo(1)
  const desce = [2, 4, 8, 16, 32].map((k) => alvo(k))
  const sobe = [2, 4, 8, 16].map((k) => alvo(k))
  const foco = [alvo(2), alvo(2)]
  const passo = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: TELA, fragmentShader: frag, depthTest: false, depthWrite: false, blending: THREE.NoBlending })
  const acender = passo(/* glsl */ `
    uniform sampler2D tCor, tG; uniform mat4 uProjInv, uMundo; uniform float uPenumbra; uniform vec3 uPortao, uMesa; varying vec2 vUv;
    void main(){
      vec3 c = max(texture2D(tCor, vUv).rgb, 0.0); vec4 g = texture2D(tG, vUv);
      if (g.a > 0.0 && g.b >= 0.0) {
        vec4 p = uProjInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 v = p.xyz / p.w; v *= g.a / -v.z;
        vec3 x = (uMundo * vec4(v, 1.0)).xyz;
        vec3 n = normalize(mat3(uMundo) * vec3(g.xy, sqrt(max(1.0 - dot(g.xy, g.xy), 0.0))));
        float chave = 0.5 + 0.5 * dot(n, normalize(vec3(-0.25, 0.75, 0.75)));
        vec3 dia = mix(vec3(0.62, 0.68, 0.92), vec3(1.05, 1.02, 0.98), smoothstep(0.25, 0.8, chave));
        vec3 noite = mix(vec3(0.20, 0.25, 0.48), vec3(0.50, 0.56, 0.82), smoothstep(0.2, 0.9, chave));
        vec3 l = mix(dia, noite, uPenumbra);
        vec3 m = uMesa - x; float d = length(m);
        l += uPortao * max(dot(n, m / d) * 0.8 + 0.2, 0.0) * 1.5 / (1.0 + d * d * 0.35);
        float borda = pow(1.0 - max(dot(n, normalize(cameraPosition - x)), 0.0), 2.2);
        float az = max(dot(n, normalize(vec3(-0.85, 0.35, -0.45))), 0.0), la = max(dot(n, normalize(vec3(0.85, 0.35, -0.45))), 0.0);
        c = c * l + borda * (az * vec3(0.16, 0.36, 1.0) + la * vec3(1.0, 0.45, 0.1)) * mix(0.55, 0.8, uPenumbra);
      }
      gl_FragColor = vec4(c, g.a > 0.0 ? g.a : 200.0);
    }`,
    { tCor: { value: cru.texture }, tG: { value: desenho.g }, uProjInv: { value: new THREE.Matrix4() }, uMundo: { value: new THREE.Matrix4() }, uPenumbra: LUZ.uPenumbra, uPortao: LUZ.uPortao, uMesa: { value: mesa } })
  const px = { value: new THREE.Vector2() }
  const separar = passo(/* glsl */ `uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c = min(texture2D(t, vUv).rgb, 6.0); float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.02, 1.7, m), 1.0); }`, { t: { value: null } })
  const descer = passo(/* glsl */ `uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 4.0; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, mod(float(i), 2.0) * 2.0 - 1.0); c += texture2D(t, vUv + o * px).rgb; } gl_FragColor = vec4(c / 8.0, 1.0); }`, { t: { value: null }, px })
  const subir = passo(/* glsl */ `uniform sampler2D t, tMais; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(t, vUv + vec2(x, y) * px).rgb; gl_FragColor = vec4(c / 9.0 * 0.85 + texture2D(tMais, vUv).rgb, 1.0); }`, { t: { value: null }, tMais: { value: null }, px })
  // out of focus: a disc whose size follows how far each pixel is from the focus
  const desfocar = passo(/* glsl */ `uniform sampler2D t; uniform float uFoco, uAbre, uFase; uniform vec2 px; varying vec2 vUv;
    float cd(float z){ return clamp((1.0 / uFoco - 1.0 / z) * uFoco * uAbre, 0.0, 1.0); }
    void main(){ vec4 a = texture2D(t, vUv); float r = cd(a.a) * 11.0; vec3 c = a.rgb; float n = 1.0;
      for (int i = 0; i < 20; i++) { float an = float(i) * 2.39996 + uFase, q = sqrt((float(i) + 0.5) / 20.0); vec4 s = texture2D(t, vUv + vec2(cos(an), sin(an)) * q * r * px); float k = s.a < a.a - 0.4 ? cd(s.a) : 1.0; c += min(s.rgb, 3.0) * k; n += k; }
      gl_FragColor = vec4(c / n, a.a); }`, { t: { value: null }, uFoco: { value: 5 }, uAbre: { value: 0 }, uFase: { value: 0 }, px })
  const fim = passo(/* glsl */ `uniform sampler2D tL, tF, tB; uniform float uFoco, uAbre, uS, uPenumbra; varying vec2 vUv;
    void main(){ vec4 l = texture2D(tL, vUv); vec3 c = l.rgb;
      float k = smoothstep(0.03, 0.2, clamp((1.0 / uFoco - 1.0 / l.a) * uFoco * uAbre, 0.0, 1.0)); c = mix(c, texture2D(tF, vUv).rgb, k);
      c += texture2D(tB, vUv).rgb * 0.34;
      c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), 0.16 * step(max(c.r, max(c.g, c.b)), 1.0));
      vec3 t = max(c - 0.8, 0.0); c = min(c, 0.8) + t / (1.0 + t * 1.6);
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * mix(0.42, 0.72, uPenumbra);
      c += (fract(sin(dot(gl_FragCoord.xy + fract(uS) * 91.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.012;
      gl_FragColor = vec4(c, 1.0); }`,
    { tL: { value: luz.texture }, tF: { value: foco[1].texture }, tB: { value: sobe[0].texture }, uFoco: desfocar.uniforms.uFoco, uAbre: desfocar.uniforms.uAbre, uS: { value: 0 }, uPenumbra: LUZ.uPenumbra })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const passar = (mat, de, para) => {
    quad.material = mat
    if (mat.uniforms.t && de) {
      mat.uniforms.t.value = de.texture
      px.value.set(1 / de.width, 1 / de.height)
    }
    renderer.setRenderTarget(para)
    renderer.render(quad, cam)
  }
  return {
    /** `foco` metres to what's sharp, `abre` 0 (all sharp) … how fast what's behind it blurs. */
    desenhar(cena, camera, s, { foco: f = 6, abre = 0 } = {}) {
      desenho.desenhar(cena, camera, 1, f, cru)
      acender.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse)
      acender.uniforms.uMundo.value.copy(camera.matrixWorld)
      acender.uniforms.tG.value = desenho.g
      passar(acender, null, luz)
      desfocar.uniforms.uFoco.value = f
      desfocar.uniforms.uAbre.value = abre
      if (abre > 0.01) {
        desfocar.uniforms.uFase.value = 0
        passar(desfocar, luz, foco[0])
        desfocar.uniforms.uFase.value = 1.1
        passar(desfocar, foco[0], foco[1])
      }
      passar(separar, luz, desce[0])
      for (let i = 1; i < desce.length; i++) passar(descer, desce[i - 1], desce[i])
      for (let i = sobe.length - 1; i >= 0; i--) {
        subir.uniforms.tMais.value = desce[i].texture
        passar(subir, i === sobe.length - 1 ? desce[desce.length - 1] : sobe[i + 1], sobe[i])
      }
      fim.uniforms.uS.value = s
      passar(fim, null, null)
    },
  }
}
