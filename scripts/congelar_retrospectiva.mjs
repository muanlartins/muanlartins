// Freezes the Retrospectiva's numbers (Luan, 2026-12-27), which are otherwise read live and would go on into 2027:
//
//     node scripts/congelar_retrospectiva.mjs [--teste <folder>]
//
// It keeps the Σ API's answers and the channel's year as the site has them now, in public/retrospectiva-2026/
// (geral.json: the crowd, the duels' and races' totals, everyone's ideas and matches, the channel's year;
// <login>.json: one viewer's Σ, duels and races), and sets CONGELADA in content/retrospectiva.ts, from when the page
// reads those files instead. It writes nothing unless every viewer was read. --teste writes to another folder and
// leaves CONGELADA alone. .github/workflows/congelar-retrospectiva.yml runs it once, on 2027-01-01 at 3h.
import fs from "node:fs"
import path from "node:path"

const API = "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"
const SITE = "https://muanlartins.com.br"
const CONTEUDO = "content/retrospectiva.ts"
const i = process.argv.indexOf("--teste")
const pasta = i > 0 ? process.argv[i + 1] : "public/retrospectiva-2026"

async function ler(url) {
  for (let vez = 1; ; vez++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000) })
      if (!r.ok) throw new Error(`${r.status} ${url}`)
      return await r.json()
    } catch (erro) {
      if (vez === 5) throw erro
      await new Promise((ok) => setTimeout(ok, 1000 * 2 ** vez))
    }
  }
}

if (i < 0 && /CONGELADA = true/.test(fs.readFileSync(CONTEUDO, "utf8"))) {
  console.log("Já congelada: nada a fazer.")
  process.exit(0)
}
const [{ pessoas }, duelos, corridas, dados, canal] = await Promise.all([
  ler(`${API}/audiencia`),
  ler(`${API}/duelos`),
  ler(`${API}/corridas`),
  ler(`${SITE}/torcedor/dados.json`),
  ler(`${SITE}/retrospectiva/canal.json`),
])
if (!pessoas?.length) throw new Error("A audiência veio vazia.")

const lidas = new Map()
const fila = pessoas.map((p) => p.login)
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let login = fila.shift(); login; login = fila.shift()) {
      const q = encodeURIComponent(login)
      const [person, duels, races] = await Promise.all([ler(`${API}/pessoa?login=${q}`), ler(`${API}/duelos?login=${q}`), ler(`${API}/corridas?login=${q}`)])
      lidas.set(login, { person, duels, races })
    }
  }),
)

fs.mkdirSync(pasta, { recursive: true })
const gravar = (nome, valor) => fs.writeFileSync(path.join(pasta, `${nome}.json`), JSON.stringify(valor))
for (const [login, valor] of lidas) gravar(login, valor)
gravar("geral", { pessoas, duelos: { total: duelos.total, duelistas: duelos.duelistas }, corridas: { total: corridas.total, corredores: corridas.corredores }, dados, canal })
if (i < 0) fs.writeFileSync(CONTEUDO, fs.readFileSync(CONTEUDO, "utf8").replace("CONGELADA: boolean = false", "CONGELADA: boolean = true"))
console.log(`${lidas.size} pessoas guardadas em ${pasta}.`)
