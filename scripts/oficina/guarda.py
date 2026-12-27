#!/usr/bin/env -S python3 -I
"""The host Claudinho's guard (anfitriao.mjs): a PreToolUse hook on its SendMessage that asks the oficina's server
whether the session it's writing to is on a bench, and refuses the message (exit 2, the reason to the model) when it
isn't or the server can't say. The benches' sessions are the only ones the host may talk to."""

import json
import sys
import urllib.parse
import urllib.request

PORTA = sys.argv[1] if len(sys.argv) > 1 else "8807"

try:
    entrada = json.load(sys.stdin)
    alvo = entrada.get("tool_input", {})
    para = str(alvo.get("to") or alvo.get("recipient") or "")
    url = f"http://127.0.0.1:{PORTA}/anfitriao/pode?para={urllib.parse.quote(para)}"
    with urllib.request.urlopen(url, timeout=3) as r:
        resposta = json.load(r)
except Exception:  # noqa: BLE001 - no answer is a no
    resposta = {"pode": False, "motivo": "A Oficina não respondeu; nenhum recado sai sem ela."}

if not resposta.get("pode"):
    print(resposta.get("motivo") or "Essa sessão não está numa bancada da Oficina.", file=sys.stderr)
    sys.exit(2)
