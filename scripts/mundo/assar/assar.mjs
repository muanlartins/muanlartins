// Bakes the moves and the people the world draws, in a Chromium without a window, through the bench's server.
//   node scripts/mundo/assar/assar.mjs movimentos             → movimentos.mundo
//   node scripts/mundo/assar/assar.mjs chao                   → chao.mundo, where one can walk (chao.png to look at)
//   node scripts/mundo/assar/assar.mjs gente <id>=<ref> …     → gente/<id>.mundo   (ref: KP:login, a K1 recipe or a ready one's id)
// Needs servidor.mjs running and Playwright's Chromium.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { createRequire } from "node:module"

const LAR = process.env.HOME
const SAIDA = process.env.MUNDO_MODELOS ?? join(LAR, ".local/share/muanlartins/mundo/modelos")
const req = createRequire(process.env.MUNDO_MODULOS ?? join(LAR, "repos/muanlartins/package.json"))
const { chromium } = req("playwright-core")
const D = join(LAR, ".cache/ms-playwright")
const exe = join(D, readdirSync(D).filter((d) => d.startsWith("chromium_headless_shell")).sort().at(-1), "chrome-headless-shell-linux64/chrome-headless-shell")
export const CLIPES = ["em_pe", "trocar_peso", "andar", "correr", "trote", "passear", "corrida", "salto_sobe", "salto_ar", "salto_pousa", "conversar", "dar_tchau", "bater_palmas", "danca", "passinho", "comemora", "pular_de_alegria", "vibrar", "rir", "triste", "reclamar", "sim", "nao", "reverencia", "emburrado", "beber", "no_telefone", "sentar", "levantar", "sentado_quieto", "sentado_falando", "sentado_comendo", "sentado_jogando", "deitado", "pulo_sobe", "pulo_ar", "pulo_pousa", "boxe_guarda", "boxe_um_dois", "boxe_bloqueio", "apanhar_peito", "nocaute", "levantar_do_chao", "invocar_pakkun", "arremessar", "nadar", "boiar"]

const [, , oque, ...resto] = process.argv
const b = await chromium.launch({ executablePath: exe, args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist", "--enable-gpu", "--no-sandbox"] })
const abrir = async () => {
  const p = await b.newPage()
  p.on("pageerror", (e) => console.log("[erro]", e.message))
  await p.goto(`http://127.0.0.1:${process.env.MUNDO_PORTA ?? 8190}/assar/assar.html`)
  await p.waitForFunction("window.__pronto === true", null, { timeout: 60000 })
  return p
}
const gravar = (nome, b64) => { mkdirSync(join(SAIDA, "gente"), { recursive: true }); writeFileSync(join(SAIDA, nome), Buffer.from(b64, "base64")) }
if (oque === "movimentos") {
  const { b64, ...r } = await (await abrir()).evaluate((c) => __movimentos(c), CLIPES)
  gravar("movimentos.mundo", b64)
  console.log(JSON.stringify(r, null, 0).replaceAll("},", "},\n"), "\n", readFileSync(join(SAIDA, "movimentos.mundo")).length >> 10, "KB")
} else if (oque === "gente") {
  const fila = resto.map((x) => { const i = x.indexOf("="); return [x.slice(0, i), x.slice(i + 1)] })
  await Promise.all(Array.from({ length: Math.min(3, fila.length) }, async () => {
    const p = await abrir()
    for (let x; (x = fila.shift()); ) {
      const r = await p.evaluate((ref) => __assar(ref), x[1]).catch((e) => ({ erro: e.message }))
      if (r.b64) gravar(`gente/${x[0]}.mundo`, r.b64)
      delete r.b64
      console.log(x[0], JSON.stringify(r))
    }
  }))
} else if (oque === "chao") {
  const p = await b.newPage()
  p.on("console", (m) => m.type() !== "log" && console.log(m.text().slice(0, 300)))
  await p.goto(`http://127.0.0.1:${process.env.MUNDO_PORTA ?? 8190}/bancada/ilha.html?gente=0&grama=0&dpr=1&inteiras`)
  await p.waitForFunction("window.__pronto === true", null, { timeout: 60000 })
  const r = await p.evaluate(() => __chao())
  gravar("chao.mundo", r.b64); gravar("chao.png", r.ver)
  console.log(r.livres, "celas livres de 20 cm", (r.b64.length * 0.75) >> 10, "KB")
} else console.log("movimentos | gente id=ref …")
await b.close()
