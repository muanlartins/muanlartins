"use client"

import { useEffect, useRef, useState } from "react"
import { Aviso, Tela, useTeclado, vibrar } from "@/components/site/jogar/tela"
import { Lattice } from "@/components/site/ui"
import { jogar as T } from "@/content/jogar"
import type { Answer, DanceTaps, Duel } from "@/lib/sala"
import { criarMusica } from "@/public/stream/jogos/danca/musica.js"
import { relogioDe } from "@/public/stream/jogos/danca/relogio.js"
import { duracaoDe, JANELA, julgar, musicaDe, nivelDe, notasDe, SOBRA, somar } from "@/public/stream/jogos/danca/notas.js"

/*
 * The dance battle on a dancer's phone: four lanes, the song played here, each tap judged here against the song as this
 * phone's speaker plays it, and sent to the room in batches. The live runs a little behind, so its dancer lands on it.
 */

const CORES = ["#ffd166", "#ff8a7a", "#5fd6ac", "#85a7ff"]
const NAVY = "#001447"
/** On a computer: Q W E R, or D F J K, as rhythm games have it. */
const TECLAS = ["q", "w", "e", "r"]
const TECLAS_2 = ["d", "f", "j", "k"]
/** Seconds a note takes from the top to the line. */
const QUEDA = 1.55
const LOTE = 450

/** One context for the page: it starts silent until a touch (iPhone and Chrome), which "Tô pronto" is. */
let audio: AudioContext | null = null
function abrirAudio() {
  audio ??= new AudioContext({ latencyHint: "interactive" })
  void audio.resume()
  relogioDe(audio)
  return audio
}
const GUARDADO = "jogar:ajuste"
/** How much later than the browser says the sound reaches the player (ms), as they tapped it. */
const lerAjuste = () => {
  try {
    const v = localStorage.getItem(GUARDADO)
    return (Number(v) || 0) / 1000
  } catch {
    return 0
  }
}

/** Before the song: how it's played, the sound turned on, and the headphones' delay set by tapping along. */
export function DancaPronto({ jogo, answer }: { jogo: Duel; answer: (a: Answer) => boolean }) {
  const [ajuste, setAjuste] = useState(false)
  const [tocou, setTocou] = useState(false)
  const pronto = jogo.pronto || tocou
  const teclado = useTeclado()
  if (ajuste) return <Ajuste onDone={() => setAjuste(false)} />
  return (
    <div className="flex w-full flex-1 flex-col justify-center gap-6 py-6 text-center">
      <p className="text-5xl font-medium tracking-[-0.03em]">{T.called}</p>
      <div className="mx-auto grid w-full max-w-[18rem] grid-cols-4 gap-2" aria-hidden="true">
        {CORES.map((c, i) => (
          <div key={c} className="relative h-32 overflow-hidden bg-navy/60">
            <i className="jogar-nota cut-sm absolute inset-x-1 top-0 h-6" style={{ background: c, animationDelay: `${i * 0.35}s` }} />
            <i className="absolute inset-x-0 bottom-9 h-1" style={{ background: c }} />
            {teclado && <kbd className="absolute inset-x-0 bottom-1 font-sans text-[17px] font-semibold uppercase">{TECLAS[i]}</kbd>}
          </div>
        ))}
      </div>
      <p className="mx-auto max-w-[22rem] text-[17px] text-paper/85">{(teclado ? T.howKeys : T.how).danca}</p>
      <p className="mx-auto max-w-[22rem] text-[15px] text-paper/85">{T.dance.muteLive}</p>
      <button
        type="button"
        aria-pressed={pronto}
        onClick={() => {
          abrirAudio()
          if (answer({ pronto: true })) setTocou(true)
          vibrar(40)
        }}
        className={pronto ? "cut bg-ouro px-6 py-5 text-2xl font-medium text-navy" : "cut bg-paper px-6 py-5 text-2xl font-medium text-klein"}
      >
        {pronto ? T.dance.ready : T.dance.iAmReady}
      </button>
      <button
        type="button"
        onClick={() => {
          abrirAudio()
          setAjuste(true)
        }}
        className="min-h-11 text-[15px] text-paper/85 underline decoration-1 underline-offset-4"
      >
        {T.dance.headphones}
      </button>
    </div>
  )
}

