// How loud each one in the call has been talking: the average level of their raw voice, as the bot hears it (before
// anyone's own volume for them in Discord), over about their last half a minute of speech. Pauses don't count.
const FALA = -50 // dBFS: under it, a breath or the room
const MINIMO = 150 // frames of 20 ms (3 s of speech) before it says anything
const MEMORIA = 1500 // frames (30 s)

export function criarMedidor() {
  const vozes = new Map() // id → { p: mean power, n: frames }
  const db = (id) => {
    const v = vozes.get(id)
    return v && v.n >= MINIMO ? 10 * Math.log10(v.p) : null
  }
  return {
    ouvir(id, nivel) {
      if (!(nivel > FALA)) return
      const v = vozes.get(id) ?? { p: 0, n: 0 }
      v.n++
      v.p += (10 ** (nivel / 10) - v.p) / Math.min(v.n, MEMORIA)
      vozes.set(id, v)
    },
    /** { db, diferenca }: their level and how far it is from the middle of the others in `ids`; null while unknown. */
    de(id, ids) {
      const meu = db(id)
      const outros = [...ids].filter((o) => o !== id).map(db).filter((x) => x !== null).sort((a, b) => a - b)
      if (meu === null) return { db: null, diferenca: null }
      const meio = outros.length / 2
      const mediana = outros.length ? (outros[Math.floor(meio)] + outros[Math.ceil(meio) - 1]) / 2 : null
      return { db: Math.round(meu), diferenca: mediana === null ? null : Math.round(meu - mediana) }
    },
  }
}
