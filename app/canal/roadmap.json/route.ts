import { FRONTS, SHIPPED, UPCOMING } from "@/content/changelog"
import { hasSection } from "@/lib/site"

// A static file in the export: the roadmap by title, for the Oficina's server (scripts/oficina/oficina.mjs), where each
// bench on the live says which of its items it's on.
export const dynamic = "force-static"

export function GET() {
  if (!hasSection("channel")) return Response.json(null)
  const breve = ({ id, title, front }: { id: string; title: string; front: string }) => ({ id, titulo: title, frente: front })
  return Response.json({
    frentes: Object.fromEntries(Object.entries(FRONTS).map(([id, f]) => [id, f.title])),
    proximos: UPCOMING.map((u) => ({ ...breve(u), status: u.status })),
    lancados: SHIPPED.filter((s) => !s.retired).map((s) => ({ ...breve(s), data: s.date })),
    novidades: SHIPPED.flatMap((s) => (s.news ?? []).map((n) => ({ titulo: s.title, data: n.date }))),
  })
}
