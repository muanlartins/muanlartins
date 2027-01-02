// Shared by the overlays: the camera frame, the name plate, the mark and the
// Twitch chat. Plain script, no build: OBS loads these pages as they are.

const params = new URLSearchParams(location.search)
const SVG = "http://www.w3.org/2000/svg"

// Pages are laid out at 1920×1080 and scaled to the browser source's width, so
// they stay sharp on any canvas size.
const stage = document.querySelector(".stage")
if (stage) {
  const fit = () => (stage.style.transform = `scale(${innerWidth / 1920})`)
  fit()
  addEventListener("resize", fit)
}

// The Bomba's blast (bomba/tempo.js) shakes every page's stage: chuva.html, which plays it on the whole screen, writes it
// to the storage the sources share. Not a page inside another one, which its parent's stage already shakes.
if (stage && window === parent)
  addEventListener("storage", ({ key, newValue }) => {
    if (key !== "bomba:agora" || !newValue) return
    const { desde, cancelar } = JSON.parse(newValue)
    const falta = desde + 7900 - Date.now() // (tempo.js's T.explode)
    if (cancelar) stage.getAnimations().forEach((a) => a.id === "bomba" && a.cancel())
    else if (falta > -500) {
      const N = 44
      const passos = Array.from({ length: N + 1 }, (_, i) => {
        const k = 20 * (1 - i / N) ** 2
        return { translate: `${((i % 2 ? 1 : -1) * k).toFixed(1)}px ${(Math.sin(i * 2.3) * k).toFixed(1)}px` }
      })
      stage.animate(passos, { id: "bomba", duration: 2200, delay: Math.max(0, falta) })
    }
  })

/**
 * December's Christmas on the overlays (2026-11-15, with the Christmas goal): lights twinkling round every camera
 * frame and snow falling on the Klein ground of the screens that have it (Começando, Já volto, Fim, Conversa,
 * Anúncios, Respiração, the credits). By São Paulo's calendar; ?natal shows it any day, ?natal=0 hides it.
 */
const dezembroAgora = () => new Date().toLocaleDateString("en-US", { timeZone: "America/Sao_Paulo", month: "numeric" }) === "12"
const NATAL = params.get("natal") === "0" ? false : params.has("natal") || dezembroAgora()
// OBS left open over the turn of the month kept its pages in December (2027-01-01): when December comes or goes, an
// overlay loads again to change clothes, but never with the live or the recording on (then, once they end).
if (window.obsstudio?.getStatus && !params.has("natal")) {
  setInterval(() => {
    if (dezembroAgora() === NATAL) return
    window.obsstudio.getStatus((s) => s && !s.streaming && !s.recording && location.reload())
  }, 60000)
}

/** Twitch channel whose chat the overlays show (?canal=). */
const CHANNEL = (params.get("canal") || "muanlartins").toLowerCase()

/**
 * Draws the camera frame around `hole`, an element placed and sized exactly
 * where the camera is. The band sits outside it, `band` px wide. Its top-left
 * and bottom-right corners are cut at 45° (the mark's 180° symmetry); the cut
 * is 2 × band, the most that still covers the camera's corners, which OBS
 * draws square underneath. On the Klein ground, `fill` darkens the band to navy
 * so it still reads as a frame.
 *
 * The returned element has glint(), to catch the eye now and then: a sheen
 * crossing the band at 45°, from the top-left cut to the bottom-right one.
 */
function frame(hole, { band = 12, fill = "#002fa7" } = {}) {
  const w = hole.offsetWidth
  const h = hole.offsetHeight
  const t = band
  const cut = 2 * t
  // A band of even width: the inner cut is the outer one moved t inwards along the diagonal.
  const innerCut = cut - 2 * t + t * Math.SQRT2
  const octagon = (x0, y0, x1, y1, c) =>
    `M${x0 + c} ${y0}H${x1}V${y1 - c}L${x1 - c} ${y1}H${x0}V${y0 + c}Z`
  const outer = octagon(-t, -t, w + t, h + t, cut)
  const inner = octagon(0, 0, w, h, innerCut)
  const middle = octagon(-t / 2, -t / 2, w + t / 2, h + t / 2, (cut + innerCut) / 2)

  // Each streak is a bright head with two fading tails behind it, all ending at the same point.
  const tails = [
    [70, 1],
    [180, 0.45],
    [340, 0.15],
  ]
  const streak = (color, start) =>
    tails
      .map(
        ([length, opacity]) =>
          `<path class="streak" d="${middle}" pathLength="1000" fill="none" stroke="${color}" stroke-opacity="${opacity}"
            stroke-width="${t * 0.34}" stroke-dasharray="${length} ${1000 - length}"
            style="--from:${start + length - tails[0][0]}"/>`,
      )
      .join("")

  // The glint's sheen runs along x + y = constant, SHEEN px across, in a rect that slides along the diagonal.
  const SHEEN = 90
  const reach = w + h + 4 * t

  const uid = `f${Math.random().toString(36).slice(2, 8)}`
  const el = document.createElement("div")
  el.className = "frame"
  el.style.cssText = `left:${hole.offsetLeft}px;top:${hole.offsetTop}px;width:${w}px;height:${h}px`
  // The frame stacks where its page put the hole: a page that lifts the hole over its screens (Campeonato's pause and
  // post-game, the post-credits' wipe) means the frame, the hole itself being an empty box. Without it the frame sat
  // under those screens, whose square holes left the camera's corners showing (2026-12-11).
  const z = getComputedStyle(hole).zIndex
  if (z !== "auto") el.style.zIndex = z
  el.innerHTML = `<svg xmlns="${SVG}" width="${w}" height="${h}">
    <defs>
      <pattern id="${uid}l" width="12" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 0L12 12M0 12L12 0" stroke="#85a7ff" stroke-opacity="0.3" stroke-width="1"/>
      </pattern>
      <clipPath id="${uid}c"><path d="${outer}${inner}" clip-rule="evenodd"/></clipPath>
      <linearGradient id="${uid}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${SHEEN}" y2="${SHEEN}">
        <stop offset="0" stop-color="#f4f5f7" stop-opacity="0"/>
        <stop offset="0.5" stop-color="#f4f5f7" stop-opacity="0.9"/>
        <stop offset="1" stop-color="#f4f5f7" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${outer}${inner}" fill="${fill}" fill-rule="evenodd"/>
    <g clip-path="url(#${uid}c)">
      <rect x="${-t}" y="${-t}" width="${w + 2 * t}" height="${h + 2 * t}" fill="url(#${uid}l)"/>
      ${streak("#f4f5f7", 0)}${streak("#85a7ff", -500)}
      <rect class="glint" x="${-reach}" y="${-reach}" width="${2 * reach}" height="${2 * reach}" fill="url(#${uid}g)"/>
    </g>
    <path d="${inner}" fill="none" stroke="#85a7ff" stroke-opacity="0.7" stroke-width="1.5"/>
  </svg>`
  hole.after(el)
  if (NATAL) acender(el, middle, t)

  // The sheen spans x + y = SHEEN ± SHEEN, moved by 2 × the translation. The band runs from the top-left
  // cut, x + y = 0, to the bottom-right one, x + y = w + h: start wholly before it and end wholly past it.
  const glint = el.querySelector(".glint")
  const from = -SHEEN - t
  const to = (w + h) / 2 + t
  // At rest it waits off the band, where the animation starts and returns to.
  glint.style.transform = `translate(${from}px, ${from}px)`
  el.glint = () =>
    glint.animate([{ transform: `translate(${from}px, ${from}px)` }, { transform: `translate(${to}px, ${to}px)` }], {
      duration: 1300,
      easing: "cubic-bezier(0.65, 0, 0.35, 1)",
    })
  return el
}

