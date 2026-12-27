"use client"

import { Check } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Icon, iconOf } from "@/components/site/terraria/arte"
import { cn } from "@/lib/utils"

/**
 * The run at a glance, Celeste's mountain for Terraria: the world cut through, from the sky to the Submundo, drawn in
 * the brand's tokens with the game's blocky ground, each stage pinned where it happens with its boss's sprite and its
 * number, and the stages listed in order under it (the map says where, the list says when: Luan, 2026-12-07, the first
 * map's route across the world read "confuso", its numbers too small). Pointing at a stage in either lights it in
 * both. It stands still; the rail under it moves.
 */

const W = 640
const H = 300
/** The layers' tops, as the game names them. */
const SURFACE = 112
const UNDERGROUND = 160
const CAVERNS = 206
const UNDERWORLD = 252
const BLOCK = 8
/** A pin's box and its number's. */
const PIN = 34
const BADGE = 20

/** Where each stage happens, in its order (content/terraria.ts's STAGES), its pin's middle. */
const PINS: [number, number][] = [
  [320, 84], // os primeiros dias: a casa, no centro do mundo
  [380, 40], // o Olho: a noite, no céu
  [420, 190], // o mal do mundo: no fundo do abismo
  [88, 46], // Esqueletron: no alto do Calabouço
  [300, 270], // a Parede de Carne: no Submundo
  [200, 186], // o hardmode: os altares nas cavernas
  [250, 40], // os mecânicos: outra noite
  [496, 186], // Plantera: na Selva subterrânea
  [548, 236], // o Golem: no Templo, no fundo da Selva
  [150, 92], // o Cultista: na porta do Calabouço
  [600, 64], // as colunas: nos cantos do mundo
  [470, 24], // o Senhor da Lua
]

/** The ground's top, a block at a time: hills from a fixed sum of waves, the oceans at the ends, the Selva lower. */
function surfaceAt(x: number) {
  if (x < 40 || x >= W - 40) return SURFACE + 16
  const hills = Math.sin(x / 37) * 6 + Math.sin(x / 13 + 1) * 3 + (x > 450 && x < 570 ? 6 : 0)
  return SURFACE + Math.round(hills / 4) * 4
}

function groundPath() {
  let d = `M0 ${H}V${surfaceAt(0)}`
  for (let x = 0; x < W; x += BLOCK) d += `H${x}V${surfaceAt(x)}H${x + BLOCK}`
  return `${d}V${H}Z`
}

const LAYERS = [
  { y: UNDERGROUND, name: "Subterrâneo" },
  { y: CAVERNS, name: "Cavernas" },
  { y: UNDERWORLD, name: "Submundo" },
]

/** The places the stages happen, named on the map. */
const PLACES = [
  { x: 66, y: 84, name: "Calabouço" },
  { x: 404, y: 236, name: "Mal do mundo", anchor: "middle" },
  { x: 516, y: 132, name: "Selva" },
]

type StageView = { id: string; title: string; art: string }

