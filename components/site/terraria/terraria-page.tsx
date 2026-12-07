import Link from "next/link"
import { DiversosNext } from "@/components/site/diversos/diversos-next"
import { LiveRow } from "@/components/site/diversos/diversos-page"
import { PageIntro } from "@/components/site/page-intro"
import { shortDate, weekday } from "@/components/site/ranked/format"
import { EmptyState, Fold, Section } from "@/components/site/ui"
import { guidePath } from "@/components/site/terraria/guide-page"
import { GUIDE_PAGES, stageGuides } from "@/components/site/terraria/guia"
import { REFERENCES } from "@/components/site/terraria/references-page"
import { GLOSSARIO } from "@/lib/terraria-glossario"
import { Trail } from "@/components/site/terraria/trail"
import { BOSSES, CREDITS, RUN } from "@/content/terraria"
import { games } from "@/content/projects"
import { livePath } from "@/lib/channel"
import { hours, type OtherGame, type playedOf } from "@/lib/diversos"
import type { Live } from "@/lib/lives"
import { bossesDown, checkTerraria, save, terrariaPath } from "@/lib/terraria"

const number = (n: number) => n.toLocaleString("pt-BR")
const NONE = "–"

export const TERRARIA_INTRO = {
  title: "Minha trajetória com Terraria",
  description: "Do primeiro dia ao Senhor da Lua, no Clássico, com um guia aberto pra cada etapa. Quem quiser pode seguir junto.",
}

const T = {
  next: "Próxima live",
  how: "Como funciona",
  method:
    "Depois de cada live, a trilha é lida do mundo e do meu personagem: os chefes que caíram, os eventos, o hardmode, a minha vida e a mana. Nenhum passo é marcado na mão. Cada etapa tem a sua página do guia, aberta pra quem quiser ler antes.",
  read: (day: string) => `Lido do mundo em ${shortDate(day)}.`,
  unread: "A run ainda não começou. Os números entram depois da primeira live.",
  pages: "O guia",
  glossary: "Glossário",
  references: "Referências",
  server: "O servidor",
  serverLine: "A run é jogada num servidor com a torcida. Como entrar e as regras saem antes da primeira live.",
  lives: "Lives",
  livesEmpty: "Nenhuma live de Terraria ainda. Quando tiver, ela entra aqui com o vídeo.",
}

/** /conteudo/diversos/terraria: the trail (trail.tsx), the run's numbers from the save, the guide's pages and the lives. */
export function TerrariaPage({ game, played }: { game: OtherGame; played: ReturnType<typeof playedOf> }) {
  checkTerraria(stageGuides().map((page) => page.stage!))
  const links = Object.fromEntries(played.lives.map(({ live }) => [live.date, livePath(live.date)]))
  const guides = Object.fromEntries(stageGuides().map((page) => [page.stage!, guidePath(page)]))
  const player = save.player
  const stats = [
    { label: "Chefes", value: `${bossesDown(save)}/${Object.keys(BOSSES).length}` },
    { label: "Vida", value: player ? number(player.life) : NONE },
    { label: "Mana", value: player ? number(player.mana) : NONE },
    { label: "Mortes", value: player ? number(player.deaths) : NONE },
    { label: "No jogo", value: player ? hours(player.seconds) : NONE },
    { label: "Dificuldade", value: RUN.difficulty },
    { label: "Versão", value: RUN.version },
  ]

  return (
    <>
      <PageIntro title={TERRARIA_INTRO.title} description={TERRARIA_INTRO.description} />

      <div className="mt-12">
        <Trail
          save={save}
          guides={guides}
          lives={links}
          stats={
            <div className="mt-8 space-y-4">
              <dl className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <dt className="eyebrow text-muted">{stat.label}</dt>
                    <dd className="mt-1 text-xl font-semibold tabular-nums tracking-[-0.02em] text-klein">{stat.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="space-y-1 text-[13px] text-muted">
                <p>{save.read ? T.read(save.read) : T.unread}</p>
                <DiversosNext main={games.map((each) => each.id)} categoryId={game.categoryId} name={game.category} prefix={`${T.next}: `} className="block" />
              </div>
              <Fold summary={T.how}>{T.method}</Fold>
            </div>
          }
        />

        <div className="mt-16 space-y-16">
          <Section title={T.pages}>
            <ul className="grid gap-x-6 sm:grid-cols-2">
              {GUIDE_PAGES.map((page) => (
                <li key={page.slug} className="border-b border-line py-2.5">
                  <Link href={guidePath(page)} className="text-[15px] font-medium text-ink transition-colors hover:text-klein">
                    {page.title}
                  </Link>
                </li>
              ))}
              <li className="border-b border-line py-2.5">
                <Link href={terrariaPath(GLOSSARIO)} className="text-[15px] font-medium text-ink transition-colors hover:text-klein">
                  {T.glossary}
                </Link>
              </li>
              <li className="border-b border-line py-2.5">
                <Link href={terrariaPath(REFERENCES)} className="text-[15px] font-medium text-ink transition-colors hover:text-klein">
                  {T.references}
                </Link>
              </li>
            </ul>
          </Section>
          <Section title={T.server}>
            <p className="max-w-[38rem] text-[15px] leading-[1.6] text-muted">{T.serverLine}</p>
          </Section>
          <Section title={T.lives}>
            {played.lives.length === 0 ? (
              <EmptyState>{T.livesEmpty}</EmptyState>
            ) : (
              <ul className="space-y-4">
                {played.lives.map(({ live, seconds }: { live: Live; seconds: number }) => (
                  <li key={live.date}>
                    <LiveRow live={live} meta={[weekday(live.date), hours(seconds)].join(" · ")} />
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <p className="mt-16 max-w-[38rem] text-[12px] leading-[1.6] text-muted">{CREDITS}</p>
    </>
  )
}