/**
 * The Grinch camera filter steals the lights: while it's the one on (the Filtros dock tells every source, obs-browser's
 * emit_event "muanlartins-filtro", on each click and every 4 s), the frames' lights are out (`html.grinch`, stream.css).
 */
let ouvindoOGrinch = false
function apagaComOGrinch() {
  if (ouvindoOGrinch) return
  ouvindoOGrinch = true
  addEventListener("muanlartins-filtro", ({ detail }) => {
    if (typeof detail?.filtro === "string") document.documentElement.classList.toggle("grinch", detail.filtro === "grinch")
  })
}

/**
 * Christmas lights along a frame's band (`d`, its middle line; `t`, its width): a string of bulbs hanging a little in
 * and out in turn, each with its glow, in three groups that twinkle out of step.
 */
function acender(el, d, t) {
  apagaComOGrinch()
  const svg = el.querySelector("svg")
  const uid = `l${Math.random().toString(36).slice(2, 8)}`
  const CORES = ["#ff4d4d", "#ffd23f", "#3ddc97", "#85a7ff", "#ff9f43"]
  const fio = document.createElementNS(SVG, "path")
  fio.setAttribute("d", d)
  fio.setAttribute("fill", "none")
  fio.setAttribute("stroke", "#0b1f4d")
  fio.setAttribute("stroke-width", Math.max(1.2, t * 0.12))
  svg.append(fio)
  const total = fio.getTotalLength()
  const n = Math.max(8, Math.round(total / Math.max(26, t * 2.4)))
  const defs = CORES.map(
    (c, i) => `<radialGradient id="${uid}${i}"><stop offset="0" stop-color="${c}" stop-opacity="0.75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`,
  )
  const grupos = [[], [], []]
  for (let i = 0; i < n; i++) {
    const s = (i * total) / n
    const p = fio.getPointAtLength(s)
    const q = fio.getPointAtLength((s + 1) % total)
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1
    // Outwards: the band runs clockwise on screen, so out is the tangent turned a quarter to the left.
    const nx = (q.y - p.y) / len, ny = -(q.x - p.x) / len
    const out = (i % 2 ? 0.28 : -0.12) * t
    const x = p.x + nx * out, y = p.y + ny * out
    const ang = (Math.atan2(ny, nx) * 180) / Math.PI + (i % 2 ? 0 : 180)
    const cor = i % CORES.length
    grupos[i % 3].push(
      `<circle cx="${x}" cy="${y}" r="${t * 0.95}" fill="url(#${uid}${cor})"/>` +
        `<g transform="translate(${x} ${y}) rotate(${ang})"><rect x="${-t * 0.2}" y="${-t * 0.12}" width="${t * 0.14}" height="${t * 0.24}" fill="#0b1f4d"/>` +
        `<ellipse cx="${t * 0.22}" cy="0" rx="${t * 0.28}" ry="${t * 0.19}" fill="${CORES[cor]}"/>` +
        `<ellipse cx="${t * 0.26}" cy="${-t * 0.06}" rx="${t * 0.09}" ry="${t * 0.05}" fill="#fff" fill-opacity="0.7"/></g>`,
    )
  }
  svg.insertAdjacentHTML("beforeend", `<defs>${defs.join("")}</defs>` + grupos.map((g, i) => `<g class="luzes luzes-${i}">${g.join("")}</g>`).join(""))
}

/**
 * The Christmas goal (the Pix API's GET /metas, public): how full it is, 0 → 1, or null while no Christmas goal is on
 * screen. Asked once a minute by whoever wants it (the snow bank), one request for the whole page; and one for all of
 * OBS's sources, which share the site's storage: a page whose minute comes takes what another asked less than a minute
 * ago (about ten overlays have snow, and each asked on its own until 2026-12-02).
 */
const NATAL_PIX_API = params.get("pix") ?? "https://g2x6kdnhr0.execute-api.us-east-1.amazonaws.com"
const metaDeNatal = { cheia: null, ouvintes: [] }
function seguirMetaDeNatal(fn) {
  metaDeNatal.ouvintes.push(fn)
  if (metaDeNatal.ouvintes.length > 1) return fn(metaDeNatal.cheia)
  const GUARDADA = `natal:metas:${NATAL_PIX_API}`
  const ler = async () => {
    try {
      const guardada = JSON.parse(localStorage.getItem(GUARDADA) ?? "null")
      if (guardada && Date.now() - guardada.em < 55000) {
        metaDeNatal.cheia = guardada.cheia
        for (const f of metaDeNatal.ouvintes) f(metaDeNatal.cheia)
        return
      }
    } catch {}
    try {
      const { meta } = await (await fetch(`${NATAL_PIX_API}/metas`, { signal: AbortSignal.timeout(8000) })).json()
      metaDeNatal.cheia = meta?.tema === "natal" && meta.alvo > 0 ? Math.min(1, (meta.arrecadado ?? 0) / meta.alvo) : null
    } catch {
      return // offline: the bank keeps what it had
    }
    try {
      localStorage.setItem(GUARDADA, JSON.stringify({ em: Date.now(), cheia: metaDeNatal.cheia }))
    } catch {}
    for (const f of metaDeNatal.ouvintes) f(metaDeNatal.cheia)
  }
  const n = Number(params.get("neve"))
  if (params.has("neve") && Number.isFinite(n)) {
    // ?neve=0.6 sets the goal's fill by hand, to see the bank at any height.
    metaDeNatal.cheia = Math.min(1, Math.max(0, n))
    return fn(metaDeNatal.cheia)
  }
  ler()
  setInterval(ler, 60000)
}

/**
 * Calls `fn` now and then every `ms` while this source is on the air in OBS, but only every `foraMs` while it isn't:
 * OBS keeps hidden browser sources running (`shutdown: False` in brand/twitch/obs.py), so a scene nobody was seeing
 * kept asking the APIs every few seconds for the whole live (2026-12-02). Coming on the air asks at once. `cena`, the
 * scene's name, covers a reload while it's on, which OBS says nothing about. Outside OBS it's always on the air.
 */
function aCada(fn, ms, { foraMs = 30000, cena } = {}) {
  let noAr = !window.obsstudio
  let ultima = 0
  const chamar = () => {
    ultima = Date.now()
    fn()
  }
  addEventListener("obsSourceActiveChanged", ({ detail }) => {
    noAr = !!detail?.active
    if (noAr) chamar()
  })
  try {
    if (cena) window.obsstudio?.getCurrentScene?.((c) => c?.name === cena && (noAr = true))
  } catch {}
  chamar()
  setInterval(() => (noAr || Date.now() - ultima >= foraMs) && chamar(), ms)
}

