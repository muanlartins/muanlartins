// How the world runs on the machine that opens it, a phone above all (ilha.html?menu&direto&medir). It goes round the
// places by itself, finds what each part of the picture costs by turning one off at a time, and then writes down how it
// runs while one plays, since a phone slows down as it warms. Every step goes to the test server (/medida) as soon as
// it's known: if the page dies, the last line says where. `?medir=jogo`: no tour, only how it runs while somebody plays.
const espera = (s) => new Promise((r) => setTimeout(r, s * 1000))
const em = (l, k) => l[Math.min(l.length - 1, Math.floor(l.length * k))]
const arred = (x, n = 1) => +x.toFixed(n)
const TODOS = ["praca", "vizinhanca", "mirante", "estadio", "escola", "festa"]

/** `w`: { quadro(dt), render, final, botoes, jogo, info(), pronto() }, lent by ilha.html. */
export function criarMedicao(w) {
  const { render, quadro, botoes, jogo } = w, gl = render.getContext(), px = new Uint8Array(4)
  const VOLTA = w.q.get("lugares")?.split(",") ?? TODOS // &lugares=praca,festa for a shorter round
  const sessao = new Date().toISOString().replace(/\D/g, "").slice(0, 14), linhas = []
  const mandar = (o) => { const l = { s: arred(performance.now() / 1000), ...o }; linhas.push(l); return fetch("/medida", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sessao, ...l }), keepalive: true }).catch(() => {}) }
  addEventListener("error", (e) => mandar({ erro: String(e.message).slice(0, 300) }))
  addEventListener("unhandledrejection", (e) => mandar({ erro: String(e.reason?.message ?? e.reason).slice(0, 300) }))
  render.domElement.addEventListener("webglcontextlost", () => mandar({ erro: "a placa de vídeo largou a página" }))
  render.debug.onShaderError = (g, p, v, f) => mandar({ erro: "shader", vertice: g.getShaderInfoLog(v)?.slice(0, 500), cor: g.getShaderInfoLog(f)?.slice(0, 500), programa: g.getProgramInfoLog(p)?.slice(0, 300) })

  // the pictures as they come, when nobody is measuring by hand
  let tempos = null, parado = false, antes = performance.now()
  const laco = (n) => { const dt = n - antes; antes = n; if (parado) return; if (tempos && dt < 1000) tempos.push(dt); quadro(Math.min(0.1, Math.max(0.001, dt / 1000))) }
  /** What the eye gets, for `s` seconds: pictures a second, and the slow ones. */
  async function aoVivo(s) {
    tempos = []; await espera(s); const l = tempos.sort((a, b) => a - b); tempos = null
    if (!l.length) return { fps: 0 }
    return { fps: arred(1000 / (l.reduce((a, b) => a + b, 0) / l.length)), meio: arred(em(l, 0.5)), p95: arred(em(l, 0.95)), pior: arred(l.at(-1)), travadas: l.filter((x) => x > 50).length }
  }
  /** What a picture really takes, with no screen to wait for: the page's own part and the whole. */
  async function custo(k = 14) {
    parado = true; await espera(0.05)
    const ler = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), todo = [], pagina = []
    for (let i = 0; i < 4; i++) { quadro(1 / 60); ler() }
    for (let i = 0; i < k; i++) { const a = performance.now(); quadro(1 / 60); pagina.push(performance.now() - a); ler(); todo.push(performance.now() - a) }
    parado = false
    return { ms: arred(em(todo.sort((a, b) => a - b), 0.5)), pagina: arred(em(pagina.sort((a, b) => a - b), 0.5)), ...w.info() }
  }
  const memoria = () => ({ geometrias: render.info.memory.geometries, texturas: render.info.memory.textures, programas: render.info.programs?.length, js: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : undefined, baixado: arred(performance.getEntriesByType("resource").reduce((a, r) => a + (r.transferSize || 0), 0) / 1048576) })
  function aparelho() {
    const e = gl.getExtension("WEBGL_debug_renderer_info")
    return { aparelho: navigator.userAgent, placa: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), ram: navigator.deviceMemory, nucleos: navigator.hardwareConcurrency, tela: [innerWidth, innerHeight, devicePixelRatio], rede: navigator.connection?.effectiveType, textura: gl.getParameter(gl.MAX_TEXTURE_SIZE) }
  }

  // ---------------------------------------------------------------- what one sees
  const el = document.createElement("section"); el.className = "medicao"
  el.innerHTML = `<style>.medicao{position:fixed;z-index:20;left:50%;top:max(10px,env(safe-area-inset-top));translate:-50% 0;max-width:min(560px,94vw);padding:12px 20px;background:rgb(0 20 71/.9);color:#f4f5f7;font:500 16px/1.4 "Space Grotesk",system-ui,sans-serif;text-align:center}.medicao p{margin:0}.medicao button{margin:10px 6px 2px;min-height:48px;padding:0 22px;border:0;background:#f4f5f7;color:#001447;font:inherit;cursor:pointer}.medicao i{display:block;height:4px;margin-top:8px;background:#ffffff33}.medicao u{display:block;height:100%;background:#fff;transform-origin:0 0;scale:0 1}</style><p role="status">Trazendo as ilhas…</p><i><u></u></i><div></div>`
  document.body.append(el)
  const dizer = (t, k) => { el.querySelector("p").textContent = t; if (k !== undefined) el.querySelector("u").style.scale = `${k} 1` }
  const apertar = (nomes) => new Promise((ok) => { const d = el.querySelector("div"); d.replaceChildren(...nomes.map((n, i) => { const b = document.createElement("button"); b.textContent = n; b.onclick = () => { d.replaceChildren(); ok(i) }; return b })) })

  async function ir(id) {
    jogo.mundo.viajar(id); await espera(0.5)
    for (let i = 0; i < 60 && jogo.voando; i++) await espera(0.25)
    await espera(2.5) // the whole ground and the room come as one arrives
  }
  /** One thing off at a time, and back. The first and the last are the picture as it is: how far apart they are is the error. */
  async function partes(onde) {
    const provas = [["tudo"], ["sem sombra nova", "sombra"], ["sem grama", "grama"], ["sem brilho", "brilho"], ["sem suavizar", "serrilha"], ["sem gente", "gente"], ["pixels 1,0", "dpr", 1], ["pixels 0,75", "dpr", 0.75], ["tudo de novo"]]
    for (const [nome, b, v] of provas) { const volta = b && botoes[b](v); await espera(0.25); await mandar({ parte: nome, onde, ...(await custo()) }); volta?.(); await espera(0.15) }
  }
  async function rodar() {
    await w.pronto()
    await mandar({ passo: "aberto", abriu: w.abriu(), completo: arred(performance.now() / 1000), ...memoria() })
    dizer("Vou passear sozinho pelo mundo por um minuto e pouco e medir. Deite o celular e deixe a tela acesa.", 0)
    if (!navigator.webdriver) await apertar(["Começar a medir"])
    w.deitar(); await navigator.wakeLock?.request("screen").catch(() => {}); await espera(1.5)
    await mandar({ passo: "começo", ...aparelho() })
    let feito = 0; const total = VOLTA.length + 3
    for (const id of VOLTA) {
      const nome = jogo.mundo.lugares[id]?.nome ?? id
      dizer(`Medindo: ${nome}`, feito / total); await mandar({ passo: "indo", onde: id }); await ir(id)
      await mandar({ lugar: id, ...(await aoVivo(2.5)), ...(await custo()), ...memoria() }); feito++
      if (id === "praca" || id === "festa") { dizer(`Vendo o que pesa: ${nome}`, feito / total); await partes(id); feito++ }
    }
    // &dura=90: a minute and a half in one place, to see it warm up; playing afterwards tells the same
    const dura = Number(w.q.get("dura") ?? 0); if (dura) await ir("praca")
    for (let s = 0; s < dura; s += 10) { dizer(`Vendo se esquenta: faltam ${dura - s} s`, (feito + s / dura) / total); await mandar({ calor: s, ...(await aoVivo(10)) }) }
    await mandar({ passo: "fim", nivel: jogo.mundo.nivel })
    window.__medido = linhas
    const l = linhas.filter((x) => x.lugar), pior = l.reduce((a, b) => (b.fps < a.fps ? b : a))
    dizer(`Pronto, os números já chegaram no PC. Aqui deu de ${pior.fps} a ${Math.max(...l.map((x) => x.fps))} quadros por segundo. Agora jogue um pouco: ande, pule, entre nos lugares.`, 1)
    await apertar(["Jogar"]); jogar()
  }
  /** While somebody plays: a line every five seconds, and where. */
  async function jogar() {
    el.remove()
    for (;;) { const m = await aoVivo(5); if (!document.hidden) await mandar({ jogo: jogo.mundo.aqui(), ...m, ...w.info(), ...memoria(), nivel: jogo.mundo.nivel }) }
  }
  render.setAnimationLoop(laco)
  const so = w.q.get("medir") === "jogo"
  ;(async () => { if (!so) return rodar(); await w.pronto(); await mandar({ passo: "jogo", ...aparelho() }); jogar() })().catch((e) => { mandar({ erro: e.message }); dizer("Deu um erro na medição. O que já foi medido está no PC.") })
}
