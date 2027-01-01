// Load and abuse, measured: honest people walking without a stop, first alone and then with attackers around them.
// It starts a server of its own (any free port, nothing on disk) and stops it at the end. About a minute.
//   node scripts/mundo/servidor/inundar.mjs [how many] [seconds of each part]
import { fork } from "node:child_process"
import { randomBytes } from "node:crypto"
import { readFileSync } from "node:fs"
import { connect } from "node:net"
import { fileURLToPath } from "node:url"
import { Cliente } from "./cliente.mjs"
import { povoar } from "./moradores.mjs"
import { CORRENDO, CORRER } from "./protocolo.js"
import { BINARIO, TEXTO, quadro } from "./ws.mjs"

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms))
const num = (n, casas = 1) => n.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })
const AQUI = fileURLToPath(import.meta.url)

if (process.argv[2] === "--ataque") await atacar(Number(process.argv[3]), Number(process.argv[4]))
else await medirTudo(Number(process.argv[2] ?? 60), Number(process.argv[3] ?? 25))

// ---------------------------------------------------------------- the honest side

async function medirTudo(n, segundos) {
  const chave = randomBytes(16).toString("hex")
  const filho = fork(fileURLToPath(new URL("./servidor.mjs", import.meta.url)), [], { env: { PATH: process.env.PATH, MUNDO_PORTA: "0", MUNDO_PASTA: "memoria", MUNDO_ADMIN_CHAVE: chave, MUNDO_PING_MS: "5000", MUNDO_PONG_MS: "5000" }, stdio: ["ignore", "ignore", "inherit", "ipc"] })
  let morreu = false; filho.on("exit", () => { morreu = true })
  try {
    const porta = await new Promise((ok, ruim) => { filho.once("message", (m) => ok(m.porta)); filho.once("exit", (c) => ruim(new Error(`o servidor saiu: ${c}`))) })
    const { bots, parar } = await povoar({ porta, n, semParar: true, prefixo: "honesto_" })
    const estado = async () => (await fetch(`http://127.0.0.1:${porta}/admin/estado`, { headers: { "x-mundo-admin": chave } })).json()
    await dormir(1500)
    const sem = await medir({ bots, segundos, pid: filho.pid, estado })
    mostrar(`(a) ${n} pessoas andando sem parar, ${segundos} s`, sem)
    projetar(sem)

    const ataque = fork(AQUI, ["--ataque", String(porta), String(segundos)], { stdio: ["ignore", "inherit", "inherit", "ipc"] })
    const contas = new Promise((ok) => ataque.once("message", ok)), fimDoAtaque = new Promise((ok) => ataque.once("exit", ok))
    const olheiro = vigiarVelocidade(bots[0].c), novatos = chegar(porta, segundos)
    const com = await medir({ bots, segundos, pid: filho.pid, estado })
    mostrar(`\n(b) as mesmas ${n} pessoas, com o ataque em volta, ${segundos} s`, com)
    const a = await contas, depois = await estado(), v = olheiro(), chegadas = await novatos
    await fimDoAtaque
    console.log("\nO ataque")
    for (const [nome, d] of Object.entries(a)) console.log(`  ${nome}: ${Object.entries(d).map(([k, x]) => `${k} ${typeof x === "object" ? JSON.stringify(x) : num(x, 0)}`).join(" · ")}`)
    console.log(`  velocidade dos apressados vista por uma pessoa honesta, média de cada um: a maior ${num(v, 2)} m/s (limite ${num(CORRER)} m/s + 15% de folga = ${num(CORRER * 1.15, 2)})`)
    console.log(`  gente nova com conta chegando durante o ataque: ${chegadas.filter((c) => c !== null).length} de ${chegadas.length} entraram, a mais lenta em ${num(Math.max(...chegadas.map((c) => c ?? 0)), 0)} ms`)
    console.log(`  recusas na porta: ${JSON.stringify(depois.recusas)}`)
    console.log(`  conexões fechadas: ${JSON.stringify(depois.fechos)}`)
    const caiu = bots.filter((b) => b.c.fecho !== null || b.c.socket.destroyed).length
    console.log(`\nServidor de pé: ${morreu ? "NÃO" : "sim"} · honestos que caíram: ${caiu} · ritmo mediano ${num(sem.ritmo.meio, 2)} → ${num(com.ritmo.meio, 2)} retratos/s, pior pessoa ${num(sem.ritmo.pior, 2)} → ${num(com.ritmo.pior, 2)}`)
    parar()
  } finally { filho.kill("SIGTERM") }
}

