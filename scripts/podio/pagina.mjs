// What the podium's tools share: a headless Chromium on the PC's GPU (~/.local/share/muanlartins/festa/env.sh loaded
// first), the page on a virtual clock (relogio.js) so every frame comes out whatever it costs to draw, and the ceremony
// brought up to its first moment on the air.
import { readFileSync } from "node:fs"
const { chromium } = await import(process.env.PLAYWRIGHT ?? "/home/muanl/repos/muanlartins/node_modules/playwright-core/index.mjs")
export const BASE = process.env.PODIO ?? "http://127.0.0.1:8861"
export const FPS = 30
export const URL_DEMO = (extra = "") => `${BASE}/stream/campeonato.html?demo=podio&captura&som=0&api=${BASE}/api&narrador=${BASE}/narrador${extra ? `&${extra}` : ""}`

export async function navegador() {
  return chromium.launch({
    executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell`,
    args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist", "--enable-gpu", "--no-sandbox"],
  })
}
/** The page with the ceremony up and everyone loaded; `avancar(seconds)` takes it on, frame by frame. */
export async function abrir(b, extra = "", { escala = 1, relogio = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: escala })
  if (relogio) await ctx.addInitScript({ content: readFileSync(new URL("./relogio.js", import.meta.url), "utf8") })
  const pg = await ctx.newPage()
  pg.on("pageerror", (e) => console.log("ERRO", e.message, (e.stack ?? "").split("\n")[1] ?? ""))
  pg.on("console", (m) => ["error", "warning"].includes(m.type()) && !/404|GPU stall|GL Driver/.test(m.text()) && console.log(m.type(), m.text().slice(0, 400)))
  await pg.goto(URL_DEMO(extra))
  let t = 0
  const quadro = async () => {
    t += 1000 / FPS
    await pg.evaluate((x) => window.__relogio.avancar(x), t)
  }
  if (relogio) {
    const ate = Date.now() + 45000
    let pronto = false
    while (Date.now() < ate) {
      await quadro()
      pronto = await pg.evaluate(() => !!window.__podio && !document.querySelector(".po-corte.on"))
      if (pronto) break
      await pg.waitForTimeout(25)
    }
    if (!pronto) throw new Error("a cerimônia não subiu em 45 s")
  }
  return {
    pg,
    quadro,
    get t() {
      return t
    },
    /** On by `seg` seconds, only the last frames drawn. */
    async avancar(seg) {
      const n = Math.round(seg * FPS)
      const cego = (c) => pg.evaluate((x) => window.__podio && (window.__podio.estado.cego = x), c)
      await cego(true)
      for (let i = 0; i < n; i++) {
        if (i === n - 2) await cego(false)
        await quadro()
      }
      await cego(false)
    },
  }
}
