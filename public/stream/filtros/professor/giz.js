// The Professor's chalk dust in his hair (2026-12-06). The stick of chalk in his hand that lived here came out after
// his first try: the hand tracker kept losing the hand that held it.

// The dust in his hair: white specks and a faint haze on the hair above and round his face (by the body mask, in
// the face's own frame so they ride his head), never on his face.
export function criarPoNoCabelo(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const U = { uPoK: { value: 0 } }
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
        uniform float uPoK;
        void main() {
          vec2 asp = vec2(uAspect, 1.0);
          vec2 rt = vec2(uFaceUp.y, -uFaceUp.x);
          vec2 d = (vUv - uFace.xy) * asp;
          d = vec2(dot(d, rt), dot(d, uFaceUp));
          float rosto = length(d / vec2(uFace.z * 1.02, uFace.w * 1.08));
          float zona = length(d / vec2(max(uFace.z, uFace.w * 0.9) * 2.1, uFace.w * 2.3));
          float acima = smoothstep(0.25, 0.6, d.y / uFace.w);
          float cab = smoothstep(0.35, 0.7, maskAt(vUv, 0.5)) * (1.0 - smoothstep(0.85, 1.0, zona)) * smoothstep(1.02, 1.15, rosto) * acima;
          if (cab <= 0.0) discard;
          vec2 q = d / uFace.w;
          // Specks in cells fixed to his head, a few cells lit, each a soft dot.
          vec2 cel = q * 18.0;
          vec2 id = floor(cel);
          float h = hash2(id);
          vec2 c0 = vec2(hash2(id + 3.1), hash2(id + 7.7)) * 0.6 + 0.2;
          float pt = (1.0 - smoothstep(0.08, 0.2, length(fract(cel) - c0))) * step(0.9, h);
          float nevoa = smoothstep(0.45, 0.8, fbm(q * 5.0)) * 0.22;
          float a = clamp(pt * 0.55 + nevoa, 0.0, 0.7) * cab * uPoK;
          gl_FragColor = vec4(0.95, 0.94, 0.9, a);
        }`,
    }),
  )
  return { mesh, U }
}
