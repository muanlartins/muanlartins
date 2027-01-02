#!/bin/bash
# The chess square from the code to public/stream/xadrez/assado/: construir.py's steps, then the textures graded. A few
# minutes on the 4070. AMOSTRAS (64), TAMANHO (3072) for a quicker look; --faltam keeps the passes already baked.
# Under a memory ceiling, on purpose: at 4096 Blender takes about 4.5 GB, and with other sessions open it ran WSL out of
# memory and took everything down (2027-01-01). Past the ceiling only Blender dies.
set -e -o pipefail
cd "$(dirname "$0")/../../.."
CRU=~/.cache/muanlartins/xadrez-praca
com_teto() {
  [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -gt 6000 ] || { echo "pouca memória livre (menos de 6 GB): não rodo"; exit 1; }
  systemd-run --user --scope -q -p MemoryMax=4500M -p MemorySwapMax=0 nice -n 10 "$@"
}
b() { com_teto blender -b --factory-startup --python-exit-code 1 --python scripts/xadrez/blender/construir.py -- "$@" --amostras "${AMOSTRAS:-64}" 2>&1 | grep -E "Error|assado|copas|objetos|pronto" | grep -v HIP || { echo "falhou: $*"; exit 1; }; }
[ "$1" = --faltam ] || { b --montar; b --preparar; }
for p in cores tarde noite; do for g in praca chao mesa; do
  px=${TAMANHO:-3072}; [ $g = mesa ] && px=2048
  f=$CRU/$g-$p.npy; [ $p = cores ] && f=$CRU/$g-brilho.npy
  if [ "$1" = --faltam ] && [ "$(stat -c %s $f 2>/dev/null || echo 0)" = $((px * px * 6 + 128)) ]; then continue; fi
  b --assar $g --passe $p --tamanho $px; echo "$g $p $(date +%T)"
done; done
b --exportar
com_teto uv run -q --no-project --with numpy --with pillow --with opencv-python-headless python3 scripts/xadrez/tratar.py
