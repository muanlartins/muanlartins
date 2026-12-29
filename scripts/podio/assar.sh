#!/usr/bin/env bash
# Bakes the podium's square, its nine podiums (a team's size × how many on the third step, 0 for a match of two teams) and its reflections, one at a
# time (each fills the GPU), then grades them: public/stream/podio/assado/. ~15 min; never while he's live.
# scripts/podio/assar.sh [arena podio-2-2 …] (default: all)
cd "$(dirname "$0")/../.." || exit 1
# one baker on the GPU at a time (two at once lose the CUDA context); the Ringue's bakes take the same lock
B="flock $HOME/.cache/muanlartins/gpu.lock nice -n 10 blender -b --factory-startup --python scripts/podio/blender/construir.py --"
[ $# -gt 0 ] || set -- arena podio-2-2 ambiente podio-1-1 podio-1-2 podio-2-4 podio-3-3 podio-3-6 podio-1-0 podio-2-0 podio-3-0
for n in "$@"; do
  case $n in
    ambiente) args="arena --podio --ambiente 1024" ;;
    arena) args="arena --assar 256 --tamanho 4096" ;;
    *) args="$n --assar 160 --tamanho 2048" ;;
  esac
  for vez in 1 2 3; do
    $B $args > /tmp/podio-assar-$$.log 2>&1
    grep -E "RuntimeError|densidade|assado|exportado" /tmp/podio-assar-$$.log
    grep -qE "exportado|Saved" /tmp/podio-assar-$$.log && break
    sleep 5
  done
  echo "pronto $n (vez $vez) $(date +%T)"
done
rm -f /tmp/podio-assar-$$.log
