// Elfo (Luan, 2026-12-02, an idea of neilahm's: a Christmas elf on the camera, a filter he picks in the dock):
//
// - The Santa hat (gorro.js) in its elf look: green velvet, a red felt band with pointed flaps, and a gold jingle
//   bell at the tip that rings when he shakes his head (the tip's swing, gorro.ponta), or with the dock's button.
// - Pointy ears on his head's sides, in his own skin's colour (sampled from the camera round his cheeks and
//   forehead), cartoon-shaded with a dark outline, flapping a little as he turns (the dock's "Orelhas", on).
// - Freckles over his nose and cheeks, pinned to the face tracker's points, and a touch of pink on his cheeks (the
//   dock's "Sardas", on).

import { guizo } from "../papai-noel/sinos.js"

export const filtros = [
  {
    id: "elfo",
    nome: "Elfo",
    jogo: "Efeitos",
    desenho: "elfo",
    acoes: [["guizo", "", "Guizo"]],
    teclas: { j: "guizo" },
    opcoes: [
      ["orelhas", "Orelhas", true],
      ["sardas", "Sardas", true],
    ],
    gestos: [["Guizo", "balançar a cabeça"]],
  },
]

// The ears in his head's frame (MediaPipe's canonical face, cm: x to his left, y up, z towards the camera): where
// each grows from, which way it points, how long and wide it is (?orelha=<key>:<value>,… to fit).
const ORELHA = {
  x: 7.6, y: -0.6, z: -3.0, // the base's centre (the left ear; the right is its mirror)
  sai: 0.85, sobe: 0.55, tras: -0.2, // the way to the tip
  frente: 0.75, // how much its flat side faces the camera (0: sideways, as a real ear)
  comprimento: 9.5,
  largura: 2.7, // half its width where widest
  espessura: 0.55,
}
// The bell: how fast the tip must swing (cm/s, in the hat's frame) to ring, and how fast rings at full strength.
const GUIZO = { limiar: 40, forte: 160 }
// The skin's sample points on the face tracker's mesh: the two cheeks and the forehead.
const PELE = [50, 280, 151]
// Where freckles go: points of the face mesh round each cheek and across the nose (each freckle a mix of three).
const SARDAS = {
  bochechaE: [50, 101, 118, 117, 36, 205, 100, 47, 126, 142, 123],
  bochechaD: [280, 330, 347, 346, 266, 425, 329, 277, 355, 371, 352],
  nariz: [6, 197, 195, 5, 45, 275, 51, 281, 3, 248],
}
const COR_SARDA = [0.42, 0.23, 0.13]

function ajusteDe(q, nome) {
  return Object.fromEntries(
    (q.get(nome) || "")
      .split(",")
      .map((kv) => kv.split(":"))
      .filter(([k, v]) => k && v !== undefined && Number.isFinite(Number(v)))
      .map(([k, v]) => [k, Number(v)]),
  )
}

