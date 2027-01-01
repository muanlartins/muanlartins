// The live games on a laptop: the same room as the Lambda's over a table in memory, and the stream's pages beside it.
//
//   node infra/sala/local/servidor.mjs                      # http://localhost:8134, key "local"
//   NEXT_PUBLIC_SALA_API=ws://localhost:8134 pnpm dev       # the phones' page
//
// All of it on one page, the screen and three phones: http://localhost:8134 (the phones' page on SITE_LOCAL, :3000)
// The screen: http://localhost:8134/stream/jogos.html?teste#chave=local
// A phone:    http://localhost:3000/jogar?como=ana (any name; another tab, another name). `?como=` only works in dev.
//
// /personagens and /api go through to the site and the profile API (reading only), so the real characters show up.
// The games that end are kept here too, in memory, by the Σ API's own rules (infra/sigma/jogos.mjs): POST /sigma/jogo…,
// GET /sigma/jogos (for the site: NEXT_PUBLIC_SIGMA_API=http://localhost:8134/sigma NEXT_PUBLIC_PROFILE_API=http://localhost:8134/api), pictures at /fotos-jogos/.
// Stays out of the Lambda's zip (local/).

import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import { homedir } from "node:os"
import { extname, join, normalize } from "node:path"
import { fileURLToPath } from "node:url"
import * as Jogos from "../../sigma/jogos.mjs"
import { criarSala, lojaNaMemoria } from "../sala.mjs"

const PORTA = Number(process.env.PORTA || 8134)
const PUBLICO = fileURLToPath(new URL("../../../public/", import.meta.url))
const SITE = "https://muanlartins.com.br"
const SIGMA = "https://p1rblei1o9.execute-api.us-east-1.amazonaws.com"
const PERFIL = "https://wtpv8afsak.execute-api.us-east-1.amazonaws.com"
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".glb": "model/gltf-binary", ".webp": "image/webp", ".png": "image/png", ".mp3": "audio/mpeg" }

