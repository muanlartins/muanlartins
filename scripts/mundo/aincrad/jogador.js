// A player who decides as most would, for tuning the fights (simular.mjs) and for the page's "assistir". The hands are
// apart: `mao(s)` says how each moment went.
import { BOM, INIMIGOS, PERFEITO, opcoes } from "./regras.js"

export const MAOS = { iniciante: [0.12, 0.5], medio: [0.35, 0.47], bom: [0.68, 0.28], semReflexo: [0, 1] } // [perfect, good]
export const mao = (qual, sorte) => () => { const [p, b] = MAOS[qual], x = sorte(); return x < p ? PERFEITO : x < p + b ? BOM : 0 }

export function decidir(s) {
  const i = s.vez.i, h = s.grupo[i], o = Object.fromEntries(opcoes(s).map((x) => [x.acao, x])), vivos = s.inimigos.map((e, j) => j).filter((j) => s.inimigos[j].vida > 0)
  const perigo = vivos.some((j) => s.inimigos[j].plano.golpe === "badalada" || s.inimigos[j].plano.golpe === "armar")
  const alvo = vivos.sort((a, b) => s.inimigos[a].vida - s.inimigos[b].vida || a - b)[0], e = s.inimigos[alvo]
  const levaria = vivos.reduce((t, j) => { const p = s.inimigos[j].plano, g = INIMIGOS[s.inimigos[j].tipo].golpes[p.golpe]; return t + (p.dano && (p.alvo === i || p.alvo === -1) ? p.dano * g.batidas : 0) }, 0)
  const feridos = s.grupo.filter((x) => x.vida > 0 && x.vida < x.max * 0.55).length
  if (h.oficio === "torcida" && o.habilidade.pode && feridos) return { acao: "habilidade", alvo: 0 }
  if (h.vida <= levaria * 0.6 && !e.aberto) return { acao: "defender", alvo: 0 }
  if (o.especial.pode && (e.aberto || e.vida > 30 || h.oficio === "torcida")) return { acao: "especial", alvo }
  if (h.oficio === "punho" && o.habilidade.pode && (perigo || e.aberto || s.impulso >= 4)) return { acao: "habilidade", alvo }
  if (h.oficio === "arremesso" && o.habilidade.pode && vivos.length > 1) return { acao: "habilidade", alvo }
  return { acao: "atacar", alvo }
}
