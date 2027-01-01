"use client"

import { useEffect, useRef, useState } from "react"
import { abrirAudio, tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { Aviso, Tela, Tempo, useEspaco, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { Room, StopGame, StopItem } from "@/lib/sala"
import { cn } from "@/lib/utils"

const T = jogar.stop
const com = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
const MESAS = 20
const RESPOSTA_MAX = 32
const nua = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()
const serve = (t: string, letra: string) => nua(t).startsWith(letra.toLowerCase())

/** STOP on the phone: the sheet to fill in, then the vote on everyone's answers. */
export function StopScreen({ jogo, room, login }: { jogo: StopGame; room: Room; login: string | null }) {
  const { fase } = jogo
  const { estilo, baixa } = useEspaco()
  const escreve = (fase === "escrevendo" || fase === "parou") && jogo.jogo
  useTituloPiscando(fase === "escrevendo" && jogo.jogo ? `${T.letter} ${jogo.letra}!` : null)
  useEffect(() => {
    if (fase === "escrevendo") {
      tocar("vale")
      vibrar([90, 50, 90])
    } else if (fase === "parou") {
      tocar("stop")
      vibrar([200, 80, 200])
    }
  }, [fase, jogo.rodada])

  // (one sheet from the letter to the end of the five seconds: nothing typed is lost when somebody shouts)
  if (escreve) return <Folha key={jogo.rodada} jogo={jogo} room={room} login={login} estilo={estilo} baixa={baixa} />
  if (fase === "correcao" || fase === "pontuada") return <Votar jogo={jogo} room={room} login={login} />
  let corpo: React.ReactNode
  if (fase === "chamada") corpo = <Entrada jogo={jogo} room={room} />
  else if (fase === "letra") corpo = <Aviso titulo={T.drawing.title} texto={jogo.jogo ? T.drawing.text : com(T.round, { n: jogo.rodada, total: jogo.total })} />
  else if (fase === "escrevendo" || fase === "parou")
    corpo = (
      <div className="text-center">
        <p className="text-[17px]">{T.letter}</p>
        <p className="text-9xl leading-none font-bold">{jogo.letra}</p>
        <p className="mx-auto mt-6 max-w-[22rem] text-[17px]">{T.others}</p>
      </div>
    )
  else corpo = <Placar jogo={jogo} login={login} />
  return (
    <Tela>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto" aria-live="polite">
        {corpo}
      </div>
    </Tela>
  )
}

function Entrada({ jogo, room }: { jogo: StopGame; room: Room }) {
  const cheia = !jogo.jogo && jogo.mesa.length >= MESAS
  return (
    <div className="flex w-full flex-col gap-5 text-center">
      <p className="text-5xl font-medium tracking-[-0.03em] text-balance">{jogo.jogo ? T.in : T.call}</p>
      <p className="mx-auto max-w-[24rem] text-[17px]">{jogo.jogo ? T.inHint : cheia ? T.full : T.how}</p>
      <button
        type="button"
        aria-pressed={jogo.jogo}
        disabled={cheia}
        onClick={() => {
          abrirAudio()
          room.answer({ pronto: !jogo.jogo })
          vibrar(40)
        }}
        className={cn("cut px-6 py-6 text-2xl font-medium disabled:opacity-40", jogo.jogo ? "bg-navy text-paper" : "bg-ouro text-navy")}
      >
        {jogo.jogo ? T.leave : T.join}
      </button>
      <p className="text-[15px]">{com(T.tables, { n: jogo.mesa.length })}</p>
      <p className="text-[15px] break-words text-paper/85">{jogo.mesa.join(", ")}</p>
    </div>
  )
}

/** The sheet: five lines on one letter, sent as they're written, and the button that stops everyone. */
function Folha({ jogo, room, login, estilo, baixa }: { jogo: StopGame; room: Room; login: string | null; estilo?: React.CSSProperties; baixa: boolean }) {
  const letra = jogo.letra ?? ""
  const [linhas, setLinhas] = useState(() => jogo.categorias.map((_, i) => jogo.minhas?.[i] ?? ""))
  const campos = useRef<(HTMLInputElement | null)[]>([])
  const agora = useRef(linhas)
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined)
  const parou = jogo.fase === "parou"
  const { fecha } = jogo
  useEffect(() => {
    campos.current[0]?.focus({ preventScroll: true })
    return () => clearTimeout(espera.current)
  }, [])
  // the last word on everything, just before the time is up
  useEffect(() => {
    if (fecha === null) return
    const t = setTimeout(() => room.answer({ respostas: agora.current }), Math.max(0, fecha - performance.now() - 250))
    return () => clearTimeout(t)
  }, [fecha, room])
  function escrever(i: number, texto: string) {
    const novas = linhas.map((l, k) => (k === i ? texto.slice(0, RESPOSTA_MAX) : l))
    setLinhas(novas)
    agora.current = novas
    clearTimeout(espera.current)
    espera.current = setTimeout(() => room.answer({ respostas: agora.current }), parou ? 250 : 900)
  }
  const faltam = linhas.filter((l) => !serve(l, letra)).length
  function gritar() {
    if (faltam || parou) return
    clearTimeout(espera.current)
    if (room.answer({ respostas: linhas, stop: true })) vibrar(200)
  }
  return (
    <Tela style={estilo} className={cn(baixa && "p-3", parou && "bg-loss")}>
      <div className="flex items-center gap-4">
        <p className={cn("cut grid shrink-0 place-items-center bg-ouro leading-none font-bold text-navy", baixa ? "h-12 w-12 text-3xl" : "h-20 w-20 text-6xl")} aria-label={`${T.letter} ${letra}`}>
          {letra}
        </p>
        <div className="min-w-0 flex-1" role="status">
          <p className={cn("truncate font-medium", baixa ? "text-[15px]" : "text-xl")}>{!parou ? com(T.round, { n: jogo.rodada, total: jogo.total }) : jogo.parou === null ? T.timeUp : jogo.parou === login ? T.shoutedMe : com(T.shouted, { nome: jogo.parou })}</p>
          {parou && jogo.parou !== null && jogo.parou !== login && !baixa && <p className="text-[15px]">{T.hurry}</p>}
          {fecha !== null && <Tempo key={`${jogo.fase}:${fecha}`} fecha={fecha} total={jogo.prazo} fino fim={10} />}
        </div>
      </div>
      <form
        className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto", baixa ? "mt-2 gap-1.5" : "mt-4 gap-3")}
        onSubmit={(e) => e.preventDefault()}
      >
        {jogo.categorias.map((c, i) => {
          const errada = linhas[i].trim() !== "" && !serve(linhas[i], letra)
          return (
            <label key={c} className="block">
              <span className={cn("flex justify-between gap-3 font-medium", baixa ? "text-[13px]" : "text-[15px]")}>
                <span className="min-w-0 truncate">{c}</span>
                {errada && <span className="shrink-0 text-ouro">{com(T.wrong, { letra })}</span>}
              </span>
              <input
                ref={(e) => void (campos.current[i] = e)}
                value={linhas[i]}
                onChange={(e) => escrever(i, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return
                  e.preventDefault()
                  campos.current[i + 1]?.focus()
                }}
                // the line being written stays in sight over the keyboard
                onFocus={(e) => e.currentTarget.closest("label")?.scrollIntoView({ block: "nearest" })}
                aria-invalid={errada}
                placeholder={`${letra}…`}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint={i < jogo.categorias.length - 1 ? "next" : "done"}
                className={cn("mt-0.5 w-full border-b-4 bg-paper px-4 font-medium text-navy select-text placeholder:text-navy/35", baixa ? "py-1 text-[17px]" : "py-2.5 text-xl", errada ? "border-loss" : serve(linhas[i], letra) ? "border-ouro" : "border-transparent")}
              />
            </label>
          )
        })}
      </form>
      <button
        type="button"
        disabled={faltam > 0 || parou}
        onPointerDown={(e) => e.preventDefault()}
        onClick={gritar}
        className={cn("cut w-full shrink-0 font-bold", baixa ? "mt-2 py-2 text-xl" : "mt-4 py-5 text-4xl", faltam || parou ? "bg-navy text-paper/80" : "bg-ouro text-navy motion-safe:animate-pulse")}
      >
        {parou || !faltam ? T.shout : faltam === 1 ? T.missingOne : com(T.missing, { n: faltam })}
      </button>
    </Tela>
  )
}

function Votar({ jogo, room, login }: { jogo: StopGame; room: Room; login: string | null }) {
  const aberta = jogo.fase === "correcao"
  return (
    <Tela>
      <p className="text-center text-[15px]">
        {com(T.round, { n: jogo.rodada, total: jogo.total })}, {T.letter.toLowerCase()} {jogo.letra}
      </p>
      <h2 className="mt-1 text-center text-3xl font-medium tracking-[-0.02em] text-balance">{jogo.categorias[jogo.cat]}</h2>
      <p className="mt-1 min-h-6 text-center text-[15px]">{aberta && jogo.itens.length > 0 && T.vote}</p>
      <ul className="mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {jogo.itens.map((x) => (
          <li key={x.chave}>
            <Resposta x={x} minha={login !== null && x.donos.includes(login)} aberta={aberta} votar={() => room.answer({ cat: jogo.cat, contra: x.chave, sim: !x.votei }) && vibrar(40)} />
          </li>
        ))}
        {!jogo.itens.length && <li className="my-auto text-center text-xl">{T.empty}</li>}
      </ul>
      {aberta && jogo.fecha !== null && <Tempo key={jogo.cat} fecha={jogo.fecha} total={jogo.prazo} />}
    </Tela>
  )
}

