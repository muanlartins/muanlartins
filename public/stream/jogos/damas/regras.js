// Brazilian draughts ("Damas"), the rules alone: the room (infra/sala/damas.mjs, through a link), the phones and the
// live's screen all read the moves from here, so none of them disagrees on what's allowed.
//
// The board is a string of 64, square `r * 8 + c`: r 0 is the first player's own row, c 0 their left. Only the dark
// squares (r + c even) are played on. "." nothing, "a"/"b" each one's men, "A"/"B" their kings.
//
// The rules (CBD/FMJD): men go forward one and take both ways; kings fly; taking is compulsory and, among the ways of
// taking, the one that takes the most; what's taken leaves the board only once the move is over, so nothing is jumped
// twice; a man is crowned only if the move ends on the last row.
export const INICIO = Array.from({ length: 64 }, (_, i) => {
  const r = i >> 3
  return (r + i) % 2 ? "." : r < 3 ? "a" : r > 4 ? "b" : "."
}).join("")
export const MINHAS = ["a", "b"]
const DIAGONAIS = [[1, -1], [1, 1], [-1, -1], [-1, 1]]
/** 0 or 1, whose piece it is; −1 for an empty square. */
export const donoDe = (x) => (x === "a" || x === "A" ? 0 : x === "b" || x === "B" ? 1 : -1)
export const ehDama = (x) => x === "A" || x === "B"
const vai = (i, [dr, dc], n = 1) => {
  const r = (i >> 3) + dr * n
  const c = (i & 7) + dc * n
  return r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c
}

/** Every way of taking from `de`: { caminho: [from, each landing…], presas: [squares taken, in order] }. */
function tomadas(casas, de, lado) {
  const dama = ehDama(casas[de])
  const livre = (i) => casas[i] === "." || i === de // (its own square is empty once it has left)
  const todas = []
  const seguir = (em, caminho, presas) => {
    let foi = false
    for (const d of DIAGONAIS) {
      let n = 1
      if (dama) while (vai(em, d, n) >= 0 && livre(vai(em, d, n))) n++
      const alvo = vai(em, d, n)
      if (alvo < 0 || donoDe(casas[alvo]) !== 1 - lado || presas.includes(alvo)) continue
      for (let m = n + 1; ; m++) {
        const cai = vai(em, d, m)
        if (cai < 0 || !livre(cai)) break
        foi = true
        seguir(cai, [...caminho, cai], [...presas, alvo])
        if (!dama) break
      }
    }
    if (!foi && presas.length) todas.push({ caminho, presas })
  }
  seguir(de, [de], [])
  return todas
}

/** All the moves `lado` may make now, each once: { caminho, presas }. */
export function lances(casas, lado) {
  const tomar = []
  const andar = []
  for (let i = 0; i < 64; i++) {
    if (donoDe(casas[i]) !== lado) continue
    tomar.push(...tomadas(casas, i, lado))
    if (tomar.length) continue
    for (const d of DIAGONAIS) {
      if (!ehDama(casas[i]) && d[0] !== (lado ? -1 : 1)) continue
      for (let n = 1; ; n++) {
        const para = vai(i, d, n)
        if (para < 0 || casas[para] !== ".") break
        andar.push({ caminho: [i, para], presas: [] })
        if (!ehDama(casas[i])) break
      }
    }
  }
  if (!tomar.length) return andar
  const mais = Math.max(...tomar.map((l) => l.presas.length))
  return tomar.filter((l) => l.presas.length === mais)
}

/** The board after a move, and whether it crowned a man. */
export function jogar(casas, { caminho, presas }) {
  const t = [...casas]
  const de = caminho[0]
  const para = caminho.at(-1)
  const peca = t[de]
  t[de] = "."
  for (const p of presas) t[p] = "."
  const coroou = !ehDama(peca) && para >> 3 === (peca === "a" ? 7 : 0)
  t[para] = coroou ? peca.toUpperCase() : peca
  return { casas: t.join(""), coroou }
}

export const contar = (casas) => {
  const n = { a: 0, A: 0, b: 0, B: 0 }
  for (const x of casas) if (x !== ".") n[x]++
  return n
}
/** How many moves each has to settle it from here with nothing taken and no man moved: 15, and 5 once it's so bare that
 *  nobody can force it (two kings or fewer a side, one of them with a king alone or with a single man). */
export function limite(casas) {
  const { a, A, b, B } = contar(casas)
  const poucas = (p, d) => d >= 1 && p + d <= 2
  return poucas(a, A) && poucas(b, B) && a + b <= 1 ? 5 : 15
}
