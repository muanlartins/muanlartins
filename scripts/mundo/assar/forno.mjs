// The oven: bakes the people the world asks for and keeps them (<models>/gente/feitos/). One batch at a time, each in a
// Chromium of its own that closes after it, with a ceiling on memory: this PC runs the live too.
import { execFile, spawnSync } from "node:child_process"
import { mkdir, readFile, rename, stat } from "node:fs/promises"
import { join } from "node:path"
import { ESPECIAIS, PRONTOS, ehReceita } from "../../../public/stream/torcedor3d/elenco.js"
import { nomeDe } from "./forno.js"

const LOTE = 12
export const refVale = (ref) => typeof ref === "string" && ref.length < 4000 && (Object.hasOwn(PRONTOS, ref) || ehReceita(ref))

export function criarForno({ modelos, porta }) {
  const pasta = join(modelos, "gente/feitos"), fila = new Map(), erros = new Map()
  const presa = spawnSync("systemd-run", ["--user", "--scope", "-q", "true"]).status === 0 // a memory limit, where the system has one
  let assando = false
  async function assar() {
    if (assando || !fila.size) return
    assando = true
    await new Promise((ok) => setTimeout(ok, 150)) // whoever arrives together bakes together
    const lote = [...fila].slice(0, LOTE), t = Date.now()
    await mkdir(pasta, { recursive: true })
    const args = [join(import.meta.dirname, "assar.mjs"), "gente", ...lote.map(([nome, { ref }]) => `feitos/${nome}.meio=${ref}`)], com = presa ? ["systemd-run", ["--user", "--scope", "-q", "-p", "MemoryMax=3G", "-p", "MemorySwapMax=0", "nice", "-n", "15", process.execPath, ...args]] : [process.execPath, args]
    const saida = await new Promise((ok) => execFile(...com, { timeout: 180e3, maxBuffer: 1e7, env: { ...process.env, MUNDO_PORTA: String(porta), MUNDO_MODELOS: modelos } }, (e, out) => ok(out + (e ? `\n${e.message.slice(0, 300)}` : ""))))
    let bons = 0
    for (const [nome, { prontos }] of lote) {
      const feito = join(pasta, `${nome}.mundo`)
      // in place only when whole
      const sim = await rename(join(pasta, `${nome}.meio.mundo`), feito).then(() => true, () => false)
      if (sim) bons++; else erros.set(nome, Date.now())
      fila.delete(nome); for (const ok of prontos) ok(sim ? feito : null)
    }
    console.log(`forno: ${bons} de ${lote.length} em ${((Date.now() - t) / 1000).toFixed(1)} s`); if (bons < lote.length) console.log(saida.slice(-1500))
    assando = false; assar()
  }
  /** The body of a look, baked now if it has to be; null when it can't. */
  return async function corpo(ref) {
    if (!refVale(ref)) return null
    const nome = nomeDe(ref), arquivo = join(pasta, `${nome}.mundo`)
    if (!(await stat(arquivo).catch(() => null))) {
      if (Date.now() - (erros.get(nome) ?? 0) < 5 * 60e3) return null // it failed a moment ago
      if (!fila.has(nome)) fila.set(nome, { ref, prontos: [] })
      const feito = new Promise((ok) => fila.get(nome).prontos.push(ok)); assar()
      if (!(await feito)) return null
    }
    return readFile(arquivo)
  }
}
