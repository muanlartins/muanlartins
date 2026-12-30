// The Árbitro's shirt (2026-12-18, the viewers' tournament with football's referee; striped since 2026-12-29, Luan:
// "não tá com aquela cara de árbitro preto e branco"): black and white stripes down it, closing up towards its sides as
// it goes round him, a black polo collar and raglan sleeves with their own stripes, the referee's badge on his chest (a gold shield with the Σ's
// three strokes) and a silver whistle hanging from a black cord round his neck. Painted on his torso where the body
// mask without the chair (uTronco) says he is, in the Professor's jacket's torso frame (../professor/paleto.js: the same
// collar line and lighting). His face and hands are drawn back over it (the engine's).

const GOLA = { ALTO: 0.62, ALTURA: 0.2, LARGO: 0.44, OMBRO: [0.6, 0.3] }
const COR = {
  camisa: "#17181d", // the shirt: black, a little warm so it isn't a hole in the picture
  camisaClara: "#2b2d35",
  branco: "#f2f3f5", // the white stripes
  ouro: "#e8b931", // the badge
  ouroEscuro: "#8f6a12",
  apito: "#cfd6df", // the whistle: chrome
  apitoEscuro: "#59616d",
  cordao: "#0b0b0e",
  linha: "#06070a",
}

export function criarCamisa(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const U = {
    uChin: { value: new THREE.Vector2(0.5, 0.4) },
    uShL: { value: new THREE.Vector2(0.3, 0.1) },
    uShR: { value: new THREE.Vector2(0.7, 0.1) },
    uAmt: { value: 0 },
    uApito: { value: 0 }, // the whistle swinging, 0..1 (a card shown)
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
        uniform float uAmt, uApito;
        uniform vec3 u_camisa, u_camisaClara, u_branco, u_ouro, u_ouroEscuro, u_apito, u_apitoEscuro, u_cordao, u_linha;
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
        // up round the neck to the shoulders' line, with no step there
        float golaTopo(float x) { return GOLA_ALTO + 0.6 * x * x + 1.8 * max(0.0, abs(x) - 0.28); }
        float sob(vec2 b, vec2 f) {
          float ax = abs(b.x);
          if (ax < GOLA_LARGO) return golaTopo(b.x) - b.y;
          float ombro = GOLA_ALTO - GOLA_ALTURA + OMBRO_SOBE - OMBRO_CAI * (ax - GOLA_LARGO) - b.y;
          return ombro;
        }
        float dentro(float d, float w) { return smoothstep(-w, w, d); }
        float segmento(vec2 p, vec2 a, vec2 b) {
          vec2 pa = p - a, ba = b - a;
          return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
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
          float ax = abs(b.x);
          // short sleeves: past them it's his arm, or a knee up on the chair
          float punho = 1.24 - 0.06 * b.y - ax;
          on *= smoothstep(-0.008, 0.008, punho);
          if (on <= 0.0) discard;
          float y = golaTopo(0.0) - b.y;
          const float W = 0.008;

          // ---------- the shirt: a fine sports knit, its rows across ----------
          float malha = 0.5 + 0.5 * sin(b.y * 420.0) * sin(b.x * 380.0);
          vec3 preto = mix(u_camisa, u_camisaClara, 0.18 + 0.12 * malha + 0.1 * noise(b * 40.0));
          vec3 claro = u_branco * (0.93 + 0.05 * malha + 0.03 * noise(b * 40.0));
          // the stripes, by the angle round his chest: even in front, closer at the sides
          float volta = asin(clamp(b.x / 1.42, -0.985, 0.985));
          float manga = step(GOLA_LARGO - 0.06 + 0.42 * max(0.0, y), ax);
          // on the sleeves they lean with the arm
          float fase = mix(volta * 5.6, (ax - 0.36 * y) * 4.4 + 0.25, manga);
          float lst = abs(fract(fase + 0.25) - 0.5) - 0.25;
          float wl = fwidth(fase) * 1.2 + 0.012;
          vec3 c = mix(preto, claro, (1.0 - smoothstep(-wl, wl, lst)) * smoothstep(0.6, 0.12, fwidth(fase)));
          c = mix(c, preto, 1.0 - smoothstep(0.045, 0.055, punho)); // the black cuff
          float linha = 0.0;
          // the raglan seams, from the collar's ends down to under the arms, piped in black
          float costura = abs(ax - (GOLA_LARGO - 0.06) - 0.42 * max(0.0, y));
          float vivo = 1.0 - smoothstep(0.012, 0.022, costura);
          c = mix(c, preto, vivo * step(0.0, y) * step(y, 1.4));
          // the placket: a short opening down the middle with two buttons
          float carcela = dentro(0.035 - ax, W) * step(0.02, y) * step(y, 0.34);
          c = mix(c, preto, carcela);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.01, abs(ax - 0.035))) * step(0.02, y) * step(y, 0.34) * 0.9);
          for (int i = 0; i < 2; i++) {
            float bt = 1.0 - smoothstep(0.011, 0.016, length(vec2(b.x, y - 0.14 - 0.12 * float(i))));
            c = mix(c, u_branco * 0.8, bt);
          }
          // the polo collar: a black band round the neck and its two points falling on the chest
          float banda = dentro(0.075 - (golaTopo(b.x) - b.y), W) * dentro(s, W) * (1.0 - smoothstep(GOLA_LARGO - 0.06, GOLA_LARGO, ax));
          float pt = clamp(min((ax - 0.03) / 0.12, (0.26 - ax) / 0.12), 0.0, 1.0);
          float ponta = dentro(0.04 + 0.2 * pt - y, W) * step(0.03, ax) * step(ax, 0.27);
          float colar = max(banda, ponta);
          c = mix(c, preto * 1.25, colar);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.011, abs(0.04 + 0.2 * pt - y))) * step(0.03, ax) * step(ax, 0.27) * 0.9);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.016, s)) * 0.8);
          // the badge on his chest (the picture's right): a gold shield with the Σ's three strokes
          vec2 e = vec2(b.x - 0.5, y - 0.52);
          float escudo = max(abs(e.x) - 0.09, e.y > 0.0 ? e.y - 0.07 : length(e * vec2(1.0, 0.75)) - 0.09);
          float dentroEscudo = 1.0 - smoothstep(-0.004, 0.004, escudo);
          float sigma = min(min(segmento(e, vec2(0.04, 0.045), vec2(-0.035, 0.045)), segmento(e, vec2(-0.035, 0.045), vec2(0.01, -0.005))),
                            min(segmento(e, vec2(0.01, -0.005), vec2(-0.035, -0.055)), segmento(e, vec2(-0.035, -0.055), vec2(0.04, -0.055))));
          vec3 ouro = mix(u_ouroEscuro, u_ouro, 0.55 + 0.45 * smoothstep(-0.08, 0.08, e.y - e.x));
          c = mix(c, ouro, dentroEscudo);
          c = mix(c, u_camisa, dentroEscudo * (1.0 - smoothstep(0.008, 0.014, sigma)));
          linha = max(linha, (1.0 - smoothstep(0.0, 0.008, abs(escudo))) * 0.8);

          // ---------- the whistle on its cord ----------
          // the cord from either side of the collar down to the whistle on his chest (the picture's left), swinging
          // a little as a card comes out
          vec2 ap = vec2(-0.34 + 0.03 * sin(uTime * 7.0) * uApito, 0.44);
          float cordaoD = segmento(vec2(b.x, y), vec2(0.06, 0.02), ap + vec2(0.02, -0.02));
          float cordaoE = segmento(vec2(b.x, y), vec2(-0.2, 0.0), ap + vec2(-0.01, -0.02));
          float cordao = 1.0 - smoothstep(0.009, 0.015, min(cordaoD, cordaoE));
          c = mix(c, u_cordao, cordao * (1.0 - colar * 0.3));
          // the whistle: a barrel lying across, its mouthpiece to one side, a ring where the cord holds it
          vec2 w = vec2(b.x, y) - ap - vec2(0.0, 0.07);
          float barril = length(w / vec2(0.075, 0.05)) - 1.0;
          float bocal = max(abs(w.x + 0.1) - 0.045, abs(w.y + 0.012) - 0.022);
          float apito = min(barril * 0.05, bocal);
          float dentroApito = 1.0 - smoothstep(-0.003, 0.004, apito);
          float brilho = smoothstep(0.02, -0.03, w.y) * 0.5 + 0.5 * smoothstep(0.6, 0.0, length((w - vec2(-0.02, 0.025)) / vec2(0.05, 0.02)));
          c = mix(c, mix(u_apitoEscuro, u_apito, 0.35 + 0.65 * brilho), dentroApito);
          float furo = 1.0 - smoothstep(0.008, 0.013, length(w - vec2(0.02, 0.012)));
          c = mix(c, u_apitoEscuro * 0.5, furo * dentroApito);
          linha = max(linha, (1.0 - smoothstep(0.0, 0.008, abs(apito))) * 0.9);

          // ---------- light ----------
          float nx = clamp(b.x / 1.25, -0.98, 0.98);
          vec3 n = vec3(nx, 0.25, sqrt(1.0 - nx * nx));
          float l = 0.7 + 0.5 * max(0.0, dot(normalize(n), normalize(vec3(-0.35, 0.6, 0.72))));
          c *= l;
          c = mix(c, u_linha, clamp(linha, 0.0, 1.0) * 0.7);
          gl_FragColor = vec4(c, on);
        }`,
    }),
  )
  /** Follows his chin and shoulders; `amt` 0..1 as it comes on from the neck down; `apito` 0..1 the whistle swinging. */
  function colocar(amt, apito = 0) {
    const fl = m.faceLm
    U.uAmt.value = amt
    U.uApito.value = apito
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
