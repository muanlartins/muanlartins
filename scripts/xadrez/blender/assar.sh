#!/bin/bash
# The chess square from the code to public/stream/xadrez/assado/ (about 5 minutes on the 4070): construir.py's steps, then
# the textures graded. AMOSTRAS (64) and TAMANHO (4096) for a quicker look.
set -e
cd "$(dirname "$0")/../../.."
b() { nice -n 10 blender -b --factory-startup --python-exit-code 1 --python scripts/xadrez/blender/construir.py -- "$@" --amostras "${AMOSTRAS:-64}" | grep -E "Error|assado|copas|objetos|pronto" || true; }
b --montar; b --preparar
for p in cores tarde noite; do
  b --assar praca --passe $p --tamanho "${TAMANHO:-4096}"
  b --assar chao --passe $p --tamanho "${TAMANHO:-4096}"
  b --assar mesa --passe $p --tamanho 2048
done
b --exportar
uv run -q --no-project --with numpy --with pillow --with opencv-python-headless python3 scripts/xadrez/tratar.py
