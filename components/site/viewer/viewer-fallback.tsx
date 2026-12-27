"use client"

import { useSyncExternalStore, type ReactNode } from "react"
import { GameNotices } from "@/components/site/game-notices"
import { ChannelMenu } from "@/components/site/channel/channel-menu"
import { Retrospectiva } from "@/components/site/retrospectiva/retrospectiva"
import { LinkCurto } from "@/components/site/viewer/link-curto"
import { ViewerPage } from "@/components/site/viewer/viewer-page"
import { RETRO_SLUG } from "@/lib/retrospectiva"
import { hasSection } from "@/lib/site"
import { isLogin, VIEWER_SLUG } from "@/lib/viewer"

/** The page and login in /torcedor/<login> or /retrospectiva/<login>, or null for any other address. */
function viewerLogin(path: string) {
  const [, first, second, ...rest] = path.replace(/\.html$/, "").replace(/\/$/, "").split("/")
  const candidate = (second ?? "").toLowerCase()
  if (!hasSection("channel") || rest.length || !isLogin(candidate)) return null
  return first === VIEWER_SLUG || first === RETRO_SLUG ? { page: first, login: candidate } : null
}

/**
 * The 404 page, unless the address is a viewer's page the build didn't know yet (/torcedor/<login>: someone who watched
 * for the first time after the last release) or their Retrospectiva (/retrospectiva/<login>): then it, drawn in the
 * browser like every other.
 */
export function ViewerFallback({ children }: { children: ReactNode }) {
  // The address, read in the browser only (null while the page is built and hydrated).
  const path = useSyncExternalStore(
    () => () => {},
    () => location.pathname,
    () => null,
  )
  const found = path === null ? undefined : viewerLogin(path)
  // Nothing until the address is read, so a viewer's page doesn't flash the 404 first.
  if (found === undefined) return null
  // A short link to a fan (/t/<id>, lib/curto.ts).
  const curto = hasSection("channel") ? /^\/t\/([a-z0-9]{4,12})\/?$/.exec(path ?? "")?.[1] : undefined
  if (curto) return <LinkCurto id={curto} />
  if (!found) return children
  return (
    <div className="relative">
      <ChannelMenu />
      {found.page === RETRO_SLUG ? <Retrospectiva login={found.login} /> : <ViewerPage login={found.login} />}
      <GameNotices />
    </div>
  )
}