/** Eight beats to tap along with: the taps' median is how late the sound comes out. */
function Ajuste({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0)
  const [fim, setFim] = useState<number | "faltou" | null>(null)
  const batidas = useRef<number[]>([])
  const toques = useRef<number[]>([])
  useEffect(() => {
    const ctx = abrirAudio()
    const t0 = ctx.currentTime + 0.6
    batidas.current = Array.from({ length: 12 }, (_, i) => t0 + i * 0.6)
    const osc = batidas.current.map((t, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = i % 4 ? 900 : 1300
      g.gain.setValueAtTime(0.4, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09)
      o.connect(g).connect(ctx.destination)
      o.start(t)
      o.stop(t + 0.1)
      return o
    })
    const acaba = setTimeout(() => {
      const d = toques.current.sort((a, b) => a - b)
      const meio = d.length >= 5 ? Math.round(Math.max(-150, Math.min(600, d[d.length >> 1] * 1000))) : null
      if (meio !== null)
        try {
          localStorage.setItem(GUARDADO, String(meio))
        } catch {}
      setFim(meio ?? "faltou")
    }, 8200)
    return () => {
      clearTimeout(acaba)
      osc.forEach((o) => o.disconnect())
    }
  }, [])
  function bater(quando: number) {
    if (!audio || fim !== null) return
    const agora = relogioDe(audio).emCtx(quando)
    // a tap belongs to the beat before it, or the one it came just ahead of
    const b = [...batidas.current].reverse().find((t) => t <= agora + 0.2)
    if (b === undefined) return
    toques.current.push(agora - b)
    setN((x) => x + 1)
    vibrar(20)
  }
  return (
    <div className="flex w-full flex-1 flex-col justify-center gap-6 py-6 text-center">
      <p className="text-3xl font-medium tracking-[-0.02em]">{fim === null ? T.dance.tapAlong : fim === "faltou" ? T.dance.tapFew : T.dance.tapDone.replace("{ms}", String(fim))}</p>
      {fim === null ? (
        <button type="button" onPointerDown={(e) => bater(e.timeStamp)} className="cut min-h-64 touch-none bg-paper text-7xl font-semibold text-klein tabular-nums">
          {n || T.dance.here}
        </button>
      ) : (
        <button type="button" onClick={onDone} className="cut bg-paper px-6 py-5 text-2xl font-medium text-klein">
          {T.dance.back}
        </button>
      )}
    </div>
  )
}

interface Efeito {
  faixa: number
  em: number
  tipo: "perfeito" | "bom" | "errou"
}

