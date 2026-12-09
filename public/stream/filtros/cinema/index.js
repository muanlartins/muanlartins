// Absolute Cinema (Luan, 2026-12-08: "conhece o meme do Absolute Cinema? Conseguimos fazer esse?"): the meme's
// picture made of his own camera. On a brass hit the box goes black and white like an old film still, hard contrast,
// grain and a dark vignette, "ABSOLUTE" on one side of his head and "CINEMA" on the other in white serif capitals,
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
  // The words: their height (of the box's), how far from his face and the box's edges (of its width).
  const LETRA = 0.105
  const FOLGA = 0.035
  const MARGEM = 0.035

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
          l = smoothstep(0.05, 0.9, l);
          l = l * l * (3.0 - 2.0 * l) * 0.5 + l * 0.5;
          l *= 1.0 + (hash(quadro) - 0.5) * 0.07;
          // The grain, new each frame of film, and now and then a scratch down the picture.
          l += (hash2(floor(uv * vec2(${W}.0, ${H}.0) / 1.5) + quadro * 7.13) - 0.5) * 0.11;
          float risco = step(0.95, hash(quadro + 0.5)) * (1.0 - smoothstep(0.0, 0.0012, abs(uv.x - hash(quadro + 1.7))));
          l = mix(l, 0.9, risco * 0.3);
          // The vignette.
          vec2 c = (uv - 0.5) * vec2(1.0, 0.82);
          l *= 1.0 - 0.45 * pow(clamp(length(c) * 1.35, 0.0, 1.0), 2.4);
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
  const FONTE = (px) => `400 ${px}px "Times New Roman", Times, Georgia, serif`
  function escrever() {
    const f = m.faceBox()
    // His face's middle and half width on the canvas (x across, y down).
    const cx = f.c.x * W
    const cy = (1 - f.c.y) * H
    const meia = Math.max(0.06, f.w / 2) * W
    const folga = FOLGA * W
    const margem = MARGEM * W
    ctx.clearRect(0, 0, W, H)
    ctx.textBaseline = "middle"
    ctx.fillStyle = "#fff"
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)"
    ctx.shadowBlur = H * 0.012
    // One size for both, the largest that fits each word in its side, but never past LETRA.
    const largura = (texto, px) => {
      ctx.font = FONTE(px)
      ctx.letterSpacing = "0px"
      return ctx.measureText(texto).width + px * 0.08 * (texto.length - 1)
    }
    const lados = [cx - meia - folga - margem, W - margem - (cx + meia + folga)]
    let px = LETRA * H
    for (const [texto, lado] of [["ABSOLUTE", lados[0]], ["CINEMA", lados[1]]]) {
      const w = largura(texto, px)
      if (lado > 0 && w > lado) px *= lado / w
    }
    px = Math.max(px, 0.045 * H)
    const wa = largura("ABSOLUTE", px)
    const wc = largura("CINEMA", px)
    // A side too narrow for its word (his face near an edge) has it as close to the edge as it goes.
    const xa = Math.max(cx - meia - folga - wa, margem)
    const xc = Math.min(cx + meia + folga, W - margem - wc)
    ctx.font = FONTE(px)
    ctx.letterSpacing = `${px * 0.08}px`
    ctx.textAlign = "left"
    ctx.fillText("ABSOLUTE", xa, cy)
    ctx.fillText("CINEMA", xc, cy)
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
