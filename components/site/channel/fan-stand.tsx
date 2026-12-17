"use client"

import { useEffect, useRef, useState } from "react"
import { Arquibancada, type Lugar } from "@/components/site/fan/arquibancada"
import { cn } from "@/lib/utils"

/**
 * Made-up fans with made-up names, drawn as the live draws everyone (elenco.js's `exibido`): four in the ready-made
 * characters anyone may pick on /perfil (PADROES: Cozinheiro, Pescadora, Pirata, Skatista), the rest in the plain
 * default their login gives them.
 */
const PEOPLE: [string, string | null][] = [
  ["rafa", "kt70067a9a18"],
  ["bia.lima", "ktf126ffb1d4"],
  ["tiago.mendes", null],
  ["ceci", "kt23d88bf6a5"],
  ["otto", "ktac3b14c1a3"],
  ["ana_clara", null],
]

/**
 * A few fans of the stream's stand on a row of it, as the live draws it since the 3D fans: names on the riser. Still at
 * rest, as the site is; when the link around it is hovered or focused, the stand celebrates in a wave, each their own
 * way, as on the live after a goal. A narrow box seats fewer (a phone, four).
 */
export function FanStand({ count = PEOPLE.length, names = true, className }: { /** The first few only. */ count?: number; names?: boolean; className?: string }) {
  const [party, setParty] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const link = ref.current?.closest("a")
    if (!link) return
    const on = () => setParty((n) => n + 1)
    link.addEventListener("pointerenter", on)
    link.addEventListener("focusin", on)
    return () => {
      link.removeEventListener("pointerenter", on)
      link.removeEventListener("focusin", on)
    }
  }, [])

  return (
    <div ref={ref} className={cn("absolute inset-0", className)}>
      <Arquibancada
        porFila={count}
        filas={1}
        nomes={names}
        lugares={PEOPLE.slice(0, count).map(
          ([login, personagem], i): Lugar => ({
            id: login,
            fan: { aparencia: personagem ? { personagem } : null, login, acoes: ["festa"], momento: party ? { tipo: "festa", vez: party, atraso: i * 80 } : null },
            nome: login,
          }),
        )}
      />
    </div>
  )
}
