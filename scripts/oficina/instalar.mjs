// Puts the Oficina's hook (hook.py) in every Claude Code session on this machine, or takes it out.
//
//     node scripts/oficina/instalar.mjs            # installs or updates
//     node scripts/oficina/instalar.mjs --remover  # takes it out
//
// The hook is copied to ~/.local/share/muanlartins/oficina/hook.py (so a worktree going away never breaks a session)
// and named in ~/.claude/settings.json's hooks, next to whatever else is there, which stays as it is. The tool events
// run async (a session never waits for them); a turn's start and end run in line, once a turn, so they arrive in order.
// A session reads the hooks when it starts: the ones already open join after a restart (or /hooks).
//
// Codex too (2026-12-15): the same hook, as `hook.py codex`, in ~/.codex/hooks.json beside what's there (the old file
// kept as hooks.json.antes-da-oficina). Codex asks once, at its next start, whether to trust the new hooks: until it's
// trusted a Codex session works as always, only without its Claudinho moving.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const DESTINO = path.join(os.homedir(), ".local/share/muanlartins/oficina/hook.py")
const SETTINGS = path.join(os.homedir(), ".claude/settings.json")
const MARCA = "muanlartins/oficina/hook.py"
const comando = `python3 -I ${DESTINO} 2>/dev/null; exit 0`
const EVENTOS = {
  SessionStart: false,
  UserPromptSubmit: false,
  PreToolUse: true,
  PostToolUse: true,
  PostToolUseFailure: true,
  Notification: true,
  Stop: false,
  SubagentStart: true,
  SubagentStop: true,
  SessionEnd: true,
}
const COM_MATCHER = new Set(["PreToolUse", "PostToolUse", "PostToolUseFailure"])

const remover = process.argv.includes("--remover")

// ---------- Codex ----------
const CODEX_HOOKS = path.join(os.homedir(), ".codex/hooks.json")
const EVENTOS_CODEX = ["SessionStart", "UserPromptSubmit", "PreToolUse", "PostToolUse", "PermissionRequest", "Stop"]
if (fs.existsSync(path.dirname(CODEX_HOOKS))) {
  const atual = fs.existsSync(CODEX_HOOKS) ? JSON.parse(fs.readFileSync(CODEX_HOOKS, "utf8")) : {}
  atual.hooks ??= {}
  for (const [ev, grupos] of Object.entries(atual.hooks)) {
    // other hooks keep their place (Codex trusts each by its event and index), ours always go last
    atual.hooks[ev] = grupos
      .map((g) => ({ ...g, hooks: (g.hooks ?? []).filter((h) => !String(h.command ?? "").includes(MARCA)) }))
      .filter((g) => g.hooks.length)
    if (!atual.hooks[ev].length) delete atual.hooks[ev]
  }
  if (!remover)
    for (const ev of EVENTOS_CODEX)
      (atual.hooks[ev] ??= []).push({
        ...(ev === "PreToolUse" || ev === "PostToolUse" ? { matcher: "*" } : {}),
        hooks: [{ type: "command", command: `python3 -I ${DESTINO} codex 2>/dev/null; exit 0`, timeout: 5 }],
      })
  if (fs.existsSync(CODEX_HOOKS)) fs.copyFileSync(CODEX_HOOKS, `${CODEX_HOOKS}.antes-da-oficina`)
  fs.writeFileSync(CODEX_HOOKS, JSON.stringify(atual, null, 2) + "\n")
  console.log(remover ? "Hook da oficina removido do Codex." : "Hook da oficina no Codex: ele pede confiança na próxima vez que abrir.")
}
const settings = JSON.parse(fs.readFileSync(SETTINGS, "utf8"))
settings.hooks ??= {}
for (const [ev, grupos] of Object.entries(settings.hooks)) {
  settings.hooks[ev] = grupos
    .map((g) => ({ ...g, hooks: (g.hooks ?? []).filter((h) => !String(h.command ?? "").includes(MARCA)) }))
    .filter((g) => g.hooks.length)
  if (!settings.hooks[ev].length) delete settings.hooks[ev]
}
if (!remover) {
  fs.mkdirSync(path.dirname(DESTINO), { recursive: true })
  fs.copyFileSync(new URL("./hook.py", import.meta.url), DESTINO)
  for (const [ev, assincrono] of Object.entries(EVENTOS)) {
    const h = { type: "command", command: comando, timeout: 5, ...(assincrono ? { async: true } : {}) }
    ;(settings.hooks[ev] ??= []).push({ ...(COM_MATCHER.has(ev) ? { matcher: "*" } : {}), hooks: [h] })
  }
}
fs.copyFileSync(SETTINGS, `${SETTINGS}.antes-da-oficina`)
fs.writeFileSync(SETTINGS, JSON.stringify(settings, null, 2) + "\n")
console.log(remover ? "Hook da oficina removido." : `Hook da oficina instalado (${DESTINO}).`)
