// The viewer's shirt on Luan's own torso: their 3D fan's shirt map (boneco.js's pintarCamisa: colours, pattern, collar,
// number, stickers), painted where the body mask without the chair says he is, as Freud's suit is
// (filtros/terapeuta/terno.js, whose torso frame this copies). The map's front (its middle half) is laid across his
// chest from shoulder to shoulder, its top at a round neckline under his jaw; his own shirt's folds and light stay on
// it. His face and hands are drawn back over it (the engine's).

// The neckline, in half shoulder widths from the shoulders' line (x across, y up): its top in the middle, how fast it
// rises to the sides, how wide it is, and the shoulders' slope beyond it.
const GOLA = { ALTO: 0.5, ALTURA: 0.16, LARGO: 0.42, OMBRO: [0.3, 0.22] }
// The map: how much of it a half shoulder width takes across (1 is the whole way round the fan), and down.
const MAPA = { U: 0.15, V: 0.95 }

export function criarCamisa(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const f3 = (x) => x.toFixed(3)
  const U = {
    uChin: { value: new THREE.Vector2(0.5, 0.4) },
    uShL: { value: new THREE.Vector2(0.3, 0.1) },
    uShR: { value: new THREE.Vector2(0.7, 0.1) },
    uAmt: { value: 0 },
    uCamisa: { value: null },
    uGola: { value: new THREE.Color("#ffffff") },
    uComGola: { value: 0 },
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
        uniform vec2 uFaceUp, uChin, uShL, uShR;
        uniform sampler2D uTronco, uCamisa;
        uniform float uAmt, uComGola;
        uniform vec3 uGola;
        float mascaraTronco(vec2 uv, float lod) { vec2 v = camUv(uv); return textureLod(uTronco, vec2(v.x, 1.0 - v.y), lod).r; }
        vec2 tronco(vec2 uv) {
          vec2 asp = vec2(uAspect, 1.0);
          vec2 rt = vec2(uFaceUp.y, -uFaceUp.x);
          vec2 L = uShL * asp, R = uShR * asp, mid = (L + R) * 0.5;
          vec2 ax = normalize(R - L);
          if (dot(ax, rt) < 0.0) ax = -ax;
          vec2 ay = vec2(-ax.y, ax.x);
          if (dot(ay, uFaceUp) < 0.0) ay = -ay;
          mid += ax * dot(uChin * asp - mid, ax);
          float sw = clamp(length(R - L) * 0.5, 2.0 * uFace.z, 3.6 * uFace.z);
          return vec2(dot(uv * asp - mid, ax), dot(uv * asp - mid, ay)) / sw;
        }
        const float GOLA_ALTO = ${f3(GOLA.ALTO)}, GOLA_ALTURA = ${f3(GOLA.ALTURA)}, GOLA_LARGO = ${f3(GOLA.LARGO)};
        const float OMBRO_SOBE = ${f3(GOLA.OMBRO[0])}, OMBRO_CAI = ${f3(GOLA.OMBRO[1])};
        vec2 queixo(vec2 uv) {
          vec2 q = (uv - uChin) * vec2(uAspect, 1.0) / uFace.z;
          return vec2(dot(q, vec2(uFaceUp.y, -uFaceUp.x)), dot(q, uFaceUp));
        }
        float golaTopo(float x) { return GOLA_ALTO + 0.7 * x * x; }
        float sob(vec2 b, vec2 f) {
          float ax = abs(b.x);
          if (ax < GOLA_LARGO) return golaTopo(b.x) - b.y;
          float ombro = GOLA_ALTO - GOLA_ALTURA + OMBRO_SOBE - OMBRO_CAI * (ax - GOLA_LARGO) - b.y;
          float qx = (0.3 * min(f.x * f.x, 4.0) - 0.02 - f.y) / 2.6;
          return min(ombro, qx);
        }
        void main() {
          vec2 asp = vec2(uAspect, 1.0);
          float body = smoothstep(0.2, 0.34, mascaraTronco(vUv, 2.2));
          if (body <= 0.0) discard;
          vec2 rt = vec2(uFaceUp.y, -uFaceUp.x);
          vec2 d = (vUv - uFace.xy) * asp;
          d = vec2(dot(d, rt), dot(d, uFaceUp));
          float face = 1.0 - smoothstep(0.92, 1.0, length(d / vec2(uFace.z * 0.95, uFace.w * 1.04)));
          vec2 b = tronco(vUv);
          float s = sob(b, queixo(vUv));
          // It comes on from the neck down.
          float desce = smoothstep(0.0, 0.25, uAmt * 3.2 - s);
          float on = body * (1.0 - face) * smoothstep(-0.012, 0.012, s) * desce * smoothstep(0.0, 0.3, uAmt);
          if (on <= 0.0) discard;
          // The fan's map: across from the middle, down from the neckline's middle.
          float y = golaTopo(0.0) - b.y;
          vec2 p = vec2(0.5 + b.x * ${f3(MAPA.U)}, clamp(y * ${f3(MAPA.V)}, 0.0, 1.0));
          vec3 c = texture2D(uCamisa, vec2(p.x, 1.0 - p.y)).rgb;
          // A ribbed collar round the neckline, in the fan's collar colour.
          float banda = (1.0 - smoothstep(0.06, 0.075, s)) * step(abs(b.x), GOLA_LARGO + 0.05) * uComGola;
          c = mix(c, uGola, banda);
          float linha = (1.0 - smoothstep(0.0, 0.016, s)) * 0.8 + (1.0 - smoothstep(0.0, 0.01, abs(s - 0.075))) * banda * 0.5;
          // A round torso lit from above his left; then his own shirt's light and folds where it is.
          float nx = clamp(b.x / 1.25, -0.98, 0.98);
          vec3 n = vec3(nx, 0.25, sqrt(1.0 - nx * nx));
          float l = 0.68 + 0.4 * max(0.0, dot(normalize(n), normalize(vec3(-0.35, 0.6, 0.72))));
          float perto = lum(textureLod(uCam, camUv(vUv), 2.5).rgb);
          float longe = lum(textureLod(uCam, camUv(vUv), 6.0).rgb);
          float dobras = clamp(perto / max(longe, 0.02), 0.6, 1.35);
          float luz = lum(textureLod(uCam, camUv(vUv), 7.5).rgb);
          c *= l * mix(1.0, dobras, 0.8) * clamp(luz / 0.3, 0.55, 1.25);
          c = mix(c, NAVY * 0.6, clamp(linha, 0.0, 1.0) * 0.7);
          gl_FragColor = vec4(c, on);
        }`,
    }),
  )
  /** The fan's shirt (a texture from pintarCamisa) and their collar's colour, or none. */
  function vestir(textura, golaC) {
    U.uCamisa.value = textura
    U.uComGola.value = golaC ? 1 : 0
    if (golaC) U.uGola.value.set(golaC)
  }
  /** Follows his chin and shoulders; `amt` 0..1 as it comes on from the neck down. */
  function colocar(amt) {
    const fl = m.faceLm
    U.uAmt.value = U.uCamisa.value ? amt : 0
    if (!fl || amt <= 0) return
    U.uChin.value.set(...m.toScreen(fl[152].x, fl[152].y))
    if (m.pose.seen) {
      U.uShL.value.copy(m.pose.left)
      U.uShR.value.copy(m.pose.right)
    } else {
      const [lx, ly] = m.toScreen(fl[234].x, fl[234].y)
      const [rx, ry] = m.toScreen(fl[454].x, fl[454].y)
      const [cx, cy] = U.uChin.value.toArray()
      const w = Math.hypot((rx - lx) * (m.W / m.H), ry - ly)
      U.uShL.value.set(cx - (w * 1.3) / (m.W / m.H), cy - w * 0.7)
      U.uShR.value.set(cx + (w * 1.3) / (m.W / m.H), cy - w * 0.7)
    }
  }
  return { mesh, vestir, colocar, U }
}
