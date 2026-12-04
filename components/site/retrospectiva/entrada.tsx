"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState, useSyncExternalStore } from "react"
import { PageIntro } from "@/components/site/page-intro"
import { Button, EmptyState, Field, Input, SignInButton } from "@/components/site/ui"
import { ABERTA, retrospectiva as T } from "@/content/retrospectiva"
import { keptMe, keptMeRaw, keptToken, loadMine, onMeChange, signIn } from "@/lib/profile"
import { retroPath } from "@/lib/retrospectiva"
import { CHANNEL } from "@/lib/twitch"
import { isLogin } from "@/lib/viewer"

const lerPrevia = () => new URLSearchParams(location.search).has("previa")
const nada = () => () => {}

/**
 * /retrospectiva: signed in, it opens yours (/retrospectiva/<login>); signed out, "Entrar com a Twitch" comes back
 * here and opens it, and anyone's can be opened by their Twitch name. Until it's out, "em breve".
 */
export function Entrada() {
  const router = useRouter()
  const raw = useSyncExternalStore(onMeChange, keptMeRaw, () => null)
  const me = keptMe(raw)?.login ?? null
  const previa = useSyncExternalStore(nada, lerPrevia, () => false)
  const aberta = ABERTA || previa || me === CHANNEL
  const sufixo = previa ? "?previa" : ""
  const [nome, setNome] = useState("")
  const [erro, setErro] = useState(false)

  useEffect(() => {
    if (aberta && me) router.replace(retroPath(me) + sufixo)
  }, [aberta, me, router, sufixo])

  // Back from Twitch the token is kept but not yet who it is: asking the profile API remembers it (and `me` follows).
  const token = useSyncExternalStore(nada, keptToken, () => null)
  const [perguntou, setPerguntou] = useState(false)
  const perguntando = !me && !!token && !perguntou
  useEffect(() => {
    if (!perguntando) return
    loadMine(token!)
      .catch(() => {})
      .finally(() => setPerguntou(true))
  }, [perguntando, token])

  function ver(e: React.FormEvent) {
    e.preventDefault()
    const login = nome.trim().replace(/^@/, "").toLowerCase()
    if (!isLogin(login)) return setErro(true)
    router.push(retroPath(login) + sufixo)
  }

  return (
    <div className="space-y-12">
      <PageIntro title={T.title} description={T.description} />
      {!aberta ? (
        <EmptyState>{T.soon}</EmptyState>
      ) : me || perguntando ? (
        <p role="status" className="text-[15px] text-muted">
          {T.opening}
        </p>
      ) : (
        <div className="max-w-[38rem] space-y-8">
          <div className="space-y-3">
            <SignInButton platform="twitch" onClick={() => signIn(null, `${location.pathname}${location.search}`)}>
              {T.signIn}
            </SignInButton>
            <p className="text-[13px] text-muted">{T.signInWhy}</p>
          </div>
          <form onSubmit={ver} className="flex items-end gap-2">
            <Field label={T.someone} error={erro ? T.notLogin : undefined} className="flex-1">
              <Input
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value)
                  setErro(false)
                }}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="muanlartins"
              />
            </Field>
            <Button type="submit" variant="secondary" className={erro ? "mb-[22px]" : undefined}>
              {T.see}
            </Button>
          </form>
        </div>
      )}
    </div>
  )
}
