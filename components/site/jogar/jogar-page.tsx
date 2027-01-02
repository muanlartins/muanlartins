"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { abrirAudio, tocar, useSomLiberado, useTituloPiscando } from "@/components/site/jogar/avisos"
import { BombaScreen } from "@/components/site/jogar/bomba-screen"
import { DamasScreen } from "@/components/site/jogar/damas-screen"
import { DancaJogo, DancaPronto } from "@/components/site/jogar/danca-screen"
import { DesenhoScreen } from "@/components/site/jogar/desenho-screen"
import { MAOS } from "@/components/site/jogar/maos"
import { CorredorScreen, MaldadeScreen } from "@/components/site/jogar/maldade-screen"
import { QuizScreen } from "@/components/site/jogar/quiz-screen"
import { UltimoDePeScreen } from "@/components/site/jogar/ultimodepe-screen"
import { StopScreen } from "@/components/site/jogar/stop-screen"
import { Aviso, Mao, Tecla, Tela, Tempo, useTeclado, useTeclas, vibrar } from "@/components/site/jogar/tela"
import { Votacao } from "@/components/site/jogar/votacao"
import { PageIntro } from "@/components/site/page-intro"
import { Button, EmptyState, Field, Input, Lattice, SignInButton } from "@/components/site/ui"
import { jogar as T } from "@/content/jogar"
import { keptToken, signIn } from "@/lib/profile"
import { type Answer, type DraughtsGame, type Duel, type Guest, openRoom, type Option, type Room, type RoomState, ROOM_START, SALA_API } from "@/lib/sala"
import { cn } from "@/lib/utils"

const nada = () => () => {}

/** The token of whoever is signed in; in dev, `?como=ana` is anyone (infra/sala/local/servidor.mjs). */
export function lerToken() {
  if (process.env.NODE_ENV === "development") {
    const como = new URLSearchParams(location.search).get("como")
    if (como) return `local:${como.toLowerCase()}`
  }
  return keptToken()
}

const CONVIDADO = "jogar:convidado"
/** Who last played here with only a name: { nome, aparelho }; `nome` is empty after "Trocar de nome". */
function lerConvidado(): Guest | null {
  try {
    const g = JSON.parse(localStorage.getItem(CONVIDADO) ?? "null")
    return typeof g?.nome === "string" && typeof g?.aparelho === "string" ? g : null
  } catch {
    return null
  }
}
function guardarConvidado(nome: string): Guest {
  // (randomUUID needs https; the local page may be on the network's address)
  const aparelho = lerConvidado()?.aparelho ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")
  const g = { nome, aparelho }
  try {
    localStorage.setItem(CONVIDADO, JSON.stringify(g))
  } catch {
    // a private window: they're new again the next time
  }
  return g
}

/** In dev, the test page around the phones (infra/sala/local/servidor.mjs) sends the keys pressed anywhere on it. */
function useTeclasDaMesa() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || parent === window) return
    const ouvir = (e: MessageEvent) => {
      if (!/^http:\/\/(localhost|127\.0\.0\.1):/.test(e.origin) || typeof e.data?.tecla !== "string") return
      dispatchEvent(new KeyboardEvent(e.data.tipo === "keyup" ? "keyup" : "keydown", { key: e.data.tecla, repeat: Boolean(e.data.repeat), cancelable: true }))
    }
    addEventListener("message", ouvir)
    return () => removeEventListener("message", ouvir)
  }, [])
}

