#!/usr/bin/env node
// Each voice of public/stream/vozes.js over a stretch of Luan's own voice, to hear them before a live:
//   node scripts/vozes/amostras.mjs "<live>.mp4" <start s> <seconds> <folder> [voice ids…]
// The live's track 2 is the Microfone alone (brand/twitch/obs.py's tracks). Writes "00 Normal.mp3" (his voice as it
// was) and one MP3 per voice, numbered in the dock's order, through vozes-cli (scripts/vozes/build.sh builds it).
import { execFileSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { PARAMETROS, VOZES } from "../../public/stream/vozes.js"

const [entrada, inicio = "0", duracao = "15", pasta = "amostras", ...ids] = process.argv.slice(2)
if (!entrada) {
  console.error('uso: node scripts/vozes/amostras.mjs "<live>.mp4" <início s> <segundos> <pasta> [vozes…]')
  process.exit(2)
}
const cli = join(dirname(fileURLToPath(import.meta.url)), "vozes-cli")
mkdirSync(pasta, { recursive: true })
const faixas = execFileSync("ffprobe", ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", entrada])
  .toString().trim().split("\n").length
const voz = execFileSync("ffmpeg", ["-v", "error", "-ss", inicio, "-t", duracao, "-i", entrada, "-map", faixas > 1 ? "0:a:1" : "0:a:0",
  "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], { maxBuffer: 1 << 30 })
const mp3 = (nome, pcm) => {
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", "48000", "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-q:a", "2",
    join(pasta, `${nome}.mp3`)], { input: pcm })
  console.log(join(pasta, `${nome}.mp3`))
}
mp3("00 Normal", voz)
VOZES.forEach((v, i) => {
  if (ids.length && !ids.includes(v.id)) return
  const args = PARAMETROS.filter(([k]) => k in v.p).map(([k]) => `${k}=${v.p[k]}`)
  mp3(`${String(i + 1).padStart(2, "0")} ${v.nome}`, execFileSync(cli, args, { input: voz, maxBuffer: 1 << 30 }))
})
writeFileSync(join(pasta, "vozes.json"), JSON.stringify(VOZES, null, 2))
