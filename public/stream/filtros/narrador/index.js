// Narrador: Luan as the match's TV narrator (2026-12-01, from the narrator short of 2026-11-24: "o fone na cabeça já
// fica sensacional, com o fundo de arena, talvez um barulho de torcida, um filtro no áudio pra ficar estourado igual
// microfone de narrador"). For when he narrates the viewers' matches, or any moment.
//
// - A broadcast headset on his head (fone.js), realistic (his call), dropping on as it comes on.
// - The booth behind him (the dock's "Cabine do estádio", on): the stadium seen through the booth's glass, the short's
//   picture (privado/narrador/cabine.jpg: an AI picture with a real competition's marks, so kept off the site), in
//   place of the wall where the body mask says he isn't, with its light wrapping round his edges and shifting a little
//   as he moves (depth).
// - The stadium's murmur under everything (the dock's "Torcida ao fundo", on), Rocket League's own crowd (its
//   SFX_BG_Crowd bank, sons.json), and the crowd roaring on every goal (the Partidas dock's "muanlartins-torcida", any
//   team's: a narrator's crowd cheers them all; and "muanlartins-campeonato", the viewers' matches he watches) or on
//   the dock's "Gol!".
// - His voice through a narrator's mic (the dock's "Voz de microfone", on): not here but in OBS, filters on the
//   Microfone source (brand/twitch/obs.py) that the dock turns on and off with this filter. No AI and no delay.

import { criarFone } from "./fone.js"

export const filtros = [
  {
    id: "narrador",
    nome: "Narrador",
    jogo: "Efeitos",
    desenho: "fone",
    sons: "narrador-",
    acoes: [["gol", "", "Gol!"]],
    opcoes: [
      ["cabine", "Cabine do estádio", true],
      ["torcida", "Torcida ao fundo", true],
      ["voz", "Voz de microfone", true],
    ],
  },
]

