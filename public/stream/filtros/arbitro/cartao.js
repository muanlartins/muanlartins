// The Árbitro's card (2026-12-18; in his hand since 2026-12-29): yellow or red. With his hand up it sits between his
// fingers, turning and growing with them, his fingers left over its foot (the camera's skin there, so no piece of the wall comes with them); with no hand in the picture it shoots up
// beside his face (the picture's right) and follows it. A burst of light behind it as it comes. Drawn flat, in
// "frente".

export function criarCartao(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const U = {
    uMeio: { value: new THREE.Vector2(0.8, 0.6) }, // its middle on the box, 0..1, y up
    uCima: { value: new THREE.Vector2(0, 1) }, // its own up, in picture heights
    uMeia: { value: 0.1 }, // half its height, in picture heights
    uAbre: { value: 0 }, // 0 edge on (just out) … 1 its face to the camera
    uNaMao: { value: 0 }, // 1 in his hand: his fingers over its foot
    uBrilho: { value: 0 }, // the burst behind it
    uCor: { value: new THREE.Color("#ffd23f") },
  }
  const mesh = quad(
    new THREE.ShaderMaterial({
      uniforms: { ...m.uniforms, ...U },
      vertexShader: m.VERT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform vec2 uMeio, uCima;
        uniform float uMeia, uAbre, uBrilho, uNaMao;
        uniform vec3 uCor;
        float caixa(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
        void main() {
          // the card's own frame: 1 is half its height
          vec2 d = (vUv - uMeio) * vec2(uAspect, 1.0) / max(uMeia, 0.001);
          vec2 p = vec2(dot(d, vec2(uCima.y, -uCima.x)), dot(d, uCima));
          float abre = max(uAbre, 0.02);
          vec2 q = vec2(p.x / abre, p.y);
          float k = caixa(q, vec2(0.7, 1.0), 0.1);
          float w = fwidth(k) + 0.004;
          float dentro = 1.0 - smoothstep(-w, w, k);
          float ang = atan(p.y, p.x);
          float raios = smoothstep(0.5, 1.0, 0.5 + 0.5 * cos(ang * 12.0 + uTime * 1.5));
          float halo = exp(-max(caixa(p, vec2(0.7, 1.0), 0.1), 0.0) * 1.9) * (0.45 + 0.55 * raios) * uBrilho;
          // plastic: a gloss crossing it as it turns, a darker foot, a pale edge
          vec3 cor = uCor * mix(0.86, 1.0, smoothstep(-1.0, 0.6, q.y));
          float faixa = q.x * 0.8 + q.y + 1.6 - uAbre * 1.7;
          cor = mix(cor, vec3(1.0), 0.32 * smoothstep(0.34, 0.0, abs(faixa)) + 0.10 * smoothstep(0.2, 1.4, q.y + q.x * 0.4));
          cor = mix(cor, vec3(1.0), 0.45 * (1.0 - smoothstep(0.0, 0.035, abs(k + 0.075))));
          cor = mix(cor, uCor * 0.35, 1.0 - smoothstep(0.0, 0.05, abs(k)));
          // its shadow on what's behind it
          float sombra = 0.38 * (1.0 - smoothstep(-0.1, 0.35, caixa(q - vec2(0.07, -0.09), vec2(0.7, 1.0), 0.1)));
          vec3 luz = mix(vec3(1.0, 0.97, 0.85), uCor, 0.4);
          float fora = max(clamp(halo, 0.0, 0.85), sombra);
          vec3 atras = mix(vec3(0.0), luz, clamp(halo / max(fora, 0.001), 0.0, 1.0));
          float a = max(dentro, fora);
          vec3 cam = texture2D(uCam, camUv(vUv)).rgb;
          float pele = smoothstep(0.05, 0.12, cam.r - cam.b) * smoothstep(0.0, 0.05, cam.r - cam.g) * smoothstep(0.1, 0.2, cam.r);
          a *= 1.0 - uNaMao * pele * smoothstep(0.0, -0.3, p.y);
          if (a <= 0.003) discard;
          gl_FragColor = vec4(mix(atras, cor, dentro), a);
        }`,
    }),
  )
  return { mesh, U }
}
