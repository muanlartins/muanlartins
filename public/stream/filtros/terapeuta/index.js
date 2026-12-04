// Terapeuta: Luan as the therapist of the "Terapia" scene (2026-12-01: "um filtro de doutor em mim", where he talks
// deeper things with the stand on the couch; he picked Freud's look). For that scene, or any moment.
//
// - Freud's round gold wire glasses (oculos.js), realistic like the narrator's headset, lowered from his forehead
//   onto his nose as it comes on (the dock's "Óculos", on).
// - A grey beard and moustache grown on his own face (barba.js), so it opens with his mouth: strands from the face
//   tracker's points, growing in as it comes on (the dock's "Barba", on). Since 2026-12-04 Freud's own: short,
//   trimmed close and to a point at the chin, salt and pepper (it was a long white one, and with the rest it read as
//   a judge: "parece mais um juíz do que um psicólogo").
// - A white collar, a dark tie, a tweed waistcoat with a watch chain and a dark jacket painted on his torso (terno.js;
//   the dock's "Colarinho e colete", on).
// - A cigar in the corner of his mouth, its end glowing, a wisp of smoke rising (charuto.js; the dock's "Charuto", on).
// - The consultório behind him (the dock's "Consultório", on): a dark wood bookshelf, a floor lamp, the top of a tufted
//   leather armchair and, since 2026-12-04, the divan under a Persian rug hung on the wall where a framed diploma was
//   (consultorio.jpg), in place of the wall where the body mask says he isn't, its warm light round his edges,
//   shifting a little as he moves. ?consultorio= another picture. The Filtros dock turns it off in the "Terapia"
//   scene, whose room is already behind him.
// The Santa hat (gorro.js) sits over all of it.

import { criarOculos } from "./oculos.js"
import { criarBarba } from "./barba.js"
import { criarTerno } from "./terno.js"
import { criarCharuto } from "./charuto.js"

export const filtros = [
  {
    id: "terapeuta",
    nome: "Terapeuta",
    jogo: "Efeitos",
    desenho: "freud",
    opcoes: [
      ["oculos", "Óculos", true],
      ["barba", "Barba", true],
      ["terno", "Colarinho e colete", true],
      ["charuto", "Charuto", true],
      ["consultorio", "Consultório", true],
    ],
  },
]

// The beard: Freud's, short and trimmed to a point, salt and pepper (barba.js's PADRAO is the long grey one it was,
// Papai Noel's base; ?barba=<key>:<value>,… to tune).
const BARBA = {
  fios: 12000,
  largura: 0.11,
  comprimento: 0.55,
  queixo: 1.1,
  bico: 1.5,
  bicoL: 2.0,
  rente: 0.55,
  bigode: 0.85,
  onda: 0.45,
  base: [[0.17, 0.16, 0.15], [0.5, 0.49, 0.47]],
  raiz: [0.13, 0.12, 0.12],
  ponta: [0.7, 0.69, 0.67],
  pimenta: [0.42, [0.2, 0.19, 0.18]],
  brancos: [0.12, [0.92, 0.92, 0.91]],
}

