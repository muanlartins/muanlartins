#!/usr/bin/env bash
# Builds the in-game guide (MuanlartinsGuia) in WSL and installs it into the game's Mods folder:
#   scripts/celeste-guia/construir.sh                build and install
#   scripts/celeste-guia/construir.sh --so-compilar  build only (bin/Release/)
# The game folder is CELESTE (default: Steam's). The .NET SDK is the one in ~/.local/share/valorant-extract.
# Everest loads a new or changed mod on the game's next start; copying while the game runs is harmless (it doesn't
# hot-load mods with CodeReload off). Refuses while Luan is live (a build loads the CPU for a few seconds). Never
# deletes anything: uninstalling is deleting Mods/MuanlartinsGuia by hand (README.md).
set -euo pipefail

AQUI="$(cd "$(dirname "$0")" && pwd)"
CELESTE="${CELESTE:-/mnt/c/Program Files (x86)/Steam/steamapps/common/Celeste}"
DESTINO="$CELESTE/Mods/MuanlartinsGuia"
OBS="$HOME/repos/muanlartins/scripts/obs.mjs"

if [[ ! -f "$CELESTE/Celeste.dll" || ! -f "$CELESTE/MMHOOK_Celeste.dll" ]]; then
  echo "Celeste with Everest not found in $CELESTE (set CELESTE=...)" >&2
  exit 1
fi
if [[ -f "$OBS" ]] && node "$OBS" status 2>/dev/null | head -1 | grep -q '^live: ' && ! node "$OBS" status 2>/dev/null | head -1 | grep -q '^live: no'; then
  echo "Luan is live: not now" >&2
  exit 1
fi

. "$HOME/.local/share/valorant-extract/env.sh"
dotnet build "$AQUI/MuanlartinsGuia.csproj" -c Release -nologo -v quiet -p:CelestePath="$CELESTE"
SAIDA="$AQUI/bin/Release"
echo "built: $SAIDA/MuanlartinsGuia.dll"
[[ "${1:-}" == "--so-compilar" ]] && exit 0

mkdir -p "$DESTINO/Dialog"
if ! cp "$AQUI/everest.yaml" "$SAIDA/MuanlartinsGuia.dll" "$SAIDA/MuanlartinsGuia.pdb" "$DESTINO/" || ! cp "$AQUI/Dialog/"*.txt "$DESTINO/Dialog/"; then
  echo "couldn't copy into $DESTINO (the game holding the file? close Celeste and run again)" >&2
  exit 1
fi
echo "installed: $DESTINO (loads on Celeste's next start)"
