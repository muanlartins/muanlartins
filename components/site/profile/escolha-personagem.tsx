"use client"

import { Torcedor3D } from "@/components/site/fan/torcedor-3d"
import { FraseGrupo, StickersGrupo, TimeGrupo } from "@/components/site/profile/fan-editor"
import { Criador } from "@/components/site/profile/criador"
import { Cabeca } from "@/components/site/profile/fan-editor-controls"
import { PersonagemPainel } from "@/components/site/profile/personagem-painel"
import type { Torcedor3D as Look } from "@/lib/torcedor3d"
import { useAssentado } from "@/lib/use-assentado"
import { cn } from "@/lib/utils"
import { corDoTime } from "@/lib/torcedor3d"
import { donoDe, escolhas, NOMES, receitaDoPronto, receitaPadraoDe } from "@/public/stream/torcedor3d/elenco.js"

/**
 * The fan's tab on /perfil: who they are drawn as, then what the stand still reads from their fan (the team, the arrival
 * shout and the stickers). Since 2026-12-10 (Luan) everyone starts as their own character from the creator, plain and
 * drawn from their login until they change it (`receita` null), edited right here; or they pick a ready-made one (the
 * defaults, or their own special: `personagem`, which wins over the recipe). Picking "O meu" again goes back to null.
 * A ready-made one is a recipe (elenco.js's PRONTOS): "Usar" is picking its card (the id, as before), and its panel's
 * "Editar uma cópia" puts its recipe in "O meu", the only way a pick replaces a recipe they made.
 */
export function EscolhaPersonagem({
  login,
  personagem,
  aoEscolher,
  receita,
  aoMudarReceita,
  look,
  trocar,
  emojis,
}: {
  login: string
  personagem: string | null
  aoEscolher: (id: string | null) => void
  receita: string | null
  aoMudarReceita: (codigo: string | null) => void
  look: Look | null
  trocar: (novo: Look) => void
  emojis: string[]
}) {
  const herdada = personagem && donoDe(personagem) === login ? receitaDoPronto(personagem) : null
  const nome = (id: string) => (NOMES as Record<string, string>)[id] ?? id
  // "O meu" bakes its picture again on each change: only once the hand stops (the creator above shows every change)
  const receitaVista = useAssentado(receita)
  const cartao = (on: boolean, aoClicar: () => void, figura: React.ReactNode, titulo: string, sub: string, chave: string) => (
    <button
      key={chave}
      type="button"
      role="radio"
      aria-checked={on}
      onClick={aoClicar}
      className={cn(
        "cut-sm group grid gap-1 bg-navy p-2 pb-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-klein",
        on ? "ring-2 ring-inset ring-klein-claro" : "opacity-80 hover:opacity-100",
      )}
    >
      <span className="relative block aspect-[4.5/5.3] w-full">{figura}</span>
      <span className="px-1 text-[14px] font-semibold text-paper">{titulo}</span>
      <span className="px-1 text-[12px] text-klein-claro">{sub}</span>
    </button>
  )
  return (
    <div className="space-y-10">
      {personagem && !herdada ? (
        <PersonagemPainel
          id={personagem}
          eu={login}
          cor={receitaDoPronto(personagem) ? corDoTime(look) : look?.cor}
          substitui={Boolean(receita)}
          aoCopiar={(copia) => {
            aoMudarReceita(copia)
            aoEscolher(null)
          }}
        />
      ) : (
        <Criador login={login} codigo={herdada ?? receita} cor={corDoTime(look)} aoMudar={(codigo) => {
          aoMudarReceita(codigo)
          if (herdada) aoEscolher(null)
        }} />
      )}
      <section aria-labelledby="grupo-personagem" className="grid gap-3">
        {/* TODO(Luan): the copy here is a draft. */}
        <Cabeca id="grupo-personagem">Personagem</Cabeca>
        <p className="-mt-1.5 text-[13px] text-muted">Monta o seu ou escolhe um pronto. É quem você é na arquibancada, no cartão e na sua página.</p>
        <div role="radiogroup" aria-labelledby="grupo-personagem" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {cartao(
            !personagem || Boolean(herdada),
            () => { if (!herdada) aoEscolher(null) },
            <Torcedor3D aparencia={{ receita: herdada ?? receitaVista ?? receitaPadraoDe(login) }} login={login} look={look ?? undefined} className="h-full w-full" />,
            "O meu",
            herdada || receita ? "Personalizável" : "Seu padrão",
            "meu",
          )}
          {escolhas().map((id) =>
            cartao(
              id === personagem,
              () => aoEscolher(id),
              <Torcedor3D aparencia={{ personagem: id }} login={login} look={look ?? undefined} className="h-full w-full" />,
              nome(id),
              "Pronto",
              id,
            ),
          )}
        </div>
      </section>
      {look && (
        <div className="grid gap-10 md:grid-cols-2">
          <TimeGrupo look={look} trocar={trocar} />
          <FraseGrupo look={look} trocar={trocar} />
          <div className="md:col-span-2">
            <StickersGrupo look={look} trocar={trocar} emojis={emojis} />
          </div>
        </div>
      )}
    </div>
  )
}
