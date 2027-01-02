#!/bin/bash
# The light versions of what is seen from far: ilha-<place>-longe.glb for each island, and the castle itself. Run after
# fazer.sh: longe.sh [name…]. About an eighth of the triangles.
M=~/.local/share/muanlartins/mundo/modelos; T=$(mktemp -d)
g() { npx -y @gltf-transform/cli@4 "$@" > /dev/null 2>&1; }
um() { # model, ratio, error, where it goes
  g weld "$M/$1.glb" "$T/$1-w.glb" && g simplify "$T/$1-w.glb" "$T/$1-s.glb" --ratio "$2" --error "$3" && g meshopt "$T/$1-s.glb" "$M/$4" --level high && ls -l "$M/$4" | awk '{print $9, int($5/1024) " KB"}'
}
L=("$@"); [ $# = 0 ] && L=(praca bairro mirante cinema fliperama oficina ginasio festa estadio tribunal escola teatro estudio analise consultorio castelo)
n=0; for i in "${L[@]}"; do
  if [ "$i" = castelo ]; then um aincrad-castelo 0.25 0.002 aincrad-castelo-leve.glb & elif [[ "$i" =~ ^(praca|bairro|mirante)$ ]]; then um "$i" 0.14 0.002 "$i-longe.glb" & else um "ilha-$i" 0.12 0.004 "ilha-$i-longe.glb" & fi
  n=$((n + 1)); [ $((n % 4)) = 0 ] && wait
done; wait
