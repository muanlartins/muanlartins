// The world's server, on this machine only. README.md has what it speaks and every setting.
//   node scripts/mundo/servidor/servidor.mjs [port]
import { existsSync, readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { criarAvisos } from "./avisos.mjs"
import { criarCanal } from "./canal.mjs"
import { criarSigma, criarTwitch, fichaDeTeste } from "./identidade.mjs"
import { criarPerfis } from "./perfis.mjs"
import { PADRAO, criarServidor } from "./rede.mjs"

const E = process.env
const numero = (nome, padrao) => { const n = E[nome] === undefined ? padrao : Number(E[nome]); if (!(n >= 0)) throw new Error(`${nome} tem que ser um número.`); return n }
const proxy = E.MUNDO_PROXY_SEGREDO ? { segredo: E.MUNDO_PROXY_SEGREDO, cabecalho: (E.MUNDO_PROXY_CABECALHO ?? "x-mundo-segredo").toLowerCase(), cabecalhoIp: (E.MUNDO_PROXY_IP ?? "cloudfront-viewer-address").toLowerCase() } : null
const pasta = E.MUNDO_PASTA === "memoria" ? null : E.MUNDO_PASTA ?? join(homedir(), ".local/share/muanlartins/mundo")
const avisar = (texto) => console.log(`${new Date().toISOString()} ${texto}`)

// The channel's key says who follows and who is banned. Open to others, the world doesn't start without it.
const clientId = E.MUNDO_TWITCH_CLIENTE, arquivo = E.MUNDO_CANAL_CHAVE ?? (pasta && join(pasta, "canal.json"))
const canal = clientId && E.MUNDO_CANAL_ID && arquivo && existsSync(arquivo) ? criarCanal({ arquivo, clientId, canal: E.MUNDO_CANAL_ID }) : null
if (proxy && !canal) throw new Error("Com o mundo aberto, faltam MUNDO_TWITCH_CLIENTE, MUNDO_CANAL_ID e a chave do canal (autorizar.mjs).")
if (clientId && !canal) avisar("Sem a chave do canal: entra qualquer conta da Twitch, seguindo ou não, e ninguém é dono.")
let servidor = null
const perfis = E.MUNDO_PERFIL_API ? criarPerfis({ perfil: E.MUNDO_PERFIL_API, sigma: E.MUNDO_SIGMA_API }) : undefined
const perfilDe = async (_, login) => (await perfis([login])).get(login)
// the made-up accounts never work with Twitch on, and Twitch is always on where the world is open to others
const identificar = clientId ? criarTwitch({ clientId, canal, conhece: (conta) => Boolean(servidor.contas.de(conta).primeira), lembrados: { tem: (c) => servidor.registro.banidos.has(c), por: (c, sim) => servidor.registro.banir(c, sim) }, ...(perfis && { perfilDe }), ...(E.MUNDO_SIGMA_API && { sigmaDe: criarSigma({ api: E.MUNDO_SIGMA_API }) }) }) : perfis ? async (f) => { const r = await fichaDeTeste(f); return r && { ...r, ...(await perfilDe(null, r.nome).catch(() => null)) } } : fichaDeTeste

servidor = criarServidor({
  identificar, perfis, proxy, pasta, avisar, dono: canal && `tw:${canal.canal}`,
  origens: E.MUNDO_ORIGENS?.split(",").map((o) => o.trim()) ?? PADRAO.origens,
  chaveAdmin: E.MUNDO_ADMIN_CHAVE || null,
  limiteMes: numero("MUNDO_LIMITE_GB", 1000) * 1e9,
  pingCada: numero("MUNDO_PING_MS", PADRAO.pingCada), pongAte: numero("MUNDO_PONG_MS", PADRAO.pongAte),
  avisos: E.MUNDO_DISCORD_WEBHOOK ? criarAvisos({ webhook: E.MUNDO_DISCORD_WEBHOOK, avisar }) : null,
  banidos: canal && (async (contas) => new Set([...(await canal.banidos(contas.map((c) => c.slice(3))))].map((id) => `tw:${id}`))),
  moradores: clientId && !E.MUNDO_MORADORES ? [] : JSON.parse(readFileSync(E.MUNDO_MORADORES ?? join(import.meta.dirname, "moradores.exemplo.json"), "utf8")), // the made-up neighbours are for trying it
})
const porta = await servidor.ouvir(numero("MUNDO_PORTA", Number(process.argv[2] ?? 8191)))
avisar(`O mundo está em ws://127.0.0.1:${porta}/mundo (${pasta ? `guardando em ${pasta}` : "sem guardar nada"}, modo ${servidor.orcamento.modo})`)
process.send?.({ porta })
let saindo = false
for (const sinal of ["SIGINT", "SIGTERM"]) process.on(sinal, async () => { if (saindo) return; saindo = true; await servidor.fechar(); process.exit(0) })
