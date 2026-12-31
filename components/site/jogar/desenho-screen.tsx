"use client"

import { Eraser, PaintBucket, Trash2, Undo2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { abrirAudio, tocar, useTituloPiscando } from "@/components/site/jogar/avisos"
import { Aviso, Tela, Tempo, useAlturaVisivel, vibrar } from "@/components/site/jogar/tela"
import { jogar } from "@/content/jogar"
import type { DrawGame, Guess, Room, Stroke } from "@/lib/sala"
import { cn } from "@/lib/utils"
import { ALTURA, BRANCO, CORES, criarTela, GROSSURAS, LARGURA, NOMES } from "@/public/stream/jogos/desenho/tracos.js"

const T = jogar.draw
const com = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
const ARTISTAS_MAX = 12
const LOTE = 220 // ms between two batches of strokes
const PONTOS_MAX = 600 // numbers in one

/** The drawing on the phone: the artist's canvas, or everyone else's guesses under the same picture. */
export function DesenhoScreen({ jogo, room, login, palpites }: { jogo: DrawGame; room: Room; login: string | null; palpites: Guess[] }) {
  const { fase, souArtista } = jogo
  const altura = useAlturaVisivel()
  const escolhendo = fase === "palavra" && souArtista
  useTituloPiscando(escolhendo ? jogar.calledTab : null)
  useEffect(() => {
    if (!escolhendo) return
    tocar("chamado")
    vibrar([200, 100, 200])
  }, [escolhendo])
  const adivinha = fase === "desenho" && !souArtista
  useEffect(() => {
    if (adivinha) tocar("vale")
  }, [adivinha])

  if (fase === "desenho") {
    return (
      <Tela style={altura} largo className="p-3">
        {souArtista ? <Pintar jogo={jogo} room={room} palpites={palpites} /> : <Adivinhar jogo={jogo} room={room} login={login} palpites={palpites} />}
        {jogo.fecha && <Tempo key={jogo.rodada} fecha={jogo.fecha} />}
      </Tela>
    )
  }
  let corpo: React.ReactNode
  if (fase === "chamada") corpo = <Entrada jogo={jogo} room={room} login={login} />
  else if (escolhendo)
    corpo = (
      <div className="flex w-full flex-1 flex-col justify-center gap-3">
        <p className="text-center text-3xl font-medium tracking-[-0.02em]">{T.pick}</p>
        <p className="mb-2 text-center text-[15px]">{T.pickHint}</p>
        {jogo.opcoes?.map((o, i) => (
          <button key={o.texto} type="button" onClick={() => room.answer({ valor: i }) && vibrar(40)} className="cut flex max-h-36 min-h-0 flex-1 flex-col justify-center bg-paper px-7 text-left text-klein">
            <span className="text-[15px]">{o.tema}</span>
            <span className="text-3xl font-medium text-balance">{o.texto}</span>
          </button>
        ))}
      </div>
    )
  else if (fase === "palavra") corpo = <Aviso titulo={com(T.next, { n: jogo.rodada, total: jogo.total })} texto={com(T.picking, { nome: jogo.artista ?? "" })} />
  else if (fase === "revelada") corpo = <Aviso titulo={T.closing} texto={jogar.look.text} />
  else corpo = <Como jogo={jogo} login={login} />
  return (
    <Tela>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto" aria-live="polite">
        {corpo}
      </div>
      {fase === "palavra" && jogo.fecha && <Tempo key={jogo.rodada} fecha={jogo.fecha} />}
    </Tela>
  )
}

function Entrada({ jogo, room, login }: { jogo: DrawGame; room: Room; login: string | null }) {
  const dentro = login !== null && jogo.artistas.includes(login)
  const cheio = !dentro && jogo.artistas.length >= ARTISTAS_MAX
  return (
    <div className="flex w-full flex-col gap-5 text-center">
      <p className="text-5xl font-medium tracking-[-0.03em] text-balance">{dentro ? T.in : T.call}</p>
      <p className="mx-auto max-w-[24rem] text-[17px]">{cheio ? T.full : T.how}</p>
      <button
        type="button"
        aria-pressed={dentro}
        disabled={cheio}
        onClick={() => {
          abrirAudio()
          room.answer({ pronto: !dentro })
          vibrar(40)
        }}
        className={cn("cut px-6 py-6 text-2xl font-medium disabled:opacity-40", dentro ? "bg-navy text-paper" : "bg-ouro text-navy")}
      >
        {dentro ? T.leave : T.join}
      </button>
      <p className="text-[15px]">{com(T.artists, { n: jogo.artistas.length })}</p>
      <p className="text-[15px] break-words text-paper/85">{jogo.artistas.join(", ")}</p>
    </div>
  )
}

type Quadro = ReturnType<typeof criarTela>

/** The picture so far, following the artist's strokes. */
function Quadro({ room, onReady, className, ...rest }: { room: Room; onReady?: (q: Quadro) => void } & React.ComponentProps<"canvas">) {
  const ref = useRef<HTMLCanvasElement>(null)
  const pronto = useRef(onReady)
  useEffect(() => {
    const q = criarTela(ref.current!)
    const sair = room.drawing((l: Stroke[] | Stroke) => (Array.isArray(l) ? q.tudo(l) : q.por(l)))
    pronto.current?.(q)
    return sair
  }, [room])
  return <canvas ref={ref} width={LARGURA} height={ALTURA} role="img" aria-label={T.tools.canvas} className={cn("h-full min-h-0 w-full object-contain", className)} {...rest} />
}

/** Where a touch is on the canvas, which sits in the middle of its box whatever the box's shape. */
function ponto(e: { clientX: number; clientY: number }, r: DOMRect): [number, number] {
  const k = Math.min(r.width / LARGURA, r.height / ALTURA)
  const x = (e.clientX - r.left - (r.width - LARGURA * k) / 2) / k
  const y = (e.clientY - r.top - (r.height - ALTURA * k) / 2) / k
  return [Math.round(Math.min(LARGURA - 1, Math.max(0, x))), Math.round(Math.min(ALTURA - 1, Math.max(0, y)))]
}

function Pintar({ jogo, room, palpites }: { jogo: DrawGame; room: Room; palpites: Guess[] }) {
  const quadro = useRef<Quadro | null>(null)
  const [cor, setCor] = useState(0)
  const [grossura, setGrossura] = useState(1)
  const [balde, setBalde] = useState(false)
  // the stroke in the hand: what's drawn and not sent yet
  const mao = useRef<{ n: number; c: number; e: number; x: number; y: number; p: number[] } | null>(null)
  const conta = useRef({ i: 0, n: 0 })

  const mandar = (l: Omit<Stroke, "i">) => {
    const lote = { i: conta.current.i++, ...l }
    quadro.current?.por(lote)
    room.stroke(lote)
  }
  function soltar() {
    const m = mao.current
    if (!m?.p.length) return
    const p = m.p.splice(0)
    for (let k = 0; k < p.length; k += PONTOS_MAX) mandar({ n: m.n, c: m.c, e: m.e, p: p.slice(k, k + PONTOS_MAX) })
  }
  const soltarRef = useRef(soltar)
  useEffect(() => {
    soltarRef.current = soltar
  })
  useEffect(() => {
    const t = setInterval(() => soltarRef.current(), LOTE)
    return () => clearInterval(t)
  }, [])
  // drawn at once under the finger; the canvas itself gets it with the batch that goes to everyone
  const riscar = (x: number, y: number) => {
    const m = mao.current!
    const g = quadro.current!.canvas.getContext("2d")!
    g.strokeStyle = CORES[m.c]
    g.lineWidth = GROSSURAS[m.e]
    g.beginPath()
    g.moveTo(m.x, m.y)
    g.lineTo(x, y)
    g.stroke()
    m.x = x
    m.y = y
    m.p.push(x, y)
  }
  return (
    <>
      <div className="flex items-baseline justify-between gap-3 px-1">
        <p className="min-w-0 text-[15px]">
          {T.draw} <b className="text-2xl font-semibold break-words text-ouro">{jogo.palavra}</b>
        </p>
        <p className="shrink-0 text-[15px] tabular-nums">{com(T.hits, { n: jogo.acertaram.length })}</p>
      </div>
      <div className="mt-2 min-h-0 flex-1">
        <Quadro
          room={room}
          className="cursor-crosshair touch-none"
          onReady={(q) => {
            quadro.current = q
            conta.current = q.proximo()
          }}
          onPointerDown={(e) => {
            if (e.button || mao.current) return
            const [x, y] = ponto(e, e.currentTarget.getBoundingClientRect())
            if (balde) return mandar({ b: [x, y], c: cor })
            e.currentTarget.setPointerCapture(e.pointerId)
            mao.current = { n: conta.current.n++, c: cor, e: grossura, x, y, p: [] }
            riscar(x, y)
          }}
          onPointerMove={(e) => {
            const m = mao.current
            if (!m || !e.isPrimary) return
            const r = e.currentTarget.getBoundingClientRect()
            const partes = e.nativeEvent.getCoalescedEvents?.() ?? []
            for (const p of partes.length ? partes : [e]) {
              const [x, y] = ponto(p, r)
              if (Math.hypot(x - m.x, y - m.y) >= 4) riscar(x, y)
            }
          }}
          onPointerUp={() => {
            soltar()
            mao.current = null
          }}
          onPointerCancel={() => {
            soltar()
            mao.current = null
          }}
        />
      </div>
      <div className="mt-2 grid grid-cols-[repeat(13,1fr)] gap-1 max-sm:grid-cols-7">
        {CORES.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={com(T.tools.colour, { nome: NOMES[i] })}
            aria-pressed={cor === i}
            onClick={() => setCor(i)}
            style={{ backgroundColor: c }}
            className={cn("grid h-9 place-items-center text-navy", cor === i && "outline-3 -outline-offset-3 outline-ouro ring-2 ring-navy")}
          >
            {i === BRANCO && <Eraser className="h-5 w-5" aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1">
        {GROSSURAS.map((g, i) => (
          <button
            key={g}
            type="button"
            aria-label={T.tools.sizes[i]}
            aria-pressed={!balde && grossura === i}
            onClick={() => {
              setGrossura(i)
              setBalde(false)
            }}
            className={cn("grid h-11 place-items-center", !balde && grossura === i ? "bg-ouro text-navy" : "bg-navy text-paper")}
          >
            <span className="rounded-full bg-current" style={{ width: 5 + i * 7, height: 5 + i * 7 }} />
          </button>
        ))}
        <Ferramenta nome={T.tools.fill} ligada={balde} onClick={() => setBalde(!balde)}>
          <PaintBucket />
        </Ferramenta>
        <Ferramenta nome={T.tools.undo} onClick={() => mandar({ d: 1 })}>
          <Undo2 />
        </Ferramenta>
        <Ferramenta nome={T.tools.clear} onClick={() => mandar({ l: 1 })}>
          <Trash2 />
        </Ferramenta>
      </div>
      <Conversa palpites={palpites} acertaram={jogo.acertaram} linhas={1} vazio={T.noLetters} />
    </>
  )
}
const Ferramenta = ({ nome, ligada, onClick, children }: { nome: string; ligada?: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-label={nome} title={nome} aria-pressed={ligada} onClick={onClick} className={cn("grid h-11 place-items-center [&_svg]:h-5 [&_svg]:w-5", ligada ? "bg-ouro text-navy" : "bg-navy text-paper")}>
    {children}
  </button>
)

/** The latest guesses and hits, the newest at the bottom. */
function Conversa({ palpites, acertaram, linhas, vazio = "" }: { palpites: Guess[]; acertaram: string[]; linhas: number; vazio?: string }) {
  // a hit goes in where it came: after the guesses there were then
  const [vistos, setVistos] = useState<{ login: string; depois: number }[]>([])
  if (vistos.length !== acertaram.length) {
    const era = vistos.filter((v) => acertaram.includes(v.login))
    setVistos([...era, ...acertaram.filter((l) => !era.some((v) => v.login === l)).map((login) => ({ login, depois: palpites.at(-1)?.id ?? 0 }))])
  }
  const tudo = [...palpites.map((p) => ({ k: `p${p.id}`, em: p.id, certo: false, texto: p.perto ? com(T.nearOther, { nome: p.login }) : `${p.login}: ${p.texto}`, perto: p.perto })), ...vistos.map((v) => ({ k: `a${v.login}`, em: v.depois + 0.5, certo: true, texto: com(T.hit, { nome: v.login }), perto: false }))].sort((a, b) => a.em - b.em)
  return (
    <ul className="mt-2 flex flex-col justify-end overflow-hidden text-[15px]" style={{ height: `${linhas * 1.6}em` }} aria-live="polite">
      {!tudo.length && <li className="leading-[1.6]">{vazio}</li>}
      {tudo.slice(-linhas).map((x) => (
        <li key={x.k} className={cn("shrink-0 truncate leading-[1.6]", x.certo ? "font-medium text-ouro" : x.perto && "font-medium")}>
          {x.texto}
        </li>
      ))}
    </ul>
  )
}

/** The hidden word: a line per letter, the ones given in their places. */
function Mascara({ texto }: { texto: string }) {
  return (
    <span className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-2xl font-semibold uppercase" aria-label={texto.replace(/_/g, "letra ")}>
      {texto.split(" ").map((p, i) => (
        <span key={i} className="flex gap-1" aria-hidden="true">
          {[...p].map((c, k) => (
            <span key={k} className={cn("grid w-[0.85em] place-items-center leading-tight", (c === "_" || /\p{L}/u.test(c)) && "border-b-3 border-current")}>
              {c === "_" ? "\u00a0" : c}
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

function Adivinhar({ jogo, room, login, palpites }: { jogo: DrawGame; room: Room; login: string | null; palpites: Guess[] }) {
  const [texto, setTexto] = useState("")
  const certo = login !== null && jogo.acertaram.includes(login)
  useEffect(() => {
    if (!certo) return
    tocar("certo")
    vibrar([60, 50, 60])
  }, [certo])
  const meu = palpites.findLast((p) => p.login === login)
  const quase = !certo && meu?.perto && palpites.at(-1)?.id === meu.id
  return (
    <>
      <div className="min-h-9 text-center">
        {certo ? (
          <p className="text-2xl font-semibold text-ouro">
            {jogo.palavra} <span className="tabular-nums">{com(T.gain, { n: jogo.ganho ?? 0 })}</span>
          </p>
        ) : (
          jogo.mascara && <Mascara texto={jogo.mascara} />
        )}
        <p className="mt-1 text-[13px]">
          {jogo.tema}, por {jogo.artista}
        </p>
      </div>
      <div className="mt-2 min-h-0 flex-1">
        <Quadro room={room} />
      </div>
      <Conversa palpites={palpites} acertaram={jogo.acertaram} linhas={3} />
      {certo ? (
        <p className="mt-2 py-4 text-center text-[17px]">{T.waitOthers}</p>
      ) : (
        <form
          className="mt-2 flex items-stretch gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            abrirAudio()
            if (texto.trim() && room.answer({ valor: texto.trim(), palpite: true })) setTexto("")
          }}
        >
          <input
            autoFocus
            value={texto}
            onChange={(e) => setTexto(e.target.value.slice(0, 40))}
            aria-label={T.guess}
            placeholder={quase ? T.near : T.guess}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            className={cn("cut min-w-0 flex-1 bg-paper px-5 py-3.5 text-2xl font-medium text-navy select-text placeholder:text-navy/60", quase && "bg-ouro")}
          />
          <button type="submit" onPointerDown={(e) => e.preventDefault()} className="cut bg-navy px-5 text-xl font-medium">
            {T.send}
          </button>
        </form>
      )}
    </>
  )
}

function Como({ jogo, login }: { jogo: DrawGame; login: string | null }) {
  const { resultado: r, ranking, fase } = jogo
  const eu = ranking.find((x) => x.login === login)
  const fim = fase === "fim"
  const mostra = ranking.slice(0, 6)
  return (
    <div className="w-full text-center">
      <p className="text-4xl font-medium tracking-[-0.03em] text-balance">{fim ? T.end : r?.anulada ? T.annulled : com(T.was, { palavra: r?.palavra ?? "" })}</p>
      {fim && r?.palavra && !r.anulada && <p className="mt-2 text-[17px]">{com(T.was, { palavra: r.palavra })}</p>}
      {!r?.anulada && (jogo.ganho ? <p className="mt-5 text-6xl font-semibold text-ouro tabular-nums">{com(T.gain, { n: jogo.ganho })}</p> : !Object.keys(r?.ganhos ?? {}).length && <p className="mt-4 text-[17px]">{T.nobody}</p>)}
      <ol className="mx-auto mt-7 w-full max-w-sm text-left">
        {[...mostra, ...(eu && !mostra.includes(eu) ? [eu] : [])].map((x) => (
          <li key={x.login} className={cn("flex gap-4 border-b border-paper/30 py-2 text-xl font-medium", x.login === login && "text-ouro")}>
            <b className="w-10 tabular-nums">{x.lugar}º</b>
            <span className="min-w-0 flex-1 truncate">{x.login}</span>
            <span className="tabular-nums">{x.pontos}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
