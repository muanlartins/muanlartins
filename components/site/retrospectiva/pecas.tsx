"use client"

import { Crown } from "lucide-react"
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { number } from "@/components/site/viewer/viewer-card"
import { retrospectiva as T } from "@/content/retrospectiva"
import { topShare } from "@/lib/retrospectiva"
import { cn } from "@/lib/utils"

/*
 * The pieces the Retrospectiva's slides are made of. Sizes are in `cqw`, the card's width, so a slide is the same
 * picture on a phone and on a desk. Colours come from the slide's ground (story.tsx): `currentColor` for the ink,
 * `--acc` for the accent, `--fio` for lines and fills, `--chao` for the ground itself (ink on a filled box); `ouro`
 * only for first place, on the dark grounds.
 */

/** "{x}" filled in; numbers in Brazil's manner. */
export const fill = (line: string, values: Record<string, string | number>) =>
  line.replace(/\{(\w+)\}/g, (_, k: string) => (k in values ? (typeof values[k] === "number" ? number(values[k] as number) : String(values[k])) : `{${k}}`))

/** A piece rising in when its slide comes on, `i`-th of its slide's. */
export const sobe = (i: number): { className: string; style: CSSProperties } => ({ className: "retro-in", style: { "--i": i } as CSSProperties })

export function Eyebrow({ children, i = 0 }: { children: ReactNode; i?: number }) {
  const s = sobe(i)
  return (
    <p className={cn(s.className, "text-[clamp(12px,3.4cqw,15px)] font-medium tracking-[0.12em] text-(--acc) uppercase")} style={s.style}>
      {children}
    </p>
  )
}

/** A line of text under the big things. */
export function Linha({ children, i, className }: { children: ReactNode; i: number; className?: string }) {
  const s = sobe(i)
  return (
    <p className={cn(s.className, "text-[clamp(15px,5cqw,22px)] leading-snug font-medium opacity-90", className)} style={s.style}>
      {children}
    </p>
  )
}

const menos = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * A number counting up from zero while its slide comes on (written straight into the page, frame by frame: nothing
 * re-renders). Screen readers and reduced motion get the number as it is.
 */
