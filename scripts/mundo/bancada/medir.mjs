// Opens a test page headless on this machine's GPU, prints its numbers and saves a picture.
//   node scripts/mundo/bancada/medir.mjs <url> [picture.png] [width] [height]
// WSL: source ~/.local/share/muanlartins/festa/env.sh first, or the browser draws on the CPU.
import { readdirSync } from "node:fs"
const { chromium } = await import(process.env.PLAYWRIGHT ?? "/home/muanl/repos/muanlartins/node_modules/playwright-core/index.mjs")
const [, , url, foto, w = "1920", h = "1080"] = process.argv
const D = process.env.HOME + "/.cache/ms-playwright/"
const exe = D + readdirSync(D).filter((d) => d.startsWith("chromium_headless_shell")).sort().at(-1) + "/chrome-headless-shell-linux64/chrome-headless-shell"
const b = await chromium.launch({ executablePath: exe, args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist", "--enable-gpu", "--no-sandbox"] })
const p = await b.newPage({ viewport: { width: Number(w), height: Number(h) } })
p.on("console", (m) => m.type() === "error" && console.log("[console]", m.text().slice(0, 400)))
p.on("pageerror", (e) => console.log("[erro]", e.message, e.stack?.split("\n")[1]))
await p.goto(url)
await p.waitForFunction("window.__pronto === true", null, { timeout: 180000 }).catch((e) => console.log(e.message))
// the best of five: other work on the machine only ever adds time
const r = []
for (let i = 0; i < 5; i++) r.push(await p.evaluate(() => window.__medir?.() ?? null))
r.sort((a, b) => a.ms - b.ms)
console.log(JSON.stringify({ ...r[0], todas: r.map((x) => x.ms) }))
// PLANOS=a,b,c: one picture per shot of the page, <picture>-<shot>.png
for (const plano of (process.env.PLANOS ?? "").split(",").filter(Boolean)) {
  await p.evaluate((x) => window.__plano(x), plano)
  await p.screenshot({ path: foto.replace(/\.png$/, `-${plano}.png`) })
}
if (foto && !process.env.PLANOS) await p.screenshot({ path: foto })
await b.close()
