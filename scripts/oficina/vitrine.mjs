// The Oficina's vitrine (Luan, 2026-12-14: "não queremos raw output na tela… apenas os previews, demos etc, tudo sob
// minha aprovação pelo painel"): the only way anything a bench makes reaches the screen.
//
// A bench's session proposes a preview from its own shell:
//
//     node scripts/oficina/vitrine.mjs <file or http://localhost… page> --titulo "Placar novo do Campeonato"
//
// an image (png, jpg, webp, gif), a video (mp4, webm), a sound (mp3, wav, ogg, m4a: Luan, 2026-12-15, "prévias de
// sons… pra tela da live e pro painel, pra mostrar pro pessoal") or a page served on this PC (localhost or 127.0.0.1 only). The
// server (oficina.mjs) takes it only from a session that is on a bench (by CLAUDE_CODE_SESSION_ID or
// CODEX_THREAD_ID, which Claude Code and Codex give every shell they run) and keeps a COPY of the file, so what Luan approves is what goes on the air even if the
// session goes on changing the file. Luan sees it in the dock's Oficina tab and only there: "Pôr no ar" shows it in
// its bench's tile (one a bench), "Tirar do ar" takes it off, "Descartar" drops it; on a bench he freed for the live a
// file goes straight to the tile (2026-12-27). A video's still (`capa`) is what a small tile shows.
// A page is the exception to the copy: it's live, so it shows whatever it serves when it's on.
//
// criarVitrine({ pasta, aoMudar }) is the server's side; run as a script, this file is the session's command.
import { execFile } from "node:child_process"
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

/** A path in WSL as Windows programs open it (\\wsl.localhost\<distro>\…). */
export function caminhoWindows(p) {
  return `\\\\wsl.localhost\\${process.env.WSL_DISTRO_NAME || "Ubuntu"}${path.resolve(p).replaceAll("/", "\\")}`
}

export const TIPOS = {
  png: ["imagem", "image/png"],
  jpg: ["imagem", "image/jpeg"],
  jpeg: ["imagem", "image/jpeg"],
  webp: ["imagem", "image/webp"],
  gif: ["imagem", "image/gif"],
  mp4: ["video", "video/mp4"],
  webm: ["video", "video/webm"],
  mp3: ["som", "audio/mpeg"],
  wav: ["som", "audio/wav"],
  ogg: ["som", "audio/ogg"],
  m4a: ["som", "audio/mp4"],
}
const MAXIMO = 400 * 1024 * 1024
const GUARDADAS = 40

/** A page the vitrine may show: http(s) on this PC only. Returns the normalized URL or null. */
export function paginaLocal(texto) {
  try {
    const u = new URL(texto)
    if (!/^https?:$/.test(u.protocol) || !["localhost", "127.0.0.1"].includes(u.hostname) || u.username || u.password) return null
    return u.href
  } catch {
    return null
  }
}

/**
 * The server's vitrine. `pasta` holds the copies and vitrine.json; `aoMudar()` is called on every change.
 * Items: { id, tipo: "imagem" | "video" | "som" | "pagina", titulo, ext?, capa?, url?, chave, rotulo, em, aprovada }.
 */
