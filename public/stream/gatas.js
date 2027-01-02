// Zosia and Lumi, Luan's cats, as the live's mascots (neilahm's idea, 2026-12-09). Plain script, shared by the
// overlays: gatas(stage, { lugares, chao }) puts them on the stage, each on a floor the page names (in the game scenes
// the top of the keyboard's box, beside the channel's fan, as on his desk; the camera frame's top edge while the box is
// hidden), and lets them live there: they breathe, blink, doze, stretch, and answer the live:
//   - our goal (the Partidas dock's "muanlartins-torcida", tipo "gol", nosso): both jump;
//   - their goal: Lumi hides her eyes, Zosia startles;
//   - a save: Lumi bats a paw, Zosia sits up;
//   - the Bomba (bomba/tempo.js): both startle as it lands, and again at the blast, hiding their eyes;
//   - a Pix (pix.html's "gatas:pix" in the storage the sources share): Lumi bats at it, Zosia sits up to watch.
// Zosia (black nose) is the lazy one, mostly lying, often asleep; Lumi (pink nose) the curious one, sitting up.
// The drawings are Codex's, from Luan's photos, in the channel's toon (public/stream/gatas/<gata>-<pose>.webp: one
// square canvas per pose, the cat centred on a ground line at 82% of its height, so a pose swaps without a jump;
// <pose>-olhos is the same picture with her eyes closed). Everything moves by CSS transforms, on the compositor.
// ?gatas=0 leaves them out; ?demo makes them busy.

const GATAS_CHAO = 0.82

const GATAS = {
  zosia: { poses: ["deitada", "deitada-olhos", "sentada", "sentada-olhos", "pata", "pulo", "susto", "tampa", "andando", "espreguica"], repouso: "deitada" },
  lumi: { poses: ["deitada", "deitada-olhos", "sentada", "sentada-olhos", "pata", "pulo", "susto", "tampa", "andando", "espreguica"], repouso: "sentada" },
}

