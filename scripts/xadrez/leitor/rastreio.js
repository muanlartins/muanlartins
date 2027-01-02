// The game, followed from what the board looks like. A picture is never trusted by itself: a move only counts when a
// legal move (or a few in a row, when the picture skipped some) turns the position it had into the one on the screen.
// A piece in the air, a highlight, an arrow or a premove explains no legal position, so it's just waited out.
import { PECAS, VAZIA } from "./visao.js"

/** How much worse than the best a piece may explain its square and still be it. */
const FOLGA = 3
/** Past this nothing explains the square (an arrow over it, a piece being dragged across): it says nothing. */
const ILEGIVEL = 24
/** A move counts when the same picture holds for this long. */
const FIRME_MS = 70
/** A pawn one step off its first row may be on its way to the second (a busy PC skips frames): it has to hold for longer. */
const PASSO_MS = 260
/** Stuck for this long: look for three or four moves at once, which takes longer. */
const PRESO_MS = 500
/** Back to an earlier position for this long: the last move was a misread, or he's looking back. */
const VOLTA_MS = 1200
/** Lost for this long: take the position as it's drawn. */
const PERDIDO_MS = 2500

const CASAS = Array.from({ length: 64 }, (_, i) => "abcdefgh"[i % 8] + (8 - Math.floor(i / 8)))

/** The FEN's placement as 64 indexes of PECAS. */
export function daFen(fen) {
  const v = []
  for (const c of fen.split(" ")[0]) {
    if (c === "/") continue
    if (c >= "1" && c <= "8") for (let i = 0; i < +c; i++) v.push(VAZIA)
    else v.push(PECAS.indexOf(c))
  }
  return v
}

/** The squares that contradict a position, given the picture's costs (by chess square). */
function contradicoes(posicao, leitura, limite = 64) {
  let n = 0
  for (let i = 0; i < 64; i++) {
    const { linha, menor } = leitura[i]
    if (menor <= ILEGIVEL && linha[posicao[i]] > menor + FOLGA && ++n > limite) return n
  }
  return n
}

export class Rastreio {
  /** `Chess` is chess.js's class. */
  constructor(Chess) {
    this.Chess = Chess
    this.jogo = null
    this.pendente = null
    this.perdidoDesde = null
    this.inicioFen = null
  }

  comecar(fen) {
    this.jogo = fen ? new this.Chess(fen) : new this.Chess()
    this.inicioFen = this.jogo.fen()
    this.pendente = this.perdidoDesde = null
  }

  get lances() {
    return this.jogo ? this.jogo.history({ verbose: true }) : []
  }

  /**
   * A picture's costs, at `agora` ms. Answers what changed: { tipo: "lances", n }, { tipo: "volta" } (the last move
   * taken back), { tipo: "ressincronizado" }, or { tipo: "igual" | "esperando" }.
   */
  ver(custos, agora) {
    if (!this.jogo) return { tipo: "esperando" }
    // the same picture again (only time went by) has the same answer: not searched twice
    const mesma = this.antes?.length === 64 && custos.every((linha, i) => linha === this.antes[i])
    if (!mesma) { this.antes = custos; this.achados = {} }
    const leitura = (this.leitura = mesma ? this.leitura : custos.map((linha) => ({ linha, menor: Math.min(...linha) })))
    if (contradicoes(daFen(this.jogo.fen()), leitura, 0) === 0) {
      this.pendente = this.perdidoDesde = null
      return { tipo: "igual" }
    }
    this.perdidoDesde ??= agora

    const caminho = this.lembrar("curto", () => this.procurar(leitura, 1, 2)) ??
      (agora - this.perdidoDesde > PRESO_MS ? this.lembrar("longo", () => this.procurar(leitura, 3, 4)) : null)
    if (caminho) {
      const chave = caminho.join(" ")
      if (this.pendente?.chave !== chave) this.pendente = { chave, desde: agora }
      if (agora - this.pendente.desde < (this.podeSeguir(caminho.at(-1)) ? PASSO_MS : FIRME_MS)) return { tipo: "esperando" }
      for (const san of caminho) this.jogo.move(san)
      this.pendente = this.perdidoDesde = null
      return { tipo: "lances", n: caminho.length }
    }

    // the position before the last move, for a while: a piece that hovered over a square and went back
    const ultimo = this.jogo.undo()
    if (ultimo) {
      const antes = contradicoes(daFen(this.jogo.fen()), leitura, 0) === 0
      const outro = antes ? null : this.lembrar("outro", () => this.procurar(leitura, 1, 1))
      if (antes || outro) {
        const chave = antes ? "volta" : `troca ${outro[0]}`
        if (this.pendente?.chave !== chave) this.pendente = { chave, desde: agora }
        if (agora - this.pendente.desde >= (antes ? VOLTA_MS : FIRME_MS * 4)) {
          if (outro) this.jogo.move(outro[0])
          this.pendente = this.perdidoDesde = null
          return { tipo: "volta" }
        }
        this.jogo.move(ultimo.san)
        return { tipo: "esperando" }
      }
      this.jogo.move(ultimo.san)
    }
    this.pendente = null
    return { tipo: agora - this.perdidoDesde > PERDIDO_MS ? "perdido" : "esperando" }
  }

