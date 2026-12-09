"use client"

import { Torcedor3D } from "@/components/site/fan/torcedor-3d"
import { FraseGrupo, StickersGrupo, TimeGrupo } from "@/components/site/profile/fan-editor"
import { Cabeca } from "@/components/site/profile/fan-editor-controls"
import { PersonagemPainel } from "@/components/site/profile/personagem-painel"
import type { Torcedor3D as Look } from "@/lib/torcedor3d"
import { cn } from "@/lib/utils"
import { donoDe, escolhas, NOMES, padraoDe } from "@/public/stream/torcedor3d/elenco.js"

/**
 * The fan's tab on /perfil since the classic editor went (Luan, 2026-12-08): the character they're drawn as, alive,
 * and the ones they may pick (their own special first, then the defaults, elenco.js), then what the stand still reads
 * from their fan: the team (the shirt's colour), the arrival shout and the stickers. `personagem` null is their default
 * (picked from the login, never saved as a copy); picking it again goes back to null.
 */
export function EscolhaPersonagem({
  login,
  personagem,
  aoEscolher,
  look,
  trocar,
  emojis,
}: {
  login: string
  personagem: string | null
  aoEscolher: (id: string | null) => void
  look: Look | null
  trocar: (novo: Look) => void
  emojis: string[]
}) {
  const padrao = padraoDe(login)
  const atual = personagem ?? padrao
  const nome = (id: string) => (NOMES as Record<string, string>)[id] ?? id
  return (
    <div className="space-y-10">
      <PersonagemPainel id={atual} eu={login} cor={look?.cor} />
      <section aria-labelledby="grupo-personagem" className="grid gap-3">
        {/* TODO(Luan): the copy here is a draft. */}
        <Cabeca id="grupo-personagem">Personagem</Cabeca>
        <p className="-mt-1.5 text-[13px] text-muted">Escolhe quem você é na arquibancada, no cartão e na sua página.</p>
        <div role="radiogroup" aria-labelledby="grupo-personagem" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {escolhas(login).map((id) => {
            const on = id === atual
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => aoEscolher(id === padrao ? null : id)}
                className={cn(
                  "cut-sm group grid gap-1 bg-navy p-2 pb-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-klein",
                  on ? "ring-2 ring-inset ring-klein-claro" : "opacity-80 hover:opacity-100",
                )}
              >
                <span className="relative block aspect-[4.5/5.3] w-full">
                  <Torcedor3D aparencia={{ personagem: id }} login={login} look={look ?? undefined} className="h-full w-full" />
                </span>
                <span className="px-1 text-[14px] font-semibold text-paper">{nome(id)}</span>
                <span className="px-1 text-[12px] text-klein-claro">{donoDe(id) ? "Só seu" : id === padrao ? "Seu padrão" : "Padrão"}</span>
              </button>
            )
          })}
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
