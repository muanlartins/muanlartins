import { notFound } from "next/navigation"
import { Retrospectiva } from "@/components/site/retrospectiva/retrospectiva"
import { ABERTA, ANO, retrospectiva } from "@/content/retrospectiva"
import { sectionMetadata } from "@/lib/metadata"
import { retroPath } from "@/lib/retrospectiva"
import { canalDoAno } from "@/lib/retrospectiva-build"
import { hasSection, ORIGIN } from "@/lib/site"
import { viewerLogins } from "@/lib/viewer-data"

export const dynamicParams = false

/**
 * Someone's Retrospectiva, one page per login the build knows, as their page (/torcedor/<login>); the 404 page draws
 * anyone else's in the browser. The English site has no channel but must build one page here: "_", not found.
 */
export async function generateStaticParams() {
  const logins = await viewerLogins()
  return logins.length ? logins.map((login) => ({ login })) : [{ login: "_" }]
}

export async function generateMetadata({ params }: PageProps<"/retrospectiva/[login]">) {
  const { login } = await params
  if (!hasSection("channel") || login === "_") return {}
  return {
    ...sectionMetadata("channel", { title: `${login} · ${retrospectiva.title}`, description: retrospectiva.of.replace("{login}", login) }),
    alternates: { canonical: `${ORIGIN}${retroPath(login)}` },
    ...(ABERTA ? {} : { robots: { index: false } }),
  }
}

export default async function Page({ params }: PageProps<"/retrospectiva/[login]">) {
  const { login } = await params
  if (!hasSection("channel") || login === "_") notFound()
  return <Retrospectiva login={login} canal={canalDoAno(ANO)} />
}
