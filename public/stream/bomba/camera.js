// The Bomba on his camera (see tempo.js), over whatever filter is on, or none. Remade on 2027-01-02: Luan found the first
// one, drawn flat over him, badly made. Here it happens in the camera's own space:
//
//   - the bomb (midia/bomba.glb, modelled and baked by scripts/bomba/bomba.py) falls nose first onto his head, knocks it
//     down, tips over and stays there, balanced: it rocks with his head (leaning rolls it, a quick move throws it), its
//     counter going 03, 02, 01, 00… and nothing, until the second click (bigger on him while his camera is small);
//   - the explosion (midia/cogumelo.bin) rises on the horizon behind him, a little to one side of his head; he's cut out
//     of his background and lit by it, dark against the glare with a burning edge;
//   - once the dust (tela.js) opens: his own hair blown up (the camera's picture of it drawn out into strands), ash on
//     him that follows his face, clean where his glasses were, smoke off his hair and out of his ears, and out of his
//     mouth whenever he opens it.
//
// Its layers, in the page's order: atras (behind him: the horizon, the hair), sobre (on him: the light, the ash), livre
// (over everything: the bomb, the smoke). They follow his face by the page's landmarks; without a face they keep the last
// place, or the middle of the box.
//
//   criarBombaNaCamera({ THREE, GLTFLoader, MeshoptDecoder, RoomEnvironment, renderer, uniforms, GLSL_COMMON, VERT, quad, toScreen, sacudir, deslocar })
//     preparar(pronto)   the camera opened, his face found and everything drawn once, then pronto() (the dock waits)
//     tocar({ id, desde, explode, caixa }), parar()   again with `explode` on the second click
//     quer()        { camera, mascara, rosto }: what it needs of the page now
//     visivel       something of it shows (the page must draw the camera under it)
//     atualizar(faceLm, now, recorte)   once a frame (recorte: he's cut out, in a scene's room)
//     atras(renderer, ortho), sobre(renderer, ortho), livre(renderer, ortho)
import { T, relogio, suave, acaso } from "./tempo.js"
import { filme } from "./quadros.js"
import { baforada, carregarFumaca } from "./arte.js"

const L = 960 // the layers' own pixels (y down for the landmarks, up for three.js)
const A = 540
const midia = (n) => new URL(`midia/${n}`, import.meta.url).href

