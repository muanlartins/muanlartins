// Someone's character in the spotlight in the Conversa scene (Luan, 2026-12-27: "colocar um personagem em destaque na
// tela… bem alto e grandão", "no canto da minha câmera"): it jumps off the stand onto a small Klein stand with its name,
// at the camera's bottom corner and in front of its frame, turns once all around, does its goal celebration and stays,
// breathing, until its time is up or Luan takes it off. conversa.html holds it; the Sala dock's Destaque tab
// (painel.js) runs it, through the storage OBS's docks and sources share:
//
// - `conversa:destaque` (the dock): { id, valor, nome, dura (ms, 0 until taken off), lado: "direito" | "esquerdo", perto,
//   giro: "leve" | "volta" | "mao", acao: { nome, em }, saindo, em }, or null. Another id is another entrance.
// - `conversa:destaque:giro` (the dock, while he drags): { id, a } the angle, in radians.
// - `conversa:destaque:cena` (here, every second): { id, fase: "vazio" | "carregando" | "entrando" | "aqui" | "saindo" |
//   "erro", acoes: [{ nome, rotulo, principal }], ate, noAr, recentes, em }.
//
// Nothing 3D exists while nobody is in the spotlight: the modules, the model and the WebGL context come with a call and
// the context goes with the character.
import { chaves, GESTOS, gravar, ler, quemE } from "./quem.js"

const CHAO = 880 // the stand's top edge
const BASE = 46 // the small stand's height
const ALTO = 600 // the character's height on screen
const FOLGA = 1.4 // the canvas over that, for jumps and raised arms
const TELA = [Math.round(ALTO * FOLGA * 0.92), Math.round(ALTO * FOLGA)]
const LADOS = { direito: 948, esquerdo: 236 }
const PERTO = 1.18 // up close it's drawn larger still: the head is what shows
const PEQUENO = 0.24 // its size as it leaves the stand
const VALE_MS = 10 * 60000 // a call waits this long for the scene to go on the air

const CSS = `
.destaque { position: absolute; inset: 0; z-index: 10; pointer-events: none; overflow: hidden; clip-path: inset(0 0 200px 0); }
.destaque canvas { position: absolute; left: 0; top: 0; width: ${TELA[0]}px; height: ${TELA[1]}px; transform-origin: 50% 100%; will-change: transform; }
.destaque .sombra { position: absolute; width: 520px; height: 640px; translate: -50% 0; top: ${CHAO - 640}px; opacity: 0; transition: opacity 0.5s var(--ease);
  background: radial-gradient(ellipse 50% 50% at 50% 56%, rgb(0 20 71 / 0.62), rgb(0 20 71 / 0.34) 55%, transparent); }
.destaque .base { position: absolute; top: ${CHAO - BASE}px; height: ${BASE}px; min-width: 250px; max-width: 420px; box-sizing: border-box; padding: 0 30px; translate: -50% 0;
  display: grid; place-items: center; background: var(--paper); color: var(--klein); transform: translateY(${BASE + 6}px); transition: transform 0.35s var(--ease);
  clip-path: polygon(14px 0, 100% 0, 100% 100%, 0 100%, 0 14px); }
.destaque .base b { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 27px; font-weight: 700; letter-spacing: -0.01em; line-height: 1.2; }
.destaque .onda { position: absolute; top: ${CHAO - BASE - 26}px; width: 330px; height: 52px; border: 5px solid var(--klein-claro); border-radius: 50%; translate: -50% 0; opacity: 0; }
.destaque.montado .sombra { opacity: 1; }
.destaque.montado .base { transform: none; }
`
const DE_FRENTE = 0.12
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
const suave = (x) => x * x * (3 - 2 * x)

/**
 * `palco` is the page's stage; `torcida(login)` takes someone off the page's stand and answers where they stood
 * ({ x, y } on the page, or null), `torcida(null)` gives them back; `aoMudar(lado | null)` clears what it stands over.
 */
