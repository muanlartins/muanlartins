// A small server for the world's test pages: this checkout's public/ and this folder (at /bancada/), with the site's
// characters (/personagens/) passed through and kept in memory. Only this machine reaches it.
//   node scripts/mundo/bancada/servidor.mjs [port]
import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { extname, join, normalize } from "node:path"
import { fileURLToPath } from "node:url"

const AQUI = fileURLToPath(new URL(".", import.meta.url))
const PUBLICO = join(AQUI, "../../../public")
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".glb": "model/gltf-binary", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".svg": "image/svg+xml" }
// the world's models, made by scripts/mundo/blender/ and out of git
const MODELOS = process.env.MUNDO_MODELOS ?? join(process.env.HOME, ".local/share/muanlartins/mundo/modelos")
const guardados = new Map()

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, "http://x")
  const responder = (code, tipo, corpo) => res.writeHead(code, { "content-type": tipo, "cache-control": "no-store" }).end(corpo)
  try {
    if (pathname.startsWith("/personagens/")) {
      const chave = pathname + search
      if (!guardados.has(chave)) {
        const r = await fetch("https://muanlartins.com.br" + chave)
        guardados.set(chave, { code: r.status, tipo: r.headers.get("content-type") ?? "application/octet-stream", corpo: Buffer.from(await r.arrayBuffer()) })
      }
      const g = guardados.get(chave)
      return responder(g.code, g.tipo, g.corpo)
    }
    const raiz = pathname.startsWith("/bancada/") ? AQUI : pathname.startsWith("/modelos/") ? MODELOS : PUBLICO
    const rel = normalize(decodeURIComponent(pathname.replace(/^\/(bancada|modelos)\//, "/")))
    if (rel.includes("..")) return responder(403, "text/plain", "")
    responder(200, TIPOS[extname(rel)] ?? "application/octet-stream", await readFile(join(raiz, rel)))
  } catch {
    responder(404, "text/plain", "")
  }
}).listen(Number(process.argv[2] ?? 8190), "127.0.0.1", () => console.log("http://127.0.0.1:" + (process.argv[2] ?? 8190) + "/bancada/personagens.html"))
