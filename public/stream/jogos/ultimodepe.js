// "Último de Pé" on the live (Luan, 2027-01-01): three trials in a row, each in its own set, and whoever is standing at the
// end wins. Everybody on the page plays, in numbered blue tracksuits (ultimodepe/roupa.js); whoever falls goes to watch
// with the crowd.
//
//   batatinha.js  a giant tin cat sings, and looks         campo.py
//   biscoito.js   a shape out of a brittle biscuit         cozinha.py
//   vidro.js      two panes a row, one of them false       ponte.py
//
// The phones and the room decide (infra/sala/ultimodepe.mjs); this shows it, and asks for the next step when it has. A
// trial is { set, lugares, entrar(r, a), pessoa(r, a), fases, balanco, passo, estado … }; what they share is `R`.
import { sorte, um } from "./cena3d.js"
import { criarEtiquetas, criarPlateia } from "./plateia.js"
import { criarPodio } from "./podio.js"
import { criarConvite, criarGrito, el, mostrar } from "./tela.js"
import { chaoPrimeiro } from "./ultimodepe/alcapao.js"
import { CHAMADA, CONVITE, criarBatatinha, MEIO } from "./ultimodepe/batatinha.js"
import { criarBiscoito } from "./ultimodepe/biscoito.js"
import { criarNumeros, num } from "./ultimodepe/numero.js"
import { vestirAgasalho } from "./ultimodepe/roupa.js"
import { sonsDoCampo } from "./ultimodepe/som.js"
import { criarVidro } from "./ultimodepe/vidro.js"

export const ESCALA = 1.65
const CHEGANDO = 550 // what a phone said on the last instant is still on its way
// TODO(Luan): rascunho
const NOME = "Último de Pé"

