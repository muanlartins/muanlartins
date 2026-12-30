"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { lerToken } from "@/components/site/jogar/jogar-page"
import { CORES, LETRAS } from "@/components/site/jogar/quiz-screen"
import { PageIntro } from "@/components/site/page-intro"
import { Button, ButtonLink, Choice, Choices, EmptyState, ErrorLine, Field, Input, SignInButton } from "@/components/site/ui"
import { quizEditor as T } from "@/content/jogar"
import { signIn } from "@/lib/profile"
import { openRoom, type QuizQuestion, type QuizSet, type Room, ROOM_START, SALA_API } from "@/lib/sala"

const nada = () => () => {}
const NOVA: QuizQuestion = { tipo: "opcoes", texto: "", opcoes: ["", "", "", ""], certa: null, tempo: 20 }
const novoId = () => `quiz-${Date.now().toString(36)}`

/** /jogar/quiz: the channel's account writes the questions; the room keeps them (infra/sala), answers and all. */
export function QuizEditor() {
  const token = useSyncExternalStore(nada, lerToken, () => null)
  return (
    <div className="space-y-12">
      <PageIntro title={T.title} description={T.description} />
      {!SALA_API ? null : token ? (
        <Conectado key={token} token={token} />
      ) : (
        <SignInButton platform="twitch" onClick={() => signIn(null, location.pathname)}>
          {T.signIn}
        </SignInButton>
      )}
    </div>
  )
}

function Conectado({ token }: { token: string }) {
  const [room, setRoom] = useState<Room | null>(null)
  useEffect(() => {
    const r = openRoom(token)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the socket can only open in the browser
    setRoom(r)
    return () => r.close()
  }, [token])
  const s = useSyncExternalStore(room?.subscribe ?? nada, room?.get ?? (() => ROOM_START), () => ROOM_START)
  const dono = s.login === "muanlartins"
  useEffect(() => {
    if (room && dono && s.link === "ligada") room.edit({ t: "conjuntos" })
  }, [room, dono, s.link])

  if (s.link === "sem-login")
    return (
      <SignInButton platform="twitch" onClick={() => signIn(null, location.pathname)}>
        {T.signIn}
      </SignInButton>
    )
  if (s.login && !dono)
    return (
      <EmptyState>
        {T.onlyOwner} <ButtonLink href="/jogar" variant="quiet">{T.play}</ButtonLink>
      </EmptyState>
    )
  if (!room || !s.conjuntos) return <EmptyState>{s.link === "caiu" ? T.offline : T.connecting}</EmptyState>
  return <Conjuntos sets={s.conjuntos} salvo={s.salvo} caiu={s.link === "caiu"} room={room} />
}