/** /jogar: the viewer's side of the live's games. The screen on the live leads; this only shows what to do now. */
export function JogarPage() {
  useTeclasDaMesa()
  const token = useSyncExternalStore(nada, lerToken, () => null)
  const [saiu, setSaiu] = useState(false)
  const nomeGuardado = useSyncExternalStore(nada, () => lerConvidado()?.nome ?? "", () => "")
  // undefined: whoever was here before; null: choosing a name
  const [escolhido, setEscolhido] = useState<Guest | null | undefined>(undefined)
  const [recusa, setRecusa] = useState<RoomState["recusa"]>(null)
  const guardado = useMemo(() => (nomeGuardado ? lerConvidado() : null), [nomeGuardado])
  const convidado = escolhido === undefined ? guardado : escolhido
  if (!SALA_API) {
    return (
      <Moldura>
        <EmptyState>{T.soon}</EmptyState>
      </Moldura>
    )
  }
  if ((!token || saiu) && convidado) {
    const sair = (r: RoomState["recusa"]) => {
      setRecusa(r)
      guardarConvidado("")
      setEscolhido(null)
    }
    return <Sala key={convidado.nome} quem={convidado} onSignedOut={sair} onChangeName={() => sair(null)} />
  }
  if (!token || saiu) {
    return (
      <Moldura>
        <div className="space-y-3">
          <SignInButton platform="twitch" onClick={() => signIn(null, location.pathname)}>
            {T.signIn}
          </SignInButton>
          <p className="max-w-[38rem] text-[13px] text-muted">{T.signInWhy}</p>
        </div>
        <form
          className="flex max-w-[26rem] items-start gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            const nome = String(new FormData(e.currentTarget).get("nome") ?? "").trim()
            if (!nome) return
            setRecusa(null)
            setEscolhido(guardarConvidado(nome))
          }}
        >
          <Field label={T.guest.label} hint={T.guest.hint} error={recusa && T.guest.errors[recusa]} className="flex-1">
            <Input name="nome" maxLength={16} required autoComplete="nickname" />
          </Field>
          <Button type="submit" variant="secondary" className="mt-6">
            {T.guest.enter}
          </Button>
        </form>
      </Moldura>
    )
  }
  return <Sala key={token} quem={token} onSignedOut={(r) => (setRecusa(r), setSaiu(true))} />
}

const Moldura = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-12">
    <PageIntro title={T.title} description={T.description} />
    {children}
  </div>
)

function Sala({ quem, onSignedOut, onChangeName }: { quem: string | Guest; onSignedOut: (recusa: RoomState["recusa"]) => void; onChangeName?: () => void }) {
  const [room, setRoom] = useState<Room | null>(null)
  useEffect(() => {
    const r = openRoom(quem)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the socket can only open in the browser
    setRoom(r)
    return () => r.close()
  }, [quem])
  const sairRef = useRef(onSignedOut)
  useEffect(() => {
    sairRef.current = onSignedOut
  })
  const s = useSyncExternalStore(room?.subscribe ?? nada, room?.get ?? (() => ROOM_START), () => ROOM_START)
  useEffect(() => {
    if (s.link === "sem-login") sairRef.current(s.recusa)
  }, [s.link, s.recusa])
  useTelaAcesa(s.aberta)
  useSomLiberado()

  // whoever runs plays on their own page: a connection that drops, or the live's screen reloading, doesn't stop them
  if (s.jogo?.tipo === "maldade" && s.jogo.corro && room) return <CorredorScreen key={s.jogo.id} jogo={s.jogo} room={room} />
  if (s.link === "ligada" && s.aberta && s.jogo?.tipo === "maldade" && room) return <MaldadeScreen key={s.jogo.id} jogo={s.jogo} room={room} onde={s.onde} negada={s.negada} />
  if (s.link === "ligada" && s.aberta && s.jogo?.tipo === "quiz" && room) return <QuizScreen key={s.jogo.id} jogo={s.jogo} answer={room.answer} />
  if (s.link === "ligada" && s.aberta && s.jogo?.tipo === "bomba" && room) return <BombaScreen key={s.jogo.id} jogo={s.jogo} room={room} login={s.login} digita={s.digita} />
  if (s.link === "ligada" && s.aberta && s.jogo?.tipo === "desenho" && room) return <DesenhoScreen key={s.jogo.id} jogo={s.jogo} room={room} login={s.login} palpites={s.palpites} />
  if (s.link === "ligada" && s.aberta && s.jogo?.tipo === "stop" && room) return <StopScreen key={s.jogo.id} jogo={s.jogo} room={room} login={s.login} />
  if (s.link === "ligada" && s.aberta && s.jogo?.tipo === "ultimodepe" && room) return <UltimoDePeScreen key={s.jogo.id} jogo={s.jogo} room={room} login={s.login} />
  if (s.link === "ligada" && s.aberta && s.jogo?.tipo === "damas" && room) {
    const fila = <Fila s={s} want={room.want} />
    if (s.jogo.fase === "chamada" && s.jogo.eu >= 0) return <DamasChamado key={s.jogo.id} jogo={s.jogo} answer={room.answer} />
    return <DamasScreen key={s.jogo.id} jogo={s.jogo} answer={room.answer} fila={fila} />
  }
  if (s.link === "ligada" && s.aberta && s.jogo && "lutadores" in s.jogo && s.jogo.tipo !== "damas" && room) return <Jogo key={`${s.jogo.id}:${s.jogo.rodada}`} jogo={s.jogo} answer={room.answer} fila={<Fila s={s} want={room.want} />} />
  const naSala = s.link === "ligada" && s.aberta && room
  const lugar = s.quero ? s.querem.indexOf(s.login ?? "") + 1 : 0
  const caixa = !s.aberta ? T.closed : lugar ? { title: lugar === 1 ? T.line.first : T.line.place.replace("{n}", String(lugar)), text: T.line.text } : T.waiting
  return (
    <Moldura>
      {naSala && <Votacao s={s} vote={room.vote} />}
      <div className="cut relative overflow-hidden bg-klein px-6 py-16 text-center text-paper" role="status">
        <Lattice />
        <div className="relative">
          <p className="text-2xl font-medium tracking-[-0.02em]">{s.link === "ligando" ? T.connecting : s.link === "caiu" ? T.lost : caixa.title}</p>
          {s.link === "ligada" && <p className="mt-2 text-[15px] text-paper/80">{caixa.text}</p>}
          {naSala && (
            <div className="mt-8">
              <Fila s={s} want={room.want} />
              <p className="mt-6 text-[15px]">
                {s.assiste ? T.room.watching : T.room.ready}{" "}
                <button type="button" onClick={() => room.watch(!s.assiste)} className="min-h-11 font-medium underline underline-offset-4">
                  {s.assiste ? T.room.play : T.room.watch}
                </button>
              </p>
            </div>
          )}
          {s.link === "ligada" && s.login && <p className="mt-6 text-[13px] text-paper/80">{s.login}</p>}
        </div>
      </div>
      {naSala && <NaSala s={s} />}
      {onChangeName && (
        <Button variant="quiet" onClick={onChangeName}>
          {T.guest.change}
        </Button>
      )}
    </Moldura>
  )
}