function gatas(stage, { lugares, chao, demo = false, base = "gatas/" } = {}) {
  // Each pose's left and right edges (recortar.py's caixas.json), to keep her inside her room (a lugar's `limites`).
  let caixas = {}
  fetch(`${base}caixas.json`).then((r) => r.json()).then((c) => (caixas = c)).catch(() => {})
  const espera = (ms) => new Promise((r) => setTimeout(r, ms))
  const entre = (a, b) => a + Math.random() * (b - a)
  const todas = []

  for (const lugar of lugares) {
    const { gata, x, tamanho, virada = false, limites } = lugar
    const conf = GATAS[gata]
    const el = document.createElement("div")
    el.className = `gata gata-${gata}`
    el.style.cssText = `width:${tamanho}px;height:${tamanho}px;left:${x - tamanho / 2}px;--chao:${GATAS_CHAO * 100}%`
    el.innerHTML = `<div class="gata-salto"><div class="gata-corpo${virada ? " virada" : ""}">${conf.poses
      .map((p) => `<img alt="" data-pose="${p}" src="${base}${gata}-${p}.webp">`)
      .join("")}</div><div class="gata-zzz" style="left:${virada ? 58 : 26}%"><span>z</span><span>z</span><span>z</span></div></div>`
    stage.append(el)

    const imgs = new Map([...el.querySelectorAll("img")].map((i) => [i.dataset.pose, i]))
    const salto = el.querySelector(".gata-salto")
    let pose = null
    let olhosFechados = false
    let ocupada = 0 // a reaction running: the idle loop waits for it
    let chaoY = null

    const mostrar = (p) => {
      const nome = olhosFechados && imgs.has(`${p}-olhos`) ? `${p}-olhos` : p
      for (const [k, i] of imgs) i.classList.toggle("vista", k === nome)
      pose = p
      // Lying or stretched she's longer: slid back inside her room when the pose would cross its edge.
      const c = caixas[gata]?.[p]
      let dx = 0
      if (c && limites) {
        const [f0, f1] = virada ? [1 - c[1], 1 - c[0]] : c
        const l = x - tamanho / 2 + f0 * tamanho
        const r = x - tamanho / 2 + f1 * tamanho
        dx = l < limites[0] ? limites[0] - l : r > limites[1] ? limites[1] - r : 0
      }
      el.style.left = `${x - tamanho / 2 + dx}px`
    }
    const dormir = (sim) => {
      olhosFechados = sim
      el.classList.toggle("dormindo", sim && pose === "deitada")
      mostrar(pose)
    }
    // Her floor: the page says where it is now; a change makes her hop there.
    const assentar = (y, pulando) => {
      if (y === chaoY) return
      const antes = chaoY
      chaoY = y
      el.style.top = `${y - GATAS_CHAO * tamanho}px`
      if (antes === null || !pulando) return
      const dy = antes - y
      salto.animate(
        [{ transform: `translateY(${dy}px)` }, { transform: `translateY(${Math.min(dy, 0) - 30}px)`, offset: 0.45 }, { transform: "translateY(0)" }],
        { duration: 520, easing: "ease-in-out" },
      )
    }

    // A reaction: holds a pose for a while, then back to where she was.
    const reagir = async (passos) => {
      ocupada++
      const voltar = pose === "deitada" || pose === "sentada" ? pose : conf.repouso
      dormir(false)
      try {
        for (const [p, ms, pula] of passos) {
          mostrar(p)
          if (pula) salto.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-pula}px)`, offset: 0.4 }, { transform: "translateY(0)" }], { duration: ms, easing: "cubic-bezier(.3,.7,.4,1)" })
          await espera(ms)
        }
      } finally {
        mostrar(voltar)
        ocupada--
      }
    }

    // Blinks: now and then, and never while asleep or in another pose.
    ;(async () => {
      for (;;) {
        await espera(entre(2500, 6500))
        if (olhosFechados || !imgs.has(`${pose}-olhos`)) continue
        olhosFechados = true
        mostrar(pose)
        await espera(140)
        olhosFechados = false
        mostrar(pose)
      }
    })()

    const vida = gata === "zosia" ? vidaDaZosia : vidaDaLumi
    const g = { gata, el, mostrar, dormir, reagir, assentar, ocupada: () => ocupada > 0, pose: () => pose, lugar }
    mostrar(conf.repouso)
    todas.push(g)
    vida(g, espera, entre)
  }

  // The floor, asked again whenever the page may have changed it (the keyboard's box coming and going).
  const medir = (pulando) => {
    for (const g of todas) g.assentar(chao(g.lugar), pulando)
  }
  medir(false)
  setInterval(() => medir(true), 400)

  // The live.
  const cada = (gata) => todas.find((g) => g.gata === gata)
  const zosia = cada("zosia")
  const lumi = cada("lumi")
  addEventListener("muanlartins-torcida", ({ detail }) => {
    if (detail?.tipo === "gol" && detail.nosso) {
      lumi?.reagir([["pulo", 650, 46], ["pulo", 650, 36], ["sentada", 700]])
      zosia?.reagir([["sentada", 250], ["pulo", 700, 34], ["sentada", 1200]])
    } else if (detail?.tipo === "gol") {
      lumi?.reagir([["tampa", 3600]])
      zosia?.reagir([["susto", 1300], ["sentada", 1500]])
    } else if (detail?.tipo === "defesa") {
      lumi?.reagir([["pata", 420], ["sentada", 260], ["pata", 420]])
      zosia?.reagir([["sentada", 2200]])
    }
  })
  addEventListener("storage", (ev) => {
    if (ev.key === "bomba:agora" && ev.newValue) {
      const { desde, explode, cancelar } = JSON.parse(ev.newValue)
      const falta = (explode || desde + 1100) - Date.now() // (tempo.js's T.toca)
      if (!cancelar && falta > -500)
        setTimeout(() => {
          zosia?.reagir(explode ? [["susto", 700, 40], ["tampa", 3200], ["susto", 1400], ["sentada", 1200]] : [["susto", 1000, 40], ["sentada", 3200]])
          lumi?.reagir(explode ? [["susto", 500, 54], ["tampa", 3900], ["sentada", 2000]] : [["susto", 800, 54], ["tampa", 1400], ["sentada", 2600]])
        }, Math.max(0, falta))
    }
    if (ev.key !== "gatas:pix" || !ev.newValue) return
    pixChegou()
  })
  function pixChegou() {
    lumi?.reagir([["sentada", 400], ["pata", 380], ["sentada", 240], ["pata", 380], ["sentada", 240], ["pata", 380]])
    zosia?.reagir([["sentada", 5000]])
  }
  if (demo) {
    setInterval(pixChegou, 23000)
    // (teclas-torcedor.js's demo already scores a goal every 16 s.)
    if (!document.querySelector(".teclas"))
      setInterval(() => dispatchEvent(new CustomEvent("muanlartins-torcida", { detail: { tipo: "gol", nosso: Math.random() < 0.7 } })), 16000)
  }
  return todas
}

// Zosia: lying down most of the time, often asleep; now and then sits up a while or has a long stretch.
async function vidaDaZosia(g, espera, entre) {
  for (;;) {
    await espera(entre(7000, 16000))
    if (g.ocupada()) continue
    const r = Math.random()
    if (r < 0.5) {
      g.dormir(true)
      await espera(entre(20000, 55000))
      if (!g.ocupada()) g.dormir(false)
    } else if (r < 0.72) {
      await g.reagir([["espreguica", 2600]])
    } else if (r < 0.9) {
      await g.reagir([["sentada", entre(6000, 12000)]])
    }
  }
}

// Lumi: sitting up, looking around; bats at the air, lies down for a nap now and then.
async function vidaDaLumi(g, espera, entre) {
  for (;;) {
    await espera(entre(6000, 14000))
    if (g.ocupada()) continue
    const r = Math.random()
    if (r < 0.35) {
      await g.reagir([["pata", 360], ["sentada", 300], ["pata", 360]])
    } else if (r < 0.55) {
      g.mostrar("deitada")
      await espera(entre(4000, 8000))
      if (!g.ocupada()) {
        g.dormir(true)
        await espera(entre(10000, 25000))
      }
      if (!g.ocupada()) {
        g.dormir(false)
        await g.reagir([["espreguica", 2200]])
        g.mostrar("sentada")
      }
    } else if (r < 0.65) {
      await g.reagir([["andando", 1400], ["sentada", 200]])
    }
  }
}
