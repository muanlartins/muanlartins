// Freud's beard (Luan, 2026-12-01): a full grey beard and moustache, grown on his own face, so it opens with his mouth
// (he talks the whole scene). Built on MediaPipe's canonical face (rosto.json: its 468 points and triangles): the
// triangles of the lower face, below a line from his sideburns down past the cheeks to under his nose, and not his
// lips, carry it. Each frame every face point is placed in the 3D camera: where the face tracker sees it on the
// picture, at the depth the head's pose gives it, so the jaw drops with his mouth while the pose keeps it steady.
//
// Three layers, all drawn in his head's camera (`headCam`):
// - an invisible face (the whole canonical mesh, a little inside his skin), which hides what goes behind it when he
//   turns: the far cheek's hair;
// - an undercoat on the beard's triangles, grey streaks over his skin and his own moustache, fading at the edges;
// - thousands of strands (ribbons a pixel or two wide, each from a point on a triangle), grown out from the skin and
//   down, longer towards the chin (Freud's rounded point) and at the moustache's ends, a little wavy, dark at the root
//   and grey-white at the tip, lit as hair (Kajiya-Kay) and by the camera's own light where they are.
// The face points' positions go to the GPU as a texture; each strand is placed in the vertex shader from its
// triangle's three points, so only 468 points move each frame.

const LABIOS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
// The beard's top edge (y in the canonical face's cm) by distance from the face's middle (|x|): under the nose, down
// round the cheeks' hollows, then up to the sideburns by the ears.
const LINHA = [[0, -2.35], [1.6, -2.25], [2.7, -2.7], [3.7, -2.9], [5.0, -1.9], [6.4, -0.5], [7.9, 1.0]]
function linha(ax) {
  for (let i = 1; i < LINHA.length; i++) {
    const [x0, y0] = LINHA[i - 1], [x1, y1] = LINHA[i]
    if (ax <= x1) return y0 + ((y1 - y0) * (ax - x0)) / (x1 - x0)
  }
  return LINHA.at(-1)[1]
}
function dentro(x, y, poly) {
  let d = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d
  }
  return d
}
const suave = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

export const PADRAO = {
  fios: 6000, // strands
  segs: 6, // segments a strand
  largura: 0.12, // a strand's width at its root (cm; at 65 cm from the camera a pixel is ~0.11 cm)
  comprimento: 1, // every strand's length ×
  queixo: 1, // the chin's extra length ×
  bico: 2.4, // the chin's point: how wide (cm, across)
  bicoL: 0.9, // and how much longer (cm, before `queixo` and `comprimento`)
  rente: 1, // how far the strands under the chin stand out towards the camera × (less: trimmed close)
  cor: 1, // brightness ×
  bigode: 1, // the moustache's length ×
  onda: 1, // the strands' wave ×
  voltas: 6, // and how many turns it makes along a strand
  // The colours (linear 0..1): the undercoat's streaks from dark to light, a strand's root and tip, the pepper-dark
  // strands (`pimenta`, their share) and the pure white ones (`brancos`, their share).
  base: [[0.33, 0.32, 0.31], [0.74, 0.73, 0.71]],
  raiz: [0.24, 0.23, 0.22],
  ponta: [0.86, 0.85, 0.83],
  pimenta: [0.2, [0.42, 0.41, 0.4]],
  brancos: [0.1, [0.95, 0.95, 0.94]],
  luzCam: 1, // how much the camera's light round it tints it (0: not at all, a drawing's white)
}
// A colour for the shaders.
const v3 = (c) => `vec3(${c.map((x) => Number(x).toFixed(3)).join(", ")})`

