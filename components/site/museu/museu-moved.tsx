"use client"

import Link from "next/link"
import { useEffect } from "react"
import { PageIntro } from "@/components/site/page-intro"
import { channel } from "@/content/channel"
import { channelPath } from "@/lib/channel"
import { localize } from "@/lib/site"

/**
 * The Museu's address until 2027-01-01, /conteudo/rocket-league/museu, sent to the channel's with its `#` (a work, a
 * room): links to it are out in descriptions, the chat and Discord.
 */
export function MuseuMoved() {
  useEffect(() => window.location.replace(`${channelPath("museu")}${window.location.hash}`), [])
  return (
    <PageIntro title={localize(channel.museu.title)} description="O Museu agora fica na página do canal.">
      <Link href={channelPath("museu")} className="text-[15px] font-medium text-klein underline underline-offset-4">
        Ver o Museu
      </Link>
    </PageIntro>
  )
}
