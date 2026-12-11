"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/site/ui"
import { encurtar } from "@/lib/curto"
import { cn } from "@/lib/utils"
import { doElenco, donoDe, NOMES, receitaDoPronto } from "@/public/stream/torcedor3d/elenco.js"

type Acao = { nome: string; rotulo: string }
type Palco = { tocar(acao: string): void; descartar(): void; acoes: Acao[]; ficha: { nome?: string; sub?: string } }

/**
 * A made-to-measure character in the fan editor's place (/perfil, once a "P1:" code or its link is opened): the
 * character alive, turned by dragging, its moves on buttons; its short link to pass on; and the way back to the editor.
 * A ready-made one (elenco.js's PRONTOS, a recipe) can be copied to "O meu" to edit (`aoCopiar`); `substitui` says
 * the copy replaces a recipe they already made.
 */
export function PersonagemPainel({ id, eu, cor, aoSair, aoCopiar, substitui = false }: {
  id: string; eu?: string; cor?: string; aoSair?: () => void; aoCopiar?: (receita: string) => void; substitui?: boolean
}) {
  const copia = receitaDoPronto(id)
  const dono = donoDe(id)
  const tela = useRef<HTMLCanvasElement>(null)
  const palco = useRef<Palco | null>(null)
  const [ficha, setFicha] = useState<Palco["ficha"] | null>(null)
  const [acoes, setAcoes] = useState<Acao[]>([])
  const [falhou, setFalhou] = useState(false)
  const [recado, setRecado] = useState("")

  useEffect(() => {
    let vivo = true
    let p: Palco | null = null
    import("@/public/stream/torcedor3d/personagem.js")
      .then((M) => M.palco(tela.current!, id, { quadro: "corpo", cor }))
      .then(
        (feito) => {
          if (!feito) return vivo && setFalhou(true)
          if (!vivo) return feito.descartar()
          p = feito as Palco
          palco.current = p
          setFicha(p.ficha)
          setAcoes(p.acoes)
        },
        () => vivo && setFalhou(true),
      )
    return () => {
      vivo = false
      p?.descartar()
      palco.current = null
    }
  }, [id, cor])

  async function copiar() {
    const link = await encurtar(`P1:${id}`)
    try {
      await navigator.clipboard.writeText(link ?? `${location.origin}/perfil#t=P1:${id}`)
      setRecado("Link copiado. Quem abrir vê este personagem.")
    } catch {
      setRecado("Não deu pra copiar o link aqui.")
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="cut relative aspect-square w-full overflow-hidden bg-klein md:aspect-[4/3]">
        <canvas ref={tela} className={cn("absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing", falhou && "hidden")} aria-label={ficha?.nome ? `O personagem ${ficha.nome}` : "O personagem"} role="img" />
        {falhou && <p className="absolute inset-0 grid place-items-center p-6 text-center text-paper">Esse personagem não abriu.</p>}
      </div>
      <div className="space-y-4">
        <p className="text-[13px] font-medium uppercase tracking-wide text-muted">{aoSair ? "Prévia do personagem" : dono ? "Base do criador" : "Personagem padrão"}</p>
        <h2 className="text-2xl font-semibold text-ink">{(NOMES as Record<string, string>)[id] ?? ficha?.nome ?? id}</h2>
        {/* TODO(Luan): these lines are drafts. */}
        {doElenco(id) && <p className="text-[15px] text-muted">
          {!dono
            ? "Qualquer pessoa pode escolher. Aparece na arquibancada, no cartão e na página."
            : dono === eu
              ? "A sua base no criador. Cada peça pode ser editada no perfil."
              : `Base de ${dono}. Você pode editar uma cópia no criador.`}
        </p>}
        <div className="flex flex-wrap gap-2">
          {acoes.map((a) => (
            <Button key={a.nome} size="sm" onClick={() => palco.current?.tocar(a.nome)} disabled={!ficha}>
              {a.rotulo}
            </Button>
          ))}
        </div>
        {copia && aoCopiar && (
          <div className="space-y-1">
            {/* TODO(Luan): the copy here is a draft. */}
            <Button onClick={() => aoCopiar(copia)}>Editar uma cópia</Button>
            <p className="text-[13px] text-muted">
              {substitui ? "Vai pro “O meu” no lugar do que você montou." : "Vai pro “O meu”, e você muda o que quiser."}
            </p>
          </div>
        )}
        <Button variant="secondary" onClick={copiar}>
          Copiar link
        </Button>
        <p className="min-h-5 text-[13px] text-muted" aria-live="polite">
          {recado || "Arraste pra girar."}
        </p>
        {aoSair && (
          <Button variant="quiet" size="sm" onClick={aoSair}>
            Voltar
          </Button>
        )}
      </div>
    </div>
  )
}