function Conjuntos({ sets, salvo, caiu, room }: { sets: QuizSet[]; salvo: { id: string } | { erro: string; pergunta?: number } | null; caiu: boolean; room: Room }) {
  const [aberto, setAberto] = useState<QuizSet | null>(sets[0] ?? null)
  const [certeza, setCerteza] = useState(false)
  const guardado = sets.find((c) => c.id === aberto?.id)
  const mudou = aberto !== null && JSON.stringify(guardado) !== JSON.stringify(aberto)
  const abrir = (c: QuizSet) => {
    setCerteza(false)
    setAberto(c)
  }
  // what the room kept (trimmed) becomes what's on the page
  const [visto, setVisto] = useState(salvo)
  if (salvo !== visto) {
    setVisto(salvo)
    if (salvo && "id" in salvo && salvo.id === aberto?.id && guardado) setAberto(guardado)
  }
  const erro = salvo && "erro" in salvo ? (T.errors[salvo.erro] ?? T.errors.id).replace("{n}", String(salvo.pergunta ?? "")) : null

  return (
    <div className="space-y-10">
      <Choices label={T.sets}>
        <div className="flex flex-wrap gap-2">
          {sets.map((c) => (
            <Choice key={c.id} on={c.id === aberto?.id} onClick={() => abrir(c)}>
              {c.titulo}
            </Choice>
          ))}
          <Button variant="secondary" onClick={() => abrir({ id: novoId(), titulo: "", perguntas: [NOVA] })}>
            {T.newSet}
          </Button>
        </div>
      </Choices>
      {aberto && (
        <>
          <Field label={T.setTitle}>
            <Input value={aberto.titulo} maxLength={80} onChange={(e) => setAberto({ ...aberto, titulo: e.target.value })} />
          </Field>
          <ol className="space-y-6">
            {aberto.perguntas.map((q, i) => (
              <Pergunta
                key={i}
                q={q}
                n={i + 1}
                total={aberto.perguntas.length}
                onChange={(nova) => setAberto({ ...aberto, perguntas: aberto.perguntas.map((x, k) => (k === i ? nova : x)) })}
                onMove={(d) => {
                  const ps = [...aberto.perguntas]
                  ;[ps[i], ps[i + d]] = [ps[i + d], ps[i]]
                  setAberto({ ...aberto, perguntas: ps })
                }}
                onRemove={() => setAberto({ ...aberto, perguntas: aberto.perguntas.filter((_, k) => k !== i) })}
              />
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="secondary" onClick={() => setAberto({ ...aberto, perguntas: [...aberto.perguntas, NOVA] })}>
              {T.addQuestion}
            </Button>
            <span className="text-[13px] text-muted">{T.last}</span>
          </div>
          <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-4 border-t border-line bg-ground py-4">
            <Button disabled={!mudou || caiu} onClick={() => room.edit({ t: "salvar", conjunto: aberto })}>
              {T.save}
            </Button>
            <div role="status" className="text-[14px] text-muted">
              {caiu ? T.offline : erro ? <ErrorLine>{erro}</ErrorLine> : mudou ? T.unsaved : T.saved}
            </div>
            <span className="ml-auto flex gap-4">
              <Button variant="quiet" onClick={() => abrir({ ...structuredClone(aberto), id: novoId(), titulo: T.copyOf.replace("{titulo}", aberto.titulo) })}>
                {T.duplicate}
              </Button>
              <Button
                variant="quiet"
                onClick={() => {
                  if (guardado && !certeza) return setCerteza(true)
                  if (guardado) room.edit({ t: "apagar", id: aberto.id })
                  setCerteza(false)
                  setAberto(sets.find((c) => c.id !== aberto.id) ?? null)
                }}
              >
                {certeza ? T.removeSure : T.remove}
              </Button>
            </span>
          </div>
        </>
      )}
    </div>
  )
}

function Pergunta({ q, n, total, onChange, onMove, onRemove }: { q: QuizQuestion; n: number; total: number; onChange: (q: QuizQuestion) => void; onMove: (d: -1 | 1) => void; onRemove: () => void }) {
  const opcoes = q.tipo === "vf" ? ["Verdadeiro", "Falso"] : (q.opcoes ?? [])
  const tipo = (t: QuizQuestion["tipo"]) => {
    if (t === q.tipo) return
    onChange({ ...q, tipo: t, certa: null, opcoes: t === "opcoes" ? ["", "", "", ""] : undefined })
  }
  return (
    <li className="cut cut-edge relative space-y-5 border border-line-strong p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="mr-auto text-[17px] font-medium">{T.question.replace("{n}", String(n))}</h2>
        {n > 1 && <Button variant="quiet" size="sm" onClick={() => onMove(-1)}>{T.up}</Button>}
        {n < total && <Button variant="quiet" size="sm" onClick={() => onMove(1)}>{T.down}</Button>}
        {total > 1 && <Button variant="quiet" size="sm" onClick={onRemove}>{T.remove}</Button>}
      </div>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(T.types) as QuizQuestion["tipo"][]).map((t) => (
          <Choice key={t} size="sm" on={q.tipo === t} onClick={() => tipo(t)}>
            {T.types[t]}
          </Choice>
        ))}
      </div>
      <Field label={T.text}>
        <Input value={q.texto} maxLength={160} onChange={(e) => onChange({ ...q, texto: e.target.value })} />
      </Field>
      {q.tipo === "numero" ? (
        <Field label={T.number}>
          <Input type="number" step="any" value={q.certa ?? ""} onChange={(e) => onChange({ ...q, certa: e.target.value === "" ? null : Number(e.target.value) })} />
        </Field>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {opcoes.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="cut-sm grid h-10 w-10 shrink-0 place-items-center font-semibold text-navy" style={{ backgroundColor: CORES[i] }}>
                {LETRAS[i]}
              </span>
              {q.tipo === "vf" ? (
                <span className="flex-1">{o}</span>
              ) : (
                <Input
                  boxClassName="flex-1"
                  aria-label={T.option.replace("{letra}", LETRAS[i])}
                  value={o}
                  maxLength={60}
                  onChange={(e) => onChange({ ...q, opcoes: opcoes.map((x, k) => (k === i ? e.target.value : x)) })}
                />
              )}
              <Choice size="sm" on={q.certa === i} onClick={() => onChange({ ...q, certa: i })}>
                {T.right}
              </Choice>
              {q.tipo === "opcoes" && opcoes.length > 2 && (
                <Button
                  variant="quiet"
                  size="sm"
                  aria-label={`${T.remove}: ${T.option.replace("{letra}", LETRAS[i])}`}
                  onClick={() => onChange({ ...q, opcoes: opcoes.filter((_, k) => k !== i), certa: q.certa === null || q.certa === i ? null : q.certa > i ? q.certa - 1 : q.certa })}
                >
                  ×
                </Button>
              )}
            </div>
          ))}
          {q.tipo === "opcoes" && opcoes.length < 4 && (
            <Button variant="quiet" size="sm" onClick={() => onChange({ ...q, opcoes: [...opcoes, ""] })}>
              {T.addOption}
            </Button>
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={T.time}>
          <Input type="number" min={8} max={60} value={q.tempo} onChange={(e) => onChange({ ...q, tempo: Number(e.target.value) })} />
        </Field>
        <Field label={T.image}>
          <Input value={q.imagem ?? ""} onChange={(e) => onChange({ ...q, imagem: e.target.value || undefined })} />
        </Field>
        <Field label={T.who} hint={T.whoHint}>
          <Input value={q.quem ?? ""} onChange={(e) => onChange({ ...q, quem: e.target.value || undefined })} />
        </Field>
      </div>
    </li>
  )
}
