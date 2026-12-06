// The Professor's clothes (2026-12-06, the "Aula" scene: Luan teaching at the chalkboard): a brown-olive tweed jacket
// in herringbone with suede patches on its elbows, over a burgundy knitted vest, a light blue oxford shirt and a navy
// knit tie; chalk dust on the shoulders and a chalky hand's smear on the lapel. Painted on his torso where the body
// mask without the chair (uTronco) says he is, in the torso frame of Freud's suit (../terapeuta/terno.js, the same
// collar line and lighting: his own shirt's folds and light carried over). His face and hands are drawn back over it
// (the engine's).

const GOLA = { ALTO: 0.62, ALTURA: 0.2, LARGO: 0.44, OMBRO: [0.32, 0.22] }
const COR = {
  tweed: "#62543a", // the jacket: brown-olive tweed
  tweedEscuro: "#3d3323",
  remendo: "#4a3020", // the elbow patches: brown suede
  colete: "#6b2730", // the knitted vest: burgundy
  coleteEscuro: "#4a1820",
  camisa: "#bccfe4", // a light blue oxford
  colarinho: "#c9d9ec",
  gravata: "#1f2b47", // a navy knit tie
  gravataBrilho: "#34446a",
  giz: "#f3f1ea",
  linha: "#1b150f",
}

