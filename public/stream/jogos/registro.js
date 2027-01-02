// A game that came to its end, as it's kept for good on the site (infra/sigma/jogos.mjs: the Museu and each viewer's
// page): `resultado(j)` reads who played and how it went from the state the room sends the screen; `criarRegistro` sends
// it, once per change, and the podium's picture (foto.js) once per game.

import { donoDe } from "./damas/regras.js"

const porLugar = (ranking, mais = () => ({})) => ranking.map((x) => ({ login: x.login, lugar: x.lugar, pontos: x.pontos, ...mais(x.login) }))

/** The record of a finished game, or null: fewer than two people, or nobody did a thing. */
export function resultado(j) {
  if (!j || j.fase !== "fim") return null
  const base = { id: j.id, jogo: j.nome }
  let gente = []
  if (j.nome === "bomba") {
    const de = new Map(j.roda.map((p) => [p.login, p]))
    gente = j.podio.filter((l) => de.has(l)).map((login, i) => ({ login, lugar: i + 1, palavras: de.get(login).palavras, maior: de.get(login).maior }))
  } else if (j.nome === "desenho") {
    const vez = (l) => (j.desenharam ?? []).filter((a) => a === l).length
    const pontuou = new Set(j.ranking.map((x) => x.login))
    gente = [...porLugar(j.ranking, (l) => ({ desenhos: vez(l) })), ...[...new Set(j.desenharam ?? j.artistas)].filter((l) => !pontuou.has(l)).map((login) => ({ login, lugar: null, pontos: 0, desenhos: vez(login) }))]
    base.total = j.total
    if (!j.ranking.length) return null
  } else if (j.nome === "stop") {
    if (!j.ranking.length) return null
    gente = porLugar(j.ranking, (l) => ({ unicas: j.unicas?.[l] ?? 0, paradas: j.paradas?.[l] ?? 0 }))
    base.total = j.total
  } else if (j.nome === "ultimodepe") {
    // whoever is standing, in order; the others have no place, only how many trials they got through
    const de = new Map(j.corrida.map((p) => [p.login, p]))
    gente = [...j.podio.map((login, i) => ({ login, lugar: i + 1, provas: j.provas.length })), ...j.resto.map((login) => ({ login, lugar: null, provas: Math.max(0, j.provas.indexOf(de.get(login)?.fora?.prova)) }))]
  } else if (j.nome === "maldade") {
    // the runner has the rounds they got through; the others, who their traps got and who their assists were for
    gente = j.podio.map(({ login, lugar, passou, mortes, passes }) => ({ login, lugar, ...(passou === undefined ? { mortes, passes } : { passou }) }))
    base.total = j.total
  } else if (j.nome === "quiz") {
    gente = porLugar(j.ranking, (l) => ({ certas: j.certas?.[l] ?? 0 }))
    Object.assign(base, { titulo: j.titulo, total: j.total })
  } else if (j.nome === "damas") {
    // who won it, and how many pieces each took
    const v = j.resultado.vencedor
    gente = j.lutadores.map((login, k) => ({ login, lugar: v === null || v === k ? 1 : 2, tomadas: 12 - [...j.casas].filter((x) => donoDe(x) === 1 - k).length }))
    gente.sort((a, b) => a.lugar - b.lugar)
    if (v === null) base.empate = true
  } else {
    // a duel: the rounds each won; in the dance, its points and who the crowd liked
    const placar = j.resultado?.placar
    const conta = placar ? placar.map((p) => p.pontos) : j.pontos
    const empate = conta[0] === conta[1]
    gente = j.lutadores.map((login, i) => ({ login, lugar: empate || conta[i] > conta[1 - i] ? 1 : 2, ...(placar ? { pontos: placar[i].pontos, votos: j.resultado.votos?.[i] ?? 0 } : { rodadas: conta[i] }) }))
    gente.sort((a, b) => a.lugar - b.lugar)
    if (empate) base.empate = true
  }
  return gente.length > 1 ? { ...base, gente } : null
}

const emBase64 = (blob) =>
  new Promise((ok, no) => {
    const l = new FileReader()
    l.onload = () => ok(l.result.slice(l.result.indexOf(",") + 1))
    l.onerror = no
    l.readAsDataURL(blob)
  })

/**
 * `mudou(j)` at each state; `foto(blob)` the picture of the game on now; `apagar(id, sim)` from the dock. `estado` is the
 * last one kept, for the dock: { id, jogo, campeao, foto, apagado, erro }. Trouble here never stops a game.
 */
export function criarRegistro({ api, chave, aoMudar = () => {} }) {
  let visto = ""
  let guardando = Promise.resolve(false)
  const estado = { atual: null }
  async function mandar(caminho, corpo) {
    for (let i = 0; i < 4; i++) {
      try {
        const r = await fetch(api + caminho, { method: "POST", headers: { "content-type": "application/json", "x-chave": chave }, body: JSON.stringify(corpo) })
        if (r.ok) return await r.json()
        if (r.status < 500 && r.status !== 429) break // (it won't be better the next time)
      } catch {}
      await new Promise((ok) => setTimeout(ok, 1500 * 2 ** i))
    }
    console.warn("Jogos: não registrou", caminho)
    return null
  }
  const por = (mais) => {
    estado.atual = { ...estado.atual, ...mais }
    aoMudar(estado)
  }
  return {
    estado,
    mudou(j) {
      const r = resultado(j)
      if (!r || !api) return
      const agora = JSON.stringify(r)
      if (agora === visto) return
      visto = agora
      const mesmo = estado.atual?.id === r.id ? estado.atual : { foto: false, apagado: false }
      por({ ...mesmo, id: r.id, jogo: r.jogo, campeao: r.empate || r.gente[0].lugar !== 1 ? null : r.gente[0].login, ninguem: r.gente[0].lugar !== 1, salvo: false, erro: false })
      guardando = mandar("/jogo", { jogo: r }).then((ok) => (estado.atual?.id === r.id && por({ salvo: Boolean(ok), erro: !ok }), Boolean(ok)))
    },
    /** Waits for the record to be in, then puts the picture with it. */
    async foto(id, blob) {
      if (!api || !blob || !(await guardando)) return
      const r = await mandar("/jogo/foto", { id, foto: await emBase64(blob) })
      if (estado.atual?.id === id) por({ foto: Boolean(r), semFoto: !r })
    },
    async apagar(id, sim) {
      if (estado.atual?.id !== id) return
      const r = await mandar("/jogo/apagar", { id, apagado: sim })
      if (r && estado.atual?.id === id) por({ apagado: r.apagado })
    },
  }
}
