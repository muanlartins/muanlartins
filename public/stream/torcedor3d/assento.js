// Getting up from a seat and sitting down on it, for whoever only has the seat's hips' height (a chair of the crowd, the
// boxer's stool): the clips `sentar` and `levantar` are standing moves that lower the hips under the root and behind it.
// The root stays where the feet are planted and goes up or down only as fast as the clip's own hips do, so the seat is
// met exactly and nobody sinks (the measured version, with the skin and the backrest, is festa/sentar.js).
import * as THREE from "three"

const N = 14

/** The hips' height and depth along `sentar` or `levantar`, in the scene's metres, from the standing root. */
export function medirAssento(b, clipe) {
  const raiz = b.raiz
  const pos = raiz.position.clone()
  const giro = raiz.rotation.y
  raiz.position.set(0, 0, 0)
  raiz.rotation.y = 0
  b.alcancar({})
  b.curvar(0)
  b.acao(clipe, { transicao: 0 })
  const dur = b.duracao(clipe) || 1
  const v = new THREE.Vector3()
  const pontos = []
  for (let i = 0; i <= N; i++) {
    b.atualizar((dur * 0.998 * i) / N, { pronta: true })
    b.osso("quadril", v)
    pontos.push([v.y, v.z])
  }
  raiz.position.copy(pos)
  raiz.rotation.y = giro
  const ys = pontos.map((p) => p[0])
  const baixo = Math.min(...ys)
  const alto = Math.max(...ys)
  return {
    dur,
    baixo,
    /** How far behind the feet the seated hips are. */
    recuo: -pontos[ys.indexOf(baixo)][1],
    /** 0 on the seat, 1 standing, at `t` seconds of the clip. */
    subida(t) {
      const x = Math.min(N - 1e-6, Math.max(0, (t / (dur * 0.998)) * N))
      const i = Math.floor(x)
      return (ys[i] + (ys[i + 1] - ys[i]) * (x - i) - baixo) / (alto - baixo || 1)
    },
  }
}