export function criarVitrine({ pasta, aoMudar = () => {} }) {
  const arquivo = path.join(pasta, "vitrine.json")
  let itens = []
  /** bench key → the id of its preview on the air */
  let noAr = {}
  try {
    const d = JSON.parse(fs.readFileSync(arquivo, "utf8"))
    itens = Array.isArray(d.itens) ? d.itens : []
    // (a string until 2026-12-27, the one on the air: not carried over)
    if (d.noAr && typeof d.noAr === "object") noAr = Object.fromEntries(Object.entries(d.noAr).filter(([, id]) => itens.some((i) => i.id === id)))
  } catch {
    // first run
  }
  function salvar() {
    fs.mkdirSync(pasta, { recursive: true })
    fs.writeFileSync(arquivo, JSON.stringify({ itens, noAr }, null, 2))
    aoMudar()
  }
  const doArquivo = (i) => path.join(pasta, `${i.id}.${i.ext}`)
  const daCapa = (i) => path.join(pasta, `${i.id}.capa.jpg`)
  function esquecer(i) {
    if (i.ext) fs.rmSync(doArquivo(i), { force: true })
    if (i.capa) fs.rmSync(daCapa(i), { force: true })
  }
  const estaNoAr = (i) => noAr[i.chave] === i.id
  /** A video's still, a second or so after it comes; without ffmpeg the tile goes without. */
  function fazerCapa(i) {
    execFile("ffmpeg", ["-v", "error", "-y", "-i", doArquivo(i), "-vf", "thumbnail=60,scale=1280:-2", "-frames:v", "1", daCapa(i)], { timeout: 60_000 }, (erro) => {
      if (erro || !itens.includes(i)) return fs.rmSync(daCapa(i), { force: true })
      i.capa = true
      salvar()
    })
  }

  return {
    /**
     * A bench's proposal: { caminho | url, titulo } from the bench `bancada` ({ chave, rotulo }). Returns { id } or
     * { erro } (in Portuguese: the session reads it).
     */
    propor({ caminho, url, titulo }, bancada, { aprovada = false } = {}) {
      if (!bancada) return { erro: "Essa sessão não está numa bancada da Oficina: só as bancadas mandam prévias pra vitrine." }
      titulo = String(titulo ?? "").replace(/\s+/g, " ").trim().slice(0, 80)
      if (!titulo) return { erro: 'Falta o título: --titulo "o que é" (pro Luan saber o que está aprovando).' }
      const id = crypto.randomBytes(5).toString("hex")
      const base = { id, titulo, chave: bancada.chave, rotulo: bancada.rotulo || "", em: Date.now(), aprovada }
      let item
      if (url) {
        const u = paginaLocal(url)
        if (!u) return { erro: "Só páginas deste PC (http://localhost… ou http://127.0.0.1…) vão pra vitrine." }
        item = { ...base, tipo: "pagina", url: u }
      } else {
        const ext = path.extname(String(caminho ?? "")).slice(1).toLowerCase()
        if (!TIPOS[ext]) return { erro: `A vitrine mostra imagens, vídeos e sons (${Object.keys(TIPOS).join(", ")}) ou uma página local.` }
        let st
        try {
          st = fs.statSync(caminho)
        } catch {
          return { erro: `Não achei o arquivo ${caminho}.` }
        }
        if (!st.isFile()) return { erro: "Isso não é um arquivo." }
        if (st.size > MAXIMO) return { erro: "Grande demais pra vitrine (até 400 MB)." }
        item = { ...base, tipo: TIPOS[ext][0], ext }
        fs.mkdirSync(pasta, { recursive: true })
        fs.copyFileSync(caminho, doArquivo(item))
      }
      itens.push(item)
      if (aprovada) noAr[item.chave] = id
      if (item.tipo === "video") fazerCapa(item)
      // the oldest go, never one on the air
      while (itens.length > GUARDADAS) {
        const k = itens.findIndex((i) => !estaNoAr(i))
        esquecer(itens[k])
        itens.splice(k, 1)
      }
      salvar()
      return { id, noAr: aprovada }
    },

    /** The dock's actions: { acao: "mostrar" | "tirar" | "descartar", id }. Returns null or the error. */
    acao({ acao, id } = {}) {
      const i = itens.find((x) => x.id === id)
      if (!i) return "prévia desconhecida"
      if (acao === "mostrar") {
        i.aprovada = true
        noAr[i.chave] = i.id
      } else if (acao === "tirar") {
        if (estaNoAr(i)) delete noAr[i.chave]
      } else if (acao === "descartar") {
        if (estaNoAr(i)) delete noAr[i.chave]
        esquecer(i)
        itens = itens.filter((x) => x !== i)
      } else return "ação desconhecida"
      salvar()
      return null
    },

    /** The bench `chave` left the oficina: its previews stay in the dock, but nothing of it stays on the air. */
    bancadaSaiu(chave) {
      if (!noAr[chave]) return
      delete noAr[chave]
      salvar()
    },

    /** The same session under another key (the server or the session restarted): its previews follow it. */
    trocarChave(de, para) {
      for (const i of itens) if (i.chave === de) i.chave = para
      if (noAr[de]) noAr[para] = noAr[de]
      delete noAr[de]
      fs.mkdirSync(pasta, { recursive: true })
      fs.writeFileSync(arquivo, JSON.stringify({ itens, noAr }, null, 2))
    },
    chaveDaPrevia: (id) => itens.find((i) => i.id === id)?.chave ?? null,

    /** The dock's view: every preview, newest first, and which are on the air. */
    vistaDoPainel() {
      // a video's copy as Windows sees it: the dock plays it in OBS's own media source (OBS's browser froze it)
      return { itens: [...itens].reverse().map((i) => ({ id: i.id, tipo: i.tipo, titulo: i.titulo, url: i.url, chave: i.chave, rotulo: i.rotulo, em: i.em, aprovada: i.aprovada, noAr: estaNoAr(i), ...(i.tipo === "video" ? { windows: caminhoWindows(doArquivo(i)) } : {}) })) }
    },

    /** The scene's view of a bench: only its preview on the air, which Luan approved (or freed), or null. */
    daBancada(chave) {
      const i = itens.find((x) => x.id === noAr[chave])
      if (!i) return null
      return { id: i.id, tipo: i.tipo, ...(i.tipo === "pagina" ? { url: i.url } : { src: `/vitrine/${i.id}` }), ...(i.capa ? { capa: `/vitrine/${i.id}/capa` } : {}) }
    },

    /** A video's still for GET /vitrine/<id>/capa. */
    capa(id) {
      const i = itens.find((x) => x.id === id && x.capa)
      return i ? { caminho: daCapa(i), tipo: "image/jpeg" } : null
    },

    /** A preview's file for GET /vitrine/<id>: { caminho, tipo } or null. */
    arquivo(id) {
      const i = itens.find((x) => x.id === id && x.ext)
      return i ? { caminho: doArquivo(i), tipo: TIPOS[i.ext][1] } : null
    },
  }
}