/**
 * Heavy scenes load only when they come on (2026-12-18, Luan: "evitar carregamentos ou que páginas consumam nossos
 * recursos quando não estão sendo usadas"). OBS shuts their page down while no scene shows it ("Shutdown source when
 * not visible", OFF_AIR_SHUTDOWN in brand/twitch/obs.py) and opens it again when one does. The switch to such a scene
 * closes the Cortina (cortina.html, over every scene) at once, cuts to the scene under it, and the page loads there;
 * the Cortina opens once every heavy page of the scene says it's ready (`carga` below). The Efeitos dock runs the switch.
 *
 * OBS tells a page it came on the air (obsSourceActiveChanged), but says nothing to one that opened already on the
 * air, as these now do, and a page that listens only after its first `await` misses even that. So the event is
 * caught here, before any page code, and `noArDa` also asks OBS which scene is on (getCurrentScene: the source needs
 * page permissions of at least "Read access to user information", level 2) and reads `obs:programa`, the scene on
 * the air as the Efeitos dock writes it on every switch.
 */
const obsAtivo = { sim: null, ouvintes: new Set() }
addEventListener("obsSourceActiveChanged", ({ detail }) => {
  obsAtivo.sim = !!detail?.active
  for (const f of obsAtivo.ouvintes) f()
})

/**
 * Whether this source is on the air: `.sim` now, and `fn(sim)` on every change. `cena` is the scene's name or a
 * RegExp for it, for the reload case above; OBS's own event decides once it has come. Outside OBS, always on the air.
 */
function noArDa(cena, fn = () => {}) {
  const casa = (nome) => (typeof cena === "string" ? nome === cena : cena.test(nome ?? ""))
  const fora = !window.obsstudio
  let programa = null
  const estado = { sim: fora }
  const ver = () => {
    const sim = fora || (obsAtivo.sim ?? (programa != null && casa(programa)))
    if (sim === estado.sim) return
    estado.sim = sim
    fn(sim)
  }
  obsAtivo.ouvintes.add(ver)
  if (!fora) {
    const doDock = (texto) => {
      try {
        const v = JSON.parse(texto || "null")
        // a day-old one is a dock that isn't running: no use
        if (v?.cena && Date.now() - v.em < 12 * 3600e3) programa = v.cena
      } catch {}
    }
    doDock(localStorage.getItem("obs:programa"))
    addEventListener("storage", (e) => e.key === "obs:programa" && (doDock(e.newValue), ver()))
    addEventListener("obsSceneChanged", ({ detail }) => {
      if (detail?.name) programa = detail.name
      ver()
    })
    try {
      window.obsstudio.getCurrentScene?.((c) => {
        if (c?.name) programa = c.name
        ver()
      })
    } catch {}
    ver()
  }
  return estado
}

/** The page as the dock and the Cortina name it: its file and query, as in its OBS source's URL ("tribunal.html?fundo"). */
const paginaDaCena = () => location.pathname.split("/").pop() + location.search

/**
 * This page's loading, for the Cortina, which shows it while the page loads under it: `passo(texto, fracao)` as it
 * goes (fracao 0 → 1), `chegou(nome)` for each person who comes in, `pronta()` once all is there. `ar` is the page's
 * `noArDa`. Ready isn't the moment the files are in: the first frames on the air compile the shaders and send the
 * textures, so after `pronta()` the page is ready once it has drawn on the air 8 frames in a row under 40 ms (5 s at most).
 * Written to `cena:carga:<page>`, with `inicio`, when this load began, so the Cortina never takes an older load's.
 */
function carga(ar) {
  const chave = `cena:carga:${paginaDaCena()}`
  const estado = { inicio: Math.round(performance.timeOrigin), fase: "carregando", fracao: 0, passo: "", nomes: [], em: 0 }
  let marcado = false
  const salvar = () => {
    if (marcado) return
    marcado = true
    setTimeout(() => {
      marcado = false
      estado.em = Date.now()
      try {
        localStorage.setItem(chave, JSON.stringify(estado))
      } catch {}
    }, 120)
  }
  salvar()
  const api = {
    passo(texto, fracao) {
      if (estado.fase === "pronta") return api
      estado.passo = texto
      if (fracao != null) estado.fracao = Math.max(estado.fracao, Math.min(1, fracao))
      salvar()
      return api
    },
    chegou(nome) {
      if (estado.fase === "pronta" || !nome) return api
      estado.nomes = [...estado.nomes.filter((n) => n !== nome), nome].slice(-12)
      salvar()
      return api
    },
    pronta() {
      if (estado.fase !== "carregando") return api
      estado.fase = "aquecendo"
      estado.fracao = Math.max(estado.fracao, 0.95)
      salvar()
      let antes = 0
      let seguidos = 0
      let desde = 0
      const quadro = (agora) => {
        if (!ar.sim) {
          antes = 0
          seguidos = 0
          return requestAnimationFrame(quadro)
        }
        desde ||= agora
        if (antes) seguidos = agora - antes < 40 ? seguidos + 1 : 0
        antes = agora
        if (seguidos >= 8 || agora - desde > 5000) {
          estado.fase = "pronta"
          estado.fracao = 1
          return salvar()
        }
        requestAnimationFrame(quadro)
      }
      requestAnimationFrame(quadro)
      return api
    },
  }
  return api
}

/**
 * Waits for the Cortina to be on the screen before a heavy page starts its 3D (2026-12-29): the work takes over the GPU
 * process every page shares, and the Cortina, told in time to close, couldn't draw a frame for 2 s, the bare scene
 * showing meanwhile. 1.5 s from the page's start at most (no Cortina, or a reload with the scene on); outside OBS,
 * nothing to wait for.
 */
function cortinaFechada() {
  if (!window.obsstudio) return Promise.resolve()
  return new Promise((ok) => {
    const ver = (texto) => {
      try {
        const e = JSON.parse(texto || "null")
        // (from before the page opened too: the browser may take longer to start than the Cortina to close)
        if (e?.fase === "fechada" && Date.now() - e.em < 5000) ok()
      } catch {}
    }
    addEventListener("storage", (e) => e.key === "cortina:estado" && ver(e.newValue))
    ver(localStorage.getItem("cortina:estado"))
    setTimeout(ok, Math.max(0, 1500 - performance.now()))
  })
}

/**
 * A 3D page's screen held until its shaders are built (2026-12-29). Drawn while it loads, each new material's shader is
 * built on the spot, and asking OBS's browser for it stops the one GPU process every page shares: opening the Aula froze
 * the Cortina, the stand and the camera filters with it, up to 9 s in a row. So `render` (three.js's) draws nothing on the
 * screen (its render targets go on) until the page calls what this returns, `await acender([cena, camera], …)`, once
 * all is in: the shaders are built in the background, then it draws. Under the Cortina nobody sees the wait. 27 s from
 * here it draws anyway.
 */
