// The square's air, over the picture criarDesenho draws (its colours, normals and depth), as the Sala de Análise's
// (analise/clima.js): the people and the pieces lit by the low sun (or the lamps, at night), a soft background in the
// close shots, the glow of what shines and the grade.
import * as THREE from "three"
import { LUZ, SOL } from "./cenario.js"

const TELA = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }"

export function criarClima(desenho, w, h) {
  const { renderer } = desenho
  const alvo = (k) => new THREE.WebGLRenderTarget(Math.round(w / k), Math.round(h / k), { type: THREE.HalfFloatType, depthBuffer: false })
  const cru = alvo(1), luz = alvo(1)
  const foco = [alvo(2), alvo(2)]
  const brilho = [alvo(4), alvo(4), alvo(8), alvo(8)]
  const passo = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: TELA, fragmentShader: frag, depthTest: false, depthWrite: false, blending: THREE.NoBlending })
  const acender = passo(/* glsl */ `
    uniform sampler2D tCor, tG; uniform mat4 uProjInv, uMundo; uniform float uNoite; uniform vec3 uSol; varying vec2 vUv;
    void main(){
      vec3 c = max(texture2D(tCor, vUv).rgb, 0.0); vec4 g = texture2D(tG, vUv);
      if (g.a > 0.0 && g.b >= 0.0) {
        vec4 p = uProjInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 v = p.xyz / p.w; v *= g.a / -v.z;
        vec3 x = (uMundo * vec4(v, 1.0)).xyz;
        vec3 n = normalize(mat3(uMundo) * vec3(g.xy, sqrt(max(1.0 - dot(g.xy, g.xy), 0.0))));
        float s = dot(n, uSol);
        // the sky in the shade, the sun's gold where it lands, a little of the warm pavement from below
        vec3 tarde = mix(vec3(0.70, 0.71, 0.92), vec3(1.12, 1.0, 0.84), smoothstep(-0.12, 0.42, s)) + max(-n.y, 0.0) * vec3(0.10, 0.07, 0.03);
        vec3 m = vec3(0.3, 3.6, 1.2) - x; float d = length(m);
        vec3 noite = vec3(0.30, 0.35, 0.62) + vec3(0.78, 0.60, 0.34) * max(dot(n, m / d) * 0.7 + 0.3, 0.0) * 9.0 / (4.0 + d * d);
        float borda = pow(1.0 - max(dot(n, normalize(cameraPosition - x)), 0.0), 2.4);
        c = c * mix(tarde, noite, uNoite) + borda * max(dot(n, normalize(vec3(0.5, 0.5, -0.7))), 0.0) * mix(vec3(0.34, 0.24, 0.14), vec3(0.5, 0.34, 0.14), uNoite);
      }
      gl_FragColor = vec4(c, g.a > 0.0 ? g.a : 90.0);
    }`,
    { tCor: { value: cru.texture }, tG: { value: desenho.g }, uProjInv: { value: new THREE.Matrix4() }, uMundo: { value: new THREE.Matrix4() }, uNoite: LUZ.uNoite, uSol: { value: SOL } })
  const px = { value: new THREE.Vector2() }
  const separar = passo("uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c = min(texture2D(t, vUv).rgb, 4.0); float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.98, 1.5, m), 1.0); }", { t: { value: null } })
  const borrar = passo(/* glsl */ `uniform sampler2D t; uniform vec2 px, uDir; varying vec2 vUv;
    void main(){ vec3 c = vec3(0.0); float n = 0.0; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) * 0.06); c += texture2D(t, vUv + uDir * px * float(i) * 1.6).rgb * k; n += k; } gl_FragColor = vec4(c / n, 1.0); }`,
    { t: { value: null }, px, uDir: { value: new THREE.Vector2() } })
  const desfocar = passo(/* glsl */ `uniform sampler2D t; uniform float uFoco, uAbre, uFase; uniform vec2 px; varying vec2 vUv;
    float cd(float z){ return clamp((1.0 / uFoco - 1.0 / z) * uFoco * uAbre, 0.0, 1.0); }
    void main(){ vec4 a = texture2D(t, vUv); float r = cd(a.a) * 12.0; vec3 c = min(a.rgb, 2.0); float n = 1.0;
      for (int i = 0; i < 22; i++) { float an = float(i) * 2.39996 + uFase, q = sqrt((float(i) + 0.5) / 22.0); vec4 s = texture2D(t, vUv + vec2(cos(an), sin(an)) * q * r * px);
        float k = s.a < a.a - 0.35 ? cd(s.a) : 1.0; c += min(s.rgb, 2.0) * k; n += k; }
      gl_FragColor = vec4(c / n, a.a); }`, { t: { value: null }, uFoco: { value: 5 }, uAbre: { value: 0 }, uFase: { value: 0 }, px })
  const fim = passo(/* glsl */ `uniform sampler2D tL, tF, tB, tC; uniform float uFoco, uAbre, uS, uNoite; varying vec2 vUv;
    void main(){ vec4 l = texture2D(tL, vUv); vec3 c = l.rgb;
      float k = smoothstep(0.03, 0.2, clamp((1.0 / uFoco - 1.0 / l.a) * uFoco * uAbre, 0.0, 1.0)); c = mix(c, texture2D(tF, vUv).rgb, k);
      c += (texture2D(tB, vUv).rgb * 0.35 + texture2D(tC, vUv).rgb * 0.45) * mix(0.35, 1.0, uNoite);
      // the afternoon's haze: what's far goes warm and pale
      c = mix(c, vec3(1.0, 0.84, 0.66), (1.0 - uNoite) * 0.24 * smoothstep(7.0, 40.0, l.a) * step(l.a, 80.0));
      vec3 t = max(c - 0.86, 0.0); c = min(c, 0.86) + t / (1.0 + t * 2.2);
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * mix(0.34, 0.6, uNoite);
      c += (fract(sin(dot(gl_FragCoord.xy + fract(uS) * 91.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.01;
      gl_FragColor = vec4(c, 1.0); }`,
    { tL: { value: luz.texture }, tF: { value: foco[1].texture }, tB: { value: brilho[1].texture }, tC: { value: brilho[3].texture }, uFoco: desfocar.uniforms.uFoco, uAbre: desfocar.uniforms.uAbre, uS: { value: 0 }, uNoite: LUZ.uNoite })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const passar = (mat, de, para) => {
    quad.material = mat
    if (de) {
      mat.uniforms.t.value = de.texture
      px.value.set(1 / de.width, 1 / de.height)
    }
    renderer.setRenderTarget(para)
    renderer.render(quad, cam)
  }
  return {
    /** The screen's own materials, to be built before the first frame. */
    materiais: [acender, separar, borrar, desfocar, fim],
    /** `foco` metres to what's sharp, `abre` 0 (all sharp) … how fast what's behind it blurs. */
    desenhar(cena, camera, s, { foco: f = 6, abre = 0 } = {}) {
      desenho.desenhar(cena, camera, 1, f, cru)
      acender.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse)
      acender.uniforms.uMundo.value.copy(camera.matrixWorld)
      passar(acender, null, luz)
      desfocar.uniforms.uFoco.value = f
      desfocar.uniforms.uAbre.value = abre
      if (abre > 0.01) {
        desfocar.uniforms.uFase.value = 0
        passar(desfocar, luz, foco[0])
        desfocar.uniforms.uFase.value = 1.1
        passar(desfocar, foco[0], foco[1])
      }
      passar(separar, luz, brilho[0])
      const d = borrar.uniforms.uDir.value
      d.set(1, 0); passar(borrar, brilho[0], brilho[2]); d.set(0, 1); passar(borrar, brilho[2], brilho[3]); d.set(1, 0); passar(borrar, brilho[3], brilho[2]); d.set(0, 1); passar(borrar, brilho[2], brilho[3])
      d.set(1, 1); passar(borrar, brilho[0], brilho[1])
      fim.uniforms.uS.value = s
      passar(fim, null, null)
    },
  }
}
