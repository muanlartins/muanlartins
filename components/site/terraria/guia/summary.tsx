import { BossSprite, Icon, iconOf, portraitOf } from "@/components/site/terraria/arte"
import type { SummaryGroup } from "@/components/site/terraria/guia/guide"
import { Hover } from "@/components/site/terraria/guia/parts"
import type { Stage } from "@/content/terraria"

/**
 * A stage at a glance (`Guide.summary`): the stage on top, its boss as the game draws it (its frames play under the
 * pointer), and a trunk down from it with a branch for each thing it takes, numbered in the order they're done, each
 * thing with its icon from the game, side by side as the width allows.
 */
export function StageSummary({ stage, number, groups }: { stage: Stage; number: number; groups: SummaryGroup[] }) {
  const art = portraitOf(stage.art) ? <BossSprite en={stage.art} /> : <Icon en={stage.art} scale={2} />
  return (
    <figure className="max-w-[48rem]">
      <div className="cut group flex w-fit max-w-full items-center gap-5 bg-klein px-5 py-4 text-paper">
        <div className="grid shrink-0 place-items-center [&>div]:max-w-[8rem]">{art}</div>
        <div className="min-w-0">
          <p className="eyebrow text-klein-claro">Etapa {number}</p>
          <p className="mt-1 text-xl font-medium tracking-[-0.02em]">{stage.title}</p>
          <p className="mt-1 max-w-[24rem] text-[13px] leading-[1.5] text-klein-claro">{stage.summary}</p>
        </div>
      </div>

      {/* The trunk, from the stage down to its last branch: each branch draws its piece. */}
      <ol className="ml-6 space-y-3 pt-3">
        {groups.map((group, index) => (
          <li key={group.title} className="relative pl-5">
            <span aria-hidden className="absolute -top-3 left-0 h-9 w-px bg-klein/40" />
            {index < groups.length - 1 && <span aria-hidden className="absolute bottom-0 left-0 top-6 w-px bg-klein/40" />}
            <span aria-hidden className="absolute left-0 top-6 h-px w-5 bg-klein/40" />
            <div className="cut bg-klein/[0.06] px-4 pb-4 pt-3">
              <p className="flex items-baseline gap-2">
                <span className="text-[15px] font-semibold tabular-nums text-klein">{index + 1}</span>
                <span className="eyebrow text-ink">{group.title}</span>
              </p>
              <ul className="mt-3 grid gap-x-4 gap-y-2.5 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]">
                {group.items.map((item) => (
                  <li key={item.label} className="flex items-center gap-2.5">
                    <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center bg-paper/70">
                      {item.en && iconOf(item.en) ? <Icon en={item.en} /> : <span className="h-1.5 w-1.5 bg-klein" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-medium leading-[1.3] text-ink">{item.en ? <Hover en={item.en}>{item.label}</Hover> : item.label}</span>
                      {item.note && <span className="block text-[12px] leading-[1.4] text-muted">{item.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </figure>
  )
}