/** Asking to be called, or giving up: the live's list shows who's waiting. */
function Fila({ s, want }: { s: RoomState; want: (sim: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={s.quero}
      onClick={() => {
        abrirAudio()
        want(!s.quero)
        vibrar(40)
      }}
      className={cn("cut min-h-14 px-8 py-4 text-xl font-medium", s.quero ? "bg-navy text-paper" : "bg-ouro text-navy")}
    >
      {s.quero ? T.line.leave : T.line.want}
    </button>
  )
}

/** Who's here: those waiting to play first, in their order. */
function NaSala({ s }: { s: RoomState }) {
  const gente = [...s.querem, ...s.gente.filter((g) => !s.querem.includes(g))]
  return (
    <section>
      <h2 className="text-xl font-medium tracking-[-0.02em]">
        {T.line.room} <span className="text-muted tabular-nums">{gente.length}</span>
      </h2>
      <ul className="mt-4 grid gap-x-8 sm:grid-cols-2">
        {gente.map((g, i) => (
          <li key={g} className="flex items-baseline gap-3 border-b border-line py-2.5 text-[15px]">
            <span className={cn("min-w-0 truncate", g === s.login && "font-medium")}>{g}</span>
            {g === s.login && <span className="text-[13px] text-muted">{T.line.you}</span>}
            {i < s.querem.length && (
              <span className="ml-auto shrink-0 text-[13px] text-muted tabular-nums">
                {i + 1}º, {T.line.wants}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Keeps the phone's screen on while there may be a call to play. */
function useTelaAcesa(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return
    let trava: WakeLockSentinel | null = null
    let vivo = true
    const pedir = () => {
      if (document.visibilityState !== "visible") return
      navigator.wakeLock.request("screen").then(
        (t) => (vivo ? (trava = t) : void t.release()),
        () => {},
      )
    }
    pedir()
    document.addEventListener("visibilitychange", pedir)
    return () => {
      vivo = false
      document.removeEventListener("visibilitychange", pedir)
      void trava?.release()
    }
  }, [on])
}

/** Being called: the page rings, vibrates and blinks its title until they say they're there. */
function useChamado(chamado: boolean, pronto: boolean) {
  useEffect(() => {
    if (!chamado) return
    tocar("chamado")
    vibrar([200, 100, 200, 100, 400])
  }, [chamado])
  useTituloPiscando(chamado && !pronto ? T.calledTab : null)
}

/** Called to the draughts' table. */
function DamasChamado({ jogo, answer }: { jogo: DraughtsGame; answer: (a: Answer) => boolean }) {
  useChamado(true, jogo.prontos[jogo.eu])
  return (
    <Tela>
      <p className="text-center text-[13px] text-paper/80">{T.names.damas}</p>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center" aria-live="polite">
        <Chamado jogo={jogo} answer={answer} />
      </div>
    </Tela>
  )
}

/** One round, over the whole screen: nothing else to touch by mistake. */
function Jogo({ jogo, answer, fila }: { jogo: Duel; answer: (a: Answer) => boolean; fila: React.ReactNode }) {
  const { fase, tipo, eu } = jogo
  const luta = eu >= 0
  const chamado = fase === "chamada" && luta
  useChamado(chamado, jogo.prontos[eu])
  const escolhe = fase === "escolha" && luta
  useEffect(() => {
    if (!escolhe) return
    tocar("vale")
    vibrar(60)
  }, [escolhe])

  if (tipo === "reflexo" && luta && (fase === "espera" || fase === "sinal")) return <Gatilho jogo={jogo} answer={answer} />
  if (tipo === "ritmo" && luta && fase === "tocando") return <DancaJogo jogo={jogo} answer={answer} />
  let corpo: React.ReactNode
  if (fase === "chamada" && tipo === "ritmo" && luta) corpo = <DancaPronto jogo={jogo} answer={answer} />
  else if (chamado) corpo = <Chamado jogo={jogo} answer={answer} />
  else if (fase === "escolha" && tipo === "segredo" && luta) corpo = <Escolha jogo={jogo} answer={answer} />
  else if (fase === "tocando" && !luta) corpo = <Voto jogo={jogo} answer={answer} />
  else if (fase === "revelada") corpo = <Aviso titulo={T.look.title} texto={T.look.text} />
  else if (fase === "placar" || fase === "fim") corpo = <Resultado jogo={jogo} />
  else corpo = <Aviso titulo={T.watching} />

  return (
    <Tela>
      <Placar jogo={jogo} />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center" aria-live="polite">
        {corpo}
      </div>
      {!luta && fase !== "tocando" && <div className="flex justify-center pb-4">{fila}</div>}
      {fase === "escolha" && jogo.fecha && <Tempo key={jogo.rodada} fecha={jogo.fecha} />}
    </Tela>
  )
}

/** Called: who against, how it's played, and the button that tells the live they're here (and turns the sound on). */
function Chamado({ jogo, answer }: { jogo: Duel | DraughtsGame; answer: (a: Answer) => boolean }) {
  const teclado = useTeclado()
  const [tocou, setTocou] = useState(false)
  const outro = jogo.lutadores[1 - jogo.eu]
  const pronto = jogo.prontos[jogo.eu] || tocou
  function confirmar() {
    abrirAudio()
    if (pronto || !answer({ pronto: true })) return
    setTocou(true)
    vibrar(40)
  }
  useTeclas(pronto ? null : [[" ", "enter"]], confirmar)
  return (
    <div className="flex w-full flex-col gap-6 text-center">
      <p className="text-6xl font-semibold tracking-[-0.03em] text-ouro">{T.called}</p>
      <p className="text-2xl font-medium break-words">{T.against.replace("{nome}", outro)}</p>
      <p className="mx-auto max-w-[24rem] text-[17px] text-paper/85">{(teclado ? T.howKeys : T.how)[jogo.nome]}</p>
      <button type="button" aria-pressed={pronto} onClick={confirmar} className={cn("cut px-6 py-6 text-2xl font-medium", pronto ? "bg-ouro text-navy" : "bg-paper text-klein")}>
        {pronto ? T.isReady : teclado ? T.readyKeys : T.ready}
      </button>
      <p className="min-h-6 text-[15px] text-paper/85">{pronto && (jogo.prontos[1 - jogo.eu] ? T.bothReady : T.waitingOther.replace("{nome}", outro))}</p>
    </div>
  )
}

function Placar({ jogo, claro = false }: { jogo: Duel; claro?: boolean }) {
  const meu = claro ? "underline decoration-2 underline-offset-4" : "text-ouro"
  return (
    <div className="text-center">
      <p className={cn("text-[13px]", !claro && "text-paper/80")}>{T.names[jogo.nome]}</p>
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-[17px] font-medium">
        <span className={cn("truncate text-right", jogo.eu === 0 && meu)}>{jogo.lutadores[0]}</span>
        <span className="text-2xl font-semibold tabular-nums">{jogo.tipo === "ritmo" ? "×" : `${jogo.pontos[0]}–${jogo.pontos[1]}`}</span>
        <span className={cn("truncate text-left", jogo.eu === 1 && meu)}>{jogo.lutadores[1]}</span>
      </div>
    </div>
  )
}

function Escolha({ jogo, answer }: { jogo: Duel; answer: (a: Answer) => boolean }) {
  const [tocou, setTocou] = useState<Option | null>(null)
  const minha = (jogo.minha as Option | null) ?? tocou
  const teclado = useTeclado()
  const opcoes = Object.keys(MAOS) as Option[]
  function escolher(o: Option) {
    if (minha || !answer({ valor: o })) return
    setTocou(o)
    vibrar(40)
  }
  useTeclas(minha ? null : [["1"], ["2"], ["3"]], (i) => escolher(opcoes[i]))
  return (
    <div className="flex w-full flex-1 flex-col justify-center gap-3 py-5">
      <p className="mb-1 text-center text-xl font-medium">{minha ? T.picked : T.pick}</p>
      {opcoes.map((o, i) => (
        <button
          key={o}
          type="button"
          disabled={!!minha}
          aria-pressed={minha === o}
          onClick={() => escolher(o)}
          className={cn(
            "cut flex max-h-40 flex-1 items-center gap-6 px-8 text-left text-3xl font-medium transition-colors",
            minha === o ? "bg-ouro text-navy" : "bg-paper text-klein",
            minha && minha !== o && "opacity-30",
          )}
        >
          <Mao qual={o} className="h-24 w-24 shrink-0" />
          {T.options[o]}
          {teclado && <Tecla className="ml-auto">{i + 1}</Tecla>}
        </button>
      ))}
    </div>
  )
}

function Voto({ jogo, answer }: { jogo: Duel; answer: (a: Answer) => boolean }) {
  const teclado = useTeclado()
  const votar = (i: number) => answer({ valor: i as 0 | 1 }) && vibrar(40)
  useTeclas([["1"], ["2"]], votar)
  return (
    <div className="flex w-full flex-1 flex-col justify-center gap-3 py-5">
      <p className="mb-1 text-center text-xl font-medium">{T.vote}</p>
      {jogo.lutadores.map((nome, i) => (
        <button
          key={nome}
          type="button"
          aria-pressed={jogo.minha === i}
          onClick={() => votar(i)}
          className={cn("cut flex max-h-56 flex-1 items-center justify-center gap-5 px-6 text-3xl font-medium transition-colors", jogo.minha === i ? "bg-ouro text-navy" : "bg-paper text-klein")}
        >
          {teclado && <Tecla>{i + 1}</Tecla>}
          <span className="truncate">{nome}</span>
        </button>
      ))}
      <p className="h-5 text-center text-[13px] text-paper/80">{jogo.minha !== null && T.voted}</p>
    </div>
  )
}

/** How long into a round a touch is forgiven: a finger still there from the screen before. No signal comes this soon. */
const DEDO_SOLTO = 2500

/**
 * The western duel's trigger: the whole screen. The time runs from the frame that shows the signal to the touch, both on
 * this phone, so nobody's network or the live's delay counts. The signal is all here too (yellow, sound, vibration): the
 * live's bell comes seconds later.
 */
function Gatilho({ jogo, answer }: { jogo: Duel; answer: (a: Answer) => boolean }) {
  const pode = jogo.fase === "sinal"
  const teclado = useTeclado()
  const abriu = useRef(Infinity)
  const mostrou = useRef<number | null>(null)
  const atirou = useRef(false)
  const [tiro, setTiro] = useState<number | "queimou" | null>(null)
  const [calma, setCalma] = useState(false)
  const feito = tiro ?? (jogo.minha as number | "queimou" | null)

  useEffect(() => {
    abriu.current = performance.now()
  }, [])
  // a layout effect, so this frame is the one that paints the yellow: an effect after it would start the clock a frame
  // or more late, and take that off the fastest
  useLayoutEffect(() => {
    if (!pode) return
    mostrou.current = performance.now()
    const q = requestAnimationFrame(() => {
      mostrou.current = performance.now()
      tocar("sinal")
      vibrar(350)
    })
    return () => cancelAnimationFrame(q)
  }, [pode])
  useEffect(() => {
    if (!calma) return
    const t = setTimeout(() => setCalma(false), 1100)
    return () => clearTimeout(t)
  }, [calma])

  function atirar(quando: number) {
    if (atirou.current || feito !== null) return
    const desde = mostrou.current
    if (desde === null && performance.now() - abriu.current < DEDO_SOLTO) return setCalma(true)
    // yellow already here: it counts, however fast
    const tempo = desde === null ? null : Math.max(1, quando - desde)
    if (!answer(tempo === null ? { antes: true } : { tempo })) return
    atirou.current = true
    setTiro(tempo === null ? "queimou" : Math.round(tempo))
  }
  const atirarRef = useRef(atirar)
  useEffect(() => {
    atirarRef.current = atirar
  })
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.key !== " " && e.key !== "Enter") || e.repeat) return
      e.preventDefault()
      atirarRef.current(e.timeStamp)
    }
    addEventListener("keydown", tecla)
    return () => removeEventListener("keydown", tecla)
  }, [])

  const amarelo = pode && feito === null
  return (
    <Tela onPointerDown={(e) => atirar(e.timeStamp)} className={cn("cursor-pointer", amarelo ? "bg-ouro text-navy" : feito === null && "bg-navy")}>
      <Placar jogo={jogo} claro={amarelo} />
      <div className="flex flex-1 flex-col items-center justify-center" role="status">
        {feito === "queimou" ? (
          <Aviso titulo={T.tooSoon} texto={T.look.text} />
        ) : feito !== null ? (
          <Aviso titulo={T.shot} texto={`${tempoDe(feito, null)}. ${T.look.text}`} />
        ) : pode ? (
          <p className="jogar-atira text-[min(25vw,11rem)] leading-none font-bold tracking-[-0.04em]">{T.shoot}</p>
        ) : (
          <Aviso titulo={calma ? T.tooEager : T.steady} texto={teclado ? T.steadyKeys : T.steadyHint} />
        )}
      </div>
      {feito === null && !pode && <p className="pb-4 text-center text-[15px] text-paper/85">{T.steadyLive}</p>}
      <style>{"@keyframes jogar-atira { from { transform: scale(1.5) } } @media (prefers-reduced-motion: no-preference) { .jogar-atira { animation: jogar-atira 0.18s ease-out } }"}</style>
    </Tela>
  )
}

/** `outro`: the other one's: whoever waited while they shot too soon didn't miss anything. */
const tempoDe = (t: number | "queimou" | null, outro: number | "queimou" | null) => (t === "queimou" ? "antes da hora" : t === null ? (outro === "queimou" ? "esperou" : "não atirou") : `${(t / 1000).toFixed(3).replace(".", ",")} s`)

function Resultado({ jogo }: { jogo: Duel }) {
  const { resultado: r, eu, lutadores, fase, nome } = jogo
  if (!r) return null
  const fim = fase === "fim"
  const ganhou = r.vencedor
  const titulo =
    ganhou === null ? (fim ? T.final.tie : T.tie) : ganhou === eu ? (fim ? T.final.me : T.won) : (fim ? T.final.other : T.lost_).replace("{nome}", lutadores[ganhou])
  return (
    <div className="w-full text-center">
      <p className="text-4xl font-medium tracking-[-0.03em] break-words">{titulo}</p>
      <div className="mt-8 grid grid-cols-2 gap-4">
        {lutadores.map((l, i) => (
          <div key={l} className={cn("flex flex-col items-center gap-3", ganhou !== null && ganhou !== i && (r.escolhas ? "opacity-60" : "text-paper/75"))}>
            {r.escolhas && <Mao qual={r.escolhas[i]} className={cn("h-24 w-24", i === 1 && "-scale-x-100")} />}
            <span className="text-xl font-medium tabular-nums">
              {r.escolhas ? T.options[r.escolhas[i]] : r.tempos ? tempoDe(r.tempos[i], r.tempos[1 - i]) : r.placar ? r.placar[i].pontos.toLocaleString("pt-BR") : nome}
            </span>
            {r.placar && (
              <span className="text-[13px] text-paper/85 tabular-nums">
                {T.dance.hits.replace("{n}", String(r.placar[i].perfeito + r.placar[i].bom)).replace("{total}", String(r.placar[i].notas))}
                <br />
                {T.dance.best.replace("{n}", String(r.placar[i].maior))}
              </span>
            )}
            {r.favorito === i && <span className="cut bg-ouro px-3 py-1 text-[13px] font-medium text-navy">{T.dance.favourite}</span>}
            {r.sorteadas?.[i] && <span className="text-[13px] text-paper/80">no sorteio</span>}
          </div>
        ))}
      </div>
    </div>
  )
}
