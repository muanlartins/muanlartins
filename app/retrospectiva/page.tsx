import { notFound } from "next/navigation"
import { Entrada } from "@/components/site/retrospectiva/entrada"
import { ABERTA, retrospectiva } from "@/content/retrospectiva"
import { sectionMetadata } from "@/lib/metadata"
import { retroPath } from "@/lib/retrospectiva"
import { hasSection, ORIGIN } from "@/lib/site"

export function generateMetadata() {
  if (!hasSection("channel")) return {}
  return {
    ...sectionMetadata("channel", { title: retrospectiva.title, description: retrospectiva.description }),
    alternates: { canonical: `${ORIGIN}${retroPath()}` },
    // Until it's out, search engines stay off it.
    ...(ABERTA ? {} : { robots: { index: false } }),
  }
}

/** /retrospectiva: yours once signed in, or anyone's by their Twitch name (components/site/retrospectiva/entrada.tsx). */
export default function Page() {
  // The English site has no channel.
  if (!hasSection("channel")) notFound()
  return <Entrada />
}
