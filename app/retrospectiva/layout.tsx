import { ChannelMenu } from "@/components/site/channel/channel-menu"
import { GameNotices } from "@/components/site/game-notices"

/** The Retrospectiva is the channel's, with its menu, like a viewer's page (it shows Rocket League's emblems too). */
export default function RetrospectivaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <ChannelMenu />
      {children}
      <GameNotices />
    </div>
  )
}