function Resposta({ x, minha, aberta, votar }: { x: StopItem; minha: boolean; aberta: boolean; votar: () => void }) {
  const lado = !x.serve ? T.wrongLetter : x.juiz !== null ? (x.vale ? T.judge : T.out) : x.ganho !== null ? (x.ganho ? com(T.points, { n: x.ganho }) : T.out) : minha ? T.yours : x.contra ? com(T.against, { n: x.contra }) : ""
  return (
    <button
      type="button"
      aria-pressed={x.votei}
      disabled={!aberta || minha || !x.serve || x.juiz !== null}
      onClick={votar}
      className={cn("cut flex w-full items-center gap-4 px-5 py-3 text-left", x.votei ? "bg-loss text-paper" : !x.vale ? "bg-navy text-paper" : minha ? "bg-ouro text-navy" : "bg-paper text-klein")}
    >
      <span className="min-w-0 flex-1">
        <span className={cn("block text-xl font-medium break-words", !x.vale && "line-through")}>{x.texto}</span>
        <span className="block truncate text-[13px]">{x.donos.join(", ")}</span>
      </span>
      <span className="shrink-0 text-[15px] font-semibold tabular-nums">{lado}</span>
    </button>
  )
}

function Placar({ jogo, login }: { jogo: StopGame; login: string | null }) {
  const fim = jogo.fase === "fim"
  const eu = jogo.ranking.find((x) => x.login === login)
  return (
    <div className="w-full text-center">
      <p className="text-5xl font-medium tracking-[-0.03em]">{fim ? (eu?.lugar === 1 ? T.won : T.end) : eu ? com(T.gain, { n: jogo.ganhos[login ?? ""] ?? 0 }) : com(T.round, { n: jogo.rodada, total: jogo.total })}</p>
      <ol className="mx-auto mt-8 w-full max-w-sm text-left">
        {jogo.ranking.slice(0, 10).map((x) => (
          <li key={x.login} className={cn("flex items-baseline gap-3 border-b border-paper/25 py-2 text-[17px]", x.login === login && "font-semibold text-ouro")}>
            <span className="w-8 tabular-nums">{x.lugar}º</span>
            <span className="min-w-0 flex-1 truncate">{x.login}</span>
            <span className="tabular-nums">{x.pontos}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
