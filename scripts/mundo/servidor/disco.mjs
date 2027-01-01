// What the world keeps on disk: whole JSON files, and who blocked, reported or was expelled.
import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeSync, appendFileSync, statSync } from "node:fs"
import { randomBytes } from "node:crypto"
import { dirname, join } from "node:path"

/** Written beside and moved over, so a crash leaves the old file or the new one, never half. */
export function gravar(arquivo, dados) {
  mkdirSync(dirname(arquivo), { recursive: true, mode: 0o700 })
  const novo = `${arquivo}.novo`, fd = openSync(novo, "w", 0o600)
  try { writeSync(fd, JSON.stringify(dados)); fsyncSync(fd) } finally { closeSync(fd) }
  renameSync(novo, arquivo)
}
/** null when it doesn't exist. A broken one throws: starting from zero would forget the spent bytes or the blocks. */
export function ler(arquivo) {
  let texto
  try { texto = readFileSync(arquivo, "utf8") } catch (e) { if (e.code === "ENOENT") return null; throw e }
  try { return JSON.parse(texto) } catch { throw new Error(`Arquivo estragado: ${arquivo}`) }
}

const MAX_BLOQUEIOS = 200, MAX_DENUNCIAS = 5e6 // bytes of reports

/** `pasta` null keeps everything in memory, for the tests. */
export class Registro {
  constructor(pasta, agora = Date.now) {
    this.agora = agora
    this.arquivo = pasta && join(pasta, "pessoas.json"); this.arquivoDenuncias = pasta && join(pasta, "denuncias.jsonl")
    const d = (this.arquivo && ler(this.arquivo)) ?? { bloqueios: [], expulsos: [] }
    this.bloqueios = new Map(d.bloqueios.map(([c, l]) => [c, new Map(l)])) // account → blocked account → { b, nome }
    this.expulsos = new Map(d.expulsos) // account → until when
    this.denuncias = []
    this.contra = new Map() // account → how many reports against it
    let antigas = ""; try { antigas = this.arquivoDenuncias ? readFileSync(this.arquivoDenuncias, "utf8") : "" } catch (e) { if (e.code !== "ENOENT") throw e }
    for (const l of antigas.split("\n")) try { const { alvo } = JSON.parse(l); this.contra.set(alvo, (this.contra.get(alvo) ?? 0) + 1) } catch { /* the last line may be cut */ }
    this.sujo = false
  }
  salvar() {
    if (!this.sujo) return
    this.sujo = false
    if (this.arquivo) gravar(this.arquivo, { bloqueios: [...this.bloqueios].map(([c, l]) => [c, [...l]]), expulsos: [...this.expulsos] })
  }
  /** Either one blocked the other. */
  separados(a, b) { return Boolean(this.bloqueios.get(a)?.has(b) || this.bloqueios.get(b)?.has(a)) }
  /** `b` is how the page names a blocked person afterwards, without learning the account. */
  bloquear(quem, alvo, nome) {
    const l = this.bloqueios.get(quem) ?? new Map()
    if (l.has(alvo)) return l.get(alvo)
    if (l.size >= MAX_BLOQUEIOS) return null
    const item = { b: randomBytes(6).toString("base64url"), nome }
    l.set(alvo, item); this.bloqueios.set(quem, l); this.sujo = true
    return item
  }
  desbloquear(quem, b) {
    const l = this.bloqueios.get(quem)
    for (const [alvo, item] of l ?? []) if (item.b === b) { l.delete(alvo); if (!l.size) this.bloqueios.delete(quem); this.sujo = true; return alvo }
    return null
  }
  bloqueados(quem) { return [...(this.bloqueios.get(quem)?.values() ?? [])] }
  /** Someone who asked to be forgotten: their list goes. An expulsion stays, or deleting would be the way round it. */
  esquecer(conta) { if (this.bloqueios.delete(conta)) this.sujo = true }
  expulsar(conta, horas) { this.expulsos.set(conta, this.agora() + horas * 3600e3); this.sujo = true; this.salvar() }
  expulso(conta) {
    const ate = this.expulsos.get(conta)
    if (ate === undefined) return false
    if (ate > this.agora()) return true
    this.expulsos.delete(conta); this.sujo = true
    return false
  }
  denunciar(d) {
    const linha = JSON.stringify({ quando: new Date(this.agora()).toISOString(), ...d }) + "\n"
    const contar = () => { this.contra.set(d.alvo, (this.contra.get(d.alvo) ?? 0) + 1); return true }
    if (!this.arquivoDenuncias) { this.denuncias.push(d); return contar() }
    try { if (statSync(this.arquivoDenuncias).size > MAX_DENUNCIAS) return false } catch (e) { if (e.code !== "ENOENT") throw e }
    mkdirSync(dirname(this.arquivoDenuncias), { recursive: true, mode: 0o700 })
    appendFileSync(this.arquivoDenuncias, linha, { mode: 0o600 })
    return contar()
  }
}