async function medir({ bots, segundos, pid, estado }) {
  const foto = () => bots.map(({ c }) => ({ e: c.socket.bytesWritten, s: c.socket.bytesRead, r: c.retratos, a: c.atualizacoes, k: c.correcoes }))
  const cpu = () => { const p = readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1].split(" "); return (Number(p[11]) + Number(p[12])) / 100 } // Linux counts in hundredths
  const buracos = [], ultimo = new Map()
  for (const { c } of bots) c.aoRetrato = () => { const t = performance.now(); if (ultimo.has(c)) buracos.push(t - ultimo.get(c)); ultimo.set(c, t) }
  const [antes, e0, c0, t0] = [foto(), await estado(), cpu(), performance.now()]
  await dormir(segundos * 1000)
  const [depois, c1, s, e1] = [foto(), cpu(), (performance.now() - t0) / 1000, await estado()]
  const taxa = (k) => depois.map((d, i) => (d[k] - antes[i][k]) / s), media = (l) => l.reduce((a, b) => a + b, 0) / l.length, ordem = (l) => [...l].sort((a, b) => a - b)
  const r = ordem(taxa("r")); buracos.sort((a, b) => a - b)
  const total = (e) => e.entrada + e.saida + e.extra
  return {
    n: bots.length, entra: media(taxa("e")), sai: media(taxa("s")), atualiza: media(taxa("a")), corrige: depois.reduce((a, d, i) => a + d.k - antes[i].k, 0),
    ritmo: { meio: r[r.length >> 1], pior: r[0] }, buraco: { p99: buracos[Math.floor(buracos.length * 0.99)], maior: buracos.at(-1) },
    cpu: ((c1 - c0) / s) * 100, memoria: Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, "utf8"))[1]) / 1024,
    porSegundo: { limpo: (e1.entrada + e1.saida - e0.entrada - e0.saida) / s, contado: (total(e1) - total(e0)) / s },
  }
}
function mostrar(titulo, m) {
  console.log(titulo)
  console.log(`  por pessoa: manda ${num(m.entra, 0)} bytes/s, recebe ${num(m.sai, 0)} bytes/s (${num(m.atualiza)} posições/s)`)
  console.log(`  retratos por segundo: mediana ${num(m.ritmo.meio, 2)}, pior pessoa ${num(m.ritmo.pior, 2)} · intervalo entre eles: 99% até ${num(m.buraco.p99, 0)} ms, maior ${num(m.buraco.maior, 0)} ms · correções ${m.corrige}`)
  console.log(`  servidor: ${num(m.cpu)}% de um núcleo, ${num(m.memoria, 0)} MB de memória · tráfego total ${num(m.porSegundo.limpo / 1000)} kB/s nos sockets, ${num(m.porSegundo.contado / 1000)} kB/s na conta do mês`)
}
function projetar(m) {
  for (const [nome, b] of [["só os bytes dos sockets", m.porSegundo.limpo], ["com IP, TCP e TLS estimados", m.porSegundo.contado]]) { const h = (b * 3600) / 1e9; console.log(`  projeção, ${nome}: ${num(h, 2)} GB por hora, ${num(1000 / h, 0)} horas por TB`) }
}
/** The highest average speed among the attackers named "apressado", as one honest person receives them. */
function vigiarVelocidade(c) {
  const trilhas = new Map()
  const relogio = setInterval(() => {
    const t = performance.now()
    for (const p of c.pessoas.values()) {
      if (!p.nome?.startsWith("apressado")) continue
      const l = trilhas.get(p.i)
      if (!l) { trilhas.set(p.i, { de: t, ate: t, x: p.x, z: p.z, andou: 0 }); continue }
      l.andou += Math.hypot(p.x - l.x, p.z - l.z); Object.assign(l, { ate: t, x: p.x, z: p.z })
    }
  }, 50)
  // the 1.2 s the server lets one save up is taken off, or a short life would look fast
  return () => { clearInterval(relogio); return Math.max(...[...trilhas.values()].map((l) => l.andou / ((l.ate - l.de) / 1000 + 1.2))) }
}
/** New people with an account trying to get in every two seconds: how long each took, or null. */
async function chegar(porta, segundos) {
  const tempos = []
  for (let k = 0; k < (segundos - 2) / 2; k++) {
    await dormir(2000)
    const t = performance.now(), c = await Cliente.entrar({ porta, ip: `127.50.0.${k + 1}`, ficha: `dev:novata_${k}` }).catch(() => null)
    tempos.push(c?.sala ? performance.now() - t : null); c?.sair()
  }
  return tempos
}

