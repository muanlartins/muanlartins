"use client"

import { ChevronDown } from "lucide-react"
import { useEffect, useState } from "react"
import { Icon, iconOf } from "@/components/site/terraria/arte"
import { loadGlossario, type Loaded } from "@/components/site/terraria/termo"
import type { Termo } from "@/lib/terraria-glossario"

const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")

/**
 * One letter of the glossary's page (glossario-page.tsx): its names as rows, drawn in the browser from the same data
 * as the guide's cards (fetched once for the page), so the page itself stays light. A row opens into its card; the
 * row a link lands on (the glossary's address with a name's anchor) opens by itself.
 */
export function GlossarioLetra({ letra, base }: { letra: string; base: string }) {
  const [mod, setMod] = useState<Loaded>()
  useEffect(() => {
    loadGlossario().then(setMod)
  }, [])
  const termos = mod ? mod.todosOsTermos().filter((termo) => mod.letraDe(termo.pt) === letra) : []
  return (
    <ul className="max-w-[38rem] divide-y divide-line border-y border-line" aria-busy={!mod}>
      {termos.map((termo) => (
        <li key={termo.en} data-busca={fold(`${termo.pt} ${termo.en}`)}>
          <Row termo={termo} base={base} mod={mod!} />
        </li>
      ))}
    </ul>
  )
}

function Row({ termo, base, mod }: { termo: Termo; base: string; mod: Loaded }) {
  const id = mod.termoId(termo.en)
  const [open, setOpen] = useState(false)
  // The row a link lands on: open, and in view, once it's drawn.
  useEffect(() => {
    const land = () => {
      if (decodeURIComponent(location.hash.slice(1)) !== id) return
      setOpen(true)
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }))
    }
    land()
    addEventListener("hashchange", land)
    return () => removeEventListener("hashchange", land)
  }, [id])
  return (
    <details id={id} open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group scroll-mt-28">
      <summary className="flex cursor-pointer list-none items-center gap-3 py-2.5 transition-colors hover:text-klein [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center">
          {iconOf(termo.en) && <Icon en={termo.en} className="max-h-8 w-auto" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-[15px] font-medium">{termo.pt}</span>{" "}
          <span lang="en" className="text-[13px] text-muted">
            ({termo.en})
          </span>
        </span>
        <span className="hidden shrink-0 text-[12px] text-muted sm:inline">{mod.tipoDe(termo)}</span>
        <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
      </summary>
      {open && <mod.TermoCard termo={termo} base={base} bare className="pb-4 pl-11" />}
    </details>
  )
}
