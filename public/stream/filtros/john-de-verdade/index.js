// John Rocket League de verdade: Luan himself becomes John on his own camera (Luan, 2026-12-03, "o John Rocket League
// de verdade": the power on his live body, not his face on the art's still, which is filtros/john/). His own picture,
// moving as he moves, in the art's purple light: a purple aura of flames climbing round his outline (the body mask),
// his eyes glowing behind his glasses, the white Champion emblem burning in purple fire over his raised hand, purple
// lightning running over him.
//
// The emblem is drawn here, not cut from the art (the art's fire runs into it): the diamond ring and its two wings,
// white and lavender, lit from inside, in flames rising round it, embers flying off. It floats over the hand he
// raises (the hand tracker's: a hand above his chin), upright, bobbing; during the power-up without a raised hand it
// floats beside his head, where the art has it. Its light falls on him.
//
// As the Filtros dock's filter, he's a calm John: a light purple, a low aura, his eyes faintly lit; raising a hand
// lights the emblem over it (lowering it puts it out). L (or a visit's lance) plays the power-up on top.
//
// The power-up: the same beats as John's (6 s on sons/john.wav, the art's video's own sound from 0.9 s, its hits at
// 1.15, 2.6 and 4.2 s): the purple comes in and the background darkens; the first hit lights the emblem and the
// aura; his eyes catch fire, then flare white on the second hit, beams of orange shooting out of them like lasers,
// while the emblem's fire grows; on the third it bursts in a white flash and a ring, lightning runs over him and the
// aura burns high; then it all dies down, his plain picture again by `ate`. A shorter moment runs it all sooner.

export const filtros = [{ id: "john-de-verdade", nome: "John de verdade", jogo: "Efeitos", rosto: "filtros/john/rosto.webp", teclas: { l: "lance" } }]

