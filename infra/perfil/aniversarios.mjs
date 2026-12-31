// The viewers' birthdays (Luan, 2026-12-31): each one says theirs in the chat (!aniversario 12/03, GET /aniversario.txt
// through StreamElements) or on /perfil, and the Festa tab of the "Controle das cenas" dock shows whose day it is, so
// the party on the live can be theirs. Only the day and the month: a year somebody types is thrown away, never kept.
//
// All of them are one item, "#aniversarios", a field each ("d_<login>": "MM-DD"), so two people saying theirs at once
// never erase each other's. The list goes only to the channel; the chat's answer never says a date to somebody who
// didn't just type it (the address is open: it would be a way of reading anyone's).
//
// Pure but for the clock given: index.test.mjs runs it through the routes.

export const ANIVERSARIOS = "#aniversarios"
const PREFIXO = "d_"
export const campo = (login) => PREFIXO + login

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
const DIAS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
const APAGAR = /^(apagar?|tirar?|remover?|esquecer?|esquece|limpar?|deletar?)$/
const dois = (n) => String(n).padStart(2, "0")

/** { dia, mes } as "MM-DD", or null when there's no such day. */
export function data(dia, mes) {
  return Number.isInteger(dia) && Number.isInteger(mes) && mes >= 1 && mes <= 12 && dia >= 1 && dia <= DIAS[mes - 1] ? `${dois(mes)}-${dois(dia)}` : null
}

/** What somebody typed after the command: { data }, { apagar: true }, { vazio: true } or { erro: true }. */
export function ler(texto) {
  const t = String(texto ?? "").slice(0, 60).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\w/.\- ]+/g, " ").trim()
  if (!t) return { vazio: true }
  if (APAGAR.test(t)) return { apagar: true }
  // 12/03, 12-3, 12.03.1999, 12 03
  const n = /^(?:dia )?(\d{1,2})(?:\s*[/.\-]\s*|\s+)(\d{1,2})(?:(?:\s*[/.\-]\s*|\s+)(?:\d{4}|\d{2}))?$/.exec(t)
  // 12 de março, 1o de abril, 12 mar
  const m = /^(?:dia )?(\d{1,2})o?\s*(?:de\s+|[/\-]\s*)?([a-z]{3,9})(?:\s*(?:de\s+|[/\-]\s*)?\d{2,4})?$/.exec(t)
  const mes = n ? Number(n[2]) : m ? MESES.indexOf(m[2].slice(0, 3)) + 1 : 0
  const d = data(Number((n ?? m)?.[1]), mes)
  return d ? { data: d } : { erro: true }
}

/** Whole days from `hoje` (YYYY-MM-DD) to the next time `d` (MM-DD) comes; 0 today. February 29 is the 28th in other years. */
export function faltam(d, hoje) {
  const base = Date.parse(`${hoje}T00:00:00Z`)
  for (let ano = Number(hoje.slice(0, 4)); ; ano++) {
    const bissexto = new Date(Date.UTC(ano, 1, 29)).getUTCMonth() === 1
    const em = Date.parse(`${ano}-${d === "02-29" && !bissexto ? "02-28" : d}T00:00:00Z`)
    if (em >= base) return Math.round((em - base) / 86_400_000)
  }
}

export const comoSeDiz = (d) => `${d.slice(3)}/${d.slice(0, 2)}`

/** Everyone's, from the item: [{ login, dia, mes, faltam }], the nearest first. */
export function lista(item, hoje) {
  return Object.entries(item ?? {})
    .filter(([k, v]) => k.startsWith(PREFIXO) && /^\d\d-\d\d$/.test(v))
    .map(([k, v]) => ({ login: k.slice(PREFIXO.length), dia: Number(v.slice(3)), mes: Number(v.slice(0, 2)), faltam: faltam(v, hoje) }))
    .sort((a, b) => a.faltam - b.faltam || a.login.localeCompare(b.login))
}

/** The chat's answers (drafts for Luan). */
export const RESPOSTAS = {
  exemplo: (nome) => `${nome}, manda o dia e o mês do seu aniversário, tipo !aniversario 12/03`,
  jaTem: (nome) => `${nome}, o seu aniversário já tá anotado. Pra mudar, manda a data de novo; pra tirar, !aniversario apagar`,
  naoLeu: (nome) => `${nome}, não entendi essa data. É o dia e o mês, tipo !aniversario 12/03`,
  hoje: (nome) => `${nome}, anotado: é HOJE! Feliz aniversário! 🎂`,
  anotado: (nome, d, n) => `${nome}, anotado: ${comoSeDiz(d)}. ${n === 1 ? "É amanhã!" : `Faltam ${n} dias.`} 🎂`,
  apagado: (nome) => `${nome}, apaguei o seu aniversário daqui.`,
  naoTinha: (nome) => `${nome}, eu não tinha o seu aniversário anotado.`,
}
