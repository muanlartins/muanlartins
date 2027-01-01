import { MuseuRooms } from "@/components/site/museu/museu-rooms"
import { PageIntro } from "@/components/site/page-intro"
import { OBRAS } from "@/content/museu"
import { livePath } from "@/lib/channel"
import { recordingStarts } from "@/lib/matches"

/**
 * O Museu (content/museu.ts), at /canal/museu: the chat's history in Rocket League, in four rooms. The draws, each with
 * everyone's numbers. The works, the channel's historic
 * moments as paintings on a wall: each plays its play in its frame (muted, in a loop, only while it's on screen and
 * never under reduced motion: brand/interface.md, "Motion") and opens the moment as it happened, with the live's sound,
 * and the second of the live where it is. The titles and the ranking of the viewers' matches (lib/disputas.ts), read in
 * the browser; each game links its moment in the live by when it ended and the day's recording start.
 */
export function MuseuPage({ title, description, credits, lives, edicoes }: {
  title: string
  description: string
  credits: string
  lives: string[]
  /** The co-stream days' VOD edits (Live.edicao), by day. */
  edicoes: Record<string, [number, number][]>
}) {
  const obras = OBRAS.map((obra) => ({ ...obra, href: lives.includes(obra.live) ? `${livePath(obra.live)}#t=${obra.at}` : undefined }))
  return (
    <>
      <PageIntro title={title} description={description} />
      <MuseuRooms obras={obras} clock={{ gravacoes: recordingStarts(), lives, edicoes }} />
      <p className="mt-16 text-[13px] leading-[1.6] text-muted">{credits}</p>
    </>
  )
}