// ---------- the session's command ----------
async function propor() {
  const args = process.argv.slice(2)
  const k = args.indexOf("--titulo")
  const titulo = k >= 0 ? args[k + 1] : ""
  const alvo = args.find((a, j) => !a.startsWith("--") && j !== k + 1)
  const porta = Number(process.env.OFICINA_PORTA) || 8807
  if (!alvo) {
    console.error('uso: node scripts/oficina/vitrine.mjs <imagem, vídeo, som ou http://localhost…> --titulo "o que é"')
    process.exit(2)
  }
  // Claude Code's session, or Codex's thread (CODEX_THREAD_ID in its shells)
  const sessao = process.env.CLAUDE_CODE_SESSION_ID || process.env.CODEX_THREAD_ID
  if (!sessao) {
    console.error("Só uma sessão do Claude Code ou do Codex manda prévias pra vitrine (falta CLAUDE_CODE_SESSION_ID ou CODEX_THREAD_ID).")
    process.exit(2)
  }
  const corpo = /^https?:\/\//.test(alvo) ? { url: alvo } : { caminho: path.resolve(alvo) }
  let r
  try {
    r = await fetch(`http://127.0.0.1:${porta}/vitrine`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...corpo, titulo, sessao }) })
  } catch {
    console.error("O servidor da Oficina não respondeu (scripts/oficina/oficina.mjs).")
    process.exit(1)
  }
  const d = await r.json().catch(() => ({}))
  if (!r.ok) {
    console.error(d.erro ?? `erro ${r.status}`)
    process.exit(1)
  }
  console.log(d.noAr ? "No ar: o Luan liberou esta bancada nesta live." : "Mandei pra vitrine. Ela só vai pro ar quando o Luan aprovar no painel.")
}

if (import.meta.url === `file://${process.argv[1]}`) propor()
