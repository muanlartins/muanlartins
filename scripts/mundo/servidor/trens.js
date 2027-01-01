// The sky train on demand: at every station a train is always waiting; whoever is aboard picks where to and it leaves
// with everybody who got in meanwhile. The rules only, shared by the server and, with no server, by the page. Seconds.
export const PARADAS = ["estacao", "estacaoMirante", "estacaoVizinhanca"] // places of lugares.js, in the track's order
export const TRENS = 6, CARROS = 2, POR_CARRO = 4, ESPERA = 3.5
const SAI = 1.2, VOLTA = 2.5 // an empty train goes this long before another comes in; a new one shows this long after one left
/** How long a ride takes. */
export const dura = (a, b) => (a + b === 1 || a + b === 2 ? 12 : 17)

export class Trens {
  constructor() { this.t = Array.from({ length: TRENS }, (_, i) => (i < PARADAS.length ? { em: i } : null)); this.sem = PARADAS.map(() => null) }
  /** The station where that train takes people in, or null. */
  aberto(t) { return this.t[t]?.em ?? null }
  partir(t, para, agora) {
    const tr = this.t[t]
    if (tr?.em === undefined || tr.para !== undefined) return "foi"
    if (!Number.isInteger(para) || !PARADAS[para] || para === tr.em) return "destino"
    Object.assign(tr, { para, parte: agora + ESPERA, chega: agora + ESPERA + dura(tr.em, para) })
  }
  /** What changed by now: [{ partiu | chegou | veio | foi: train, em }]. `cheio(t)`: whether somebody is in it. */
  passo(agora, cheio) {
    const r = []
    this.t.forEach((tr, t) => {
      if (tr?.para === undefined) return
      if (tr.em !== undefined && !cheio(t)) { delete tr.para; delete tr.parte; delete tr.chega; return r.push({ ficou: t, em: tr.em }) } // everybody got off before it left
      if (tr.em !== undefined && agora >= tr.parte) { tr.de = tr.em; delete tr.em; r.push({ partiu: t, em: tr.de }) }
      if (tr.em !== undefined) return
      if (agora >= tr.chega - SAI) this.t.forEach((o, i) => { if (o?.em === tr.para && o.para === undefined && !cheio(i)) { this.t[i] = null; r.push({ foi: i, em: tr.para }) } })
      if (agora >= tr.chega) { const fica = !this.t.some((o) => o?.em === tr.para); this.t[t] = fica ? { em: tr.para } : null; r.push({ chegou: t, em: tr.para }) }
    })
    PARADAS.forEach((_, p) => {
      if (this.t.some((o) => o && (o.em === p || (o.em === undefined && o.para === p && o.chega - agora < 4)))) return void (this.sem[p] = null)
      this.sem[p] ??= agora
      const vago = this.t.indexOf(null)
      if (agora - this.sem[p] >= VOLTA && vago >= 0) { this.t[vago] = { em: p }; this.sem[p] = null; r.push({ veio: vago, em: p }) }
    })
    return r
  }
  /** For the wire: the times as milliseconds from now, whoever's clock it is. */
  lista(agora) { return this.t.flatMap((tr, t) => (tr ? [{ t, em: tr.em, de: tr.de, para: tr.para, ...(tr.para !== undefined && { parte: Math.round((tr.parte - agora) * 1000) }) }] : [])) }
  /** What `lista` told, back on this clock. */
  ler(lista, agora) {
    this.t = this.t.map(() => null)
    for (const { t, em, de, para, parte } of lista) this.t[t] = { ...(em !== undefined ? { em } : { de }), ...(para !== undefined && { para, parte: agora + parte / 1000, chega: agora + parte / 1000 + dura(em ?? de, para) }) }
  }
}
