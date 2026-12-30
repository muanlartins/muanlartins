import { notFound } from "next/navigation"
import { JogarPage } from "@/components/site/jogar/jogar-page"
import { jogar } from "@/content/jogar"
import { sectionMetadata } from "@/lib/metadata"
import { SALA_API } from "@/lib/sala"
import { hasSection, ORIGIN } from "@/lib/site"

export function generateMetadata() {
  if (!hasSection("channel")) return {}
  return {
    ...sectionMetadata("channel", { title: jogar.title, description: jogar.description }),
    alternates: { canonical: `${ORIGIN}/jogar` },
    // Until the room exists, search engines stay off it.
    ...(SALA_API ? {} : { robots: { index: false } }),
  }
}

/** /jogar: the address read off the live's screen, so it's short and outside /canal. */
export default function Page() {
  // The English site has no channel.
  if (!hasSection("channel")) notFound()
  return <JogarPage />
}
