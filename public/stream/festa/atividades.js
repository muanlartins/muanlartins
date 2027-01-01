// The rooms' games as the party's activities (festa.html): who plays each, the chat's queue for them and the dock's
// hand over them (Luan, 2026-12-15: "As interatividades de cada pessoa com cada atividade precisam ser controladas
// pelo painel"; the chat asks, the dock decides).
//
// The rooms' life (jogos.js, cozinha.js, quintal.js) gives each part with players its `vagas`: places in it, each with
// its character (`b`) and `trocar(novo)`, which puts another guest's character where it is and hands the old one back.
// Here, each kind of part is one activity (the loungers are one, the pool's six swimmers one), and:
// - the chat's command for it (`!sinuca`…, textos.js's ATIVIDADES) puts whoever typed it in its queue: an automatic
//   player (one the house picked) gives way at once; one who asked plays at least VEZ seconds before the queue's
//   next takes their place;
// - the dock puts anyone in a place by login (kept until the dock takes them out), takes someone out (the queue's
//   next, else someone picked, comes in) or takes someone off a queue;
// - whoever plays and asks to go elsewhere (`!ir`, `!banho`) is let go first (`liberar`).
// Nobody comes in who isn't at the party (gente.js), and a pool's place only in swimwear (festa.html changes them).
//
// criarAtividades({ vida, gente, online, extra, textos }) → { pedir, colocar, tirar, tirarDaFila, liberar, emQue,
//   atualizar(t), estado(), marcadores(), pedirConvidados(n, { banho }) }
const VEZ = 180