export async function montar({ c, som, hud, sala, foto }) {
  const { THREE } = c
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  c.vestir(vestirAgasalho)
  const [campo, cozinha, ponte, sons] = await Promise.all([c.cenario("campo"), c.cenario("cozinha"), c.cenario("ponte"), som ? sonsDoCampo(som) : null])
  for (const s of [campo, cozinha]) chaoPrimeiro(s.grupo)
  for (const m of [...campo.mats.values(), ...ponte.mats.values(), ...cozinha.mats.values()]) m.side = THREE.DoubleSide

  const numeros = criarNumeros(c)
  /** login → { p (the room's), i, saiu, a }, and what the trial on now keeps in it. `saiu`: gone from the set already. */
  const corrida = new Map()
  let jogo = null
  let atual = null
  const esta = (r) => !r.saiu && (r.p.fora === null || r.p.fora.prova === jogo?.prova)
  const plateia = criarPlateia({
    c, som, lugares: campo.de("plateia"), max: 24, olhar: V(0, 1, -2),
    aoChegar(a) {
      const r = corrida.get(a.login)
      if (!r || !atual || !esta(r)) return false
      atual.entrar(r, a)
      return true
    },
  })
  const etiquetas = criarEtiquetas({ c, hud })
  const gritar = criarGrito(hud)
  const convidar = criarConvite(hud)
  const ator = (l) => plateia.ator(l)
  const sumidos = new Set()
  const R = {
    c, som, sons, hud, etiquetas, gritar, ator, corrida, plateia, V, num, esta,
    numerar: numeros.numerar,
    jogo: () => jogo,
    seguir: () => sala.acao("comecar"),
    /** Out of sight now; seated with the crowd by the next shot. */
    sumir(r) {
      const a = r.a
      r.saiu = true
      if (!a) return
      a.antes = null
      a.solto = false
      a.boneco.alcancar({ peso: { L: 0, R: 0 } })
      a.boneco.curvar(0)
      a.raiz.visible = false
      etiquetas.por(a, null)
      sumidos.add(a)
    },
    /** Down the trapdoor. */
    async eliminar(r, alcapoes, ritmo = 1) {
      const a = r.a
      r.saiu = true
      if (!a) return
      a.onde = "caindo"
      a.antes = null
      a.boneco.alcancar({ peso: { L: 0, R: 0 } })
      a.boneco.curvar(0)
      etiquetas.por(a, `${num(r.p.numero)} ${r.p.login}`, { classe: "caiu", seg: 1.6 * ritmo + 0.5 })
      await alcapoes.engolir(a, { ritmo, som: sons, poeira: (p) => atual.areia?.(p, 12) })
      R.sumir(r)
    },
  }
  function sentarSumidos() {
    for (const a of sumidos) {
      if (!a.lugar) continue
      plateia.emCasa(a)
      a.raiz.visible = true
      a.cara("triste").tocar("em_pe", { de: sorte(0, 2) })
      a.vida = c.relogio.t + sorte(2, 5)
    }
    sumidos.clear()
  }

  // ---------- the trials, one on show at a time ----------
  const provas = { batatinha: criarBatatinha(R, campo), biscoito: criarBiscoito(R, cozinha), vidro: criarVidro(R, ponte) }
  for (const p of Object.values(provas)) p.chaos = p.sombras.map((s) => Object.assign(c.sombras({ luz: [-5, 9, 5], alcance: 11, ...s }), { renderOrder: -7 }))
  const sol = c.cena.userData.sol
  const noite = Object.fromEntries(Object.entries(provas).map(([n, p]) => [n, p.fundo ? new THREE.Color(p.fundo) : null]))
  function ver(p, sim) {
    p.set.grupo.visible = sim
    for (const o of [...(p.objetos ?? []), ...p.chaos]) o.visible = sim
  }
  function trocar(nome) {
    const p = provas[nome]
    if (p === atual) return false
    atual?.limpar()
    atual?.sair?.()
    for (const o of Object.values(provas)) ver(o, o === p)
    atual = p
    c.cena.background = noite[nome]
    const em = p.solEm ?? V(0, 0, 0)
    sol.target.position.copy(em)
    sol.position.copy(em).add(V(...p.sol))
    plateia.mudarLugares(p.lugares)
    for (const a of plateia.atores()) if (a.onde === "casa") a.olha(p.olhar)
    return true
  }
  /** Everyone where this trial has them. */
  function colocar(j) {
    sentarSumidos()
    atual.montar(j)
    for (const r of corrida.values()) {
      const a = r.a
      if (!a) continue
      etiquetas.por(a, null)
      if (esta(r)) atual.entrar(r, a)
      else if (a.onde !== "casa") plateia.emCasa(a), a.olha(atual.olhar)
    }
  }

  // ---------- the page's pieces ----------
  const estado = el("div", "t-estado")
  const cortina = el("div", "u-cortina")
  const regra = el("div", "u-regra cortado")
  const placar = el("div", "u-placar")
  hud.append(estado, regra, placar, cortina)
  function porEstado(j) {
    const i = j.provas.indexOf(j.prova) + 1
    estado.replaceChildren(
      ...[["", "Prova", `${i}/${j.provas.length}`], ...atual.estado(j)].map(([classe, texto, n]) => {
        const p = el("p", `cortado ${classe}`, texto)
        p.append(el("b", "", String(n)))
        return p
      }),
    )
  }
  async function fechar(...linhas) {
    cortina.replaceChildren(...linhas)
    mostrar(cortina, true)
    sons?.cartela()
    await c.espera(0.5)
  }
  const abrir = () => mostrar(cortina, false)
  function limpar() {
    for (const e of [estado, regra, placar, cortina]) mostrar(e, false)
    convidar(null)
    gritar("")
  }

  // ---------- who plays ----------
  function porCorrida(j) {
    const quer = new Map(j.corrida.map((p, i) => [p.login, { p, i }]))
    const mexeu = quer.size !== corrida.size || [...quer].some(([l, q]) => corrida.get(l)?.i !== q.i)
    for (const [l, r] of [...corrida])
      if (!quer.has(l)) {
        corrida.delete(l)
        atual?.largar(r)
        const a = r.a
        if (a) (a.antes = null), a.boneco.alcancar({ peso: { L: 0, R: 0 } }), a.boneco.curvar(0), etiquetas.por(a, null), (a.raiz.visible = true), plateia.casa(a)
      }
    const caindo = ["tiros", "quebras", "pulo"].includes(j.fase)
    for (const [l, { p, i }] of quer) {
      const r = corrida.get(l)
      if (r) Object.assign(r, { p, i })
      else corrida.set(l, { p, i, saiu: p.fora !== null && !(caindo && p.fora.prova === j.prova), get a() { return ator(l) } })
    }
    plateia.gente(sala.estado.gente, [...corrida.keys()])
    return mexeu
  }
  function porPessoas(j, mexeu) {
    if (!atual || j.fase === "fim" || (j.prova && j.prova !== atual.nome) || j.fase === "prova") return
    for (const r of corrida.values()) {
      const a = r.a
      if (!a) continue
      // the stream put them back on their feet
      if (r.saiu && r.p.fora === null && !(j.fase === "balanco" && j.voltaram.includes(r.p.login))) (r.saiu = false), sumidos.delete(a), (a.onde = "casa"), (a.raiz.visible = true)
      if (!esta(r)) continue
      if (a.onde === "casa") atual.entrar(r, a)
      atual.pessoa(r, a)
    }
    atual.mudou?.(mexeu, j)
  }

  const degraus = campo.de("degrau").sort((a, b) => a.lugar - b.lugar)
  const podio = criarPodio({ c, som, plateia, etiquetas, gritar, ator, grupo: campo.soltos.podio_campo, degraus, x: MEIO, z: -0.1, poeira: (p) => provas.batatinha.areia(p, 5) })

  const COMUNS = {
    chamada(j) {
      trocar("batatinha")
      podio.recolher()
      colocar(j)
      sons?.valsa()
      plateia.humor("espera")
      convidar(NOME)
      c.desliza(...CHAMADA, 1.1)
    },
    async prova(j) {
      const i = j.provas.indexOf(j.prova) + 1
      const p = provas[j.prova]
      som?.pararLaco(0.3)
      await fechar(el("p", "n", `Prova ${i}`), el("h2", "", p.titulo))
      trocar(j.prova)
      podio.recolher()
      colocar(j)
      plateia.humor("atenta")
      porEstado(j)
      await c.espera(1.5)
      p.apresentar()
      abrir()
      regra.textContent = p.regra
      mostrar(regra, true)
      await c.espera(5)
      mostrar(regra, false)
      R.seguir()
    },
    async balanco(j) {
      som?.pararLaco(0.4)
      const vivos = j.corrida.filter((p) => p.fora === null && !j.voltaram.includes(p.login))
      const voltam = j.voltaram.map((l) => corrida.get(l)).filter(Boolean)
      for (const r of voltam) sumidos.delete(r.a)
      const contar = atual.balanco(j, [])
      await c.espera(0.4)
      const n = el("b", "", String(j.corrida.length))
      placar.replaceChildren(n, el("span", "", "de pé"))
      mostrar(placar, true)
      await contar
      // from how many there were to how many are left
      const de = Math.min(j.corrida.length, vivos.length + 6)
      for (let k = de; k >= vivos.length; k--) {
        n.textContent = String(k)
        sons?.tique()
        await c.espera(0.11)
      }
      plateia.humor("festa", 0.3)
      await c.espera(0.9)
      if (voltam.length) {
        gritar(voltam.length > 1 ? "Repescagem!" : `${voltam[0].p.login} voltou!`, "ganhou", 1900)
        for (const r of voltam) {
          r.saiu = false
          if (r.a) r.a.onde = "volta"
        }
        await atual.balanco(j, voltam)
        for (const r of voltam) r.a && etiquetas.por(r.a, `${r.p.login} voltou`, { classe: "atravessou" })
        n.textContent = String(vivos.length + voltam.length)
        som?.aplauso(2, 0.7)
      }
      await c.espera(1.7)
      mostrar(placar, false)
      R.seguir()
    },
    async fim(j) {
      som?.pararLaco(0.3)
      const logins = [...j.podio, ...j.resto]
      if (atual && atual.nome !== "batatinha") {
        await c.espera(0.2)
        await fechar(el("h2", "", NOME))
      }
      trocar("batatinha")
      sentarSumidos()
      provas.batatinha.desvirar()
      for (const r of corrida.values()) r.saiu = true
      for (const a of plateia.atores()) {
        a.solto = false
        a.antes = null
        a.raiz.visible = true
        etiquetas.por(a, null)
        if (a.onde !== "casa") plateia.emCasa(a)
      }
      // she sits behind whoever is left
      provas.batatinha.posar(MEIO + 0.1, -3.1)
      c.corte(...podio.quadro(Math.min(18, logins.length)))
      for (let t = 0; t < 40 && !logins.slice(0, 3).every(ator); t++) await c.espera(0.1)
      await c.espera(0.5)
      abrir()
      sons?.valsa()
      plateia.humor("festa", 0.3)
      if (!j.podio.length) return ninguem(j)
      const tres = logins.slice(0, 3)
      const outros = logins.slice(3, 21)
      await podio.montar(tres, outros)
      await podio.subir(tres)
      som?.fanfarra()
      som?.delirio(8)
      gritar(j.podio.length > 1 ? `${j.podio.length} ficaram de pé!` : `${j.podio[0]} é o último de pé!`, "ganhou", 4200)
      for (let k = 0; k < 3; k++) {
        c.confete({ x: MEIO, y: 4.6, z: 0.8, w: 7, d: 2.5, n: 110 })
        await c.espera(1.1)
      }
      await podio.retratar(tres, outros, foto)
      for (let k = 0; k < 6; k++) {
        await c.espera(sorte(1, 1.8))
        c.confete({ x: MEIO, y: 4.6, z: 0.8, w: 7, d: 2.5, n: 40 })
      }
    },
  }
  /** Nobody is left: her, pleased, and everyone at her feet; whoever lasted longest is said. */
  async function ninguem(j) {
    provas.batatinha.encarar()
    c.corte([MEIO, 3.3, 3.4], [MEIO, 3.5, -3], 34)
    c.desliza([MEIO, 3.3, 2.2], [MEIO, 3.6, -3], 34, 2.6, "linear")
    sons?.vira()
    gritar("Ninguém ficou de pé", "virou", 2600)
    som?.susto(0.8)
    const longe = j.resto.slice(0, 15)
    longe.forEach((l, i) => {
      const a = ator(l)
      if (!a) return
      a.onde = "podio"
      // rows of five, each one's people in the gaps of the row before
      const fila = Math.floor(i / 5)
      const n = Math.min(5, longe.length - fila * 5)
      const dx = ((i % 5) - (n - 1) / 2) * 0.86 + (fila % 2 && n === 5 ? 0.43 : 0)
      plateia.pular(a, V(MEIO + dx, 0, 1.2 - fila * 0.9), { giro: -dx * 0.07, atraso: i * 0.05, cara: "triste" }).then((ok) => ok && a.tocar(um(["inconformado", "emburrado", "reclamar"]), { exp: "triste", de: sorte(0, 1) }))
      etiquetas.por(a, l, { classe: "miuda" })
    })
    await c.espera(2.7)
    c.desliza([MEIO, 2.3, 9.6], [MEIO, 1.95, 0], 28, 1.2)
    if (longe[0]) gritar(`${longe[0]} foi mais longe`, "ganhou", 3600)
    await c.espera(3.7)
    gritar("Olha a foto!", "ganhou", 1500)
    await c.espera(1.4)
    await foto?.({ gente: longe.map((login, i) => ({ a: ator(login), login, lugar: null, embaixo: i < 7 })).filter((x) => x.a), pose: false })
  }

  c.aCada((dt, t) => atual?.passo(dt, t))
  trocar("batatinha")
  let fecho = 0
  let visto = ""
  return {
    mudou(j) {
      if (jogo?.id !== j.id) {
        for (const r of corrida.values()) atual?.largar(r)
        corrida.clear()
        sentarSumidos()
      }
      jogo = j
      const agora = `${j.id}:${j.rodada}:${j.prova}:${j.fase}`
      const outra = agora !== visto
      const mexeu = porCorrida(j)
      if (outra) {
        visto = agora
        c.fase()
        c.segue(null)
        clearTimeout(fecho)
        limpar()
        // a page that opens in the middle of it goes straight to the set
        if (j.prova && !["prova", "fim"].includes(j.fase) && atual.nome !== j.prova) trocar(j.prova), colocar(j)
        if (!["balanco", "prova", "fim"].includes(j.fase)) sentarSumidos()
        // by the clock; then what the last finger said has time to come
        if (["anda", "parada", "recorta", "decora", "vez"].includes(j.fase)) fecho = setTimeout(() => sala.acao("fechar"), Math.max(0, j.fecha - performance.now()) + (["anda", "decora"].includes(j.fase) ? 0 : CHEGANDO))
      }
      porPessoas(j, mexeu)
      if (atual.fases[j.fase]) {
        porEstado(j)
        mostrar(estado, true)
      }
      if (outra) (COMUNS[j.fase] ?? atual.fases[j.fase])?.(j)
    },
    recado(m) {
      if (m.t === "passo" && jogo && atual?.nome === jogo.prova) atual.recado(m)
    },
    gente: (l) => plateia.gente(l, [...corrida.keys()]),
    lobby: () => (jogo?.fase === "chamada" ? CHAMADA : CONVITE),
    soConta: true,
    vazio() {
      visto = ""
      jogo = null
      c.fase()
      c.segue(null)
      clearTimeout(fecho)
      limpar()
      for (const r of corrida.values()) {
        const a = r.a
        if (a) (a.antes = null), a.boneco.alcancar({ peso: { L: 0, R: 0 } }), a.boneco.curvar(0), etiquetas.por(a, null)
      }
      trocar("batatinha")
      podio.recolher()
      atual.limpar()
      sentarSumidos()
      for (const a of plateia.atores()) if (a.onde !== "casa") (a.raiz.visible = true), plateia.casa(a)
      corrida.clear()
      plateia.humor("espera")
      convidar("Entra pra jogar")
      c.corte(...CONVITE)
      sons?.valsa()
    },
    descartar() {
      clearTimeout(fecho)
      sons?.calar()
      som?.pararLaco()
      numeros.descartar()
      hud.replaceChildren()
    },
  }
}