function segurarDesenho(render) {
  const desenhar = render.render
  const soltar = () => (render.render = desenhar)
  const limite = setTimeout(soltar, 27000)
  render.render = (cena, camera) => {
    if (render.getRenderTarget() !== null) return desenhar.call(render, cena, camera)
    // what drawing leaves behind and the pages read: where everything is
    cena.updateMatrixWorld()
    if (camera.parent === null) camera.updateMatrixWorld()
  }
  return async (...pares) => {
    try {
      await Promise.race([Promise.all(pares.map(([cena, camera]) => render.compileAsync(cena, camera))), new Promise((ok) => setTimeout(ok, 10000))])
    } catch {
      // a lost context: the first frames build them
    }
    clearTimeout(limite)
    soltar()
  }
}

/**
 * Snow falling on `el` (a Klein ground, inside its clip): flakes near and far, swaying as they fall, at 30 a
 * second, only while the page is shown. They settle along the bottom into a bank, as on the site
 * (components/site/december.tsx), which grows with the Christmas goal (2026-12-01): a dusting with the goal empty,
 * about 60 px when it's full (higher drifts here and there); a Pix raises its cap, and the snow falling fills it up over a minute or
 * two. Behind everything on the page, like the ground itself.
 */
function neve(el, { flocos = 140 } = {}) {
  const c = document.createElement("canvas")
  c.className = "neve"
  el.append(c)
  const ctx = c.getContext("2d")
  const W = (c.width = el.offsetWidth || 1920)
  const H = (c.height = el.offsetHeight || 1080)
  const floco = (emQualquerLugar) => {
    const z = Math.random() ** 1.6
    return { x: Math.random() * W, y: emQualquerLugar ? Math.random() * H : -8, z, r: 1.8 + z * 4.4, v: 24 + z * 66, f: Math.random() * 6.3, a: 0.4 + z * 0.5, s: 10 + Math.random() * 26 }
  }
  const todos = Array.from({ length: flocos }, () => floco(true))

  // The bank: a height per 4 px column, up to a wavy cap so it never lies flat.
  const COL = 4
  const n = Math.ceil(W / COL) + 1
  const semente = Math.random() * 100
  const onda = Array.from({ length: n }, (_, i) => 1 + 0.28 * Math.sin(i * 0.035 + semente) + 0.14 * Math.sin(i * 0.11 + semente * 2))
  const BASE = 10 // the dusting, goal or not
  const CHEIA = 46 // what a full goal adds: about 60 px, never over what sits low on the screens
  let alto = BASE
  const banco = onda.map((o) => alto * o * 0.85)
  // The first reading lays the bank down at once, as it stands (a page that just opened shouldn't start bare); later
  // ones only move its cap, and the falling snow catches up.
  let primeira = true
  seguirMetaDeNatal((cheia) => {
    alto = BASE + CHEIA * (cheia ?? 0)
    if (primeira) for (let i = 0; i < n; i++) banco[i] = Math.max(banco[i], alto * onda[i] * 0.9)
    primeira = false
  })
  const assentar = (x, quanto) => {
    const centro = Math.round(x / COL)
    for (let k = -3; k <= 3; k++) {
      const i = centro + k
      if (i < 0 || i >= n) continue
      const teto = alto * onda[i]
      // Far under its cap (a Pix just came), the snow piles up faster.
      const pressa = banco[i] < teto * 0.75 ? 3 : 1
      banco[i] = Math.min(teto, banco[i] + quanto * pressa * Math.exp(-(k * k) / 4))
    }
  }

  let antes = performance.now()
  function cair(agora) {
    requestAnimationFrame(cair)
    const dt = Math.min(0.1, (agora - antes) / 1000)
    if (dt < 1 / 31) return
    antes = agora
    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = "#f4f5f7"
    for (const p of todos) {
      p.y += p.v * dt
      p.f += dt * (0.5 + p.z)
      p.x += Math.sin(p.f) * p.s * dt
      const i = Math.round(p.x / COL)
      if (p.y >= H - (banco[i] ?? 0)) {
        if (i >= 0 && i < n) assentar(p.x, 3 + p.r * 1.5)
        Object.assign(p, floco(false))
      } else if (p.x < -10 || p.x > W + 10) Object.assign(p, floco(false))
      ctx.globalAlpha = p.a
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fill()
    }
    // A goal ended (or a new one began lower): the bank sinks back to its cap, slowly.
    for (let i = 0; i < n; i++) {
      const teto = alto * onda[i]
      if (banco[i] > teto) banco[i] = Math.max(teto, banco[i] - 6 * dt)
    }
    // A little smoothing keeps it soft, as snow lies.
    for (let i = 1; i < n - 1; i++) banco[i] += ((banco[i - 1] + banco[i + 1]) / 2 - banco[i]) * Math.min(1, 1.5 * dt)
    ctx.globalAlpha = 0.94
    ctx.beginPath()
    ctx.moveTo(0, H)
    for (let i = 0; i < n; i++) ctx.lineTo(i * COL, H - banco[i])
    ctx.lineTo(W, H)
    ctx.closePath()
    ctx.fill()
    // Its top edge in light blue, so it reads as a drift on the Klein, not a white bar.
    ctx.globalAlpha = 0.6
    ctx.strokeStyle = "#85a7ff"
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < n; i++) ctx[i ? "lineTo" : "moveTo"](i * COL, H - banco[i])
    ctx.stroke()
  }
  requestAnimationFrame(cair)
}
if (NATAL) for (const g of document.querySelectorAll(".ground")) if (!g.closest("[data-sem-neve]")) neve(g)

/** Santa's hat on its own (the stand's `touca`; the site's SantaHat in components/site/december.tsx), for the mark. */
const TOUCA = `<svg xmlns="${SVG}" viewBox="3.6 -9.2 21 13.2" aria-hidden="true"><g stroke="#001447" stroke-width="0.8" stroke-linejoin="round"><path fill="#e03131" d="M6.4 1.6 C6.8 -3.6 10.6 -6.6 14.8 -6.9 C17.8 -7.1 20.4 -5.8 22 -3.9 L18 1.6 Z"/><path fill="#f4f5f7" d="M5.4 0.6 H18.6 A1.4 1.4 0 0 1 18.6 3.4 H5.4 A1.4 1.4 0 0 1 5.4 0.6 Z"/><circle fill="#f4f5f7" cx="22.2" cy="-3.6" r="2"/></g></svg>`

/**
 * December: the hat on a name plate's mark, as the site's header wears it (its corner over the mark's, tilted back).
 * Beside the plate rather than in it, since the plate's clip would cut its top off; it drops on once the plate has
 * wiped in. It follows the plate when a page moves it afterwards (Respiração centres its plate once it knows its width:
 * until 2026-12-04 the hat stayed where the plate had started, alone in the bottom-left corner).
 */
function toucaNaPlaca(el) {
  if (el.nextElementSibling?.classList.contains("touca-placa")) return
  const touca = document.createElement("div")
  touca.className = "touca-placa"
  touca.innerHTML = TOUCA
  el.after(touca)
  const pôr = () => {
    const img = el.querySelector("img")
    const s = img.offsetWidth || 40
    Object.assign(touca.style, {
      left: `${el.offsetLeft + img.offsetLeft - (7 / 32) * s}px`,
      top: `${el.offsetTop + img.offsetTop - (13 / 32) * s}px`,
      width: `${(34 / 32) * s}px`,
    })
  }
  requestAnimationFrame(pôr)
  new MutationObserver(pôr).observe(el, { attributes: true, attributeFilter: ["style"] })
}