// ?<nome>=<key>:<value>,… as numbers (the pieces' fitting).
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
  const { THREE, GLSL_COMMON, VERT, quad } = m
  const oculos = criarOculos(THREE, m.roomEnv(), ajusteDe(m.q, "oculos"))
  let barba = null
  try {
    barba = await criarBarba(THREE, {
      url: new URL("./rosto.json", import.meta.url).href,
      uCam: m.uniforms.uCam,
      uCover: m.uniforms.uCover,
      ajuste: { ...BARBA, ...ajusteDe(m.q, "barba") },
    })
    oculos.scene.add(barba.grupo)
  } catch (e) {
    m.fail("terapeuta: barba", e?.message || e)
  }
  const terno = criarTerno(m)
  const charuto = criarCharuto(THREE, ajusteDe(m.q, "charuto"))
  oculos.scene.add(charuto.grupo, charuto.fumaca)
  const vp = new THREE.Vector4()

  const st = {
    on: false,
    desde: 0,
    opts: { oculos: true, barba: true, terno: true, charuto: true, consultorio: true },
    cab: 0,
    barba: 0,
    oculos: 0,
    terno: 0,
    charuto: 0,
    now: 0,
    dt: 0,
  }

  // ---------- the consultório ----------
  const tex = { img: null, pedido: false }
  function carregar() {
    if (tex.pedido) return
    tex.pedido = true
    new THREE.TextureLoader().load(
      m.q.get("consultorio") || new URL("./consultorio.jpg", import.meta.url).href,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.minFilter = THREE.LinearMipmapLinearFilter
        tex.img = t
        U.uBg.value = t
        U.uBgAsp.value = t.image.width / t.image.height
      },
      undefined,
      (e) => m.fail("terapeuta: consultório", e?.message || e),
    )
  }
  const u = m.uniforms
  const U = {
    uCam: u.uCam, uMask: u.uMask, uCover: u.uCover, uTime: u.uTime, uAspect: u.uAspect, uMaskShift: u.uMaskShift,
    uBg: { value: null },
    uBgAsp: { value: 16 / 9 },
    uK: { value: 0 },
    uPar: { value: new THREE.Vector2() },
  }
  const fundo = quad(
    new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: VERT,
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform sampler2D uBg;
        uniform float uBgAsp, uK;
        uniform vec2 uMaskShift, uPar;
        vec3 sala(vec2 uv, float lod) {
          vec2 s = uAspect > uBgAsp ? vec2(1.0, uBgAsp / uAspect) : vec2(uAspect / uBgAsp, 1.0);
          vec2 p = (uv - 0.5) * s / 1.06 + 0.5 + uPar;
          return textureLod(uBg, p, lod).rgb;
        }
        void main() {
          vec3 cam = texture2D(uCam, camUv(vUv)).rgb;
          float m0 = max(maskAt(vUv, 0.0), maskAt(vUv - uMaskShift, 0.0));
          float body = smoothstep(0.42, 0.78, m0);
          // The Klein wall (NVIDIA Broadcast's background) left in the mask's soft edge read as a blue halo round
          // him: where the edge's pixels are clearly bluer than red and green, the room takes them, and what
          // stays loses its blue excess.
          float azul = clamp((cam.b - max(cam.r, cam.g) - 0.06) * 5.0, 0.0, 1.0);
          float borda = 1.0 - smoothstep(0.8, 0.98, m0);
          body *= 1.0 - azul * borda;
          vec3 limpo = vec3(cam.rg, mix(cam.b, min(cam.b, max(cam.r, cam.g) + 0.04), borda));
          vec3 bg = sala(vUv, 0.0);
          // The lamp's warm light round his edges, and him a touch warmer, as the room is lit.
          float edge = smoothstep(0.05, 0.4, maskAt(vUv, 3.0)) * (1.0 - smoothstep(0.55, 0.95, maskAt(vUv, 0.0)));
          vec3 wrap = sala(vUv, 4.0);
          vec3 him = limpo * vec3(1.03, 0.99, 0.94) + wrap * edge * 0.3;
          vec3 c = mix(bg, him, body);
          gl_FragColor = vec4(mix(cam, c, uK), 1.0);
        }`,
    }),
  )

  const aprox = (a, b, dt, tau) => a + (b - a) * (1 - Math.exp(-dt / tau))

  return {
    ligar() {
      if (st.on) return
      st.on = true
      st.desde = performance.now()
      st.barba = st.oculos = st.terno = st.charuto = 0
      carregar()
    },
    desligar() {
      st.on = false
      st.cab = 0
      U.uK.value = 0
      terno.colocar(0)
    },
    opcoes(o) {
      for (const k of Object.keys(st.opts)) if (o[k] !== undefined) st.opts[k] = !!o[k]
    },
    // The clothes are painted on his body: the engine draws his face and hands back over them.
    get porCima() {
      return st.opts.terno
    },
    quer: () => ({ rosto: true, maos: !!st.opts.terno, corpo: !!(st.opts.consultorio || st.opts.terno), tronco: !!st.opts.terno }),
    atualizar(now, dt) {
      const fresca = m.mascaraEm > now - 600
      const alvo = st.opts.consultorio && tex.img && fresca ? 1 : 0
      st.cab += (alvo - st.cab) * Math.min(1, dt * (alvo ? 3 : 6))
      U.uK.value = st.cab
      const fb = m.faceBox()
      U.uPar.value.set(-(fb.c.x - 0.5) * 0.025, -(fb.c.y - 0.55) * 0.015)
      // The glasses come down from his forehead (0.65 s); the beard grows in over 1.4 s, a moment after them.
      const t = (now - st.desde) / 1000
      st.oculos = st.opts.oculos ? Math.min(1, Math.max(st.oculos, t / 0.65)) : aprox(st.oculos, 0, dt, 0.08)
      st.barba = st.opts.barba ? Math.min(1, Math.max(st.barba, (t - 0.3) / 1.4)) : aprox(st.barba, 0, dt, 0.1)
      // The clothes from his neck down (0.8 s); the cigar slides out of his mouth once the beard is in.
      st.terno = st.opts.terno ? Math.min(1, Math.max(st.terno, t / 0.8)) : aprox(st.terno, 0, dt, 0.1)
      st.charuto = st.opts.charuto ? Math.min(1, Math.max(st.charuto, (t - 1.2) / 0.6)) : aprox(st.charuto, 0, dt, 0.08)
      for (const k of ["oculos", "barba", "terno", "charuto"]) if (!st.opts[k] && st[k] < 0.01) st[k] = 0
      terno.colocar(st.terno)
      st.now = now
      st.dt = dt
    },
    desenhar(fase, R) {
      if (fase === "atras") {
        if (st.cab > 0.001) R.renderer.render(fundo, R.ortho)
        if (st.terno > 0 && m.faceLm) {
          R.renderer.render(terno.mesh, R.ortho)
          R.maosPorCima()
        }
        return
      }
      if (fase !== "segurado") return
      const cabeca = m.cabeca
      if (!cabeca) return
      // The glasses lowered off, or faded off when the dock turns them off.
      oculos.colocar(cabeca, st.opts.oculos ? st.oculos : st.oculos > 0 ? 1 : 0)
      oculos.oculos.visible = st.oculos > 0
      if (barba) {
        const cresce = st.opts.barba ? 1 - (1 - Math.max(0, st.barba)) ** 2 : 1
        barba.colocar(cabeca, m.faceLm, m.toScreen, R.headCam, cresce)
        barba.U.uAlfa.value = st.opts.barba ? Math.min(1, st.barba * 3) : st.barba
        barba.grupo.visible = barba.grupo.visible && st.barba > 0
      }
      R.renderer.getCurrentViewport(vp)
      charuto.colocar(barba?.ponto, cabeca, barba ? Math.max(0, st.charuto) : 0, st.now, st.dt, vp.w ? vp.w : 720)
      R.renderer.clearDepth()
      R.renderer.render(oculos.scene, R.headCam)
    },
    hud: () =>
      `consultório ${st.cab.toFixed(2)} · óculos ${st.oculos.toFixed(2)} · barba ${st.barba.toFixed(2)}${barba ? ` (${barba.triangulos} triângulos)` : " (sem barba)"} · terno ${st.terno.toFixed(2)} · charuto ${st.charuto.toFixed(2)}`,
    get estado() {
      return { terapeuta: { consultorio: st.cab, oculos: st.oculos, barba: st.barba, terno: st.terno, charuto: st.charuto } }
    },
  }
}
