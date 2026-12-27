import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".next-en/**",
    "brand/**",
    // Vendored from evilrabbit/lifeline; upstream code, linted upstream.
    "components/lifeline/**",
    // The Mac pilot handed to the Windows session: reference, not site code.
    "handoff/**",
    // Vendored from Melvynx/video-agent-skills (the shorts' editing skills and engine); linted upstream.
    ".claude/skills/**",
    // Other tasks' checkouts, each linted from inside itself.
    ".claude/worktrees/**",
    "video-agent/**",
  ]),
]);

export default eslintConfig;