export function criarAtividades({ vida, gente, online, extra, textos }) {
  const donos = new Map() // a character → its guest's login (an extra, a plain stand-in, has none)
  const meta = new WeakMap() // a place → { pedido, painel, desde }
  const filas = new Map() // an activity → the logins waiting, in order
  let agora = 0
  let recolhido = false // a celebration is on: the games go on with stand-ins only

  // ---------- the house's own picks (the rooms' life calls this as it starts) ----------
  // At most half the party plays by the house's pick; short of guests, plain characters fill in.
  function pedirConvidados(n, { banho = false } = {}) {
    const todos = [...gente.pessoas.values()]
    const cota = Math.max(0, Math.floor(todos.length / 2) - todos.filter((p) => p.estado === "cedido").length)
    if (recolhido) n = -n // nobody from the party
    const dados = gente.ceder(Math.max(0, Math.min(n, cota)), { banho, preferir: (l) => online.has(l) })
    n = Math.abs(n)
    if (banho && !recolhido && dados.length < Math.min(n, cota)) dados.push(...gente.ceder(Math.min(n, cota) - dados.length))
    const bs = dados.map((p) => {
      donos.set(p.boneco, p.login)
      return p.boneco
    })
    while (bs.length < n) bs.push(extra())
    return bs
  }

  // ---------- the activities, as the rooms' life has them now (its parts come in as their characters load) ----------
  function grupos() {
    const porId = new Map()
    for (const v of vida() ?? [])
      for (const parte of v.jogos ?? v.partes ?? []) {
        if (!parte.vagas?.length) continue
        const id = parte.nome
        const def = textos[id]
        if (!def) continue
        if (!porId.has(id)) porId.set(id, { id, nome: def.nome, cmd: def.cmd[0], banho: !!parte.banho, vagas: [] })
        porId.get(id).vagas.push(...parte.vagas)
      }
    return porId
  }
  const quemEm = (vaga) => donos.get(vaga.b) ?? null
  function emQue(login) {
    for (const g of grupos().values()) {
      const i = g.vagas.findIndex((v) => quemEm(v) === login)
      if (i >= 0) return { grupo: g, vaga: g.vagas[i], i }
    }
    return null
  }
  const fila = (id) => filas.get(id) ?? filas.set(id, []).get(id)
  const pronto = (login, g) => {
    const p = gente.pessoas.get(login)
    return !!p && !p.saindo && p.carregado && (!g.banho || p.banho)
  }

  // someone in a place: their character in it, the one there let go (a guest back to the party, a stand-in gone)
  function porNaVaga(g, vaga, login, { pedido = true, painel = false } = {}) {
    if (quemEm(vaga) === login) return true
    // playing something else: that place first gets someone else
    const antes = emQue(login)
    if (antes) tirarVaga(antes.grupo, antes.vaga, { semEle: login })
    const p = gente.cederLogin(login)
    if (!p) return false
    const velho = vaga.trocar(p.boneco)
    donos.set(p.boneco, login)
    meta.set(vaga, { pedido, painel, desde: agora })
    for (const f of filas.values()) {
      const k = f.indexOf(login)
      if (k >= 0) f.splice(k, 1)
    }
    if (velho) soltarPersonagem(velho)
    return true
  }
  function soltarPersonagem(b) {
    const dono = donos.get(b)
    donos.delete(b)
    if (dono) gente.devolver(dono)
    else {
      b.raiz.parent?.remove(b.raiz)
      b.descartar?.()
    }
  }
  // a place emptied by the dock or by its player going elsewhere: the queue's next, else the house's pick
  function tirarVaga(g, vaga, { semEle = null } = {}) {
    const q = fila(g.id)
    const proximo = !recolhido && q.find((l) => l !== semEle && pronto(l, g))
    if (proximo && porNaVaga(g, vaga, proximo)) return true
    const [p] = recolhido ? [] : gente.ceder(1, { banho: g.banho, preferir: (l) => online.has(l) }).filter((p) => p.login !== semEle)
    if (p) {
      // ceder took them: into the place
      const velho = vaga.trocar(p.boneco)
      donos.set(p.boneco, p.login)
      meta.set(vaga, { pedido: false, painel: false, desde: agora })
      if (velho) soltarPersonagem(velho)
      return true
    }
    const velho = vaga.trocar(extra())
    meta.set(vaga, { pedido: false, painel: false, desde: agora })
    if (velho) soltarPersonagem(velho)
    return true
  }

  // the queue's next into the place that gives way first: a stand-in, then the house's pick, then whoever has had
  // their turn (never one the dock put there)
  function servir(g) {
    const q = fila(g.id)
    for (;;) {
      const login = q.find((l) => pronto(l, g))
      if (!login) return
      const livres = g.vagas.map((v, i) => ({ v, i, m: meta.get(v), quem: quemEm(v) }))
      const alvo =
        livres.find((x) => !x.quem) ??
        livres.find((x) => !x.m?.pedido) ??
        livres.filter((x) => !x.m?.painel && agora - (x.m?.desde ?? 0) > VEZ).sort((a, b) => (a.m?.desde ?? 0) - (b.m?.desde ?? 0))[0]
      if (!alvo) return
      if (!porNaVaga(g, alvo.v, login)) {
        q.splice(q.indexOf(login), 1)
        continue
      }
    }
  }

  // ---------- the chat ----------
  // `!sinuca` from `login`: { ja: true } already playing it, { vez: n } nth in its queue, { entrou: true } playing
  // now, null if there's no such activity (yet)
  function pedir(login, id) {
    const g = grupos().get(id)
    if (!g || recolhido) return null
    if (g.vagas.some((v) => quemEm(v) === login)) return { ja: true, nome: g.nome }
    for (const [k, f] of filas) {
      const i = f.indexOf(login)
      if (i >= 0 && k !== id) f.splice(i, 1)
    }
    const q = fila(id)
    if (!q.includes(login)) q.push(login)
    servir(g)
    if (g.vagas.some((v) => quemEm(v) === login)) return { entrou: true, nome: g.nome }
    const i = q.indexOf(login)
    return i >= 0 ? { vez: i + 1, nome: g.nome, banho: g.banho } : null
  }
  // whoever plays and wants to be elsewhere: let go (their place to the queue's next, else the house's pick)
  function liberar(login) {
    for (const f of filas.values()) {
      const i = f.indexOf(login)
      if (i >= 0) f.splice(i, 1)
    }
    const e = emQue(login)
    if (!e) return false
    tirarVaga(e.grupo, e.vaga, { semEle: login })
    return true
  }

  // ---------- the dock ----------
  function colocar(id, i, login) {
    const g = grupos().get(id)
    const vaga = g?.vagas[i]
    if (!vaga || !gente.pessoas.has(login)) return false
    if (g.banho && !gente.pessoas.get(login).banho) {
      // into swimwear first (festa.html's), then in
      return { precisaBanho: true }
    }
    return porNaVaga(g, vaga, login, { pedido: true, painel: true })
  }
  function tirar(id, i) {
    const g = grupos().get(id)
    const vaga = g?.vagas[i]
    if (!vaga) return false
    const quem = quemEm(vaga)
    tirarVaga(g, vaga, { semEle: quem })
    return true
  }
  function tirarDaFila(id, login) {
    const q = fila(id)
    const i = q.indexOf(login)
    if (i >= 0) q.splice(i, 1)
    return i >= 0
  }

  let ultimoServir = 0
  return {
    // everyone who plays back to the party, stand-ins in their places, until `recolher(false)`
    recolher(sim = true) {
      recolhido = sim
      if (!sim) return
      for (const g of grupos().values()) for (const v of g.vagas) if (quemEm(v)) tirarVaga(g, v)
    },
    pedirConvidados,
    pedir,
    colocar,
    tirar,
    tirarDaFila,
    liberar,
    emQue,
    atualizar(t) {
      agora = t
      if (recolhido || t - ultimoServir < 2) return
      ultimoServir = t
      for (const g of grupos().values()) {
        // whoever left the party or isn't in swimwear any more waits no longer
        const q = fila(g.id)
        for (let k = q.length - 1; k >= 0; k--) if (!gente.pessoas.has(q[k])) q.splice(k, 1)
        if (q.length) servir(g)
      }
    },
    // for the dock: every activity, who's in each place and who waits
    estado() {
      return [...grupos().values()].map((g) => ({
        id: g.id,
        nome: g.nome,
        cmd: g.cmd,
        banho: g.banho,
        vagas: g.vagas.map((v) => {
          const m = meta.get(v)
          return { login: quemEm(v), pedido: !!m?.pedido, painel: !!m?.painel, desde: m ? Math.round(agora - m.desde) : null }
        }),
        fila: [...fila(g.id)],
      }))
    },
    // for the screen: where each activity is (the middle of its players) and its command
    marcadores() {
      return [...grupos().values()].map((g) => {
        // in the world (the hammock's and the swing's hang from what sways)
        let x = 0, y = 0, z = 0
        for (const v of g.vagas) {
          v.b.raiz.updateWorldMatrix(true, false)
          const e = v.b.raiz.matrixWorld.elements
          x += e[12]
          z += e[14]
          y = Math.max(y, e[13])
        }
        const n = g.vagas.length
        return { id: g.id, cmd: g.cmd, nome: g.nome, x: x / n, y: Math.max(0, y), z: z / n, fila: fila(g.id).length, espalhado: n > 2 }
      })
    },
  }
}
