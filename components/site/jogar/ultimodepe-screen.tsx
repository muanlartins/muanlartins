"use client"

import { useEffect } from "react"
import { tocar } from "@/components/site/jogar/avisos"
import { SoAssistir, useChamada } from "@/components/site/jogar/chamada"
import { Correr } from "@/components/site/jogar/ultimodepe-batatinha"
import { Recortar } from "@/components/site/jogar/ultimodepe-biscoito"
import { com, dois } from "@/components/site/jogar/ultimodepe-texto"
import { Decorar, Ponte } from "@/components/site/jogar/ultimodepe-vidro"
import { Aviso, Tela, useTeclado, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { Room, UltimoDePeGame } from "@/lib/sala"
import { cn } from "@/lib/utils"

const T = jogar.ultimodepe
const CAMPO = 24

/** Último de Pé on the phone: the trial on now, in real time; between them, what comes next and whether you're still in. */
export function UltimoDePeScreen({ jogo, room, login }: { jogo: UltimoDePeGame; room: Room; login: string | null }) {
  const { fase, eu, prova } = jogo
  const p = eu >= 0 ? jogo.corrida[eu] : null
  const dentro = p !== null && p.fora === null
  useChamada(T.call, fase === "chamada" && p !== null)
  const avisa = fase === "prova" && dentro
  useEffect(() => {
    if (!avisa) return
    tocar("vale")
    vibrar(120)
  }, [avisa, prova])

  // the trial and the phase that settles it share a screen, so nothing jumps under the finger
  if (dentro && !p.chegou && prova === "batatinha" && jogo.canto && ["anda", "parada", "tiros"].includes(fase)) return <Correr key={`${jogo.rodada}:${p.andou}`} jogo={jogo} room={room} numero={p.numero} ja={p.andou} />
  if (dentro && fase === "recorta" && jogo.forma) return <Recortar key={jogo.rodada} jogo={jogo} room={room} forma={jogo.forma} numero={p.numero} />
  if (fase === "decora" && jogo.luzes) return <Decorar key={jogo.rodada} jogo={jogo} />
  if (jogo.ponte && (fase === "vez" || fase === "pulo")) return <Ponte jogo={jogo} room={room} login={login} />

  let corpo: React.ReactNode
  if (fase === "chamada") corpo = <Entrada jogo={jogo} room={room} />
  else if (fase === "fim") corpo = <Fim jogo={jogo} login={login} />
  else if (fase === "prova" && prova) corpo = <Prova jogo={jogo} dentro={dentro} />
  else if (fase === "balanco" && dentro && login && jogo.voltaram.includes(login)) corpo = <Aviso titulo={T.back} texto={T.backText} />
  else if (fase === "decora") corpo = <Aviso titulo={T.glass.others} texto={T.glass.othersText} />
  else if (p && !dentro) corpo = <Aviso titulo={T.out} texto={com(T.outText, { numero: dois(p.numero) })} />
  else if (p?.chegou) corpo = <Aviso titulo={T.through} texto={T.throughText} />
  else corpo = <Aviso titulo={dentro && fase === "balanco" ? T.stillIn : T.watch} />
  const dePe = jogo.corrida.filter((x) => x.fora === null).length
  return (
    <Tela className={p && !dentro && fase !== "fim" ? "bg-navy" : undefined}>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto" role="status">
        {corpo}
        {fase !== "chamada" && fase !== "fim" && <p className="mt-8 text-[17px] tabular-nums">{com(T.left, { n: dePe })}</p>}
      </div>
    </Tela>
  )
}

function Entrada({ jogo, room }: { jogo: UltimoDePeGame; room: Room }) {
  const p = jogo.eu >= 0 ? jogo.corrida[jogo.eu] : null
  const cheia = jogo.corrida.length >= CAMPO
  return (
    <div className="flex w-full flex-col justify-center gap-5 text-center">
      <p className="text-6xl font-semibold tracking-[-0.04em] text-balance">{T.call}</p>
      {p ? (
        <p className="cut mx-auto bg-paper px-8 py-3 text-klein">
          <span className="block text-[15px]">{T.number}</span>
          <span className="block text-7xl leading-none font-bold tabular-nums">{dois(p.numero)}</span>
        </p>
      ) : (
        <p className="text-2xl font-medium">{jogar.room.watching}</p>
      )}
      <p className="mx-auto max-w-[24rem] text-[17px]">{!p && cheia ? T.full : T.how}</p>
      <SoAssistir dentro={p !== null} cheia={cheia} room={room} />
      <p className="text-[15px]">{com(T.players, { n: jogo.corrida.length })}</p>
      <p className="text-[15px] break-words text-paper/85">{jogo.corrida.map((x) => x.login).join(", ")}</p>
    </div>
  )
}

/** What comes now, and how it's played. */
function Prova({ jogo, dentro }: { jogo: UltimoDePeGame; dentro: boolean }) {
  const teclado = useTeclado()
  const t = T.trials[jogo.prova!]
  return (
    <div className="w-full text-center">
      <p className="text-[17px] tabular-nums">{com(T.trial, { n: jogo.provas.indexOf(jogo.prova!) + 1, total: jogo.provas.length })}</p>
      <p className="mt-3 text-5xl font-semibold tracking-[-0.03em] text-balance">{t.name}</p>
      <p className="mx-auto mt-6 max-w-[26rem] text-xl leading-snug">{dentro ? (teclado ? t.howKeys : t.how) : T.watch}</p>
    </div>
  )
}

function Fim({ jogo, login }: { jogo: UltimoDePeGame; login: string | null }) {
  const podio = jogo.podio ?? []
  const lugar = login === null ? -1 : podio.indexOf(login)
  const titulo = !podio.length ? T.nobody : lugar === 0 ? T.won : lugar > 0 ? T.survived : com(T.wonOther, { nome: podio[0] })
  return (
    <div className="my-auto w-full text-center">
      <p className="text-5xl font-medium tracking-[-0.03em] break-words">{titulo}</p>
      {podio.length > 0 && (
        <>
          <h2 className="mt-8 text-[15px]">{T.survivors}</h2>
          <ol className="mx-auto mt-2 w-full max-w-sm text-left">
            {podio.slice(0, 10).map((l, i) => (
              <li key={l} className={cn("flex gap-3 border-b border-paper/25 py-2 text-[17px]", l === login && "font-semibold text-ouro")}>
                <span className="w-8 tabular-nums">{i + 1}º</span>
                <span className="min-w-0 truncate">{l}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
