// The Sala de Análise's controls, tried for real (Luan, 2026-12-30: "se elas vão funcionar apropriadamente"): the dock
// and the scene as two pages of one browser, as in OBS, talking only through their shared storage. It opens a .replay
// with the dock's own file picker, works every control as a hand would and checks what the scene did.
//   python3 scripts/analise/servidor.py &
//   node scripts/analise/controles.mjs <a .replay> [another .replay] [--fotos <folder>] [--url http://127.0.0.1:8872/stream/]
import { existsSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
const { chromium } = await import(process.env.PLAYWRIGHT ?? "/home/muanl/repos/muanlartins/node_modules/playwright-core/index.mjs")
const args = process.argv.slice(2)
const opcao = (n, d) => (args.includes(n) ? args.splice(args.indexOf(n), 2)[1] : d)
const fotos = opcao("--fotos", ""), base = opcao("--url", "http://127.0.0.1:8872/stream/")
const dock = opcao("--painel", "analise-painel.html") // or "sala-painel.html?cena=analise"
const [um, dois] = args
const exe = `${homedir()}/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell`
const b = await chromium.launch({ executablePath: existsSync(exe) ? exe : undefined, args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist", "--enable-gpu", "--no-sandbox"] })
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } })
const erros = []
const abrir = async (url, tam) => {
  const p = await ctx.newPage()
  if (tam) await p.setViewportSize(tam)
  p.on("pageerror", (e) => erros.push(`${url}: ${e.message}`))
  p.on("console", (m) => m.type() === "error" && !/404|Failed to load|CORS|ERR_/.test(m.text()) && erros.push(`${url}: ${m.text().slice(0, 300)}`))
  await p.goto(base + url)
  return p
}
let falhas = 0, feitos = 0
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))
const painel = await abrir(dock, { width: 460, height: 2300 })
let cena = await abrir("analise.html?mudo")
const pronta = () => cena.waitForFunction(() => window.__pronta, null, { timeout: 90000 })
const na = (fn, arg) => cena.evaluate(fn, arg)
/** Waits up to `ms` for `fn` to hold in the scene. */
async function confere(nome, fn, arg, ms = 6000) {
  feitos++
  const ate = Date.now() + ms
  let v = false
  while (Date.now() < ate && !(v = await na(fn, arg).catch(() => false))) await espera(120)
  if (!v) falhas++
  console.log(`${v ? "ok    " : "FALHOU"} ${nome}`)
  return v
}
const clicar = (sel) => painel.click(sel)
const foto = async (n) => {
  if (!fotos) return
  await cena.screenshot({ path: `${fotos}/${n}.jpg`, type: "jpeg", quality: 88 })
}
const est = () => na(() => __analise.estado())

