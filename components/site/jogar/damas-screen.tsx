"use client"

import { useEffect, useMemo, useState } from "react"
import { abrirAudio, tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { Aviso, Tela, useTeclas, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { Answer, DraughtsGame } from "@/lib/sala"
import { cn } from "@/lib/utils"
import { CASAS, CORES, COROA, MARCAS } from "@/public/stream/jogos/damas/marcas.js"
import { donoDe, ehDama, jogar as mover, lances } from "@/public/stream/jogos/damas/regras.js"

const T = jogar.draughts
interface Lance {
  caminho: number[]
  presas: number[]
}
type Lado = 0 | 1
const relogioDe = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/**
 * The draughts on the phone (infra/sala/damas.mjs): the two play here, on this page's clock, and the live follows; the
 * crowd sees the same board and says who they root for. Your own pieces are always at the bottom.
 */
export function DamasScreen({ jogo, answer, fila }: { jogo: DraughtsGame; answer: (a: Answer) => boolean; fila: React.ReactNode }) {
  const { fase, eu, vez, n, lutadores } = jogo
  const jogo2 = eu >= 0
  const minhaVez = fase === "vez" && vez === eu
  const baixo: Lado = eu === 1 ? 1 : 0
  // a move already sent shows at once; the room's answer (a new `n`) or 4 s of silence lets go of it
  const [mandado, setMandado] = useState<{ n: number; lance: Lance } | null>(null)
  const indo = minhaVez && mandado?.n === n ? mandado.lance : null
  useEffect(() => {
    if (!mandado) return
    const volta = setTimeout(() => setMandado(null), 4000)
    return () => clearTimeout(volta)
  }, [mandado])
  useEffect(() => {
    if (!minhaVez) return
    tocar("vale")
    vibrar(60)
  }, [minhaVez, n])
  useTituloPiscando(minhaVez && !indo ? T.yoursTab : null)

  function jogarLance(lance: Lance) {
    if (!answer({ caminho: lance.caminho, n })) return
    setMandado({ n, lance })
    vibrar(40)
  }
  if (jogo2 && fase === "revelada") {
    return (
      <Tela>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center" aria-live="polite">
          <Aviso titulo={jogar.look.title} texto={jogar.look.text} />
        </div>
      </Tela>
    )
  }
  const casas = indo ? mover(jogo.casas, indo).casas : jogo.casas
  const placa = (lado: Lado) => (
    <Placa
      key={`${lado}:${n}:${indo ? 1 : 0}`}
      jogo={jogo}
      lado={lado}
      parado={!!indo}
      tomou={12 - [...casas].filter((x) => donoDe(x) === 1 - lado).length}
      torcer={jogo2 || (fase !== "vez" && fase !== "chamada") ? undefined : () => answer({ valor: lado }) && vibrar(40)}
    />
  )
  const r = fase === "fim" ? jogo.resultado : null
  const titulo = r && (r.vencedor === null ? T.tie : r.vencedor === eu ? T.won : jogo2 ? T.lost : T.wonOther.replace("{nome}", lutadores[r.vencedor]))
  return (
    <Tela largo className="p-3 sm:p-5">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 deitado:flex-row deitado:gap-5">
        <Tabuleiro
          key={`${n}:${minhaVez}`}
          casas={casas}
          nomes={lutadores}
          baixo={baixo}
          eu={minhaVez && !indo ? (eu as Lado) : null}
          sou={eu}
          ultimo={indo ? { lado: eu as Lado, ...indo } : jogo.ultimo}
          onMove={jogarLance}
          acima={placa((1 - baixo) as Lado)}
          abaixo={placa(baixo)}
        >
          {(dica) =>
            titulo && r ? (
              <div className="text-center">
                <p className="text-3xl font-semibold tracking-[-0.03em] break-words">{titulo}</p>
                <p className="mt-1 text-[15px] text-paper/85">{T.reasons[r.motivo]}</p>
              </div>
            ) : (
              <>
                <p className={cn("text-center text-xl font-medium break-words", minhaVez && !indo && "text-ouro")}>
                  {fase === "chamada" ? T.soon : fase === "revelada" ? jogar.look.title : minhaVez && !indo ? T.yours : T.turnOf.replace("{nome}", lutadores[indo ? 1 - vez : vez])}
                </p>
                <p className="min-h-5 text-center text-[15px] text-paper/85">{dica}</p>
              </>
            )
          }
        </Tabuleiro>
      </div>
      <div className="flex justify-center pt-3 pb-2 empty:hidden deitado:absolute deitado:right-0 deitado:bottom-0 deitado:w-[calc(100%-100dvh+0.25rem)]">{jogo2 ? fase === "vez" && <Desistir onYes={() => answer({ desiste: true })} /> : fila}</div>
    </Tela>
  )
}

/** One side's plate: their cap, name, how many they took and their clock; for the crowd, the way to root for them. */
function Placa({ jogo, lado, parado, tomou, torcer }: { jogo: DraughtsGame; lado: Lado; parado: boolean; tomou: number; torcer?: () => unknown }) {
  const { fase, vez, fecha, bancos, eu, minha, lutadores } = jogo
  const anda = fase === "vez" && vez === lado && !parado && fecha !== null
  const [resta, setResta] = useState(() => (anda ? Math.min(bancos[lado], fecha - performance.now()) : bancos[lado]))
  const meu = eu === lado
  useEffect(() => {
    if (!anda) return
    let antes = Infinity
    const volta = setInterval(() => {
      const ms = Math.min(bancos[lado], fecha - performance.now())
      const s = Math.ceil(ms / 1000)
      if (meu && s < antes && s <= 10 && s > 0) tocar("tique")
      antes = s
      setResta(ms)
    }, 200)
    return () => clearInterval(volta)
  }, [anda, bancos, fecha, lado, meu])
  const pouco = anda && resta < 20_000
  return (
    <div className={cn("flex min-h-12 w-full items-center gap-3 border-b-4 px-3 py-1.5", anda ? "bg-paper text-navy" : "bg-navy text-paper", pouco && "bg-loss text-paper")} style={{ borderColor: CORES[lado].nome }}>
      <svg viewBox="-0.5 -0.5 1 1" className="size-8 shrink-0" aria-hidden="true">
        <Tampa lado={lado} />
      </svg>
      <span className="min-w-0 flex-1 truncate text-[17px] font-medium">{lutadores[lado]}</span>
      {tomou > 0 && <span className="shrink-0 text-[13px] tabular-nums">{T.took.replace("{n}", String(tomou))}</span>}
      {torcer && (
        <button
          type="button"
          aria-pressed={minha === lado}
          onClick={() => {
            abrirAudio()
            torcer()
          }}
          className={cn("min-h-11 shrink-0 px-3 text-[15px] font-medium", minha === lado ? "bg-ouro text-navy" : anda ? "bg-klein text-paper" : "bg-paper text-klein")}
        >
          {minha === lado ? T.rooting : T.root}
        </button>
      )}
      <span className="min-w-14 shrink-0 text-right text-2xl leading-none font-semibold tabular-nums">{relogioDe(resta)}</span>
    </div>
  )
}

const pontos = (p: number[][]) => p.map(([x, y]) => `${x},${-y}`).join(" ")
const BORDA = Array.from({ length: 84 }, (_, k) => {
  const a = (k / 84) * Math.PI * 2
  const r = 0.41 * (0.95 + 0.05 * Math.cos(a * 21))
  return `${(Math.cos(a) * r).toFixed(4)},${(Math.sin(a) * r).toFixed(4)}`
}).join(" ")
/** A bottle cap seen from above, 1 across its square; a king has the crown and a white ring. */
function Tampa({ lado, dama }: { lado: Lado; dama?: boolean }) {
  const cor = CORES[lado]
  return (
    <>
      <polygon points={BORDA} fill="#000a28" opacity={0.35} transform="translate(0 0.05)" />
      <polygon points={BORDA} fill={cor.tinta} />
      <circle r={0.3} fill="none" stroke="#fff" strokeOpacity={dama ? 1 : 0.55} strokeWidth={dama ? 0.07 : 0.03} />
      <polygon points={pontos(dama ? COROA : MARCAS[lado])} fill={cor.marca} />
    </>
  )
}

/**
 * The board. `eu` is whose turn it is to play here (null: only to look at). A piece is touched, then where it goes: a
 * take of several can be walked square by square or sent straight to its last one, when only one way leads there.
 */
function Tabuleiro({
  casas,
  nomes,
  baixo,
  eu,
  sou,
  ultimo,
  onMove,
  acima,
  abaixo,
  children,
}: {
  casas: string
  nomes: [string, string]
  baixo: Lado
  eu: Lado | null
  /** Whose page this is (−1 the crowd's): their own moves were already seen happening. */
  sou: number
  ultimo: DraughtsGame["ultimo"] | { lado: Lado; caminho: number[]; presas: number[] }
  onMove: (l: Lance) => void
  acima: React.ReactNode
  abaixo: React.ReactNode
  children: (dica: string) => React.ReactNode
}) {
  const todos = useMemo<Lance[]>(() => (eu === null ? [] : lances(casas, eu)), [casas, eu])
  const [feito, setFeito] = useState<number[]>([]) // the piece touched and where it has been so far
  const combina = (l: Lance, p: number[]) => p.every((x, i) => l.caminho[i] === x)
  const meus = feito.length ? todos.filter((l) => combina(l, feito)) : []
  const passo = feito.length
  // square → the move it ends (or null, one more step of a longer one)
  const destinos = new Map<number, Lance | null>()
  for (const l of meus) {
    const fim = l.caminho[l.caminho.length - 1]
    if (l.caminho.length === passo + 1) destinos.set(fim, l)
    else if (!destinos.has(l.caminho[passo])) destinos.set(l.caminho[passo], null)
  }
  for (const l of meus) {
    const fim = l.caminho[l.caminho.length - 1]
    if (!destinos.has(fim) && meus.filter((m) => m.caminho[m.caminho.length - 1] === fim).length === 1) destinos.set(fim, l)
  }
  const podem = new Set(todos.map((l) => l.caminho[0]))
  const aqui = passo > 1 ? feito[passo - 1] : null
  const passadas = new Set(passo > 1 ? meus[0]?.presas.slice(0, passo - 1) : [])
  const tomar = todos[0]?.presas.length ?? 0

  function tocarCasa(i: number) {
    abrirAudio()
    if (destinos.has(i)) {
      const l = destinos.get(i)
      if (l) {
        setFeito([])
        onMove(l)
      } else setFeito([...feito, i])
      return
    }
    setFeito(podem.has(i) && feito[0] !== i ? [i] : [])
  }
  useTeclas(feito.length ? [["escape"]] : null, () => setFeito([]))

  const veio = ultimo && ultimo.lado !== sou ? ultimo.caminho : null
  const naTela = (i: number) => (baixo ? [7 - (i & 7), i >> 3] : [i & 7, 7 - (i >> 3)])
  const ordem = Array.from({ length: 64 }, (_, k) => (baixo ? (k >> 3) * 8 + 7 - (k & 7) : (7 - (k >> 3)) * 8 + (k & 7)))
  return (
    <>
      <div className="flex w-full max-w-[min(100%,calc(100dvh-19rem))] min-w-[min(100%,17rem)] flex-col deitado:w-[calc(100dvh-1.5rem)] deitado:max-w-none deitado:min-w-0 deitado:shrink-0">
        <div className="deitado:hidden">{acima}</div>
        <div role="group" aria-label={T.board} className="grid aspect-square w-full grid-cols-8 grid-rows-8">
          {ordem.map((i) => {
            const escura = ((i >> 3) + (i & 7)) % 2 === 0
            if (!escura) return <span key={i} style={{ background: CASAS.clara }} />
            const x = aqui !== null && i === feito[0] ? "." : aqui === i ? casas[feito[0]] : casas[i]
            const dono = donoDe(x) as -1 | Lado
            const destino = destinos.has(i)
            const toca = eu !== null && (destino || podem.has(i) || (dono === eu && feito.length > 0))
            const [cx, cy] = naTela(i)
            const de = veio && i === veio[veio.length - 1] ? naTela(veio[0]) : null
            const nome = `${T.square.replace("{l}", String(8 - cy)).replace("{c}", String(cx + 1))}${dono >= 0 ? `, ${T.pieces[ehDama(x) ? "A" : "a"].replace("{nome}", nomes[dono as Lado])}` : ""}`
            return (
              <button
                key={i}
                type="button"
                aria-label={nome}
                aria-pressed={feito[0] === i || undefined}
                aria-disabled={!toca}
                tabIndex={toca ? 0 : -1}
                onClick={() => toca && tocarCasa(i)}
                className={cn("relative grid place-items-center focus-visible:z-10 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-paper", !toca && "cursor-default")}
                style={{ background: ultimo?.caminho.includes(i) && !feito.length ? CASAS.ultima : CASAS.escura }}
              >
                {dono >= 0 && (
                  <svg
                    key={de ? "veio" : "parada"}
                    viewBox="-0.5 -0.5 1 1"
                    aria-hidden="true"
                    className={cn("size-full overflow-visible transition-transform", de && "z-10 motion-safe:animate-[damas-veio_0.32s_ease-out]", (feito[0] === i || aqui === i) && "scale-115", passadas.has(i) && "opacity-30")}
                    style={de ? ({ "--x": `${(de[0] - cx) * 100}%`, "--y": `${(de[1] - cy) * 100}%` } as React.CSSProperties) : undefined}
                  >
                    {(podem.has(i) || aqui === i) && <circle r={0.455} fill="none" stroke="#fff" strokeWidth={feito[0] === i || aqui === i ? 0.09 : 0.05} />}
                    <Tampa lado={dono as Lado} dama={ehDama(x)} />
                  </svg>
                )}
                {destino && <span className="pointer-events-none absolute size-[44%] rounded-full bg-ouro ring-2 ring-navy" />}
              </button>
            )
          })}
        </div>
        <style>{"@keyframes damas-veio { from { transform: translate(var(--x), var(--y)) } to { transform: none } }"}</style>
        <div className="deitado:hidden">{abaixo}</div>
      </div>
      <div className="flex w-full min-w-0 flex-col gap-2 deitado:self-start" aria-live="polite">
        <div className="hidden deitado:block">{acima}</div>
        {children(aqui !== null ? T.goOn : tomar > 1 ? T.takeMost.replace("{n}", String(tomar)) : tomar ? T.take : "")}
        <div className="hidden deitado:block">{abaixo}</div>
      </div>
    </>
  )
}

/** Giving up asks once more: it can't be taken back. */
function Desistir({ onYes }: { onYes: () => void }) {
  const [certeza, setCerteza] = useState(false)
  if (!certeza) {
    return (
      <button type="button" onClick={() => setCerteza(true)} className="mx-auto min-h-11 px-5 text-[15px] text-paper/85 underline underline-offset-4">
        {T.resign}
      </button>
    )
  }
  return (
    <div className="flex flex-wrap items-center justify-center gap-3" role="group" aria-label={T.resignSure}>
      <button type="button" autoFocus onClick={() => setCerteza(false)} className="min-h-11 bg-paper px-5 text-[15px] font-medium text-klein">
        {T.resignNo}
      </button>
      <button type="button" onClick={onYes} className="min-h-11 bg-navy px-5 text-[15px] font-medium text-paper">
        {T.resignYes}
      </button>
    </div>
  )
}
