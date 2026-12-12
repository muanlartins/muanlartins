// Renders the goal's song (public/stream/gol.js) to WAV: every style in every version, or the ones named.
//
//   CHROME=/path/to/chrome node brand/twitch/gol.mjs [--saida pasta] [--lufs -16] [tema[:versao]…] [--guia]
//
// By default into public/stream/sons/gol/ as <tema>-<versao>.wav, each at -16 LUFS like the other effects (OBS's
// "Sons" fader sets the rest); --guia also writes guia.wav, the tune alone over a click to sing along to. Needs ffmpeg,
// a Chrome or Chromium binary and playwright-core, like sons.mjs. The crowd (golaço, decisivo) is the CC0 recording in
// public/stream/sons/campeonato/torcida-jogo.mp3.
import { execFileSync, spawnSync } from "node:child_process"
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { chromium } from "playwright-core"

const SITE = new URL("../..", import.meta.url).pathname
const args = process.argv.slice(2)
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback)
const OUT = opt("--saida", join(SITE, "public", "stream", "sons", "gol"))
const LUFS = Number(opt("--lufs", -16))
const pedidos = args.filter((a, i) => !a.startsWith("--") && !["--saida", "--lufs"].includes(args[i - 1]))
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] })
const page = await browser.newPage()
await page.setContent("<!doctype html><title>gol</title>")
await page.addScriptTag({ content: readFileSync(join(SITE, "public", "stream", "gol.js"), "utf8") })
const torcida = readFileSync(join(SITE, "public", "stream", "sons", "campeonato", "torcida-jogo.mp3")).toString("base64")

const todos = await page.evaluate(() => Object.keys(window.Gol.TEMAS).flatMap((t) => Object.keys(window.Gol.PARTITURAS).map((v) => `${t}:${v}`)))
const lista = pedidos.length ? pedidos.flatMap((p) => (p.includes(":") ? [p] : todos.filter((x) => x.startsWith(`${p}:`)))) : todos
if (args.includes("--guia")) lista.push("guia")

for (const pedido of lista) {
  const [tema, versao = "normal"] = pedido.split(":")
  const bytes = await page.evaluate(async ({ tema, versao, torcida }) => {
    const rate = 48000
    const tocar = (ctx, out, extra) => (tema === "guia" ? window.Gol.guia(ctx, out, { inicio: 0 }) : window.Gol.tocar(ctx, out, tema, versao, { inicio: 0, ...extra }))
    const seconds = tema === "guia" ? 16 * (60 / 112) + 0.5 : window.Gol.duracao(tema, versao)
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate)
    const crowd = await ctx.decodeAudioData(Uint8Array.from(atob(torcida), (c) => c.charCodeAt(0)).buffer)
    const master = ctx.createDynamicsCompressor()
    master.threshold.value = -14
    master.ratio.value = 3
    master.attack.value = 0.01
    master.release.value = 0.2
    master.connect(ctx.destination)
    tocar(ctx, master, { torcida: crowd })
    const audio = await ctx.startRendering()
    const ch = [audio.getChannelData(0), audio.getChannelData(1)]
    const peak = Math.max(...ch.map((c) => c.reduce((m, x) => Math.max(m, Math.abs(x)), 0))) || 1
    const n = audio.length
    const v = new DataView(new ArrayBuffer(44 + n * 4))
    const text = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
    text(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); text(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true)
    v.setUint16(22, 2, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true)
    v.setUint16(34, 16, true); text(36, "data"); v.setUint32(40, n * 4, true)
    for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) v.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, (ch[c][i] * 0.89) / peak)) * 32767, true)
    return Array.from(new Uint8Array(v.buffer))
  }, { tema, versao, torcida })
  const file = join(OUT, tema === "guia" ? "guia.wav" : `${tema}-${versao}.wav`)
  writeFileSync(file, Buffer.from(bytes))
  const antes = loudness(file)
  const tmp = file.replace(/\.wav$/, ".tmp.wav")
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-af", `volume=${(LUFS - antes).toFixed(2)}dB,alimiter=limit=0.84:level=false`, "-c:a", "pcm_s16le", tmp])
  renameSync(tmp, file)
  console.log(`${file.split("/").pop()}  ${antes.toFixed(1)} → ${loudness(file).toFixed(1)} LUFS`)
}
await browser.close()

/** A file's integrated loudness, from ffmpeg's EBU R128 summary. */
function loudness(file) {
  const { stderr } = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" })
  return Number(/Summary:[\s\S]*?I:\s+(-?[\d.]+) LUFS/.exec(stderr)?.[1])
}
