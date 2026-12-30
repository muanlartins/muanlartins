// node scripts/arquibancada/previa.mjs <out.mp4>: the live's stand on film, frame by frame on a virtual clock (the podium's,
// scripts/podio/relogio.js), over a picture of the game: the snacks, a treat, the beer turned away and back in a
// moustache, a toast, the beach ball, our goal and theirs. ~4 min. First, in the checkout to film:
//   MOVIMENTOS=/none python3 scripts/podio/servidor.py 8877
//   source ~/.local/share/muanlartins/festa/env.sh      (the PC's GPU)
// Never while he's live (it holds the GPU).
import { spawn } from "node:child_process"
import { readFileSync } from "node:fs"
import { navegador } from "../podio/pagina.mjs"
const saida = process.argv[2] ?? "arquibancada.mp4"
const PESSOAS = process.env.PESSOAS ?? 12
const FPS = 30
const b = await navegador()
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } })
await ctx.addInitScript({ content: readFileSync(new URL("../podio/relogio.js", import.meta.url), "utf8") })
// a draw forced while `__sorte` is set (the beer's ID check: 0.99 is turned away)
await ctx.addInitScript({ content: "const r = Math.random; Math.random = () => window.__sorte ?? r()" })
const p = await ctx.newPage()
p.on("pageerror", (e) => console.log("ERRO", e.message))
p.on("console", (m) => m.type() === "error" && !/status of 404|ERR_/.test(m.text()) && console.log(m.text().slice(0, 400)))
await p.goto(`${process.env.BASE ?? "http://127.0.0.1:8877"}/stream/torcida.html?demo=parado&pessoas=${PESSOAS}&narrador=0&natal=0&sigma=&dicas=0`)
await p.addStyleTag({ content: "body{background:#000 url(/jogos/rocket-league.webp) 320px 0/1600px 900px no-repeat!important}" })
let t = 0
const quadro = async () => {
  t += 1000 / FPS
  await p.evaluate((x) => window.__relogio.avancar(x), t)
}
for (const ate = Date.now() + 90000; Date.now() < ate; ) {
  await quadro()
  await p.waitForTimeout(8)
  if (await p.evaluate(() => window.demoTorcida?.stand.esperando() === 0 && demoTorcida.stand.vidaAgora().seqs.every(([l, s]) => l === "muanlartins" || s.split(" ").length >= 3))) break
}
const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", "scale=1600:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "veryfast", saida], { stdio: ["pipe", "inherit", "inherit"] })
const faz = (js) => p.evaluate((js) => { const D = window.demoTorcida; new Function("D", "l", js)(D, D.sentados().map((x) => x[0]).filter((x) => x !== "muanlartins")) }, js)
/** `seg` seconds, filmed or let by. */
async function andar(seg, filmar = true) {
  for (let i = 0; i < seg * FPS; i++) {
    await quadro()
    // the oven works in real time: a moment for it now and then while nothing is being filmed
    if (!filmar) { if (i % 3 === 0) await p.waitForTimeout(6); continue }
    const jpg = await p.screenshot({ type: "jpeg", quality: 90 })
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once("drain", r))
  }
}
const ROTEIRO = [
  ["sushi", "D.say(l[3], '!sushi')", 7, 7],
  ["presente", "D.say(l[4], '!suco de uva @' + l[1])", 12, 7],
  ["barrado", "window.__sorte = 0.99; D.stand.vida(l[2], 'cerveja')", 14, 0],
  ["", "", 0, 9],
  ["bigode", "window.__sorte = undefined; setTimeout(() => (window.__sorte = 0.4), 6000); D.stand.vida(l[2], 'cerveja')", 24, 13],
  ["brinde", "window.__sorte = undefined; for (const x of [l[0], l[5], l[6], l[7]]) D.stand.vida(x, 'brinde')", 5, 0],
  ["", "D.stand.vida(l[0], 'brinde')", 0, 4],
  ["bola", "D.say(l[3], '!bola')", 0.4, 10],
  ["gol", "D.keys.g()", 0.2, 6],
  ["", "", 6, 0],
  ["deles", "D.keys.c()", 0.2, 5],
]
for (const [nome, js, espera, filma] of ROTEIRO) {
  if (js) await faz(js)
  await andar(espera, false)
  await andar(filma)
  if (nome) console.log(nome, (t / 1000).toFixed(1), await p.evaluate(() => JSON.stringify({ ...demoTorcida.stand.vidaAgora(), seqs: undefined })))
}
console.log(await p.evaluate(() => JSON.stringify(demoTorcida.stand.medidas)))
ff.stdin.end()
await new Promise((r) => ff.on("close", r))
await b.close()
