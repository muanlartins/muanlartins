// The world's server, on this machine only. README.md has what it speaks and every setting.
//   node scripts/mundo/servidor/servidor.mjs [port]
import { readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { criarSigma, criarTwitch, fichaDeTeste } from "./identidade.mjs"
import { PADRAO, criarServidor } from "./rede.mjs"

const E = process.env
const numero = (nome, padrao) => { const n = E[nome] === undefined ? padrao : Number(E[nome]); if (!(n >= 0)) throw new Error(`${nome} tem que ser um número.`); return n }
const proxy = E.MUNDO_PROXY_SEGREDO ? { segredo: E.MUNDO_PROXY_SEGREDO, cabecalho: (E.MUNDO_PROXY_CABECALHO ?? "x-mundo-segredo").toLowerCase(), cabecalhoIp: (E.MUNDO_PROXY_IP ?? "cloudfront-viewer-address").toLowerCase() } : null
// the made-up accounts never work behind a proxy, which is where the world would be open to others
const identificar = E.MUNDO_TWITCH_CLIENTE ? criarTwitch({ clientId: E.MUNDO_TWITCH_CLIENTE, ...(E.MUNDO_SIGMA_API && { sigmaDe: criarSigma({ api: E.MUNDO_SIGMA_API }) }) }) : proxy ? null : fichaDeTeste
const pasta = E.MUNDO_PASTA === "memoria" ? null : E.MUNDO_PASTA ?? join(homedir(), ".local/share/muanlartins/mundo")
const avisar = (texto) => console.log(`${new Date().toISOString()} ${texto}`)

const servidor = criarServidor({
  identificar, proxy, pasta, avisar,
  origens: E.MUNDO_ORIGENS?.split(",").map((o) => o.trim()) ?? PADRAO.origens,
  chaveAdmin: E.MUNDO_ADMIN_CHAVE || null,
  limiteMes: numero("MUNDO_LIMITE_GB", 1000) * 1e9,
  pingCada: numero("MUNDO_PING_MS", PADRAO.pingCada), pongAte: numero("MUNDO_PONG_MS", PADRAO.pongAte),
  moradores: JSON.parse(readFileSync(E.MUNDO_MORADORES ?? join(import.meta.dirname, "moradores.exemplo.json"), "utf8")),
})
const porta = await servidor.ouvir(numero("MUNDO_PORTA", Number(process.argv[2] ?? 8191)))
avisar(`O mundo está em ws://127.0.0.1:${porta}/mundo (${pasta ? `guardando em ${pasta}` : "sem guardar nada"}, modo ${servidor.orcamento.modo})`)
process.send?.({ porta })
let saindo = false
for (const sinal of ["SIGINT", "SIGTERM"]) process.on(sinal, async () => { if (saindo) return; saindo = true; await servidor.fechar(); process.exit(0) })
