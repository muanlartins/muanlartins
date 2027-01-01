// People to fill the plaza with, for looking at the page: they stroll, stop, wave, talk and sit.
//   node scripts/mundo/servidor/moradores.mjs [how many] [port] [--sem-parar]   (Ctrl+C takes them away)
import { pathToFileURL } from "node:url"
import { ANDANDO, ANDAR, CORRENDO, CORRER, FRASES, GESTOS, RITMO } from "./protocolo.js"
import { ASSENTOS } from "./lugares.js"
import { Cliente } from "./cliente.mjs"

const NOMES = ["bia_no_gol", "tavinho", "nanda_exe", "pedrosa", "lulu_77", "capivara", "joaozim", "marimar", "gui_drible", "sol_nascente", "zeca_tatu", "aninha", "rafa_boost", "duda", "caju", "tinoco", "melzinha", "beto_trem", "ivy", "nico_mar"]
const entre = (a, b) => a + Math.random() * (b - a)
const volta = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/** Walks around the fountain, 5 to 10 m from the middle. `semParar` only walks: the worst case for the server. */
export class Morador {
  constructor(c, { semParar = false } = {}) { Object.assign(this, { c, semParar, alvo: null, espera: 0, sentado: false, antes: performance.now() }); this.escolher() }
  escolher() { this.alvo = { a: entre(-Math.PI, Math.PI), r: entre(5, 10) }; this.corre = Math.random() < 0.15 }
  passo() {
    const { c } = this, agora = performance.now(), dt = Math.min(0.3, (agora - this.antes) / 1000)
    this.antes = agora
    if (c.fecho || !c.sala || agora < this.espera) return
    if (this.sentado) { this.sentado = false; c.pedir({ t: "levantar" }); this.espera = agora + 800; return }
    // round the fountain, never through it
    const a = Math.atan2(c.x, c.z), r = Math.hypot(c.x, c.z), da = volta(this.alvo.a - a), dr = this.alvo.r - r
    const falta = Math.hypot(da * r, dr), anda = Math.min(falta, (this.corre ? CORRER : ANDAR) * 0.92 * dt)
    if (falta < 0.15) return this.chegar(agora)
    const na = a + (da * anda) / falta, nr = r + (dr * anda) / falta, x = Math.sin(na) * nr, z = Math.cos(na) * nr
    c.mover(x, z, Math.atan2(x - c.x, z - c.z), this.corre ? CORRENDO : ANDANDO)
  }
  chegar(agora) {
    const { c } = this
    this.escolher()
    if (this.semParar) return
    c.parar()
    this.espera = agora + entre(1500, 6000)
    const sorte = Math.random(), banco = ASSENTOS.findIndex((s) => s.sala === c.sala.sala && Math.hypot(s.x - c.x, s.z - c.z) < 2.5)
    if (banco >= 0 && sorte < 0.6) { c.pedir({ t: "sentar", a: banco }); this.sentado = true; this.espera = agora + entre(8000, 20000) }
    else if (sorte < 0.35) c.pedir({ t: "frase", f: Math.floor(Math.random() * FRASES.length) })
    else if (sorte < 0.6) { const g = Math.floor(Math.random() * GESTOS.length); c.pedir({ t: "gesto", g }); this.espera = agora + GESTOS[g].dura * 1000 + 300 }
  }
}

/** Brings `n` of them in, each from its own address. Returns { bots, parar }. */
export async function povoar({ porta = 8191, n = 20, semParar = false, prefixo = "", rede = 1 }) {
  const bots = []
  for (let k = 0; k < n; k++) {
    const nome = `${prefixo}${NOMES[k % NOMES.length]}${k < NOMES.length ? "" : Math.floor(k / NOMES.length) + 1}`
    bots.push(new Morador(await Cliente.entrar({ porta, ip: `127.${rede}.${k >> 8}.${(k & 255) + 1}`, ficha: `dev:${nome}` }), { semParar }))
  }
  // each on its own clock, as real people's are
  const relogios = bots.map((b, k) => { let r = setTimeout(() => { r = setInterval(() => b.passo(), 1000 / RITMO) }, (k * 37) % (1000 / RITMO)); return () => { clearTimeout(r); clearInterval(r) } })
  return { bots, parar: () => { relogios.forEach((f) => f()); bots.forEach((b) => b.c.sair()) } }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [n, porta] = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number)
  const { bots } = await povoar({ n: n ?? 20, porta: porta ?? 8191, semParar: process.argv.includes("--sem-parar") })
  console.log(`${bots.filter((b) => b.c.sala).length} de ${bots.length} moradores na praça. Ctrl+C tira todo mundo.`)
  bots.forEach((b) => b.c.fechado.then((porque) => console.log(`Um saiu: ${porque}`)))
}
