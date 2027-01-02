"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { SoAssistir, useChamada } from "@/components/site/jogar/chamada"
import { Aviso, Tela, Tempo, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import { type Room, type RoomState, type RunReport, SALA_API, type Trap, type TrapKind, type TrapRunGame } from "@/lib/sala"
import { cn } from "@/lib/utils"
import { ALTO, LARGO, montar, serve, TIPOS } from "@/public/stream/jogos/maldade/regras.js"

const T = jogar.trapRun
const com = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
const esperando = (l: string[]) => com(l.length === 1 ? T.waiting : T.waitingMany, { nomes: l.length > 4 ? `${l.slice(0, 3).join(", ")} e mais ${l.length - 3}` : l.join(", ") })
const KINDS = Object.keys(TIPOS) as TrapKind[]
const TURMA_MAX = 20 // infra/sala/maldade.mjs
const DESCANSA = 10_000 // from one tomato to the next
interface Lugar {
  id: string
  sala: number
  tipo: string
  x: number
  y: number
}

/** On a laptop the room's own server has the stream's pages too (infra/sala/local/servidor.mjs). */
const PISTA = `${SALA_API.startsWith("ws://") ? SALA_API.replace("ws", "http") : ""}/stream/maldade.html?corre`

/**
 * Whoever runs: the game itself, in a frame (public/stream/maldade.html?corre), so nothing of the network comes between
 * the controller and the run. This page keeps the room's connection and passes the two's words along.
 */
export function CorredorScreen({ jogo, room }: { jogo: TrapRunGame; room: Room }) {
  const quadro = useRef<HTMLIFrameElement>(null)
  const atual = useRef(jogo)
  const pronta = useRef(false)
  const mandar = useRef(() => {})
  useEffect(() => {
    const origem = new URL(PISTA, location.href).origin
    const dizer = (m: object) => quadro.current?.contentWindow?.postMessage(m, origem)
    mandar.current = () => {
      const { fecha, ...j } = atual.current
      if (pronta.current) dizer({ t: "jogo", jogo: j, falta: fecha === null ? null : Math.max(0, fecha - performance.now()) })
    }
    const ouvir = (e: MessageEvent) => {
      if (e.source !== quadro.current?.contentWindow || e.origin !== origem) return
      const { t, ...m } = e.data ?? {}
      if (t === "pronta") {
        pronta.current = true
        mandar.current()
      } else if (t === "corre") room.run(m.lote, m.onde)
      else if (t === "resposta") room.answer(m as RunReport)
    }
    addEventListener("message", ouvir)
    const sair = room.tomatoes((login, x) => dizer({ t: "tomate", login, x }))
    return () => {
      removeEventListener("message", ouvir)
      sair()
    }
  }, [room])
  useEffect(() => {
    atual.current = jogo
    mandar.current()
  }, [jogo])
  useChamada(jogar.names.maldade, jogo.fase === "chamada" && !jogo.pronto)
  return <iframe ref={quadro} src={PISTA} title={jogar.names.maldade} allow="autoplay; gamepad; fullscreen" className="fixed inset-0 z-[100] h-full w-full border-0 bg-navy" />
}

/** Everyone else (infra/sala/maldade.mjs): a trap each before every round, and tomatoes during it. */
export function MaldadeScreen({ jogo, room, onde, negada }: { jogo: TrapRunGame; room: Room; onde: RoomState["onde"]; negada: RoomState["negada"] }) {
  const { fase } = jogo
  const dentro = jogo.eu >= 0
  const login = dentro ? jogo.turma[jogo.eu].login : null
  const faltam = (login && jogo.faltam[login]) || 0
  const cheia = !dentro && jogo.turma.length >= TURMA_MAX
  useChamada(jogar.names.maldade, fase === "chamada" && dentro)
  const vez = fase === "armando" && faltam > 0
  useTituloPiscando(vez ? `${T.place}!` : null)
  useEffect(() => {
    if (!vez) return
    tocar("vale")
    vibrar(60)
  }, [vez, jogo.rodada])

  if (vez) return <Armar key={jogo.rodada} jogo={jogo} faltam={faltam} room={room} negada={negada} />
  const rodada = jogo.rodada > 0 && com(T.round, { n: jogo.rodada, total: jogo.total })
  return (
    <Tela largo>
      <p className="text-center text-[15px]">{fase === "chamada" || fase === "fim" ? "" : rodada}</p>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6" aria-live="polite">
        {fase === "chamada" ? (
          <>
            <Aviso titulo={T.call} texto={cheia ? T.full : jogo.corre ? com(T.how, { nome: jogo.corre }) : T.noRunner} />
            <p className="text-[15px] text-paper/85">{com(T.players, { n: jogo.turma.length })}</p>
            <SoAssistir dentro={dentro} cheia={cheia} room={room} />
          </>
        ) : fase === "armando" ? (
          <>
            <Aviso titulo={dentro && login && jogo.armadilhas.some((a) => a.dono === login && a.rodada === jogo.rodada) ? T.placed : jogar.look.title} texto={dentro && !jogo.armadilhas.some((a) => a.dono === login && a.rodada === jogo.rodada) ? T.notYours : esperando(Object.keys(jogo.faltam))} />
            {jogo.fecha !== null && <Tempo key={jogo.fecha} fecha={jogo.fecha} className="w-full max-w-sm" />}
          </>
        ) : fase === "correndo" ? (
          <Assistir jogo={jogo} room={room} onde={onde} atira={dentro} login={login} />
        ) : fase === "fim" ? (
          <Fim jogo={jogo} login={login} />
        ) : (
          <Aviso titulo={jogar.look.title} texto={jogar.look.text} />
        )}
      </div>
    </Tela>
  )
}

/** Choosing: the kind, the place, which way a spring throws. */
function Armar({ jogo, faltam, room, negada }: { jogo: TrapRunGame; faltam: number; room: Room; negada: RoomState["negada"] }) {
  const pista = useMemo(() => montar(jogo.roteiro!), [jogo.roteiro])
  const lugares = pista.lugares as Lugar[]
  const [sala, setSala] = useState(() => Math.floor(Math.random() * jogo.roteiro!.length))
  const [tipo, setTipo] = useState<TrapKind>("espinho")
  const [lugar, setLugar] = useState<string | null>(null)
  const [lado, setLado] = useState<1 | -1>(-1)
  const [mandada, setMandada] = useState<{ lugar: string; n: number } | null>(null)
  const recusas = negada?.n ?? 0
  const indo = mandada !== null && mandada.n === recusas && !jogo.armadilhas.some((a) => a.lugar === mandada.lugar)
  // a refusal is said until the next choice
  const recusada = mandada !== null && mandada.n < recusas && negada ? T.refused[negada.codigo] : lugar && !indo && jogo.armadilhas.some((a) => a.lugar === lugar && a.dono !== jogo.turma[jogo.eu].login) ? T.refused.ocupado : null
  const livres = lugares.filter((l) => l.sala === sala && serve(l, tipo) && !jogo.armadilhas.some((a) => a.lugar === l.id))
  const escolhido = livres.find((l) => l.id === lugar) ?? null
  // nobody answers for 5 s: let go
  useEffect(() => {
    if (!indo) return
    const t = setTimeout(() => setMandada(null), 5000)
    return () => clearTimeout(t)
  }, [indo])

  function perto(x: number, y: number) {
    const d = (l: Lugar) => Math.hypot(l.x + 0.5 - (x + sala * LARGO), l.y + 0.5 - y)
    const l = [...livres].sort((a, b) => d(a) - d(b))[0]
    if (!l) return
    setLugar(l.id)
    setMandada(null)
    vibrar(20)
  }
  function deixar() {
    if (!escolhido || indo || !room.answer({ lugar: escolhido.id, tipo, lado })) return
    setMandada({ lugar: escolhido.id, n: recusas })
    vibrar(40)
  }
  const fantasma: Trap | null = escolhido && { lugar: escolhido.id, tipo, dono: "", sala, x: escolhido.x + 0.5, y: escolhido.y, lado: tipo === "canhao" ? -1 : lado, rodada: jogo.rodada }
  return (
    <Tela largo className="p-3 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-medium">{faltam > 1 ? com(T.placeMany, { n: faltam }) : T.place}</h2>
        <p className="shrink-0 text-[13px]">{com(T.round, { n: jogo.rodada, total: jogo.total })}</p>
      </div>
      {jogo.fecha !== null && <Tempo key={jogo.fecha} fecha={jogo.fecha} fino fim={10} />}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pt-2">
      <div className="m-auto flex w-full flex-col gap-3 deitado:flex-row deitado:items-center">
        {/* the whole room in sight, whatever the screen's height */}
        <div className="mx-auto w-full max-w-[calc((100dvh-27rem)*2)] deitado:max-w-[calc((100dvh-11rem)*2)] deitado:min-w-0 deitado:flex-1">
          <div className="mb-2 grid grid-cols-6 gap-1.5" role="group" aria-label={com(T.room, { n: "" }).trim()}>
            {jogo.roteiro!.map((_, i) => {
              const n = jogo.armadilhas.filter((a) => a.sala === i).length
              return (
                <button key={i} type="button" aria-pressed={i === sala} aria-label={com(T.room, { n: i + 1 })} onClick={() => (setSala(i), setLugar(null))} className={cn("flex min-h-11 flex-col items-center justify-center text-[17px] leading-tight font-semibold", i === sala ? "bg-paper text-klein" : "bg-navy text-paper")}>
                  {i + 1}
                  <span aria-hidden="true" className="flex h-1.5 gap-0.5">{Array.from({ length: Math.min(8, n) }, (_, k) => <i key={k} className={cn("h-1.5 w-1", i === sala ? "bg-klein" : "bg-ouro")} />)}</span>
                </button>
              )
            })}
          </div>
          <Sala solidos={pista.solidos} sala={sala} armadilhas={[...jogo.armadilhas, ...(fantasma ? [fantasma] : [])]} nova={fantasma?.lugar} lugares={livres} onTap={perto} />
        </div>
        <div className="deitado:w-72 deitado:shrink-0">
          <div className="grid grid-cols-3 gap-1.5" role="group">
            {KINDS.map((k) => (
              <button key={k} type="button" aria-pressed={k === tipo} onClick={() => (setTipo(k), setLugar(null), setMandada(null))} className={cn("flex min-h-14 flex-col deitado:min-h-12 items-center justify-center gap-0.5 px-1 py-1.5 text-[13px] deitado:py-0 font-medium", k === tipo ? "bg-ouro text-navy" : "bg-paper text-klein")}>
                <svg viewBox="-0.8 -1.35 1.6 1.6" className="h-9 w-9 deitado:h-7 deitado:w-7" aria-hidden="true"><Desenho tipo={k} lado={-1} mini /></svg>
                {TIPOS[k].nome}
              </button>
            ))}
          </div>
          <p className={cn("mt-2 min-h-10 text-center text-[15px] leading-snug", recusada && "font-medium text-ouro")} role="status">
            {recusada ?? (livres.length ? T.kinds[tipo] : T.nowhere)}
          </p>
          <div className="mt-3 flex gap-2 deitado:mt-1">
            {tipo === "mola" && (
              <button type="button" onClick={() => setLado(lado === 1 ? -1 : 1)} className="cut shrink-0 bg-navy px-5 text-[17px] font-medium">
                {T.turn} {lado === 1 ? "→" : "←"}
              </button>
            )}
            <button type="button" disabled={!escolhido || indo} onClick={deixar} className={cn("cut min-h-16 flex-1 deitado:min-h-14 px-4 text-2xl font-semibold", escolhido && !indo ? "bg-ouro text-navy" : "bg-navy text-[17px] text-paper/85")}>
              {escolhido ? T.here : T.pickPlace}
            </button>
          </div>
        </div>
      </div>
      </div>
    </Tela>
  )
}

/** The run, live on this page (the stream's comes seconds later): the room the runner is in, to throw tomatoes at. */
function Assistir({ jogo, room, onde, atira, login }: { jogo: TrapRunGame; room: Room; onde: RoomState["onde"]; atira: boolean; login: string | null }) {
  const pista = useMemo(() => montar(jogo.roteiro!), [jogo.roteiro])
  const sala = Math.min(jogo.roteiro!.length - 1, Math.max(0, Math.floor((onde?.[0] ?? 0) / LARGO)))
  const [jogado, setJogado] = useState<{ x: number; sala: number } | null>(null)
  useEffect(() => {
    if (!jogado) return
    const t = setTimeout(() => setJogado(null), DESCANSA)
    return () => clearTimeout(t)
  }, [jogado])
  return (
    <div className="w-full deitado:max-w-[calc((100dvh-10rem)*2)]">
      <p className="mb-3 text-center text-3xl font-medium tracking-[-0.02em] deitado:mb-1 deitado:text-xl">{com(T.running, { nome: jogo.corre ?? "" })}</p>
      <p className="mb-2 flex justify-between text-[15px] tabular-nums">
        <span>{com(T.room, { n: sala + 1 })}</span>
        {onde && <span>{onde[2]} s</span>}
      </p>
      <Sala
        solidos={pista.solidos}
        sala={sala}
        armadilhas={jogo.armadilhas}
        minhas={login}
        corredor={onde}
        alvo={jogado?.sala === sala ? jogado.x : undefined}
        onTap={atira && !jogado && onde ? (x) => room.throwAt(Math.round((x + sala * LARGO) * 100) / 100) && (setJogado({ x, sala }), vibrar(40)) : undefined}
      />
      <p className="mt-4 min-h-7 deitado:mt-1 text-center text-xl font-medium" role="status">
        {!atira ? "" : !onde ? com(T.wait, { nome: jogo.corre ?? "" }) : jogado ? T.reload : T.throw}
      </p>
      {jogado && <div className="mx-auto mt-2 h-2 max-w-xs bg-navy" aria-hidden="true"><div className="h-full origin-left bg-ouro" style={{ animation: `maldade-tomate ${DESCANSA}ms linear forwards` }} /></div>}
      <style>{"@keyframes maldade-tomate { from { transform: scaleX(0) } }"}</style>
    </div>
  )
}

function Fim({ jogo, login }: { jogo: TrapRunGame; login: string | null }) {
  const eu = jogo.podio?.find((p) => p.login === login)
  const l = (jogo.podio ?? []).filter((p) => p.mortes || p.passes)
  return (
    <div className="w-full text-center">
      <p className="text-5xl font-medium tracking-[-0.03em] break-words">{jogo.venceu ? com(T.lost, { nome: jogo.corre ?? "" }) : T.won}</p>
      {!jogo.venceu && <p className="mt-3 text-[17px] text-paper/85">{com(T.did, { nome: jogo.corre ?? "", n: jogo.rodada })}</p>}
      {Boolean(eu?.mortes) && <p className="mt-3 text-xl font-medium text-ouro">{com(T.you, { n: eu!.mortes === 1 ? "1 vez" : `${eu!.mortes} vezes` })}</p>}
      <ol className="mx-auto mt-7 w-full max-w-sm text-left">
        {l.slice(0, 10).map((p) => (
          <li key={p.login} className={cn("flex items-baseline gap-3 border-b border-paper/25 py-2 text-[17px]", p.login === login && "font-semibold text-ouro")}>
            <span className="min-w-0 flex-1 truncate">{p.login}</span>
            <span className="tabular-nums">{[p.mortes && com(T.got.mortes, { n: p.mortes }), p.passes && com(T.got.passes, { n: p.passes })].filter(Boolean).join(", ")}</span>
          </li>
        ))}
        {!l.length && <li className="text-center text-[17px]">{T.nothing}</li>}
      </ol>
    </div>
  )
}

/** One room of the track, as the rules have it: a cell is a unit, y downwards here. */
function Sala({ solidos, sala, armadilhas, lugares = [], nova, minhas, corredor, alvo, onTap }: { solidos: Set<number>; sala: number; armadilhas: Trap[]; lugares?: Lugar[]; nova?: string; minhas?: string | null; corredor?: RoomState["onde"]; alvo?: number; onTap?: (x: number, y: number) => void }) {
  const x0 = sala * LARGO
  const pisos = []
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < LARGO; x++) if (solidos.has((x0 + x) * 64 + y)) pisos.push(`M${x} ${ALTO - 1 - y}h1.01v1.01h-1.01z`)
  return (
    <svg
      viewBox={`0 0 ${LARGO} ${ALTO}`}
      role="img"
      aria-label={com(T.room, { n: sala + 1 })}
      className={cn("block w-full bg-navy", onTap && "cursor-crosshair")}
      onPointerDown={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        onTap?.(((e.clientX - r.left) / r.width) * LARGO, ALTO - ((e.clientY - r.top) / r.height) * ALTO)
      }}
    >
      <path d={pisos.join("")} className="fill-klein-claro" />
      {lugares.filter((l) => l.id !== nova).map((l) => (
        <circle key={l.id} cx={l.x - x0 + 0.5} cy={ALTO - l.y - 0.5} r="0.3" className="fill-none stroke-ouro" strokeWidth="0.1" strokeDasharray="0.24 0.14" />
      ))}
      {armadilhas.filter((a) => a.sala === sala).map((a) => (
        <g key={`${a.lugar}${a.lugar === nova ? "n" : ""}`} transform={`translate(${a.x - x0} ${ALTO - a.y})`} className={a.lugar === nova || (minhas && a.dono === minhas) ? "text-ouro" : "text-paper"}>
          <Desenho tipo={a.tipo} lado={a.lado} />
        </g>
      ))}
      {alvo !== undefined && <path d={`M${alvo - 0.35} 0.2L${alvo + 0.35} 0.9M${alvo + 0.35} 0.2L${alvo - 0.35} 0.9`} className="stroke-loss" strokeWidth="0.2" />}
      {corredor && Math.floor(corredor[0] / LARGO) === sala && <circle cx={corredor[0] - x0} cy={ALTO - corredor[1] - 0.45} r="0.45" className="fill-ouro stroke-navy transition-all duration-300 ease-linear" strokeWidth="0.12" />}
    </svg>
  )
}

