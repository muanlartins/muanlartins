"use client"

import { useEffect, useState } from "react"

/**
 * `valor` once it has stopped changing for `ms`: for what's costly to redraw on every change of a control being
 * dragged (a colour picker, a slider), as /perfil's card and photo of a character the creator is editing.
 */
export function useAssentado<T>(valor: T, ms = 500): T {
  const [assentado, setAssentado] = useState(valor)
  useEffect(() => {
    const t = setTimeout(() => setAssentado(valor), ms)
    return () => clearTimeout(t)
  }, [valor, ms])
  return assentado
}
