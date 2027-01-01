// The tower's fights: turns where everybody sees what the enemy is about to do, and a good moment (the player's timing)
// is worth a little more. Pure: no clock, no page, no Math.random. The same seed and the same inputs give the same fight,
// so a server can play a whole fight again from a few bytes and give the verdict (repetir).
//
//   const s = criarLuta({ semente, grupo: ["punho", "arremesso", "torcida"], onda: "chefe" })
//   agir(s, { acao, alvo, tempos }) → events        the hero whose turn it is; tempos: 0 missed · 1 good · 2 perfect, one a hit
//   inimigoAge(s, tempos) → events                  the enemy whose turn it is; tempos: one a blow it lands
export const VERSAO = 2
export const IMPULSO_MAX = 6, ERROU = 0, BOM = 1, PERFEITO = 2
const ATAQUE = [0.8, 1, 1.15], DEFESA = [1, 0.5, 0.2] // a perfect block always lets a little through

/** What each can do. `golpes`: moments the player times · `postura`: what a perfect one takes off it. */
export const OFICIOS = {
  punho: { nome: "Punho", vida: 70, acoes: {
    atacar: { nome: "Direto", custo: 0, golpes: 2, dano: 6, alvo: "um", postura: 1, texto: "Dois socos. Ganha 1 de impulso." },
    habilidade: { nome: "Sequência", custo: 2, golpes: 4, dano: 6, alvo: "um", postura: 1, texto: "Quatro golpes seguidos. Quebra a postura depressa." },
    especial: { nome: "Gancho do céu", custo: 4, golpes: 1, dano: 44, alvo: "um", postura: 3, texto: "Um golpe só, com o corpo todo." } } },
  arremesso: { nome: "Arremesso", vida: 58, acoes: {
    atacar: { nome: "Bola rápida", custo: 0, golpes: 1, dano: 12, alvo: "um", postura: 1, texto: "De longe. Ganha 1 de impulso." },
    habilidade: { nome: "Quica em todo mundo", custo: 2, golpes: 2, dano: 9, alvo: "todos", postura: 1, texto: "A bola passa por todos os inimigos, duas vezes." },
    especial: { nome: "Chute supersônico", custo: 4, golpes: 1, dano: 50, alvo: "um", postura: 2, texto: "O golpe mais forte do grupo." } } },
  torcida: { nome: "Torcida", vida: 62, acoes: {
    atacar: { nome: "Luz", custo: 0, golpes: 1, dano: 10, alvo: "um", postura: 1, texto: "Uma estrela de luz. Ganha 1 de impulso." },
    habilidade: { nome: "Canta com a gente", custo: 2, golpes: 1, cura: 16, alvo: "grupo", texto: "A torcida canta e o grupo recupera vida." },
    especial: { nome: "Ola", custo: 4, golpes: 2, dano: 13, alvo: "todos", postura: 1, escudo: 0.5, texto: "Uma onda de luz em todos. O grupo toma metade do dano até o próximo turno." } } },
}
export const DEFENDER = { nome: "Guarda", custo: 0, golpes: 0, alvo: "si", texto: "Toma metade do dano e ganha 1 de impulso." }

/** `golpes`: seconds between what lands, which the page animates and the player answers. */
export const INIMIGOS = {
  pedrusco: { nome: "Pedrusco", vida: 64, postura: 4, roteiro: ["rolar", "rolar", "firmar"], golpes: {
    rolar: { nome: "Rolamento", tipo: "ataque", dano: 14, batidas: 1, alvo: "um" },
    firmar: { nome: "Casca dura", tipo: "defesa", casca: 0.5 } } },
  lampiro: { nome: "Lampiro", vida: 44, postura: 3, roteiro: ["piscar", "po", "piscar"], golpes: {
    piscar: { nome: "Clarão", tipo: "ataque", dano: 7, batidas: 2, alvo: "um" },
    po: { nome: "Pó de luz", tipo: "cura", cura: 14 } } },
  sineiro: { nome: "Sineiro", vida: 300, postura: 7, roteiro: ["patada", "cabecada", "armar", "badalada"], furia: ["cabecada", "trovao", "armar", "badalada"], golpes: {
    patada: { nome: "Patada", tipo: "ataque", dano: 15, batidas: 1, alvo: "um" },
    cabecada: { nome: "Cabeçada", tipo: "ataque", dano: 11, batidas: 2, alvo: "um" },
    trovao: { nome: "Três badaladas", tipo: "ataque", dano: 8, batidas: 3, alvo: "todos" },
    armar: { nome: "Puxa o sino", tipo: "aviso" },
    badalada: { nome: "Grande badalada", tipo: "ataque", dano: 34, batidas: 1, alvo: "todos", forte: true } } },
}
export const ONDAS = { guarda: ["pedrusco", "lampiro"], chefe: ["sineiro"] }

