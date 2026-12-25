// The Árbitro's card (2026-12-18): yellow or red, shot up beside his face (the picture's right) as the referee shows
// it to the pitch, a burst of light behind it, held up a few seconds with a little shake, then down out of the
// picture. Drawn flat over everything in front of him (phase "frente"), in the face's own frame so it follows him.

export function criarCartao(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const U = {
    uSobe: { value: 0 }, // 0 down out of the picture … 1 up by his face
    uBrilho: { value: 0 }, // the burst behind it
    uGiro: { value: 0 }, // its tilt, radians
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
        uniform vec4 uFace;
        uniform vec2 uFaceUp;
        uniform float uSobe, uBrilho, uGiro;
        uniform vec3 uCor;
        float caixa(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
        void main() {
          vec2 asp = vec2(uAspect, 1.0);
          vec2 rt = vec2(uFaceUp.y, -uFaceUp.x);
          // the face's frame, in face heights
          float fh = max(uFace.w, 0.05);
          vec2 d = (vUv - uFace.xy) * asp;
          d = vec2(dot(d, rt), dot(d, uFaceUp)) / fh;
          // where the card's middle is: beside his face, above his ear; from far under the picture as it rises
          vec2 c = vec2(2.25, 0.55 - (1.0 - uSobe) * 4.5);
          vec2 p = d - c;
          float cs = cos(uGiro), sn = sin(uGiro);
          p = vec2(cs * p.x + sn * p.y, -sn * p.x + cs * p.y);
          vec2 meia = vec2(0.5, 0.7);
          float k = caixa(p, meia, 0.08);
          float dentro = 1.0 - smoothstep(-0.012, 0.012, k);
          // the burst: rays round it, fading as it settles
          float ang = atan(p.y, p.x);
          float raios = smoothstep(0.55, 1.0, 0.5 + 0.5 * cos(ang * 12.0 + uTime * 1.5));
          float halo = exp(-max(k, 0.0) * 2.6) * (0.55 + 0.45 * raios) * uBrilho;
          // the card: its colour with a gloss across the top corner, a darker foot, a light edge
          vec3 cor = uCor;
          float brilho = smoothstep(0.35, -0.6, p.x * 0.6 - p.y);
          cor = mix(cor * 0.82, min(vec3(1.0), cor * 1.25 + 0.15), brilho * 0.8);
          cor = mix(cor, cor * 0.7, smoothstep(-0.2, -0.7, p.y));
          float borda = 1.0 - smoothstep(0.0, 0.03, abs(k + 0.035));
          cor = mix(cor, vec3(1.0), borda * 0.35);
          // a thin dark outline, as the channel's drawings have
          float contorno = 1.0 - smoothstep(0.0, 0.02, abs(k));
          cor = mix(cor, vec3(0.03, 0.04, 0.09), contorno);
          float a = max(dentro, contorno);
          vec3 luz = mix(vec3(1.0, 0.97, 0.85), uCor, 0.35);
          vec3 saida = mix(luz, cor, a);
          float alfa = max(a, clamp(halo, 0.0, 0.85));
          if (alfa <= 0.003) discard;
          gl_FragColor = vec4(saida, alfa);
        }`,
    }),
  )
  return { mesh, U }
}