export function criarBombaNaCamera({ THREE, GLTFLoader, MeshoptDecoder, RoomEnvironment, renderer, uniforms, GLSL_COMMON, VERT, quad, toScreen, sacudir, deslocar }) {
  let pedido = null
  let preparo = null // { pronto, ate }
  let pequena = false // his camera is small on the screen, and shows only its middle
  let t = -1
  let visivel = false
  let recortado = false
  let ultimo = 0
  // where his face is: the middle of the eyes, half width, half height, its turn; the eyes, the ears, the mouth
  const rosto = { x: L / 2, y: A * 0.42, w: 84, h: 116, a: 0, vx: 0, olhos: [[L / 2 - 36, A * 0.42], [L / 2 + 36, A * 0.42]], orelhas: [[L / 2 - 84, A * 0.44], [L / 2 + 84, A * 0.44]], boca: [L / 2, A * 0.58], aberta: 0 }

  function medirRosto(lm, dt) {
    if (!lm) return
    const P = (i) => {
      const [x, y] = toScreen(lm[i].x, lm[i].y)
      return [x * L, (1 - y) * A]
    }
    const meio = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const olhos = [meio(P(33), P(133)), meio(P(362), P(263))].sort((a, b) => a[0] - b[0])
    const topo = P(10)
    const queixo = P(152)
    const orelhas = [P(234), P(454)].sort((a, b) => a[0] - b[0])
    const c = meio(...olhos)
    const [cima, baixo] = [P(13), P(14)]
    const h = Math.hypot(topo[0] - queixo[0], topo[1] - queixo[1]) / 2
    rosto.vx += ((dt > 0 ? (c[0] - rosto.x) / dt : 0) - rosto.vx) * 0.35
    Object.assign(rosto, { x: c[0], y: c[1], w: Math.hypot(orelhas[0][0] - orelhas[1][0], orelhas[0][1] - orelhas[1][1]) / 2, h, olhos, orelhas, boca: meio(cima, baixo), aberta: Math.hypot(cima[0] - baixo[0], cima[1] - baixo[1]) / h })
    rosto.a = -Math.atan2(queixo[0] - topo[0], queixo[1] - topo[1])
  }
  // A place in his face's halves (0, 0 between the eyes, y down), on the box.
  const noRosto = (x, y) => {
    const X = x * rosto.w
    const Y = y * rosto.h
    return [rosto.x + X * Math.cos(rosto.a) - Y * Math.sin(rosto.a), rosto.y + X * Math.sin(rosto.a) + Y * Math.cos(rosto.a)]
  }

  // ---------- What's made on the first bomb ----------
  const cogumelo = filme("midia/cogumelo.bin")
  let pecas = null
  function fazer() {
    const textura = () => {
      const x = new THREE.Texture()
      x.colorSpace = THREE.NoColorSpace
      x.generateMipmaps = false
      x.minFilter = x.magFilter = THREE.LinearFilter
      x.flipY = false
      x.premultiplyAlpha = false
      return x
    }
    const proprios = {
      uT: { value: 0 },
      uRosto: { value: new THREE.Vector4(0.5, 0.58, 0.09, 0.21) }, // centre, half width, half height, in the box's heights
      uGiro: { value: new THREE.Vector2(0, 1) }, // his head's up
      uFilmeA: { value: textura() },
      uFilmeB: { value: textura() },
      uFilmeK: { value: 0 },
      uFilmeOk: { value: 0 },
      uOnde: { value: new THREE.Vector4(0.7, 0.5, 1, 1) }, // the film's middle and size in the box
      uFogo: { value: 0 }, // the explosion's light
      uCeu: { value: 0 }, // how much of his background is the horizon
      uClarao: { value: 0 },
      uCabelo: { value: 0 },
      uCinza: { value: 0 },
      uCai: { value: 0 },
      uCaixa: { value: 0 }, // 1: in a scene's room, the horizon fades at the box's edges
    }
    const u = { ...uniforms, ...proprios }
    const COMUM = /* glsl */ `
      ${GLSL_COMMON}
      uniform sampler2D uPlate; uniform vec3 uPlateFix; uniform float uPlateOk, uMascaraOk; uniform vec2 uMaskShift;
      uniform float uT, uFogo, uCeu, uClarao, uCabelo, uCinza, uCai, uCaixa; uniform vec4 uRosto; uniform vec2 uGiro;
      float azul(vec3 c) { return c.b - max(c.r, c.g); }
      // (the page's noise is a lattice's, its squares showing on something as wide as a shirt: this one is a gradient's,
      // each octave turned)
      vec2 grad(vec2 i) { vec3 p = fract(vec3(i.xyx) * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.xx + p.yz) * p.zy) * 2.0 - 1.0; }
      float gn(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
        return mix(mix(dot(grad(i), f), dot(grad(i + vec2(1, 0)), f - vec2(1, 0)), u.x), mix(dot(grad(i + vec2(0, 1)), f - vec2(0, 1)), dot(grad(i + 1.0), f - 1.0), u.x), u.y);
      }
      float nuvem(vec2 p) { float s = 0.0, a = 0.62; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 5; i++) { s += a * gn(p); p = m * p + 7.3; a *= 0.52; } return 0.5 + s * 0.85; }
      // How much of a pixel is him (filtros.html's recorte: the blue behind him keyed, near his mask)
      float eleEm(vec2 uv) {
        vec2 v = camUv(uv), px = vec2(1.0 / 1280.0, 1.0 / 720.0);
        vec3 cam = texture2D(uCam, v).rgb;
        float az = azul(cam) * 0.5 + 0.125 * (azul(texture2D(uCam, v + vec2(px.x, 0.0)).rgb) + azul(texture2D(uCam, v - vec2(px.x, 0.0)).rgb)
          + azul(texture2D(uCam, v + vec2(0.0, px.y)).rgb) + azul(texture2D(uCam, v - vec2(0.0, px.y)).rgb));
        float ele = 1.0 - smoothstep(0.05, 0.15, az);
        float fundo = (1.0 - smoothstep(0.08, 0.2, distance(cam, texture2D(uPlate, v).rgb + uPlateFix))) * uPlateOk;
        float mascara = max(maskAt(uv, 1.0), maskAt(uv - uMaskShift, 1.0));
        float chave = max(ele * (1.0 - fundo), smoothstep(0.75, 0.95, mascara) * (1.0 - fundo)) * smoothstep(0.015, 0.1, maskAt(uv, 4.0));
        // (without the channel's blue behind him, the mask alone)
        return mix(smoothstep(0.35, 0.65, mascara), chave, uPlateOk);
      }
      // his own colours, without the blue his background leaves on his edges
      vec3 semAzul(vec3 c) { c.b -= max(0.0, c.b - max(c.r, c.g) - 0.02); return c; }
      // a point in his face's halves (x right, y up)
      vec2 naCara(vec2 uv) { vec2 d = (uv - uRosto.xy) * vec2(uAspect, 1.0); return vec2(dot(d, vec2(uGiro.y, -uGiro.x)) / uRosto.z, dot(d, uGiro) / uRosto.w); }
      vec2 daCara(vec2 q) { vec2 d = q * uRosto.zw; return uRosto.xy + (vec2(uGiro.y, -uGiro.x) * d.x + uGiro * d.y) / vec2(uAspect, 1.0); }
    `
    const camada = (fragmentShader, extra = {}) => quad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, fragmentShader: COMUM + fragmentShader, ...extra }))

    // The horizon behind him: a sky lit from where the fire is, the ground, the cloud, the shock ring going out.
    const horizonte = camada(/* glsl */ `
      uniform sampler2D uFilmeA, uFilmeB; uniform float uFilmeK, uFilmeOk; uniform vec4 uOnde;
      void main() {
        float fora = (1.0 - eleEm(vUv)) * uCeu;
        if (fora < 0.004) discard;
        float chao = uOnde.y - uOnde.w * 0.285;
        vec2 f = vec2(uOnde.x, uOnde.y + uOnde.w * 0.1);
        vec2 d = (vUv - f) * vec2(uAspect, 1.0);
        float perto = exp(-dot(d, d) * mix(1.4, 3.2, 1.0 - uFogo));
        float alt = clamp((vUv.y - chao) / (1.0 - chao), 0.0, 1.0);
        vec3 ceu = mix(vec3(0.36, 0.13, 0.10), vec3(0.055, 0.035, 0.10), pow(alt, 0.65));
        ceu += vec3(1.0, 0.42, 0.10) * perto * (0.16 + 0.85 * uFogo) + vec3(0.55, 0.16, 0.05) * exp(-alt * 5.0) * (0.25 + 0.55 * uFogo);
        // thin clouds, blown outwards, lit from below
        float nuvens = nuvem(vec2(vUv.x * 3.2 - (vUv.x - f.x) * uT * 0.25, vUv.y * 9.0 + 2.0));
        ceu += vec3(0.5, 0.17, 0.06) * smoothstep(0.45, 0.85, nuvens) * alt * (0.25 + uFogo) * 0.55;
        // the ground: far, flat, catching the light
        float fundo = clamp((chao - vUv.y) / max(chao, 0.01), 0.0, 1.0);
        float pedras = nuvem(vec2((vUv.x - f.x) * 14.0 / (0.15 + fundo), 3.0 / (0.06 + fundo)));
        vec3 terra = vec3(0.10, 0.045, 0.035) * (0.5 + pedras) + vec3(1.0, 0.36, 0.08) * exp(-d.x * d.x * 5.0) * (0.10 + 0.5 * uFogo) * (0.35 + pedras) * exp(-fundo * 2.5);
        vec3 col = mix(ceu, terra, smoothstep(0.0, 0.006, chao - vUv.y));
        // the shock ring over the sky
        float rs = uT * 0.62, anel = length((vUv - f) * vec2(uAspect, 1.0)) - rs;
        col += vec3(1.0, 0.8, 0.6) * exp(-anel * anel * 900.0) * 0.32 * exp(-uT * 1.5);
        vec2 q = (vUv - uOnde.xy) / uOnde.zw + 0.5;
        if (uFilmeOk > 0.0 && q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
          q.y = 1.0 - q.y;
          vec4 a = texture2D(uFilmeA, q), b = texture2D(uFilmeB, q);
          vec4 c = mix(a, b, uFilmeK);
          col = col * (1.0 - c.a) + c.rgb;
        }
        float borda = mix(1.0, smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x) * smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.8, vUv.y), uCaixa);
        float k = fora * borda;
        gl_FragColor = vec4(col * k, k);
      }`)

    // Its light on him: he goes dark against it, warm on its side, his edge towards it burning. Two passes over whatever
    // the camera shows (a filter's robe too): one multiplies, one adds.
    const LUZ = /* glsl */ `
      uniform vec4 uOnde;
      void main() {
        float ele = eleEm(vUv) * uCeu;
        if (ele < 0.01) discard;
        vec2 f = vec2(uOnde.x, uOnde.y + uOnde.w * 0.12), v = (f - vUv) * vec2(uAspect, 1.0);
    `
    const tom = camada(LUZ + /* glsl */ `
        float lado = clamp(0.5 + dot(vUv - uRosto.xy, normalize(v)) * 2.2, 0.0, 1.0);
        gl_FragColor = vec4(mix(vec3(1.0), mix(vec3(0.66, 0.53, 0.54), vec3(1.0, 0.78, 0.60), lado * (0.35 + 0.65 * uFogo)), ele), 1.0);
      }`, { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })
    const brilho = camada(LUZ + /* glsl */ `
        vec3 cam = semAzul(texture2D(uCam, camUv(vUv)).rgb);
        vec2 para = normalize(v) / vec2(uAspect, 1.0);
        float l = lum(cam), longe = 1.0 / (1.0 + dot(v, v) * 1.2);
        // the burning edge: him here, and not a little further towards the fire
        float fina = 1.0 - eleEm(vUv + para * 0.0075), larga = 1.0 - maskAt(vUv + para * 0.035, 2.0);
        float vira = 1.0 - smoothstep(0.25, 1.0, maskAt(vUv + para * 0.10, 3.4));
        vec3 fogo = mix(vec3(1.0, 0.34, 0.08), vec3(1.0, 0.74, 0.42), uFogo);
        vec3 col = fogo * (cam * 1.9 + 0.05) * (vira * 0.75 + larga * 0.55) * (0.30 + uFogo) * longe + fogo * fina * (0.35 + 0.75 * uFogo) * (0.5 + l);
        gl_FragColor = vec4(min(col, 1.0) * ele, 0.0);
      }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })

    // His hair on end: from his head's outline out, strands made of the camera's own picture of his hair, drawn out.
    // (how far out his hair goes at each angle, measured first into a strip of 96: read by every pixel of every strand)
    const LEQUE = 1.3
    const contorno = camada(/* glsl */ `
      void main() {
        float ang = (vUv.x * 2.0 - 1.0) * ${LEQUE.toFixed(2)};
        vec2 dir = vec2(sin(ang), cos(ang)) * vec2(uRosto.w / uRosto.z, 1.0);
        // (from inside out, and no further than his hair goes: the channel's name behind him isn't hair)
        float r = 1.0;
        for (int i = 0; i < 24; i++) { if (eleEm(daCara(dir * (r + 0.04))) < 0.5) break; r += 0.04; }
        gl_FragColor = vec4(min(r, 1.9) * 0.5, 0.0, 0.0, 1.0);
      }`, { transparent: false, blending: THREE.NoBlending })
    const tira = new THREE.WebGLRenderTarget(96, 1, { depthBuffer: false, type: THREE.HalfFloatType })
    u.uTira = { value: tira.texture }
    const cabelo = camada(/* glsl */ `
      uniform sampler2D uTira;
      float raioDe(float ang) { float x = ang / ${LEQUE.toFixed(2)} * 0.5 + 0.5; return 2.0 * min(min(texture2D(uTira, vec2(x - 0.02, 0.5)).r, texture2D(uTira, vec2(x + 0.02, 0.5)).r), texture2D(uTira, vec2(x, 0.5)).r); }
      void main() {
        vec2 q = naCara(vUv); q.x *= uRosto.z / uRosto.w; // in half heights, both ways
        float r = length(q), ang = atan(q.x, q.y);
        if (abs(ang) > 1.55 || r < 0.8 || r > 3.4) discard;
        vec4 col = vec4(0.0);
        float dentro = eleEm(vUv);
        for (int c = 0; c < 6; c++) {
          float fc = float(c), passo = 0.105 - fc * 0.009, base = floor(ang / passo + fc * 0.37);
          for (int j = -3; j <= 3; j++) {
            float id = base + float(j), h = hash(id * 3.7 + fc * 41.0), h2 = hash(id * 9.1 + fc * 17.0 + 5.0), h3 = hash(id * 5.3 + fc * 29.0 + 2.0);
            float a0 = (id + 0.5 - fc * 0.37 + (h3 - 0.5) * 0.8) * passo;
            if (abs(a0) > 1.16) continue;
            float ro = raioDe(a0) - 0.07;
            // tufts: neighbours reach about as far, one now and then much further
            float tufo = 0.5 + 0.5 * sin(a0 * 11.0 + fc * 1.3 + 2.0 * sin(a0 * 5.0));
            float comp = (0.26 + 0.34 * tufo + 0.26 * h + 0.34 * step(0.88, h2) * h3) * uCabelo * mix(0.5, 1.0, smoothstep(1.2, 0.5, abs(a0)));
            float s = (r - ro) / max(comp, 0.001);
            if (s < 0.0 || s > 1.0) continue;
            // each its own way: a lean, the kink his hair has, a quiver
            float cx = a0 + (h - 0.5) * 0.20 * s + (h2 - 0.5) * 0.16 * s * s + 0.020 * sin(s * (5.0 + 5.0 * h3) + h * 6.3) * s + 0.010 * s * sin(uTime * (6.0 + 5.0 * h) + id);
            float meia = (0.046 + 0.026 * h3) * pow(1.0 - s, 0.72) * mix(1.5, 0.75, min(1.0, s * 1.8)) / max(r * 0.62, 0.6);
            float d = (ang - cx) / max(meia, 0.0005);
            float fio = fwidth(ang) / max(meia, 0.0005);
            float k = 1.0 - smoothstep(1.0 - fio, 1.0 + fio * 0.6, abs(d));
            if (k <= 0.0 || fio > 6.0) continue;
            // its colour: his hair just inside the outline there, and round like a lock, lit from above
            float ri = ro - 0.04 - 0.20 * s * (0.5 + 0.5 * h2);
            vec3 cam = semAzul(texture2D(uCam, camUv(daCara(vec2(sin(a0 + d * 0.02), cos(a0 + d * 0.02)) * vec2(uRosto.w / uRosto.z, 1.0) * ri))).rgb);
            cam = mix(cam, vec3(0.075, 0.06, 0.058), 0.45);
            cam *= min(1.0, 0.13 / max(lum(cam), 0.001)); // (the head turned, it may be his forehead there)
            float brilho = 0.60 + 0.16 * fc * 0.6 + 0.9 * exp(-pow((d + 0.35) * 2.2, 2.0)) * (1.0 - s * 0.6) + 0.35 * (hash(floor(d * 3.0) + id) - 0.5);
            vec3 cc = cam * brilho + vec3(0.012);
            // singed tips, grey with ash, some still glowing for a while
            cc = mix(cc, vec3(0.42, 0.40, 0.395), smoothstep(0.35, 1.0, s) * (0.25 + 0.4 * h) * uCinza);
            float brasa = smoothstep(0.72, 0.95, s) * step(0.72, h3) * (1.0 - smoothstep(0.5, 3.0, uT - 3.7 - h * 1.8));
            cc = mix(cc, vec3(1.0, 0.36, 0.06) * (1.0 + 0.3 * sin(uTime * 9.0 + id)), brasa);
            col = vec4(cc * k, k) + col * (1.0 - k);
          }
        }
        col *= 1.0 - smoothstep(0.55, 0.95, dentro);
        if (col.a < 0.004) discard;
        gl_FragColor = col;
      }`)

    // The ash on him: a dusting that keeps his picture's light and shade under it, worn in streaks, thicker on top of
    // things, smudged in a few places, clean round the eyes where his glasses were; at the end it slides off.
    const cinza = camada(/* glsl */ `
      void main() {
        float ele = eleEm(vUv);
        if (ele < 0.01) discard;
        vec2 q = naCara(vUv);
        vec3 cam = semAzul(texture2D(uCam, camUv(vUv)).rgb);
        float l = lum(cam);
        float n1 = nuvem(q * 1.1 + 3.0), n2 = nuvem(q * 3.4 + 11.0), n3 = nuvem(q * 17.0 + 5.0), n4 = gn(q * 60.0);
        float risco = nuvem(vec2(q.x * 6.0 + q.y * 0.9, q.y * 0.8) + 20.0);
        float cara = smoothstep(1.35, 1.0, length(q * vec2(0.95, 0.82) + vec2(0.0, 0.28)));
        float po = 0.60 + 1.1 * (n1 - 0.5) + 0.8 * (n2 - 0.5) + 0.55 * (n3 - 0.5) + 0.12 * n4 - 0.30 * smoothstep(0.56, 0.72, risco);
        // dust settles on what faces up: brighter places catch more
        po += 0.16 * smoothstep(0.35, 0.75, l);
        // two clean circles where the glasses kept it off, with the dust piled at their rim
        vec2 o = vec2(abs(q.x) - 0.43, q.y * uRosto.w / uRosto.z + 0.04);
        float oculos = length(o * vec2(1.0, 0.98)) + 0.03 * (n2 - 0.5);
        float limpo = smoothstep(0.41, 0.36, oculos);
        po += 0.38 * smoothstep(0.11, 0.0, abs(oculos - 0.455)) * cara;
        // the mouth rubbed clean
        float boca = smoothstep(0.30, 0.16, length((q - vec2(0.0, -0.80)) * vec2(0.8, 1.5)) + 0.1 * (n2 - 0.5));
        float k = clamp(po, 0.06, 0.90) * (1.0 - limpo * 0.97) * (1.0 - boca * 0.75);
        vec3 col = vec3(0.76, 0.735, 0.72) * (0.22 + 1.02 * l);
        // smudges of soot: a cheek, the forehead, the chin, the shirt, rubbed one way
        vec2 e = mat2(0.86, 0.5, -0.5, 0.86) * q;
        float mancha = smoothstep(0.55, 0.72, nuvem(e * vec2(0.9, 1.9) + vec2(4.3, 1.7)) + 0.22 * (n3 - 0.5) + 0.08 * (n2 - 0.5));
        col = mix(col, vec3(0.30, 0.29, 0.30) * (0.35 + 0.95 * l), mancha * 0.72);
        k = max(k, mancha * 0.66 * (1.0 - limpo) * (1.0 - boca));
        float sai = smoothstep(-0.12, 0.12, uCai * 5.6 - (1.9 - q.y) - (n1 - 0.5) * 1.6 - (n2 - 0.5) * 0.5);
        k *= ele * uCinza * (1.0 - sai);
        gl_FragColor = vec4(min(col, 1.0) * k, k);
      }`)

    // ---- The bomb, in pixels of the box (y up) ----
    const cena = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(0, L, A, 0, -600, 600)
    const pm = new THREE.PMREMGenerator(renderer)
    cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    cena.environmentIntensity = 0.55
    pm.dispose()
    cena.add(new THREE.HemisphereLight(0xdfe6ff, 0x3a3550, 0.9))
    const chave = new THREE.DirectionalLight(0xfff1de, 2.3)
    chave.position.set(-0.6, 1, 1.1)
    const contra = new THREE.DirectionalLight(0x7f9bff, 1.6)
    contra.position.set(0.9, 0.3, -0.8)
    cena.add(chave, contra)
    const bomba = new THREE.Group()
    cena.add(bomba)
    const visor = document.createElement("canvas")
    visor.width = 256
    visor.height = 128
    const visorTex = new THREE.CanvasTexture(visor)
    visorTex.colorSpace = THREE.SRGBColorSpace
    visorTex.flipY = false
    let material = null
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(midia("bomba.glb"), ({ scene }) => {
      scene.traverse((o) => {
        if (!o.isMesh) return
        if (o.material.name === "visor") o.material = new THREE.MeshBasicMaterial({ map: visorTex })
        else material = o.material
      })
      // (glTF's y up: along x still, its chalk side facing +z, at us)
      bomba.add(scene)
      renderer.compileAsync(cena, camera)
    }, undefined, (e) => console.warn("bomba:", e))
    // its shadow on his hair
    const sombra = camada(/* glsl */ `
      uniform vec4 uSombra;
      void main() {
        vec2 d = (vUv - uSombra.xy) * vec2(uAspect, 1.0) / vec2(uSombra.z, uSombra.z * 0.42);
        float k = exp(-dot(d, d) * 1.6) * uSombra.w * eleEm(vUv);
        gl_FragColor = vec4(0.0, 0.0, 0.0, k);
      }`)
    u.uSombra = { value: new THREE.Vector4(0.5, 0.7, 0.1, 0) }
    sombra.children[0].material.uniforms = u

    // ---- The smoke: puffs of the rendered sheet, drawn on a canvas ----
    const tela = document.createElement("canvas")
    tela.width = L
    tela.height = A
    const telaTex = new THREE.CanvasTexture(tela)
    telaTex.colorSpace = THREE.NoColorSpace
    telaTex.minFilter = telaTex.magFilter = THREE.LinearFilter
    telaTex.generateMipmaps = false
    const fumaca = quad(new THREE.MeshBasicMaterial({ map: telaTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))
    carregarFumaca()
    // (built in the background from the siren on, seconds before they show: a shader built as it draws freezes every page)
    for (const c of [horizonte, tom, brilho, contorno, cabelo, cinza, sombra, fumaca]) renderer.compileAsync(c, camera).catch(() => {})
    return { u, horizonte, tom, brilho, contorno, tira, cabelo, cinza, sombra, cena, camera, bomba, visor, visorTex, tela, g: tela.getContext("2d"), telaTex, fumaca, get material() { return material } }
  }

  // ---------- The counter: seven segments ----------
  let noVisor = null
  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", "-": "g" }
  function escrever(texto, aceso) {
    const chave = `${texto}${aceso}`
    if (chave === noVisor) return
    noVisor = chave
    const g = pecas.visor.getContext("2d")
    g.fillStyle = "#0b0405"
    g.fillRect(0, 0, 256, 128)
    const barra = (x, y, w, h) => {
      const r = Math.min(w, h) / 2
      g.beginPath()
      if (w > h) [[x, y + r], [x + r, y], [x + w - r, y], [x + w, y + r], [x + w - r, y + h], [x + r, y + h]].forEach((p) => g.lineTo(...p))
      else [[x + r, y], [x + w, y + r], [x + w, y + h - r], [x + r, y + h], [x, y + h - r], [x, y + r]].forEach((p) => g.lineTo(...p))
      g.fill()
    }
    ;[...texto].forEach((d, i) => {
      const x = 42 + i * 92
      const y = 14
      const S = { a: [x + 7, y, 60, 15], b: [x + 60, y + 7, 15, 44], c: [x + 60, y + 53, 15, 44], d: [x + 7, y + 88, 60, 15], e: [x, y + 53, 15, 44], f: [x, y + 7, 15, 44], g: [x + 7, y + 44, 60, 15] }
      for (const [k, r] of Object.entries(S)) {
        const on = aceso && SEG[d].includes(k)
        g.shadowColor = "#ff2a1a"
        g.shadowBlur = on ? 16 : 0
        g.fillStyle = on ? "#ff4632" : "#260a0a"
        barra(...r)
      }
    })
    g.shadowBlur = 0
    pecas.visorTex.needsUpdate = true
  }

  // ---------- The bomb's fall and its balance ----------
  const fisica = { th: 0, v: 0, x: 0, vx: 0, cede: 0, vCede: 0, t: 0 }
  function moverBomba(dt) {
    const { bomba, u } = pecas
    const comp = (Math.min(3.5 * rosto.w, 330) / 2) * (pequena ? 1.22 : 1) // half its length, in pixels: one unit of the model
    const [cx, cy] = noRosto(0, -1.26) // a little into the top of his hair, its weight on it
    const pousada = T.toca + 560
    let x, y, giro, rola
    if (t < T.toca) {
      const k = Math.max(0, (t - T.cai) / (T.toca - T.cai))
      x = cx
      y = A - cy + comp * 0.98 + (A + comp * 1.6 - (A - cy)) * (1 - k * k)
      giro = Math.PI / 2 + Math.sin(t / 70) * 0.05 * (1 - k)
      rola = t / 260
    } else if (t < pousada) {
      // off the nose: a hop, turning over onto its belly
      const k = (t - T.toca) / (pousada - T.toca)
      const e = k * k * (3 - 2 * k)
      x = cx + 8 * Math.sin(k * Math.PI)
      y = A - cy + comp * (0.98 + (0.40 - 0.98) * e) + 58 * 4 * k * (1 - k)
      giro = (Math.PI / 2) * (1 - e)
      rola = (T.toca / 260) * (1 - e) + Math.PI * 2 * Math.round(T.toca / 260 / (Math.PI * 2)) * e
      Object.assign(fisica, { th: 0.02, v: -2.6, x: 0, vx: 0 })
    } else {
      // on its belly over a round head: the head's lean tips it, a quick move leaves it behind, and it always comes back
      const n = Math.max(1, Math.ceil(dt / 0.008))
      for (let i = 0; i < n; i++) {
        const h = dt / n
        const alvo = -rosto.a * 1.15
        fisica.v += (-(fisica.th - alvo) * 46 - fisica.v * 2.3 + (rosto.vx / rosto.w) * 2.2) * h
        fisica.th = Math.max(-0.5, Math.min(0.5, fisica.th + fisica.v * h))
      }
      const tique = Math.max(0, 1 - ((t - T.conta) % T.passo) / 130) * (t > T.conta && t < T.zero ? 1 : 0)
      // (waiting, it shivers now and then, as if about to)
      const ciclo = (ultimo % 7300) / 1000
      const nervosa = t > T.espera && ciclo < 0.7 ? Math.sin((ciclo / 0.7) * Math.PI) * 0.026 : 0
      giro = fisica.th + Math.sin(ultimo / 23) * nervosa
      const quique = t < pousada + 260 ? 13 * Math.sin(((t - pousada) / 260) * Math.PI) : 0
      x = cx - fisica.th * comp * 0.34
      y = A - cy + comp * 0.40 + Math.abs(fisica.th) * comp * 0.10 + quique + tique * 2.5
      rola = 0
    }
    bomba.position.set(x, y, 0)
    bomba.rotation.set(0, 0, 0)
    bomba.rotateZ(giro)
    bomba.rotateX(rola)
    bomba.rotateY(0.10 * Math.sin(ultimo / 900))
    bomba.scale.setScalar(comp)
    // (it lands hard: a squash along the way it fell)
    const amassa = t > T.toca && t < T.toca + 130 ? Math.sin(((t - T.toca) / 130) * Math.PI) * 0.1 : 0
    bomba.scale.x *= 1 - amassa
    const perto = t < T.toca ? suave(t, T.cai + 200, T.toca) * 0.5 : t < pousada ? 0.32 : 0.6
    u.uSombra.value.set(x / L, 1 - (cy + rosto.h * 0.16) / A, (comp * (t < pousada ? 0.45 : 0.85)) / A, perto)
    const falta = Math.max(0, 3 - Math.floor((t - T.conta) / T.passo))
    if (t < T.conta) escrever("--", t > T.deita && Math.floor(t / 150) % 2 === 0)
    else escrever(`0${t >= T.zero ? 0 : falta}`, t < T.zero || (t > T.zero + 120 && (t < T.espera || ultimo % 1400 < 1000)))
  }

  // ---------- The smoke ----------
  let baforadas = []
  let proxima = 0
  let tossiu = 0
  function soltar(n, x, y, vx, vy, tam, vida, alfa) {
    for (let i = 0; i < n; i++)
      baforadas.push({ x, y, vx: vx * (0.7 + 0.6 * Math.random()), vy: vy * (0.7 + 0.6 * Math.random()), tam: tam * (0.75 + 0.5 * Math.random()), vida: vida * (0.8 + 0.4 * Math.random()), em: t, alfa, gira: Math.random() * 6.3, vg: (Math.random() - 0.5) * 0.7 })
  }
  function fumacear(dt) {
    const { g, telaTex } = pecas
    const w = rosto.w
    if (t > T.abre + 200 && t < T.limpa) {
      if (t > proxima) {
        proxima = t + 70
        // off the hair, less and less
        const forca = 1 - suave(t, T.abre + 1200, T.abre + 9000)
        if (Math.random() < 0.22 + 0.78 * forca) {
          const lado = Math.random() * 1.7 - 0.85
          soltar(1, ...noRosto(lado, -1.5 - 0.35 * Math.cos(lado * 1.5)), lado * 14, -62, w * 0.30, 1900, 0.16 + 0.18 * forca)
        }
        // out of the ears, in two jets, as he comes back
        if (t > T.abre + 900 && t < T.abre + 1900)
          for (const [i, lado] of [[0, -1], [1, 1]]) {
            const [ox, oy] = rosto.orelhas[i]
            soltar(1, ox + lado * w * 0.25, oy, lado * 230, -40, w * 0.24, 800, 0.55)
          }
        // out of his mouth, whenever he opens it
        if (rosto.aberta > 0.13) soltar(1, rosto.boca[0], rosto.boca[1] + 3, 46 + Math.random() * 60, -8, w * (0.15 + rosto.aberta * 0.3), 1500, 0.34)
      }
      // and a cough of it, mouth open or not
      if (!tossiu && t > T.abre + 2300) {
        tossiu = 1
        soltar(9, rosto.boca[0], rosto.boca[1], 0, 10, w * 0.26, 1700, 0.55)
        for (const b of baforadas.slice(-9)) b.vx = (Math.random() - 0.35) * 260
        sacudir(260, 9, ultimo)
      }
    }
    if (t > T.limpa && tossiu < 2) {
      tossiu = 2
      for (let i = 0; i < 14; i++) soltar(1, ...noRosto(Math.random() * 3.4 - 1.7, Math.random() * 3 - 0.6), (Math.random() - 0.5) * 190, 90 * Math.random(), w * 0.42, 850, 0.3)
    }
    g.clearRect(0, 0, L, A)
    baforadas = baforadas.filter((b) => t - b.em < b.vida && t >= b.em)
    for (const b of baforadas) {
      const k = (t - b.em) / b.vida
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.vx *= 1 - 1.9 * dt
      b.vy += (-34 - b.vy) * 0.9 * dt
      baforada(g, b.x, b.y, b.tam * (1.5 + 2.4 * Math.sqrt(k)), k, b.alfa, b.gira + b.vg * k)
    }
    telaTex.needsUpdate = true
  }

  // (by the clock, not by the last frame: with the camera closed no frame comes to end it)
  const vale = () => !!pedido && relogio(pedido) <= T.fim
  const horizonteOn = () => t >= T.explode && t < T.abre
  const sujo = () => t >= T.coberto && t < T.fim

  // Every layer is drawn once before the bomb falls, one a frame, on a single pixel: the first draw of a layer and the
  // first picture's upload hold the page, and the camera went blank for a frame as it blew. By then this page shows nothing
  // yet (the camera under it is OBS's own), or a filter that can spare a few frames. True once they all are.
  let aquecidas = 0
  function aquecer() {
    const camadas = [pecas.horizonte, pecas.tom, pecas.brilho, pecas.contorno, pecas.cabelo, pecas.cinza, pecas.sombra, pecas.fumaca, pecas.material && pecas.cena]
    if (aquecidas > camadas.length) return true
    if (aquecidas < camadas.length) {
      const cena = camadas[aquecidas]
      if (!cena) return false
      renderer.setScissor(0, 0, 1, 1)
      renderer.setScissorTest(true)
      renderer.render(cena, pecas.camera)
      renderer.clear()
      renderer.setScissorTest(false)
    } else {
      const q = cogumelo.em(0)
      if (!q) return false
      for (const [tex, img] of [[pecas.u.uFilmeA.value, q.a], [pecas.u.uFilmeB.value, q.b]]) {
        porFoto(tex, img)
        renderer.initTexture(tex)
      }
    }
    aquecidas++
    return false
  }

  function porFoto(tex, img) {
    if (!img || tex.image === img) return
    tex.image = img
    tex.needsUpdate = true
  }

  return {
    preparar(pronto) {
      if (pedido) return
      preparo = { pronto, ate: Date.now() + 9000 }
      aquecidas = 0
      pecas ??= fazer()
      cogumelo.carregar()
    },
    tocar(p) {
      if (!p?.desde || relogio(p) > T.fim) return
      const mesma = pedido?.id === p.id
      if (!preparo && !mesma) aquecidas = 0
      preparo = null
      pedido = p
      pequena = !!p.caixa && p.caixa.w < 480
      if (mesma) return
      tossiu = proxima = 0
      baforadas = []
      noVisor = null
      pecas ??= fazer()
      cogumelo.carregar()
    },
    parar() {
      pedido = preparo = null
    },
    quer() {
      const on = vale() || (!!preparo && Date.now() < preparo.ate)
      return { camera: on, rosto: on, mascara: on }
    },
    get visivel() {
      return visivel && vale()
    },
    atualizar(lm, now, recorte) {
      if (preparo) {
        if (Date.now() > preparo.ate) preparo = null
        else if (aquecer() && lm && preparo.pronto) {
          preparo.pronto()
          preparo.pronto = null
        }
      }
      t = pedido ? relogio(pedido) : -1
      if (t > T.fim) pedido = null
      if (!pedido) {
        if (visivel) cogumelo.fechar()
        visivel = false
        return
      }
      const dt = Math.min(0.08, Math.max(0, (now - ultimo) / 1000))
      ultimo = now
      recortado = recorte
      medirRosto(lm, dt)
      visivel = t > T.cai - 100
      if (!visivel) return
      const { u } = pecas
      // the knock on his head: the whole picture goes down and comes back; then the blast
      const k = (t - T.toca) / 520
      if (k > 0 && k < 1) deslocar(0, -44 * Math.sin(k * Math.PI) * (1 - k) ** 1.4)
      // (moved, with the zoom that keeps the box covered, and not `sacudir`, which would show the scene at its edges)
      const d = (t - T.explode) / 1000
      const arco = d > 0 && d < 2.6 ? 20 * Math.exp(-d * 1.5) : t > T.poeira + 400 && t < T.coberto + 400 ? 9 * suave(t, T.poeira + 400, T.coberto) : 0
      if (arco > 0.3) deslocar(arco * Math.sin(t / 19), arco * 0.8 * Math.sin(t / 15 + 1))
      const s = (t - T.explode) / 1000
      u.uT.value = Math.max(0, s)
      u.uRosto.value.set(rosto.x / L, 1 - rosto.y / A, rosto.w / A, rosto.h / A)
      u.uGiro.value.set(Math.sin(rosto.a), Math.cos(rosto.a))
      if (t < T.explode + 60) moverBomba(dt)
      if (horizonteOn()) {
        // beside his head, on the side with more room, never moving once it's there
        pecas.lado ??= rosto.x > L / 2 + 20 ? -1 : 1
        const tam = pequena ? 0.86 : 1.02
        u.uOnde.value.set(0.5 + pecas.lado * (pequena ? 0.165 : 0.27), pequena ? 0.66 : 0.6, tam, tam)
        u.uCaixa.value = recorte ? 1 : 0
        u.uCeu.value = 1
        u.uFogo.value = Math.max(0.1, Math.exp(-s * 0.62)) * (1 + 0.05 * Math.sin(t / 47) + 0.04 * Math.sin(t / 29))
        const q = cogumelo.em(s * 1.75)
        u.uFilmeOk.value = q ? 1 : 0
        if (q) {
          porFoto(u.uFilmeA.value, q.a)
          porFoto(u.uFilmeB.value, q.b)
          u.uFilmeK.value = q.k
        }
      } else pecas.lado = null
      if (sujo()) {
        const volta = suave(t, T.limpa + 100, T.limpa + 700)
        // blown up hard, past its place, and quivering down; flat again as the ash goes
        const a = (t - T.abre) / 1000
        u.uCabelo.value = (1 + (a > 0 ? 0.16 * Math.exp(-a * 2.2) * Math.cos(a * 13) : 0.16)) * (1 - volta)
        u.uCinza.value = 1
        u.uCai.value = Math.max(0, (t - T.limpa) / 900)
        fumacear(dt)
      }
    },
    atras(renderer, ortho) {
      if (!visivel) return
      if (horizonteOn()) renderer.render(pecas.horizonte, ortho)
      if (sujo() && pecas.u.uCabelo.value > 0.01) {
        const alvo = renderer.getRenderTarget()
        renderer.setRenderTarget(pecas.tira)
        renderer.render(pecas.contorno, ortho)
        renderer.setRenderTarget(alvo)
        renderer.render(pecas.cabelo, ortho)
      }
    },
    sobre(renderer, ortho) {
      if (!visivel) return
      if (horizonteOn()) {
        renderer.render(pecas.tom, ortho)
        renderer.render(pecas.brilho, ortho)
      }
      if (sujo()) renderer.render(pecas.cinza, ortho)
    },
    livre(renderer, ortho) {
      if (!visivel) return
      if (t < T.explode + 60) {
        renderer.render(pecas.sombra, ortho)
        renderer.clearDepth()
        renderer.render(pecas.cena, pecas.camera)
      }
      if (sujo()) renderer.render(pecas.fumaca, ortho)
    },
  }
}