export async function criar(m) {
  const { THREE, GLSL_COMMON, GLSL_APAGAR, toScreen, W, H } = m
  const V = THREE.Vector2
  const A = W / H
  const clamp = THREE.MathUtils.clamp
  const suave = (x) => {
    const t = clamp(x, 0, 1)
    return t * t * (3 - 2 * t)
  }
  const entre = (t, a, b) => suave((t - a) / (b - a))
  // The power-up's beats (s, for a 6 s moment), on the sound's hits.
  const D0 = 6
  const T = {
    entra: [0, 0.35], // the purple comes in
    acende: 1.15, // first hit: the emblem and the aura light
    olhos: [1.5, 2.6], // his eyes catch fire
    laser: 2.6, // second hit: white, then orange beams
    carga: [2.6, 4.2], // the emblem's fire grows
    estoura: 4.2, // third hit: the burst, lightning, the aura high
    apaga: [5.0, 5.8], // it dies down
    sai: [5.6, 6], // the purple goes
  }
  // As the dock's filter: how long it takes to come in (s), and how much of each while it stays.
  const CHEGA = 1.2
  const CALMO = { grade: 0.4, escuro: 0.18, aura: 0.32, olho: 0.14 }
  // A raised hand: its palm above this much of the face's height over the chin. The emblem: its half height in
  // hand lengths (wrist to middle knuckle), how far above the palm, how long it takes to light and go out (s).
  const ACIMA = 0.15
  const EMB_TAM = 1.1
  const EMB_SOBE = 1.75
  const ACENDE = 0.35
  const APAGA = 0.5

  const u = m.uniforms
  const U = {
    uCam: u.uCam, uMask: u.uMask, uCover: u.uCover, uTime: u.uTime, uAspect: u.uAspect,
    uErase: u.uErase, uFace: u.uFace, uFaceUp: u.uFaceUp, uPlate: u.uPlate, uPlateFix: u.uPlateFix, uPlateOk: u.uPlateOk,
    uMaskShift: u.uMaskShift, uEraseLow: u.uEraseLow, uMem: u.uMem, uKeep: u.uKeep,
    // How much of it all, the purple on him, the background's darkening, the flash.
    uAmt: { value: 0 },
    uGrade: { value: 0 },
    uEscuro: { value: 0 },
    uFlash: { value: 0 },
    // The aura, the lightning.
    uAura: { value: 0 },
    uRaio: { value: 0 },
    // The emblem: where (box x, y up) and its half height (box heights), its tilt, how lit, its fire's charge, s
    // since the burst (-1 none).
    uEmb: { value: new THREE.Vector3(0.3, 0.6, 0.1) },
    uEmbAng: { value: 0 },
    uEmbA: { value: 0 },
    uCarga: { value: 0 },
    uEstouro: { value: -1 },
    // His eyes on the box (0..1, y up), their glow's size (box heights), how much, what colour; the laser beams.
    uOlhoE: { value: new V(0.45, 0.6) },
    uOlhoD: { value: new V(0.55, 0.6) },
    uOlhoTam: { value: 0.02 },
    uOlho: { value: 0 },
    uOlhoCor: { value: new THREE.Color(0.7, 0.35, 1) },
    uLaser: { value: 0 },
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    depthTest: false,
    depthWrite: false,
    vertexShader: m.VERT,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${GLSL_APAGAR}
      uniform vec3 uEmb, uOlhoCor;
      uniform vec2 uOlhoE, uOlhoD;
      uniform float uAmt, uGrade, uEscuro, uFlash, uAura, uRaio, uEmbAng, uEmbA, uCarga, uEstouro, uOlhoTam, uOlho, uLaser;
      const vec3 ROXO = vec3(0.62, 0.3, 1.0);
      const vec3 LILAS = vec3(0.86, 0.74, 1.0);
      vec3 cam(vec2 p) { return apagarCabelo(texture2D(uCam, camUv(p)).rgb, p).rgb; }
      // The camera in the art's light: its brightness, purple, some of his own colour kept.
      vec3 roxo(vec3 c, float k) {
        float y = smoothstep(0.03, 0.95, lum(c));
        return mix(c, vec3(0.62, 0.44, 0.94) * y * 1.12 + vec3(0.025, 0.0, 0.05), k);
      }
      // Embers: a few bright specks in each cell of a grid climbing the picture, twinkling.
      float brasas(vec2 q, float t, vec2 grade, float sobe) {
        vec2 g = q * grade + vec2(0.0, -t * sobe);
        vec2 id = floor(g);
        vec2 f = fract(g) - 0.5;
        float h = hash2(id);
        vec2 o = vec2(hash2(id + 7.1), hash2(id + 3.3)) - 0.5;
        float tw = 0.5 + 0.5 * sin(t * 7.0 + h * 40.0);
        return step(0.86, h) * tw * smoothstep(0.12, 0.0, length(f - o * 0.6));
      }
      // A convex shape's signed distance (negative inside), from its corners counterclockwise.
      float quadSd(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d) {
        float s = -1e9;
        vec2 v[4];
        v[0] = a; v[1] = b; v[2] = c; v[3] = d;
        for (int i = 0; i < 4; i++) {
          vec2 e = v[i == 3 ? 0 : i + 1] - v[i];
          vec2 n = normalize(vec2(e.y, -e.x));
          s = max(s, dot(p - v[i], n));
        }
        return s;
      }
      float diamante(vec2 p, vec2 r) { return (abs(p.x) / r.x + abs(p.y) / r.y - 1.0) * r.x * r.y / length(r); }
      void main() {
        vec2 uv = vUv;
        float t = uTime;
        vec3 vivo = cam(uv);
        // Him on the body mask: sharp, and spread wide below each point so the aura climbs above him.
        float m0 = smoothstep(0.3, 0.7, maskAt(uv, 0.5));
        vec2 bal = vec2(noise(vec2(uv.y * 7.0 - t * 1.3, t * 0.7)) - 0.5, 0.0) * 0.03 * uAura;
        float subindo = maskAt(uv + bal - vec2(0.0, 0.05 + 0.04 * uAura), 3.2);
        float perto = maskAt(uv, 2.2);
        vec3 col = roxo(vivo, uGrade);
        // The background darker, so the aura shows.
        col *= 1.0 - uEscuro * (1.0 - smoothstep(0.1, 0.6, perto));
        vec2 q = uv * vec2(uAspect, 1.0);
        vec3 luz = vec3(0.0);
        // The emblem's shape, laid over the light (its glow and fire under it, so its edges read).
        float emA = 0.0;
        vec3 emCor = vec3(0.0);
        vec3 sobre = vec3(0.0);
        // The aura: flames climbing just outside him, cut by noise rising through them.
        if (uAura > 0.001) {
          float fora = clamp(max(subindo * 1.25, perto * 1.05) - m0, 0.0, 1.0);
          // Tongues: noise stretched up and climbing, over a finer flicker.
          float lingua = fbm(vec2(q.x * 13.0, q.y * 2.6 - t * 3.2));
          float fn = fbm(vec2(q.x * 7.0 + 4.0, q.y * 5.0 - t * 2.2));
          float v = fora * 0.75 + lingua * 0.65 + fn * 0.35 - 0.62 + 0.12 * min(uAura - 1.0, 1.0);
          float chama = smoothstep(0.12, 0.5, v) * smoothstep(0.0, 0.25, fora);
          float quente = smoothstep(0.42, 0.75, v);
          // A thin glow on his outline, so he's lit from behind even where no tongue rises.
          float contorno = smoothstep(0.02, 0.2, perto) * smoothstep(0.65, 0.25, perto) * (1.0 - m0);
          float k = min(uAura, 1.6);
          luz += (ROXO * (chama * 1.1 + contorno * 0.35) + LILAS * quente * 0.45) * k;
          luz += vec3(1.0, 0.5, 0.75) * brasas(q, t, vec2(26.0, 16.0), 2.4) * smoothstep(0.05, 0.4, subindo) * (1.0 - m0) * k * 1.4;
        }
        // Lightning over him: ridges of noise, thin, jumping a few times a second.
        if (uRaio > 0.001) {
          float salto = floor(t * 9.0);
          vec2 rq = q * vec2(5.0, 3.6) + vec2(hash(salto) * 9.0, hash(salto + 1.3) * 9.0);
          float rr = 1.0 - abs(2.0 * fbm(rq) - 1.0);
          float liga = step(0.3, hash(salto + 2.7));
          luz += vec3(0.85, 0.65, 1.0) * pow(rr, 26.0) * smoothstep(0.1, 0.6, perto) * uRaio * 2.6 * liga;
        }
        // The emblem: in its own space, y up, in its half heights.
        if (uEmbA > 0.001) {
          float s = uEmb.z;
          vec2 d = (uv - uEmb.xy) * vec2(uAspect, 1.0) / s;
          float ca = cos(uEmbAng), sa = sin(uEmbAng);
          vec2 p = vec2(ca * d.x + sa * d.y, -sa * d.x + ca * d.y);
          float px = 1.5 / (s * ${H}.0);
          // Its fire: an envelope round it, taller above, down to the hand, broken by noise rising through it.
          vec2 e = (p - vec2(0.0, 0.25)) / vec2(1.35 + 0.35 * uCarga, 1.9 + 0.6 * uCarga);
          float env = exp(-dot(e, e) * 1.6);
          float fn = fbm(vec2(p.x * 1.9, p.y * 1.2 - t * 2.4) + 3.7);
          float fn2 = fbm(vec2(p.x * 3.4 + 5.0, p.y * 2.2 - t * 3.6));
          float fogo = smoothstep(0.45, 0.85, fn * 0.7 + fn2 * 0.3 + env * 0.55) * env;
          float quente = smoothstep(0.75, 1.05, fn * 0.7 + fn2 * 0.3 + env * 0.55) * env;
          float f = uEmbA * (0.75 + 0.9 * uCarga);
          luz += (ROXO * fogo * 1.3 + LILAS * quente * 0.8) * f;
          luz += vec3(1.0, 0.5, 0.75) * brasas(p * 0.18, t, vec2(9.0, 6.0), 2.2) * env * uEmbA * 1.6;
          // The shape: the diamond ring over its two wings.
          float anel = max(diamante(p, vec2(0.64, 1.0)), -diamante(p - vec2(0.0, 0.01), vec2(0.27, 0.41)));
          float asaE = quadSd(p, vec2(-0.72, 0.6), vec2(-0.93, -0.12), vec2(-0.40, -0.56), vec2(-0.30, 0.50));
          float asaD = quadSd(p, vec2(0.30, 0.50), vec2(0.40, -0.56), vec2(0.93, -0.12), vec2(0.72, 0.6));
          float asa = min(asaE, asaD);
          float aA = smoothstep(px, -px, asa) * smoothstep(-px, px, anel - 0.0) * 1.0;
          float aD = smoothstep(px, -px, anel);
          // Lit from the top left: the ring's facets white to pale lilac, the wings lavender, their lower half darker.
          vec3 cAsa = mix(vec3(0.66, 0.56, 0.92), vec3(0.44, 0.33, 0.76), smoothstep(0.2, -0.4, p.y));
          float faceta = step(0.0, p.x * 1.6 + p.y);
          vec3 cDia = mix(vec3(0.84, 0.78, 0.98), vec3(1.0, 0.98, 1.0), faceta);
          float brilha = 0.92 + 0.06 * sin(t * 11.0) + 0.25 * uCarga;
          emA = max(aA, aD) * uEmbA;
          emCor = (cAsa * aA * (1.0 - aD) + cDia * aD) * brilha;
          // Its glow: white close round the ring, purple further out.
          float sd = min(anel, asa + 0.05);
          luz += (vec3(0.95, 0.88, 1.0) * exp(-max(sd, 0.0) * 22.0) * 0.4 + ROXO * exp(-max(sd, 0.0) * 4.0) * 0.45) * uEmbA * (1.0 + uCarga);
          // Its light on him.
          float dl = length(d);
          luz += ROXO * m0 * exp(-dl / 2.4) * uEmbA * (0.25 + 0.6 * uCarga) * (0.4 + lum(vivo));
          // The burst: a white core swelling and dying, a ring racing out, sparks along rays.
          if (uEstouro >= 0.0) {
            float b = uEstouro;
            vec2 de = (uv - uEmb.xy) * vec2(uAspect, 1.0);
            float dd = length(de);
            float nucleo = exp(-dd / (0.03 + 0.3 * b)) * exp(-b * 2.2) * 2.6;
            float onda = exp(-pow((dd - b * 1.1) / 0.03, 2.0)) * exp(-b * 2.5);
            float raio = pow(hash(floor(atan(de.y, de.x) * 18.0)), 8.0) * smoothstep(b * 1.4, 0.0, dd) * exp(-b * 3.0);
            sobre += vec3(0.95, 0.85, 1.0) * nucleo + ROXO * onda * 1.6 + vec3(1.0, 0.7, 0.9) * raio * 1.2;
          }
        }
        // His eyes: a hot core, a halo, a flare across, and the lasers: beams out to each side, flickering.
        if (uOlho > 0.001) {
          vec2 a = vec2(uAspect, 1.0);
          float g = 0.0;
          float feixe = 0.0;
          for (int i = 0; i < 2; i++) {
            vec2 c = i == 0 ? uOlhoE : uOlhoD;
            vec2 dv = (uv - c) * a / uOlhoTam;
            float dl = length(dv);
            g += exp(-dl * dl * 2.5) * 1.4 + exp(-dl * 0.9) * 0.45 + exp(-abs(dv.y) * 7.0) * exp(-abs(dv.x) * 0.22) * 0.5;
            float lado = i == 0 ? -1.0 : 1.0;
            float ao = dv.x * lado * sign(uOlhoD.x - uOlhoE.x);
            float larg = 0.32 + 0.006 * max(ao, 0.0);
            feixe += step(0.0, ao) * exp(-pow(dv.y / larg, 2.0)) * exp(-max(ao, 0.0) / 70.0) * (0.7 + 0.3 * noise(vec2(ao * 0.4 - t * 30.0, float(i))));
          }
          col += uOlhoCor * g * uOlho;
          col += vec3(1.0) * smoothstep(1.0, 2.0, g) * uOlho * 0.6;
          col += (uOlhoCor * 1.4 + vec3(0.3)) * feixe * uLaser;
        }
        col += luz;
        col = mix(col, emCor, emA) + sobre;
        col = mix(col, vec3(1.0), uFlash);
        gl_FragColor = vec4(mix(vivo, col, uAmt), 1.0);
      }`,
  })
  const tela = m.quad(mat)

  // base: how far in as the dock's filter (0..1); lance: the power-up on the page's clock (t0, fim, batidas já dadas);
  // emb: the emblem's place (box x, y, half height), tilt and how lit, carried between frames.
  const st = { base: 0, amt: 0, lance: null, mao: false, emb: { x: 0.3, y: 0.6, s: 0.1, ang: 0, a: 0, ok: false } }
  const ROXO_OLHO = new THREE.Color(0.68, 0.32, 1)
  const BRANCO = new THREE.Color(1, 0.95, 1)
  const LARANJA = new THREE.Color(1, 0.55, 0.15)

  // The power-up now: its time (s, scaled to a 6 s moment).
  function lanceEm(now) {
    const L = st.lance
    if (!L || now >= L.fim) return null
    const D = (L.fim - L.t0) / 1000
    const f = Math.min(1, D / D0)
    return { t: (now - L.t0) / 1000 / f, f }
  }

  // The raised hand (its palm above his chin on the box), the highest one: where the emblem goes over it.
  function maoLevantada(rosto) {
    let melhor = null
    for (const h of m.lastHands || []) {
      if (!h || h.length < 21) continue
      const S = (i) => toScreen(h[i].x, h[i].y)
      const [x0, y0] = S(0)
      const [x9, y9] = S(9)
      const px = (x0 + x9) / 2
      const py = (y0 + y9) / 2
      if (rosto && py < rosto.chin + ACIMA * rosto.h) continue
      const dx = (x9 - x0) * A
      const dy = y9 - y0
      const len = Math.hypot(dx, dy)
      if (len < 0.02) continue
      if (!melhor || py > melhor.y) melhor = { x: px, y: py, len, ux: dx / len, uy: dy / len }
    }
    return melhor
  }

  function atualizar(now, dt) {
    const L = lanceEm(now)
    if (st.lance && !L) st.lance = null
    const alvo = m.deVisita ? 0 : 1
    st.base = alvo > st.base ? Math.min(alvo, st.base + dt / CHEGA) : Math.max(alvo, st.base - dt / 0.5)
    const b = suave(st.base)
    let amt = st.base > 0 ? 1 : 0
    let grade = CALMO.grade * b
    let escuro = CALMO.escuro * b
    let aura = CALMO.aura * suave((st.base - 0.3) / 0.7) * (0.85 + 0.15 * Math.sin(now / 380))
    let olho = CALMO.olho * suave((st.base - 0.5) / 0.5) * (0.8 + 0.2 * Math.sin(now / 420))
    let carga = 0
    let estouro = -1
    let raio = 0
    let flash = 0
    let laser = 0
    let embForcado = 0
    const cor = ROXO_OLHO.clone()
    if (L) {
      const t = L.t
      const dentro = entre(t, ...T.entra) * (1 - entre(t, ...T.sai))
      amt = Math.max(amt, dentro)
      const fim = 1 - entre(t, ...T.apaga)
      grade = Math.max(grade, 0.75 * dentro)
      escuro = Math.max(escuro, 0.5 * dentro)
      const da = t - T.acende
      if (da >= 0) {
        aura = Math.max(aura, (0.7 + 0.3 * Math.exp(-da * 4)) * fim)
        embForcado = suave(da / 0.25) * fim
        flash = Math.max(flash, 0.35 * Math.exp(-da * 10))
      } else aura = Math.max(aura, 0.25 * entre(t, 0.2, T.acende))
      // The eyes: lit, a white flare on the second hit, orange beams, then a hot purple.
      let o = 0.2 + 0.6 * entre(t, ...T.olhos)
      const dl = t - T.laser
      if (dl >= 0) {
        o = 1.1 + 0.9 * Math.exp(-dl * 4)
        if (dl < 0.3) cor.copy(BRANCO)
        else if (dl < 1.1) cor.copy(BRANCO).lerp(LARANJA, suave((dl - 0.3) / 0.25))
        else cor.copy(LARANJA).lerp(ROXO_OLHO, suave((dl - 1.1) / 0.5))
        laser = suave(dl / 0.08) * (1 - suave((dl - 0.9) / 0.35))
      }
      olho = Math.max(olho, o * fim)
      carga = entre(t, ...T.carga) * (t < T.estoura ? 1 : Math.exp(-(t - T.estoura) * 3)) * fim
      const de = t - T.estoura
      if (de >= 0) {
        estouro = de * L.f
        raio = suave(de / 0.15) * fim
        aura = Math.max(aura, (1.6 + 0.6 * Math.exp(-de * 3)) * fim)
        flash = Math.max(flash, 0.75 * Math.exp(-de * 7))
      }
      // The hits: the picture shaken once each.
      const B = st.lance.batidas
      for (const [k, tb, ms, px] of [[0, T.acende, 320, 8], [1, T.laser, 380, 10], [2, T.estoura, 650, 18]]) {
        if (!B[k] && t >= tb) {
          B[k] = true
          m.sacudir(ms, px, now)
        }
      }
    }
    st.amt = amt

    // His face and eyes.
    const lm = m.faceLm
    const visto = !!(m.headSeen && lm && lm.length >= 478)
    let rosto = null
    if (visto) {
      const S = (i) => toScreen(lm[i].x, lm[i].y)
      const [cx, cy] = S(1)
      const [, ty] = S(10)
      const [, by] = S(152)
      const [lx] = S(234)
      const [rx] = S(454)
      rosto = { x: cx, y: cy, chin: by, h: ty - by, w: Math.abs(rx - lx) }
      const [ex, ey] = S(468)
      const [dx, dy] = S(473)
      U.uOlhoE.value.set(ex, ey)
      U.uOlhoD.value.set(dx, dy)
      U.uOlhoTam.value = Math.max(0.006, Math.hypot((dx - ex) * A, dy - ey) * 0.2)
    } else olho = 0

    // The emblem: over a raised hand (lit by raising it), or, in the power-up, beside his head.
    const mao = amt > 0 ? maoLevantada(rosto) : null
    st.mao = !!mao
    const E = st.emb
    let alvoE = null
    if (mao) alvoE = { x: mao.x + (mao.ux * mao.len * EMB_SOBE) / A, y: mao.y + mao.uy * mao.len * EMB_SOBE, s: mao.len * EMB_TAM, ang: clamp(Math.atan2(mao.ux, mao.uy) * 0.5, -0.3, 0.3) }
    else if (embForcado > 0) {
      const r = rosto || { x: 0.6, y: 0.6, h: 0.3, w: 0.15 }
      const lado = r.x > 0.5 ? -1 : 1
      alvoE = { x: clamp(r.x + (lado * r.h * 1.55) / A, 0.15, 0.85), y: clamp(r.y + r.h * 0.2, 0.3, 0.8), s: r.h * 0.55, ang: 0 }
    }
    const querA = mao ? 1 : embForcado
    E.a = querA > E.a ? Math.min(querA, E.a + dt / ACENDE) : Math.max(querA, E.a - dt / APAGA)
    if (alvoE) {
      if (!E.ok) Object.assign(E, alvoE, { ok: true })
      const k = 1 - Math.exp(-dt * 14)
      E.x += (alvoE.x - E.x) * k
      E.y += (alvoE.y - E.y) * k
      E.s += (alvoE.s - E.s) * k
      E.ang += (alvoE.ang - E.ang) * k
    } else if (E.a <= 0) E.ok = false
    const bob = 0.05 * Math.sin(now / 330) * E.s
    U.uEmb.value.set(E.x, E.y + bob, E.s)
    U.uEmbAng.value = E.ang
    // A hand raised in the calm John charges the emblem a little too.
    U.uEmbA.value = E.a * amt
    U.uCarga.value = Math.max(carga, mao && !L ? 0.15 : 0)

    U.uAmt.value = amt
    U.uGrade.value = grade
    U.uEscuro.value = escuro
    U.uFlash.value = flash * amt
    U.uAura.value = aura * amt
    U.uRaio.value = raio
    U.uEstouro.value = estouro
    U.uOlho.value = olho * amt
    U.uOlhoCor.value.copy(cor)
    U.uLaser.value = visto ? laser * amt : 0
  }

  return {
    ligar() {
      if (m.deVisita && !st.lance) st.base = 0
    },
    desligar() {
      Object.assign(st, { base: 0, amt: 0, lance: null, mao: false })
      Object.assign(st.emb, { a: 0, ok: false })
      for (const k of ["uAmt", "uGrade", "uEscuro", "uFlash", "uAura", "uRaio", "uEmbA", "uCarga", "uOlho", "uLaser"]) U[k].value = 0
      U.uEstouro.value = -1
    },
    // The power-up (from a visit, with `ate`: the moment's end, Date.now()'s ms, and `desde` its start, so it keeps to
    // the sting's time when the page opens late): a moment with less than half a second left is left alone.
    acao(id, now, extra) {
      if (id !== "lance" || st.lance) return
      const resta = extra?.ate != null ? extra.ate - Date.now() : D0 * 1000
      if (!(resta >= 500)) return
      const ja = extra?.desde != null ? clamp(Date.now() - extra.desde, 0, 2000) : 0
      st.lance = { t0: now - ja, fim: now + resta, batidas: [false, false, false] }
    },
    // His face for the eyes, his hands for the emblem, the body mask for the aura and the lightning.
    quer: () => ({ rosto: true, maos: true, corpo: true }),
    atualizar,
    desenhar(fase, R) {
      if (fase !== "atras" || st.amt <= 0.003) return
      R.renderer.render(tela, R.ortho)
    },
    ocupado: () => !!st.lance && performance.now() < st.lance.fim,
    hud: () => `john de verdade ${st.amt.toFixed(2)} · mão ${st.mao ? "levantada" : "não"} · emblema ${st.emb.a.toFixed(2)}${st.lance ? ` · lance até ${((st.lance.fim - performance.now()) / 1000).toFixed(1)} s` : ""}`,
    estado: { johnDeVerdade: st },
  }
}
