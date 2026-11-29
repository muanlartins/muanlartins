import { MuseuWall } from "@/components/site/museu/museu-wall"
import { PageIntro } from "@/components/site/page-intro"
import { OBRAS } from "@/content/museu"
import { livePath } from "@/lib/channel"

/**
 * O Museu (content/museu.ts): the channel's historic moments as paintings on a wall. Each plays its play in its frame
 * (muted, in a loop, only while it's on screen and never under reduced motion: brand/interface.md, "Motion") and
 * opens the moment as it happened, with the live's sound, and the second of the live where it is.
 */
export function MuseuPage({ title, description, credits, lives }: { title: string; description: string; credits: string; lives: string[] }) {
  const obras = OBRAS.map((obra) => ({ ...obra, href: lives.includes(obra.live) ? `${livePath(obra.live)}#t=${obra.at}` : undefined }))
  return (
    <>
      <PageIntro title={title} description={description} />
      <MuseuWall obras={obras} />
      <p className="mt-16 text-[13px] leading-[1.6] text-muted">{credits}</p>
    </>
  )
}