export async function criarBarba(THREE, { url, uCam, uCover, ajuste = {} }) {
  const P = { ...PADRAO, ...ajuste }
  const rosto = await fetch(url).then((r) => r.json())
  const C = rosto.pontos.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  const N = C.length
  const meio = new THREE.Vector3(0, -1, -2.5)
  // Every triangle wound outwards.
  const TRI = rosto.triangulos.map(([a, b, c]) => {
    const n = new THREE.Vector3().subVectors(C[b], C[a]).cross(new THREE.Vector3().subVectors(C[c], C[a]))
    const g = C[a].clone().add(C[b]).add(C[c]).multiplyScalar(1 / 3)
    return n.dot(g.clone().sub(meio)) < 0 ? [a, c, b] : [a, b, c]
  })
  const labios = LABIOS.map((i) => [C[i].x, C[i].y])
  const centro = (t) => C[t[0]].clone().add(C[t[1]]).add(C[t[2]]).multiplyScalar(1 / 3)
  const naBarba = (t) => {
    const g = centro(t)
    return g.z > -3.4 && g.y < linha(Math.abs(g.x)) && !dentro(g.x, g.y, labios)
  }
  const BARBA = TRI.filter(naBarba)
  const area = (t) => new THREE.Vector3().subVectors(C[t[1]], C[t[0]]).cross(new THREE.Vector3().subVectors(C[t[2]], C[t[0]])).length() / 2

  // ---------- the face points, as a texture ----------
  const LM = new Float32Array(512 * 4)
  const lmTex = new THREE.DataTexture(LM, 512, 1, THREE.RGBAFormat, THREE.FloatType)
  lmTex.minFilter = lmTex.magFilter = THREE.NearestFilter
  lmTex.needsUpdate = true
  const U = {
    uLm: { value: lmTex },
    uRot: { value: new THREE.Matrix3() },
    uEscala: { value: 1 },
    uCresce: { value: 0 },
    uAlfa: { value: 1 },
    uCam, // the engine's: the camera and where the box is on it
    uCover,
    uLuz: { value: new THREE.Vector3(-0.35, 0.75, 0.6).normalize() },
    uCor: { value: P.cor },
  }
  const COMUM = /* glsl */ `
    uniform sampler2D uLm;
    uniform mat3 uRot;
    uniform float uEscala, uCresce, uAlfa, uCor;
    uniform sampler2D uCam;
    uniform vec4 uCover;
    uniform vec3 uLuz;
    vec3 lm(float i) { return texelFetch(uLm, ivec2(int(i + 0.5), 0), 0).xyz; }
    // The camera's light round a point of the box (its blur), against a mid skin's: the hair is lit as he is.
    vec3 luzDaCamera(vec2 scr) {
      vec3 c = textureLod(uCam, scr * uCover.xy + uCover.zw, 5.0).rgb;
      float l = dot(c, vec3(0.3, 0.55, 0.15));
      return mix(vec3(1.0), clamp(l / 0.42, 0.4, 1.3) * mix(vec3(1.0), c / max(l, 0.02), 0.25), ${Number(P.luzCam).toFixed(3)});
    }
    float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  `

  // ---------- the invisible face ----------
  const idx3 = (lista) => {
    const g = new THREE.BufferGeometry()
    const ids = new Float32Array(lista.length * 9)
    lista.forEach((t, i) => {
      for (let k = 0; k < 3; k++) ids.set([t[0], t[1], t[2]], i * 9 + k * 3)
    })
    const qual = new Float32Array(lista.length * 3)
    for (let i = 0; i < lista.length; i++) qual.set([0, 1, 2], i * 3)
    g.setAttribute("aIdx", new THREE.BufferAttribute(ids, 3))
    g.setAttribute("aQual", new THREE.BufferAttribute(qual, 1))
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(lista.length * 9), 3))
    return g
  }
  const VERT_TRI = /* glsl */ `
    ${COMUM}
    attribute vec3 aIdx;
    attribute float aQual;
    attribute float aBorda;
    uniform float uEmpurra;
    varying vec2 vScr;
    varying float vBorda;
    void main() {
      vec3 A = lm(aIdx.x), B = lm(aIdx.y), Cc = lm(aIdx.z);
      vec3 n = normalize(cross(B - A, Cc - A));
      vec3 p = aQual < 0.5 ? A : aQual < 1.5 ? B : Cc;
      p += n * uEmpurra * uEscala;
      vBorda = aBorda;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      vScr = gl_Position.xy / gl_Position.w * 0.5 + 0.5;
    }`
  const faceGeo = idx3(TRI)
  faceGeo.setAttribute("aBorda", new THREE.BufferAttribute(new Float32Array(TRI.length * 3), 1))
  const face = new THREE.Mesh(
    faceGeo,
    new THREE.ShaderMaterial({
      uniforms: { ...U, uEmpurra: { value: -0.3 } },
      vertexShader: VERT_TRI,
      fragmentShader: "void main() { gl_FragColor = vec4(0.0); }",
      colorWrite: false,
    }),
  )
  face.renderOrder = -2

  // ---------- the undercoat ----------
  // Its edge: a point of the beard's that's also on a triangle outside it (or on his lips) fades out.
  const dentroDe = new Set(BARBA.flat())
  const fora = new Set(TRI.filter((t) => !naBarba(t)).flat())
  const baseGeo = idx3(BARBA)
  const borda = new Float32Array(BARBA.length * 3)
  BARBA.forEach((t, i) => t.forEach((v, k) => (borda[i * 3 + k] = fora.has(v) && dentroDe.has(v) ? 0 : 1)))
  baseGeo.setAttribute("aBorda", new THREE.BufferAttribute(borda, 1))
  const base = new THREE.Mesh(
    baseGeo,
    new THREE.ShaderMaterial({
      uniforms: { ...U, uEmpurra: { value: 0.06 } },
      vertexShader: VERT_TRI,
      fragmentShader: /* glsl */ `
        ${COMUM}
        varying vec2 vScr;
        varying float vBorda;
        float n2(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = h11(i.x + i.y * 57.0), b = h11(i.x + 1.0 + i.y * 57.0), c = h11(i.x + (i.y + 1.0) * 57.0), d = h11(i.x + 1.0 + (i.y + 1.0) * 57.0);
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        void main() {
          // Streaks down the face: fine noise across, long along.
          float s = n2(vec2(vScr.x * 900.0, vScr.y * 70.0)) * 0.6 + n2(vec2(vScr.x * 2300.0, vScr.y * 160.0)) * 0.4;
          vec3 c = mix(${v3(P.base[0])}, ${v3(P.base[1])}, s) * uCor;
          c *= luzDaCamera(vScr);
          float a = smoothstep(0.0, 1.0, vBorda) * 0.93 * uAlfa * smoothstep(0.0, 0.5, uCresce);
          gl_FragColor = vec4(c, a);
        }`,
      transparent: true,
      depthWrite: false,
    }),
  )
  base.renderOrder = 1

  // ---------- the strands ----------
  // Spread over the beard's triangles by their area; each with its length, its way and its wave from where it grows.
  let semente = 1234567
  const rnd = () => {
    semente = (semente * 1664525 + 1013904223) >>> 0
    return semente / 4294967296
  }
  const pesos = BARBA.map(area)
  const total = pesos.reduce((a, b) => a + b, 0)
  const acum = []
  pesos.reduce((s, w, i) => (acum[i] = s + w), 0)
  const escolher = () => {
    const r = rnd() * total
    let lo = 0, hi = acum.length - 1
    while (lo < hi) {
      const m = (lo + hi) >> 1
      if (acum[m] < r) lo = m + 1
      else hi = m
    }
    return BARBA[lo]
  }
  const S = P.segs
  const porFio = (S + 1) * 2
  const NF = P.fios
  const aIdx = new Float32Array(NF * porFio * 3)
  const aBary = new Float32Array(NF * porFio * 3)
  const aDir = new Float32Array(NF * porFio * 3)
  const aPar = new Float32Array(NF * porFio * 4)
  const aTS = new Float32Array(NF * porFio * 2)
  const indice = []
  const g = new THREE.Vector3()
  for (let f = 0; f < NF; f++) {
    const t = escolher()
    let u = rnd(), v = rnd()
    if (u + v > 1) (u = 1 - u), (v = 1 - v)
    const w = 1 - u - v
    g.set(0, 0, 0).addScaledVector(C[t[0]], w).addScaledVector(C[t[1]], u).addScaledVector(C[t[2]], v)
    const ax = Math.abs(g.x), sx = Math.sign(g.x) || 1
    const bigode = g.y > -3.9 && ax < 3.1 && g.z > 3.2
    const baixo = suave((-g.y - 3.6) / 5.8) // 0 by the mouth, 1 at the chin
    let L, dir
    if (bigode) {
      // The moustache: down over his upper lip and out, longest at the ends, a walrus's.
      L = (1.25 + 0.55 * suave(ax / 3)) * P.bigode
      dir = [sx * (0.25 + 0.6 * suave(ax / 3)), -1, 0.15]
    } else {
      L = 1.35 + 2.4 * baixo ** 1.2 * P.queixo
      L += P.bicoL * Math.exp(-((g.x / P.bico) ** 2)) * baixo * P.queixo // the point
      L *= 1 - 0.4 * suave((ax - 4.2) / 3.4) // shorter up the sideburns
      dir = [sx * 0.22 * suave(ax / 4), -1, (0.25 + 0.55 * baixo) * P.rente]
    }
    L *= (0.75 + 0.5 * rnd()) * P.comprimento
    const d = new THREE.Vector3(dir[0] + (rnd() - 0.5) * 0.35, dir[1], dir[2] + (rnd() - 0.5) * 0.3).normalize()
    const onda = (0.08 + 0.22 * rnd()) * P.onda
    const fase = rnd() * 6.283
    const tom = rnd()
    for (let s = 0; s <= S; s++) {
      for (let lado = 0; lado < 2; lado++) {
        const k = f * porFio + s * 2 + lado
        aIdx.set(t, k * 3)
        aBary.set([w, u, v], k * 3)
        aDir.set([d.x, d.y, d.z], k * 3)
        aPar.set([L, onda, fase, tom], k * 4)
        aTS.set([s / S, lado ? 1 : -1], k * 2)
      }
      if (s < S) {
        const k = f * porFio + s * 2
        indice.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
      }
    }
  }
  const fioGeo = new THREE.BufferGeometry()
  fioGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NF * porFio * 3), 3))
  fioGeo.setAttribute("aIdx", new THREE.BufferAttribute(aIdx, 3))
  fioGeo.setAttribute("aBary", new THREE.BufferAttribute(aBary, 3))
  fioGeo.setAttribute("aDir", new THREE.BufferAttribute(aDir, 3))
  fioGeo.setAttribute("aPar", new THREE.BufferAttribute(aPar, 4))
  fioGeo.setAttribute("aTS", new THREE.BufferAttribute(aTS, 2))
  fioGeo.setIndex(indice)
  const fios = new THREE.Mesh(
    fioGeo,
    new THREE.ShaderMaterial({
      uniforms: { ...U, uLargura: { value: P.largura } },
      vertexShader: /* glsl */ `
        ${COMUM}
        attribute vec3 aIdx, aBary, aDir;
        attribute vec4 aPar;
        attribute vec2 aTS;
        uniform float uLargura;
        varying vec2 vScr;
        varying vec3 vTan, vPos;
        varying float vT, vS, vTom;
        void main() {
          vec3 A = lm(aIdx.x), B = lm(aIdx.y), Cc = lm(aIdx.z);
          vec3 raiz = A * aBary.x + B * aBary.y + Cc * aBary.z;
          vec3 n = normalize(cross(B - A, Cc - A));
          vec3 d = normalize(uRot * aDir);
          vec3 baixo = uRot * vec3(0.0, -1.0, 0.0);
          float L = aPar.x * uEscala * uCresce;
          // Out of the skin first, then bending its way and down.
          vec3 sai = normalize(n * 0.7 + d);
          vec3 curva = d * 0.55 + baixo * 0.35;
          vec3 lado = normalize(cross(sai, n) + vec3(1e-4));
          float t = aTS.x;
          float a = aPar.y * uEscala;
          float fr = ${Number(P.voltas).toFixed(2)};
          vec3 p = raiz + n * 0.04 * uEscala + L * (sai * t * (1.0 - 0.4 * t) + curva * t * t) + lado * sin(t * fr + aPar.z) * a * t;
          vec3 tan = L * (sai * (1.0 - 0.8 * t) + curva * 2.0 * t) + lado * a * (sin(t * fr + aPar.z) + t * fr * cos(t * fr + aPar.z));
          vec3 ver = normalize(-p);
          vec3 atr = normalize(cross(tan, ver) + vec3(1e-5));
          float w = mix(uLargura, uLargura * 0.3, t) * uEscala;
          p += atr * w * aTS.y;
          vTan = normalize(tan);
          vPos = p;
          vT = t;
          vS = aTS.y;
          vTom = aPar.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
          vScr = gl_Position.xy / gl_Position.w * 0.5 + 0.5;
        }`,
      fragmentShader: /* glsl */ `
        ${COMUM}
        varying vec2 vScr;
        varying vec3 vTan, vPos;
        varying float vT, vS, vTom;
        void main() {
          float a = (1.0 - vS * vS) * (1.0 - smoothstep(0.7, 1.0, vT)) * uAlfa;
          // Dark at the root, grey-white towards the tip; one strand in five pepper-dark, a few pure white (Freud's;
          // the colours are P's).
          vec3 raiz = ${v3(P.raiz)}, ponta = ${v3(P.ponta)};
          if (vTom < ${Number(P.pimenta[0]).toFixed(3)}) ponta = ${v3(P.pimenta[1])};
          else if (vTom > ${(1 - P.brancos[0]).toFixed(3)}) ponta = ${v3(P.brancos[1])};
          vec3 c = mix(raiz, ponta, smoothstep(0.0, 0.55, vT)) * (0.85 + 0.3 * fract(vTom * 13.7));
          // Hair's light (Kajiya-Kay): bright across the light, a sheen along it.
          vec3 T = normalize(vTan), Lz = normalize(uLuz), Vw = normalize(-vPos);
          float tl = dot(T, Lz), tv = dot(T, Vw);
          float st = sqrt(max(0.0, 1.0 - tl * tl)), sv = sqrt(max(0.0, 1.0 - tv * tv));
          float dif = 0.45 + 0.55 * st;
          float esp = pow(max(0.0, st * sv - tl * tv), 30.0) * 0.28;
          c = (c * dif + esp) * luzDaCamera(vScr) * uCor;
          gl_FragColor = vec4(c, a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  )
  fios.renderOrder = 2
  for (const m of [face, base, fios]) m.frustumCulled = false

  // ---------- placing it ----------
  const grupo = new THREE.Group()
  grupo.add(face, base, fios)
  const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), esc = new THREE.Vector3()
  const rot4 = new THREE.Matrix4()
  const r = new THREE.Vector3(), rig = new THREE.Vector3()
  /**
   * `cabeca` the head's matrix, `lm` the face's points on the video (0..1, y down), `toScreen` to the box, `cam` the
   * 3D camera; `cresce` 0..1 as it grows in.
   */
  function colocar(cabeca, lm, toScreen, cam, cresce = 1) {
    if (!cabeca || !lm || lm.length < N) {
      grupo.visible = false
      return
    }
    grupo.visible = true
    cabeca.decompose(pos, quat, esc)
    rot4.makeRotationFromQuaternion(quat)
    U.uRot.value.setFromMatrix4(rot4)
    U.uEscala.value = (esc.x + esc.y + esc.z) / 3
    U.uCresce.value = cresce
    for (let i = 0; i < N; i++) {
      // Where the tracker sees it, at the depth the head's pose puts it.
      rig.copy(C[i]).applyMatrix4(cabeca)
      const [u, v] = toScreen(lm[i].x, lm[i].y)
      r.set(u * 2 - 1, v * 2 - 1, 0.5).unproject(cam)
      r.multiplyScalar(rig.z / r.z)
      LM[i * 4] = r.x
      LM[i * 4 + 1] = r.y
      LM[i * 4 + 2] = r.z
    }
    lmTex.needsUpdate = true
  }

  /** Where face point `i` was placed last (the 3D camera's space), for what hangs on the face (Freud's cigar). */
  const ponto = (i, out = new THREE.Vector3()) => out.set(LM[i * 4], LM[i * 4 + 1], LM[i * 4 + 2])

  return { grupo, colocar, ponto, U, P, triangulos: BARBA.length }
}
