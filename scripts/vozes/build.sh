#!/usr/bin/env bash
# Builds the voice filters (vozes.c) with zig's C compiler, from PyPI so nothing is installed system-wide:
#   vozes.dll  Windows x64, the VST 2 effect OBS loads (copied where OBS reads it by scripts/vozes/instalar.sh)
#   vozes-cli  Linux, for previews: mono float32 in, mono float32 out
# Both outside git (scripts/vozes/.gitignore).
set -euo pipefail
cd "$(dirname "$0")"
zig() { uvx --from ziglang==0.17.1 python-zig "$@"; }
zig cc -O2 -std=c11 -Wall -Wextra -DVST -shared -target x86_64-windows-gnu -o vozes.dll vozes.c -lm
rm -f vozes.lib vozes.pdb
zig cc -O2 -std=c11 -Wall -Wextra -DCLI -o vozes-cli vozes.c -lm
echo "vozes.dll e vozes-cli prontos"