/**
 * December: the hat on the big mark that draws itself (Começando, Já volto, the credits), placed on mark.svg's own
 * drawing the way the header places it on the small mark. Returns pôr(t), 0 → 1: dropping on as the mark draws in,
 * popping off as it draws out (the page's loop says when).
 */
function toucaNaMarca(el) {
  el.style.position = "relative"
  const touca = document.createElement("div")
  touca.className = "touca-marca"
  touca.innerHTML = TOUCA
  el.append(touca)
  return (t) => {
    const k = Math.min(1, Math.max(0, t))
    // Down from above with a little bounce, fading in; the reverse going.
    const cai = 1 - k
    const quique = Math.sin(k * Math.PI) * 0.12
    touca.style.opacity = String(Math.min(1, k * 2.5))
    touca.style.transform = `translateY(${-cai * 60 - quique * 20}%) rotate(-14deg)`
  }
}

/** Days to Christmas, in São Paulo, as the screens say it in December (a draft of Luan's copy). */
function contagemDeNatal(agora = Date.now()) {
  const [a, m, d] = new Date(agora).toLocaleDateString("sv", { timeZone: "America/Sao_Paulo" }).split("-").map(Number)
  if (m !== 12) return null
  const hoje = Date.UTC(a, m - 1, d)
  const dias = (dia) => Math.round((Date.UTC(a, 11, dia) - hoje) / 86400000)
  if (d < 24) return `Faltam ${dias(25)} dias pro Natal`
  if (d === 24) return "Amanhã é Natal!"
  if (d === 25) return "Feliz Natal!"
  if (d < 31) return `Faltam ${dias(32)} ${dias(32) === 1 ? "dia" : "dias"} pro Ano Novo`
  return "Hoje tem virada!"
}

/**
 * The name plate: the small mark and a line of text, on the frame's bottom
 * edge. Returns attention(), which wipes the line out and back in.
 */
function plate(el, html) {
  el.classList.add("plate")
  el.innerHTML = `<img src="/brand/mark-small-clear.svg" alt=""><span class="line">${html}</span>`
  const line = el.querySelector(".line")
  if (NATAL) toucaNaPlaca(el)
  return () => {
    line.classList.remove("swap")
    void line.offsetWidth
    line.classList.add("swap")
  }
}

/** Rocket League's ranks, as the emblems in /ranks/ are named. Divisions (I–IV) don't apply to the first and last. */
const RANKS = [
  ["unranked", "Sem ranque"],
  ...["bronze", "silver", "gold", "platinum", "diamond", "champion", "grand-champion"].flatMap((tier, t) =>
    ["I", "II", "III"].map((n, i) => [
      `${tier}-${i + 1}`,
      `${["Bronze", "Prata", "Ouro", "Platina", "Diamante", "Campeão", "Grande Campeão"][t]} ${n}`,
    ]),
  ),
  ["supersonic-legend", "Lenda Supersônica"],
]
const DIVISIONS = ["I", "II", "III", "IV"]
const rankName = (tier) => (RANKS.find(([id]) => id === tier) || [, tier])[1]
const hasDivisions = (tier) => tier !== "unranked" && tier !== "supersonic-legend"

/**
 * The record plate: the rank of the mode being played, with the mode and its
 * points (MMR) under it, and the day's wins and losses in that mode, on the frame's top edge, flush right, the name plate turned 180°.
 * It shows what the "Partidas" dock (partidas.html) sends through OBS
 * (obs-browser's emit_event), and hides when nothing has come for a minute.
 * Without a `hole` the page places it (palco.html, in the left column); `linhaCurta` keeps it to one line, the
 * mode and points taking a turn on the record's line.
 */
function recordPlate(el, hole, band, { linhaCurta = false } = {}) {
  el.classList.add("plate", "turned")
  el.hidden = true
  el.innerHTML = `<img alt=""><span class="rank"></span><span class="line"></span>`
  const [emblem, rank, line] = el.children
  const place = () => {
    if (!hole) return
    el.style.left = `${hole.offsetLeft + hole.offsetWidth + band - el.offsetWidth}px`
    el.style.top = `${hole.offsetTop - band - 26}px`
  }
  let state, lines = [], shown = 0, heard = 0
  const write = (text) => {
    line.classList.remove("swap")
    void line.offsetWidth
    line.classList.add("swap")
    // The swap wipes the line out at 45% of its 0.7 s; the new text goes in then.
    setTimeout(() => ((line.innerHTML = text), place()), 315)
  }
  addEventListener("muanlartins-partidas", ({ detail }) => {
    heard = Date.now()
    const before = JSON.stringify(state)
    state = detail
    const { show, mode, tier, division, mmr, wins, losses, streak, points } = state
    // Set on every message, so the plate comes back after a silence hid it, even with nothing new.
    el.hidden = !show || (!tier && !wins && !losses)
    if (JSON.stringify(state) === before) return
    emblem.hidden = !tier
    if (tier) emblem.src = `/ranks/${tier}.webp`
    rank.innerHTML =
      (tier ? `${rankName(tier)}${hasDivisions(tier) && division ? ` <small>div ${DIVISIONS[division - 1]}</small>` : ""}` : "") +
      `<span class="points">Ranqueada ${mode}${mmr != null ? ` · ${mmr} pts` : ""}</span>`
    lines = [`Hoje ${wins}V <span class="accent">·</span> ${losses}D`]
    // A one-line plate (palco.html's column) has no room under the rank: the mode and its points take a turn instead.
    if (linhaCurta) lines.push(`${mode}${mmr != null ? ` <span class="accent">·</span> ${mmr} pts` : ""}`)
    if (streak >= 2) lines.push(`${streak} vitórias seguidas`)
    if (points) lines.push(`${points > 0 ? "+" : ""}${points} pts hoje`)
    line.innerHTML = lines[0]
    shown = 0
    place()
  })
  // Every 5 s, when the day has a streak to tell, the line swaps between the record and the streak.
  setInterval(() => {
    if (lines.length > 1) write(lines[(shown = (shown + 1) % lines.length)])
    if (Date.now() - heard > 60000) el.hidden = true
  }, 5000)
}

/** Valorant's competitive tiers by Riot's number (3 Iron 1 … 27 Radiant), as the emblems in /ranks/valorant/ are named. */
const VALORANT_TIERS = [
  ...["iron", "bronze", "silver", "gold", "platinum", "diamond", "ascendant", "immortal"].flatMap((tier, t) =>
    [1, 2, 3].map((n) => [
      `${tier}-${n}`,
      `${["Ferro", "Bronze", "Prata", "Ouro", "Platina", "Diamante", "Ascendente", "Imortal"][t]} ${n}`,
    ]),
  ),
  ["radiant", "Radiante"],
]
const valorantTier = (tier) => (tier >= 3 ? VALORANT_TIERS[tier - 3] : null)
const VALORANT_MAPS = { Ascent: "Ascent", Bonsai: "Split", Canyon: "Fracture", Duality: "Bind", Foxtrot: "Breeze",
  Jam: "Lotus", Juliett: "Sunset", Pitt: "Pearl", Port: "Icebox", Triad: "Haven", Infinity: "Abyss", Rook: "Corrode",
  Plummet: "Summit", Range: "Range", RangeV2: "Range", HURM_Alley: "District", HURM_Bowl: "Kasbah", HURM_Helix: "Drift",
  HURM_HighTide: "Glitch", HURM_Yard: "Piazza" } // Riot's code names (valorant-api.com/v1/maps)

