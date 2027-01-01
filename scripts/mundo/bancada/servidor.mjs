// A small server for the world's test pages: this checkout's public/ and this folder (at /bancada/), with the site's
// characters (/personagens/) passed through and kept in memory. Only this machine reaches it.
//   node scripts/mundo/bancada/servidor.mjs [port]
import { createServer } from "node:http"
import { readFile, readdir } from "node:fs/promises"
import { extname, join, normalize } from "node:path"
import { fileURLToPath } from "node:url"

const AQUI = fileURLToPath(new URL(".", import.meta.url))
const PUBLICO = join(AQUI, "../../../public")
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".glb": "model/gltf-binary", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".mundo": "application/octet-stream", ".svg": "image/svg+xml" }
// the world's models, made by scripts/mundo/blender/ and out of git
const MODELOS = process.env.MUNDO_MODELOS ?? join(process.env.HOME, ".local/share/muanlartins/mundo/modelos")
// the kit's files being tried, in place of the site's (the gestures of capture, until they're published)
const KIT = process.env.MUNDO_KIT ?? join(process.env.HOME, ".local/share/muanlartins/mundo/kit")
const guardados = new Map()

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, "http://x")
  const responder = (code, tipo, corpo) => res.writeHead(code, { "content-type": tipo, "cache-control": "no-store" }).end(corpo)
  try {
    if (pathname === "/lives.json") { // the lives the cinema shows: what the site already has of each
      const pasta = join(AQUI, "../../../content/lives"), dias = (await readdir(pasta)).filter((f) => /^\d{4}-\d\d-\d\d\w*\.json$/.test(f)).sort().reverse().slice(0, 16)
      const lives = await Promise.all(dias.map(async (f) => { const j = JSON.parse(await readFile(join(pasta, f), "utf8")); return { dia: j.date, video: j.video, dura: j.length, titulo: j.youtube?.title ?? j.youtube?.titulo ?? j.summary?.pt?.split(/[.:]/)[0] ?? j.date } }))
      return responder(200, TIPOS[".json"], JSON.stringify(lives.filter((l) => l.video)))
    }
    if (pathname === "/roadmap.json") { // the workshop's wall: what the site's roadmap says
      const { UPCOMING, SHIPPED } = await import("../../../content/changelog.ts"), so = ({ id, title, text, status, date, href }) => ({ id, title, text, status, date, href })
      return responder(200, TIPOS[".json"], JSON.stringify({ vem: UPCOMING.map(so), pronto: SHIPPED.slice(0, 12).map(so) }))
    }
    if (pathname.startsWith("/personagens/")) {
      const nosso = await readFile(join(KIT, normalize(pathname).split("/").at(-1))).catch(() => null)
      if (nosso) return responder(200, TIPOS[extname(pathname)], nosso)
      const chave = pathname + search
      if (!guardados.has(chave)) {
        const r = await fetch("https://muanlartins.com.br" + chave)
        guardados.set(chave, { code: r.status, tipo: r.headers.get("content-type") ?? "application/octet-stream", corpo: Buffer.from(await r.arrayBuffer()) })
      }
      const g = guardados.get(chave)
      return responder(g.code, g.tipo, g.corpo)
    }
    if (pathname === "/servidor/lugares.js") return responder(200, TIPOS[".js"], await readFile(join(AQUI, "../servidor/lugares.js"))) // the one file both sides read
    const raiz = pathname.startsWith("/bancada/") ? AQUI : pathname.startsWith("/assar/") ? join(AQUI, "../assar") : pathname.startsWith("/aincrad/") ? join(AQUI, "../aincrad") : pathname.startsWith("/modelos/") ? MODELOS : pathname.startsWith("/marca/") ? join(AQUI, "../../../brand/logo") : PUBLICO
    const rel = normalize(decodeURIComponent(pathname.replace(/^\/(bancada|assar|aincrad|modelos|marca)\//, "/")))
    if (rel.includes("..")) return responder(403, "text/plain", "")
    responder(200, TIPOS[extname(rel)] ?? "application/octet-stream", await readFile(join(raiz, rel)))
  } catch {
    responder(404, "text/plain", "")
  }
}).listen(Number(process.argv[2] ?? 8190), "127.0.0.1", () => console.log("http://127.0.0.1:" + (process.argv[2] ?? 8190) + "/bancada/personagens.html"))
