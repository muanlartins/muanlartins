// Freud's clothes (Luan, 2026-12-04: "parece mais um juíz do que um psicólogo"; he picked a collar, a tie and a
// waistcoat): painted on his torso where the body mask (without the chair) says he is, as Papai Noel's coat is
// (filtros/papai-noel/index.js, whose torso frame this copies). From the neck down: a white shirt collar with its two
// points, a dark tie from a knot between them, the shirt in a narrowing V, a grey-brown tweed waistcoat buttoned down
// the middle with a gold watch chain across it, and a dark wool jacket over all of it with its lapels. His own shirt's
// folds and shadows stay: each colour is lit by the camera's light where it is (its blur against a wider blur's), so
// the clothes move and crease as his shirt does. His face and hands are drawn back over it (the engine's).

// His torso from the shoulders' line (in half shoulder widths, x across, y up); the clothes' top runs round his neck
// and down his shoulders, kept under his jaw. As the Santa coat's, but higher on the shoulders (a dark jacket over
// his shirt, not a red coat over a red shirt: what it leaves shows).
const GOLA = { ALTO: 0.62, ALTURA: 0.2, LARGO: 0.44, OMBRO: [0.32, 0.22] }
// The cloths (sRGB).
const COR = {
  paleto: "#2c2a2b", // the jacket: charcoal wool
  lapela: "#363335",
  colete: "#6e6153", // the waistcoat: grey-brown tweed
  coleteEscuro: "#4d4339",
  camisa: "#e9e5dc",
  colarinho: "#f4f1ea",
  gravata: "#2a1b22", // a dark aubergine silk
  gravataBrilho: "#5a3a48",
  botao: "#231d19",
  ouro: "#d4ad62",
  linha: "#141214",
}

