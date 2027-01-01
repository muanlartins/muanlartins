// The commentator's mind: one headless Claude Code session on Luan's plan (`claude -p` in stream-json, no tools, no MCP,
// nothing kept on disk), alive only while a private match is. A new one per match, so the frames of past games don't
// pile up in what each turn reads again.
//
// He answers the chat out loud, so nothing private may reach him: until 2027-01-01 the session started in Luan's home
// and loaded his Claude Code memory (9 thousand tokens of it, every session). Now it starts in an empty folder with
// memory, CLAUDE.md and the machine's description off; what Claude Code still tells it, the account's e-mail, never gets
// out (roteiro.mjs's `ler`).
//
// What costs is reading again: each turn rereads all of its session, pictures included (2026-12-31: 68 thousand tokens a
// turn, 94% of them reread). So a session lasts only a few turns (roteiro.mjs's RENOVA) and the next starts from a short
// account of the talk, and the cache is the 5-minute one, whose writing costs less than the hour's. Measured on
// 2027-01-01 with frames of a final: 6.3 thousand tokens a turn.

import { spawn } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const SEM_MEMORIA = { CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1", CLAUDE_CODE_DISABLE_CLAUDE_MDS: "1", CLAUDE_CODE_DISABLE_ENVIRONMENT_INFO: "1", FORCE_PROMPT_CACHING_5M: "1" }
const VAZIA = path.join(os.tmpdir(), "galvao-vazio")

export class Cerebro {
  constructor({ modelo, prompt, comando = process.env.COMENTARISTA_CLAUDE || "claude", aoLimite = () => {}, aoGastar = () => {} }) {
    Object.assign(this, { modelo, prompt, comando, aoLimite, aoGastar })
    this.processo = null
    this.turno = null
    this.gasto = { turnos: 0, saida: 0, novos: 0, relidos: 0 }
    this.turnos = 0 // of this session
    this.custo = 0 // of this session, as it tells it: always the sum so far
  }

  get ocupado() {
    return !!this.turno
  }

  iniciar() {
    if (this.processo) return
    this.turnos = 0
    this.custo = 0
    fs.mkdirSync(VAZIA, { recursive: true })
    const p = spawn(
      this.comando,
      ["-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose", "--model", this.modelo, "--effort", "low", "--tools", "",
        "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--system-prompt", this.prompt],
      { cwd: VAZIA, env: { ...process.env, ...SEM_MEMORIA }, stdio: ["pipe", "pipe", "pipe"] },
    )
    this.processo = p
    let resto = ""
    p.stdout.on("data", (d) => {
      resto += d
      let i
      while ((i = resto.indexOf("\n")) >= 0) {
        const linha = resto.slice(0, i)
        resto = resto.slice(i + 1)
        let e
        try {
          e = JSON.parse(linha)
        } catch {
          continue
        }
        if (this.processo === p) this.evento(e)
      }
    })
    let erros = ""
    p.stderr.on("data", (d) => (erros = (erros + d).slice(-1000)))
    p.stdin.on("error", () => {})
    p.on("error", (e) => (erros = e.message))
    p.on("close", (codigo) => {
      if (this.processo !== p) return
      this.processo = null
      console.error(`cérebro saiu (${codigo}): ${erros.trim().split("\n").at(-1) ?? ""}`)
      this.acabar(null)
    })
  }

  evento(e) {
    if (e.type === "rate_limit_event") {
      const janelas = Object.values(e.rate_limit_info?.unifiedWindows ?? {}).map((j) => j.utilization ?? 0)
      const cheio = e.rate_limit_info?.status === "rejected"
      this.aoLimite(cheio ? 1 : Math.max(0, ...janelas), (e.rate_limit_info?.resetsAt ?? 0) * 1000)
    }
    if (e.type !== "result") return
    const u = e.usage ?? {}
    this.gasto.turnos++
    this.gasto.saida += u.output_tokens ?? 0
    this.gasto.novos += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0)
    this.gasto.relidos += u.cache_read_input_tokens ?? 0
    this.turnos++
    const custo = e.total_cost_usd ?? this.custo
    this.aoGastar(this.turno?.motivo ?? "outro", { entrada: u.input_tokens ?? 0, escrita: u.cache_creation_input_tokens ?? 0, leitura: u.cache_read_input_tokens ?? 0, saida: u.output_tokens ?? 0, custo: Math.max(0, custo - this.custo) })
    this.custo = custo
    if (e.is_error) console.error(`cérebro: ${String(e.result).slice(0, 200)}`)
    this.acabar(e.is_error ? null : e.result)
  }

  acabar(texto) {
    const t = this.turno
    this.turno = null
    clearTimeout(t?.prazo)
    t?.ok(texto)
  }

  /** One turn: `texto` and, when there is one, the sheet of frames (JPEG). Resolves to the answer, or null. */
  pensar(texto, folha = null, motivo = "outro") {
    if (this.turno) return Promise.resolve(null)
    this.iniciar()
    return new Promise((ok) => {
      // one that hangs is let go with its session: its late answer would come as the next turn's
      this.turno = { ok, motivo, prazo: setTimeout(() => this.parar(), 25_000) }
      const content = [...(folha ? [{ type: "image", source: { type: "base64", media_type: "image/jpeg", data: folha.toString("base64") } }] : []), { type: "text", text: texto }]
      this.processo.stdin.write(`${JSON.stringify({ type: "user", message: { role: "user", content } })}\n`)
    })
  }

  /** A fresh session, already open for the next turn: waiting costs nothing. */
  renovar() {
    this.parar()
    this.iniciar()
  }

  parar() {
    const p = this.processo
    this.processo = null
    p?.stdin.end()
    p?.kill()
    this.acabar(null)
  }
}