await pronta()
await confere("a sala abre sem replay", () => !__analise.estado()?.carros)
await foto("00-vazia")
await painel.setInputFiles("#an-arquivo", um)
await confere("abrir um .replay pelo painel", () => __analise.estado()?.carros?.length >= 2, null, 40000)
await painel.waitForSelector("#an-com-replay:not([hidden])")
await foto("01-aberto")
await clicar("#an-tocar")
await confere("tocar", () => __analise.ponte().playback.playing)
await clicar("#an-tocar")
await confere("pausar", () => !__analise.ponte().playback.playing)
const t0 = (await est()).t
await clicar('[data-pular="5"]')
await confere("+5 s", (t) => Math.abs(__analise.ponte().playback.time - t - 5) < 0.6, t0)
const t1 = await na(() => __analise.ponte().playback.time)
await clicar('[data-pular="-0.1"]')
await confere("um tiquinho para trás", (t) => Math.abs(__analise.ponte().playback.time - t + 0.1) < 0.02, t1)
await clicar('[data-vel="0.25"]')
await confere("0,25×", () => __analise.ponte().playback.speed === 0.25)
await clicar('[data-vel="1"]')
await confere("1×", () => __analise.ponte().playback.speed === 1)
if ((await est()).gols.length) {
  await painel.waitForSelector("[data-gol]")
  await painel.evaluate(() => document.querySelector("[data-gol='0']").click())
  await confere("ir para o gol", () => { const e = __analise.estado(); return e.tocando && e.t > e.gols[0].t - 7.2 && e.t < e.gols[0].t }, null, 3000)
}
await clicar("#an-repetir")
await confere("repetir o trecho", () => __analise.estado().repetir)
await clicar("#an-repetir")
await confere("parar de repetir", () => !__analise.estado().repetir)
await painel.evaluate(() => { const x = document.getElementById("an-barra"); x.value = (Number(x.min) + Number(x.max)) / 2; x.dispatchEvent(new Event("input", { bubbles: true })) })
await confere("a barra do tempo", () => { const e = __analise.estado(); return Math.abs(e.t - (e.inicio + e.fim) / 2) < 3 })
if ((await est()).tocando) await clicar("#an-tocar")
await confere("pausado", () => !__analise.estado().tocando)
for (const p of ["geral", "bancada", "paciente", "negatoscopio", "mesa", "lado", "cima"]) {
  await clicar(`[data-plano="${p}"]`)
  await confere(`plano ${p}`, (x) => __analise.estado().plano === x, p)
  await espera(2300)
  await foto(`02-${p}`)
}
// a piece dragged on the dock's pitch lands where the finger left it
{
  const alvo = (await est()).pecas.findIndex((x) => x[2])
  const caixa = await painel.locator("#an-campo").boundingBox()
  const E = Math.min(1240 / 122, 860 / 83.92) * (caixa.width / 1240)
  const px = ([x, z]) => [caixa.x + caixa.width / 2 + z * E, caixa.y + caixa.height / 2 - x * E]
  await painel.waitForTimeout(600)
  const de = px((await est()).pecas[alvo])
  await painel.mouse.move(...de)
  await painel.mouse.down()
  await painel.mouse.move(...px([10, -12]), { steps: 6 })
  await painel.mouse.up()
  await confere("arrastar um carro na mesa", () => __analise.mesa.pecas.some((c) => c.movida && Math.hypot(c.movida.x - 10, c.movida.z + 12) < 1.5))
  await espera(900)
  await foto("03-arrastado")
  if (fotos) await painel.screenshot({ path: `${fotos}/painel.png` })
  await clicar("#an-desfazer")
  await confere("pôr todos de volta", () => __analise.mesa.pecas.every((c) => !c.movida))
}
for (const l of ["raiox", "calor", "rastros", "ficha"]) {
  const antes = (await est())[l]
  await painel.waitForTimeout(400)
  await clicar(`[data-liga="${l}"]`)
  await confere(`${l} ${antes ? "desliga" : "liga"}`, ([k, a]) => __analise.estado()[k] === !a, [l, antes])
  await espera(2300)
  await foto(`04-${l}`)
  await painel.waitForTimeout(400)
  await clicar(`[data-liga="${l}"]`)
  await confere(`${l} volta`, ([k, a]) => __analise.estado()[k] === a, [l, antes])
}
await clicar('[data-plano="telao"]')
await confere("telão cheio, pronto para riscar", () => __analise.estado().podeRiscar, null, 9000)
for (const c of ["paciente", "atras", "overhead", "director"]) {
  await clicar(`[data-camera="${c}"]`)
  await confere(`câmera ${c}`, (x) => __analise.estado().camera === x, c)
}
await confere("a imagem pausada chega ao painel", () => (localStorage.getItem("analise:quadro") ?? "").length > 5000)
await painel.waitForTimeout(900)
await clicar('[data-ferramenta="seta"]')
{
  const c = await painel.locator("#an-riscar").boundingBox()
  await painel.mouse.move(c.x + c.width * 0.3, c.y + c.height * 0.6)
  await painel.mouse.down()
  await painel.mouse.move(c.x + c.width * 0.6, c.y + c.height * 0.4, { steps: 5 })
  await painel.mouse.up()
  await confere("riscar por cima", () => document.querySelectorAll("#mao > *").length === 1)
  await foto("05-riscado")
  await clicar("#an-apagar")
  await confere("apagar os riscos", () => !document.querySelector("#mao > *"))
}
await clicar("#an-marcar")
await confere("marcar paciente e bola", () => document.querySelectorAll("#tracos > *").length > 0 || "nenhum dos dois na imagem")
await clicar("#an-tocar")
await confere("tocar apaga os riscos", () => !document.querySelector("#tracos > *") && !document.querySelector("#mao > *"))
await clicar("#an-tocar")
await clicar('[data-carimbo="1"]')
await confere("carimbo", () => document.getElementById("carimbo").innerText.toLowerCase().includes("rota"))
await espera(700)
await foto("06-carimbo")
await painel.fill("#an-proprio", "Faltou combinar com a bola")
await clicar("#an-bater")
await confere("carimbo com texto próprio", () => document.getElementById("carimbo").innerText.toLowerCase().includes("faltou"))
await espera(700)
await foto("06-proprio")
await painel.waitForTimeout(500)
await painel.selectOption("#an-paciente", "1")
await confere("trocar de paciente", () => __analise.estado().paciente === 1 && __analise.elenco.paciente?.pronto, null, 15000)
await confere("a chapa do novo paciente começa limpa", () => __analise.sessao.carimbos.length === 0)
await painel.fill("#an-queixa", "foi a internet")
await painel.press("#an-queixa", "Enter")
await confere("queixa", () => document.getElementById("fi-queixa").textContent === "“foi a internet”")
await painel.fill('[data-carro="1"]', "leila_m_30")
await painel.press('[data-carro="1"]', "Enter")
await confere("dizer de quem é o carro", () => __analise.estado().carros[1].login === "leila_m_30" && __analise.elenco.paciente?.login === "leila_m_30" && __analise.elenco.paciente.pronto, null, 15000)
await confere("o RLR mostra o nome novo", () => __analise.ponte().replay.cars[1].name.toLowerCase() === "leila_m_30")
await painel.fill("#an-c1", "exp0nja")
await painel.press("#an-c1", "Enter")
await confere("comentarista escolhido", () => __analise.elenco.comentarista_1?.login === "exp0nja" && __analise.elenco.comentarista_1.pronto, null, 15000)
await clicar("#an-abertura")
await confere("abertura", () => !document.getElementById("abertura").classList.contains("fora"))
await espera(5200)
await painel.evaluate(() => { const x = document.getElementById("an-musica"); x.value = 0.2; x.dispatchEvent(new Event("input", { bubbles: true })) })
await confere("volume da música", () => Math.abs(__analise.estado().musica - 0.2) < 0.01)
await clicar('[data-plano="auto"]')
await confere("corte automático", () => __analise.estado().auto)
// the scene left the air and came back (OBS unloads the page)
await espera(3300)
const antes = await est()
await cena.close()
cena = await abrir("analise.html?mudo")
await pronta()
await confere("trocar de cena e voltar: mesma partida, mesmo ponto, mesmo paciente", (a) => { const e = __analise.estado(); return e.replay?.id === a.replay.id && Math.abs(e.t - a.t) < 4 && e.paciente === a.paciente && e.carros[1].login === "leila_m_30" }, antes, 20000)
await espera(1500)
await foto("07-voltou")
await clicar('[data-plano="paciente"]')
await espera(2400)
await foto("08-paciente")
await clicar('[data-plano="bancada"]')
await espera(2400)
await foto("09-bancada")
await clicar('[data-plano="negatoscopio"]')
await espera(2400)
await foto("10-chapa")
if (dois) {
  await painel.setInputFiles("#an-arquivo", dois)
  await confere("abrir outra partida por cima", (id) => __analise.estado().replay?.id !== id && __analise.estado().carros?.length >= 2, antes.replay.id, 40000)
}
writeFileSync("/tmp/claude-analise-ruim.replay", "isto não é um replay")
await painel.setInputFiles("#an-arquivo", "/tmp/claude-analise-ruim.replay")
await confere("um arquivo que não é replay: avisa em vez de travar", () => !!__analise.estado().erro, null, 15000)
console.log(`${feitos - falhas}/${feitos} controles`, erros.length ? `\nerros nas páginas:\n${[...new Set(erros)].join("\n")}` : "· nenhum erro nas páginas")
await b.close()
process.exit(falhas || erros.length ? 1 : 0)
