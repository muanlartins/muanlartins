"use client"

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { DancaJogo, DancaPronto } from "@/components/site/jogar/danca-screen"
import { MAOS } from "@/components/site/jogar/maos"
import { QuizScreen } from "@/components/site/jogar/quiz-screen"
import { Aviso, Mao, Tecla, Tela, Tempo, useTeclado, useTeclas, vibrar } from "@/components/site/jogar/tela"
import { PageIntro } from "@/components/site/page-intro"
import { Button, EmptyState, Field, Input, Lattice, SignInButton } from "@/components/site/ui"
import { jogar as T } from "@/content/jogar"
import { keptToken, signIn } from "@/lib/profile"
import { type Answer, type Duel, type Guest, openRoom, type Option, type Room, type RoomState, ROOM_START, SALA_API } from "@/lib/sala"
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
  return <Sala key={token} quem={token} onSignedOut={() => setSaiu(true)} />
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

  if (s.link === "ligada" && s.aberta && s.jogo?.tipo === "quiz" && room) return <QuizScreen key={s.jogo.id} jogo={s.jogo} answer={room.answer} />
  if (s.link === "ligada" && s.aberta && s.jogo && s.jogo.tipo !== "quiz" && room) return <Jogo key={`${s.jogo.id}:${s.jogo.rodada}`} jogo={s.jogo} answer={room.answer} />
  const caixa = s.aberta ? T.waiting : T.closed
  return (
    <Moldura>
      <div className="cut relative overflow-hidden bg-klein px-6 py-16 text-center text-paper" role="status">
        <Lattice />
        <div className="relative">
          <p className="text-2xl font-medium tracking-[-0.02em]">{s.link === "ligando" ? T.connecting : s.link === "caiu" ? T.lost : caixa.title}</p>
          {s.link === "ligada" && <p className="mt-2 text-[15px] text-paper/80">{caixa.text}</p>}
          {s.link === "ligada" && s.login && <p className="mt-6 text-[13px] text-paper/80">{s.login}</p>}
        </div>
      </div>
      {onChangeName && (
        <Button variant="quiet" onClick={onChangeName}>
          {T.guest.change}
        </Button>
      )}
    </Moldura>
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

/** One round, over the whole screen: nothing else to touch by mistake. */
function Jogo({ jogo, answer }: { jogo: Duel; answer: (a: Answer) => boolean }) {
  const teclado = useTeclado()
  const { fase, tipo, eu } = jogo
  const luta = eu >= 0
  const chamado = fase === "chamada" && luta
  useEffect(() => {
    if (chamado) vibrar([120, 80, 120])
  }, [chamado])

  if (tipo === "reflexo" && luta && (fase === "espera" || fase === "sinal")) return <Gatilho jogo={jogo} answer={answer} />
  if (tipo === "ritmo" && luta && fase === "tocando") return <DancaJogo jogo={jogo} answer={answer} />
  let corpo: React.ReactNode
  if (fase === "chamada" && tipo === "ritmo" && luta) corpo = <DancaPronto jogo={jogo} answer={answer} />
  else if (fase === "chamada") {
    corpo = <Aviso titulo={luta ? T.called : T.watching} texto={luta ? (teclado ? T.howKeys : T.how)[jogo.nome] : undefined} />
  } else if (fase === "escolha" && tipo === "segredo" && luta) corpo = <Escolha jogo={jogo} answer={answer} />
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
      {fase === "escolha" && jogo.fecha && <Tempo key={jogo.rodada} fecha={jogo.fecha} />}
    </Tela>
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

/**
 * The western duel's trigger: the whole screen. The time runs from the frame that shows the signal to the touch, both on
 * this phone, so nobody's network or the live's delay counts.
 */
function Gatilho({ jogo, answer }: { jogo: Duel; answer: (a: Answer) => boolean }) {
  const pode = jogo.fase === "sinal"
  const teclado = useTeclado()
  const mostrou = useRef<number | null>(null)
  const atirou = useRef(false)
  const [tiro, setTiro] = useState<number | "queimou" | null>(null)
  const feito = tiro ?? (jogo.minha as number | "queimou" | null)

  useEffect(() => {
    if (!pode) return
    const q = requestAnimationFrame(() => {
      mostrou.current = performance.now()
      vibrar(60)
    })
    return () => cancelAnimationFrame(q)
  }, [pode])

  function atirar(quando: number) {
    if (atirou.current || feito !== null) return
    const desde = mostrou.current
    const tempo = desde === null ? null : quando - desde
    if (!answer(tempo === null || tempo < 0 ? { antes: true } : { tempo })) return
    atirou.current = true
    setTiro(tempo === null || tempo < 0 ? "queimou" : Math.round(tempo))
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
    <Tela onPointerDown={(e) => atirar(e.timeStamp)} className={cn("cursor-pointer", amarelo && "bg-ouro text-navy")}>
      <Placar jogo={jogo} claro={amarelo} />
      <div className="flex flex-1 flex-col items-center justify-center" role="status">
        {feito === "queimou" ? (
          <Aviso titulo={T.tooSoon} />
        ) : feito !== null ? (
          <Aviso titulo={T.shot} texto={T.look.text} />
        ) : pode ? (
          <p className="text-7xl font-bold tracking-[-0.03em]">{T.shoot}</p>
        ) : (
          <Aviso titulo={T.steady} texto={teclado ? T.steadyKeys : T.steadyHint} />
        )}
      </div>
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
