"use client"

import { useEffect, useRef, useState } from "react"
import { abrirAudio, tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { com, dois } from "@/components/site/jogar/ultimodepe-texto"
import { Tela, Tempo, useDedo, useTeclado, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { Room, UltimoDePeGame, Shape } from "@/lib/sala"
import { cn } from "@/lib/utils"
import { contorno, perto, PONTOS, trinca } from "@/public/stream/jogos/ultimodepe/formas.js"

const R6 = jogar.ultimodepe
const T = R6.cookie

/** All in the biscuit's radius. How far from the line still cuts (a mouse is far steadier than a finger), and what one point of the needle covers. */
const LARGURA = { mouse: 0.05, dedo: 0.06 }
/** Each crack leaves the line this much thinner. */
const APERTA = 0.12
const COBRE = 0.05
/** As fast as the biscuit takes, in radii a second; over it the strain builds up. */
const RAPIDO = 0.38
/** What's cut that's as good as all of it. */
const INTEIRO = 0.985
/** The needle goes ahead of the finger, or the finger would hide the line. */
const ADIANTE = 58
const PASSO_TECLA = 0.24
type Estado = "comeco" | "cortando" | "rapido" | "trincou" | "quebrou" | "pronto"

/**
 * The biscuit on the phone. The finger drives a needle: on the line it cuts, off it or too fast the biscuit cracks, and a
 * crack makes the finger let go before it cuts again. Everything is decided here; the room hears the cracks as they
 * happen, and how much is cut now and then.
 */
export function Recortar({ jogo, room, forma, numero }: { jogo: UltimoDePeGame; room: Room; forma: Shape; numero: number }) {
  const dedo = useDedo()
  const teclado = useTeclado()
  const tela = useRef<HTMLCanvasElement>(null)
  const [estado, setEstado] = useState<Estado>(() => (jogo.minha?.pronto ? "pronto" : jogo.minha?.quebrou ? "quebrou" : "comeco"))
  const [trincas, setTrincas] = useState(jogo.minha?.trincas ?? 0)
  const [corte, setCorte] = useState(jogo.minha?.corte ?? 0)
  const fim = estado === "quebrou" || estado === "pronto"
  useTituloPiscando(fim ? null : R6.trials.biscoito.name)
  const [inicial] = useState(jogo.minha)
  const { trincas: total } = jogo

  useEffect(() => {
    const c = tela.current!
    const g = c.getContext("2d")!
    const pontos = contorno(forma)
    const feito = new Uint8Array(PONTOS)
    // (a page that came back in the middle of it goes on from as much as it had)
    for (let i = 0; i < Math.floor((inicial?.corte ?? 0) * PONTOS); i++) feito[i] = 1
    const rachas: [number, number][][] = []
    for (let i = 0; i < (inicial?.trincas ?? 0); i++) rachas.push(trinca(...pontos[(i * 83 + 20) % PONTOS], i + 1))
    let mao: keyof typeof LARGURA = matchMedia("(pointer: coarse)").matches ? "dedo" : "mouse"
    const largura = () => LARGURA[mao] * (1 - APERTA * rachas.length)
    let quebrou = inicial?.quebrou ?? false
    let pronto = inicial?.pronto ?? false
    let agulha: { x: number; y: number } | null = null
    let aperta = false
    let corta = false // on the line, since this touch
    let solta = false // cracked: this touch is over
    let tensao = 0
    let ultimo = performance.now()
    let disse = 0
    let contado = -1
    let passou = 0
    let tremor = 0
    let quadro = 0
    let meio = 0
    let raio = 1
    const teclas = new Set<string>()
    const farelos: { x: number; y: number; vx: number; vy: number; t: number }[] = []
    const medir = () => {
      const q = c.getBoundingClientRect()
      const k = Math.min(3, devicePixelRatio)
      c.width = Math.round(q.width * k)
      c.height = Math.round(q.height * k)
      meio = c.width / 2
      raio = c.width * 0.47
    }
    medir()
    const olho = new ResizeObserver(medir)
    olho.observe(c)
    const mudar = (e: Estado) => setEstado((era) => (era === e ? era : e))
    const quanto = () => feito.reduce((s, x) => s + x, 0) / PONTOS
    const trincar = () => {
      const { x, y } = agulha!
      rachas.push(trinca(x, y, rachas.length + 1))
      solta = true
      corta = false
      tensao = 0
      tremor = 1
      quebrou = rachas.length >= total
      setTrincas(rachas.length)
      room.answer({ corte: quanto(), trincas: rachas.length, ...(quebrou && { quebrou: true as const }) })
      mudar(quebrou ? "quebrou" : "trincou")
      tocar(quebrou ? "caiu" : "trinca")
      vibrar(quebrou ? [300, 80, 500] : [140, 40, 60])
    }
    /** The needle goes from where it was to (x, y), cutting on the way. */
    const mover = (x: number, y: number, dt: number) => {
      const de = agulha ?? { x, y }
      const d = Math.hypot(x - de.x, y - de.y)
      agulha = { x, y }
      if (!aperta || solta || quebrou || pronto) return
      const n = Math.max(1, Math.ceil(d / 0.02))
      for (let k = 1; k <= n; k++) {
        const px = de.x + ((x - de.x) * k) / n
        const py = de.y + ((y - de.y) * k) / n
        const [i, longe] = perto(pontos, px, py)
        if (longe <= largura()) {
          corta = true
          for (let j = -12; j <= 12; j++) {
            const q = (i + j + PONTOS) % PONTOS
            if (!feito[q] && Math.hypot(pontos[q][0] - px, pontos[q][1] - py) < COBRE) {
              feito[q] = 1
              if (farelos.length < 60) farelos.push({ x: px, y: py, vx: (Math.random() - 0.5) * 0.5, vy: -Math.random() * 0.4, t: 0 })
            }
          }
        } else if (corta) {
          agulha = { x: px, y: py }
          return trincar()
        }
      }
      if (corta && dt > 0) {
        const v = d / dt
        tensao = Math.max(0, tensao + (v > RAPIDO ? Math.min(3, v / RAPIDO - 1) * dt * 3.2 : -dt * 1.4))
        if (tensao >= 1) return trincar()
      }
      if (quanto() >= INTEIRO) {
        pronto = true
        setCorte(1)
        room.answer({ corte: 1, trincas: rachas.length })
        mudar("pronto")
        tocar("passou")
        vibrar([80, 40, 80, 40, 200])
      }
    }
    let alvo: { x: number; y: number } | null = null
    const naTela = (e: PointerEvent) => {
      const q = c.getBoundingClientRect()
      const acima = e.pointerType === "mouse" ? 0 : ADIANTE
      return { x: (e.clientX - q.left - q.width / 2) / (q.width * 0.47), y: (e.clientY - acima - q.top - q.height / 2) / (q.width * 0.47) }
    }
    const descer = (e: PointerEvent) => {
      if (e.button !== 0) return
      abrirAudio()
      mao = e.pointerType === "mouse" ? "mouse" : "dedo"
      c.setPointerCapture(e.pointerId)
      aperta = true
      solta = corta = false
      agulha = alvo = naTela(e)
      if (!quebrou && !pronto) mudar("comeco")
    }
    const mexer = (e: PointerEvent) => {
      if (!aperta && e.pointerType !== "mouse") return
      alvo = naTela(e)
    }
    const soltar = () => {
      aperta = corta = solta = false
      if (!quebrou && !pronto) mudar("comeco")
      dizer(true)
    }
    const dizer = (ja = false) => {
      const agora = performance.now()
      if (quebrou || pronto) return
      const k = quanto()
      if (ja || agora - passou > 450) {
        passou = agora
        if (agulha) room.step(aperta && corta, { onde: perto(pontos, agulha.x, agulha.y)[0] / PONTOS, corte: k })
      }
      // (this one is kept: seldom, for every phone writes on the same game)
      if (agora - disse > 4000 && k > 0) {
        disse = agora
        room.answer({ corte: k, trincas: rachas.length })
      }
    }
    const tecla = (e: KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(e.key)) return
      e.preventDefault()
      if (e.type === "keyup") {
        teclas.delete(e.key)
        if (e.key === " ") soltar()
        return
      }
      if (e.repeat) return
      teclas.add(e.key)
      agulha ??= { x: pontos[0][0], y: pontos[0][1] }
      if (e.key !== " ") return
      aperta = true
      solta = corta = false
    }

    const desenhar = (t: number) => {
      const q = (v: number) => meio + v * raio
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, c.width, c.height)
      const s = (tremor + Math.max(0, tensao - 0.3) * 0.5) * raio * 0.012
      g.translate(Math.sin(t / 11) * s, Math.cos(t / 9) * s)
      g.lineJoin = g.lineCap = "round"
      // the biscuit: burnt sugar, darker at the rim; broken, its pieces come apart
      const massa = g.createRadialGradient(q(-0.3), q(-0.35), raio * 0.1, meio, meio, raio)
      massa.addColorStop(0, "#f0b455")
      massa.addColorStop(0.72, "#dd9434")
      massa.addColorStop(1, "#b76d1d")
      g.fillStyle = massa
      g.beginPath()
      g.arc(meio, meio, raio, 0, 7)
      g.fill()
      g.fillStyle = "rgb(255 236 190 / 0.5)"
      for (let i = 0; i < 46; i++) {
        const a = i * 2.399
        const r = Math.sqrt(((i * 7919) % 97) / 97) * 0.93
        g.beginPath()
        g.arc(q(Math.cos(a) * r), q(Math.sin(a) * r), raio * (0.006 + ((i * 31) % 7) * 0.0016), 0, 7)
        g.fill()
      }
      const linha = (l: number[][], fecha = false) => {
        g.beginPath()
        l.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](q(x), q(y)))
        if (fecha) g.closePath()
        g.stroke()
      }
      // the pressed line, and over it what's cut
      g.strokeStyle = "rgb(122 66 12 / 0.55)"
      g.lineWidth = raio * largura() * 2
      linha(pontos, true)
      g.strokeStyle = "rgb(255 226 160 / 0.5)"
      g.lineWidth = raio * 0.012
      linha(pontos, true)
      g.strokeStyle = "#3b1d04"
      g.lineWidth = raio * 0.036
      for (let i = 0; i < PONTOS; i++) if (feito[i] && feito[(i + 1) % PONTOS]) linha([pontos[i], pontos[(i + 1) % PONTOS]])
      for (const l of rachas) {
        g.strokeStyle = "#3b1d04"
        g.lineWidth = raio * (quebrou ? 0.05 : 0.02)
        linha(l)
        g.strokeStyle = "rgb(255 236 190 / 0.7)"
        g.lineWidth = raio * 0.007
        linha(l.map(([x, y]) => [x + 0.014, y + 0.014]))
      }
      g.fillStyle = "#7a420c"
      for (const f of farelos) g.fillRect(q(f.x), q(f.y), raio * 0.016, raio * 0.016)
      if (agulha && !quebrou && !pronto) {
        const [x, y] = [q(agulha.x), q(agulha.y)]
        const k = aperta ? 0 : raio * 0.05
        const risco = (cor: string, largo: number, ax: number, ay: number, bx: number, by: number) => {
          g.strokeStyle = cor
          g.lineWidth = raio * largo
          g.beginPath()
          g.moveTo(ax, ay)
          g.lineTo(bx, by)
          g.stroke()
        }
        risco("rgb(0 20 71 / 0.35)", 0.03, x + k, y + k, x + raio * 0.3, y + raio * 0.3)
        risco("#f4f5f7", 0.028, x, y - k, x + raio * 0.2, y + raio * 0.24 - k)
        risco("#1f49d8", 0.075, x + raio * 0.2, y + raio * 0.24 - k, x + raio * 0.33, y + raio * 0.4 - k)
        g.fillStyle = solta ? "#c22a3a" : tensao > 0.45 ? "#ffd166" : "#f4f5f7"
        g.beginPath()
        g.arc(x, y - k, raio * 0.026, 0, 7)
        g.fill()
      }
    }
    const passo = (t: number) => {
      const agora = performance.now()
      const dt = Math.min(0.1, (agora - ultimo) / 1000)
      ultimo = agora
      if (teclas.size && agulha) {
        const v = PASSO_TECLA * dt
        mover(
          Math.max(-1, Math.min(1, agulha.x + ((teclas.has("ArrowRight") ? 1 : 0) - (teclas.has("ArrowLeft") ? 1 : 0)) * v)),
          Math.max(-1, Math.min(1, agulha.y + ((teclas.has("ArrowDown") ? 1 : 0) - (teclas.has("ArrowUp") ? 1 : 0)) * v)),
          dt,
        )
      } else if (alvo) mover(alvo.x, alvo.y, dt)
      if (corta && aperta && !quebrou && !pronto && !solta) {
        mudar(tensao > 0.45 ? "rapido" : "cortando")
        if (tensao > 0.45 && Math.random() < 0.3) vibrar(12)
        dizer()
      }
      const k = Math.floor(quanto() * 100)
      if (k !== contado && !pronto) setCorte((contado = k) / 100)
      tremor *= Math.exp(-dt * 7)
      for (const f of farelos) {
        f.t += dt
        f.vy += dt * 2.2
        f.x += f.vx * dt
        f.y += f.vy * dt
      }
      while (farelos[0]?.t > 0.6) farelos.shift()
      desenhar(t)
      quadro = requestAnimationFrame(passo)
    }
    const menu = (e: Event) => e.preventDefault()
    c.addEventListener("pointerdown", descer)
    c.addEventListener("pointermove", mexer)
    c.addEventListener("pointerup", soltar)
    c.addEventListener("pointercancel", soltar)
    addEventListener("keydown", tecla)
    addEventListener("keyup", tecla)
    addEventListener("contextmenu", menu)
    quadro = requestAnimationFrame(passo)
    return () => {
      cancelAnimationFrame(quadro)
      olho.disconnect()
      c.removeEventListener("pointerdown", descer)
      c.removeEventListener("pointermove", mexer)
      c.removeEventListener("pointerup", soltar)
      c.removeEventListener("pointercancel", soltar)
      removeEventListener("keydown", tecla)
      removeEventListener("keyup", tecla)
      removeEventListener("contextmenu", menu)
    }
    // one biscuit, one run: the component is keyed by its round
  }, [forma, inicial, room, total])

  const aviso = { comeco: corte > 0 ? T.cutting : T.start, cortando: T.cutting, rapido: T.fast, trincou: T.cracked, quebrou: T.broke, pronto: T.done }[estado]
  return (
    <Tela className={cn("touch-none", estado === "quebrou" ? "bg-navy" : estado === "trincou" && "bg-loss")}>
      <div className="flex items-center justify-between text-[15px] font-medium tabular-nums">
        <span>{T.shapes[forma]}</span>
        <span className="text-2xl font-bold">{dois(numero)}</span>
      </div>
      <p className={cn("mt-3 text-center text-3xl leading-tight font-semibold tracking-[-0.02em]", estado === "rapido" && "text-ouro")} role="status">
        {aviso}
      </p>
      <div className="flex min-h-0 flex-1 items-center justify-center py-2">
        {/* as big as fits, with room under it for the finger that stays below the needle */}
        <canvas ref={tela} role="img" aria-label={T.board} className={cn("aspect-square max-h-full w-full max-w-[min(100%,58vh)] touch-none", dedo && "mb-10", !dedo && teclado && !fim && "cursor-none")} />
      </div>
      <div className="flex items-baseline justify-between text-[17px] font-medium tabular-nums">
        <span className={cn(trincas > 0 && "text-ouro")}>{com(T.cracks, { n: trincas, total })}</span>
        <span>{com(T.left, { n: Math.round(corte * 100) })}</span>
      </div>
      {jogo.fecha && <Tempo fecha={jogo.fecha} fim={10} className="mt-2" />}
    </Tela>
  )
}
