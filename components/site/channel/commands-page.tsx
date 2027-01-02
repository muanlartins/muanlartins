import { Cake, ArrowRight, Clapperboard, Crown, Drama, GraduationCap, Hand, Link2, Mic, PartyPopper, Popcorn, Sigma, Swords, Trophy, type LucideIcon } from "lucide-react"
import { CommandCards } from "@/components/site/channel/command-cards"
import { CommandMap } from "@/components/site/channel/command-map"
import { CommandName } from "@/components/site/channel/command-name"
import { StandDemo } from "@/components/site/channel/stand-demo"
import { Callout, DefList, DocPage, DocSection, docsLinks } from "@/components/site/docs"
import { ButtonLink } from "@/components/site/ui"
import { channel } from "@/content/channel"
import { channelPath } from "@/lib/channel"
import { commands, type CommandGroup } from "@/lib/commands"
import { localize, profileSlug } from "@/lib/site"

const T = localize(channel)
const C = T.comandos
const TERM = "14rem"

/** Each place or moment's sign, on the map and nowhere else. */
const ICONS: Record<CommandGroup["id"], LucideIcon> = {
  arquibancada: PartyPopper,
  lanches: Popcorn,
  camarote: Crown,
  partidas: Trophy,
  galvao: Mic,
  aula: GraduationCap,
  cinema: Clapperboard,
  teatro: Drama,
  ringue: Swords,
  festa: Cake,
  fim: Hand,
  numeros: Sigma,
  links: Link2,
}

/**
 * /canal/comandos, a documentation page: every way to take part in the live from the chat, from
 * public/stream/comandos.json (the same list the stand's tips, the chat bot and the Twitch panel come from), grouped
 * by where and when each works. A map of them first (each place with its commands as chips), then a section per
 * group: the stand's moves tried on sample fans, its snacks and walks as cards with pictures, the rest as ruled
 * lists; then the rewards for Twitch's channel points and the way to Σ's own page.
 */
export function CommandsPage() {
  const { grupos, recompensas } = commands()
  const toc = [...grupos.map((g) => ({ id: g.id, title: g.titulo })), { id: "recompensas", title: recompensas.titulo }, { id: "sigma", title: C.sigma.title }]
  const count = grupos.reduce((n, g) => n + g.comandos.length, 0)

  return (
    <DocPage
      trail={[{ label: T.title, href: channelPath() }]}
      title={C.title}
      description={C.description}
      meta={[
        { label: C.meta.commands, value: count },
        { label: C.meta.rewards, value: recompensas.itens.length },
      ]}
      toc={toc}
      more={docsLinks(channelPath("comandos"))}
    >
      <CommandMap groups={grupos} icons={ICONS} label={C.map} />

      {grupos.map((grupo, i) => (
        <DocSection key={grupo.id} id={grupo.id} n={i + 1} title={grupo.titulo} description={grupo.texto}>
          {grupo.id === "arquibancada" ? (
            <StandDemo commands={grupo.comandos} you={C.you} hint={C.tryIt} shout={C.shout} also={C.also} term={TERM} />
          ) : grupo.id === "lanches" ? (
            <CommandCards commands={grupo.comandos} also={C.also} />
          ) : (
            <DefList
              termWidth={TERM}
              head={grupo.comandos.length > 2 ? [C.head.command, C.head.does] : undefined}
              items={grupo.comandos.map((c) => ({ key: c.comando, term: <CommandName command={c} also={C.also} />, detail: c.texto }))}
            />
          )}
          {grupo.nota && <p className="mt-3 max-w-[38rem] text-[13px] leading-[1.5] text-muted">{grupo.nota}</p>}
          {grupo.id === "arquibancada" && (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[15px] text-ink">{C.profile.text}</p>
              <ButtonLink href={`/${profileSlug()}`} variant="secondary" className="w-fit shrink-0">
                {C.profile.cta}
                <ArrowRight aria-hidden className="h-4 w-4" />
              </ButtonLink>
            </div>
          )}
        </DocSection>
      ))}

      <DocSection id="recompensas" n={grupos.length + 1} title={recompensas.titulo} description={recompensas.texto}>
        <DefList
          termWidth={TERM}
          head={[C.head.reward, C.head.does, C.head.cost]}
          items={recompensas.itens.map((r) => ({
            key: r.nome,
            term: <span className="text-[15px] font-medium text-klein">{r.nome}</span>,
            detail: r.texto,
            aside: `${r.custo} ${C.points}`,
          }))}
        />
        <Callout className="mt-6">{C.notSigma}</Callout>
      </DocSection>

      <DocSection id="sigma" n={grupos.length + 2} title={C.sigma.title} description={C.sigma.text}>
        <ButtonLink href={channelPath("sigma")} variant="secondary" icon={<Sigma aria-hidden className="h-4 w-4" />}>
          {C.sigma.cta}
        </ButtonLink>
      </DocSection>
    </DocPage>
  )
}
