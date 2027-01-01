// What the world keeps of each account: when they first came, where they stopped, their house, pet and island. One row
// each in SQLite, so saving one person never rewrites the others. No token, address or e-mail is ever here.
import { chmodSync, existsSync, mkdirSync, readdirSync, renameSync, unlinkSync } from "node:fs"
import { join } from "node:path"
import { DatabaseSync, backup } from "node:sqlite"

const COPIAS = 14 // days kept beside the world; the ones away from this machine are the host's

/** `pasta` null keeps them in memory. */
export class Contas {
  constructor(pasta, agora = Date.now) {
    if (pasta) mkdirSync(pasta, { recursive: true, mode: 0o700 })
    this.pasta = pasta; this.agora = agora
    const arquivo = pasta ? join(pasta, "contas.db") : ":memory:"
    this.db = new DatabaseSync(arquivo)
    if (pasta) chmodSync(arquivo, 0o600)
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; CREATE TABLE IF NOT EXISTS contas (conta TEXT PRIMARY KEY, dados TEXT NOT NULL) STRICT")
    this.sql = {
      ler: this.db.prepare("SELECT dados FROM contas WHERE conta = ?"),
      gravar: this.db.prepare("INSERT INTO contas (conta, dados) VALUES (?, ?) ON CONFLICT (conta) DO UPDATE SET dados = excluded.dados"),
      apagar: this.db.prepare("DELETE FROM contas WHERE conta = ?"),
      contar: this.db.prepare("SELECT count(*) AS n FROM contas"),
    }
    this.lidas = new Map(); this.sujas = new Set()
  }
  /** Theirs, or an empty one that is only kept once something changes. A broken row throws for that account alone. */
  de(conta) {
    let c = this.lidas.get(conta)
    if (!c) { const r = this.sql.ler.get(conta); this.lidas.set(conta, (c = r ? JSON.parse(r.dados) : {})) }
    return c
  }
  mudar(conta, campos) { const c = Object.assign(this.de(conta), campos); this.sujas.add(conta); return c }
  apagar(conta) { this.lidas.delete(conta); this.sujas.delete(conta); return this.sql.apagar.run(conta).changes > 0 }
  quantas() { return this.sql.contar.get().n }
  salvar() {
    if (!this.sujas.size) return
    this.db.exec("BEGIN IMMEDIATE")
    try { for (const conta of this.sujas) this.sql.gravar.run(conta, JSON.stringify(this.lidas.get(conta))); this.db.exec("COMMIT") } catch (e) { this.db.exec("ROLLBACK"); throw e }
    this.sujas.clear()
  }
  /** Lets go of who isn't around: `usada(conta)` says who still is. */
  faxina(usada) { for (const conta of this.lidas.keys()) if (!this.sujas.has(conta) && !usada(conta)) this.lidas.delete(conta) }
  /** The day's copy, whole even with the world running. Returns its path, or null when today's is already there. */
  async copiar() {
    if (!this.pasta) return null
    const pasta = join(this.pasta, "copias"), dia = new Date(this.agora()).toISOString().slice(0, 10), para = join(pasta, `contas-${dia}.db`)
    if (existsSync(para)) return null
    mkdirSync(pasta, { recursive: true, mode: 0o700 })
    this.salvar()
    const meia = `${para}.novo`
    await backup(this.db, meia); chmodSync(meia, 0o600)
    const c = new DatabaseSync(meia), ok = c.prepare("PRAGMA integrity_check").get().integrity_check === "ok"; c.close()
    if (!ok) throw new Error("A cópia das contas saiu estragada.")
    renameSync(meia, para)
    for (const velha of readdirSync(pasta).filter((f) => /^contas-\d{4}-\d\d-\d\d\.db$/.test(f)).sort().slice(0, -COPIAS)) unlinkSync(join(pasta, velha))
    return para
  }
  fechar() { this.salvar(); this.db.close() }
}
