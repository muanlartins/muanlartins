import type { CSSProperties } from "react"
import arte from "@/content/terraria-arte.json"
import { cn } from "@/lib/utils"

/**
 * Terraria's own sprites (Luan, 2026-12-07: the guide needed pictures; "do jogo instalado"), read from the installed
 * game by scripts/terraria_arte.py into public/terraria/ and content/terraria-arte.json, by the English name the guide
 * gives each thing. Pixel art: drawn at whole pixels, never smoothed.
 */

export interface Sprite {
  src: string
  w: number
  h: number
}

export interface Portrait extends Sprite {
  /** Frames one under the other, `h` each. */
  frames: number
}

const ICONS = arte.icons as Record<string, Sprite | undefined>
const PORTRAITS = arte.portraits as Record<string, Portrait | undefined>

export const iconOf = (en: string) => ICONS[en]
export const portraitOf = (en: string) => PORTRAITS[en]

const pixel: CSSProperties = { imageRendering: "pixelated" }

/** An item's, NPC's or boss's icon, at the game's size, sat on the line of text it's in. */
export function Icon({ en, className, scale = 1 }: { en: string; className?: string; scale?: number }) {
  const icon = ICONS[en]
  if (!icon) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element -- pixel art at its own size, from a static export
    <img src={icon.src} alt="" width={icon.w * scale} height={icon.h * scale} loading="lazy" style={pixel} className={cn("inline-block max-w-none", className)} />
  )
}

/**
 * A boss as the game draws it: its first frame at rest, its frames in a loop while the pointer is on what holds it
 * (`group`), never by itself ("The site stays still at rest", brand/interface.md). A small one is drawn twice as big.
 */
export function BossSprite({ en, className }: { en: string; className?: string }) {
  const portrait = PORTRAITS[en]
  if (!portrait) return null
  const scale = portrait.h < 80 ? 2 : 1
  return (
    <div className={cn("relative max-w-full overflow-hidden", className)} style={{ width: portrait.w * scale, aspectRatio: `${portrait.w} / ${portrait.h}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pixel art at its own size, from a static export */}
      <img
        src={portrait.src}
        alt=""
        width={portrait.w * scale}
        height={portrait.h * portrait.frames * scale}
        loading="lazy"
        style={{ ...pixel, "--frames": portrait.frames } as CSSProperties}
        className={cn("block h-auto w-full max-w-none", portrait.frames > 1 && "terraria-frames")}
      />
    </div>
  )
}