export async function criar(m) {
  const { THREE, GLSL_COMMON, quad } = m
  const O = { ...ORELHA, ...ajusteDe(m.q, "orelha") }
  const G = { ...GUIZO, ...ajusteDe(m.q, "guizo") }
  m.gorro.ambiente(m.roomEnv())

  const st = {
    on: false,
    desde: 0,
    opts: { orelhas: true, sardas: true },
    orelhas: 0,
    sardas: 0,
    armado: true, // the bell rings again once the swing has slowed
    pico: 0,
    toques: 0,
    ultimoToque: -1e9,
    yaw: null,
    pitch: null,
    flap: 0, // the ears' flap (rad) and its speed
    flapV: 0,
  }

  // ---------- the ears ----------
  // One ear's surface in its own frame: u from the base (0) to the tip (1) along y, v across (-1..1) along x, its
  // front (the cup, z > 0) and back joined at the rim. Wide over its first third, then tapering to a sharp tip that
  // curves back; the front hollowed out inside the rim.
  const NU = 30, NV = 18
  function orelhaGeo() {
    const pos = [], u = [], dentro = [], idx = []
    const L = O.comprimento, W = O.largura, T = O.espessura
    const largura = (a) => (a < 0.32 ? 0.72 + 0.28 * Math.sin((Math.PI / 2) * (a / 0.32)) : Math.pow((1 - a) / 0.68, 1.25)) * W
    for (const lado of [1, -1]) {
      const base = pos.length / 3
      for (let i = 0; i <= NU; i++) {
        const a = i / NU
        const w = largura(a)
        // The middle line bends back (−x) more towards the tip.
        const meio = -0.9 * Math.sin(Math.PI * a * 0.9) - 0.6 * a * a
        for (let j = 0; j <= NV; j++) {
          const b = (j / NV) * 2 - 1
          const r = Math.sqrt(Math.max(0, 1 - b * b))
          const t = T * r * (1 - 0.55 * a)
          // The cup: a hollow inside the rim on the front, deepest a third of the way up.
          const fundo = lado > 0 ? 0.8 * T * Math.max(0, 1 - Math.abs(b) / 0.72) ** 0.7 * Math.sin(Math.PI * Math.min(1, a / 0.85)) : 0
          pos.push(meio + b * w, a * L, lado * t - fundo)
          u.push(a)
          dentro.push(lado > 0 ? Math.max(0, 1 - Math.abs(b) / 0.7) * Math.sin(Math.PI * Math.min(1, a / 0.85)) : 0)
        }
      }
      for (let i = 0; i < NU; i++)
        for (let j = 0; j < NV; j++) {
          const p0 = base + i * (NV + 1) + j, p1 = p0 + 1, p2 = p0 + NV + 1, p3 = p2 + 1
          if (lado > 0) idx.push(p0, p1, p2, p1, p3, p2)
          else idx.push(p0, p2, p1, p1, p2, p3)
        }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute("aU", new THREE.Float32BufferAttribute(u, 1))
    g.setAttribute("aDentro", new THREE.Float32BufferAttribute(dentro, 1))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  const geo = orelhaGeo()
  const peleU = { uPele: { value: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()] }, uAlfa: { value: 0 } }
  const pele = new THREE.ShaderMaterial({
    uniforms: { ...m.uniforms, ...peleU },
    transparent: true,
    vertexShader: /* glsl */ `
      attribute float aU, aDentro;
      varying float vU, vDentro;
      varying vec3 vN, vV;
      void main() {
        vU = aU;
        vDentro = aDentro;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uCam;
      uniform vec4 uCover;
      uniform vec2 uPele[3];
      uniform float uAlfa;
      varying float vU, vDentro;
      varying vec3 vN, vV;
      vec3 cam(vec2 scr) { return textureLod(uCam, scr * uCover.xy + uCover.zw, 4.0).rgb; }
      void main() {
        // His skin: the cheeks and the forehead, blurred, a little warmer and brighter for a drawing.
        vec3 c = (cam(uPele[0]) + cam(uPele[1]) + cam(uPele[2])) / 3.0;
        c = clamp(c * vec3(1.06, 1.0, 0.96) * 1.08, 0.0, 1.0);
        vec3 n = normalize(gl_FrontFacing ? vN : -vN);
        float l = dot(n, normalize(vec3(-0.35, 0.6, 0.75)));
        // Two flat tones and a soft lit rim; the inside of the ear deeper and pinker.
        float tom = mix(0.74, 1.0, smoothstep(0.18, 0.26, l));
        vec3 cor = c * tom;
        cor = mix(cor, c * vec3(0.86, 0.6, 0.56), smoothstep(0.15, 0.55, vDentro));
        cor += vec3(1.0, 0.85, 0.75) * 0.12 * smoothstep(0.55, 0.9, 1.0 - abs(dot(n, normalize(vV))));
        // It grows out of his head: the base fades into his hair.
        float a = smoothstep(0.02, 0.2, vU) * uAlfa;
        gl_FragColor = vec4(cor, a);
      }`,
  })
  // The outline: the same ear a little fatter, its back faces only, dark.
  const contornoU = { uAlfa: peleU.uAlfa }
  const contorno = new THREE.ShaderMaterial({
    uniforms: contornoU,
    side: THREE.BackSide,
    transparent: true,
    vertexShader: /* glsl */ `
      attribute float aU;
      varying float vU;
      void main() {
        vU = aU;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * 0.3, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAlfa;
      varying float vU;
      void main() { gl_FragColor = vec4(0.22, 0.11, 0.07, smoothstep(0.08, 0.25, vU) * uAlfa * 0.9); }`,
  })

  const cena = new THREE.Scene()
  const raiz = new THREE.Group()
  raiz.matrixAutoUpdate = false
  cena.add(raiz)
  // His head, depth only: the ear on the far side hides behind it as he turns.
  const oclusor = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshBasicMaterial({ colorWrite: false }))
  oclusor.scale.set(7.0, 10, 8.4)
  oclusor.position.set(0, 0.6, -4.6)
  oclusor.renderOrder = -1
  raiz.add(oclusor)
  const orelhas = [1, -1].map((s) => {
    // Its frame: y towards the tip, z its flat side's normal (towards the camera and out), x across.
    const y = new THREE.Vector3(s * O.sai, O.sobe, O.tras).normalize()
    const z0 = new THREE.Vector3(s * (1 - O.frente), 0, O.frente).normalize()
    const z = z0.sub(y.clone().multiplyScalar(z0.dot(y))).normalize()
    const x = new THREE.Vector3().crossVectors(y, z)
    // (The right ear is the left one mirrored: this turn, then −1 across, so its back edge still faces back.)
    const giro = new THREE.Matrix4().makeBasis(x, y, z)
    const base = new THREE.Group()
    base.position.set(s * O.x, O.y, O.z)
    base.quaternion.setFromRotationMatrix(giro)
    if (s < 0) base.scale.set(-1, 1, 1)
    const flap = new THREE.Group() // turns about the ear's flat side's normal (its flap)
    base.add(flap)
    const fora = new THREE.Mesh(geo, contorno)
    fora.renderOrder = 1
    const dentro = new THREE.Mesh(geo, pele)
    dentro.renderOrder = 2
    flap.add(fora, dentro)
    raiz.add(base)
    return { s, base, flap }
  })

  // The head's turn this frame, for the flap: yaw and pitch from his head's frame.
  const fwd = new THREE.Vector3(), upv = new THREE.Vector3()
  function atualizarOrelhas(now, dt) {
    const cab = m.cabeca
    peleU.uAlfa.value = cab ? st.orelhas : 0
    if (!cab || st.orelhas <= 0) {
      st.yaw = null
      return
    }
    raiz.matrix.copy(cab)
    fwd.set(0, 0, 1).transformDirection(cab)
    upv.set(0, 1, 0).transformDirection(cab)
    const yaw = Math.atan2(fwd.x, fwd.z), pitch = Math.asin(Math.max(-1, Math.min(1, fwd.y)))
    let alvo = 0
    if (st.yaw !== null && dt > 0) {
      let dy = yaw - st.yaw
      if (dy > Math.PI) dy -= 2 * Math.PI
      if (dy < -Math.PI) dy += 2 * Math.PI
      alvo = Math.max(-0.5, Math.min(0.5, (dy / dt) * 0.05 + ((pitch - st.pitch) / dt) * 0.06))
    }
    st.yaw = yaw
    st.pitch = pitch
    // A spring after the head's turn: the tips lag and wobble.
    const h = Math.min(dt, 0.05)
    st.flapV += (180 * (alvo - st.flap) - 9 * st.flapV) * h
    st.flap += st.flapV * h
    st.flap = Math.max(-0.45, Math.min(0.45, st.flap))
    // Each its way (mirrored), coming in as they grow.
    const k = 1 - (1 - st.orelhas) ** 3
    for (const o of orelhas) {
      o.flap.rotation.z = o.s * st.flap
      o.flap.scale.setScalar(Math.max(0.001, k))
    }
    // The skin's colour: where the cheeks and the forehead are on screen.
    const fl = m.faceLm
    if (fl) PELE.forEach((i, n) => peleU.uPele.value[n].set(...m.toScreen(fl[i].x, fl[i].y)))
  }

  // ---------- the freckles and the cheeks ----------
  let semente = 20261202
  const rnd = () => ((semente = (semente * 1103515245 + 12345) & 0x7fffffff), semente / 0x7fffffff)
  const sardas = []
  const espalhar = (pontos, n, tam) => {
    for (let i = 0; i < n; i++) {
      const tres = [0, 0, 0].map(() => pontos[Math.floor(rnd() * pontos.length)])
      // Weights from a flat Dirichlet: a point anywhere among the three.
      const w = [0, 0, 0].map(() => -Math.log(1 - rnd() * 0.999))
      const soma = w[0] + w[1] + w[2]
      sardas.push({ i: tres, w: w.map((x) => x / soma), r: tam * (0.6 + 0.7 * rnd()), a: 0.45 + 0.45 * rnd() })
    }
  }
  espalhar(SARDAS.bochechaE, 15, 1)
  espalhar(SARDAS.bochechaD, 15, 1)
  espalhar(SARDAS.nariz, 9, 0.8)
  const NS = sardas.length
  const sU = {
    uS: { value: Array.from({ length: NS }, () => new THREE.Vector4()) },
    uA: { value: new THREE.Vector2() },
    uB: { value: new THREE.Vector2() },
    uR: { value: 0.03 },
    uAmt: { value: 0 },
  }
  const rosto = quad(
    new THREE.ShaderMaterial({
      uniforms: { ...m.uniforms, ...sU },
      vertexShader: m.VERT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform vec4 uS[${NS}];
        uniform vec2 uA, uB;
        uniform float uR, uAmt;
        void main() {
          vec2 asp = vec2(uAspect, 1.0);
          // The cheeks: a soft pink.
          float bo = max(1.0 - smoothstep(0.0, 1.0, length((vUv - uA) * asp) / uR), 1.0 - smoothstep(0.0, 1.0, length((vUv - uB) * asp) / uR));
          vec4 c = vec4(0.93, 0.36, 0.38, bo * bo * 0.26);
          // The freckles: small soft dots, each its own strength.
          float s = 0.0;
          for (int i = 0; i < ${NS}; i++) {
            vec4 f = uS[i];
            s = max(s, (1.0 - smoothstep(0.45, 1.0, length((vUv - f.xy) * asp) / f.z)) * f.w);
          }
          c = mix(c, vec4(vec3(${COR_SARDA.join(", ")}), 1.0), s);
          c.a = max(c.a, s * 0.55);
          c.a *= uAmt;
          if (c.a <= 0.002) discard;
          gl_FragColor = c;
        }`,
    }),
  )
  function atualizarRosto() {
    const fl = m.faceLm
    sU.uAmt.value = fl ? st.sardas : 0
    if (!fl || st.sardas <= 0) return
    const tela = (i) => m.toScreen(fl[i].x, fl[i].y)
    const [lx, ly] = tela(234)
    const [rx, ry] = tela(454)
    const largo = Math.hypot((rx - lx) * (m.W / m.H), ry - ly)
    sU.uR.value = largo * 0.16
    sU.uA.value.set(...tela(50))
    sU.uB.value.set(...tela(280))
    sardas.forEach((f, n) => {
      let x = 0, y = 0
      f.i.forEach((i, k) => {
        const [sx, sy] = tela(i)
        x += sx * f.w[k]
        y += sy * f.w[k]
      })
      sU.uS.value[n].set(x, y, largo * 0.014 * f.r, f.a)
    })
  }

  // ---------- the bell ----------
  function tocar(forca, now) {
    st.toques++
    st.ultimoToque = now
    // The ears jump with it.
    st.flapV += (Math.random() < 0.5 ? -1 : 1) * 3 * forca
    if (m.sfx.ctx && m.sfx.on) guizo(m.sfx.ctx, m.sfx.saida, forca)
  }
  function ouvirGuizo(now) {
    const g = m.gorro
    if (!g.visible || g.estiloAtual !== "elfo") {
      st.armado = true
      return
    }
    const v = g.ponta.vel
    if (st.armado && v > G.limiar && now - st.ultimoToque > 70) {
      st.armado = false
      tocar(Math.min(1, v / G.forte), now)
    } else if (!st.armado && v < G.limiar * 0.55) st.armado = true
    st.pico = Math.max(st.pico * 0.98, v)
  }

  const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

  return {
    // The engine puts the hat on in its elf look while this filter is on.
    gorro: "elfo",
    ligar() {
      if (st.on) return
      st.on = true
      st.desde = performance.now()
      st.orelhas = st.sardas = 0
    },
    desligar() {
      st.on = false
      peleU.uAlfa.value = 0
      sU.uAmt.value = 0
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
    },
    acao(id, now) {
      if (id !== "guizo") return
      // A shake of the hat: the tip thrown to a side, and the bell rings with it.
      const lado = Math.random() < 0.5 ? -1 : 1
      m.gorro.empurrar(lado * 260, 60, 0)
      tocar(0.9, now)
    },
    quer: () => ({ rosto: true }),
    atualizar(now, dt) {
      const t = (now - st.desde) / 1000
      // The ears grow out after the hat lands (0.5 s in, over 0.6 s), the freckles fade in.
      st.orelhas = st.opts.orelhas ? Math.min(1, Math.max(st.orelhas, (t - 0.5) / 0.6)) : aprox(st.orelhas, 0, dt, 0.08)
      st.sardas = st.opts.sardas ? Math.min(1, Math.max(st.sardas, (t - 0.3) / 0.8)) : aprox(st.sardas, 0, dt, 0.1)
      for (const k of ["orelhas", "sardas"]) if (!st.opts[k] && st[k] < 0.01) st[k] = 0
      atualizarOrelhas(now, dt)
      atualizarRosto()
      ouvirGuizo(now)
    },
    desenhar(fase, R) {
      if (fase === "atras") {
        if (sU.uAmt.value > 0) R.renderer.render(rosto, R.ortho)
        return
      }
      if (fase === "segurado" && peleU.uAlfa.value > 0 && m.cabeca) {
        R.renderer.clearDepth()
        R.renderer.render(cena, R.headCam)
      }
    },
    hud: () => `orelhas ${st.orelhas.toFixed(2)} · sardas ${st.sardas.toFixed(2)} · ponta ${m.gorro.ponta.vel.toFixed(0)} cm/s (pico ${st.pico.toFixed(0)}) · guizo ${st.toques}×`,
    get estado() {
      return { elfo: { orelhas: st.orelhas, sardas: st.sardas, toques: st.toques, ponta: m.gorro.ponta.vel } }
    },
  }
}
