"use client"

import { Cake } from "lucide-react"
import { useState } from "react"
import { Button, cardClass, ErrorLine, Select } from "@/components/site/ui"
import { profile } from "@/content/profile"
import { saveBirthday, SignedOut, type Birthday } from "@/lib/profile"
import { localize } from "@/lib/site"
import { cn } from "@/lib/utils"

const text = localize(profile.birthday)
const MONTHS = text.months.split(",")
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

/**
 * Their birthday on /perfil's Contas, for the party on the live (the Festa scene): the day and the month, nothing
 * else. The chat's !aniversario saves the same one. `saved` is what their profile says (undefined while it loads).
 */
export function BirthdayCard({ token, saved, onExpired }: { token: string; saved: Birthday | null | undefined; onExpired: () => void }) {
  const [changed, setChanged] = useState<{ birthday: Birthday | null } | null>(null)
  const current = changed ? changed.birthday : saved
  const [picked, setPicked] = useState<{ dia?: string; mes?: string }>({})
  const [state, setState] = useState<"idle" | "busy" | "saved" | "error">("idle")
  const mes = picked.mes ?? (current ? String(current.mes) : "")
  const dia = picked.dia ?? (current ? String(current.dia) : "")
  const lastDay = DAYS[Number(mes) - 1] ?? 31
  const valid = Boolean(mes && dia && Number(dia) <= lastDay)

  function pick(change: { dia?: string; mes?: string }) {
    setPicked((p) => ({ ...p, ...change }))
    setState("idle")
  }
  async function save(birthday: Birthday | null) {
    setState("busy")
    try {
      await saveBirthday(token, birthday)
      setChanged({ birthday })
      setPicked({})
      setState(birthday ? "saved" : "idle")
    } catch (e) {
      if (e instanceof SignedOut) return onExpired()
      setState("error")
    }
  }

  return (
    <section aria-labelledby="conta-aniversario" className={cn(cardClass, "space-y-3 p-5")}>
      <h2 id="conta-aniversario" className="flex items-center gap-2 text-[15px] font-medium text-ink">
        <Cake aria-hidden className="h-5 w-5 text-klein" />
        {text.title}
      </h2>
      <p className="max-w-[38rem] text-[15px] text-muted">{text.hint}</p>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) void save({ dia: Number(dia), mes: Number(mes) })
        }}
      >
        <Select aria-label={text.day} boxClassName="w-24" value={dia} disabled={saved === undefined} onChange={(e) => pick({ dia: e.target.value })}>
          <option value="">{text.day}</option>
          {Array.from({ length: lastDay }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </Select>
        <Select aria-label={text.month} boxClassName="w-40" value={mes} disabled={saved === undefined} onChange={(e) => pick({ mes: e.target.value })}>
          <option value="">{text.month}</option>
          {MONTHS.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </Select>
        <Button type="submit" size="sm" disabled={!valid || state === "busy"}>
          {text.save}
        </Button>
        {current && (
          <Button variant="quiet" size="sm" disabled={state === "busy"} onClick={() => save(null)}>
            {text.erase}
          </Button>
        )}
      </form>
      {state === "saved" && (
        <p role="status" className="text-[15px] text-ink">
          {text.saved}
        </p>
      )}
      {state === "error" && <ErrorLine>{text.error}</ErrorLine>}
    </section>
  )
}
