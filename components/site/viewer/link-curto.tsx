"use client"

import { useEffect, useState } from "react"
import { codigoDoCurto } from "@/lib/curto"

/**
 * A short link, /t/<id> (drawn by the 404 page, as a viewer's page the build didn't know): the code it names opens in
 * the profile's editor (/perfil#t=…), a character in the editor's place.
 */
export function LinkCurto({ id }: { id: string }) {
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    let vivo = true
    codigoDoCurto(id).then((codigo) => {
      if (!vivo) return
      if (codigo) location.replace(`/perfil#t=${codigo}`)
      else setFalhou(true)
    })
    return () => {
      vivo = false
    }
  }, [id])
  return (
    <section className="grid min-h-[50vh] place-items-center text-center">
      <p className="text-[15px] text-muted" aria-live="polite">
        {falhou ? "Esse link não abriu. Confere se copiou ele inteiro." : "Abrindo o torcedor…"}
      </p>
    </section>
  )
}
