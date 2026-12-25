// node scripts/podio/foto.mjs <saida-prefixo> <s1,s2,…> [extra da URL]: the ceremony at those seconds, as JPEGs.
import { abrir, navegador } from "./pagina.mjs"
const [saida, quando, extra] = process.argv.slice(2)
const b = await navegador()
const p = await abrir(b, extra)
const t0 = Date.now()
let antes = 0
for (const s of quando.split(",").map(Number)) {
  await p.avancar(s - antes)
  antes = s
  console.log(s, await p.pg.evaluate(() => window.__podio?.fase))
  await p.pg.screenshot({ path: `${saida}-${String(s).padStart(5, "0")}.jpg`, type: "jpeg", quality: 88 })
}
console.log("fase", await p.pg.evaluate(() => window.__podio?.fase), `${antes} s em ${((Date.now() - t0) / 1000).toFixed(0)} s`)
await b.close()
