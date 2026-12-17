#!/usr/bin/env bash
# Gives the "Anúncios" dock StreamElements' channel token, for the chat's notice when an ad break starts (2026-12-15),
# without Luan pasting it: the dock hears it as an obs-websocket custom event and keeps it in its storage. The token is
# the one scripts/comandos.py uses (%USERPROFILE%\.config\muanlartins\streamelements-jwt.txt); it goes through stdin,
# never the process list, and is never printed. Run once, or again after the token changes; OBS must be open.
set -euo pipefail
arquivo=/mnt/c/Users/muanl/.config/muanlartins/streamelements-jwt.txt
python3 -c 'import json, sys; print(json.dumps([["BroadcastCustomEvent", {"eventData": {"anuncios": {"seJwt": open(sys.argv[1]).read().strip()}}}]]))' "$arquivo" \
  | node "$(dirname "$0")/obs.mjs" -
