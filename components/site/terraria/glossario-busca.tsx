"use client"

import { Search } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/site/ui/field"

const T = { label: "Procurar no glossário", placeholder: "Um nome, em português ou em inglês", none: "Nenhum nome com isso." }

const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()

/**
 * The glossary's search (glossario-page.tsx): typing hides the rows whose names don't have it, and the letters left
 * empty.
 */
export function GlossarioBusca({ className }: { className?: string }) {
  const [query, setQuery] = useState("")
  const none = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const wanted = fold(query)
    let shown = 0
    for (const section of document.querySelectorAll<HTMLElement>(".glossario-letra")) {
      let here = 0
      for (const row of section.querySelectorAll<HTMLElement>("[data-busca]")) {
        const match = !wanted || Boolean(row.dataset.busca?.includes(wanted))
        row.hidden = !match
        if (match) here++
      }
      // An empty search shows everything, rows drawn or not yet.
      section.hidden = Boolean(wanted) && here === 0
      shown += here
    }
    // The rows are the page's, not this component's: the "none" line is shown the same way, outside React's state.
    if (none.current) none.current.hidden = !wanted || shown > 0
  }, [query])

  return (
    <div className={className}>
      <label className="relative block">
        <span className="sr-only">{T.label}</span>
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={T.placeholder} className="pl-9" />
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      </label>
      <p ref={none} hidden className="mt-3 text-[14px] text-muted">
        {T.none}
      </p>
    </div>
  )
}
