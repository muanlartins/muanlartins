"use client"

import { useEffect, useRef, useState } from "react"
import { tocar } from "@/components/site/jogar/avisos"
import { Aviso, Tela, Tempo, useTeclas, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { Answer, QuizGame } from "@/lib/sala"
import { cn } from "@/lib/utils"

const T = jogar.quiz
/** The live's platforms (public/stream/jogos/quiz.js): the same letters and colours. */
export const LETRAS = ["A", "B", "C", "D"]
export const CORES = ["#ffd166", "#ff8a7a", "#5fd6ac", "#85a7ff"]
const numero = new Intl.NumberFormat("pt-BR")
const preencher = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))

/** The quiz on the phone: the question to read, the answers to touch, and how it went once the live has shown it. */
export function QuizScreen({ jogo, answer }: { jogo: QuizGame; answer: (a: Answer) => boolean }) {
  const { fase, pergunta: p, minha } = jogo
  const abriu = fase === "escolha" && minha === null
  useEffect(() => {
    if (!abriu) return
    tocar("vale")
    vibrar(60)
  }, [abriu])
  let corpo: React.ReactNode
  if (fase === "chamada") corpo = <Aviso titulo={T.ready.title} texto={T.ready.text} />
  else if (fase === "leitura") corpo = <Aviso titulo={T.read} texto={p?.dobro ? T.double : p?.tipo === "numero" ? T.number : T.clock} />
  else if (fase === "escolha" && p) corpo = <Resposta key={jogo.rodada} jogo={jogo} answer={answer} />
  else if (fase === "revelada") corpo = <Aviso titulo={minha === null ? T.late : jogar.look.title} texto={jogar.look.text} />
  else corpo = <Como jogo={jogo} />
  return (
    <Tela>
      <div className="flex items-baseline justify-between text-[15px]">
        <span className="font-medium">{jogo.rodada ? `${jogo.rodada} de ${jogo.total}` : jogo.titulo}</span>
        <span className="font-medium tabular-nums">{preencher(T.points, { n: numero.format(jogo.pontos) })}</span>
      </div>
      {p && fase !== "placar" && fase !== "fim" && <p className="mt-4 text-center text-2xl leading-tight font-medium text-balance">{p.texto}</p>}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center" aria-live="polite">
        {corpo}
      </div>
      {fase === "escolha" && jogo.fecha && <Tempo key={jogo.rodada} fecha={jogo.fecha} />}
    </Tela>
  )
}

function Resposta({ jogo, answer }: { jogo: QuizGame; answer: (a: Answer) => boolean }) {
  const p = jogo.pergunta!
  const [tocou, setTocou] = useState<number | null>(null)
  const [texto, setTexto] = useState("")
  const minha = jogo.minha ?? tocou
  // timed here, from the frame that shows the options: nobody's network counts
  const mostrou = useRef<number | null>(null)
  useEffect(() => {
    const q = requestAnimationFrame(() => (mostrou.current = performance.now()))
    return () => cancelAnimationFrame(q)
  }, [])
  function mandar(valor: number, quando: number) {
    if (minha !== null || !answer({ valor, tempo: Math.max(0, quando - (mostrou.current ?? quando)) })) return
    setTocou(valor)
    vibrar(40)
  }
  // on a computer: the platforms' letters, or their numbers
  useTeclas(p.tipo === "numero" || minha !== null ? null : (p.opcoes ?? []).map((_, i) => [LETRAS[i].toLowerCase(), String(i + 1)]), mandar)

  if (p.tipo === "numero") {
    const valor = texto.trim() === "" ? NaN : Number(texto.replace(/\./g, "").replace(",", "."))
    return (
      <form
        className="flex w-full flex-col gap-4 py-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (Number.isFinite(valor)) mandar(valor, e.timeStamp)
        }}
      >
        <p className="text-center text-[15px]">{minha === null ? T.number : T.sent}</p>
        <input
          autoFocus
          inputMode="decimal"
          autoComplete="off"
          aria-label={p.texto}
          value={minha === null ? texto : numero.format(minha)}
          disabled={minha !== null}
          onChange={(e) => setTexto(e.target.value.replace(/[^\d.,-]/g, "").slice(0, 14))}
          className="cut w-full bg-paper px-6 py-6 text-center text-6xl font-semibold text-navy tabular-nums select-text disabled:bg-ouro"
        />
        {minha === null && (
          <button type="submit" disabled={!Number.isFinite(valor)} className="cut bg-ouro py-5 text-2xl font-semibold text-navy disabled:opacity-40">
            {T.send}
          </button>
        )}
      </form>
    )
  }
  return (
    <div className="flex w-full flex-1 flex-col justify-center gap-3 py-5">
      {p.opcoes?.map((o, i) => (
        <button
          key={i}
          type="button"
          disabled={minha !== null}
          aria-pressed={minha === i}
          onClick={(e) => mandar(i, e.timeStamp)}
          style={{ backgroundColor: CORES[i] }}
          className={cn("cut flex max-h-36 min-h-0 flex-1 items-center gap-5 px-6 text-left text-navy transition-opacity", minha !== null && minha !== i && "opacity-25")}
        >
          <b className="text-4xl">{LETRAS[i]}</b>
          <span className="text-2xl leading-tight font-medium text-balance">{o}</span>
        </button>
      ))}
      <p className="h-6 text-center text-[15px]">{minha !== null && T.sent}</p>
    </div>
  )
}

function Como({ jogo }: { jogo: QuizGame }) {
  const { resultado: r, pergunta: p, fase } = jogo
  const acertou = r?.acertou
  useEffect(() => {
    if (acertou) vibrar([60, 50, 60])
  }, [acertou])
  if (!r || !p) return <Aviso titulo={jogar.watching} />
  const certa = p.tipo === "numero" ? numero.format(r.certa) : (p.opcoes?.[r.certa] ?? "")
  const titulo = r.acertou === null ? T.none : r.acertou ? (p.tipo === "numero" ? T.closest : T.right) : p.tipo === "numero" ? preencher(T.answer, { resposta: certa }) : T.wrong
  return (
    <div className="w-full text-center">
      <p className="text-5xl font-medium tracking-[-0.03em] text-balance">{titulo}</p>
      {!(p.tipo === "numero" && r.acertou === false) && <p className="mt-3 text-[17px]">{preencher(T.answer, { resposta: certa })}</p>}
      {r.ganho > 0 && <p className="mt-8 text-6xl font-semibold text-ouro tabular-nums">+{numero.format(r.ganho)}</p>}
      {r.lugar !== null && (
        <p className="cut mx-auto mt-8 w-fit bg-paper px-7 py-4 text-3xl font-semibold text-navy tabular-nums">{preencher(T.place, { lugar: r.lugar, gente: r.gente })}</p>
      )}
      <p className="mt-4 h-6 text-[15px]">{fase === "fim" ? preencher(T.end, { n: r.certas, total: jogo.total }) : r.seq >= 2 && preencher(T.run, { n: r.seq })}</p>
    </div>
  )
}
