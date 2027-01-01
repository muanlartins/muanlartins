// node scripts/xadrez/teste/varre.mjs [parte] [partes]: every build at the table moves a piece across the whole board,
// cheers and despairs, in both seats, while colisao.js measures what goes into what. Needs the page's server on 8967
// and Playwright's shell in CHROMIUM. Prints, per player, the worst depth (metres), the longest stretch of the arm and
// how far thumb and forefinger were from the sides of the piece they carry.
import fs from "node:fs"
import os from "node:os"
import { chromium } from "playwright-core"
const [parte = 0, partes = 1] = process.argv.slice(2).map(Number)
const H = process.env.CHROMIUM ?? `${os.homedir()}/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell`
const n = await chromium.launch({ timeout: 15000, executablePath: H, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu"] })
const p = await n.newPage({ viewport: { width: 640, height: 360 } })
p.on("pageerror", (e) => console.log("ERRO", e.message))
await p.goto("http://127.0.0.1:8967/stream/xadrez.html?mudo&demo&plano=mesa&lance=24")
await p.waitForFunction(() => window.__xadrez?.praca?.naRoda.size >= 14, null, { timeout: 60000 })
await p.addScriptTag({ content: fs.readFileSync(new URL("./colisao.js", import.meta.url), "utf8") })
const r = await p.evaluate(async ({ parte, partes }) => {
  const P = __xadrez.praca, R = await criarRegua(P), T = R.THREE, out = []
  P.visivel = false
  const quem = [null, ...P.naRoda.keys()].filter((_, i) => i % partes === parte)
  for (const q of quem) for (const lado of ["e", "d"]) {
    if (q) await P.sentar(lado, { login: q })
    const j = P.jogadores[lado], pior = {}
    let estica = 0, erro = 0
    const medir = (fora) => {
      const f = R.medir(j, fora)
      for (const k in f) for (const a in f[k]) pior[`${k}.${a}`] = Math.max(pior[`${k}.${a}`] ?? 0, f[k][a])
      estica = Math.max(estica, j.lados.R.estica)
    }
    for (let k = 0; k < 40; k++) j.atualizar(1 / 30)
    medir([])
    const cor = lado === "e" ? "w" : "b", casas = lado === "e" ? ["d1", "a8", "h8", "a1", "h1", "e5", "h6", "d1"] : ["d8", "h1", "a1", "h8", "a8", "d4", "a3", "d8"]
    for (let i = 1; i < casas.length; i++) {
      const l = P.pecas.pegar({ de: casas[i - 1], para: casas[i], cor, peca: "r", captura: null })
      if (!l) { out.push("sem peça em " + casas[i - 1]); break }
      j.mover(l, 1.35)
      for (let k = 0; k < 55; k++) {
        j.atualizar(1 / 30)
        if (k % 4) continue
        medir([l.peca.o])
        if (j.ocupado && l.peca.o.position.y > 0.03) {
          const m = j.lados.R, [a, b] = [m.polegar, m.indicador].map((d) => d.ponta.getWorldPosition(new T.Vector3()))
          // each pad as far from the piece as the grip is wide
          for (const v of [a, b]) erro = Math.max(erro, Math.abs(v.distanceTo(j.maoEm) - m.raio - j.corpo.palma * 0.1))
        }
      }
    }
    j.festejar(2)
    for (let k = 0; k < 60; k++) { j.atualizar(1 / 30); if (k % 6 === 0) medir([]) }
    j.sentir("triste", 2)
    for (let k = 0; k < 60; k++) { j.atualizar(1 / 30); if (k % 6 === 0) medir([]) }
    out.push(`${(q ?? "os da demo").padEnd(18)} ${lado} dobra ${j.corpo.maxima.toFixed(1)} folga ${j.corpo.folga.toFixed(3)} estica ${estica.toFixed(2)} erro ${erro.toFixed(3)} ${JSON.stringify(pior)}`)
  }
  return out.join("\n")
}, { parte, partes })
console.log(r)
await n.close()
