import { ChannelMenu } from "@/components/site/channel/channel-menu"
import { GameNotices } from "@/components/site/game-notices"

/** The games are the channel's, with its menu. */
export default function JogarLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <ChannelMenu />
      {children}
      <GameNotices />
    </div>
  )
}