export function Num({ value, ativa, atraso = 250 }: { value: number; ativa: boolean; atraso?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const final = number(value)
  useEffect(() => {
    const el = ref.current
    if (!el || !ativa || value <= 0 || menos()) return
    let raf = 0
    let t0 = 0
    const passo = (t: number) => {
      t0 ||= t
      const k = Math.min(1, Math.max(0, (t - t0 - atraso) / 1100))
      el.textContent = number(Math.round(value * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(passo)
    }
    el.textContent = number(0)
    raf = requestAnimationFrame(passo)
    return () => {
      cancelAnimationFrame(raf)
      el.textContent = final
    }
  }, [ativa, value, atraso, final])
  return (
    <>
      <span ref={ref} aria-hidden>
        {final}
      </span>
      <span className="sr-only">{final}</span>
    </>
  )
}

// Roughly how wide each character is in Space Grotesk 600 at this tracking, in em: to size a number to the card.
const largura = (t: string) => [...t].reduce((w, c) => w + (/[.,]/.test(c) ? 0.24 : c === "º" ? 0.4 : c === "%" ? 0.78 : c === "/" ? 0.38 : c === " " ? 0.25 : 0.62), 0)

/**
 * The slide's figure, as wide as the card lets it (`ocupa`, in cqw) but no taller than `max`; `texto` is how it reads
 * once done, which sizes it, and `children` what's drawn (a counting `Num`, a suffix in another size).
 */
export function Gigante({ texto, max = 62, ocupa = 86, i = 1, className, children }: { texto: string; max?: number; ocupa?: number; i?: number; className?: string; children?: ReactNode }) {
  const s = sobe(i)
  return (
    <p
      className={cn(s.className, "-ml-[0.04em] leading-[0.8] font-semibold tracking-[-0.05em] whitespace-nowrap tabular-nums", className)}
      style={{ ...s.style, fontSize: `${Math.min(max, ocupa / largura(texto))}cqw` }}
    >
      {children ?? texto}
    </p>
  )
}

/** What the big figure counts, right under it. */
export function Unidade({ children, i = 2 }: { children: ReactNode; i?: number }) {
  const s = sobe(i)
  return (
    <p className={cn(s.className, "text-[clamp(22px,8.5cqw,40px)] leading-none font-semibold tracking-[-0.03em]")} style={s.style}>
      {children}
    </p>
  )
}

/** A box of the slide's own: a figure over its label. */
export function Caixa({ valor, rotulo, i, destaque, children }: { valor: ReactNode; rotulo: ReactNode; i: number; destaque?: boolean; children?: ReactNode }) {
  const s = sobe(i)
  return (
    <div className={cn(s.className, "cut flex min-w-0 flex-1 flex-col justify-between gap-1 px-[3.5cqw] py-[3cqw]", destaque ? "bg-(--fio) text-(--chao)" : "bg-(--fio)/12")} style={s.style}>
      <span className="flex items-center gap-[1.5cqw] text-[clamp(20px,8cqw,36px)] leading-none font-semibold tracking-[-0.03em] tabular-nums">
        {children}
        {valor}
      </span>
      <span className="text-[clamp(12px,3.6cqw,15px)] leading-tight font-medium opacity-80">{rotulo}</span>
    </div>
  )
}

/** Second and third place's podium: three steps, theirs lit. */
function Podio({ place }: { place: 2 | 3 }) {
  // Left to right as a podium stands: second, first, third.
  const degraus = [
    { n: 2, h: "62%" },
    { n: 1, h: "100%" },
    { n: 3, h: "42%" },
  ]
  return (
    <div aria-hidden className="flex h-[19cqw] w-[26cqw] shrink-0 items-end gap-[1cqw]">
      {degraus.map((d, i) => (
        <span
          key={d.n}
          className={cn(
            "retro-rise grid flex-1 place-items-start justify-center pt-[1cqw] text-[3.4cqw] font-semibold",
            d.n === place ? "bg-(--fio) text-(--chao)" : "bg-(--fio)/18",
          )}
          style={{ height: d.h, "--i": 10 + i * 6 } as CSSProperties}
        >
          {d.n}
        </span>
      ))}
    </div>
  )
}

/**
 * Where someone stands among the crowd, said as strongly as it deserves: first place crowned in gold, second and third
 * on their podium, the top quarter as a stamp ("Top 5%"), and anyone else as "12º de 116". `primeiro` is first place's
 * line ("Ninguém assistiu mais que você"), `top` the others' ("dos que mais assistiram").
 */
export function Posicao({ place, of, primeiro, top, i }: { place: number; of: number; primeiro: string; top: string; i: number }) {
  const s = sobe(i)
  const fora = fill(T.place.of, { n: place, total: of })
  if (place === 1 && of > 1)
    return (
      <div className={cn(s.className, "flex items-center gap-[4cqw]")} style={s.style}>
        <span className="retro-stamp cut flex shrink-0 items-center gap-[1.5cqw] bg-ouro px-[4cqw] py-[2.5cqw] text-navy" style={{ "--i": i + 2 } as CSSProperties}>
          <Crown aria-hidden className="h-[9cqw] w-[9cqw]" strokeWidth={2.25} />
          <span className="text-[13cqw] leading-none font-semibold tracking-[-0.04em]">1º</span>
        </span>
        <span className="text-[clamp(15px,5cqw,22px)] leading-tight font-semibold">{primeiro}</span>
      </div>
    )
  if (place <= 3 && of > 3)
    return (
      <div className={cn(s.className, "flex items-end gap-[4cqw]")} style={s.style}>
        <Podio place={place as 2 | 3} />
        <span className="leading-tight">
          <span className="block text-[11cqw] leading-none font-semibold tracking-[-0.04em]">{fill(T.place.podium, { n: place })}</span>
          <span className="mt-[1.5cqw] block text-[clamp(13px,4.2cqw,18px)] font-medium opacity-85">{top}</span>
        </span>
      </div>
    )
  const share = topShare({ place, of })
  if (share && share <= 25)
    return (
      <div className={cn(s.className, "flex items-center gap-[4cqw]")} style={s.style}>
        <span className="retro-stamp cut flex shrink-0 flex-col bg-(--fio) px-[4cqw] py-[2.5cqw] leading-none text-(--chao)" style={{ "--i": i + 2 } as CSSProperties}>
          <span className="text-[4cqw] font-semibold tracking-[0.12em] uppercase">{T.place.top}</span>
          <span className="text-[14cqw] font-semibold tracking-[-0.05em]">{share}%</span>
        </span>
        <span className="leading-tight">
          <span className="block text-[clamp(15px,5cqw,22px)] font-semibold">{top}</span>
          <span className="mt-[1cqw] block text-[clamp(13px,4cqw,17px)] font-medium opacity-80">{fora}</span>
        </span>
      </div>
    )
  return (
    <p className={cn(s.className, "text-[clamp(18px,7cqw,30px)] leading-tight font-semibold tracking-[-0.02em]")} style={s.style}>
      {fora}
    </p>
  )
}

/**
 * The whole crowd as columns, most first, theirs lit and marked "você": how far ahead (or behind) they are, at a glance.
 * Heights on a square-root scale, so the long tail still shows. Nobody else is named.
 */
export function Torcida({ valores, meu, place, i }: { valores: number[]; meu: number; place: number; i: number }) {
  const ordem = [...valores].sort((a, b) => b - a)
  const max = Math.max(1, ordem[0] ?? 1)
  const eu = Math.max(0, Math.min(ordem.length - 1, place - 1))
  const s = sobe(i)
  return (
    <div className={cn(s.className, "relative pt-[7cqw]")} style={s.style} aria-hidden>
      <span
        className="absolute top-0 -translate-x-1/2 text-[3.6cqw] leading-none font-semibold tracking-[0.08em] whitespace-nowrap uppercase"
        style={{ left: `clamp(5cqw, ${((eu + 0.5) / ordem.length) * 100}%, calc(100% - 5cqw))` }}
      >
        {T.place.you} ↓
      </span>
      <div className="flex h-[24cqw] items-end gap-px border-b border-(--fio)/40">
        {ordem.map((v, k) => (
          <span
            key={k}
            className={cn("retro-rise min-w-0", k === eu ? cn("flex-[4] min-w-[4px]", place === 1 ? "bg-ouro" : "bg-(--fio)") : "flex-1 bg-(--fio)/28")}
            style={{ height: `${Math.max(2, Math.sqrt(meuOu(v, k, eu, meu) / max) * 100)}%`, "--i": Math.round(k * (40 / ordem.length)) } as CSSProperties}
          />
        ))}
      </div>
    </div>
  )
}
// Their own column shows their own figure (a tie elsewhere in the order is the same height anyway).
const meuOu = (v: number, k: number, eu: number, meu: number) => (k === eu ? meu : v)

/**
 * Squares in a grid, `aceso` of them lit (a run of lives, the crowd's seats): a figure drawn as many things. `destaque`
 * is one square in gold (their own seat).
 */
export function Blocos({ total, colunas, destaque, i }: { total: number; colunas: number; destaque?: number; i: number }) {
  const s = sobe(i)
  return (
    <div aria-hidden className={cn(s.className, "grid gap-[1cqw]")} style={{ ...s.style, gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}>
      {Array.from({ length: total }, (_, k) => (
        <span
          key={k}
          className={cn("retro-stamp aspect-square", k === destaque ? "bg-ouro" : "bg-(--fio)/85")}
          style={{ "--i": i + 1 + k * Math.min(0.5, 12 / total) } as CSSProperties}
        />
      ))}
    </div>
  )
}

/**
 * A bar across the card, `parte` of `de` filled, its label inside: the label is drawn twice, in ink on the ground and
 * in the ground's colour on the fill, the fill's copy cut to the fill's width, so it reads wherever the fill ends.
 */
export function Barra({ rotulo, valor, parte, de, i }: { rotulo: string; valor: string; parte: number; de: number; i: number }) {
  const s = sobe(i)
  const texto = (
    <>
      <span className="truncate">{rotulo}</span>
      <span className="tabular-nums">{valor}</span>
    </>
  )
  const rotulos = "absolute inset-0 flex items-center justify-between gap-[3cqw] px-[3cqw] text-[clamp(14px,4.8cqw,21px)] font-semibold"
  return (
    <div className={cn(s.className, "relative h-[11cqw] bg-(--fio)/12")} style={s.style}>
      <span className={rotulos} aria-hidden>
        {texto}
      </span>
      <span
        className={cn(rotulos, "retro-clip bg-(--fio) text-(--chao)")}
        style={{ "--w": `${Math.max(2, (parte / Math.max(1, de)) * 100)}%`, "--i": i + 2 } as CSSProperties}
      >
        {texto}
      </span>
    </div>
  )
}