export function criarPaleto(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const U = {
    uChin: { value: new THREE.Vector2(0.5, 0.4) },
    uShL: { value: new THREE.Vector2(0.3, 0.1) },
    uShR: { value: new THREE.Vector2(0.7, 0.1) },
    uAmt: { value: 0 },
    uPo: { value: 0 },
    ...Object.fromEntries(Object.entries(COR).map(([k, v]) => [`u_${k}`, { value: new THREE.Color(v) }])),
  }
  const f3 = (x) => x.toFixed(3)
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
        uniform sampler2D uTronco;
        uniform float uAmt, uPo;
        uniform vec3 u_tweed, u_tweedEscuro, u_remendo, u_colete, u_coleteEscuro, u_camisa, u_colarinho, u_gravata, u_gravataBrilho, u_giz, u_linha;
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
        float golaTopo(float x) { return GOLA_ALTO + 0.6 * x * x; }
        float sob(vec2 b, vec2 f) {
          float ax = abs(b.x);
          if (ax < GOLA_LARGO) return golaTopo(b.x) - b.y;
          float ombro = GOLA_ALTO - GOLA_ALTURA + OMBRO_SOBE - OMBRO_CAI * (ax - GOLA_LARGO) - b.y;
          float qx = (0.3 * min(f.x * f.x, 4.0) - 0.02 - f.y) / 2.6;
          return min(ombro, qx);
        }
        float dentro(float d, float w) { return smoothstep(-w, w, d); }
        // Tweed: a herringbone of short diagonal twills, flecked with rust, moss and cream.
        vec3 tweed(vec2 b, float escuro) {
          float col = floor(b.x * 13.0);
          float sentido = mod(col, 2.0) < 1.0 ? 1.0 : -1.0;
          float sarja = abs(fract((b.y * 34.0) + sentido * fract(b.x * 13.0) * 2.2) - 0.5);
          float fio = noise(b * vec2(160.0, 70.0));
          vec3 c = mix(u_tweedEscuro, u_tweed, 0.45 + 0.3 * smoothstep(0.1, 0.35, sarja) + 0.18 * (fio - 0.5));
          float f = noise(b * 90.0 + 3.0);
          c = mix(c, vec3(0.45, 0.24, 0.14), smoothstep(0.86, 0.95, f) * 0.45);
          c = mix(c, vec3(0.27, 0.33, 0.2), smoothstep(0.86, 0.95, noise(b * 80.0 + 11.0)) * 0.4);
          c = mix(c, vec3(0.7, 0.64, 0.52), smoothstep(0.93, 0.99, noise(b * 100.0 + 23.0)) * 0.3);
          return c * escuro;
        }
        void main() {
          vec2 asp = vec2(uAspect, 1.0);
          float m2 = mascaraTronco(vUv, 2.2);
          float body = smoothstep(0.2, 0.34, m2);
          if (body <= 0.0) discard;
          vec2 rt = vec2(uFaceUp.y, -uFaceUp.x);
          vec2 d = (vUv - uFace.xy) * asp;
          d = vec2(dot(d, rt), dot(d, uFaceUp));
          float face = 1.0 - smoothstep(0.92, 1.0, length(d / vec2(uFace.z * 0.95, uFace.w * 1.04)));
          vec2 b = tronco(vUv);
          float s = sob(b, queixo(vUv));
          float desce = smoothstep(0.0, 0.25, uAmt * 3.2 - s);
          float on = body * (1.0 - face) * smoothstep(-0.012, 0.012, s) * desce * smoothstep(0.0, 0.3, uAmt);
          if (on <= 0.0) discard;
          float ax = abs(b.x);
          float y = golaTopo(0.0) - b.y;
          const float W = 0.008;

          // ---------- the pieces, back to front ----------
          vec3 c = tweed(b, 1.0);
          float linha = 0.0;
          // The jacket's opening and its lapels (tweed too, a shade darker, with a stitched edge).
          float abre = 0.34 - 0.1 * clamp(y - 0.1, 0.0, 1.4);
          float lapW = 0.16 * (1.0 - smoothstep(0.75, 1.15, y));
          float lap = dentro(abre + lapW - ax, W) * step(0.02, y);
          c = mix(c, tweed(b * vec2(1.0, -1.0) + 0.37, 0.86), lap);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.012, abs(ax - abre - lapW))) * lap * 0.55);
          float pesponto = (1.0 - smoothstep(0.0, 0.004, abs(ax - abre - lapW + 0.018))) * step(0.5, fract(y * 60.0));
          c = mix(c, vec3(0.62, 0.52, 0.36), pesponto * lap * 0.5);
          // The elbow patches, low on each arm, outside the shoulders' line.
          vec2 cot = vec2(ax - 1.16, y - 1.62);
          float remendo = 1.0 - smoothstep(0.95, 1.0, length(cot / vec2(0.15, 0.24)));
          float camurca = 0.85 + 0.25 * fbm(b * 90.0);
          c = mix(c, u_remendo * camurca, remendo);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.08, abs(length(cot / vec2(0.15, 0.24)) - 0.9))) * step(0.5, fract(atan(cot.y, cot.x) * 9.0)) * 0.35);
          // The vest inside the opening: a burgundy knit, its ribs down, a ribbed V neck.
          float colete = dentro(abre - ax, W);
          float malha = abs(fract(b.x * 95.0) - 0.5);
          float ponto = abs(fract(b.y * 120.0 + step(0.25, malha) * 0.5) - 0.5);
          vec3 cc = mix(u_coleteEscuro, u_colete, 0.55 + 0.35 * smoothstep(0.05, 0.3, malha) + 0.12 * smoothstep(0.1, 0.4, ponto));
          c = mix(c, cc, colete);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.012, abs(ax - abre))) * step(0.02, y) * 0.85);
          float vee = 0.2 - 0.22 * max(0.0, y - 0.12);
          float faixa = dentro(vee + 0.05 - ax, W) * (1.0 - dentro(vee - ax, W)) * colete;
          c = mix(c, u_coleteEscuro * (0.9 + 0.25 * step(0.5, fract(y * 140.0))), faixa * 0.85);
          // The shirt in the vest's V.
          float camisa = dentro(vee - ax, W);
          float oxford = 0.94 + 0.06 * noise(b * vec2(500.0, 520.0));
          c = mix(c, u_camisa * oxford, camisa);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.012, abs(ax - vee - 0.05))) * step(0.05, y) * step(y, 1.0) * 0.7);
          // The knit tie: a straight blade with horizontal ribs.
          float lam = 0.042 + 0.012 * max(0.0, y - 0.16);
          float gravata = dentro(lam - ax, W) * step(0.1, y) * camisa;
          float no = dentro(0.058 - 0.03 * clamp((y - 0.02) / 0.14, 0.0, 1.0) - ax, W) * dentro(y - 0.02, W) * dentro(0.17 - y, W);
          gravata = max(gravata, no);
          float trico = 0.75 + 0.25 * step(0.5, fract(y * 110.0)) + 0.08 * noise(vec2(b.x * 300.0, y * 300.0));
          c = mix(c, mix(u_gravata, u_gravataBrilho, 0.25) * trico, gravata);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.01, abs(ax - lam))) * step(0.17, y) * camisa * 0.6);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.01, abs(y - 0.17))) * step(ax, 0.035) * 0.7);
          // The collar, buttoned down: its points ending in tiny buttons.
          float banda = dentro(0.085 - (golaTopo(b.x) - b.y), W) * dentro(s, W) * (1.0 - smoothstep(GOLA_LARGO - 0.08, GOLA_LARGO - 0.02, ax));
          float pt = clamp(min((ax - 0.025) / 0.09, (0.2 - ax) / 0.1), 0.0, 1.0);
          float ponta = dentro(0.05 + 0.18 * pt - y, W) * step(0.025, ax) * step(ax, 0.2);
          float colar = max(banda, ponta);
          c = mix(c, u_colarinho * oxford, colar);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.011, abs(0.05 + 0.18 * pt - y))) * step(0.025, ax) * step(ax, 0.2) * 0.9);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.011, abs(golaTopo(b.x) - b.y - 0.085))) * banda * (1.0 - ponta) * 0.7);
          float botaoGola = 1.0 - smoothstep(0.009, 0.014, length(vec2(ax - 0.165, y - 0.19)));
          c = mix(c, vec3(0.92), botaoGola * colar);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.016, s)) * 0.8);

          // ---------- light ----------
          float nx = clamp(b.x / 1.25, -0.98, 0.98);
          vec3 n = vec3(nx, 0.25, sqrt(1.0 - nx * nx));
          float l = 0.62 + 0.45 * max(0.0, dot(normalize(n), normalize(vec3(-0.35, 0.6, 0.72))));
          float perto = lum(textureLod(uCam, camUv(vUv), 2.5).rgb);
          float longe = lum(textureLod(uCam, camUv(vUv), 6.0).rgb);
          float dobras = clamp(perto / max(longe, 0.02), 0.6, 1.35);
          float luz = lum(textureLod(uCam, camUv(vUv), 7.5).rgb);
          c *= l * mix(1.0, dobras, 0.8) * clamp(luz / 0.3, 0.55, 1.25);
          c = mix(c, u_linha, clamp(linha, 0.0, 1.0) * 0.7);

          // ---------- the chalk ----------
          // Dust settled on the shoulders' top (thicker near the seam), specks in the weave, and a chalky hand's
          // smear on his left lapel.
          if (uPo > 0.0) {
            float ombro = smoothstep(0.35, 0.6, ax) * (1.0 - smoothstep(0.0, 0.28, s)) * (1.0 - colete);
            float grao = smoothstep(0.55, 0.85, noise(b * 70.0)) * 0.5 + fbm(b * 18.0) * 0.4;
            float po = ombro * grao * 0.55;
            float pontos = smoothstep(0.985, 0.995, hash2(floor(b * 70.0))) * ombro * 0.5;
            vec2 mao = vec2(b.x - 0.62, y - 0.86);
            mao = vec2(mao.x * 0.9 + mao.y * 0.4, -mao.x * 0.4 + mao.y * 0.9);
            float dedos = 0.0;
            for (int i = 0; i < 4; i++) {
              float fx = -0.1 + 0.065 * float(i);
              dedos = max(dedos, 1.0 - smoothstep(0.0, 0.025, abs(mao.x - fx)) );
            }
            float borrao = dedos * smoothstep(0.2, 0.0, abs(mao.y + 0.02)) * step(-0.14, mao.x) * step(mao.x, 0.12) * lap * fbm(b * 60.0) * 0.9;
            c = mix(c, u_giz, clamp(po + pontos + borrao, 0.0, 0.85) * uPo);
          }
          gl_FragColor = vec4(c, on);
        }`,
    }),
  )
  /** Follows his chin and shoulders; `amt` 0..1 as it comes on from the neck down; `po` 0..1 the chalk dust. */
  function colocar(amt, po = 0) {
    const fl = m.faceLm
    U.uAmt.value = amt
    U.uPo.value = po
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
  return { mesh, colocar, U }
}
