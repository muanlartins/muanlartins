// John Rocket League: Luan's alter ego (the name Exponja gave him; the art and its video posted by john_rocket_league in
// the Discord server, 2026-11-26: Luan shirtless and huge, curls, mustache and round glasses, holding up a white
// Champion emblem burning in purple fire). Luan, 2026-11-26: "uma versão sayajin do john rocket league", the Lance
// ruim's moment, and on the Filtros dock's list to stay on.
//
// Since 2026-12-03 it's Luan himself becoming John on his own camera (Luan: "o John Rocket League de verdade"; until
// then his face went onto the art's still, which he called a crutch until this one was ready): his own picture, moving
// as he moves, in the art's purple light, with John's body on his, a purple aura of flames climbing round him, his
// eyes glowing behind his glasses, the Champion emblem burning over his raised hand and purple lightning over him.
//
// The body is a still (corpo.webp, its cut-out in corpo-mascara.png and where it sat in corpo.json, by
// scripts/john_corpo.py): a frame of his camera, his head covered, made huge and shirtless by an image model with
// John's torso as the reference. It's placed by his shoulders (the body tracker's, every frame): the frame's onto
// his, so it's as much bigger than him as it was there, turning and moving with him, breathing a little; his live
// face is kept over it (the face's oval) and his head and neck show through where the frame's head was.
//
// The emblem is drawn here, not cut from the art (the art's fire runs into it): the diamond ring and its two wings,
// white and lavender, lit from inside, in flames rising round it, embers flying off. It floats over the hand he
// raises (the hand tracker's: a hand above his chin), upright, bobbing; during the power-up without a raised hand it
// floats beside his head, where the art has it. Its light falls on him.
//
// As the Filtros dock's filter, he's a calm John: the body, a light purple, a low aura, his eyes faintly lit; raising
// a hand lights the emblem over it (lowering it puts it out). L (or a visit's lance) plays the power-up on top.
//
// The power-up (F2, the Efeitos dock's visit { filtro: "john", acao: "lance", ate, desde } as the Lance ruim, 6 s on
// sons/john.wav, the art's video's own sound from 0.9 s, its hits at 1.15, 2.6 and 4.2 s): the purple comes in and
// the background darkens; the first hit pumps John's body onto his and lights the emblem and the aura; his eyes catch
// fire, then flare white on the second hit, beams of orange shooting out of them like lasers, while the emblem's fire
// grows; on the third it bursts in a white flash and a ring, lightning runs over him and the aura burns high; then it
// all dies down, his plain picture again by `ate`. A shorter moment runs it all sooner. As the dock's filter, a lance
// plays the power-up over the John he already is.

