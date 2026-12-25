// node scripts/podio/mixar.mjs <video.mp4> <sons.json> <saida.mp4>: the preview's sound, rendered by the page's own
// desk (public/stream/podio/som.js) in an OfflineAudioContext, at the scene's volume (campeonato.html's ?som= 0.8),
// put under the video; prints each part's loudness.
import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { BASE, navegador } from "./pagina.mjs"
const [video, sonsJson, saida] = process.argv.slice(2)
const sons = JSON.parse(readFileSync(sonsJson))
const dur = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]))
const b = await navegador()
const pg = await (await b.newContext()).newPage()
await pg.goto(`${BASE}/stream/podio/som.js`)
const wav = async (so) =>
  Buffer.from(
    await pg.evaluate(
      async ({ sons, dur, so }) => {
        const { criarMesa } = await import("/stream/podio/som.js")
        const c = new OfflineAudioContext(2, Math.ceil(dur * 48000), 48000)
        const mestre = c.createGain()
        mestre.gain.value = 0.8
        mestre.connect(c.destination)
        const ler = (r) => r.arrayBuffer().then((d) => c.decodeAudioData(d))
        const mesa = criarMesa(c, mestre, { buscar: (n) => fetch(`/stream/sons/${n}.mp3`).then(ler) })
        await mesa.preparar()
        for (const s of sons) {
          if (s.t < 0 || s.t > dur) continue
          if (s.nome === "galvao") {
            if (so === "resto") continue
            mesa.voz(await fetch("/narrador/falar", { method: "POST", body: JSON.stringify({ texto: s.texto, tom: s.tom }) }).then(ler), { em: s.t, tom: s.tom })
          } else if (so === "voz") continue
          else if (s.nome === "fundo") mesa.fundo({ em: s.t })
          else mesa.tocar(s.nome, { n: s.n, em: s.t })
        }
        const r = await c.startRendering()
        const e = r.getChannelData(0), d = r.getChannelData(1)
        const v = new Int16Array(e.length * 2)
        for (let i = 0; i < e.length; i++) {
          v[i * 2] = Math.max(-1, Math.min(1, e[i])) * 32767
          v[i * 2 + 1] = Math.max(-1, Math.min(1, d[i])) * 32767
        }
        const u = new Uint8Array(v.buffer)
        let s = ""
        for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768))
        return btoa(s)
      },
      { sons, dur, so },
    ),
    "base64",
  )
for (const so of ["tudo", "voz"]) writeFileSync(`${saida}.${so}.pcm`, await wav(so))
await b.close()
const pcm = ["-f", "s16le", "-ar", "48000", "-ac", "2"]
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", video, ...pcm, "-i", `${saida}.tudo.pcm`, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", saida])
console.log("ok", saida)
