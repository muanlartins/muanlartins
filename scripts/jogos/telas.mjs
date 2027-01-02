// What plays on the arcade's machines (public/stream/jogos/fliperama/): each game filmed from its own scene, bots playing, as
// 16 frames in a 4 × 4 sheet (`<game>.webp`) and a still for the phones' card (`<game>-capa.webp`). Again when a game
// changes its looks, or a new one comes (add its moment to FILMES).
//   node scripts/jogos/telas.mjs quiz bomba …        needs the scenes' baked files and a GPU; about a minute each
import { execFileSync, spawn } from "node:child_process"
import { mkdtempSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const { chromium } = await import(process.env.PLAYWRIGHT ?? "/home/muanl/repos/muanlartins/node_modules/playwright-core/index.mjs")
const RAIZ = fileURLToPath(new URL("../../", import.meta.url))
// the phase it's filmed in, how long into it, and which frame is the still; `dois`, a duel; `passo`, ms between frames (they play 200 apart); `solo`, a page that plays by itself, and its clip
const FILMES = {
  quiz: { fase: "escolha", em: 0.6, capa: 4 },
  jokenpo: { fase: "revelada", em: 0.4, capa: 8, dois: true },
  bomba: { fase: "vez", em: 2, capa: 3, passo: 320 },
  faroeste: { fase: "sinal", em: 0, capa: 4, dois: true },
  danca: { fase: "tocando", em: 9, capa: 6, dois: true },
  desenho: { fase: "desenho", em: 3.5, capa: 13, passo: 450 },
  stop: { fase: "escrevendo", em: 2, capa: 6 },
  ultimodepe: { fase: "anda", em: 2, capa: 6 },
  damas: { fase: "vez", em: 6, capa: 6, dois: true, passo: 450 },
  maldade: { solo: "maldade.html?robo=certo", em: 2.2, capa: 5, clip: { x: 250, y: 150, width: 680, height: 510 } },
}
const ESPERA = 75_000
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))

/** The page plays alone: past its opening card, until the run is on. */
async function comecarSolo(p) {
  await p.waitForFunction(() => window.__pista, null, { timeout: ESPERA })
  await dormir(6000)
  await p.keyboard.press("Enter")
  await p.mouse.click(640, 360)
  await p.waitForFunction(() => window.__pista.ver().estado === "correndo" && window.__pista.ver().rodada === 2, null, { timeout: ESPERA, polling: 50 })
}

async function filmar(nome, porta) {
  const f = FILMES[nome]
  const sobe = (arquivo, ...args) => spawn(process.execPath, [`${RAIZ}infra/sala/local/${arquivo}`, ...args], { env: { ...process.env, PORTA: porta }, stdio: "ignore" })
  const filhos = [sobe("servidor.mjs")]
  await dormir(1200)
  filhos.push(sobe("robos.mjs", "12", "--sala", `ws://localhost:${porta}`, "--vota", "0", "--cai", "0.05"))
  const casa = homedir()
  const nav = await chromium.launch({
    executablePath: process.env.CHROMIUM ?? `${casa}/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell`,
    args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist", "--enable-gpu", "--no-sandbox"],
    env: { ...process.env, GALLIUM_DRIVER: "d3d12", LD_LIBRARY_PATH: `/usr/lib/wsl/lib:${casa}/.local/share/chromium-libs/usr/lib/x86_64-linux-gnu` },
  })
  try {
    const p = await nav.newPage({ viewport: f.solo ? { width: 1280, height: 720 } : { width: 1260, height: 540 } }) // the stage at half its size, the controls beside it
    await p.goto(f.solo ? `http://localhost:${porta}/stream/${f.solo}` : `http://localhost:${porta}/stream/jogos.html?teste&mudo#chave=local`)
    // the game's own pieces stay; the lists of names and the invitations don't fit a small screen
    await p.addStyleTag({ content: ".q-chamada, .q-placar, .l-lista, .l-nomes, .b-roda, .d-rodape, .u-placar, .etiquetas, .m-pe, .m-viloes { display: none !important }" })
    if (f.solo) await comecarSolo(p)
    else {
      await p.waitForFunction(() => window.__sala?.estado.gente.length > 8, null, { timeout: ESPERA })
      await p.evaluate((n) => window.__abrir(n), nome)
      await p.waitForFunction((n) => window.__jogos?.nome === n && window.__sala.estado.jogo?.fase === "chamada", nome, { timeout: ESPERA })
      await dormir(f.dois ? 7000 : 4000) // the characters, and the bots saying they're in
      await p.evaluate(() => window.__sala.acao("comecar"))
      await p.waitForFunction((fase) => window.__sala.estado.jogo?.fase === fase, f.fase, { timeout: ESPERA, polling: 50 })
    }
    await dormir(f.em * 1000)
    const quadros = []
    const comeco = Date.now()
    for (let i = 0; i < 16; i++) {
      await dormir(Math.max(0, comeco + i * (f.passo ?? 200) - Date.now()))
      quadros.push(await p.screenshot({ type: "jpeg", quality: 95, clip: f.clip ?? { x: 120, y: 0, width: 720, height: 540 } }))
    }
    const tmp = mkdtempSync(join(tmpdir(), "telas-"))
    quadros.forEach((q, i) => writeFileSync(join(tmp, `${String(i).padStart(2, "0")}.jpg`), q))
    const pasta = `${RAIZ}public/stream/jogos/fliperama/`
    const ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a])
    ff("-framerate", "5", "-i", join(tmp, "%02d.jpg"), "-vf", "scale=320:240:flags=lanczos,tile=4x4", "-frames:v", "1", "-c:v", "libwebp", "-quality", "76", `${pasta}${nome}.webp`)
    ff("-i", join(tmp, `${String(f.capa).padStart(2, "0")}.jpg`), "-vf", "scale=480:360:flags=lanczos", "-c:v", "libwebp", "-quality", "78", `${pasta}${nome}-capa.webp`)
    console.log(`${nome}: ${((Date.now() - comeco) / 1000).toFixed(1)} s`)
  } finally {
    await nav.close()
    filhos.forEach((x) => x.kill())
  }
}

const quais = process.argv.slice(2)
for (const [i, nome] of (quais.length ? quais : Object.keys(FILMES)).entries()) await filmar(nome, 8200 + (process.pid % 90) + i * 91).catch((e) => console.error(`${nome}: ${e.message.split("\n")[0]}`))
