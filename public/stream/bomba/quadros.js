// A film of see-through pictures (scripts/bomba/empacotar.py's .bin), for a page that plays it on its own clock: a
// video element in OBS's browser freezes and drifts, and one decoded whole would take gigabytes. Here only the pictures
// about to show are decoded, a few ahead.
//
//   const f = filme("midia/poeira.bin"); f.carregar()
//   f.em(segundos)  → { a, b, k } the two pictures around that second (ImageBitmaps) and how far between; null before
//                     they're ready
//   f.fechar()
const AHEAD = 9

export function filme(arquivo) {
  let dados = null
  let fps = 30
  let lugares = []
  let pedido = null
  const prontas = new Map() // index → ImageBitmap, or a promise while it decodes
  let ultima = null
  const decodificar = (i) => {
    if (i < 0 || i >= lugares.length || prontas.has(i)) return
    const [de, n] = lugares[i]
    const p = createImageBitmap(new Blob([new Uint8Array(dados, de, n)], { type: "image/webp" }), { premultiplyAlpha: "premultiply" }).then(
      (b) => (prontas.get(i) === p ? prontas.set(i, b) : b.close()),
      () => prontas.delete(i),
    )
    prontas.set(i, p)
  }
  const pronta = (i) => (prontas.get(i) instanceof ImageBitmap ? prontas.get(i) : null)
  const obj = {
    get duracao() {
      return lugares.length / fps
    },
    carregar() {
      pedido ??= fetch(new URL(arquivo, import.meta.url))
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(Error(`${arquivo}: ${r.status}`))))
        .then((b) => {
          const v = new DataView(b)
          const n = v.getUint32(4, true)
          fps = v.getUint32(8, true)
          let o = 12 + n * 4
          lugares = Array.from({ length: n }, (_, i) => {
            const t = v.getUint32(12 + i * 4, true)
            o += t
            return [o - t, t]
          })
          dados = b
          for (let i = 0; i < AHEAD; i++) decodificar(i)
        })
        .catch((e) => {
          pedido = null
          console.warn("bomba:", e)
        })
      return pedido
    },
    em(s) {
      if (!dados) return null
      const x = Math.min(lugares.length - 1, Math.max(0, s * fps))
      const i = Math.floor(x)
      for (let n = i; n <= i + AHEAD; n++) decodificar(n)
      for (const [n, b] of prontas)
        if (n < i - 1 || n > i + AHEAD + 4) {
          prontas.delete(n)
          if (b instanceof ImageBitmap) b.close()
        }
      // (one not decoded in time: the nearest before it)
      let a = pronta(i) ?? pronta(i - 1)
      const b = pronta(Math.min(i + 1, lugares.length - 1))
      if (!a) a = b
      if (!a) return null
      return (ultima = { a, b: b ?? a, k: b ? x - i : 0, i })
    },
    fechar() {
      for (const b of prontas.values()) if (b instanceof ImageBitmap) b.close()
      prontas.clear()
      dados = pedido = ultima = null
      lugares = []
    },
  }
  return obj
}
