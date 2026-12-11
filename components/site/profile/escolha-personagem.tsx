"use client"

import { Criador } from "@/components/site/profile/criador"
import { FraseGrupo, StickersGrupo, TimeGrupo } from "@/components/site/profile/fan-editor"
import { corDoTime, type Torcedor3D } from "@/lib/torcedor3d"
import { receitaDoPronto } from "@/public/stream/torcedor3d/elenco.js"

export function EscolhaPersonagem({ login, personagem, aoEscolher, receita, aoMudarReceita, look, trocar, emojis }: {
  login: string
  personagem: string | null
  aoEscolher: (id: string | null) => void
  receita: string | null
  aoMudarReceita: (codigo: string | null) => void
  look: Torcedor3D | null
  trocar: (novo: Torcedor3D) => void
  emojis: string[]
}) {
  // Existing P1 picks open with the same appearance. Only editing the model replaces the stored pick.
  const herdada = personagem ? receitaDoPronto(personagem) : null
  return <Criador login={login} codigo={herdada ?? receita} cor={corDoTime(look)} aoMudar={(codigo) => {
    aoMudarReceita(codigo)
    if (personagem) aoEscolher(null)
  }} reacoes={look} aoEscolherReacao={(evento, nome) => {
    if (look) trocar({ ...look, [evento]: nome })
  }} torcida={look && <>
    <FraseGrupo look={look} trocar={trocar} />
    <StickersGrupo look={look} trocar={trocar} emojis={emojis} />
    <TimeGrupo look={look} trocar={trocar} />
  </>} />
}
