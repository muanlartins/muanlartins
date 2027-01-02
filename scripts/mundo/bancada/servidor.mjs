// A small server for the world's test pages: this checkout's public/ and this folder (at /bancada/), with the site's
// characters (/personagens/) passed through and kept in memory. Only this machine reaches it.
//   node scripts/mundo/bancada/servidor.mjs [port]
import { createServer } from "node:http"
import { appendFile, mkdir, readFile, readdir } from "node:fs/promises"
import { extname, join, normalize } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { gzip } from "node:zlib"
import { criarForno } from "../assar/forno.mjs"

const AQUI = fileURLToPath(new URL(".", import.meta.url))
const PUBLICO = join(AQUI, "../../../public")
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".glb": "model/gltf-binary", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".mundo": "application/octet-stream", ".svg": "image/svg+xml" }
// the world's models, made by scripts/mundo/blender/ and out of git
const MODELOS = process.env.MUNDO_MODELOS ?? join(process.env.HOME, ".local/share/muanlartins/mundo/modelos")
// the kit's files being tried, in place of the site's (the gestures of capture, until they're published)
const KIT = process.env.MUNDO_KIT ?? join(process.env.HOME, ".local/share/muanlartins/mundo/kit")
// what each machine measured (medicao.js), a file a visit
const MEDIDAS = process.env.MUNDO_MEDIDAS ?? join(process.env.HOME, ".local/share/muanlartins/mundo/medidas")
const guardados = new Map()
const apertados = new Map() // squeezed once, as the site's CDN will
const apertar = promisify(gzip)

const PORTA = Number(process.argv[2] ?? 8190), corpo = criarForno({ modelos: MODELOS, porta: PORTA })

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, "http://x")
  const responder = async (code, tipo, corpo) => {
    const cabe = { "content-type": tipo, "cache-control": "no-store" }
    if (corpo.length < 2e4 || /^(image|video|audio)\/(?!svg)/.test(tipo) || !/gzip/.test(req.headers["accept-encoding"] ?? "")) return res.writeHead(code, cabe).end(corpo)
    const antes = apertados.get(pathname), igual = antes && antes.de.equals(Buffer.from(corpo))
    const leve = igual ? antes.leve : await apertar(corpo)
    if (!igual) apertados.set(pathname, { de: Buffer.from(corpo), leve })
    res.writeHead(code, { ...cabe, "content-encoding": "gzip" }).end(leve)
  }
  try {
    if (pathname === "/perfil") return await responder(200, TIPOS[".html"], `<!doctype html><meta charset="utf-8"><title>Entrando</title><script type="module">import { voltar } from "/bancada/conta.js"; location.replace(voltar())</script>`) // the site's page, as far as signing in goes
    if (pathname === "/medida" && req.method === "POST") {
      let corpo = ""; for await (const b of req) { corpo += b; if (corpo.length > 2e4) return await responder(413, "text/plain", "") }
      const m = JSON.parse(corpo); if (!/^\d{14}$/.test(m.sessao)) return await responder(400, "text/plain", "")
      await mkdir(MEDIDAS, { recursive: true }); await appendFile(join(MEDIDAS, m.sessao + ".jsonl"), JSON.stringify(m) + "\n")
      return await responder(200, "text/plain", "")
    }
    if (pathname.startsWith("/gente/")) { const c = await corpo(new URLSearchParams(search).get("de")); return await responder(c ? 200 : 404, "application/octet-stream", c ?? "") } // somebody's own character, baked when it's new
    if (pathname === "/lives.json") { // the lives the cinema shows: what the site already has of each
      const pasta = join(AQUI, "../../../content/lives"), dias = (await readdir(pasta)).filter((f) => /^\d{4}-\d\d-\d\d\w*\.json$/.test(f)).sort().reverse().slice(0, 16)
      const lives = await Promise.all(dias.map(async (f) => { const j = JSON.parse(await readFile(join(pasta, f), "utf8")); return { dia: j.date, video: j.video, dura: j.length, titulo: j.youtube?.title ?? j.youtube?.titulo ?? j.summary?.pt?.split(/[.:]/)[0] ?? j.date } }))
      return await responder(200, TIPOS[".json"], JSON.stringify(lives.filter((l) => l.video)))
    }
    if (pathname === "/roadmap.json") { // the workshop's wall: what the site's roadmap says
      const { UPCOMING, SHIPPED } = await import("../../../content/changelog.ts"), so = ({ id, title, text, status, date, href }) => ({ id, title, text, status, date, href })
      return await responder(200, TIPOS[".json"], JSON.stringify({ vem: UPCOMING.map(so), pronto: SHIPPED.slice(0, 12).map(so) }))
    }
    if (pathname.startsWith("/personagens/")) {
      const nosso = await readFile(join(KIT, normalize(pathname).split("/").at(-1))).catch(() => null)
      if (nosso) return await responder(200, TIPOS[extname(pathname)], nosso)
      const chave = pathname + search
      if (!guardados.has(chave)) {
        const r = await fetch("https://muanlartins.com.br" + chave)
        guardados.set(chave, { code: r.status, tipo: r.headers.get("content-type") ?? "application/octet-stream", corpo: Buffer.from(await r.arrayBuffer()) })
      }
      const g = guardados.get(chave)
      return await responder(g.code, g.tipo, g.corpo)
    }
    const dosDois = /^\/servidor\/(lugares|assentos|trens|protocolo|cinema|torcida|bichos)\.js$/.exec(pathname); if (dosDois) return await responder(200, TIPOS[".js"], await readFile(join(AQUI, "../servidor", dosDois[1] + ".js"))) // what both sides read
    const raiz = pathname.startsWith("/bancada/") ? AQUI : pathname.startsWith("/assar/") ? join(AQUI, "../assar") : pathname.startsWith("/aincrad/") ? join(AQUI, "../aincrad") : pathname.startsWith("/modelos/") ? MODELOS : pathname.startsWith("/marca/") ? join(AQUI, "../../../brand/logo") : PUBLICO
    const rel = normalize(decodeURIComponent(pathname.replace(/^\/(bancada|assar|aincrad|modelos|marca)\//, "/")))
    if (rel.includes("..")) return await responder(403, "text/plain", "")
    await responder(200, TIPOS[extname(rel)] ?? "application/octet-stream", await readFile(join(raiz, rel)))
  } catch {
    responder(404, "text/plain", "")
  }
}).listen(Number(process.argv[2] ?? 8190), "127.0.0.1", () => console.log("http://127.0.0.1:" + (process.argv[2] ?? 8190) + "/bancada/personagens.html"))