export const filtros = [{ id: "john", nome: "John Rocket League", jogo: "Efeitos", rosto: "filtros/john/rosto.webp", teclas: { l: "lance" } }]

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
  // The body: how long the pump takes on the first hit (s) and how far it swells from (its size then), its breath
  // (of its height, s a breath), how far it may turn with his shoulders (rad), how fast it follows them (/s).
  const BOMBA = 0.35
  const BOMBA_DE = 0.86
  const FOLEGO = 0.006
  const RESPIRA = 4.2
  const GIRO = 0.35
  const SEGUE = 18
  // The body still's mask has this many more texels across the box than the body mask (log2), for its blurred levels.
  const LOD_CORPO = 2.7
  // The still's brightness against his face's (it came out lighter than the frame it was made from).
  const TOM = 0.85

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
    // John's body: the still and its cut-out, its box on the frame (x, y from the top, w, h), the frame's aspect, how
    // much of it, and where it goes: the box point that gets the frame point (both x in aspects, y up), frame
    // units per box unit across and up (the breath), its turn.
    uCorpo: { value: null },
    uCorpoM: { value: null },
    uCaixa: { value: new THREE.Vector4(0, 0, 1, 1) },
    uFA: { value: 16 / 9 },
    uCorpoA: { value: 0 },
    uCorpoC: { value: new V(0.5 * A, 0.2) },
    uCorpoO: { value: new V(0.5 * A, 0.2) },
    uCorpoS: { value: new V(1, 1) },
    uCorpoAng: { value: 0 },
    // Where his skin is sampled now (box, y up; 1 while his face is seen), and its colour on the frame.
    uPeleP: { value: [new V(), new V(), new V()] },
    uPeleOk: { value: 0 },
    uPeleRef: { value: new THREE.Vector3(0.32, 0.22, 0.28) },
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
      uniform sampler2D uCorpo, uCorpoM;
      uniform vec4 uCaixa;
      uniform vec2 uCorpoC, uCorpoO, uCorpoS;
      uniform float uFA, uCorpoA, uCorpoAng, uPeleOk;
      uniform vec2 uPeleP[3];
      uniform vec3 uPeleRef;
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
      // A box point on John's body still (its texture's uv; outside 0..1, off it).
      vec2 noCorpo(vec2 uv) {
        vec2 d = vec2(uv.x * uAspect, uv.y) - uCorpoC;
        float c = cos(uCorpoAng), s = sin(uCorpoAng);
        vec2 f = uCorpoO + vec2(c * d.x + s * d.y, -s * d.x + c * d.y) * uCorpoS;
        vec2 cx = (vec2(f.x / uFA, 1.0 - f.y) - uCaixa.xy) / uCaixa.zw;
        return vec2(cx.x, 1.0 - cx.y);
      }
      // (Past the still's bottom edge, which was the frame's, its last row goes on down: his live picture may reach
      // further down than the frame did.)
      float corpoEm(vec2 uv, float lod) {
        vec2 c = noCorpo(uv);
        float dentro = step(0.0, c.x) * step(c.x, 1.0) * step(c.y, 1.0);
        return textureLod(uCorpoM, c, lod).r * dentro * uCorpoA;
      }
      // His skin now against the frame's (its colour at his cheeks and under his lip), so the still's light follows the
      // camera's: brightness fully, colour halfway.
      vec3 pele() {
        vec3 s = vec3(0.0);
        for (int i = 0; i < 3; i++)
          for (int j = 0; j < 4; j++) {
            float a = float(j) * 1.5708 + 0.785;
            s += texture2D(uCam, camUv(uPeleP[i] + vec2(cos(a) / uAspect, sin(a)) * 0.006)).rgb;
          }
        s /= 12.0;
        vec3 r = s / max(uPeleRef, vec3(0.02));
        float l = lum(s) / max(lum(uPeleRef), 0.02);
        return clamp(mix(vec3(l), r, 0.5), vec3(0.5), vec3(1.6));
      }
      void main() {
        vec2 uv = vUv;
        float t = uTime;
        vec3 cru = cam(uv);
        vec3 vivo = cru;
        // Him on the body mask: sharp, and spread wide below each point so the aura climbs above him.
        float m0 = smoothstep(0.3, 0.7, maskAt(uv, 0.5));
        vec2 bal = vec2(noise(vec2(uv.y * 7.0 - t * 1.3, t * 0.7)) - 0.5, 0.0) * 0.03 * uAura;
        vec2 acima = uv + bal - vec2(0.0, 0.05 + 0.04 * uAura);
        float subindo = maskAt(acima, 3.2);
        float perto = maskAt(uv, 2.2);
        // John's body over his, but for his face (its oval, a little wider, down past the chin).
        if (uCorpoA > 0.001) {
          vec2 df = (uv - uFace.xy) * vec2(uAspect, 1.0);
          df = vec2(dot(df, vec2(uFaceUp.y, -uFaceUp.x)), dot(df, uFaceUp));
          float rosto = smoothstep(1.08, 0.92, length(df / vec2(uFace.z * 1.12, uFace.w * (df.y < 0.0 ? 1.06 : 1.3))));
          float a = corpoEm(uv, 0.0) * (1.0 - rosto);
          // (The still came out lit brighter than his face on the frame, so a little darker always.)
          vec3 luz = (uPeleOk > 0.5 ? pele() : vec3(1.0)) * ${TOM.toFixed(2)};
          vivo = mix(vivo, texture2D(uCorpo, noCorpo(uv)).rgb * luz, a);
          m0 = max(m0, a);
          perto = max(perto, corpoEm(uv, 2.2 + ${LOD_CORPO.toFixed(1)}));
          subindo = max(subindo, corpoEm(acima, 3.2 + ${LOD_CORPO.toFixed(1)}));
        }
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
        gl_FragColor = vec4(mix(cru, col, uAmt), 1.0);
      }`,
  })
  const tela = m.quad(mat)

  // The body still, and his real shoulders and face on its frame (x in the frame's aspects, y up).
  let corpo = null
  try {
    const carrega = (nome) => new THREE.TextureLoader().loadAsync(new URL(nome, import.meta.url).href)
    const [dados, tex, masc] = await Promise.all([fetch(new URL("./corpo.json", import.meta.url)).then((r) => r.json()), carrega("./corpo.webp"), carrega("./corpo-mascara.png")])
    for (const t of [tex, masc]) {
      t.colorSpace = THREE.NoColorSpace
      t.minFilter = THREE.LinearMipmapLinearFilter
      t.generateMipmaps = true
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
    }
    U.uCorpo.value = tex
    U.uCorpoM.value = masc
    if (dados.rosto.pele) U.uPeleRef.value.set(...dados.rosto.pele)
    U.uCaixa.value.set(...dados.caixa)
    const FA = dados.aspecto
    U.uFA.value = FA
    const F = ([x, y]) => new V(x * FA, 1 - y)
    const [l, r] = dados.ombros.map(F)
    corpo = { l, r, meio: l.clone().add(r).multiplyScalar(0.5), vao: l.clone().sub(r), rosto: F(dados.rosto.c), rostoW: dados.rosto.w * FA, pos: null, temPele: !!dados.rosto.pele }
  } catch (e) {
    m.fail?.("john", e)
  }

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
    // John's body: as the dock's filter it comes in with the rest; the power-up's first hit pumps it on (swelling from
    // smaller), or flexes the one he has.
    let corpoA = suave((st.base - 0.15) / 0.5)
    let bomba = 1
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
        bomba = (corpoA > 0.5 ? 0.95 : BOMBA_DE) + (1 - (corpoA > 0.5 ? 0.95 : BOMBA_DE)) * m.easeOutBack(clamp(da / BOMBA, 0, 1))
        corpoA = Math.max(corpoA, suave(da / 0.12) * fim)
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
      // His skin's points, as the frame's were sampled (john_corpo.py's PELE).
      ;[50, 280, 18].forEach((i, k) => U.uPeleP.value[k].set(...S(i)))
      U.uPeleOk.value = corpo?.temPele ? 1 : 0
      const [ex, ey] = S(468)
      const [dx, dy] = S(473)
      U.uOlhoE.value.set(ex, ey)
      U.uOlhoD.value.set(dx, dy)
      U.uOlhoTam.value = Math.max(0.006, Math.hypot((dx - ex) * A, dy - ey) * 0.2)
    } else {
      olho = 0
      U.uPeleOk.value = 0
    }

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

    // Where the body goes: the frame's shoulders onto his (or, while they're lost, the frame's face onto his), eased.
    if (corpo) {
      let alvo = null
      if (m.pose?.seen) {
        const Lv = new V(m.pose.left.x * A, m.pose.left.y)
        const Rv = new V(m.pose.right.x * A, m.pose.right.y)
        const v = Lv.clone().sub(Rv)
        const ang = Math.atan2(v.y, v.x) - Math.atan2(corpo.vao.y, corpo.vao.x)
        alvo = { c: Lv.add(Rv).multiplyScalar(0.5), o: corpo.meio, s: v.length() / corpo.vao.length(), ang: clamp(Math.atan2(Math.sin(ang), Math.cos(ang)), -GIRO, GIRO) }
      } else if (rosto) alvo = { c: new V(rosto.x * A, rosto.y), o: corpo.rosto, s: (rosto.w * A) / corpo.rostoW, ang: 0 }
      if (alvo) {
        const P = corpo.pos
        if (!P) corpo.pos = { c: alvo.c.clone(), o: alvo.o.clone(), s: alvo.s, ang: alvo.ang }
        else {
          const k = 1 - Math.exp(-dt * SEGUE)
          P.c.lerp(alvo.c, k)
          P.o.lerp(alvo.o, k)
          P.s += (alvo.s - P.s) * k
          P.ang += (alvo.ang - P.ang) * k
        }
      }
      const P = corpo.pos
      if (P) {
        const sx = P.s * bomba
        const sy = sx * (1 + FOLEGO * Math.sin((now / 1000 / RESPIRA) * Math.PI * 2))
        U.uCorpoC.value.copy(P.c)
        U.uCorpoO.value.copy(P.o)
        U.uCorpoS.value.set(1 / sx, 1 / sy)
        U.uCorpoAng.value = P.ang
      } else corpoA = 0
    } else corpoA = 0
    U.uCorpoA.value = corpoA * (amt > 0 ? 1 : 0)
    st.corpo = U.uCorpoA.value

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
      if (corpo) corpo.pos = null
      U.uCorpoA.value = 0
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
    // His face for the eyes and the body's place, his hands for the emblem, his shoulders for the body, the body
    // mask for the aura and the lightning.
    quer: () => ({ rosto: true, maos: true, ombros: "sempre", corpo: true }),
    atualizar,
    desenhar(fase, R) {
      if (fase !== "atras" || st.amt <= 0.003) return
      R.renderer.render(tela, R.ortho)
    },
    ocupado: () => !!st.lance && performance.now() < st.lance.fim,
    hud: () => `john ${st.amt.toFixed(2)} · corpo ${corpo ? (st.corpo ?? 0).toFixed(2) : "não"}${corpo?.pos ? "" : " (sem ombros)"} · mão ${st.mao ? "levantada" : "não"} · emblema ${st.emb.a.toFixed(2)}${st.lance ? ` · lance até ${((st.lance.fim - performance.now()) / 1000).toFixed(1)} s` : ""}`,
    estado: { john: st },
  }
}