export function criarDestaque({ palco: raiz, torcida = async () => null, aoMudar = () => {}, api }) {
  document.head.append(Object.assign(document.createElement("style"), { textContent: CSS }))
  const el = document.createElement("div")
  el.className = "destaque"
  raiz.append(el)

  let noAr = !window.obsstudio
  let atual = null // the one on screen
  let erro = null // the id of a call that failed
  const feitos = new Set() // the calls already shown: each comes in once
  let ocupado = false
  let recentes = []
  const pedidoAgora = () => {
    const p = ler(chaves.pedido)
    return p?.id && typeof p.valor === "string" ? p : null
  }

  function contar() {
    const p = pedidoAgora()
    const fase = atual?.fase ?? (p && erro === p.id ? "erro" : p ? "carregando" : "vazio")
    gravar(chaves.cena, { id: atual?.id ?? p?.id ?? null, fase, acoes: atual?.acoes ?? [], ate: atual?.ate ?? 0, noAr, recentes, em: Date.now() })
  }

  async function entrar(pedido) {
    feitos.add(pedido.id)
    const a = (atual = { id: pedido.id, pedido, fase: "carregando", acoes: [], ate: 0, vivo: true, x: LADOS[pedido.lado] ?? LADOS.direito, perto: !!pedido.perto })
    contar()
    const tela = document.createElement("canvas")
    // its spot: x, y are its feet on the page, k its size
    const pos = { x: a.x, y: CHAO + 60, k: PEQUENO }
    const por = () => (tela.style.transform = `translate(${pos.x - TELA[0] / 2}px, ${pos.y + ALTO * 0.029 * pos.k - TELA[1]}px) scale(${pos.k})`)
    const sombra = Object.assign(document.createElement("div"), { className: "sombra" })
    const onda = Object.assign(document.createElement("div"), { className: "onda" })
    const base = Object.assign(document.createElement("div"), { className: "base" })
    const nome = document.createElement("b")
    base.append(nome)
    const alinhar = () => [sombra, onda, base].forEach((e) => (e.style.left = `${a.x}px`))
    alinhar()
    let ator = null
    let quadro = 0
    a.fechar = () => {
      if (!a.vivo) return
      a.vivo = false
      cancelAnimationFrame(quadro)
      ator?.descartar(true)
      el.replaceChildren()
      el.classList.remove("montado")
      aoMudar(null)
      torcida(null)
      if (atual === a) atual = null
    }

    // The GPU took the drawing away (a driver reset): a lost canvas shows as a white box, so it goes at once.
    tela.addEventListener("webglcontextlost", () => {
      if (!a.vivo) return
      console.warn("Conversa: destaque sem WebGL")
      a.fechar()
      contar()
    })
    const quem = await quemE(pedido.valor, { api })
    if (!a.vivo) return
    const { palco, ACOES } = await import("../torcedor3d/personagem.js")
    if (!a.vivo) return
    if (quem) {
      const quadroDe = () => (a.perto ? "inteiro" : "corpo")
      a.quadroDe = quadroDe
      ator = await palco(tela, quem.personagem, { cor: quem.cor, chapeu: quem.chapeu, giro: DE_FRENTE, quadro: quadroDe(), folga: FOLGA, suave: 0.28, tamanho: TELA, fino: 1.5 })
    }
    if (!a.vivo) return ator?.descartar(true)
    if (!ator) {
      erro = pedido.id
      a.fechar()
      return contar()
    }
    nome.textContent = pedido.nome || quem.nome
    // what it does: its own moves, then the gestures everyone has
    const gestos = GESTOS.filter(([g]) => ator.mover(g) > 0)
    ator.mover(null)
    // (the kit gives everyone all of them, about a hundred: the goal's, the basic ones and the gestures come first)
    const primeiras = new Set([quem.reacao, ...Object.keys(ACOES), "passinho"])
    const proprias = ator.acoes.map(({ nome, rotulo }) => ({ nome, rotulo, principal: primeiras.has(nome) }))
    proprias.sort((x, y) => (y.nome === quem.reacao) - (x.nome === quem.reacao))
    a.acoes = [...proprias, ...gestos.map(([nome, rotulo]) => ({ nome, rotulo, principal: true }))]
    let soltarGesto = 0
    const fazer = (n) => {
      clearTimeout(soltarGesto)
      ator.mover(null)
      const propria = ator.acoes.find((x) => x.nome === n)
      if (propria) {
        ator.tocar(n)
        return propria.dur * 1000
      }
      const ms = ator.mover(n, n === "emburrado" ? "triste" : "sorriso") * 1000
      soltarGesto = setTimeout(() => ator.mover(null), ms)
      return ms
    }

    // ---------- how it's turned ----------
    let volta = null // the turn all around: { em, ms, de }
    let desde = performance.now()
    let antes = desde
    const girar = (agora) => {
      const dt = Math.min(0.1, (agora - antes) / 1000)
      antes = agora
      if (volta) {
        const x = Math.min(1, (agora - volta.em) / volta.ms)
        ator.angulo = volta.de + suave(x) * Math.PI * 2
        if (x === 1) {
          volta = null
          desde = agora
        }
        return
      }
      const modo = a.fase === "aqui" ? a.pedido.giro : "frente"
      if (modo === "volta") return void (ator.angulo += dt * 0.8)
      const alvo = modo === "mao" ? (a.angulo ?? ator.angulo) : modo === "leve" ? DE_FRENTE + Math.sin((agora - desde) / 1900) * 0.38 : DE_FRENTE
      // the short way there, so leaving a long spin doesn't unwind it
      let falta = (alvo - ator.angulo) % (Math.PI * 2)
      if (falta > Math.PI) falta -= Math.PI * 2
      if (falta < -Math.PI) falta += Math.PI * 2
      ator.angulo += falta * Math.min(1, dt * (modo === "mao" ? 18 : 5))
    }

    // ---------- where it is ----------
    let salto = null
    /** A jump to { x, y, k }, `alto` px over the straight line; resolves as it lands (or when it's taken away). */
    const saltar = (para, ms, alto) =>
      new Promise((fim) => {
        salto = { de: { ...pos }, para, ms, alto, em: performance.now(), fim }
        ator.mover("pulo_ar", "grito")
      })
    const laco = (agora) => {
      if (!a.vivo) return
      quadro = requestAnimationFrame(laco)
      girar(agora)
      if (salto) {
        const { de, para, ms, alto, em, fim } = salto
        const x = Math.min(1, (agora - em) / ms)
        pos.x = de.x + (para.x - de.x) * x
        pos.y = de.y + (para.y - de.y) * x - alto * 4 * x * (1 - x)
        pos.k = de.k + (para.k - de.k) * suave(Math.min(1, x * 1.25))
        if (x === 1) {
          salto = null
          fim()
        }
      }
      por()
    }
    const pousar = () => {
      ator.mover("pulo_pousa", "sorriso")
      onda.animate([{ opacity: 0.9, scale: 0.35 }, { opacity: 0, scale: 1.5 }], { duration: 620, easing: "cubic-bezier(.2,.7,.2,1)" })
      setTimeout(() => a.vivo && ator.mover(null), 700)
    }
    const lugar = () => ({ x: a.x, y: a.perto ? CHAO + 6 : CHAO - BASE, k: a.perto ? PERTO : 1 })
    a.fazer = fazer
    a.girarTudo = () => (volta = { em: performance.now(), ms: 3000, de: ator.angulo })
    a.mudar = async (p) => {
      const antigo = a.pedido
      a.pedido = p
      if (p.giro !== antigo.giro) desde = performance.now()
      if (p.dura !== antigo.dura) a.ate = p.dura ? Date.now() + p.dura : 0
      if (p.acao && p.acao.em !== antigo.acao?.em && a.fase === "aqui") p.acao.nome === "volta" ? a.girarTudo() : fazer(p.acao.nome)
      if (p.saindo && !antigo.saindo) return a.sair()
      if (a.fase !== "aqui" || (p.lado === antigo.lado && !!p.perto === a.perto)) return
      a.perto = !!p.perto
      a.x = LADOS[p.lado] ?? LADOS.direito
      const mudouDeLado = Math.abs(a.x - pos.x) > 4
      el.classList.remove("montado")
      if (!mudouDeLado) {
        // the same corner, another frame: it ducks behind the stand and comes back up framed anew
        await saltar({ x: pos.x, y: CHAO + ALTO + 60, k: 1 }, 380, 0)
        if (!a.vivo) return
      }
      ator.enquadrar(quadroDaVez())
      alinhar()
      aoMudar(p.lado)
      setTimeout(() => a.vivo && el.classList.add("montado"), 250)
      await saltar(lugar(), mudouDeLado ? 760 : 420, mudouDeLado ? 150 : 40)
      if (a.vivo) pousar()
    }
    const quadroDaVez = a.quadroDe
    a.sair = async (acena = true) => {
      if (a.fase === "saindo") return
      a.fase = "saindo"
      contar()
      volta = null
      if (acena) {
        fazer("acenar")
        await esperar(1700)
        if (!a.vivo) return
      }
      clearTimeout(soltarGesto)
      el.classList.remove("montado")
      await saltar({ x: a.origem?.x ?? a.x, y: CHAO + 60, k: PEQUENO }, 620, 90)
      a.fechar()
    }

    // ---------- the entrance ----------
    a.fase = "entrando"
    contar()
    el.append(sombra, onda, tela, base)
    tela.style.visibility = "hidden"
    a.origem = pedido.valor.startsWith("p:") ? null : await torcida(pedido.valor)
    if (!a.vivo) return
    if (a.origem) Object.assign(pos, { x: a.origem.x, y: a.origem.y })
    por()
    aoMudar(pedido.lado)
    el.classList.add("montado")
    quadro = requestAnimationFrame(laco)
    await esperar(200)
    if (!a.vivo) return
    tela.style.visibility = ""
    await saltar(lugar(), 900, 150)
    if (!a.vivo) return
    pousar()
    await esperar(750)
    if (!a.vivo || a.fase !== "entrando") return
    a.girarTudo()
    await esperar(3100)
    if (!a.vivo || a.fase !== "entrando") return
    a.fase = "aqui"
    a.ate = a.pedido.dura ? Date.now() + a.pedido.dura : 0
    fazer(quem.reacao)
    contar()
    // a side or a frame asked for meanwhile
    const p = pedidoAgora()
    if (p?.id === a.id) a.mudar({ ...p, lado: p.lado, acao: a.pedido.acao })
  }

  /** What's on the screen follows what the dock asks. */
  async function acertar() {
    if (ocupado) return
    ocupado = true
    try {
      for (;;) {
        const p = pedidoAgora()
        if (!noAr) {
          if (!atual) break
          const id = atual.id
          atual.fechar()
          if (p?.id === id) gravar(chaves.pedido, null)
          continue
        }
        if (atual && atual.id !== p?.id) {
          // a new call: the one there hops off at once
          if (atual.fase === "aqui" || atual.fase === "entrando") await atual.sair(false)
          else atual.fechar()
          continue
        }
        if (!atual && p && !feitos.has(p.id) && !p.saindo && Date.now() - p.em < VALE_MS) {
          const id = p.id
          entrar(p).catch((e) => {
            console.warn("Conversa: destaque", e)
            erro = id
            if (atual?.id === id) atual.fechar()
            contar()
          })
        }
        break
      }
    } finally {
      ocupado = false
    }
    contar()
  }

  addEventListener("storage", ({ key }) => {
    if (key === chaves.giro) {
      const g = ler(chaves.giro)
      if (atual && g?.id === atual.id && Number.isFinite(g.a)) atual.angulo = g.a
      return
    }
    if (key !== chaves.pedido) return
    const p = pedidoAgora()
    if (atual?.mudar && p?.id === atual.id) atual.mudar(p)
    else if (atual && (!p || (p.id === atual.id && p.saindo))) atual.fechar()
    acertar()
  })
  setInterval(() => {
    // time's up: it waves and goes
    if (atual?.fase === "aqui" && atual.ate && Date.now() >= atual.ate) atual.sair()
    // gone by itself: the call is over
    const p = pedidoAgora()
    if (!atual && p && erro !== p.id && (p.saindo || feitos.has(p.id))) gravar(chaves.pedido, null)
    if (!atual || atual.id !== p?.id) acertar()
    else contar()
  }, 1000)
  acertar()

  return {
    noAr(sim) {
      noAr = !!sim
      acertar()
    },
    falou(login, nome) {
      recentes = [{ login, nome, em: Date.now() }, ...recentes.filter((r) => r.login !== login)].slice(0, 8)
    },
  }
}
