import { PHASE_DEVELOPMENT_SERVER } from "next/constants"
import type { NextConfig } from "next"

export default function config(phase: string): NextConfig {
  return {
    output: "export",
    // Lets both locales run side by side in dev; builds export to out/ either way.
    ...(phase === PHASE_DEVELOPMENT_SERVER &&
      process.env.NEXT_PUBLIC_LOCALE === "en" && { distDir: ".next-en" }),
    images: { unoptimized: true },
    // CI builds with a placeholder id that scripts/build_id.py swaps for a hash of the built JS: a release whose code
    // didn't change keeps every page byte for byte, so only the pages that did change go to S3.
    ...(process.env.BUILD_ID_PROVISORIO && { generateBuildId: async () => process.env.BUILD_ID_PROVISORIO! }),
  }
}
