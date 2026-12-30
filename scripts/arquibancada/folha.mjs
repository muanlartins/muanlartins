// node scripts/arquibancada/folha.mjs <out.png> [sequence …]: the stand's sequences (torcedor3d/sequencias.js) as a sheet, a row
// each, on one character (GENTE=KP:malu or a K1: code). Served as previa.mjs says. Look for a face hidden, a hand
// through the head, a jump between two pictures.
import { navegador } from "../podio/pagina.mjs"
const [saida, ...quais] = process.argv.slice(2)
const BASE = process.env.BASE ?? "http://127.0.0.1:8877"
const b = await navegador()
const p = await b.newPage({ viewport: { width: 2000, height: 900 } })
p.on("pageerror", (e) => console.log("ERRO", e.message))
await p.route("**/folha.html", (r) => r.fulfill({ contentType: "text/html", body: `<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.182.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.182.0/examples/jsm/"}}</script><body style="margin:0;background:#3a4a78;font:12px sans-serif;color:#fff">` }))
await p.goto(`${BASE}/folha.html`)
await p.evaluate(async ([quais, gente]) => {
  const P = await import("/stream/torcedor3d/personagem.js")
  const S = await import("/stream/torcedor3d/sequencias.js")
  for (const n of quais.length ? quais : Object.keys(S.SEQUENCIAS)) {
    const f = await P.fotos(gente, S.posesDe(n), { altura: 120 })
    const l = document.createElement("div")
    l.style = "display:flex;align-items:end;border-bottom:1px solid #fff5"
    l.append(Object.assign(document.createElement("b"), { textContent: n, style: "width:110px" }), ...Object.values(f))
    document.body.append(l)
  }
}, [quais, process.env.GENTE ?? "KP:malu"])
await p.screenshot({ path: saida, fullPage: true })
await b.close()