const SITE_LOCAL = process.env.SITE_LOCAL || "http://localhost:3000"
const CELULARES = ["exp0nja", "leila_m_30", "caio"]
const MESA = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Jogos: teste</title>
<style>body{margin:0;height:100vh;display:grid;grid-template-rows:55vh 1fr;gap:8px;background:#001447;color:#f4f5f7;font:600 15px system-ui}
iframe{border:0;width:100%;height:100%;display:block}.celulares{display:grid;grid-template-columns:repeat(3,minmax(0,390px));gap:16px;justify-content:center;min-height:0}
.celulares div{display:grid;grid-template-rows:auto 1fr;gap:4px;min-height:0;text-align:center}</style>
<iframe id="telao" src="/stream/jogos.html?teste&celulares=${CELULARES}#chave=local" title="Telão"></iframe>
<div class="celulares">${CELULARES.map((n) => `<div><span>Celular de ${n}</span><iframe allow="autoplay" src="${SITE_LOCAL}/jogar?como=${n}" title="${n}"></iframe></div>`).join("")}</div>
<script>
// the keys pressed anywhere on this page go to the phone clicked last (another origin: they're sent as messages)
const fones = [...document.querySelectorAll(".celulares iframe")], telao = document.getElementById("telao")
let atual = fones[0]
const marcar = () => fones.forEach((f) => (f.previousElementSibling.textContent = "Celular de " + f.title + (f === atual ? " · teclado aqui" : "")))
setInterval(() => { const f = document.activeElement; if (fones.includes(f) && f !== atual) { atual = f; marcar() } }, 100)
const ouvir = (d) => {
  for (const t of ["keydown", "keyup"]) d.addEventListener(t, (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /SELECT|INPUT/.test(e.target.tagName)) return
    if (e.key.length === 1) e.preventDefault()
    atual.contentWindow.postMessage({ tecla: e.key, tipo: t, repeat: e.repeat }, "${SITE_LOCAL}")
  })
  // a select keeps the letters for itself: let go of it once something is picked or clicked
  for (const t of ["change", "click"]) d.addEventListener(t, (e) => (t === "change" || e.target.closest("button")) && d.activeElement?.blur())
}
const pronto = () => ouvir(telao.contentDocument)
telao.addEventListener("load", pronto); if (telao.contentWindow.location.href !== "about:blank" && telao.contentDocument.readyState === "complete") pronto()
ouvir(document); marcar()
</script></html>`

const passados = new Map()
async function passar(url, res) {
  let r = passados.get(url)
  if (!r) {
    const x = await fetch(url)
    r = { status: x.status, tipo: x.headers.get("content-type") ?? "application/octet-stream", corpo: Buffer.from(await x.arrayBuffer()) }
    if (x.ok) passados.set(url, r)
  }
  res.writeHead(r.status, { "content-type": r.tipo, "access-control-allow-origin": "*" })
  res.end(r.corpo)
}

const jogos = new Map()
const fotos = new Map()
async function registrar(req, caminho) {
  if (caminho === "/jogos") return { jogos: Jogos.publicos([...jogos.values()]) }
  let corpo = ""
  for await (const p of req) corpo += p
  const c = JSON.parse(corpo)
  if (caminho === "/jogo") {
    const jogo = Jogos.limpar(c.jogo)
    if (!jogo) return null
    jogos.set(jogo.id, { em: new Date().toISOString(), ...jogos.get(jogo.id), jogo })
    return { id: jogo.id }
  }
  const item = jogos.get(c.id)
  if (!item) return null
  if (caminho === "/jogo/apagar") return { id: c.id, apagado: (item.apagado = c.apagado !== false) }
  const foto = Jogos.lerFoto(c.id, c.foto)
  if (!foto) return null
  fotos.set(foto.arquivo, foto)
  item.foto = foto.arquivo
  return { id: c.id, foto: `/${Jogos.PASTA}/${foto.arquivo}` }
}

const servidor = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost")
  try {
    if (url.pathname.startsWith("/sigma/jogo")) {
      const r = req.method === "OPTIONS" ? {} : await registrar(req, url.pathname.slice(6))
      res.writeHead(r ? 200 : 400, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-chave" })
      return res.end(JSON.stringify(r ?? {}))
    }
    // the site pointed here still reads everything else from the real one
    if (url.pathname.startsWith("/sigma/") && req.method === "GET") return await passar(SIGMA + url.pathname.slice(6) + url.search, res)
    const foto = fotos.get(url.pathname.split(`/${Jogos.PASTA}/`)[1])
    if (foto) {
      res.writeHead(200, { "content-type": foto.tipo })
      return res.end(foto.corpo)
    }
    if (url.pathname === "/") {
      res.writeHead(200, { "content-type": TIPOS[".html"] })
      return res.end(MESA)
    }
    if (url.pathname.startsWith("/personagens/")) return await passar(SITE + url.pathname + url.search, res)
    if (url.pathname.startsWith("/api/")) return await passar(PERFIL + url.pathname.slice(4) + url.search, res)
    const arquivo = join(PUBLICO, normalize(decodeURIComponent(url.pathname)))
    if (!arquivo.startsWith(PUBLICO)) throw new Error("fora")
    const corpo = await readFile(arquivo)
    res.writeHead(200, { "content-type": TIPOS[extname(arquivo)] ?? "application/octet-stream", "cache-control": "no-store" })
    res.end(corpo)
  } catch {
    res.writeHead(404)
    res.end()
  }
})

// ---------- WebSocket, only what a browser needs (RFC 6455): short text frames, ping, close ----------
const sockets = new Map()
let contador = 0
const quadro = (tipo, dados) => {
  const n = dados.length
  let cabeca = Buffer.from([0x80 | tipo, Math.min(n, 125)])
  if (n > 65535) {
    cabeca = Buffer.alloc(10)
    cabeca[0] = 0x80 | tipo
    cabeca[1] = 127
    cabeca.writeBigUInt64BE(BigInt(n), 2)
  } else if (n > 125) cabeca = Buffer.from([0x80 | tipo, 126, n >> 8, n & 255])
  return Buffer.concat([cabeca, dados])
}
// The quiz's sets tried here, out of the (public) repository.
const PASTA_LOCAL = join(homedir(), ".local/share/muanlartins/jogos")
const CONJUNTOS = join(PASTA_LOCAL, "conjuntos.json")
function lerConjuntos() {
  mkdirSync(PASTA_LOCAL, { recursive: true })
  try {
    return JSON.parse(readFileSync(CONJUNTOS, "utf8"))
  } catch {
    return []
  }
}
const sala = criarSala({
  loja: lojaNaMemoria({ conjuntos: lerConjuntos(), aoSalvar: (l) => writeFileSync(CONJUNTOS, JSON.stringify(l, null, 2)) }),
  enviar: async (id, m) => {
    const s = sockets.get(id)
    if (!s?.writable) return false
    const dados = Buffer.from(JSON.stringify(m))
    s.write(quadro(1, dados))
    return true
  },
  usuario: async (token) => {
    const m = /^local:([a-z0-9_]{1,25})$/.exec(token)
    return m && { login: m[1] }
  },
  chave: (c) => c === "local",
})

servidor.on("upgrade", (req, s) => {
  const aceite = createHash("sha1").update(`${req.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest("base64")
  s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${aceite}\r\n\r\n`)
  s.setNoDelay(true)
  const id = `c${++contador}`
  sockets.set(id, s)
  let resto = Buffer.alloc(0)
  const erro = (e) => console.error(e)
  s.on("data", (parte) => {
    resto = Buffer.concat([resto, parte])
    while (resto.length >= 2) {
      let n = resto[1] & 127
      let i = 2
      if (n === 126) {
        if (resto.length < 4) return
        n = resto.readUInt16BE(2)
        i = 4
      } else if (n === 127) return s.destroy()
      if (resto.length < i + 4 + n) return
      const mascara = resto.subarray(i, i + 4)
      const dados = Buffer.from(resto.subarray(i + 4, i + 4 + n)).map((b, k) => b ^ mascara[k % 4])
      const tipo = resto[0] & 15
      resto = resto.subarray(i + 4 + n)
      if (tipo === 8) return s.end(quadro(8, Buffer.alloc(0)))
      if (tipo === 9) s.write(quadro(10, dados))
      if (tipo !== 1) continue
      let m = null
      try {
        m = JSON.parse(dados.toString())
      } catch {}
      sala.receber(id, m).catch(erro)
    }
  })
  s.on("error", () => {})
  s.on("close", () => {
    sockets.delete(id)
    sala.sair(id).catch(erro)
  })
})
servidor.listen(PORTA, () => console.log(`Jogos em http://localhost:${PORTA}`))
