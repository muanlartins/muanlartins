"use client"

import { Play } from "lucide-react"
import { useRef, useState, type ReactNode } from "react"
import cenas from "@/content/terraria-cenas.json"
import { cn } from "@/lib/utils"

/**
 * The guide's scenes, built and filmed in the game itself (Luan, 2026-12-07: gifs of the fights, the arenas, houses to
 * copy) by scripts/terraria_diretor.py with the Diretor mod on tModLoader, into public/terraria/cenas/ and
 * content/terraria-cenas.json (each at the art's own pixels). A photo stands still; a clip waits on its first frame with
 * a play mark and plays only while the pointer is on it or after a tap ("The site stays still at rest").
 */

interface Scene {
  src: string
  w: number
  h: number
  poster?: string
  seconds?: number
}

const SCENES = cenas as Record<string, Scene | undefined>

const pixel = { imageRendering: "pixelated" } as const

const BUILT = "Montado no próprio jogo (tModLoader)."
const FILMED = "Filmado no próprio jogo (tModLoader), com o personagem num roteiro."

/** A numbered mark over a photo, at the art's pixel (x, y), its words in the list under it. */
export interface Mark {
  x: number
  y: number
  label: ReactNode
}

function Caption({ children, marks, credit }: { children?: ReactNode; marks?: Mark[]; credit?: string }) {
  return (
    <figcaption className="mt-2 space-y-2 text-[13px] leading-[1.5] text-muted">
      {marks && (
        <ol className="grid gap-x-4 gap-y-1 text-ink sm:grid-cols-2">
          {marks.map((mark, index) => (
            <li key={index} className="flex items-baseline gap-2">
              <span className="grid h-[18px] w-[18px] shrink-0 translate-y-[3px] place-items-center bg-klein text-[11px] font-semibold tabular-nums text-paper">{index + 1}</span>
              <span>{mark.label}</span>
            </li>
          ))}
        </ol>
      )}
      {children && <p className="text-ink">{children}</p>}
      {credit && <p>{credit}</p>}
    </figcaption>
  )
}

/**
 * A place built in the game (an arena, a house), drawn `scale` times its pixels, never wider than the page. `credit`
 * off where a group of them says it once (a gallery).
 */
export function Photo({ scene, scale = 2, marks, credit = true, children, className }: { scene: string; scale?: number; marks?: Mark[]; credit?: boolean; children?: ReactNode; className?: string }) {
  const photo = SCENES[scene]
  if (!photo) return null
  return (
    <figure className={cn("max-w-full", className)} style={{ width: photo.w * scale }}>
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- pixel art at its own size, from a static export */}
        <img src={photo.src} alt="" width={photo.w * scale} height={photo.h * scale} loading="lazy" style={pixel} className="block h-auto w-full" />
        {marks?.map((mark, index) => (
          <span
            key={index}
            aria-hidden
            className="absolute grid h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 place-items-center bg-klein text-[11px] font-semibold tabular-nums text-paper ring-2 ring-paper"
            style={{ left: `${(mark.x / photo.w) * 100}%`, top: `${(mark.y / photo.h) * 100}%` }}
          >
            {index + 1}
          </span>
        ))}
      </div>
      <Caption marks={marks} credit={credit ? BUILT : undefined}>
        {children}
      </Caption>
    </figure>
  )
}

/** A fight filmed in the game: its first frame and a play mark; it plays under the pointer, or after a tap. */
export function Clip({ scene, children, className }: { scene: string; children?: ReactNode; className?: string }) {
  const clip = SCENES[scene]
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  if (!clip) return null
  const play = () => void video.current?.play().catch(() => undefined)
  const pause = () => video.current?.pause()
  return (
    <figure className={cn("max-w-full", className)} style={{ width: clip.w }}>
      <button
        type="button"
        aria-label={playing ? "Pausar" : "Tocar"}
        onPointerEnter={(event) => event.pointerType === "mouse" && play()}
        onPointerLeave={(event) => event.pointerType === "mouse" && pause()}
        onClick={() => (video.current?.paused ? play() : pause())}
        className="cut group relative block w-full overflow-hidden bg-navy"
      >
        <video
          ref={video}
          src={clip.src}
          poster={clip.poster}
          width={clip.w}
          height={clip.h}
          muted
          loop
          playsInline
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          style={pixel}
          className="block h-auto w-full"
        />
        <span aria-hidden className={cn("absolute bottom-3 left-3 flex items-center gap-1.5 bg-klein px-2 py-1 text-[12px] font-medium text-paper transition-opacity", playing && "opacity-0")}>
          <Play className="h-3.5 w-3.5 fill-current" />
          {clip.seconds && `${Math.round(clip.seconds)} s`}
        </span>
      </button>
      <Caption credit={FILMED}>{children}</Caption>
    </figure>
  )
}