/** A trap from the floor of its cell up (0, 0 is the floor's middle); `mini` keeps it inside the buttons' box. */
function Desenho({ tipo, lado, mini }: { tipo: TrapKind; lado: number; mini?: boolean }) {
  if (tipo === "espinho") return <path fill="currentColor" d="M-.46 0l.15-.62L-.15 0zM-.16 0L0-.74.16 0zM.15 0l.16-.62L.46 0z" />
  if (tipo === "falso") return <path fill="none" stroke="currentColor" strokeWidth=".11" d={mini ? "M-.7-.5h1.4v.6h-1.4zM-.1-.5l-.12.25.3.12-.14.23" : "M-.42.08h.84v.84h-.84zM-.1.08l-.1.3.3.16-.14.38"} />
  if (tipo === "mola") return <path fill="none" stroke="currentColor" strokeWidth=".11" d={`M-.42-.05h.84M-.3-.12l.6-.13-.6-.13.6-.13M-.42-.6h.84M0-.95h${0.55 * lado}m${-0.22 * lado}-.2l${0.22 * lado} .2l${-0.22 * lado} .2`} />
  if (tipo === "martelo") return mini ? <path fill="currentColor" d="M-.06-1.3h.12v.9h-.12zM-.55-.6h1.1v.6h-1.1z" /> : <path fill="currentColor" d="M-.06-1h.12V.55h-.12zM-.42.5h.84v.5h-.84z" />
  if (tipo === "serra") return <g transform={`translate(0 ${mini ? -0.5 : -0.25})`}><path fill="currentColor" d="M0-.5l.13.17.2-.08.02.21.22.02L.49 0l.13.17-.2.08.02.21-.21-.02L.17.62 0 .5l-.17.12-.06-.2-.21.02.02-.21-.2-.08.13-.17-.13-.17.2-.03.02-.21.2.08z" /><circle r=".14" className="fill-navy" /></g>
  return <path fill="currentColor" d="M-.6-.72h.16v.1h.72a.3.3 0 0 1 0 .56h-.1v.14h-.5v-.14h-.12v.1H-.6z" />
}
