// Who Galvão knows in the chat (Luan, 2027-01-01: "a memória da torcida"): whoever talked to him, by their Twitch
// number (a login changes), when they came, and up to a few light things they told him about themselves or Luan told of
// them. Kept only on the stream PC (pessoas.json), said in the privacy policy, and gone when they ask ("Galvão, me
// esquece"), when Luan takes them out in the dock, when they're banned, or after VALE without a word to him.

import { filtrar } from "../../infra/sala/filtro.mjs"

const DIA = 86_400_000
export const VALE = 180 * DIA
export const NOTAS = 5
const MAX = 90

const ESQUECE = /\b(me esque[cç](e|a|er)|esque[cç](e|a) (de )?mim|apaga (o que (voc[eê]|c[eê]|tu) sabe de mim|minha mem[oó]ria)|n[aã]o (se )?lembr(a|e) (mais )?de mim)\b/i
const LEMBRA = /\b(pode (se )?lembrar de mim|volta a (se )?lembrar de mim)\b/i
export const pediuParaEsquecer = (texto) => ESQUECE.test(texto)
export const deixouLembrar = (texto) => LEMBRA.test(texto)

// What's nobody's business on a live, whoever said it: the prompt asks the same, this is the net under it.
const DELICADO = /doen[cç]a|depress|ansiedad|rem[eé]dio|diagn[oó]stic|c[aâ]ncer|tdah|autis|gr[aá]vid|religi|igreja|evang[eé]lic|cat[oó]lic|umband|candombl|ate[uí]|pol[ií]tic|lula|bolsonar|esquerda|direita|gay|l[eé]sbic|bissex|trans\b|sexo|sexual|sal[aá]rio|d[ií]vida|endere[cç]o|\bmora\b|\brua\b|bairro|telefone|whats|cpf|\bsenha\b|\b\d+ anos\b|idade|escola|col[eé]gio|fam[ií]lia|\bm[aã]e\b|\bpai\b|namorad|espos[oa]|marido|separ|morreu|faleceu|\d{5,}|@/i

const chave = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "")

export class Pessoas {
  constructor(dados = {}, guardar = () => {}) {
    this.dados = dados // id → { login, nome, desde, visto, dias, notas: [{ em, texto }] } | { fora: true }, who asked not to be known
    this.gravar = guardar
    this.limpar()
  }

  guardar() {
    this.gravar(this.dados)
  }

  limpar(agora = Date.now()) {
    let mudou = false
    for (const [id, p] of Object.entries(this.dados)) if (!p.fora && agora - p.visto > VALE) mudou = delete this.dados[id]
    if (mudou) this.guardar()
  }

  /** A message of someone's. Only who talks to him (`falou`) starts being known; who already is has the visit noted. */
  viu(m, falou, agora = Date.now()) {
    if (!m.quem) return
    const p = this.dados[m.quem]
    if (p?.fora || (!p && !falou)) return
    if (!p) this.dados[m.quem] = { login: m.login, nome: m.nome, desde: agora, visto: agora, dias: 1, notas: [] }
    else {
      const outroDia = agora - p.visto > DIA / 2
      if (outroDia) Object.assign(p, { antes: p.visto, dias: p.dias + 1 })
      else if (p.login === m.login && p.nome === m.nome && agora - p.visto < 60_000) return
      Object.assign(p, { login: m.login, nome: m.nome, visto: agora })
    }
    this.guardar()
  }

  /** Who's called so, by login or the name on screen, among those known. */
  achar(nome) {
    const k = chave(nome)
    if (k.length < 2) return null
    const e = Object.entries(this.dados).find(([, p]) => !p.fora && (chave(p.login) === k || chave(p.nome) === k))
    return e ? e[0] : null
  }

  /** Those whose name comes up in `texto`, as a word of its own. */
  citadas(texto) {
    const palavras = new Set(String(texto).split(/[^\p{L}\p{N}_]+/u).map(chave).filter((x) => x.length > 2))
    return Object.entries(this.dados).filter(([, p]) => !p.fora && (palavras.has(chave(p.login)) || palavras.has(chave(p.nome)))).map(([id]) => id)
  }

  anotar(id, texto, agora = Date.now()) {
    const p = this.dados[id]
    const t = String(texto).replace(/\s+/g, " ").trim().slice(0, MAX)
    if (!p || p.fora || !/\p{L}{3}/u.test(t) || DELICADO.test(t) || filtrar(t).sujo) return false
    if (p.notas.some((n) => chave(n.texto) === chave(t))) return false
    p.notas = [...p.notas, { em: agora, texto: t }].slice(-NOTAS)
    this.guardar()
    return true
  }

  /** Nothing of them is left but, when they asked (`pediu`), that they don't want to be known. */
  esquecer(id, pediu = false) {
    if (pediu) this.dados[id] = { fora: true }
    else delete this.dados[id]
    this.guardar()
  }

  lembrarDeNovo(id) {
    if (!this.dados[id]?.fora) return
    delete this.dados[id]
    this.guardar()
  }

  /** What he's told of someone, in a line; null when there's nothing worth it. */
  contar(id, agora = Date.now()) {
    const p = this.dados[id]
    if (!p || p.fora) return null
    const faz = p.antes && agora - p.visto < DIA / 2 ? Math.round((agora - p.antes) / DIA) : 0
    const partes = [
      p.dias > 1 ? `já apareceu em ${p.dias} dias` : null,
      faz >= 7 ? `sumiu por ${faz} dias e voltou hoje` : null,
      ...p.notas.map((n) => n.texto),
    ].filter(Boolean)
    return partes.length ? `- ${p.nome}: ${partes.join("; ")}.` : null
  }

  /** For the dock: those with something noted, the latest first. */
  lista() {
    return Object.entries(this.dados)
      .filter(([, p]) => !p.fora && p.notas.length)
      .sort((a, b) => b[1].visto - a[1].visto)
      .slice(0, 40)
      .map(([id, p]) => ({ id, nome: p.nome, dias: p.dias, notas: p.notas.map((n) => n.texto) }))
  }
}
