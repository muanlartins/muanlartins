"use client"

import { ArrowRight, BookOpen, Check, Cog, Columns3, Eye, Flame, Flower2, Home, Moon, Pickaxe, Shield, Skull, Sparkles, Worm, type LucideIcon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { RankHeader } from "@/components/site/roadmap/rank-header"
import { shortDate } from "@/components/site/ranked/format"
import { Lattice, cardClass } from "@/components/site/ui"
import { Timeline } from "@/components/ui/timeline"
import { STAGES, type Stage, type StageIcon, type Step } from "@/content/terraria"
import { currentRank } from "@/lib/progress"
import { TOTAL_STEPS, doneIn, fillsOf, nextStep, type Save } from "@/lib/terraria"
import { cn } from "@/lib/utils"

const T = {
  now: "Próximo passo",
  finished: "O Senhor da Lua caiu. Valeu, galera!",
  steps: (done: number) => `${done} de ${TOTAL_STEPS} passos`,
  stage: (n: number) => `Etapa ${n}`,
  detours: "No caminho, se der",
  guide: "Abrir o guia da etapa",
  soon: "Guia em breve",
  done: "Feito: ",
  missing: "Falta: ",
}

const ICONS: Record<StageIcon, LucideIcon> = {
  home: Home,
  eye: Eye,
  worm: Worm,
  skull: Skull,
  flame: Flame,
  sparkles: Sparkles,
  cog: Cog,
  flower: Flower2,
  shield: Shield,
  book: BookOpen,
  columns: Columns3,
  moon: Moon,
}

/**
 * The trail: where the run is, the numbers (`stats`), then the stages on the fundamentals' rail, each with its steps
 * (the run's, from the save), its detours and its page of the guide. Nothing here is the visitor's to mark.
 */
export function Trail({ save, guides, lives, stats }: { save: Save; guides: Record<string, string>; lives: Record<string, string>; stats: ReactNode }) {
  const fills = fillsOf(save)
  const current = currentRank(fills)
  const next = nextStep(save)
  const done = STAGES.reduce((sum, stage) => sum + doneIn(stage, save), 0)

  return (
    <>
      <div className="cut relative overflow-hidden bg-klein text-paper">
        <Lattice fade="bottom" />
        <div className="relative space-y-2 p-6">
          {next ? (
            <>
              <p className="eyebrow text-klein-claro">{T.now}</p>
              <p className="text-2xl font-medium tracking-[-0.02em]">{next.step.text}</p>
              <a href={`#${next.stage.id}`} className="inline-block text-[13px] text-klein-claro underline-offset-4 hover:underline focus-visible:outline-paper">
                {T.stage(current + 1)} · {next.stage.title}
              </a>
              {guides[next.stage.id] && (
                <Link href={guides[next.stage.id]} className="flex w-fit items-center gap-1.5 pt-2 text-[15px] font-medium underline-offset-4 hover:underline focus-visible:outline-paper">
                  {T.guide}
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </Link>
              )}
            </>
          ) : (
            <p className="text-2xl font-medium tracking-[-0.02em]">{T.finished}</p>
          )}
          <p className="pt-3 text-[13px] tabular-nums text-klein-claro">{T.steps(done)}</p>
        </div>
      </div>

      {stats}

      <section className="mt-16">
        <Timeline
          fills={fills}
          current={current}
          marker={() => (
            <span className="grid h-7 w-7 place-items-center bg-klein text-paper">
              <Pickaxe aria-hidden className="h-4 w-4" />
            </span>
          )}
          data={STAGES.map((stage, index) => ({
            id: stage.id,
            dot: <span className={cn("h-4 w-4 rotate-45 border-2 border-klein", index <= current ? "bg-klein" : "bg-ground")} />,
            title: <StageHeader stage={stage} n={index + 1} save={save} ahead={index > current} />,
            content: <StageBody stage={stage} save={save} lives={lives} guide={guides[stage.id]} next={next?.step.key} />,
          }))}
        />
      </section>
    </>
  )
}

function StageHeader({ stage, n, save, ahead }: { stage: Stage; n: number; save: Save; ahead: boolean }) {
  const Icon = ICONS[stage.icon]
  return (
    <div>
      <span aria-hidden className={cn("cut mb-3 grid h-14 w-14 place-items-center", ahead ? "bg-klein/15 text-klein" : "bg-klein text-paper")}>
        <Icon className="h-6 w-6" />
      </span>
      <p className="eyebrow mb-1 text-muted">{T.stage(n)}</p>
      <RankHeader name={stage.title} color="var(--color-klein)" summary={stage.summary} done={doneIn(stage, save)} total={stage.steps.length} ahead={ahead} />
    </div>
  )
}

function StageBody({ stage, save, lives, guide, next }: { stage: Stage; save: Save; lives: Record<string, string>; guide?: string; next?: string }) {
  return (
    <div className="space-y-6">
      <ul className="flex flex-wrap gap-1.5">
        {stage.steps.map((step) => (
          <li key={step.key}>
            <StepChip step={step} save={save} lives={lives} next={step.key === next} />
          </li>
        ))}
      </ul>
      {stage.detours && (
        <div>
          <p id={`desvios-${stage.id}`} className="eyebrow mb-2 text-muted">
            {T.detours}
          </p>
          <ul aria-labelledby={`desvios-${stage.id}`} className="flex flex-wrap gap-1.5">
            {stage.detours.map((step) => (
              <li key={step.key}>
                <StepChip step={step} save={save} lives={lives} next={false} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {guide ? (
        <Link href={guide} className={cn(cardClass, "group flex items-center justify-between gap-4 px-4 py-3 backdrop-blur-sm transition-colors hover:border-klein")}>
          <span className="text-[15px] font-medium text-ink group-hover:text-klein">{T.guide}</span>
          <ArrowRight aria-hidden className="h-4 w-4 text-klein" />
        </Link>
      ) : (
        <p className="text-[13px] text-muted">{T.soon}</p>
      )}
    </div>
  )
}

function Box({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={cn("grid h-3.5 w-3.5 shrink-0 place-items-center border", on ? "border-paper/80" : "border-line-strong")}>
      {on && <Check className="h-2.5 w-2.5" strokeWidth={3.5} />}
    </span>
  )
}

/** A step: Klein once the save has it (a link to the live it was done in), ringed when it's the next. */
function StepChip({ step, save, lives, next }: { step: Step; save: Save; lives: Record<string, string>; next: boolean }) {
  const fact = save.done[step.key]
  const href = fact?.live ? lives[fact.live] : undefined
  const title = fact?.date ? `Feito ${href ? "na live de" : "em"} ${shortDate(fact.date)}` : undefined
  const className = cn("inline-flex items-center gap-1.5 px-2 py-1 text-[14px] tabular-nums", fact ? "bg-klein text-paper" : "bg-klein/[0.06] text-ink", next && "ring-2 ring-klein")
  const inner = (
    <>
      <Box on={!!fact} />
      <span className="sr-only">{fact ? T.done : T.missing}</span>
      {step.text}
      {title && <span className="sr-only">, {title}</span>}
    </>
  )
  return href ? (
    <Link href={href} title={title} className={cn(className, "transition-colors hover:bg-navy")}>
      {inner}
    </Link>
  ) : (
    <span title={title} className={className}>
      {inner}
    </span>
  )
}
