// Draughts on the live (Lufe's idea; Luan, 2027-01-01: "uma damas só nossa… muito parecido com a cena do xadrez"): the
// chess's square (xadrez/cenario.js, clima.js) with the two called at its table, playing with bottle caps by their own
// hands (xadrez/jogador.js), and the room standing round them, each on the side of who they root for. The board's also
// flat in a corner of the picture, as the table is seen from the front, so nobody loses the game to a camera.
//
// The room plays in real time (infra/sala/damas.mjs) and this follows it: a move that comes while a hand is still at
// the one before finishes that one at once.
import { criarDesenho } from "../torcedor3d/personagem.js"
import { LUZ, montarPraca, sombra } from "../xadrez/cenario.js"
import { criarClima } from "../xadrez/clima.js"
import { criarJogador } from "../xadrez/jogador.js"
import { limitar, sorte, um } from "./cena3d.js"
import { criarDiretor } from "./damas/diretor.js"
import { CORES } from "./damas/marcas.js"
import { montarDamas } from "./damas/pecas.js"
import { criarPlano } from "./damas/plano.js"
import { donoDe, INICIO } from "./damas/regras.js"
import { sonsDaPraca } from "./damas/som.js"
import { criarConvite, criarGrito, el, mostrar } from "./tela.js"

export const ESCALA = 1.55
export const CONTORNO = 0 // the lines come with the square's own drawing (criarDesenho)
const SENTADOS = 1.72 / ESCALA // the two at the table, before evening out their builds
const OMBRO = 0.355 // from the hips to the shoulders, in metres, as the chess's
const RODA = 0.84
const POUCO = 20e3
const COMO = { pecas: "Tomou todas as peças", preso: "Deixou sem jogada", tempo: "O tempo acabou", desistiu: "O outro desistiu", repetiu: "Três vezes a mesma posição", lances: "Ninguém mais avança" }
const suave = (k) => k * k * k * (k * (k * 6 - 15) + 10)