export function criarTerno(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const U = {
    uChin: { value: new THREE.Vector2(0.5, 0.4) },
    uShL: { value: new THREE.Vector2(0.3, 0.1) },
    uShR: { value: new THREE.Vector2(0.7, 0.1) },
    uAmt: { value: 0 },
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
        uniform float uAmt;
        uniform vec3 u_paleto, u_lapela, u_colete, u_coleteEscuro, u_camisa, u_colarinho, u_gravata, u_gravataBrilho, u_botao, u_ouro, u_linha;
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
        // How far under the clothes' top a point is (in half shoulder widths; < 0 above it, his neck and the wall).
        float sob(vec2 b, vec2 f) {
          float ax = abs(b.x);
          if (ax < GOLA_LARGO) return golaTopo(b.x) - b.y;
          float ombro = GOLA_ALTO - GOLA_ALTURA + OMBRO_SOBE - OMBRO_CAI * (ax - GOLA_LARGO) - b.y;
          float qx = (0.3 * min(f.x * f.x, 4.0) - 0.02 - f.y) / 2.6;
          return min(ombro, qx);
        }
        // 1 inside an edge at distance d (> 0 inside), soft over w.
        float dentro(float d, float w) { return smoothstep(-w, w, d); }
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
          // Depth down the front, from the collar's top in the middle.
          float y = golaTopo(0.0) - b.y;
          const float W = 0.008;

          // ---------- the pieces, back to front ----------
          // The jacket: wool, a faint weave.
          float tw = noise(b * vec2(160.0, 160.0)) * 0.5 + noise(b * vec2(380.0, 90.0)) * 0.5;
          vec3 c = u_paleto * (0.9 + 0.2 * tw);
          float linha = 0.0;
          // Its opening: the lapels' inner edge, from beside the collar down to the bottom button.
          float abre = 0.36 - 0.1 * clamp(y - 0.1, 0.0, 1.4);
          // The lapels: a band outside the opening, as far down as the roll (rolling into the jacket's front below).
          float lapW = 0.15 * (1.0 - smoothstep(0.75, 1.15, y));
          float lap = dentro(abre + lapW - ax, W) * step(0.02, y);
          c = mix(c, u_lapela * (0.92 + 0.16 * tw), lap);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.012, abs(ax - abre - lapW))) * lap * 0.6);
          // The waistcoat, inside the opening: a tweed's flecks and a faint herringbone.
          float colete = dentro(abre - ax, W);
          float espinha = abs(fract(b.y * 55.0 + abs(fract(b.x * 18.0) - 0.5) * 3.0) - 0.5);
          float flecos = noise(b * 220.0);
          vec3 cc = mix(u_coleteEscuro, u_colete, 0.55 + 0.3 * smoothstep(0.15, 0.35, espinha) + 0.25 * (flecos - 0.5));
          cc = mix(cc, vec3(0.62, 0.5, 0.36), smoothstep(0.86, 0.95, noise(b * 140.0 + 7.0)) * 0.35);
          c = mix(c, cc, colete);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.012, abs(ax - abre))) * step(0.02, y) * 0.9);
          // Its buttons down the middle, and the watch chain across from a buttonhole to its pocket.
          float vee = 0.22 - 0.26 * max(0.0, y - 0.12); // the waistcoat's neckline, closing at the middle
          vec2 bt = vec2(b.x, mod(y - 0.96, 0.2) - 0.1);
          float botao = (1.0 - smoothstep(0.022, 0.03, length(bt))) * step(0.86, y) * colete;
          c = mix(c, u_botao, botao);
          c += vec3(0.25) * (1.0 - smoothstep(0.0, 0.012, length(bt - vec2(-0.008, 0.008)))) * botao;
          linha = max(linha, (1.0 - smoothstep(0.0, 0.01, abs(b.x))) * step(0.9, y) * colete * 0.6);
          float cx = clamp(b.x, 0.0, abre);
          float corrente = cx > 0.0 && cx < abre - 0.02 ? 1.0 - smoothstep(0.006, 0.013, abs(y - (1.2 + 0.5 * cx * (abre - 0.02 - cx) * 4.0))) : 0.0;
          corrente *= 0.75 + 0.25 * step(0.5, fract(cx * 90.0));
          c = mix(c, u_ouro, corrente * colete);
          // The shirt, in the waistcoat's V.
          float camisa = dentro(vee - ax, W);
          c = mix(c, u_camisa * (0.93 + 0.07 * noise(b * 300.0)), camisa);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.012, abs(ax - vee))) * step(0.05, y) * step(y, 1.0) * 0.8);
          // The tie: a narrow blade down from the knot, into the waistcoat.
          float lam = 0.034 + 0.035 * max(0.0, y - 0.16);
          float gravata = dentro(lam - ax, W) * step(0.1, y) * camisa;
          // The knot under the collar: a small trapezium.
          float no = dentro(0.06 - 0.035 * clamp((y - 0.02) / 0.14, 0.0, 1.0) - ax, W) * dentro(y - 0.02, W) * dentro(0.17 - y, W);
          gravata = max(gravata, no);
          float seda = 0.5 + 0.5 * sin((b.x * 0.7 + y) * 120.0);
          vec3 gc = mix(u_gravata, u_gravataBrilho, 0.18 * seda + 0.35 * smoothstep(0.02, 0.0, abs(b.x + 0.012)) * (1.0 - no));
          gc = mix(gc, u_gravataBrilho, smoothstep(0.6, 0.9, noise(vec2(b.x * 40.0, y * 40.0))) * 0.25);
          c = mix(c, gc, gravata);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.01, abs(ax - lam))) * step(0.17, y) * camisa * 0.6);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.01, abs(y - 0.17))) * step(ax, 0.035) * 0.7);
          // The collar: a white band round his neck, its two points down over the knot's sides.
          float banda = dentro(0.085 - (golaTopo(b.x) - b.y), W) * dentro(s, W) * (1.0 - smoothstep(GOLA_LARGO - 0.08, GOLA_LARGO - 0.02, ax));
          float pt = clamp(min((ax - 0.025) / 0.09, (0.21 - ax) / 0.1), 0.0, 1.0);
          float ponta = dentro(0.05 + 0.2 * pt - y, W) * step(0.025, ax) * step(ax, 0.21);
          float colar = max(banda, ponta);
          c = mix(c, u_colarinho * (0.95 + 0.05 * noise(b * 200.0)), colar);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.011, abs(0.05 + 0.2 * pt - y))) * step(0.025, ax) * step(ax, 0.21) * 0.9);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.011, abs(golaTopo(b.x) - b.y - 0.085))) * banda * (1.0 - ponta) * 0.7);
          // The outline where the clothes meet his neck.
          linha = max(linha, (1.0 - smoothstep(0.0, 0.016, s)) * 0.8);

          // ---------- light ----------
          // A round torso lit from above his left; then his own shirt's light and folds where it is.
          float nx = clamp(b.x / 1.25, -0.98, 0.98);
          vec3 n = vec3(nx, 0.25, sqrt(1.0 - nx * nx));
          float l = 0.62 + 0.45 * max(0.0, dot(normalize(n), normalize(vec3(-0.35, 0.6, 0.72))));
          float perto = lum(textureLod(uCam, camUv(vUv), 2.5).rgb);
          float longe = lum(textureLod(uCam, camUv(vUv), 6.0).rgb);
          float dobras = clamp(perto / max(longe, 0.02), 0.6, 1.35);
          float luz = lum(textureLod(uCam, camUv(vUv), 7.5).rgb);
          c *= l * mix(1.0, dobras, 0.8) * clamp(luz / 0.3, 0.55, 1.25);
          c = mix(c, u_linha, clamp(linha, 0.0, 1.0) * 0.75);
          gl_FragColor = vec4(c, on);
        }`,
    }),
  )
  /** Follows his chin and shoulders; `amt` 0..1 as it comes on from the neck down. */
  function colocar(amt) {
    const fl = m.faceLm
    U.uAmt.value = amt
    if (!fl || amt <= 0) return
    U.uChin.value.set(...m.toScreen(fl[152].x, fl[152].y))
    if (m.pose.seen) {
      U.uShL.value.copy(m.pose.left)
      U.uShR.value.copy(m.pose.right)
    } else {
      // Without the shoulders, where they'd be under his face.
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
