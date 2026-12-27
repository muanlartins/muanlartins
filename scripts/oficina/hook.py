#!/usr/bin/env -S python3 -I
"""The Claude Code (and Codex) hook that tells the Oficina (scripts/oficina/oficina.mjs) what a session is doing, as one word.

Every session runs it (instalar.mjs puts it in ~/.claude/settings.json) on its events. It reads the event Claude Code
hands it and sends the Oficina only: which session and process, the session's name (for the dock, never the scene),
the event, the station it maps to ("estante" for reading, "bancada" for writing code, "maquina" for running and
testing…) and, for a helper (a subagent), its id. Never a path, a command, a file's text or a word of the
conversation: the station is worked out here and the rest of the event stays here.

Codex runs it too (instalar.mjs puts it in ~/.codex/hooks.json, as `hook.py codex`): its events come in the same
shape (its shell is "Bash", its edits "apply_patch"), and the event says which program it came from (`cerebro`).

It never gets in the session's way: nothing on stdout, always exit 0, and a quarter second at most when the Oficina
is up (when it's down the connection is refused at once).
"""

import json
import os
import re
import sys
import time
import urllib.request

URL = os.environ.get("OFICINA_URL", "http://127.0.0.1:8807/evento")

LER = {"Read", "Grep", "Glob", "LS", "WebFetch", "WebSearch", "ToolSearch", "NotebookRead", "ListMcpResourcesTool",
       "ReadMcpResourceTool", "ListAgents", "TaskGet", "TaskList", "TaskOutput"}
ESCREVER = {"Edit", "Write", "MultiEdit", "NotebookEdit", "apply_patch", "write_file", "edit_file"}
CEREBRO = "codex" if "codex" in sys.argv[1:] else "claude"
ESPERAR = {"AskUserQuestion", "ExitPlanMode"}
AJUDA = {"Agent", "Task", "Workflow"}

# Bash, by what the command does (the first match wins)
COMANDOS = [
    ("expedicao", r"\bgit\s+(commit|push|merge|tag)\b|\bgh\s+(pr|release|workflow)\b|\bpublicar|\bdeploy\b|\byoutube\.py|\binstagram\.py"),
    ("prancheta", r"\bblender\b|hunyuan|transferir\.py|\.glb\b|\bcriador/|torcedor\s+(render|validar)"),
    ("ilha", r"\bffmpeg\b|\bffprobe\b|\bsox\b|\b(shorts|clipe|destaque|edicao|cortes|gancho|montagem|comentado|capa|thumb\w*|lances|legenda|narrador)\.py\b|\bwhisper"),
    ("telao", r"playwright|chromium|\bchrome\b|headless|screenshot|\bobs\.(mjs|py)\b|\bcurl\b"),
    ("maquina", r"\b(test|tests|pytest|vitest|jest|lint|eslint|tsc|build)\b|node\s+--test|pnpm|npm\s|cargo|make\b"),
    ("estante", r"^\s*(cat|less|head|tail|grep|rg|sed\s+-n|ls|find|wc|tree|git\s+(log|show|diff|status|blame))\b"),
]


def estacao_da_ferramenta(nome, entrada):
    if nome in LER:
        return "estante"
    if nome in ESCREVER:
        return "bancada"
    if nome == "Bash":
        cmd = str((entrada or {}).get("command", ""))
        for estacao, padrao in COMANDOS:
            if re.search(padrao, cmd):
                return estacao
        return "maquina"
    if re.search(r"image_gen|generate_image|imagegen", nome, re.I):
        return "prancheta"
    if re.search(r"^(view_image|web_search|read_file|list_dir|grep_files)$", nome):
        return "estante"
    if nome.startswith("mcp__") and re.search(r"browser|chrome|computer|screenshot", nome, re.I):
        return "telao"
    if nome.startswith("mcp__") and re.search(r"publish|upload|send|create|write|update", nome, re.I):
        return "expedicao"
    if nome.startswith("mcp__"):
        return "estante"
    if nome in AJUDA:
        return "bancada"
    return "bancada"


def processo_do_claude():
    """The claude (or codex) process above this hook (a /clear changes the session's id, never its process)."""
    pid = os.getppid()
    for _ in range(8):
        try:
            with open(f"/proc/{pid}/comm") as f:
                if f.read().strip() == CEREBRO:
                    return pid
            with open(f"/proc/{pid}/stat") as f:
                pid = int(f.read().rsplit(")", 1)[1].split()[1])
        except (OSError, ValueError, IndexError):
            return None
        if pid <= 1:
            return None
    return None


def reduzir(d):
    ev = d.get("hook_event_name")
    nome = d.get("tool_name") or ""
    saida = {"sessao": d.get("session_id"), "pid": processo_do_claude(), "nome": d.get("session_title") or "", "t": time.time()}
    if CEREBRO == "codex":
        # one codex process (the VS Code extension's app server) holds many threads: the thread is who sits at a bench
        saida["cerebro"] = "codex"
        saida["pid"] = None
    ajudante = d.get("agent_id")
    if ajudante:
        saida["ajudante"] = str(ajudante)[:40]
    if ev == "SessionStart":
        saida["evento"] = "inicio"
    elif ev == "UserPromptSubmit":
        saida["evento"] = "pensando"
    elif ev == "PreToolUse":
        if nome in ESPERAR:
            saida["evento"] = "esperando"
        else:
            saida["evento"] = "ferramenta"
            saida["estacao"] = estacao_da_ferramenta(nome, d.get("tool_input"))
    elif ev == "PostToolUse":
        saida["evento"] = "feito"
    elif ev == "PostToolUseFailure":
        saida["evento"] = "falhou"
    elif ev == "PermissionRequest":
        saida["evento"] = "esperando"
    elif ev == "Notification":
        tipo = d.get("notification_type") or ""
        if tipo and not re.search(r"permission|idle|input|elicitation", tipo):
            return None
        saida["evento"] = "esperando"
    elif ev == "Stop":
        saida["evento"] = "pronto"
    elif ev == "SubagentStart":
        saida["evento"] = "ajudante+"
        saida["ajudante"] = str(ajudante or d.get("agent_type") or "ajudante")[:40]
    elif ev == "SubagentStop":
        saida["evento"] = "ajudante-"
        saida["ajudante"] = str(ajudante or d.get("agent_type") or "ajudante")[:40]
    elif ev == "SessionEnd":
        # a /clear ends the session's id, not the session: its bench stays (the oficina delivers only a real end)
        if d.get("reason") == "clear":
            return None
        saida["evento"] = "fim"
    else:
        return None
    # a helper's own Stop isn't the session's
    if ajudante and saida["evento"] in ("pronto", "pensando", "inicio"):
        return None
    return saida


def main():
    try:
        e = reduzir(json.load(sys.stdin))
        if e:
            req = urllib.request.Request(URL, data=json.dumps(e).encode(), headers={"Content-Type": "application/json"})
            urllib.request.urlopen(req, timeout=0.25).close()
    except Exception:
        pass
    sys.exit(0)


if __name__ == "__main__":
    main()