/**
 * The record plate in Valorant's scene (palco.html?jogo=valorant), the same plate as Rocket League's: Luan's rank,
 * the queue and the map, and the day's wins and losses in competitive, or the score while a match is on. It hears
 * scripts/valorant.py on this PC (`address`), which reads the Riot Client. The day's record is kept in this source's
 * storage, so reloading the scene keeps it. Without a `hole` the page places it, as recordPlate's.
 */
function valorantPlate(el, hole, band, address) {
  el.classList.add("plate", "turned")
  el.hidden = true
  el.innerHTML = `<img alt=""><span class="rank"></span><span class="line"></span>`
  const [emblem, rank, line] = el.children
  const place = () => {
    if (!hole) return
    el.style.left = `${hole.offsetLeft + hole.offsetWidth + band - el.offsetWidth}px`
    el.style.top = `${hole.offsetTop - band - 26}px`
  }
  const today = () => new Date().toLocaleDateString("en-CA")
  let day = { date: today(), wins: 0, losses: 0 }
  try {
    const saved = JSON.parse(localStorage.getItem("valorant:dia"))
    if (saved?.date === today()) day = saved
  } catch {}
  const state = { tier: null, rr: null, phase: "menu", map: null, queue: null, score: null }
  const QUEUES = { competitive: "Competitiva", unrated: "Sem classificação", swiftplay: "Frenético", premier: "Premier" }
  const draw = () => {
    if (day.date !== today()) day = { date: today(), wins: 0, losses: 0 }
    const known = valorantTier(state.tier)
    emblem.hidden = !known
    if (known) emblem.src = `/ranks/valorant/${known[0]}.webp`
    const rr = known && state.rr != null && `${state.rr} RR`
    const where = [rr, QUEUES[state.queue], state.phase !== "menu" && (VALORANT_MAPS[state.map] ?? state.map)].filter(Boolean).join(" · ")
    rank.innerHTML = (known ? known[1] : "") + (where ? `<span class="points">${where}</span>` : "")
    line.innerHTML =
      state.phase === "partida" && state.score
        ? `${state.score[0]} <span class="accent">–</span> ${state.score[1]}`
        : `Hoje ${day.wins}V <span class="accent">·</span> ${day.losses}D`
    el.hidden = !known && !day.wins && !day.losses
    place()
  }
  const source = new EventSource(`${address}/eventos`)
  source.onmessage = ({ data }) => {
    const event = JSON.parse(data)
    if (event.tipo === "ranque") Object.assign(state, { tier: event.tier, rr: event.rr ?? null })
    if (event.tipo === "fase") {
      Object.assign(state, { phase: event.fase, map: event.mapa, queue: event.fila })
      if (event.fase === "partida") state.score = state.score ?? [0, 0]
      else state.score = null
    }
    if (event.tipo === "rodada") state.score = event.placar.split("–").map(Number)
    if (event.tipo === "partida" && state.queue === "competitive") {
      day[event.vitoria ? "wins" : "losses"]++
      try {
        localStorage.setItem("valorant:dia", JSON.stringify(day))
      } catch {}
    }
    draw()
  }
}

/**
 * The Pix call inside `el`: the QR code to the site's /pix and what it's for (the copy is a draft for Luan). It
 * catches the light now, and then every 3 minutes.
 */
function chamada(el) {
  el.classList.add("chamada")
  el.innerHTML = `<div class="luz"></div><img src="/stream/pix-qr.svg" alt="" />
    <div><p class="pix">Pix com voz</p><p class="convite">Sua mensagem lida aqui na live</p><p class="site">muanlartins.com.br/pix</p></div>`
  const brilhar = () =>
    el.querySelector(".luz").animate([{ transform: "translateX(-100%)" }, { transform: "translateX(100%)" }], { duration: 1400, easing: "cubic-bezier(0.65, 0, 0.35, 1)" })
  setTimeout(brilhar, 1500)
  setInterval(brilhar, 180000)
}

/**
 * The sound of the day's plays (the post-credits, Campeonato's post-game), apart from their picture since 2026-12-09
 * (scripts/lances.py serves each clip as <clip>.leve.mp4 and <clip>.som.m4a). In the same file the <video> keeps
 * time by its sound, and at the end of the 2026-12-08 live, with OBS's browser short of breath, the sound starved and
 * the picture slowed down with it, down to 0.65×. Through Web Audio, decoded ahead, the picture keeps the clock's time.
 *
 * carregar(url) decodes a play's sound ahead (the next one while one plays); tocar(url, video, volume) starts it where
 * the video is, once it plays; parar() stops it. A clip without sound (no url) plays silent.
 */
function somDeLances() {
  let ctx = null
  const prontos = new Map()
  let tocando = null
  const contexto = () => (ctx ??= new AudioContext())
  function carregar(url) {
    if (!url) return Promise.resolve(null)
    if (!prontos.has(url)) {
      // Only this one and the one before stay decoded (a play's sound is about 4 MB).
      while (prontos.size >= 2) prontos.delete(prontos.keys().next().value)
      prontos.set(
        url,
        fetch(url, { cache: "no-store" })
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((b) => b && contexto().decodeAudioData(b))
          .catch(() => null),
      )
    }
    return prontos.get(url)
  }
  let vigia = null
  /**
   * Opens the sound's way out ahead of the first play. On 2026-12-10 the post-credits' first play was heard 0.56 s
   * behind its picture (the next ones within 0.1 s): opening the output took that long while the picture ran on. A
   * silent source keeps it open from the page's start.
   */
  function aquecer() {
    const c = contexto()
    if (c.state !== "running") c.resume().catch(() => {})
    if (c.aquecido) return
    c.aquecido = true
    const mudo = c.createConstantSource()
    mudo.offset.value = 0
    mudo.connect(c.destination)
    mudo.start()
  }
  function parar() {
    clearInterval(vigia)
    vigia = null
    try {
      tocando?.stop()
    } catch {}
    tocando = null
  }
  /** Where in the clip the sound being heard now is, from when it started (`inicio`) at `rate`. */
  function ouvindo(c, inicio) {
    const saida = c.getOutputTimestamp?.()
    const agora = saida?.contextTime > 0 ? saida.contextTime : c.currentTime
    return inicio.pos + (agora - inicio.em) * inicio.rate
  }
  /** Plays the sound from where `video` is, at its speed, and keeps it there (a slip over 0.12 s starts it again). */
  async function tocar(url, video, volume = 1) {
    parar()
    const buffer = await carregar(url)
    if (!buffer || video.paused || video.ended) return
    const c = contexto()
    if (c.state !== "running") await c.resume().catch(() => {})
    const ganho = c.createGain()
    ganho.gain.value = volume
    ganho.connect(c.destination)
    let inicio = null
    const comecar = () => {
      try {
        tocando?.stop()
      } catch {}
      const rate = video.playbackRate || 1
      // What's already on its way out is heard late by that much: start that much further on.
      const saida = c.getOutputTimestamp?.()
      const atraso = saida?.contextTime > 0 ? Math.max(0, Math.min(0.5, c.currentTime - saida.contextTime)) : 0
      const pos = Math.min(video.currentTime + atraso * rate, buffer.duration)
      const fonte = c.createBufferSource()
      fonte.buffer = buffer
      fonte.playbackRate.value = rate
      fonte.connect(ganho)
      fonte.start(0, pos)
      tocando = fonte
      inicio = { pos: pos - atraso * rate, em: c.currentTime, rate, desde: performance.now() }
    }
    comecar()
    vigia = setInterval(() => {
      if (!tocando || video.paused || video.ended) return
      if (performance.now() - inicio.desde < 400) return
      if (Math.abs(ouvindo(c, inicio) - video.currentTime) > 0.12) comecar()
    }, 500)
  }
  return { carregar, tocar, parar, aquecer }
}

