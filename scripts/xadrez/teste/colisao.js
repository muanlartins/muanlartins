// In the page (colisao.mjs puts it there): how deep the players' own meshes, as posed in this frame, go into the
// table's top, their stool, the clock and the standing pieces. In metres of the square; 0 is clean.
window.criarRegua = async (P) => {
  const THREE = await import("three")
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
  const M = P.mesa ?? { x: 0.51, z: 0.51, topo: 0.685, baixo: 0.575, bancoX: 0.8, bancoR: 0.225, bancoY: 0.42 }
  const parte = (n) => (/UpperArm|LowerArm|Hand|Index|Middle|Ring|Little|Thumb|Shoulder/.test(n) ? "braco" : /Head|Hair|Neck|Eye/.test(n) ? "cabeca" : /Leg|Foot|Toe/.test(n) ? "perna" : "tronco")
  const malhas = new Map()
  function pontos(b) {
    if (!malhas.has(b)) {
      const lista = []
      b.raiz.traverse((o) => {
        if (!o.isMesh || !o.visible || !o.geometry?.attributes.position || lista.some((l) => l.o.geometry === o.geometry)) return
        const g = o.geometry, n = g.attributes.position.count, passo = Math.max(1, Math.floor(n / 1600)), ids = []
        for (let i = 0; i < n; i += passo) {
          let nome = o.name
          if (o.isSkinnedMesh) { let m = 0, w = -1; for (let k = 0; k < 4; k++) { const q = g.attributes.skinWeight.getComponent(i, k); if (q > w) { w = q; m = g.attributes.skinIndex.getComponent(i, k) } } nome = o.skeleton.bones[m].name }
          else for (let q = o; q && q !== b.raiz; q = q.parent) if (/J_Bip|Hair/.test(q.name)) { nome = q.name; break }
          ids.push([i, parte(nome)])
        }
        lista.push({ o, ids })
      })
      malhas.set(b, lista)
    }
    b.raiz.updateMatrixWorld(true)
    const r = []
    for (const { o, ids } of malhas.get(b)) for (const [i, p] of ids) { const v = V(); o.getVertexPosition(i, v); r.push([v.applyMatrix4(o.matrixWorld), p]) }
    return r
  }
  /** { mesa, banco, relogio, pecas } → { tronco, cabeca, perna, braco }: the deepest point of each. */
  function medir(j, movendo = []) {
    const fundo = {}
    const por = (q, p, d) => { if (d > 0.004) { fundo[q] ??= {}; if (d > (fundo[q][p] ?? 0)) fundo[q][p] = +d.toFixed(3) } }
    const rel = P.pecas.relogioCaixa?.() ?? null
    const pecas = P.pecas.grupo.children.filter((g) => g.children.length === 2 && g.children[0].isMesh && g.children[1].isGroup && !movendo.includes(g)).map((g) => { const c = g.getWorldPosition(V()), bb = (g.children[0].geometry.boundingBox ?? (g.children[0].geometry.computeBoundingBox(), g.children[0].geometry.boundingBox)), e = g.children[0].scale.x; return { c, r: bb.max.x * e * 0.55, h: bb.max.y * e } })
    for (const [v, p] of pontos(j.b)) {
      const dx = M.x - Math.abs(v.x), dz = M.z - Math.abs(v.z), dy = Math.min(M.topo - v.y, v.y - M.baixo)
      if (dx > 0 && dz > 0 && dy > 0) por("mesa", p, Math.min(dx, dz, dy))
      if (v.y < M.bancoY) por("banco", p, Math.min(M.bancoR - Math.hypot(v.x - j.s * M.bancoX, v.z), M.bancoY - v.y))
      for (const q of pecas) if (v.y > q.c.y) por("pecas", p, Math.min(q.r - Math.hypot(v.x - q.c.x, v.z - q.c.z), q.c.y + q.h - v.y))
      if (rel) por("relogio", p, Math.min(rel.x - Math.abs(v.x), rel.z1 - v.z, v.z - rel.z0, rel.y1 - v.y))
    }
    // the two heads: in each 3 cm column across the table, how far one is into the other
    const outro = j.s < 0 ? P.jogadores.d : P.jogadores.e
    if (outro) {
      const perto = (b, s) => { const m = new Map(); for (const [v, p] of pontos(b)) if (p === "cabeca") { const k = Math.round(v.y / 0.03) + ":" + Math.round(v.z / 0.03); m.set(k, Math.min(m.get(k) ?? 9, v.x * s)) } return m }
      const A = perto(j.b, j.s), B = perto(outro.b, outro.s)
      for (const [k, a] of A) if (B.has(k)) por("outro", "cabeca", -(a + B.get(k)))
    }
    return fundo
  }
  return { medir, pontos, M, THREE }
}
