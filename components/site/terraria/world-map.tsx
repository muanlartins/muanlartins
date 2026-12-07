import { iconOf } from "@/components/site/terraria/arte"
import { cn } from "@/lib/utils"

/**
 * The run at a glance, Celeste's mountain for Terraria: the world cut through, from the sky to the Submundo, drawn in
 * the brand's tokens with the game's blocky ground, each stage pinned where it happens (with its boss's head, the
 * game's own sprite), the way between them lit as far as the save says. It stands still; the rail under it moves.
 */

const W = 640
const H = 300
/** The layers' tops, as the game names them. */
const SURFACE = 112
const UNDERGROUND = 160
const CAVERNS = 206
const UNDERWORLD = 252
const BLOCK = 8

/** Where each stage happens, in its order (content/terraria.ts's STAGES). */
const PINS: [number, number][] = [
  [318, 92], // os primeiros dias: a casa, no centro do mundo
  [372, 34], // o Olho: a noite, no céu
  [420, 186], // o mal do mundo: no fundo do abismo
  [86, 62], // Esqueletron: no alto do Calabouço
  [262, 276], // a Parede de Carne: no Submundo
  [206, 182], // o hardmode: os altares nas cavernas
  [252, 40], // os mecânicos: outra noite
  [496, 222], // Plantera: na Selva subterrânea
  [548, 272], // o Golem: no Templo, no fundo da Selva
  [132, 96], // o Cultista: na porta do Calabouço
  [596, 62], // as colunas: nos cantos do mundo
  [470, 22], // o Senhor da Lua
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

export function WorldMap({ stages, fills, current }: { stages: { id: string; title: string; art: string }[]; fills: number[]; current: number }) {
  const here = PINS[Math.min(current, PINS.length - 1)]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="relative block w-full" role="group" aria-label="As etapas no mapa do mundo">
      <g aria-hidden>
        {/* The moon, the oceans, the ground and its layers. */}
        <circle cx={470} cy={22} r={18} className="fill-paper/20" />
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
        {/* The Calabouço's tower, the evil's chasm and the Selva going all the way down. */}
        <path d={`M64 ${surfaceAt(64)}V44H112V${surfaceAt(112)}`} className="fill-navy/60" />
        <rect x={72} y={SURFACE} width={32} height={CAVERNS - SURFACE + 20} className="fill-navy/40" />
        <rect x={412} y={surfaceAt(412)} width={16} height={CAVERNS - SURFACE + 4} className="fill-klein" />
        <rect x={456} y={SURFACE + 8} width={120} height={UNDERWORLD - SURFACE - 8} className="fill-klein-claro/20" />
        <path d={`M528 ${UNDERWORLD - 4}l20 -16 20 16v20h-40Z`} className="fill-navy/60" />
        {LAYERS.map((layer) => (
          <g key={layer.name}>
            <line x1={0} x2={W} y1={layer.y} y2={layer.y} className="stroke-klein-claro/40" strokeDasharray="2 6" />
            <text x={6} y={layer.y + 12} className="fill-klein-claro text-[11px] font-medium uppercase tracking-[0.08em]">
              {layer.name}
            </text>
          </g>
        ))}
        <text x={180} y={surfaceAt(180) - 6} className="fill-klein-claro text-[11px] font-medium uppercase tracking-[0.08em]">
          Superfície
        </text>
      </g>

      {/* The way, then as far as the save goes. */}
      <polyline points={PINS.map((point) => point.join(",")).join(" ")} fill="none" className="stroke-klein-claro" strokeWidth="2" strokeDasharray="2 7" />
      {PINS.slice(1).map((pin, index) => {
        const fill = fills[index] ?? 0
        if (fill < 1) return null
        const from = PINS[index]
        return <line key={index} x1={from[0]} y1={from[1]} x2={pin[0]} y2={pin[1]} className="stroke-paper" strokeWidth="3" />
      })}

      {PINS.map(([x, y], index) => {
        const stage = stages[index]
        if (!stage) return null
        const icon = iconOf(stage.art)
        const done = fills[index] === 1
        const size = 30
        return (
          <a key={stage.id} href={`#${stage.id}`} aria-label={`Etapa ${index + 1}: ${stage.title}`} className="group">
            <title>{`${index + 1}. ${stage.title}`}</title>
            <rect
              x={x - size / 2 - 3}
              y={y - size / 2 - 3}
              width={size + 6}
              height={size + 6}
              strokeWidth="2"
              className={cn("transition-colors", done ? "fill-paper stroke-paper" : "fill-navy stroke-klein-claro group-hover:fill-klein")}
            />
            {icon && (
              <image
                href={icon.src}
                x={x - Math.min(icon.w, size) / 2}
                y={y - Math.min(icon.h, size) / 2}
                width={Math.min(icon.w, size)}
                height={Math.min(icon.h, size)}
                preserveAspectRatio="xMidYMid meet"
                style={{ imageRendering: "pixelated" }}
              />
            )}
            <text x={x + size / 2 + 1} y={y - size / 2 - 1} textAnchor="middle" dominantBaseline="central" className={cn("text-[12px] font-semibold", done ? "fill-paper" : "fill-klein-claro")}>
              {index + 1}
            </text>
          </a>
        )
      })}
      <rect aria-hidden x={here[0] - 21} y={here[1] - 21} width={42} height={42} fill="none" strokeWidth="2" className="pointer-events-none stroke-paper" strokeDasharray="4 4" />
    </svg>
  )
}