/** Runs `actions` in turn, one every `seconds`: the overlays' now-and-then movement. */
function alternate(seconds, ...actions) {
  let i = 0
  setInterval(() => actions[i++ % actions.length](), seconds * 1000)
}

/**
 * Puts the mark (brand/logo/mark.svg) inside `el`, inlined so its strokes can
 * be animated. Returns its two copies' paths, the visible stroke and the gaps
 * it cuts in the other copy, so they can be drawn together.
 */
async function mark(el) {
  const uid = `m${Math.random().toString(36).slice(2, 8)}`
  const source = await (await fetch("/brand/mark.svg")).text()
  el.innerHTML = source.replace(/id="/g, `id="${uid}`).replace(/url\(#/g, `url(#${uid}`)
  const svg = el.querySelector("svg")
  svg.removeAttribute("width")
  svg.removeAttribute("height")
  const copies = { branco: [], claro: [] }
  const visible = [...svg.querySelectorAll(":scope > path")]
  for (const path of svg.querySelectorAll("path")) {
    const twin = visible.find((v) => v.getAttribute("d") === path.getAttribute("d"))
    const copy = twin.getAttribute("stroke").toLowerCase() === "#f4f5f7" ? "branco" : "claro"
    path.setAttribute("pathLength", "1")
    copies[copy].push(path)
  }
  return copies
}

/** Draws a copy of the mark up to `progress` (0 → 1). */
function drawCopy(paths, progress) {
  // A gap longer than the path, so the square caps don't leave a dot before the stroke starts.
  for (const path of paths) {
    path.style.strokeDasharray = "1 1.1"
    path.style.strokeDashoffset = String(1.02 * (1 - progress))
  }
}

/** A chat line's text with its Twitch emotes as images (the `emotes` tag), as nodes to append. Twitch gives emote
 * positions in code points: "25:0-4,12-16/1902:6-10". */
function comEmotes(text, emotes) {
  const chars = Array.from(text)
  const spans = []
  for (const group of emotes ? emotes.split("/") : []) {
    const [id, ranges] = group.split(":")
    for (const range of ranges.split(",")) {
      const [start, end] = range.split("-").map(Number)
      spans.push({ id, start, end })
    }
  }
  spans.sort((a, b) => a.start - b.start)
  const nodes = []
  let at = 0
  for (const { id, start, end } of spans) {
    if (start > at) nodes.push(chars.slice(at, start).join(""))
    const img = document.createElement("img")
    img.className = "emote"
    img.src = `https://static-cdn.jtvnw.net/emoticons/v2/${id}/default/dark/2.0`
    img.alt = chars.slice(start, end + 1).join("")
    nodes.push(img)
    at = end + 1
  }
  if (at < chars.length) nodes.push(chars.slice(at).join(""))
  return nodes
}

/**
 * Twitch chat, read anonymously over IRC (no login, read-only), opening with
 * the last 20 messages (history() below). New messages come in at the bottom; with `keep`, each fades out after that many seconds.
 * Commands (!…) and the usual bots are left out. ?demo fills it with sample
 * messages to set the scene up offline.
 */
function chat(box, { keep = 0, max = 40, aoFalar = null } = {}) {
  box.classList.add("chat")

  function show({ id, user, name, text, emotes, broadcaster, action, quando = Date.now() }) {
    if (BOTS.has(user) || text.startsWith("!")) return
    // Who said it, for a page that does more with it (December's stand on Começando and Já volto); `quando`, when it was
    // said, since the history brings lines from before the page opened.
    aoFalar?.({ user, name, text, emotes, broadcaster, quando })
    // The history and the live connection can both bring the same message.
    if (id && box.querySelector(`[data-id="${CSS.escape(id)}"]`)) return
    const el = document.createElement("div")
    el.className = "message"
    el.classList.toggle("broadcaster", broadcaster)
    el.classList.toggle("action", action)
    el.dataset.id = id
    el.dataset.user = user
    const who = document.createElement("span")
    who.className = "name"
    if (broadcaster) who.innerHTML = `<img src="/brand/mark-small-clear.svg" alt="">`
    who.append(name)
    const body = document.createElement("span")
    body.className = "text"
    body.append(...comEmotes(text, emotes))
    el.append(who, body)
    box.append(el)
    while (box.children.length > max) box.firstElementChild.remove()
    if (keep) setTimeout(() => remove(el), keep * 1000)
  }

  function remove(el) {
    el.classList.add("out")
    el.addEventListener("animationend", () => el.remove(), { once: true })
  }


  if (params.has("demo")) return demo(show)

  function apply(line) {
    const { tags, prefix, command, trailing } = parseIrc(line)
    if (command === "PRIVMSG") {
      const action = trailing.startsWith("\u0001ACTION ") && trailing.endsWith("\u0001")
      show({
        quando: Number(tags["tmi-sent-ts"]) || Date.now(),
        id: tags.id,
        user: prefix.split("!")[0],
        name: tags["display-name"] || prefix.split("!")[0],
        text: action ? trailing.slice(8, -1) : trailing,
        emotes: tags.emotes,
        broadcaster: (tags.badges || "").includes("broadcaster/"),
        action,
      })
    } else if (command === "CLEARMSG") {
      box.querySelectorAll(`[data-id="${CSS.escape(tags["target-msg-id"] || "")}"]`).forEach(remove)
    } else if (command === "CLEARCHAT") {
      const selector = trailing ? `[data-user="${CSS.escape(trailing)}"]` : ".message"
      box.querySelectorAll(selector).forEach(remove)
    }
  }

  // Live lines that arrive while the history loads wait for it, so the order holds.
  let waiting = []
  const handle = (line) => (waiting ? waiting.push(line) : apply(line))
  history()
    .catch(() => {})
    .finally(() => {
      const live = waiting
      waiting = null
      live.forEach(apply)
    })
  irc(handle)

  // The last messages before the page loaded, so it opens like Twitch's own chat. Twitch's IRC has no
  // history; recent-messages.robotty.de keeps it, already without what moderators removed. If it's
  // down or slow, the chat just starts empty.
  async function history() {
    const url = `https://recent-messages.robotty.de/api/v2/recent-messages/${CHANNEL}?limit=20&hide_moderation_messages=true&hide_moderated_messages=true`
    const { messages = [] } = await (await fetch(url, { signal: AbortSignal.timeout(5000) })).json()
    messages.forEach(apply)
  }
}

// Accounts that sit in every channel's chat, plus the chat bots: never shown, never in the crowd.
const BOTS = new Set([
  "nightbot", "streamelements", "streamlabs", "moobot", "fossabot", "wizebot", "sery_bot", "soundalerts",
  "commanderroot", "lurxx", "drapsnatt", "anotherttvviewer", "aliceydra", "kattah", "d0nk7", "01ella",
  "regressz", "electricallongboard", "smallstreamersdccommunity", "streamstickers", "pokemoncommunitygame",
  "kofistreambot", "tangiabot", "own3d", "frostytoolsdotcom", "creatisbot", "blerp", "streamholics",
])

/**
 * The live's notices for the Presença dock (follow, sub, gift, bits, raid, Pix), in the storage OBS's docks and
 * sources share: the Efeitos dock files Twitch's, pix.html each Pix as it plays. { id, tipo, nome, texto, em, visto,
 * via }, the newest last: `em` is when it happened, `visto` when we heard, `via` how (a follow's "evento" or "lista"). The same `id` again (a Pix repeated, a sub and then its message) updates the notice where it is.
 */
const AVISOS = "live:avisos"
const AVISOS_MS = 12 * 3600000
function avisosDaLive() {
  try {
    const lista = JSON.parse(localStorage.getItem(AVISOS) || "[]")
    return Array.isArray(lista) ? lista.filter((a) => Date.now() - a.em < AVISOS_MS) : []
  } catch {
    return []
  }
}
function anotarAviso({ id, tipo, nome, texto, em = Date.now(), via }) {
  const lista = avisosDaLive()
  const ja = lista.find((a) => a.id === id)
  if (ja) Object.assign(ja, { nome, texto })
  else lista.push({ id, tipo, nome, texto, em, visto: Date.now(), via })
  lista.sort((a, b) => a.em - b.em)
  try {
    localStorage.setItem(AVISOS, JSON.stringify(lista.slice(-100)))
  } catch {}
}

/**
 * The channel's chat, read anonymously, reconnecting with backoff: each line goes to `apply`. With
 * `membership`, Twitch also sends who joins and leaves (only viewers logged in with the chat open, in
 * batches about 10 s late) and, on connecting, who is already there (353). `onStatus(connected)` follows
 * the connection.
 */
/**
 * Who is at the live, as the stand sees them: torcida.html, alive the whole live, leaves its people in
 * `presenca:<copy>` each minute it's on the air. The logins of the copies written in the last `ms`, without the
 * channel and the bots. The 3D rooms load on each visit since 2026-12-18, and Twitch's list of names (353) brings
 * only the page itself now, so this is what seats their crowd as they open.
 */
function naLive(ms = 30 * 60000) {
  const logins = new Set()
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const chave = localStorage.key(i)
      if (!chave?.startsWith("presenca:") || chave === "presenca:enviada") continue
      const copia = JSON.parse(localStorage.getItem(chave) ?? "null")
      if (copia?.em && Date.now() - copia.em < ms) for (const l of copia.logins ?? []) logins.add(String(l).toLowerCase())
    }
  } catch {}
  return [...logins].filter((l) => l !== CHANNEL && !l.startsWith("justinfan") && !BOTS.has(l))
}

