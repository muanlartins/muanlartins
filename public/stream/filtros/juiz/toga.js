// The Supreme Judge's robe (2026-12-18): painted on his torso where the body mask (without the chair) says he is,
// in the same torso frame as Freud's clothes (../terapeuta/terno.js, whose frame and collar line this copies). From
// the neck down: a white wing collar, a cascade of white lace (the jabot, three scalloped tiers of ruffles) down the
// middle of his chest, the black silk robe round it, pleated from the shoulders and edged in gold down its opening,
// and over it the chain of office: gold links in a U from shoulder to shoulder with the channel's Σ on a medallion
// (the dock's "Colar"). His face and hands are drawn back over it (the engine's).

// His torso from the shoulders' line (in half shoulder widths, x across, y up), as Freud's.
const GOLA = { ALTO: 0.65, ALTURA: 0.2, LARGO: 0.44, OMBRO: [0.32, 0.22] }
// The cloths (sRGB).
const COR = {
  toga: "#121115", // black silk
  togaBrilho: "#3b3846", // its sheen
  dentro: "#1d1b21", // the opening's inside, a shade off the robe
  renda: "#f3efe6", // the lace
  rendaSombra: "#b9b2a6",
  colarinho: "#f7f4ee",
  ouro: "#d8b45e",
  ouroEscuro: "#7a5a22",
  linha: "#0b0a0d",
}

