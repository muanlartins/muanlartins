// node scripts/analise/video.mjs <out.mp4> [seconds=0: the whole programme] : analise.html?demo rendered frame by frame,
// RLR's iframe and the CSS on the same virtual clock (scripts/podio/relogio.js), with its sounds. FPS=30, ESCALA=1.
// Needs scripts/analise/servidor.py up and ~/.local/share/muanlartins/festa/env.sh loaded.
import { spawn, spawnSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
const { chromium } = await import(process.env.PLAYWRIGHT ?? "/home/muanl/repos/muanlartins/node_modules/playwright-core/index.mjs")
const [saida, limite = "0"] = process.argv.slice(2)
const FPS = Number(process.env.FPS ?? 30), CASA = process.env.ANALISE ?? "http://127.0.0.1:8872"
const b = await chromium.launch({
  executablePath: `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell`,
  args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist", "--enable-gpu", "--no-sandbox"],
})
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: Number(process.env.ESCALA ?? 1) })
await ctx.addInitScript({ content: readFileSync(new URL("../podio/relogio.js", import.meta.url), "utf8") })
const p = await ctx.newPage()
p.on("pageerror", (e) => console.log("ERRO", e.message, (e.stack ?? "").split("\n")[1] ?? ""))
await p.goto(`${CASA}/stream/analise.html?demo&limpo&captura`)
let t = 0
const quadro = async () => {
  t += 1000 / FPS
  // RLR first, so the wall copies this frame's picture
  for (const f of [...p.frames()].reverse())
    await f.evaluate(async (x) => {
      await window.__relogio?.avancar(x)
      const vistas = (window.__css ??= new Map())
      for (const a of document.getAnimations()) {
        if (!vistas.has(a)) { vistas.set(a, x); a.pause() }
        const fim = a.effect.getComputedTiming().endTime, d = x - vistas.get(a)
        if (d >= fim) a.finish()
        else a.currentTime = d
      }
    }, t).catch(() => {})
}
const prazo = Date.now() + 60000
while (!(await p.evaluate(() => window.__pronta))) {
  if (Date.now() > prazo) throw new Error("a sala não abriu em 60 s")
  await quadro()
  await p.waitForTimeout(20)
}
for (let i = 0; i < FPS * 0.4; i++) await quadro()
const de = t, mudo = `${saida}.mudo.mp4`
const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "veryfast", mudo], { stdio: ["pipe", "inherit", "inherit"] })
for (let n = 0; ; n++) {
  await quadro()
  if (!ff.stdin.write(await p.screenshot({ type: "jpeg", quality: 90 }))) await new Promise((r) => ff.stdin.once("drain", r))
  const seg = (t - de) / 1000
  if (n % (FPS * 10) === 0) console.log(`${seg.toFixed(0)} s`)
  if ((Number(limite) && seg >= Number(limite)) || (await p.evaluate(() => window.__fim)) || seg > 150) break
}
const pcm = Int16Array.from(await p.evaluate(([a, d]) => window.__som(a, d), [de, (t - de) / 1000]))
writeFileSync(`${saida}.pcm`, Buffer.from(pcm.buffer))
ff.stdin.end()
await new Promise((r) => ff.on("close", r))
await b.close()
spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-i", mudo, "-f", "s16le", "-ar", "48000", "-ac", "1", "-i", `${saida}.pcm`, "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", saida], { stdio: "inherit" })
console.log(`pronto: ${((t - de) / 1000).toFixed(1)} s`)