function irc(apply, { membership = false, onStatus = () => {} } = {}) {
  let delay = 1000
  function connect() {
    const ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443")
    ws.onopen = () => {
      delay = 1000
      ws.send(`CAP REQ :twitch.tv/tags twitch.tv/commands${membership ? " twitch.tv/membership" : ""}`)
      ws.send("PASS SCHMOOPIIE")
      ws.send(`NICK justinfan${Math.floor(10000 + Math.random() * 80000)}`)
      ws.send(`JOIN #${CHANNEL}`)
      onStatus(true)
    }
    ws.onmessage = ({ data }) => {
      for (const line of data.split("\r\n")) {
        if (line.startsWith("PING")) ws.send(`PONG :${parseIrc(line).trailing}`)
        else if (line) apply(line)
      }
    }
    ws.onclose = () => {
      onStatus(false)
      setTimeout(connect, delay)
      delay = Math.min(delay * 2, 30000)
    }
  }
  connect()
}

function parseIrc(line) {
  const tags = {}
  let rest = line
  if (rest.startsWith("@")) {
    const space = rest.indexOf(" ")
    for (const pair of rest.slice(1, space).split(";")) {
      const at = pair.indexOf("=")
      const value = at < 0 ? "" : pair.slice(at + 1)
      tags[at < 0 ? pair : pair.slice(0, at)] = value.replace(/\\(.)/g, (_, c) => ({ s: " ", ":": ";", r: "\r", n: "\n" })[c] ?? c)
    }
    rest = rest.slice(space + 1)
  }
  let prefix = ""
  if (rest.startsWith(":")) {
    const space = rest.indexOf(" ")
    prefix = rest.slice(1, space)
    rest = rest.slice(space + 1)
  }
  const colon = rest.indexOf(" :")
  const [command, ...middle] = (colon < 0 ? rest : rest.slice(0, colon)).split(" ")
  // The last parameter can come without its colon when it has no spaces: Twitch always sends the colon,
  // the history service doesn't ("PRIVMSG #canal oi"). The first parameter is the channel.
  const trailing = colon < 0 ? (middle.length > 1 ? middle[middle.length - 1] : "") : rest.slice(colon + 2)
  return { tags, prefix, command, trailing }
}

function demo(show) {
  const samples = [
    ["rafa", "boa noite!! chegando agora"],
    ["muanlartins", "fala rafa, bem-vindo! hoje tem ranqueada", true],
    ["giovana.gc", "essa jogada foi limpa demais Kappa", false, "25:29-33"],
    ["tiago.mendes", "qual a tua sensibilidade?"],
    ["marinamarina", "alguma dica pra quem tá começando?"],
    ["lucas_s", "esse conceito mudou meu jogo, sério"],
    ["rafa", "GG"],
  ]
  let i = 0
  const next = () => {
    const [user, text, broadcaster = false, emotes = ""] = samples[i % samples.length]
    show({ id: String(i), user, name: user, text, emotes, broadcaster, action: false })
    i++
  }
  for (let k = 0; k < 4; k++) next()
  setInterval(next, 3000)
}

// What the pages call.
Object.assign(window, { params, frame, plate, recordPlate, valorantPlate, RANKS, DIVISIONS, rankName, hasDivisions, alternate, mark, drawCopy, chat, BOTS, irc, parseIrc, NATAL, toucaNaMarca, contagemDeNatal })