export function criarToga(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const U = {
    uChin: { value: new THREE.Vector2(0.5, 0.4) },
    uShL: { value: new THREE.Vector2(0.3, 0.1) },
    uShR: { value: new THREE.Vector2(0.7, 0.1) },
    uAmt: { value: 0 },
    uColar: { value: 0 },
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
        uniform float uAmt, uColar;
        uniform vec3 u_toga, u_togaBrilho, u_dentro, u_renda, u_rendaSombra, u_colarinho, u_ouro, u_ouroEscuro, u_linha;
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
        float traco(float d, float w) { return 1.0 - smoothstep(0.0, w, abs(d)); }
        float seg(vec2 p, vec2 a, vec2 b) {
          vec2 pa = p - a, ba = b - a;
          return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
        }
        // One tier of the jabot: lace from its top (y0) down to a scalloped hem (y1), wider as it falls.
        // .x how much of it is here, .y its ruffles' light, .z the hem's line.
        vec3 babado(vec2 p, float y0, float y1, float w0, float w1) {
          float k = clamp((p.y - y0) / (y1 - y0), 0.0, 1.0);
          float w = mix(w0, w1, k);
          float ondas = 0.022 * abs(sin(p.x / w * 3.1416 * 3.5));
          float hem = y1 + ondas;
          float lados = w + 0.012 * sin(p.y * 70.0);
          float a = dentro(lados - abs(p.x), 0.006) * dentro(hem - p.y, 0.006) * step(y0, p.y);
          // The ruffles: folds fanning from the top, lit on one side.
          float ang = p.x / max(0.02, (p.y - y0 + 0.05));
          float dobra = sin(ang * 9.0 + 0.6);
          float luz = 0.66 + 0.34 * (0.5 + 0.5 * dobra) - 0.15 * smoothstep(0.55, 1.0, k);
          return vec3(a, luz, traco(p.y - hem, 0.01) * a);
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
          vec2 p = vec2(b.x, y);
          const float W = 0.008;

          // ---------- the robe ----------
          // Black silk: pleats fanning down from the shoulders' yoke, a soft sheen along them.
          float leque = b.x / (0.55 + 0.6 * max(0.0, y));
          float pregas = sin(leque * 26.0 + noise(vec2(b.x * 6.0, y * 2.0)) * 2.0);
          float brilho = smoothstep(0.35, 1.0, pregas) * smoothstep(0.08, 0.5, y);
          float tecido = noise(b * vec2(240.0, 60.0));
          vec3 c = mix(u_toga, u_togaBrilho, 0.5 * brilho + 0.08 * tecido);
          c *= 0.85 + 0.15 * (0.5 + 0.5 * pregas);
          float linha = 0.0;
          // The yoke: a band over the shoulders the pleats hang from, smooth, with its seam.
          float pala = smoothstep(0.02, 0.0, y - 0.3 - 0.25 * smoothstep(0.3, 1.0, ax));
          c = mix(c, u_toga * 1.25 + u_togaBrilho * 0.12 * (1.0 - ax), pala * step(0.02, y));
          linha = max(linha, traco(y - 0.3 - 0.25 * smoothstep(0.3, 1.0, ax), 0.01) * step(0.24, ax) * 0.8);
          // Its opening down the middle, edged in gold, and the darker inside.
          float abre = 0.24 + 0.08 * clamp(y, 0.0, 1.5);
          float lado = dentro(abre - ax, W);
          c = mix(c, u_dentro * (0.9 + 0.2 * tecido), lado);
          float galao = traco(ax - abre, 0.022) * step(0.04, y);
          float trama = 0.75 + 0.25 * sin(y * 260.0);
          c = mix(c, mix(u_ouroEscuro, u_ouro, trama), galao);

          // ---------- the jabot and the collar ----------
          vec3 t3 = babado(p, 0.36, 0.66, 0.2, 0.29);
          vec3 t2 = babado(p, 0.2, 0.46, 0.17, 0.25);
          vec3 t1 = babado(p, 0.05, 0.28, 0.12, 0.2);
          // The lace's open work: faint holes in a staggered lattice, and roses here and there.
          vec2 q = p * vec2(46.0, 46.0);
          q.x += 0.5 * step(0.5, fract(q.y * 0.5));
          float furo = (1.0 - smoothstep(0.1, 0.18, length(fract(q) - 0.5))) * 0.6;
          float flor = smoothstep(0.68, 0.85, noise(p * 26.0));
          for (int i = 0; i < 3; i++) {
            vec3 t = i == 0 ? t3 : i == 1 ? t2 : t1;
            vec3 lace = mix(u_rendaSombra, u_renda, t.y) * (1.0 - 0.18 * furo) * (1.0 - 0.1 * flor);
            c = mix(c, lace, t.x);
            linha = max(linha * (1.0 - t.x), t.z * 0.55);
          }
          // The knot under the chin, where the tiers hang from.
          float no = 1.0 - smoothstep(0.055, 0.065, length((p - vec2(0.0, 0.07)) / vec2(1.0, 0.75)));
          c = mix(c, u_renda * 0.92, no);
          // The wing collar: a white band round his neck, its tips folded out over the knot's sides.
          float banda = dentro(0.08 - (golaTopo(b.x) - b.y), W) * dentro(s, W) * (1.0 - smoothstep(GOLA_LARGO - 0.08, GOLA_LARGO - 0.02, ax));
          float asa = dentro(0.035 - seg(vec2(ax, y), vec2(0.06, 0.06), vec2(0.13, 0.1)), W);
          float colar = max(banda, asa);
          c = mix(c, u_colarinho * (0.95 + 0.05 * noise(b * 200.0)), colar);
          linha = max(linha, traco(golaTopo(b.x) - b.y - 0.08, 0.011) * banda * 0.7);

          // ---------- the chain of office ----------
          // Gold links in a U from shoulder to shoulder over the robe, the Σ medallion hanging from its bottom.
          if (uColar > 0.0) {
            // High on the chest: a webcam's picture ends a little under the collarbones.
            float yc = 0.5 - 0.95 * b.x * b.x;
            float dc = (y - yc) / sqrt(1.0 + pow(1.9 * b.x, 2.0));
            float corda = traco(dc, 0.028) * step(ax, 0.72);
            // Links: alternating a round one and a long one.
            float u = b.x * 22.0;
            float elo = abs(fract(u) - 0.5);
            float relevo = 0.55 + 0.45 * cos(elo * 6.2832) * (1.0 - abs(dc) / 0.03);
            vec3 ouro = mix(u_ouroEscuro, u_ouro, clamp(relevo, 0.0, 1.0));
            c = mix(c, ouro, corda * uColar);
            linha = max(linha, traco(abs(dc) - 0.028, 0.006) * step(ax, 0.72) * 0.6 * uColar * corda);
            // The medallion: a gold disc with a raised rim and the Σ.
            vec2 md = vec2(b.x, y - 0.64);
            float r = length(md);
            float disco = 1.0 - smoothstep(0.112, 0.12, r);
            float borda = smoothstep(0.08, 0.095, r) * disco;
            vec2 sp = md / 0.065;
            float sig = min(min(seg(sp, vec2(0.45, 0.75), vec2(-0.5, 0.75)), seg(sp, vec2(-0.5, 0.75), vec2(0.1, 0.0))),
              min(seg(sp, vec2(0.1, 0.0), vec2(-0.5, -0.75)), seg(sp, vec2(-0.5, -0.75), vec2(0.45, -0.75))));
            float sigma = 1.0 - smoothstep(0.12, 0.17, sig);
            float luzD = 0.6 + 0.4 * dot(normalize(vec3(md, 0.12)), normalize(vec3(-0.4, -0.6, 0.7)));
            vec3 med = mix(u_ouroEscuro, u_ouro, luzD);
            med = mix(med, u_ouro * 1.15, borda);
            med = mix(med, u_ouroEscuro * 0.8, sigma);
            // Its hanger, a short loop up to the chain.
            float alca = traco(length((p - vec2(0.0, 0.51)) / vec2(1.0, 1.3)) - 0.035, 0.012);
            c = mix(c, mix(u_ouroEscuro, u_ouro, 0.7), alca * uColar);
            c = mix(c, med, disco * uColar);
            linha = max(linha, traco(r - 0.12, 0.008) * uColar * 0.8);
          }

          // The outline where the robe meets his neck.
          linha = max(linha, (1.0 - smoothstep(0.0, 0.016, s)) * 0.8);

          // ---------- light ----------
          float nx = clamp(b.x / 1.25, -0.98, 0.98);
          vec3 n = vec3(nx, 0.25, sqrt(1.0 - nx * nx));
          float l = 0.62 + 0.45 * max(0.0, dot(normalize(n), normalize(vec3(-0.35, 0.6, 0.72))));
          c *= l;
          c = mix(c, u_linha, clamp(linha, 0.0, 1.0) * 0.7);
          gl_FragColor = vec4(c, on);
        }`,
    }),
  )
  /** Follows his chin and shoulders; `amt` 0..1 as it comes on from the neck down, `colar` the chain's 0..1. */
  function colocar(amt, colar = 1) {
    const fl = m.faceLm
    U.uAmt.value = amt
    U.uColar.value = colar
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