export async function montar({ c, som, hud, sala, atraso, foto }) {
  const { THREE } = c
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
  c.camera.near = 0.12
  const desenho = criarDesenho(null, { hdr: true, sobre: c.render })
  const clima = criarClima(desenho, 1920, 1080)
  const praca = await montarPraca()
  LUZ.uNoite.value = 0
  c.cena.add(praca.grupo)
  const marcaMesa = praca.marcas.find((m) => m.tipo === "mesa")
  const cadeiras = praca.marcas.filter((m) => m.tipo === "jogador").sort((a, b) => a.x - b.x)
  const pecas = await montarDamas(marcaMesa)
  c.cena.add(pecas.grupo)
  const mesa = { y: marcaMesa.y - 0.004, x: marcaMesa.meia_x, z: marcaMesa.meia_z, grosso: marcaMesa.espessura }
  const sons = som ? sonsDaPraca(som) : null

  // ---------- the page ----------
  const convidar = criarConvite(hud)
  const gritar = criarGrito(hud)
  const placas = [0, 1].map((k) => {
    const e = el("div", `dm-placa cortado lado${k}`)
    e.style.setProperty("--cor", CORES[k].nome)
    const p = { e, tampa: el("i", "t"), nome: el("span", "n"), tomou: el("span", "q"), tempo: el("b", "r") }
    e.append(p.tampa, p.nome, p.tomou, p.tempo)
    return p
  })
  const rodape = el("div", "dm-rodape")
  rodape.append(...placas.map((p) => p.e))
  const lateral = el("div", "dm-lado")
  const plano = criarPlano()
  const torcida = el("div", "dm-torcida cortado")
  const votos = [0, 1].map((k) => Object.assign(el("b", "", "0"), { style: `color:${CORES[k].nome}` }))
  torcida.append(votos[0], el("span", "", "Torcida"), votos[1])
  lateral.append(plano.e, torcida)
  const final = el("div", "dm-final cortado")
  hud.append(rodape, lateral, final)
  const relogioDe = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000))
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
  }
  const resta = (j, k) => (j.fase === "vez" && j.vez === k && j.fecha ? Math.min(j.bancos[k], j.fecha - performance.now()) : j.bancos[k])

  // ---------- the crowd ----------
  const lugares = praca.marcas.filter((m) => m.tipo === "plateia").sort((a, b) => a.fila - b.fila || Math.abs(a.x) - Math.abs(b.x))
  const ocupado = new Map() // login → their place
  let nomes = []
  let animo = "espera" // espera, tensao
  const centro = V(0, 0.75, 0)
  function animar(a) {
    a.tocar(um(animo === "tensao" ? ["em_pe", "trocar_peso", "em_pe", "conversar"] : ["em_pe", "trocar_peso", "conversar", "palmas"]), { vel: sorte(0.8, 1.05), transicao: 0.45, exp: um(["sorriso", "neutro", "confiante"]) })
    a.vida = c.relogio.t + sorte(4, 10)
  }
  /** Something good for side `k` (null: for everyone): who roots for them cheers, who roots against winces, each in their own time. */
  function reagir(k, forca = 1) {
    for (const l of ocupado.keys()) {
      const a = c.gente.get(l)?.ator
      if (!a?.lugar || a.anda) continue
      const lado = jogo?.torcida?.[l]
      const contra = k !== null && lado === 1 - k
      if (Math.random() > (lado === undefined && k !== null ? 0.45 : 0.9) * forca) continue
      c.espera(sorte(0, 0.6), { fica: true }).then(() => {
        if (!a.lugar || a.anda) return
        if (contra) a.tocar(um(["triste", "emburrado", "nao"]), { transicao: 0.25, exp: um(["triste", "surpresa"]) })
        else a.tocar(um(forca > 0.8 ? ["vibrar", "alegria", "pular_de_alegria", "acenar_alto"] : ["palmas", "palmas", "vibrar"]), { vel: sorte(0.9, 1.15), transicao: 0.2, exp: um(["grito", "riso", "sorriso"]) })
        a.vida = c.relogio.t + sorte(1.8, 3.4)
      })
    }
  }
  c.aCada((_, t) => {
    for (const l of ocupado.keys()) {
      const a = c.gente.get(l)?.ator
      if (!a?.lugar) continue
      a.sombra?.position.set(a.pos.x, 0.004, a.pos.z)
      if (!a.anda && t > a.vida) animar(a)
    }
  })
  const livre = (lado) => {
    const usados = [...ocupado.values()]
    const l = lugares.filter((x) => !usados.includes(x))
    return lado === undefined ? l[0] : l.find((x) => (lado ? x.x > 0.1 : x.x < -0.1))
  }
  const pontoDe = (L) => {
    const j = Math.sin(L.x * 91.7 + L.z * 37.1)
    return { x: L.x * RODA + j * 0.06, z: L.z * RODA + Math.cos(L.x * 53) * 0.07, giro: L.giro + j * 0.12 }
  }
  async function chegar(login) {
    const L = livre(jogo?.torcida?.[login]) ?? livre()
    if (!L) return
    ocupado.set(login, L)
    const a = await c.pessoa(login)
    if (!a || !ocupado.has(login)) return void ocupado.delete(login)
    a.lugar = ocupado.get(login)
    const p = pontoDe(a.lugar)
    a.pos.set(p.x, 0, p.z)
    a.giro = p.giro
    a.sombra = sombra(0.24, 1.5, 0.4)
    c.cena.add(a.sombra)
    a.olha(centro)
    a.raiz.visible = true
    animar(a)
  }
  function despedir(l) {
    c.gente.get(l)?.ator?.sombra?.removeFromParent()
    ocupado.delete(l)
    c.sair(l)
  }
  function gente(lista) {
    const quer = new Set(lista.filter((l) => !nomes.includes(l)))
    for (const l of [...ocupado.keys()]) if (!quer.has(l)) despedir(l)
    for (const l of quer) if (!ocupado.has(l)) chegar(l)
  }
  /** Over to the side of who they root for, behind everyone. */
  function torcer(torcidas) {
    for (const [l, lado] of Object.entries(torcidas)) {
      const a = c.gente.get(l)?.ator
      const L = ocupado.get(l)
      if (!a?.lugar || a.anda || (lado ? L.x > 0.1 : L.x < -0.1)) continue
      const novo = livre(lado)
      if (!novo) continue
      ocupado.set(l, novo)
      a.lugar = novo
      a.anda = true
      const de = a.pos.clone()
      const p = pontoDe(novo)
      const ang = (x, z) => Math.atan2(x, -z)
      const [g0, g1] = [ang(de.x, de.z), ang(p.x, p.z)]
      const [r0, r1] = [Math.hypot(de.x, de.z), Math.hypot(p.x, p.z)]
      const fora = 2.5 // past the second row
      const em = (k) => {
        // out, round and in
        const q = limitar((k - 0.2) / 0.6)
        const g = g0 + (g1 - g0) * q
        const r = k < 0.2 ? r0 + (fora - r0) * (k / 0.2) : k > 0.8 ? fora + (r1 - fora) * ((k - 0.8) / 0.2) : fora
        return [Math.sin(g) * r, -Math.cos(g) * r]
      }
      const comp = Math.abs(fora - r0) + Math.abs(g1 - g0) * fora + Math.abs(fora - r1)
      a.olha(null)
      a.tocar("andar", { vel: 1.15, transicao: 0.25, exp: "sorriso" })
      c.anima(comp / 1.15, (k) => {
        const [x, z] = em(k)
        const [x2, z2] = em(Math.min(1, k + 0.02))
        a.pos.set(x, 0, z)
        const para = k > 0.97 ? p.giro : Math.atan2(x2 - x, z2 - z)
        a.giro += Math.atan2(Math.sin(para - a.giro), Math.cos(para - a.giro)) * 0.14
      }, { suave: "linear", fica: true }).then(() => {
        a.anda = false
        a.pos.set(p.x, 0, p.z)
        a.olha(centro)
        c.anima(0.4, (k) => (a.giro += Math.atan2(Math.sin(p.giro - a.giro), Math.cos(p.giro - a.giro)) * k), { fica: true })
        animar(a)
      })
    }
  }

  // ---------- the two ----------
  const dupla = [null, null] // { j (their hand), a }
  async function sentar(k, login) {
    const a = await c.pessoa(login)
    if (!a || nomes[k] !== login) return
    const b = a.boneco
    b.acao("sentado_quieto", { transicao: 0 })
    b.atualizar(0)
    a.raiz.scale.setScalar(SENTADOS)
    a.raiz.updateMatrixWorld(true)
    const y = (n) => a.raiz.getObjectByName(n).getWorldPosition(V()).y
    a.raiz.scale.setScalar(SENTADOS * limitar(OMBRO / (y("J_Bip_R_UpperArm") - y("J_Bip_C_Hips")), 0.97, 1.14))
    const s = k ? 1 : -1
    const j = criarJogador({ b, assento: cadeiras[k].assento, s, pecas, mesa, aoPousar: (tomou) => sons?.peca(tomou), aoBater: () => sons?.relogio() })
    a.lugar = null
    a.pos.set(a.raiz.position.x, 0, 0)
    a.atualizar = (dt) => dt && j.atualizar(dt)
    j.atualizar(0.016)
    const cab = V()
    Object.defineProperty(a, "altura", { get: () => (j.cabeca(cab)?.y ?? 1) + 0.3, set() {} })
    a.raiz.visible = true
    dupla[k] = { j, a }
    if (dupla[0] && dupla[1]) {
      dupla[0].j.outro = dupla[1].j
      dupla[1].j.outro = dupla[0].j
    }
    deQuem()
  }
  function escalar(quem) {
    if (nomes.join("|") === quem.join("|")) return
    const antes = nomes
    nomes = [...quem]
    for (const l of new Set([...antes, ...quem])) if (antes.indexOf(l) !== quem.indexOf(l)) despedir(l)
    for (const k of [0, 1])
      if (antes[k] !== quem[k]) {
        dupla[k] = null
        if (dupla[1 - k]) dupla[1 - k].j.outro = null
      }
    gente(sala.estado.gente)
    return Promise.all(quem.map((l, k) => (dupla[k] ? null : sentar(k, l))))
  }
  const deQuem = () => dupla.forEach((d, k) => d?.j.vez(jogo?.fase === "vez" && jogo.vez === k))
  const ocupadas = () => dupla.some((d) => d?.j.ocupado)

  // ---------- the cameras (the chess's, its faces closer) ----------
  const y = marcaMesa.y
  const PLANOS = {
    cima: () => ({ de: V(0.07, 1.62, 0.92), para: V(0.05, y - 0.015, 0.02), fov: 30, abre: 0 }),
    mesa: () => ({ de: V(0.27, 1.3, 1.5), para: V(0.08, y + 0.15, -0.02), fov: 36, abre: 0.4, anda: V(-0.36, 0.04, 0.04) }),
    praca: () => ({ de: V(0.3, 1.5, 3.0), para: V(0, 0.86, -0.2), fov: 31, abre: 0.12, anda: V(-0.5, 0.03, -0.35) }),
    rosto: () => {
      const s = jogo?.vez ? 1 : -1
      return { de: V(-s * 0.3, 1.0, 0.72), para: V(s * 0.5, 1.0, -0.02), fov: 36, abre: 0.9, anda: V(s * 0.14, 0, -0.04), cabeca: s }
    },
  }
  const LARGA = [[0, 1.55, 3.3], [0, 0.95, -0.4], 33]
  let quadro = null // the shot on: { ...PLANOS[x](), t, veio (where it comes from), seg }
  let abre = 0
  const olho = V()
  function ir(nome, seg = 1.4) {
    const { cam } = c
    quadro = { ...PLANOS[nome](), nome, t: 0, seg, veio: seg > 0 && quadro ? { de: cam.olho.clone(), para: cam.alvo.clone(), fov: cam.fov, abre } : null }
    c.segue(filmar)
  }
  function filmar(cam, dt) {
    const q = quadro
    q.t += dt
    const k = Math.min(1, q.t / 14)
    const de = q.de.clone()
    const para = q.para.clone()
    if (q.anda) de.addScaledVector(q.anda, k * (2 - k))
    const dele = q.cabeca && dupla[q.cabeca > 0 ? 1 : 0]?.j.cabeca(olho)
    if (dele) {
      q.segue = q.segue ? q.segue.lerp(olho, 1 - Math.exp(-dt * 2)) : olho.clone()
      para.set(q.segue.x, q.segue.y - 0.02, q.segue.z)
      de.y = Math.max(0.98, q.segue.y - 0.16) + (de.y - q.de.y)
    }
    const p = q.veio ? suave(Math.min(1, q.t / q.seg)) : 1
    cam.olho.copy(q.veio?.de ?? de).lerp(de, p)
    cam.alvo.copy(q.veio?.para ?? para).lerp(para, p)
    cam.fov = (q.veio?.fov ?? q.fov) * (1 - p) + q.fov * p
    abre = (q.veio?.abre ?? q.abre) * (1 - p) + q.abre * p
  }
  const semCamera = () => {
    quadro = null
    abre = 0
    c.segue(null)
  }
  c.pintar((t) => {
    LUZ.uT.value = t
    const foco = quadro?.nome === "praca" || !quadro ? c.camera.position.distanceTo(V(0, 1, -0.3)) : c.camera.position.distanceTo(c.cam.alvo)
    clima.desenhar(c.cena, c.camera, t, { foco, abre })
  })

  // ---------- the game ----------
  const diretor = criarDiretor()
  let jogo = null
  let feito = { id: "", n: 0 }
  let limpando = 0
  let passos = 0
  const montarMesa = (j) => {
    dupla.forEach((d) => d?.j.acabar())
    pecas.montar(j.casas)
    feito = { id: j.id, n: j.n }
  }
  let ultimoLance = 0
  function seguir(j) {
    if (feito.id !== j.id || j.n < feito.n || j.n > feito.n + 1) return montarMesa(j)
    if (j.n === feito.n) return
    feito.n = j.n
    dupla.forEach((d) => d?.j.acabar())
    const l = pecas.pegar(j.ultimo)
    if (!l) return montarMesa(j)
    const mao = dupla[j.ultimo.lado]?.j
    const agora = c.relogio.t
    // as fast as the game is going
    const dur = limitar((agora - ultimoLance) * 0.8, 0.6, 1.4) + 0.35 * (j.ultimo.caminho.length - 2 + Math.max(0, j.ultimo.presas.length - 1)) + (j.ultimo.coroou ? 0.5 : 0)
    ultimoLance = agora
    if (mao) mao.mover(l, dur)
    else l.soltar()
    const { lado, presas, coroou } = j.ultimo
    if (presas.length || coroou)
      c.espera(dur * 0.55, { fica: true }).then(() => {
        const forca = coroou || presas.length > 1 ? 1 : 0.45
        reagir(lado, forca)
        if (coroou) sons?.coroa()
        if (forca === 1) {
          dupla[1 - lado]?.j.sentir("surpresa", 2.5)
          dupla[lado]?.j.sentir("sorriso", 3)
          som?.[presas.length > 2 ? "susto" : "oh"](0.5)
          gritar(coroou ? "Dama!" : `${presas.length} de uma vez!`, "letreiro", 1500)
        }
      })
  }
  function placar(j) {
    const tem = [0, 1].map((k) => [...j.casas].filter((x) => donoDe(x) === k).length)
    placas.forEach((p, k) => {
      p.nome.textContent = j.lutadores[k]
      p.tomou.textContent = j.fase === "chamada" ? "" : `tomou ${12 - tem[1 - k]}`
      p.e.classList.toggle("vez", j.fase === "vez" && j.vez === k)
      p.e.classList.toggle("ganhou", j.fase !== "vez" && j.resultado?.vencedor === k)
      if (j.fase === "chamada") p.tempo.textContent = j.prontos[k] ? "Pronto" : "Chamando…"
    })
    const n = [0, 0]
    for (const k of Object.values(j.torcida ?? {})) n[k]++
    votos.forEach((e, k) => (e.textContent = n[k]))
    mostrar(torcida, n[0] + n[1] > 0)
    plano.por(j)
  }
  let batido = -1
  let pedido = 0
  c.aCada(() => {
    const j = jogo
    if (!j || j.fase === "chamada") return
    const falta = [0, 1].map((k) => resta(j, k))
    placas.forEach((p, k) => {
      const t = relogioDe(falta[k])
      if (p.tempo.textContent !== t) p.tempo.textContent = t
      p.e.classList.toggle("pouco", falta[k] < POUCO)
    })
    pecas.marcar(falta.map((ms, k) => ({ texto: relogioDe(ms), anda: j.fase === "vez" && j.vez === k, pouco: ms < POUCO })))
    if (j.fase !== "vez") return
    const seg = Math.ceil(falta[j.vez] / 1000)
    if (seg !== batido && seg <= 10 && seg > 0) sons?.tempo()
    batido = seg
    const agora = performance.now()
    // out of time; the room has the last word (a move may be on its way), so it's asked again until it agrees
    if (agora > j.fecha + 1100 && agora > pedido) {
      pedido = agora + 1000
      sala.acao("fechar")
    }
    if (!quadro) return
    const foi = diretor.olhar({ n: j.n, tomou: j.ultimo?.presas.length ?? 0, coroou: j.ultimo?.coroou, ocupado: ocupadas(), pouco: Math.min(...falta) < POUCO }, agora)
    if (foi) ir(foi.plano, foi.seg)
  })

  function limpar() {
    clearTimeout(limpando)
    convidar(null)
    gritar("")
    mostrar(final, false)
    mostrar(rodape, false)
    mostrar(lateral, false)
  }
  const osDois = async () => {
    while (!(dupla[0] && dupla[1])) await c.espera(0.15)
  }
  const ganhou = (j) => {
    const v = j.resultado.vencedor
    const titulo = v === null ? "Empate!" : `${j.lutadores[v]} ganhou!`
    final.style.setProperty("--letra", `${Math.min(82, 1480 / titulo.length)}px`) // the longest name in one line
    final.replaceChildren(el("b", "", titulo), el("span", "", COMO[j.resultado.motivo]))
    mostrar(final, true)
    return v
  }
  const FASES = {
    chamada(j) {
      limpar()
      animo = "espera"
      montarMesa(j)
      pecas.marcar([0, 1].map((k) => ({ texto: relogioDe(j.bancos[k]), anda: false })))
      escalar(j.lutadores)
      deQuem()
      convidar("Damas na praça!", "Entra e escolhe pra quem torcer")
      mostrar(rodape, true)
      semCamera()
      // the card's at the left, so the table goes a little to the right
      c.corte([-0.9, 2.1, 4.4], [-0.45, 0.95, -0.4], 32)
      c.desliza([-0.55, 1.5, 3.0], [-0.42, 0.9, -0.2], 31, 5)
      sons?.musica(0.34)
    },
    async vez(j) {
      limpar()
      animo = "tensao"
      escalar(j.lutadores)
      deQuem()
      mostrar(rodape, true)
      mostrar(lateral, true)
      diretor.abrir(j, performance.now())
      quadro = null
      ir("praca", 0)
      if (j.n === 0) gritar(`${j.lutadores[j.vez]} começa!`, "letreiro", 2600)
      sons?.musica(0.26)
    },
    async revelada(j) {
      escalar(j.lutadores)
      deQuem()
      limpar()
      mostrar(rodape, true)
      mostrar(lateral, true)
      const vez = ++passos
      if (quadro?.nome !== "mesa") ir("mesa", quadro ? 0.8 : 0)
      await osDois()
      // the last move's hand gets there first
      while (ocupadas()) await c.espera(0.1)
      await c.espera(0.35)
      if (vez !== passos) return
      const v = ganhou(j)
      som?.abaixa(5, 0.3)
      if (v === null) {
        som?.oh(0.7)
        dupla.forEach((d) => d.j.sentir("surpresa", 3))
        reagir(null, 0.6)
      } else {
        dupla[v].j.festejar(6)
        dupla[1 - v].j.sentir("triste", 9)
        som?.rugido(5, 0.5)
        reagir(v, 1)
      }
      await c.espera(3.2 + atraso)
      sala.acao("mostrar")
    },
    async fim(j) {
      limpar()
      passos++
      escalar(j.lutadores)
      deQuem()
      await osDois()
      const v = ganhou(j)
      mostrar(rodape, true)
      ir("praca", quadro ? 1.8 : 0)
      som?.delirio(8, 0.45)
      for (let i = 0; i < 3; i++) {
        c.espera(0.3 + i * 2).then(() => {
          reagir(v, 1)
          if (v !== null) dupla[v].j.festejar(3)
          else dupla.forEach((d) => d.j.festejar(3))
          c.confete({ x: 0, y: 3, z: -0.1, w: 4, d: 1.6, n: 90, cores: v === null ? CORES.map((x) => x.nome) : [CORES[v].nome, "#f4f5f7", "#85a7ff"] })
        })
      }
      c.espera(3.6).then(() => foto?.({ pose: false, gente: [...dupla.map((d, k) => ({ a: d.a, login: j.lutadores[k], lugar: v === null || v === k ? 1 : 2 })).sort((a, b) => a.lugar - b.lugar), ...[...ocupado.keys()].map((l) => ({ a: c.gente.get(l)?.ator, login: l }))] }))
      limpando = setTimeout(() => sala.acao("encerrar"), 14000)
    },
  }

  let visto = ""
  return {
    mudou(j) {
      jogo = j
      const agora = `${j.id}/${j.fase}/${j.lutadores}`
      if (j.fase !== "chamada") seguir(j)
      placar(j)
      if (agora !== visto) {
        visto = agora
        c.fase()
        FASES[j.fase]?.(j)
      } else deQuem()
      torcer(j.torcida ?? {})
    },
    gente,
    lobby: LARGA,
    vazio() {
      visto = ""
      jogo = null
      passos++
      c.fase()
      limpar()
      animo = "espera"
      escalar([])
      pecas.montar(INICIO)
      feito = { id: "", n: 0 }
      pecas.marcar([{ texto: "" }, { texto: "" }])
      convidar("Entra pra jogar")
      semCamera()
      c.corte(...LARGA)
      sons?.musica(0.3)
    },
    apresentador: () => null,
    descartar() {
      clearTimeout(limpando)
      som?.pararLaco()
      desenho.descartar()
      hud.replaceChildren()
    },
  }
}
