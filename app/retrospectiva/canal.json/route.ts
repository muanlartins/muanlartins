import { ANO } from "@/content/retrospectiva"
import { canalDoAno } from "@/lib/retrospectiva-build"
import { hasSection } from "@/lib/site"

// The channel's year as the build saw it, for a Retrospectiva the 404 page draws in the browser (a login the build
// didn't know): the built pages carry it already.
export const dynamic = "force-static"

export function GET() {
  return Response.json(hasSection("channel") ? canalDoAno(ANO) : null)
}