  /** Whether `san` is a pawn's one step from where it could take two. */
  podeSeguir(san) {
    return /^[a-h][36]$/.test(san)
  }

  /** An answer about this picture and this position, worked out once. */
  lembrar(nome, conta) {
    const chave = `${nome} ${this.jogo.fen()}`
    if (!(chave in this.achados)) this.achados[chave] = conta()
    return this.achados[chave]
  }

  /** The shortest run of `de` to `ate` legal moves that leads to the picture, as SANs, or null. */
  procurar(leitura, de, ate) {
    const atual = daFen(this.jogo.fen())
    const mudou = new Set()
    for (let i = 0; i < 64; i++) {
      const { linha, menor } = leitura[i]
      if (menor > ILEGIVEL || linha[atual[i]] > menor + FOLGA) mudou.add(CASAS[i])
    }
    // a move changes at most four squares (castling)
    if (mudou.size > ate * 4) return null
    for (let n = de; n <= ate; n++) {
      const achado = this.descer(leitura, n, mudou, n <= 2)
      if (achado) return achado
    }
    return null
  }

  descer(leitura, resta, mudou, curto) {
    const jogo = this.jogo
    // one move each: both ends of every move look different in the picture. In a longer run a piece may have moved
    // twice, through a square that looks untouched, so one end is enough
    const vez = jogo.turn()
    const lances = curto
      ? [...mudou].filter((c) => jogo.get(c)?.color === vez).flatMap((c) => jogo.moves({ square: c, verbose: true })).filter((l) => mudou.has(l.to))
      : jogo.moves({ verbose: true }).filter((l) => mudou.has(l.from) || mudou.has(l.to))
    for (const lance of lances) {
      if (resta === 1) {
        // where the piece landed has to be readable: an arrow over it can't decide a move
        const i = CASAS.indexOf(lance.to)
        if (leitura[i].menor > ILEGIVEL) continue
        if (contradicoes(daFen(lance.after), leitura, 0) === 0) return [lance.san]
        continue
      }
      if (contradicoes(daFen(lance.after), leitura, (resta - 1) * 4) > (resta - 1) * 4) continue
      jogo.move(lance.san)
      const resto = this.descer(leitura, resta - 1, mudou, curto)
      jogo.undo()
      if (resto) return [lance.san, ...resto]
    }
    return null
  }

  /** Takes the position as it's drawn, with `vez` ("w" | "b") to move; false when it can't be one. */
  adotar(custos, vez) {
    const pecas = custos.map((linha) => {
      const menor = Math.min(...linha)
      return menor > ILEGIVEL ? null : linha.indexOf(menor)
    })
    if (pecas.includes(null)) return false
    let fen = ""
    for (let l = 0; l < 8; l++) {
      let vazias = 0
      for (let c = 0; c < 8; c++) {
        const p = pecas[l * 8 + c]
        if (p === VAZIA) { vazias++; continue }
        fen += (vazias || "") + PECAS[p]
        vazias = 0
      }
      fen += (vazias || "") + (l < 7 ? "/" : "")
    }
    const em = (casa) => PECAS[pecas[CASAS.indexOf(casa)]]
    const roque =
      (em("e1") === "K" && em("h1") === "R" ? "K" : "") + (em("e1") === "K" && em("a1") === "R" ? "Q" : "") +
      (em("e8") === "k" && em("h8") === "r" ? "k" : "") + (em("e8") === "k" && em("a8") === "r" ? "q" : "")
    try {
      this.comecar(`${fen} ${vez} ${roque || "-"} - 0 1`)
      return true
    } catch {
      return false
    }
  }
}