/** The song: the whole screen is the four lanes. */
export function DancaJogo({ jogo, answer }: { jogo: Duel; answer: (a: Answer) => boolean }) {
  const tela = useRef<HTMLCanvasElement>(null)
  const [mudo, setMudo] = useState(false)
  const [acabou, setAcabou] = useState(false)
  const teclado = useTeclado()
  const enviar = useRef(answer)
  useEffect(() => {
    enviar.current = answer
  })
  // the round is one: what's needed of it is read once, when its screen opens
  const [{ id, fecha, minha }] = useState(jogo)

  useEffect(() => {
    const cv = tela.current
    const pincel = cv?.getContext("2d")
    if (!cv || !pincel || fecha === null) return
    const g: CanvasRenderingContext2D = pincel
    const musica = musicaDe(id)
    const notas = notasDe(musica)
    const total = duracaoDe(musica)
    // the song's zero on this phone's clock: the same moment for both, give or take the network's few ms
    const zero = fecha - SOBRA - total * 1000
    const ctx = abrirAudio()
    const relogio = relogioDe(ctx)
    const ajuste = lerAjuste()
    let inicio = 0
    let som: ReturnType<typeof criarMusica> | null = null
    const ligar = () => {
      if (som || !relogio.pronto) return
      setMudo(false)
      // heard at the song's zero, whatever this device's delay
      inicio = relogio.emCtx(zero) - ajuste
      som = criarMusica({ ctx, destino: ctx.destination, musica, inicio, melodia: 0.75, volume: 0.7 })
    }
    ligar()
    const esperaSom = setInterval(ligar, 50)
    const avisa = setTimeout(() => setMudo(ctx.state !== "running"), 400)

    const guardado = (minha as DanceTaps | null) ?? { ate: 0, toques: {} }
    const toques: DanceTaps["toques"] = { ...guardado.toques }
    const novos = new Set<number>()
    let ate = guardado.ate
    const segurando = new Map<number, { i: number; dedo: number | string }>() // lane → the note held
    const apertada = [0, 0, 0, 0]
    const efeitos: Efeito[] = []
    let conta = somar(musica, toques, ate)
    let anterior = conta.combo
    const mostrado = { pontos: conta.pontos }
    /** Where the song is, as heard here. */
    const agora = (quando = performance.now()) => (som && relogio.pronto ? relogio.emCtx(quando) - inicio - ajuste : (quando - zero) / 1000)

    function contar() {
      conta = somar(musica, toques, ate)
      if (nivelDe(conta.combo) > nivelDe(anterior)) vibrar([30, 40, 60])
      anterior = conta.combo
    }
    function tocar(faixa: number, dedo: number | string, quando: number) {
      apertada[faixa] = performance.now()
      if (ctx.state !== "running") void ctx.resume()
      const t = agora(quando)
      // the nearest note of the lane still to be played, inside the window
      let melhor = -1
      for (let i = ate; i < notas.length && notas[i].t < t + 0.4; i++) {
        if (notas[i].faixa !== faixa || toques[i]) continue
        if (Math.abs(notas[i].t - t) * 1000 <= JANELA && (melhor < 0 || Math.abs(notas[i].t - t) < Math.abs(notas[melhor].t - t))) melhor = i
      }
      if (melhor < 0) return
      const dt = Math.round((t - notas[melhor].t) * 1000)
      toques[melhor] = [dt, 0]
      novos.add(melhor)
      if (notas[melhor].dur) segurando.set(faixa, { i: melhor, dedo })
      efeitos.push({ faixa, em: performance.now(), tipo: julgar(dt) as "perfeito" | "bom" })
      som?.lead(melhor, true)
      vibrar(12)
      contar()
    }
    function soltar(faixa: number, dedo: number | string, quando = performance.now()) {
      const s = segurando.get(faixa)
      if (!s || s.dedo !== dedo) return
      segurando.delete(faixa)
      const n = notas[s.i]
      const k = Math.min(1, Math.max(0, (agora(quando) - n.t) / n.dur))
      // let go within the window of its end counts as whole
      toques[s.i][1] = (1 - k) * n.dur * 1000 < 140 ? 1 : Math.round(k * 100) / 100
      novos.add(s.i)
      contar()
    }
    const faixaEm = (x: number) => {
      const r = cv.getBoundingClientRect()
      return Math.max(0, Math.min(3, Math.floor(((x - r.left) / r.width) * 4)))
    }
    const dedos = new Map<number, number>()
    const desce = (e: PointerEvent) => {
      e.preventDefault()
      const f = faixaEm(e.clientX)
      dedos.set(e.pointerId, f)
      tocar(f, e.pointerId, e.timeStamp)
    }
    const sobe = (e: PointerEvent) => {
      const f = dedos.get(e.pointerId)
      if (f === undefined) return
      dedos.delete(e.pointerId)
      soltar(f, e.pointerId, e.timeStamp)
    }
    const tecla = (e: KeyboardEvent) => {
      const tcl = e.key.toLowerCase()
      const f = Math.max(TECLAS.indexOf(tcl), TECLAS_2.indexOf(tcl))
      if (f < 0 || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      if (e.type === "keyup") soltar(f, tcl, e.timeStamp)
      else if (!e.repeat) tocar(f, tcl, e.timeStamp)
    }
    const nada = (e: Event) => e.preventDefault()
    cv.addEventListener("pointerdown", desce)
    addEventListener("pointerup", sobe)
    addEventListener("pointercancel", sobe)
    addEventListener("keydown", tecla)
    addEventListener("keyup", tecla)
    cv.addEventListener("contextmenu", nada)
    cv.addEventListener("touchstart", nada, { passive: false }) // no zoom, no scroll, no magnifier

    function mandar() {
      if (!novos.size && ate === mandado) return
      const lote: DanceTaps["toques"] = {}
      for (const i of novos) lote[i] = toques[i]
      if (!enviar.current({ toques: lote, ate })) return // the socket is down: it goes with the next batch
      novos.clear()
      mandado = ate
    }
    let mandado = ate
    const lotes = setInterval(mandar, LOTE)

    let w = 0
    let h = 0
    const medir = () => {
      const k = Math.min(2, devicePixelRatio || 1)
      w = cv.clientWidth
      h = cv.clientHeight
      cv.width = w * k
      cv.height = h * k
      g.setTransform(k, 0, 0, k, 0, 0)
    }
    medir()
    addEventListener("resize", medir)
    const corte = (x: number, y: number, lw: number, lh: number, k: number) => {
      g.beginPath()
      g.moveTo(x + k, y)
      g.lineTo(x + lw, y)
      g.lineTo(x + lw, y + lh - k)
      g.lineTo(x + lw - k, y + lh)
      g.lineTo(x, y + lh)
      g.lineTo(x, y + k)
      g.closePath()
    }
    let q = 0
    let fechou = false
    function quadro() {
      q = requestAnimationFrame(quadro)
      const p = performance.now()
      const t = agora(p)
      // the notes that went by, and the holds that reached their end
      while (ate < notas.length && (toques[ate] || (t - notas[ate].t) * 1000 > JANELA)) {
        if (!toques[ate]) efeitos.push({ faixa: notas[ate].faixa, em: p, tipo: "errou" })
        ate++
        contar()
      }
      for (const [f, s] of segurando) if (t >= notas[s.i].t + notas[s.i].dur) soltar(f, s.dedo, p)
      if (!fechou && t > total + 0.3) {
        fechou = true
        mandar()
        setAcabou(true)
      }

      const linha = h - Math.max(96, h * 0.15)
      const lw = w / 4
      const visto = t + relogio.quadro // where the song will be when this frame shows
      const y = (quando: number) => linha - ((quando - visto) / QUEDA) * linha
      const alto = Math.max(26, Math.min(40, h * 0.045))
      g.clearRect(0, 0, w, h)
      for (let f = 0; f < 4; f++) {
        const quente = Math.max(0, 1 - (p - apertada[f]) / 220)
        g.fillStyle = f % 2 ? "rgba(0,20,71,.55)" : "rgba(0,20,71,.4)"
        g.fillRect(f * lw, 0, lw, h)
        if (quente > 0 || segurando.has(f)) {
          const gr = g.createLinearGradient(0, linha, 0, linha - h * 0.5)
          gr.addColorStop(0, CORES[f] + (segurando.has(f) ? "99" : Math.round(quente * 120).toString(16).padStart(2, "0")))
          gr.addColorStop(1, CORES[f] + "00")
          g.fillStyle = gr
          g.fillRect(f * lw, 0, lw, linha)
        }
      }
      // the bars go by, so the beat is seen too
      const batida = 60 / musica.bpm
      for (let b = Math.ceil(t / batida); b * batida < t + QUEDA; b++) {
        g.fillStyle = b % 4 ? "rgba(244,245,247,.1)" : "rgba(244,245,247,.3)"
        g.fillRect(0, y(b * batida), w, b % 4 ? 1 : 2)
      }
      // the line, where each lane is touched
      for (let f = 0; f < 4; f++) {
        g.fillStyle = NAVY
        corte(f * lw + 4, linha - alto / 2 - 4, lw - 8, alto + 8, 12)
        g.fill()
        g.lineWidth = 3
        g.strokeStyle = CORES[f]
        g.stroke()
        if (!teclado) continue
        g.fillStyle = CORES[f]
        g.font = '700 26px "Space Grotesk", sans-serif'
        g.textAlign = "center"
        g.fillText(TECLAS[f].toUpperCase(), (f + 0.5) * lw, linha + alto / 2 + 38)
      }
      for (let i = Math.max(0, ate - 12); i < notas.length && notas[i].t < t + QUEDA + 0.1; i++) {
        const n = notas[i]
        const x = n.faixa * lw + 6
        const presa = segurando.get(n.faixa)?.i === i
        if (n.dur) {
          const cima = y(n.t + n.dur)
          const baixo = presa ? linha : y(n.t)
          if (cima < h && baixo > cima && (presa || !toques[i])) {
            g.fillStyle = CORES[n.faixa] + (presa ? "dd" : i < ate ? "33" : "88")
            g.fillRect(x + lw * 0.24, cima, lw - 12 - lw * 0.48, baixo - cima)
          }
        }
        if (toques[i] && !presa) continue
        const yy = presa ? linha : y(n.t)
        if (yy > h + alto) continue
        g.globalAlpha = i < ate && !presa ? 0.3 : 1
        g.fillStyle = CORES[n.faixa]
        corte(x, yy - alto / 2, lw - 12, alto, 10)
        g.fill()
        g.fillStyle = "rgba(255,255,255,.5)"
        g.fillRect(x + 12, yy - alto / 2 + 3, lw - 36, 3)
        g.globalAlpha = 1
      }
      // each tap's burst
      for (let i = efeitos.length - 1; i >= 0; i--) if (p - efeitos[i].em > 600) efeitos.splice(i, 1)
      for (const e of efeitos) {
        const k = (p - e.em) / 600
        const x = (e.faixa + 0.5) * lw
        if (e.tipo !== "errou") {
          g.globalAlpha = (1 - k) ** 2
          g.strokeStyle = CORES[e.faixa]
          g.lineWidth = 5 * (1 - k)
          const r = 20 + k * lw * 0.75
          g.beginPath()
          for (let a = 0; a < 4; a++) g.lineTo(x + Math.cos((a * Math.PI) / 2) * r, linha + Math.sin((a * Math.PI) / 2) * r)
          g.closePath()
          g.stroke()
        }
        g.globalAlpha = 1 - k * k
        g.fillStyle = e.tipo === "perfeito" ? "#ffd166" : e.tipo === "bom" ? "#f4f5f7" : "#ff9c90"
        g.font = `700 ${Math.min(20, lw * 0.2)}px "Space Grotesk", sans-serif`
        g.textAlign = "center"
        g.fillText(T.dance[e.tipo], x, linha - alto - 14 - k * 24)
        g.globalAlpha = 1
      }
      // the score and the combo, up where no finger is
      g.fillStyle = NAVY
      g.fillRect(0, 0, w, 58)
      mostrado.pontos += (conta.pontos - mostrado.pontos) * 0.2
      g.textAlign = "left"
      g.fillStyle = "#f4f5f7"
      g.font = '700 26px "Space Grotesk", sans-serif'
      g.fillText(Math.round(mostrado.pontos).toLocaleString("pt-BR"), 16, 38)
      if (conta.combo >= 5) {
        const nv = nivelDe(conta.combo)
        g.textAlign = "right"
        g.fillStyle = nv ? "#ffd166" : "#f4f5f7"
        g.font = `700 ${26 + nv * 5}px "Space Grotesk", sans-serif`
        g.fillText(`${conta.combo}×`, w - 16, 40 + nv * 3)
      }
      if (t < 0) {
        g.textAlign = "center"
        g.fillStyle = "#f4f5f7"
        g.font = '700 120px "Space Grotesk", sans-serif'
        g.fillText(String(Math.ceil(-t)), w / 2, h * 0.42)
      }
      g.fillStyle = "rgba(244,245,247,.75)"
      g.fillRect(0, 0, w * Math.min(1, Math.max(0, t / total)), 4)
    }
    quadro()
    return () => {
      cancelAnimationFrame(q)
      clearInterval(lotes)
      clearTimeout(avisa)
      mandar()
      som?.parar(0.6)
      clearInterval(esperaSom)
      cv.removeEventListener("pointerdown", desce)
      cv.removeEventListener("contextmenu", nada)
      cv.removeEventListener("touchstart", nada)
      removeEventListener("pointerup", sobe)
      removeEventListener("pointercancel", sobe)
      removeEventListener("keydown", tecla)
      removeEventListener("keyup", tecla)
      removeEventListener("resize", medir)
    }
  }, [id, fecha, minha, teclado])

  if (acabou)
    return (
      <Tela>
        <div className="flex flex-1 flex-col items-center justify-center" role="status">
          <Aviso titulo={T.dance.over} texto={T.look.text} />
        </div>
      </Tela>
    )
  return (
    <div className="fixed inset-0 z-[100] bg-klein text-paper select-none">
      <Lattice />
      <canvas ref={tela} className="absolute inset-y-0 left-1/2 h-full w-full max-w-[36rem] -translate-x-1/2 touch-none" role="img" aria-label={(teclado ? T.howKeys : T.how).danca} />
      {mudo && (
        <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-xl font-medium" role="status">
          {T.dance.touchForSound}
        </p>
      )}
    </div>
  )
}
