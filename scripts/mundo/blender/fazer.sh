#!/bin/bash
# Builds the world's models, in parallel, and compresses them: fazer.sh [--rapido] name…   (praca bairro mirante trem-loco trem-carro trilho moveis quarto, sala-<place>, ilha-<place>, casca-<place>)
# The result goes to ~/.local/share/muanlartins/mundo/modelos, out of git.
cd "$(dirname "$0")/../../.." || exit 1
M=~/.local/share/muanlartins/mundo/modelos; R=""; [ "$1" = --rapido ] && { R=--rapido; shift; }
um() {
  local n=$1 s=$1 parte=""
  case $n in trem-*) s=trem parte=${n#trem-};; trilho) s=trem parte=trilho;; moveis|quarto) s=moveis parte=$n;;
    ilha-*|casca-*) s=lugares parte=$n;;
    sala-*) s=moveis parte=${n#sala-};; esac
  blender -b --factory-startup --python scripts/mundo/blender/$s.py -- "$M/$n.glb" $parte $R 2>&1 | grep -E "Error|error|line |verts|done" | sed "s/^/$n: /"
  npx -y @gltf-transform/cli@4 meshopt "$M/$n.glb" "$M/$n-leve.glb" --level high 2>&1 | grep -iE "error|→" | sed "s/^/$n: /"
}
for n in "$@"; do um "$n" & done; wait
