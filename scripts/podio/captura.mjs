// node scripts/podio/captura.mjs <saida.mp4> <de> <ate> [extra da URL]: the ceremony from `de` to `ate` seconds as a
// silent video, with <saida>.sons.json, every sound the page asked for and when (mixar.mjs plays them on the same desk).
import { spawn } from "node:child_process"
import { writeFileSync } from "node:fs"
import { FPS, abrir, navegador } from "./pagina.mjs"
const [saida, de, ate, extra] = process.argv.slice(2)
const b = await navegador()
const p = await abrir(b, extra, { escala: Number(process.env.ESCALA ?? 2 / 3) })
const inicio = p.t
await p.avancar(Number(de))
const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "veryfast", saida], { stdio: ["pipe", "inherit", "inherit"] })
const total = Math.round((Number(ate) - Number(de)) * FPS)
for (let n = 0; n < total; n++) {
  await p.quadro()
  const jpg = await p.pg.screenshot({ type: "jpeg", quality: 88 })
  if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once("drain", r))
  if (n % (FPS * 20) === 0) console.log(`${Number(de) + n / FPS} s`, await p.pg.evaluate(() => window.__podio?.fase))
}
writeFileSync(`${saida}.sons.json`, JSON.stringify(await p.pg.evaluate((i) => (window.__sons ?? []).map((s) => ({ ...s, t: (s.t - i) / 1000 })), inicio)))
ff.stdin.end()
await new Promise((r) => ff.on("close", r))
await b.close()
