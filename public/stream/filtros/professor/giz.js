// The Professor's chalk (2026-12-06): a stick of white chalk held in his hand, between the thumb and the index finger,
// its tip worn at a slant, sticking out past his fingers (his hand is drawn back over it, so only what pokes out
// shows); little puffs of chalk dust when the hand moves fast and a big one when he taps it ("Bater o giz"); and the
// dust in his hair (`poNoCabelo`, a quad over the box). Placed in the 3D camera's centimetres from the hand tracker's
// points (motor.at3), a little nearer than his face.

export function criarGiz(m) {
  const { THREE } = m
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3328, 1.2))
  const luz = new THREE.DirectionalLight(0xffffff, 2.2)
  luz.position.set(-0.4, 0.8, 1)
  scene.add(luz)

  // ---------- the stick ----------
  // A cylinder along y, 1 long (scaled per frame to his hand); its top end worn down at a slant and rounded.
  const geo = new THREE.CylinderGeometry(0.07, 0.072, 1, 20, 12)
  const pos = geo.getAttribute("position")
  const cores = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    // The worn tip: the top 15% slanted (higher on +x) and narrowed.
    if (y > 0.35) {
      const k = (y - 0.35) / 0.15
      const corte = 0.5 - 0.07 * (1 - x / 0.07)
      pos.setY(i, Math.min(y, corte))
      const estreita = 1 - 0.25 * k
      pos.setX(i, x * estreita)
      pos.setZ(i, z * estreita)
    }
    // Chalk isn't smooth: a little roughness on the surface, greyer at the worn end.
    const r = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.04
    pos.setX(i, pos.getX(i) * r)
    pos.setZ(i, pos.getZ(i) * r)
    const g = y > 0.35 ? 0.9 : 0.97 + (Math.sin(i * 78.233) * 43758.5453 % 1) * 0.03
    cores.push(g, g, g * 0.97)
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cores, 3))
  geo.computeVertexNormals()
  const bastao = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9a9890, roughness: 1, metalness: 0, vertexColors: true }))
  bastao.visible = false
  scene.add(bastao)

  // ---------- the dust ----------
  const MAX = 500
  const P = {
    pos: new Float32Array(MAX * 3),
    vel: new Float32Array(MAX * 3),
    vida: new Float32Array(MAX),
    dura: new Float32Array(MAX).fill(1),
    tam: new Float32Array(MAX),
    alfa: new Float32Array(MAX),
    n: 0,
  }
  const pgeo = new THREE.BufferGeometry()
  pgeo.setAttribute("position", new THREE.BufferAttribute(P.pos, 3).setUsage(THREE.DynamicDrawUsage))
  pgeo.setAttribute("aTam", new THREE.BufferAttribute(P.tam, 1).setUsage(THREE.DynamicDrawUsage))
  pgeo.setAttribute("aAlfa", new THREE.BufferAttribute(P.alfa, 1).setUsage(THREE.DynamicDrawUsage))
  const pU = { uEscala: { value: 400 } }
  const pontos = new THREE.Points(
    pgeo,
    new THREE.ShaderMaterial({
      uniforms: pU,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aTam, aAlfa;
        uniform float uEscala;
        varying float vA;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(1.0, aTam * uEscala / -mv.z);
          vA = aAlfa;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d) * vA;
          if (a < 0.004) discard;
          gl_FragColor = vec4(0.96, 0.95, 0.92, a);
        }`,
    }),
  )
  pontos.frustumCulled = false
  scene.add(pontos)

  /** A puff at p (camera cm): n grains, `forca` their speed (cm/s), `tam` their size (cm). */
  function puff(p, n, forca = 12, tam = 1.4) {
    for (let k = 0; k < n; k++) {
      let i = P.n
      if (i >= MAX) {
        // Full: the oldest-looking grain gives its place.
        i = 0
        for (let j = 1; j < MAX; j++) if (P.vida[j] / P.dura[j] > P.vida[i] / P.dura[i]) i = j
      } else P.n++
      const th = Math.random() * Math.PI * 2
      const ph = Math.acos(2 * Math.random() - 1)
      const v = forca * (0.3 + Math.random())
      P.pos.set([p.x + (Math.random() - 0.5) * tam, p.y + (Math.random() - 0.5) * tam, p.z + (Math.random() - 0.5) * tam], i * 3)
      P.vel.set([v * Math.sin(ph) * Math.cos(th), v * Math.cos(ph) * 0.6 + forca * 0.25, v * Math.sin(ph) * Math.sin(th) * 0.5], i * 3)
      P.vida[i] = 0
      P.dura[i] = 0.9 + Math.random() * 1.4
      P.tam[i] = tam * (0.5 + Math.random())
      P.alfa[i] = 0
    }
  }
  function moverPo(dt) {
    for (let i = 0; i < P.n; i++) {
      P.vida[i] += dt
      const t = P.vida[i] / P.dura[i]
      if (t >= 1) {
        // Dead: the last grain takes its place.
        const u = --P.n
        if (i !== u) {
          P.pos.copyWithin(i * 3, u * 3, u * 3 + 3)
          P.vel.copyWithin(i * 3, u * 3, u * 3 + 3)
          P.vida[i] = P.vida[u]
          P.dura[i] = P.dura[u]
          P.tam[i] = P.tam[u]
        }
        i--
        continue
      }
      // Air drag, a slow rise then a slow fall, and the grain grows as it thins out.
      const arrasto = Math.exp(-dt * 3.2)
      P.vel[i * 3] *= arrasto
      P.vel[i * 3 + 1] = P.vel[i * 3 + 1] * arrasto - 2.5 * dt
      P.vel[i * 3 + 2] *= arrasto
      for (let k = 0; k < 3; k++) P.pos[i * 3 + k] += P.vel[i * 3 + k] * dt
      P.tam[i] += dt * 0.9
      P.alfa[i] = 0.42 * Math.min(1, t * 8) * (1 - t) ** 1.5
    }
    pgeo.setDrawRange(0, P.n)
    pgeo.attributes.position.needsUpdate = true
    pgeo.attributes.aTam.needsUpdate = true
    pgeo.attributes.aAlfa.needsUpdate = true
  }

  // ---------- his fingertips over it ----------
  // The engine's hand drawn back (maosPorCima) is a padded outline of the whole hand: over the chalk it hid all of
  // it. So the stick is drawn over his hand, and only the thumb's and the index finger's tips are painted back over
  // it from the camera, as if they pinched it.
  const dU = {
    uPts: { value: [0, 1, 2, 3].map(() => new THREE.Vector2(-1, -1)) },
    uRs: { value: new THREE.Vector4(0, 0, 0, 0) },
  }
  const dedos = m.quad(
    new THREE.ShaderMaterial({
      uniforms: { ...m.uniforms, ...dU },
      vertexShader: m.VERT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        ${m.GLSL_COMMON}
        uniform vec2 uPts[4];
        uniform vec4 uRs;
        void main() {
          vec2 asp = vec2(uAspect, 1.0);
          float a = 0.0;
          for (int i = 0; i < 4; i++) {
            float r = uRs[i];
            if (r <= 0.0) continue;
            float d = length((vUv - uPts[i]) * asp);
            a = max(a, 1.0 - smoothstep(r * 0.75, r, d));
          }
          if (a <= 0.0) discard;
          gl_FragColor = vec4(texture2D(uCam, camUv(vUv)).rgb, a);
        }`,
    }),
  )

  // ---------- following the hand ----------
  const st = {
    mao: -1, // which of lastHands holds it
    visto: 0, // 0..1, faded in while a hand is seen
    ponta: new THREE.Vector3(),
    antes: null, // the tip on screen last frame
    centro: new THREE.Vector3(),
    dir: new THREE.Vector3(0, 1, 0),
    len: 8,
    pronto: false,
  }
  const V = new THREE.Vector3()
  const em3 = (h, i, dz) => {
    const [u, v] = m.toScreen(h[i].x, h[i].y)
    return m.at3(u, v, dz)
  }
  // The hand to hold it: the same one as last frame while it's seen (by where its wrist is), else the highest.
  function escolher(maos) {
    if (!maos.length) return -1
    if (st.mao >= 0 && st.pulso) {
      let melhor = -1, dist = 0.12
      maos.forEach((h, i) => {
        const d = Math.hypot(h[0].x - st.pulso[0], h[0].y - st.pulso[1])
        if (d < dist) {
          dist = d
          melhor = i
        }
      })
      if (melhor >= 0) return melhor
    }
    let alto = 0
    maos.forEach((h, i) => {
      if (h[9].y < maos[alto][9].y) alto = i
    })
    return alto
  }

  /** Each frame: `on` whether the chalk is held, `po` whether its dust puffs. Returns the tip (camera cm) or null. */
  function atualizar(now, dt, on, po) {
    const maos = (m.lastHands || []).filter((h) => h && h.length >= 21)
    const i = on ? escolher(maos) : -1
    st.mao = i
    if (i >= 0) {
      const h = maos[i]
      st.pulso = [h[0].x, h[0].y]
      const DZ = 9
      const p0 = em3(h, 0, DZ), p4 = em3(h, 4, DZ), p5 = em3(h, 5, DZ), p8 = em3(h, 8, DZ), p9 = em3(h, 9, DZ), p7 = em3(h, 7, DZ)
      const palma = p0.distanceTo(p9)
      // Held like a pen: along the index finger, gripped between its tip and the thumb's.
      const dir = p8.clone().sub(p5)
      if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0)
      dir.normalize()
      dir.z += 0.35
      dir.normalize()
      const pega = p4.clone().lerp(p7.clone().lerp(p8, 0.5), 0.55)
      const len = palma * 0.95
      const centro = pega.clone().addScaledVector(dir, len * 0.12)
      const k = st.pronto ? 1 - Math.exp(-dt / 0.035) : 1
      st.centro.lerp(centro, k)
      st.dir.lerp(dir, k).normalize()
      st.len += (len - st.len) * k
      st.pronto = true
      // The pads: thumb tip and joint, index tip and joint, each about a finger's half width.
      const S = (j) => m.toScreen(h[j].x, h[j].y)
      const [w0, w9] = [S(0), S(9)]
      const palmaTela = Math.hypot((w9[0] - w0[0]) * (m.W / m.H), w9[1] - w0[1])
      ;[4, 3, 8, 7].forEach((j, n) => dU.uPts.value[n].set(...S(j)))
      dU.uRs.value.set(palmaTela * 0.12, palmaTela * 0.1, palmaTela * 0.1, palmaTela * 0.085)
      const [iu, iv] = S(8)
      st.info = `indicador ${iu.toFixed(2)},${iv.toFixed(2)} · palma ${palma.toFixed(1)} cm`
    } else st.pulso = null
    st.visto = Math.min(1, Math.max(0, st.visto + (i >= 0 ? dt / 0.15 : -dt / 0.2)))
    if (st.visto <= 0) st.pronto = false
    bastao.visible = st.visto > 0.01
    if (bastao.visible) {
      bastao.position.copy(st.centro)
      bastao.quaternion.setFromUnitVectors(V.set(0, 1, 0), st.dir)
      const s = st.len * (0.6 + 0.4 * st.visto)
      bastao.scale.set(s, s, s)
      st.ponta.copy(st.centro).addScaledVector(st.dir, s * 0.5)
      // A fast hand shakes dust off the tip.
      const tela = m.onBox(st.ponta)
      if (po && st.antes && dt > 0) {
        const vel = Math.hypot((tela.x - st.antes.x) * (m.W / m.H), tela.y - st.antes.y) / dt
        if (vel > 0.9 && Math.random() < Math.min(1, (vel - 0.9) * 0.8)) puff(st.ponta, 1 + Math.floor(vel), 6, 0.9)
      }
      st.antes = tela
      st.infoGiz = `ponta ${tela.x.toFixed(2)},${tela.y.toFixed(2)} · ${s.toFixed(1)} cm`
    } else st.antes = null
    moverPo(dt)
    return bastao.visible ? st.ponta.clone() : null
  }

  /** The big puff of "Bater o giz": at the tip, or by his right shoulder with no hand up. */
  function bater() {
    const p = bastao.visible ? st.ponta.clone() : m.at3(0.72, 0.28, 6)
    puff(p, 70, 20, 1.6)
    return p
  }

  // `qual`: "bastao" the stick alone, then his fingertips back over it; "po" the dust alone.
  function desenhar(R, vp, qual) {
    const b = bastao.visible
    bastao.visible = b && qual === "bastao"
    pontos.visible = qual === "po"
    // A grain's size in pixels: its centimetres at its depth, through the camera's projection, over the viewport.
    pU.uEscala.value = (vp.w || 720) * 0.5 * R.headCam.projectionMatrix.elements[5]
    R.renderer.clearDepth()
    R.renderer.render(scene, R.headCam)
    if (qual === "bastao" && b) R.renderer.render(dedos, R.ortho)
    bastao.visible = b
    pontos.visible = true
  }

  function limpar() {
    P.n = 0
    pgeo.setDrawRange(0, 0)
    st.visto = 0
    st.pronto = false
    bastao.visible = false
  }

  return { scene, atualizar, bater, desenhar, limpar, get info() { return `${st.info || ""} · ${st.infoGiz || ""}` }, get visivel() { return bastao.visible }, get graos() { return P.n } }
}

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
