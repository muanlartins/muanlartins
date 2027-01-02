// What the commentator spends, by day and by why he spoke (Luan, 2027-01-01: "quero conferir o uso de tokens"). The
// numbers are Claude Code's own, turn by turn. It runs on Luan's plan, so the dollars are only what the same would cost
// on the API: nothing is charged.
//
//     node scripts/comentarista/uso.mjs        the last days, in the terminal

import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

export const ARQUIVO = path.join(process.env.COMENTARISTA_PASTA || path.join(os.homedir(), ".cache/muanlartins/comentarista"), "uso.json")
const CAMPOS = ["turnos", "entrada", "escrita", "leitura", "saida", "custo"]
const zero = () => Object.fromEntries(CAMPOS.map((c) => [c, 0]))
/** The stream PC's day, not UTC's: a live after 21h is still that day's. */
export const diaDe = (em = Date.now()) => new Date(em).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" })
export const totalDe = (u) => u.entrada + u.escrita + u.leitura + u.saida

/** One turn more in `dias` (day → { ...totals, motivos }). `g`: { entrada, escrita, leitura, saida, custo }. */
export function somar(dias, motivo, g, dia = diaDe()) {
  const d = (dias[dia] ??= { ...zero(), motivos: {} })
  const m = (d.motivos[motivo] ??= zero())
  for (const alvo of [d, m]) {
    alvo.turnos++
    for (const c of CAMPOS.slice(1)) alvo[c] += g[c] ?? 0
  }
  return d
}

const mil = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} mi` : n >= 1000 ? `${Math.round(n / 1000)} mil` : String(n))
/** A day in a sentence, for him to answer Luan with. */
export const contarGasto = (d) => (d ? `${d.turnos} falas pensadas, ${mil(totalDe(d))} de tokens, ${mil(d.leitura)} deles só relendo a conversa; sai do plano do Claude do Luan, sem cobrança à parte.` : "ainda nada hoje.")

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dias = fs.existsSync(ARQUIVO) ? JSON.parse(fs.readFileSync(ARQUIVO, "utf8")) : {}
  const linha = (nome, u) => console.log(nome.padEnd(14), String(u.turnos).padStart(6), ...[totalDe(u), u.entrada + u.escrita, u.leitura, u.saida].map((n) => mil(n).padStart(9)), `US$ ${u.custo.toFixed(2)}`.padStart(10))
  console.log("dia".padEnd(14), "turnos".padStart(6), ...["tokens", "novos", "relidos", "saída"].map((x) => x.padStart(9)), "na API".padStart(10))
  const lista = Object.entries(dias).sort().slice(-14)
  for (const [dia, d] of lista) linha(`${dia}${d.estimado ? " ~" : ""}`, d)
  const [dia, ultimo] = lista.at(-1) ?? []
  if (ultimo) {
    console.log(`\n${dia}, por motivo:`)
    for (const [m, u] of Object.entries(ultimo.motivos ?? {}).sort((a, b) => b[1].custo - a[1].custo)) linha(m, u)
  }
  console.log("\nSai do seu plano do Claude. O valor em dólar é só a comparação com o preço da API (~: estimado do log).")
}