export async function criar(m) {
  const { THREE, GLSL_COMMON, VERT, quad, sfx } = m
  // ?fone=<key>:<value>,… changes the headset's places (fone.js's PADRAO) to fit it.
  const ajuste = Object.fromEntries(
    (m.q.get("fone") || "")
      .split(",")
      .map((kv) => kv.split(":"))
      .filter(([k, v]) => k && v !== undefined && Number.isFinite(Number(v)))
      .map(([k, v]) => [k, Number(v)]),
  )
  const fone = criarFone(THREE, m.roomEnv(), ajuste)
  const AMBIENTE = 0.55 // the murmur's gain (its file is at a loop's loudness, under his voice)
  const GOL = 0.9

  const st = { on: false, desde: 0, opts: { cabine: true, torcida: true }, cab: 0, maskOk: 0, amb: null, viu: 0 }

  // ---------- the booth ----------
  const tex = { cabine: null, pedido: false }
  function carregar() {
    if (tex.pedido) return
    tex.pedido = true
    new THREE.TextureLoader().load(
      m.q.get("cabine") || "privado/narrador/cabine.jpg",
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.minFilter = THREE.LinearMipmapLinearFilter
        tex.cabine = t
        U.uCab.value = t
        U.uCabAsp.value = t.image.width / t.image.height
      },
      undefined,
      (e) => m.fail("narrador: cabine", e?.message || e),
    )
  }
  const u = m.uniforms
  const U = {
    uCam: u.uCam, uMask: u.uMask, uCover: u.uCover, uTime: u.uTime, uAspect: u.uAspect, uMaskShift: u.uMaskShift,
    uCab: { value: null },
    uCabAsp: { value: 16 / 9 },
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
        uniform sampler2D uCab;
        uniform float uCabAsp, uK;
        uniform vec2 uMaskShift, uPar;
        // The booth's picture covering the box, a touch larger so it can shift with him.
        vec3 cabine(vec2 uv, float lod) {
          vec2 s = uAspect > uCabAsp ? vec2(1.0, uCabAsp / uAspect) : vec2(uAspect / uCabAsp, 1.0);
          vec2 p = (uv - 0.5) * s / 1.06 + 0.5 + uPar;
          return textureLod(uCab, p, lod).rgb;
        }
        void main() {
          vec3 cam = texture2D(uCam, camUv(vUv)).rgb;
          // Him (and his chair) where the mask says so, at both of the head's places since the mask's frame.
          float m0 = max(maskAt(vUv, 0.0), maskAt(vUv - uMaskShift, 0.0));
          float body = smoothstep(0.42, 0.78, m0);
          // The Klein wall (NVIDIA Broadcast's background) left in the mask's soft edge read as a blue halo round
          // him: where the edge's pixels are clearly bluer than red and green, the room takes them, and what
          // stays loses its blue excess.
          float azul = clamp((cam.b - max(cam.r, cam.g) - 0.06) * 5.0, 0.0, 1.0);
          float borda = 1.0 - smoothstep(0.8, 0.98, m0);
          body *= 1.0 - azul * borda;
          vec3 limpo = vec3(cam.rg, mix(cam.b, min(cam.b, max(cam.r, cam.g) + 0.04), borda));
          vec3 bg = cabine(vUv, 0.0);
          // The booth's light round his edges (its blur, the soft light of the stadium behind him), and him a little
          // cooler and darker, as the booth is lit.
          float edge = smoothstep(0.05, 0.4, maskAt(vUv, 3.0)) * (1.0 - smoothstep(0.55, 0.95, maskAt(vUv, 0.0)));
          vec3 wrap = cabine(vUv, 4.0);
          vec3 him = limpo * vec3(0.94, 0.96, 1.03) + wrap * edge * 0.35;
          vec3 c = mix(bg, him, body);
          gl_FragColor = vec4(mix(cam, c, uK), 1.0);
        }`,
    }),
  )

  // ---------- the crowd ----------
  function ambiente() {
    const quer = st.on && st.opts.torcida
    if (quer && !st.amb) {
      st.amb = sfx.play("narrador-torcida", { loop: true, gain: 0 })
      st.amb.set({ gain: AMBIENTE })
    } else if (!quer && st.amb) {
      st.amb.stop(1.2)
      st.amb = null
    }
  }
  function gol() {
    if (!st.on) return
    sfx.play("narrador-gol", { gain: GOL })
    st.golEm = performance.now()
  }
  // Every goal from the Partidas dock (obs-browser's events, only in OBS): the crowd roars for either team, in his
  // own matches ("muanlartins-torcida") and in the viewers' he watches as a spectator ("muanlartins-campeonato", the
  // Campeonato scene's: there the dock has no team of his to cheer).
  addEventListener("muanlartins-torcida", ({ detail }) => {
    if (detail?.tipo === "gol") gol()
  })
  addEventListener("muanlartins-campeonato", ({ detail }) => {
    try {
      if (JSON.parse(detail?.dados ?? "{}").tipo === "gol") gol()
    } catch {}
  })

  return {
    ligar() {
      if (st.on) return
      st.on = true
      st.desde = performance.now()
      carregar()
      ambiente()
    },
    desligar() {
      st.on = false
      st.cab = 0
      U.uK.value = 0
      ambiente()
    },
    opcoes(o) {
      st.opts = { ...st.opts, ...o }
      ambiente()
    },
    acao(id) {
      if (id === "gol") gol()
    },
    quer: () => ({ rosto: true, corpo: !!st.opts.cabine }),
    atualizar(now, dt) {
      // The booth fades in once there's a fresh mask, and out while there's none.
      const fresca = m.mascaraEm > now - 600
      const alvo = st.opts.cabine && tex.cabine && fresca ? 1 : 0
      st.cab += (alvo - st.cab) * Math.min(1, dt * (alvo ? 3 : 6))
      U.uK.value = st.cab
      // The stadium shifts against his head a little (it's far: a parallax of a few pixels).
      const fb = m.faceBox()
      U.uPar.value.set(-(fb.c.x - 0.5) * 0.025, -(fb.c.y - 0.55) * 0.015)
      if (m.headSeen) st.viu = now
    },
    desenhar(fase, R) {
      if (fase === "atras" && st.cab > 0.001) R.renderer.render(fundo, R.ortho)
      // The headset before the Santa hat, which sits over it.
      if (fase === "segurado") {
        const cabeca = m.cabeca
        if (!cabeca) return
        fone.colocar(cabeca, (performance.now() - st.desde) / 650)
        R.renderer.clearDepth()
        R.renderer.render(fone.scene, R.headCam)
      }
    },
    hud: () => `cabine ${st.cab.toFixed(2)} · torcida ${st.amb ? "tocando" : "parada"}`,
    get estado() {
      return { cabine: st.cab, torcida: !!st.amb }
    },
  }
}
