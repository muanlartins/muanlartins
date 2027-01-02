#!/bin/bash
# The party's house with fewer triangles, for the world: modelos/festa/ → modelos/festa-leve/ (bancada/festa.js). The live
# keeps its own. Half the triangles, and never further than 0.1% of a room's size from the real shape.
M=~/.local/share/muanlartins/mundo/modelos; T=$(mktemp -d); mkdir -p "$M/festa-leve"
g() { npx -y @gltf-transform/cli@4 "$@" > /dev/null; }
um() { g weld "$M/festa/$1.glb" "$T/$1-w.glb" && g simplify "$T/$1-w.glb" "$T/$1-s.glb" --ratio "${RATIO:-0.35}" --error "${ERRO:-0.001}" && g meshopt "$T/$1-s.glb" "$M/festa-leve/$1.glb" --level high; }
n=0; for i in cozinha frente jogos quintal sala varanda; do um $i & n=$((n + 1)); [ $((n % 3)) = 0 ] && wait; done; wait
