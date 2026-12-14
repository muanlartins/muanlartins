// Absolute Cinema (Luan, 2026-12-08: "conhece o meme do Absolute Cinema? Conseguimos fazer esse?"): the meme's
// picture made of his own camera. On a brass hit the box goes black and white like an old film still, hard contrast,
// grain and a dark vignette, "ABSOLUTE" small over a big "CINEMA" under his face in plain white capitals,
// and back to colour as the moment ends. Nothing of the meme's photo, only its look and its words.
//
// It only comes as a moment: the Efeitos dock's visit { filtro: "cinema", acao: "cinema", ate, desde } (its button,
// F8, or the gesture: both hands open, raised beside his head and far apart, which the page watches for whatever
// filter is on, gesto.js), with the layer zooming the camera to the whole screen in a game scene, like John's Lance
// ruim; off the dock's list. C in a browser plays one (`?modo=cinema`).

export const filtros = [{ id: "cinema", nome: "Absolute Cinema", jogo: "Efeitos", fora: true, teclas: { c: "cinema" } }]

export async function criar(m) {
  const { THREE, W, H } = m
  const clamp = THREE.MathUtils.clamp
  // The moment without `ate` (a key in a browser), s; the flash on the hit and the fade back to colour, s.
  const D0 = 5
  const FLASH = 0.28
  const SAI = 0.45
  // The words, as the meme has them: stacked under his face, "CINEMA" big (its width, of the box's height) with its
  // baseline near the bottom, "ABSOLUTE" a third its size just above; MARGEM keeps them off the box's sides.
  // Never over his mouth (Luan, 2026-12-14: "ABSOLUTE" crossed his chin at the live's framing, where his face sits
  // low in the box): the words start QUEIXO under his chin and shrink, down to MINIMO, to fit above BASE.
  const LARGO = 0.8
  const BASE = 0.965
  const MENOR = 0.34
  const MARGEM = 0.04
  const QUEIXO = 0.03
  const MINIMO = 0.12
  // From "ABSOLUTE"'s cap line to "CINEMA"'s baseline, in "CINEMA"'s size: its capitals (~0.71), the gap a fifth of
  // them, and "ABSOLUTE"'s capitals.
  const ALTURA = 0.71 * 1.21 + 0.71 * MENOR

  const u = m.uniforms
  const U = {
    uCam: u.uCam, uMask: u.uMask, uCover: u.uCover, uTime: u.uTime, uAspect: u.uAspect,
    uAmt: { value: 0 },
    uFlash: { value: 0 },
  }
  const filme = m.quad(
    new THREE.ShaderMaterial({
      uniforms: U,
      depthTest: false,
      depthWrite: false,
      vertexShader: m.VERT,
      fragmentShader: /* glsl */ `
        ${m.GLSL_COMMON}
        uniform float uAmt, uFlash;
        void main() {
          vec2 uv = vUv;
          vec3 cru = texture2D(uCam, camUv(uv)).rgb;
          // A film still: grey, its blacks and whites pushed out, a flicker 24 times a second.
          float quadro = floor(uTime * 24.0);
          // (His face is lifted before the curve: the camera's light leaves it a dark grey otherwise.)
          float l = pow(lum(cru), 0.72);
          l = smoothstep(0.08, 0.92, l);
          l = l * l * (3.0 - 2.0 * l) * 0.5 + l * 0.5;
          l *= 1.0 + (hash(quadro) - 0.5) * 0.07;
          // The grain, new each frame of film, and now and then a scratch down the picture.
          l += (hash2(floor(uv * vec2(${W}.0, ${H}.0) / 1.5) + quadro * 7.13) - 0.5) * 0.11;
          float risco = step(0.95, hash(quadro + 0.5)) * (1.0 - smoothstep(0.0, 0.0012, abs(uv.x - hash(quadro + 1.7))));
          l = mix(l, 0.9, risco * 0.3);
          // The vignette.
          vec2 c = (uv - 0.5) * vec2(1.0, 0.82);
          l *= 1.0 - 0.62 * pow(clamp(length(c) * 1.3, 0.0, 1.0), 2.0);
          vec3 col = mix(vec3(l), vec3(1.0), uFlash);
          gl_FragColor = vec4(mix(cru, clamp(col, 0.0, 1.0), uAmt), 1.0);
        }`,
    }),
  )

  // The words, drawn once a moment on a canvas the box's size, placed by his face at the hit.
  const tela = document.createElement("canvas")
  tela.width = W
  tela.height = H
  const ctx = tela.getContext("2d")
  const tex = new THREE.CanvasTexture(tela)
  tex.colorSpace = THREE.NoColorSpace
  const UT = { uTexto: { value: tex }, uA: { value: 0 } }
  const palavras = m.quad(
    new THREE.ShaderMaterial({
      uniforms: UT,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: m.VERT,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTexto;
        uniform float uA;
        varying vec2 vUv;
        void main() {
          vec4 t = texture2D(uTexto, vUv);
          gl_FragColor = vec4(t.rgb, t.a * uA);
        }`,
    }),
  )
  // The meme's plain sans serif (Roboto there; Segoe UI Semibold on Windows is the nearest at hand).
  const FONTE = (px) => `600 ${px}px "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
  function escrever() {
    const f = m.faceBox()
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = "#fff"
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)"
    ctx.shadowBlur = H * 0.01
    ctx.textAlign = "center"
    ctx.textBaseline = "alphabetic"
    ctx.font = FONTE(100)
    // his chin on the canvas (y down; faceBox is y up), and the room under it
    const queixo = (1 - (f.top.y - f.h)) * H
    const espaco = BASE * H - (queixo + QUEIXO * H)
    const big = Math.max(MINIMO * H, Math.min((100 * LARGO * H) / ctx.measureText("CINEMA").width, espaco / ALTURA))
    const small = big * MENOR
    ctx.font = FONTE(small)
    const largura = Math.max(LARGO * H, ctx.measureText("ABSOLUTE").width)
    // Under his face, but whole inside the box.
    const meio = clamp(f.c.x * W, MARGEM * W + largura / 2, W - MARGEM * W - largura / 2)
    const base = BASE * H
    ctx.font = FONTE(big)
    ctx.fillText("CINEMA", meio, base)
    // Its capitals are ~0.71 of the size: "ABSOLUTE" sits a fifth of that above them.
    ctx.font = FONTE(small)
    ctx.fillText("ABSOLUTE", meio, base - big * 0.71 * 1.21)
    tex.needsUpdate = true
  }

  // The moment: when it began and ends (performance.now()'s ms), the words written once his face is placed.
  let st = null

  function atualizar(now) {
    U.uAmt.value = 0
    U.uFlash.value = 0
    UT.uA.value = 0
    if (!st) return
    const t = (now - st.t0) / 1000
    const resta = (st.fim - now) / 1000
    if (resta <= 0) {
      st = null
      return
    }
    if (!st.escrito && (m.headSeen || t > 0.6)) {
      escrever()
      st.escrito = true
    }
    const sai = clamp(resta / SAI, 0, 1)
    U.uAmt.value = sai
    U.uFlash.value = 0.85 * (1 - clamp(t / FLASH, 0, 1)) ** 2
    UT.uA.value = st.escrito ? clamp((t - 0.06) / 0.12, 0, 1) * sai : 0
  }

  return {
    desligar() {
      st = null
      atualizar(performance.now())
    },
    // From the dock's visit (`ate`, when its moment ends; `desde`, when its sound began) or C in a browser.
    acao(id, now, extra) {
      if (id !== "cinema" || st) return
      const resta = extra?.ate != null ? extra.ate - Date.now() : D0 * 1000
      if (!(resta >= 500)) return
      const ja = extra?.desde != null ? clamp(Date.now() - extra.desde, 0, 1500) : 0
      st = { t0: now - ja, fim: now + resta, escrito: false }
    },
    quer: () => ({ rosto: true }),
    atualizar,
    desenhar(fase, R) {
      if (U.uAmt.value <= 0.003) return
      if (fase === "atras") R.renderer.render(filme, R.ortho)
      if (fase === "depoisFx" && UT.uA.value > 0.003) R.renderer.render(palavras, R.ortho)
    },
    ocupado: () => !!st,
    // The Santa hat's red would be the one colour in the picture.
    gorro: false,
    hud: () => (st ? `cinema · ${((st.fim - performance.now()) / 1000).toFixed(1)} s` : "cinema"),
    estado: {
      get cinema() {
        return st
      },
    },
  }
}