export function WorldMap({ stages, fills, current }: { stages: StageView[]; fills: number[]; current: number }) {
  const [lit, setLit] = useState<number>()
  const scroller = useRef<HTMLDivElement>(null)
  // Where the map scrolls (a phone), it opens on the stage the run is at.
  useEffect(() => {
    const box = scroller.current
    const pin = PINS[Math.min(current, PINS.length - 1)]
    if (box && box.scrollWidth > box.clientWidth) box.scrollLeft = (pin[0] / W) * box.scrollWidth - box.clientWidth / 2
  }, [current])
  const state = (index: number) => (fills[index] === 1 ? "done" : index === current ? "now" : "ahead")

  return (
    <div>
      {/* Below 600 px the map keeps its size and scrolls sideways, so its numbers stay readable. */}
      <div ref={scroller} className="-mx-2 overflow-x-auto px-2 sm:mx-0 sm:px-0">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full min-w-[600px]" role="group" aria-label="As etapas no mapa do mundo">
          <g aria-hidden>
            {/* The moon, the oceans, the ground and its layers. */}
            <circle cx={470} cy={24} r={22} className="fill-paper/15" />
            <rect x={0} y={SURFACE + 4} width={40} height={30} className="fill-klein-claro/30" />
            <rect x={W - 40} y={SURFACE + 4} width={40} height={30} className="fill-klein-claro/30" />
            <path d={groundPath()} className="fill-navy/55" />
            <rect x={0} y={UNDERGROUND} width={W} height={H - UNDERGROUND} className="fill-navy/35" />
            <rect x={0} y={CAVERNS} width={W} height={H - CAVERNS} className="fill-navy/45" />
            <rect x={0} y={UNDERWORLD} width={W} height={H - UNDERWORLD} className="fill-navy/60" />
            {/* The Submundo's lava, a row of blocks at the bottom. */}
            {Array.from({ length: W / BLOCK }, (_, i) => (
              <rect key={i} x={i * BLOCK} y={H - 8 - (i % 5 === 0 ? 4 : i % 3 === 0 ? 8 : 0)} width={BLOCK} height={16} className="fill-klein-claro/50" />
            ))}
            {/* The Calabouço's tower, the evil's chasm and the Selva going all the way down, with the Temple. */}
            <path d={`M64 ${surfaceAt(64)}V40H112V${surfaceAt(112)}`} className="fill-navy/60" />
            <rect x={72} y={SURFACE} width={32} height={CAVERNS - SURFACE + 20} className="fill-navy/40" />
            <rect x={412} y={surfaceAt(412)} width={16} height={CAVERNS - SURFACE + 4} className="fill-klein" />
            <rect x={456} y={SURFACE + 8} width={120} height={UNDERWORLD - SURFACE - 8} className="fill-klein-claro/20" />
            <path d={`M520 ${UNDERWORLD - 2}l28 -20 28 20v-0Z`} className="fill-navy/60" />
            {LAYERS.map((layer) => (
              <g key={layer.name}>
                <line x1={0} x2={W} y1={layer.y} y2={layer.y} className="stroke-klein-claro/40" strokeDasharray="2 6" />
                <text x={6} y={layer.y + 13} className="fill-klein-claro text-[11px] font-medium uppercase tracking-[0.08em]">
                  {layer.name}
                </text>
              </g>
            ))}
            <text x={184} y={surfaceAt(184) - 6} className="fill-klein-claro text-[11px] font-medium uppercase tracking-[0.08em]">
              Superfície
            </text>
            {PLACES.map((place) => (
              <text key={place.name} x={place.x} y={place.y} textAnchor={place.anchor === "middle" ? "middle" : "start"} className="fill-paper/70 text-[10px] font-medium uppercase tracking-[0.08em]">
                {place.name}
              </text>
            ))}
          </g>

          {PINS.map(([x, y], index) => {
            const stage = stages[index]
            if (!stage) return null
            const icon = iconOf(stage.art)
            const now = state(index)
            const on = lit === index
            const fit = icon ? Math.min(1, (PIN - 6) / Math.max(icon.w, icon.h)) : 1
            return (
              <a
                key={stage.id}
                href={`#${stage.id}`}
                aria-label={`Etapa ${index + 1}: ${stage.title}`}
                onPointerEnter={() => setLit(index)}
                onPointerLeave={() => setLit(undefined)}
                onFocus={() => setLit(index)}
                onBlur={() => setLit(undefined)}
                className="outline-none"
              >
                <title>{`${index + 1}. ${stage.title}`}</title>
                {(on || now === "now") && (
                  <rect x={x - PIN / 2 - 6} y={y - PIN / 2 - 6} width={PIN + 12} height={PIN + 12} fill="none" strokeWidth="2" className="stroke-paper" strokeDasharray={on ? undefined : "4 4"} />
                )}
                <rect x={x - PIN / 2} y={y - PIN / 2} width={PIN} height={PIN} strokeWidth="2" className={cn("transition-colors", now === "done" ? "fill-paper stroke-paper" : on ? "fill-klein stroke-paper" : "fill-navy stroke-klein-claro")} />
                {icon && (
                  <image
                    href={icon.src}
                    x={x - (icon.w * fit) / 2}
                    y={y - (icon.h * fit) / 2}
                    width={icon.w * fit}
                    height={icon.h * fit}
                    style={{ imageRendering: "pixelated" }}
                  />
                )}
                {/* The number, on its own square over the pin's corner, big enough to read. */}
                <rect x={x - PIN / 2 - BADGE / 2} y={y - PIN / 2 - BADGE / 2} width={BADGE} height={BADGE} className={now === "done" || on ? "fill-paper" : "fill-klein-claro"} />
                <text x={x - PIN / 2} y={y - PIN / 2 + 1} textAnchor="middle" dominantBaseline="central" className="fill-navy text-[13px] font-semibold tabular-nums">
                  {index + 1}
                </text>
              </a>
            )
          })}
        </svg>
      </div>

      {/* The stages in order: the same numbers and sprites as the map. */}
      <ol className="mt-3 grid gap-x-3 gap-y-1 min-[480px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {stages.map((stage, index) => {
          const now = state(index)
          return (
            <li key={stage.id}>
              <a
                href={`#${stage.id}`}
                onPointerEnter={() => setLit(index)}
                onPointerLeave={() => setLit(undefined)}
                onFocus={() => setLit(index)}
                onBlur={() => setLit(undefined)}
                className={cn("flex items-center gap-2 px-1.5 py-1 text-[13px] leading-[1.3] transition-colors focus-visible:outline-paper", lit === index ? "bg-paper/15" : "", now === "ahead" ? "text-klein-claro" : "text-paper")}
              >
                <span className={cn("grid h-5 w-5 shrink-0 place-items-center text-[12px] font-semibold tabular-nums text-navy", now === "ahead" ? "bg-klein-claro" : "bg-paper")}>
                  {index + 1}
                </span>
                <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden">
                  <Icon en={stage.art} scale={iconOf(stage.art) && Math.max(iconOf(stage.art)!.w, iconOf(stage.art)!.h) > 28 ? 0.5 : 1} />
                </span>
                <span className={cn("min-w-0", now === "now" && "font-medium")}>{stage.title}</span>
                {now === "done" && <Check aria-label="feita" className="h-3.5 w-3.5 shrink-0" />}
              </a>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
