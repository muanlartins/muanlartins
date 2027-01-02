// The others, through the world's server (servidor/README.md): who came, where each goes, what they say, sit on and ride.
// Here everybody is only drawn; the server decides. Its rules and lists come from its own files, the same on both sides.
//   const r = await criarRede({ url, ficha, moradores, chao, eu, aoFalar(p, texto), aoMudar() })
//   r.passo(dt, { parado }) each frame · r.pedir({ t: "frase", f }) · r.frase(texto) · r.gesto(clipe) · r.ir(...) · r.estado
import { enderecoDe } from "../assar/forno.js"
import { MODELOS } from "./moradores.js"
import * as P from "../servidor/protocolo.js"
import * as L from "../servidor/lugares.js"

const volta = (d) => Math.atan2(Math.sin(d), Math.cos(d))
/** One of the sample residents, always the same for a name: for whoever's own character can't be had. */
const modeloDe = (nome) => { let h = 2166136261; for (const c of nome) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return "g" + ((h >>> 0) % MODELOS) }

export async function criarRede({ porta = 8191, ficha = null, moradores, chao, eu, trem, lugar = null, aoFalar, aoEntrar, aoAviso, aoBicho, aoMudar, aoSerPosto, aoCasa, assentosDaCasa, aoFazer, aoCalar, aoSair }) {
  const { gente } = moradores, pessoas = new Map()
  let ws = null, hz = P.HZ, epoca = 0, mandado = "", resto = 0, tentativas = 0, vivo = true, sentado = -1, espera = null, olhou = 0, sozinho = false
  const r = { pessoas, estado: "ligando", texto: "", fantasmas: 0, fantasma: !ficha, P, L, bloqueadas: [], sairam: [], dono: false, cinema: null, emCasa: new Map(), automatico: false, live: null }
  const mudar = (estado, texto = "") => { r.estado = estado; r.texto = texto; aoMudar?.() }
  const pedir = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)) }

  // ---------------------------------------------------------------- people come and go
  async function entrou(d) {
    const p = { ...d, nova: d.giro, foi: false }; pessoas.set(d.i, p)
    const feito = await moradores.nova(enderecoDe(d.visual)).catch(() => moradores.nova(modeloDe(d.nome))).catch(() => null)
    if (!feito) return
    if (p.foi) return feito.g.descartar?.()
    Object.assign(p, feito, { id: d.i, k: -2, nome: d.nome, sigma: d.s ?? 0, remoto: true, x: d.x, z: d.z, giro: d.giro, quer: d.giro, estado: d.estado, v: 0 }); p.y = chao().altura(p.x, p.z) ?? 0.13
    p.de = p.ate = { x: d.x, z: d.z }; p.t = 1; p.dura = 1
    p.g.tocar("em_pe"); moradores.assentar(p); const vago = gente.findIndex((o) => o.remoto && o.foi); if (vago > 0) gente[vago] = p; else gente.push(p) // the place of whoever left, so the list doesn't grow
    if (d.a !== undefined) sentar(p, d.a)
    if (p.falta && performance.now() - p.falta.em < 8000) dizer(p, p.falta.m) // what they said on the way in
    aoMudar?.()
  }
  const dizer = (p, m) => aoFalar?.(p, m.x, m)
  /** A person of the server's, me among them. */
  const deQuem = (i) => (i === r.eu ? eu : pessoas.get(i))
  function saiu(i) { const p = pessoas.get(i); if (!p) return; pessoas.delete(i); p.foi = true; aoSair?.(p); r.sairam = [{ i, nome: p.nome, em: Date.now() }, ...r.sairam.filter((o) => o.i !== i)].slice(0, 6); soltar(p); if (p.raiz) { p.raiz.visible = false; p.raiz.removeFromParent(); p.g.descartar?.() } aoMudar?.() }
  /** A seat by its number: a bench's, or one of the train's. */
  function lugarDe(a) { if (r.sala === "casa") return { banco: assentosDaCasa()[a] }; const l = a - L.ASSENTOS.length; return l < 0 ? { banco: L.ASSENTOS[a] } : { trem: { t: l >> 3, c: (l >> 2) & 1, a: l & 3 } } }
  function sentar(p, a) { soltar(p); const q = lugarDe(a); if (q.trem) { p.lugar = q.trem; trem.ocupado.add(trem.nome(q.trem)) } else p.banco = q.banco; p.g?.tocar(p.banco?.deita ? "deitado" : "sentado_quieto", { mistura: 0.4, borda: p.banco?.borda }) }
  function soltar(p) { if (p.lugar) trem.ocupado.delete(trem.nome(p.lugar)); p.lugar = p.banco = null }
  const pular = (p, m) => { soltar(p); Object.assign(p, { x: m.x, z: m.z, giro: m.giro, quer: m.giro, estado: P.PARADO, t: 1 }); p.de = p.ate = { x: m.x, z: m.z }; p.y = chao().altura(m.x, m.z) ?? p.y }
  function mexeu({ i, x, z, giro, estado }) {
    const p = pessoas.get(i); if (!p?.raiz) return p && Object.assign(p, { x, z, giro, estado })
    const agora = performance.now(), d = Math.min(1.2, Math.max(0.09, (agora - (p.em ?? agora - 100)) / 1000)); p.em = agora
    // from where it's drawn now to the newest place, in the time these take to come (far ones come once a second)
    p.de = { x: p.x, z: p.z }; p.ate = { x, z }; p.t = 0; p.dura = estado === P.PARADO ? Math.min(d, 0.25) : d * 1.12
    p.quer = giro; if (estado !== p.estado) { p.estado = estado; p.novo = true }
    if (Math.hypot(x - p.x, z - p.z) > 9) { p.x = x; p.z = z; p.t = 1 }
  }

  // ---------------------------------------------------------------- the line
  const receber = {
    bemvindo(m) { hz = m.hz; r.eu = m.i; r.bloqueadas = m.bloqueados; r.fantasma = m.fantasma; r.dono = Boolean(m.dono); r.automatico = false; r.live = m.live ?? null; tentativas = 0; aoEntrar?.(m); mudar("dentro") },
    sala(m) { r.sala = m.sala; r.emCasa.clear(); sentado = m.a ?? -1; for (const i of [...pessoas.keys()]) saiu(i); epoca = m.epoca; r.fantasmas = m.fantasmas; if (m.trens) trem.situar(m.trens); if (m.sala === "centro") r.cinema = m.cinema ?? null; aoSerPosto?.(m, "entrada"); if (m.a !== undefined && m.sala === "centro") aoSerPosto?.(m, "levado"); for (const d of m.pessoas) entrou(d) },
    trens: (m) => trem.situar(m.lista), cinema: (m) => { r.cinema = m.sessao },
    entrou: (m) => entrou(m.p), saiu: (m) => saiu(m.i),
    viajou(m) { const p = pessoas.get(m.i); if (p?.raiz) pular(p, m) },
    chegou(m) { epoca = m.epoca; aoSerPosto?.(m, "viagem") },
    frase(m) { const p = pessoas.get(m.i); if (p?.raiz) aoFalar?.(p, P.FRASES[m.f].texto) },
    fala(m) { const p = deQuem(m.i); if (p?.raiz) dizer(p, m); else if (p) p.falta = { m, em: performance.now() } },
    faz(m) { const p = deQuem(m.i); if (p?.raiz) aoFazer?.(p, m) }, ola(m) { const p = deQuem(m.i); if (p?.raiz) aoFazer?.(p, { a: "ola" }) },
    calou(m) { for (const p of pessoas.values()) if (p.falta && (!m.m || p.falta.m.m === m.m) && (m.i === undefined || p.i === m.i)) p.falta = null; aoCalar?.({ m: m.m, p: m.i === undefined ? null : deQuem(m.i) ?? {} }) },
    automatico(m) { r.automatico = m.sim; aoMudar?.() }, live(m) { r.live = m.lugar; aoMudar?.() },
    sentou(m) { if (m.epoca !== undefined) { epoca = m.epoca; sentado = m.a; if (m.levado) aoSerPosto?.(m, "levado"); return } const p = pessoas.get(m.i); if (p) sentar(p, m.a) },
    levantou(m) { if (m.epoca !== undefined) { epoca = m.epoca; sentado = -1; return } const p = pessoas.get(m.i); if (p) soltar(p) },
    fantasmas(m) { r.fantasmas = m.n; aoMudar?.() }, ritmo(m) { hz = m.hz },
    emcasa(m) { if (m.sim) r.emCasa.set(m.i, m.nome); else r.emCasa.delete(m.i); aoMudar?.() },
    bicho(m) { const p = pessoas.get(m.i); if (p) { p.b = m.b; aoBicho?.(p) } },
    bloqueado(m) { r.bloqueadas.push({ b: m.b, nome: m.nome }); aoAviso?.("bloqueado", m.nome) }, desbloqueado(m) { r.bloqueadas = r.bloqueadas.filter((x) => x.b !== m.b); aoAviso?.("desbloqueado") },
    denunciado: () => aoAviso?.("denunciado"), expulso: (m) => aoAviso?.("expulso", m.nome),
    planta: (m) => aoCasa?.("planta", m.planta), porta: (m) => aoCasa?.("porta", m.aberta), trancou: () => aoCasa?.("trancou"),
    recusado(m) { if (["casa", "visitar", "decorar"].includes(m.de)) aoCasa?.("recusado", m.motivo); if (["bloquear", "denunciar", "expulsar"].includes(m.de)) aoAviso?.("recusado", m.motivo); if (m.de === "automatico") aoAviso?.("recusado", m.motivo); if (m.de === "sentar" || m.de === "embarcar") aoSerPosto?.(null, m.motivo) },
  }
  function ligar() {
    ws = new WebSocket(location.protocol === "https:" ? `wss://${location.host}/mundo` : `ws://${location.hostname}:${porta}/mundo`); ws.binaryType = "arraybuffer"; mudar("ligando")
    ws.onopen = () => pedir({ t: "entrar", v: P.VERSAO, ...(ficha && { ficha }), ...(lugar && { lugar }) })
    ws.onmessage = ({ data }) => {
      if (typeof data === "string") { for (const m of JSON.parse(data)) receber[m.t]?.(m); return }
      const m = P.lerDoServidor(data)
      if (m?.tipo === "correcao") { epoca = m.epoca; aoSerPosto?.(m, "correcao") }
      if (m?.tipo === "retrato") m.pessoas.forEach(mexeu)
    }
    ws.onclose = ({ code }) => {
      for (const i of [...pessoas.keys()]) saiu(i)
      const f = P.FECHOS[code] ?? P.FECHOS[4011]
      r.codigo = code; mudar("fora", f.texto); sentado = -1
      // by itself only when it makes sense: two tabs of one account would throw each other out for ever
      if (vivo && f.volta) espera = setTimeout(ligar, Math.min(30, 2 ** tentativas++) * 1000 * (0.7 + Math.random() * 0.6))
    }
  }
  const clipeDe = (e) => (e >= P.GESTO ? P.GESTOS[e - P.GESTO]?.clipe : null)

  return Object.assign(r, {
    ligar, pedir,
    frase(texto) { const f = P.FRASES.findIndex((x) => x.texto === texto); if (f >= 0) pedir({ t: "frase", f }); return f >= 0 },
    gesto(clipe) { const g = P.GESTOS.findIndex((x) => x.clipe === clipe); if (g >= 0) pedir({ t: "gesto", g }) },
    ir(onde) { sentado = -1; pedir({ t: "ir", ...onde }) },
    sentar(b) { const a = r.sala === "casa" ? assentosDaCasa().indexOf(b) : L.ASSENTOS.findIndex((s) => s.sala === r.sala && Math.hypot(s.x - b.x, s.z - b.z) < 0.35); if (a >= 0) pedir({ t: "sentar", a }) },
    partir: (para) => pedir({ t: "partir", para }),
    embarcar: ({ t, c, a }) => pedir({ t: "embarcar", l: t * 8 + c * 4 + a }),
    levantar() { if (sentado >= 0) pedir({ t: "levantar" }) },
    /** The seat the server has me in; -1, none. */
    noAssento: () => sentado,
    /** Let go of the controls and follow the live, or take them back. */
    automaticamente: (sim) => pedir({ t: "automatico", sim }),
    tomado: (b) => [...pessoas.values()].some((p) => p.banco && Math.hypot(p.banco.x - b.x, p.banco.z - b.z) < 0.35),
    sair() { vivo = false; clearTimeout(espera); ws?.close() },
    /** `fora`: where I left the street while I'm in a room of my own · `calado`: on a trip, seated or riding: there's nothing of mine to say about where I am. */
    passo(dt, { calado = false, fora = null } = {}) {
      resto += dt
      if ((olhou -= dt) < 0) { olhou = 0.5; sozinho = ![...pessoas.values()].some((p) => p.estado !== P.DENTRO && Math.hypot(p.x - eu.x, p.z - eu.z) < P.MEIO) } // nobody near to see it smoothly
      if (!r.fantasma && !calado && sentado < 0 && resto > 1 / (sozinho ? Math.min(hz, P.SOZINHO) : hz) && r.estado === "dentro" && ws.bufferedAmount < 200) {
        resto = 0
        const v = eu.v ?? 0, o = fora ?? eu, b = P.escreverMover({ epoca, x: o.x, z: o.z, giro: eu.giro, estado: fora ? P.DENTRO : v < 0.15 ? P.PARADO : v > P.ANDAR * 1.06 ? P.CORRENDO : P.ANDANDO }), igual = b.join()
        if (igual !== mandado) { ws.send(b); mandado = igual }
      }
      for (const p of pessoas.values()) {
        if (!p.raiz || p.lugar) continue
        p.escondida = p.estado === P.DENTRO
        if (p.banco && p.erguida) continue // up from the seat for a moment: whoever stood them up moves them
        if (p.banco) { const k = Math.min(1, dt * 6); p.x += (p.banco.x - p.x) * k; p.z += (p.banco.z - p.z) * k; p.giro += volta(p.banco.giro - p.giro) * k; p.y += ((p.banco.y ?? p.banco.alto ?? (r.sala === "centro" ? 0.3 : 0.1)) - p.y) * k; p.sentado = true; moradores.assentar(p); continue }
        p.sentado = false
        const X = p.x, Z = p.z; p.t = Math.min(1, p.t + dt / p.dura)
        // a turn in place of a jump, the feet following how far it really went
        const de = p.de, k = p.t; p.x = de.x + (p.ate.x - de.x) * k; p.z = de.z + (p.ate.z - de.z) * k
        const v = Math.hypot(p.x - X, p.z - Z) / Math.max(dt, 1e-3); p.v += (v - p.v) * Math.min(1, dt * 10)
        p.giro += volta(p.quer - p.giro) * Math.min(1, dt * 9)
        p.y += (((chao().pe ?? chao().altura)(p.x, p.z) ?? p.y) - p.y) * Math.min(1, dt * 14)
        const clipe = clipeDe(p.estado)
        if (p.v > 0.3) moradores.andando(p, p.v)
        else if (clipe) { if (p.novo) p.g.tocar(clipe, { denovo: true }) }
        else moradores.parado(p, 0.25)
        p.novo = false; moradores.assentar(p)
      }
    },
  })
}