// ---------------------------------------------------------------- the attackers, in a process of their own

async function atacar(porta, segundos) {
  const fim = performance.now() + segundos * 1000, vivo = () => performance.now() < fim
  const abertos = new Set(), guardar = (c) => { abertos.add(c); c.fechado?.then(() => abertos.delete(c)); return c }
  const mais = (o, k) => { o[k] = (o[k] ?? 0) + 1 }
  const conta = {
    "enchente de um IP": { tentativas: 0, entraram: 0, "ao mesmo tempo": 0 }, "conexões mudas de um IP": { tentativas: 0, "ao mesmo tempo": 0 }, "conexões mudas de muitos IPs": { tentativas: 0, aceitas: 0 },
    "mangueiras de mensagens": { conexões: 0, mandadas: 0, fechos: {} }, "quadros tortos": { mandados: 0, fechos: {} }, "leitores que não leem": { conexões: 0, derrubados: 0 }, "apressados": { conexões: 0, pedidos: 0, correções: 0, fechos: {} },
  }
  const repetir = async (ms, f) => { let t = performance.now(); while (vivo()) { f(); t += ms; await dormir(Math.max(0, t - performance.now())) } }

  async function enchente() {
    const d = conta["enchente de um IP"]; let dentro = 0
    await repetir(5, () => {
      d.tentativas++
      Cliente.entrar({ porta, ip: "127.66.0.1" }).then((c) => { guardar(c); if (c.sala) { d.entraram++; dentro++; d["ao mesmo tempo"] = Math.max(d["ao mesmo tempo"], dentro); c.fechado.then(() => dentro--) } }, () => {})
    })
  }
  async function mudas() {
    const d = conta["conexões mudas de um IP"]; let abertas = 0
    await repetir(10, () => {
      d.tentativas++
      const s = connect({ port: porta, host: "127.0.0.1", localAddress: "127.66.0.2" }); let viva = false
      s.on("error", () => {}).on("connect", () => setTimeout(() => { if (!s.destroyed) { viva = true; d["ao mesmo tempo"] = Math.max(d["ao mesmo tempo"], ++abertas) } }, 50)).on("close", () => { if (viva) abertas-- }).resume()
      guardar({ sair: () => s.destroy() })
    })
  }
  const espalhadas = () => { const d = conta["conexões mudas de muitos IPs"]; let k = 0; return repetir(10, () => { k++; d.tentativas++; const c = guardar(new Cliente({ porta, ip: `127.67.${k >> 8}.${(k % 250) + 1}` })); c.aberto.then((sim) => { if (sim) d.aceitas++ }) }) }
  async function mangueira(k) {
    const d = conta["mangueiras de mensagens"]
    while (vivo()) {
      const c = guardar(await Cliente.entrar({ porta, ip: `127.68.0.${k + 1}`, ficha: `dev:mangueira_${k}` }))
      if (c.sala) d.conexões++
      while (c.sala && vivo() && c.fecho === null && !c.socket.destroyed) { for (let j = 0; j < 100; j++) { if (k % 2) c.mover(c.x, c.z); else c.pedir({ t: "frase", f: 0 }); d.mandadas++ } await dormir(50) }
      if (c.fecho) mais(d.fechos, c.fecho)
      c.sair(); await dormir(1000)
    }
  }
  function tortos() {
    const d = conta["quadros tortos"], M = () => randomBytes(4); let k = 0
    const enorme = () => { const b = Buffer.alloc(14); b[0] = 0x82; b[1] = 0xff; b.writeBigUInt64BE(1n << 50n, 2); return b }
    const casos = [enorme, () => quadro(TEXTO, Buffer.alloc(60_000, 65), M()), () => quadro(TEXTO, Buffer.from("{}")), () => randomBytes(300), () => quadro(TEXTO, Buffer.from('{"t":'), M()), () => quadro(TEXTO, Buffer.from([0xc3, 0x28]), M()), () => quadro(BINARIO, randomBytes(5), M()), () => quadro(TEXTO, Buffer.from('{"t":"__proto__"}'), M()), () => Buffer.from([0x09, 0x80, 0, 0, 0, 0])]
    return repetir(50, async () => {
      const i = k++, c = await Cliente.entrar({ porta, ip: `127.69.0.${(i % 250) + 1}`, ...(i % 2 && { ficha: `dev:torto_${i % 250}` }) }).catch(() => null)
      if (!c?.sala) return
      guardar(c); d.mandados++; c.cru(casos[i % casos.length]())
      mais(d.fechos, (await Promise.race([c.fechado, dormir(1500)])) ?? "nenhum"); c.sair()
    })
  }
  async function surdo(k) {
    const d = conta["leitores que não leem"]
    while (vivo()) {
      const c = guardar(await Cliente.entrar({ porta, ip: `127.70.0.${k + 1}`, ficha: `dev:surdo_${k}` }))
      if (!c.sala) { await dormir(1000); continue }
      d.conexões++; c.socket.pause()
      // it goes on walking: only the missing pong gives it away
      let caiu = false; c.socket.on("close", () => { caiu = true })
      while (vivo() && !caiu) { c.mover(c.x, c.z); await dormir(150); if (c.socket.errored) caiu = true }
      if (caiu) d.derrubados++
      c.sair(); await dormir(1000)
    }
  }
  // the even ones claim 20 m/s all the time; the odd ones save up and leap 6 m at once, just inside the rule
  async function apressado(k) {
    const d = conta["apressados"]
    while (vivo()) {
      const c = guardar(await Cliente.entrar({ porta, ip: `127.71.0.${k + 1}`, ficha: `dev:apressado_${k}` }))
      if (c.sala) d.conexões++
      let a = k
      const salto = k % 2 ? 6 / 8 : 0.25, pausa = k % 2 ? 1250 : 100
      while (c.sala && vivo() && c.fecho === null && !c.socket.destroyed) { a += salto; c.mover(Math.sin(a) * 8, Math.cos(a) * 8, 0, CORRENDO); d.pedidos++; await dormir(pausa) }
      d.correções += c.correcoes; if (c.fecho) mais(d.fechos, c.fecho)
      c.sair(); await dormir(1000)
    }
  }
  const varios = (n, f) => Array.from({ length: n }, (_, k) => f(k))
  await Promise.all([enchente(), mudas(), espalhadas(), tortos(), ...varios(10, mangueira), ...varios(8, surdo), ...varios(5, apressado)])
  for (const c of abertos) c.sair()
  process.send(conta, () => process.exit(0))
}