// a small generator kept in the state itself
const sorte = (s) => { s.r = (s.r + 0x6d2b79f5) | 0; let t = Math.imul(s.r ^ (s.r >>> 15), 1 | s.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const vivos = (l) => l.filter((x) => x.vida > 0)
const limitar = (t) => (t === PERFEITO || t === BOM ? t : ERROU)

export function criarLuta({ semente = 1, grupo = ["punho", "arremesso", "torcida"], onda = "guarda", vidas = null, impulso = 2 }) {
  if (!grupo.length || grupo.length > 3 || grupo.some((o) => !Object.hasOwn(OFICIOS, o)) || !Object.hasOwn(ONDAS, onda)) throw Error("luta inválida")
  const n = grupo.length, k = [0, 0.5, 0.78, 1][n] // fewer of you, a smaller fight
  const s = { v: VERSAO, r: semente | 0, turno: 1, vez: { lado: "grupo", i: 0 }, impulso, fim: null,
    grupo: grupo.map((o, i) => ({ oficio: o, vida: vidas?.[i] ?? OFICIOS[o].vida, max: OFICIOS[o].vida, guarda: false, escudo: 0 })),
    inimigos: ONDAS[onda].map((t) => { const x = INIMIGOS[t], v = Math.round(x.vida * k), p = Math.max(2, Math.round(x.postura * (0.4 + 0.6 * k))); return { tipo: t, vida: v, max: v, postura: p, posturaMax: p, aberto: false, casca: 0, passo: 0, furia: false, plano: null } }) }
  s.dano = [0, 0.72, 1.2, 1.75][n]
  for (const e of s.inimigos) planejar(s, e)
  return s
}
/** Decides now, shown now: what it will do on its turn. */
function planejar(s, e) {
  const X = INIMIGOS[e.tipo], r = e.furia ? X.furia : X.roteiro, golpe = r[e.passo % r.length], g = X.golpes[golpe]
  const quem = g.alvo === "um" ? alvoDe(s) : -1
  e.plano = { golpe, alvo: quem, dano: g.dano ? Math.round(g.dano * s.dano) : 0 }
}
const alvoDe = (s) => { const v = s.grupo.map((h, i) => i).filter((i) => s.grupo[i].vida > 0); return v.length ? v[Math.floor(sorte(s) * v.length)] : -1 }

/** What the hero whose turn it is can do: [{ acao, ...what it is, pode }] */
export function opcoes(s) {
  if (s.fim || s.vez.lado !== "grupo") return []
  const a = OFICIOS[s.grupo[s.vez.i].oficio].acoes
  return [...Object.entries(a), ["defender", DEFENDER]].map(([acao, x]) => ({ acao, ...x, pode: x.custo <= s.impulso }))
}
const ganhar = (s, n, ev) => { const a = s.impulso; s.impulso = Math.max(0, Math.min(IMPULSO_MAX, a + n)); if (s.impulso !== a) ev.push({ e: "impulso", n: s.impulso }) }

export function agir(s, { acao, alvo = 0, tempos = [] }) {
  const op = opcoes(s).find((o) => o.acao === acao)
  if (!op || !op.pode) throw Error("não pode")
  const i = s.vez.i, h = s.grupo[i], ev = [{ e: "acao", i, acao, alvo }]
  if (op.custo) ganhar(s, -op.custo, ev)
  if (acao === "defender") { h.guarda = true; ganhar(s, 1, ev); ev.push({ e: "guarda", i }) }
  else if (op.cura) {
    const k = ATAQUE[limitar(tempos[0])]
    for (const [j, x] of s.grupo.entries()) if (x.vida > 0) { const n = Math.min(x.max - x.vida, Math.round(op.cura * k)); x.vida += n; ev.push({ e: "cura", i: j, n, vida: x.vida }) }
  } else {
    if (op.alvo === "um" && !(s.inimigos[alvo]?.vida > 0)) throw Error("alvo inválido")
    for (let g = 0; g < op.golpes; g++) {
      const t = limitar(tempos[g])
      for (const [j, e] of s.inimigos.entries()) if (e.vida > 0 && (op.alvo === "todos" || j === alvo)) ferir(s, j, op, t, g, ev)
    }
    if (op.escudo) for (const x of s.grupo) x.escudo = op.escudo
  }
  if (acao === "atacar") ganhar(s, 1, ev)
  seguir(s, ev)
  return ev
}
function ferir(s, j, op, t, golpe, ev) {
  const e = s.inimigos[j]
  const n = Math.max(1, Math.round(op.dano * ATAQUE[t] * (0.94 + sorte(s) * 0.12) * (e.aberto ? 1.5 : 1) * (1 - e.casca)))
  e.vida = Math.max(0, e.vida - n)
  ev.push({ e: "dano", j, n, t, golpe, vida: e.vida })
  if (e.vida > 0 && !e.aberto && t) {
    e.postura = Math.max(0, e.postura - (t === PERFEITO ? op.postura : op.postura > 1 ? 1 : 0))
    ev.push({ e: "postura", j, n: e.postura })
    // broken: it loses what it was about to do and is open until its next turn is over
    if (!e.postura) { e.aberto = true; e.casca = 0; ev.push({ e: "quebrou", j, golpe: e.plano.golpe }); e.plano = { golpe: "tonto", alvo: -1, dano: 0 } }
  }
  const X = INIMIGOS[e.tipo]
  if (X.furia && !e.furia && e.vida > 0 && e.vida <= e.max / 2) { e.furia = true; e.passo = 0; ev.push({ e: "furia", j }); if (!e.aberto) planejar(s, e) }
  if (!e.vida) ev.push({ e: "caiu", j })
}

/** The blows the enemy whose turn it is will land, for the page to animate: { golpe, batidas, alvos } */
export function proximoGolpe(s) {
  if (s.fim || s.vez.lado !== "inimigos") return null
  const e = s.inimigos[s.vez.i], g = INIMIGOS[e.tipo].golpes[e.plano.golpe]
  if (!g?.dano) return { golpe: e.plano.golpe, batidas: 0, alvos: [] }
  return { golpe: e.plano.golpe, batidas: g.batidas, alvos: g.alvo === "todos" ? s.grupo.map((h, i) => i).filter((i) => s.grupo[i].vida > 0) : [e.plano.alvo] }
}
export function inimigoAge(s, tempos = []) {
  const p = proximoGolpe(s); if (!p) throw Error("não é a vez dele")
  const j = s.vez.i, e = s.inimigos[j], ev = [{ e: "inimigo", j, golpe: p.golpe }], g = INIMIGOS[e.tipo].golpes[p.golpe]
  e.casca = 0
  if (p.golpe === "tonto") { e.aberto = false; e.postura = e.posturaMax; ev.push({ e: "levantou", j }) }
  else {
    if (g.tipo === "defesa") { e.casca = g.casca; ev.push({ e: "casca", j }) }
    if (g.tipo === "cura") { let a = null; for (const x of vivos(s.inimigos)) if (!a || x.vida / x.max < a.vida / a.max) a = x; const n = Math.min(a.max - a.vida, g.cura); a.vida += n; ev.push({ e: "curaInimigo", j: s.inimigos.indexOf(a), n, vida: a.vida }) }
    for (let b = 0; b < p.batidas; b++) {
      const t = limitar(tempos[b]); let salvou = false
      for (const i of p.alvos) {
        const h = s.grupo[i]; if (h.vida <= 0) continue
        const n = Math.round(e.plano.dano * DEFESA[t] * (h.guarda ? 0.5 : 1) * (1 - h.escudo))
        h.vida = Math.max(0, h.vida - n); salvou ||= t === PERFEITO
        ev.push({ e: "golpe", i, n, t, b, vida: h.vida }); if (!h.vida) ev.push({ e: "desmaiou", i })
      }
      if (salvou) ganhar(s, 1, ev)
    }
    e.passo++
  }
  seguir(s, ev)
  return ev
}
function seguir(s, ev) {
  if (!vivos(s.inimigos).length) s.fim = "venceu"
  else if (!vivos(s.grupo).length) s.fim = "perdeu"
  if (s.fim) { ev.push({ e: "fim", como: s.fim }); return }
  const { lado, i } = s.vez, l = lado === "grupo" ? s.grupo : s.inimigos
  for (let k = i + 1; k < l.length; k++) if (l[k].vida > 0) { s.vez = { lado, i: k }; return }
  if (lado === "grupo") { s.vez = { lado: "inimigos", i: s.inimigos.findIndex((e) => e.vida > 0) }; return }
  // a new turn: what the group held up comes down, and every enemy shows its next move
  s.turno++
  for (const h of s.grupo) { h.guarda = false; h.escudo = 0 }
  for (const e of vivos(s.inimigos)) planejar(s, e)
  s.vez = { lado: "grupo", i: s.grupo.findIndex((h) => h.vida > 0) }
  ev.push({ e: "turno", n: s.turno })
}

/** The whole fight from its inputs: what a server does to know how it ended. Throws on an input that couldn't happen. */
export function repetir(comeco, entradas) {
  const s = criarLuta(comeco)
  for (const x of entradas.slice(0, 400)) { if (s.fim) throw Error("já acabou"); if (x.acao) agir(s, x); else inimigoAge(s, x.defesa) }
  return s
}
