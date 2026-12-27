#!/bin/bash
# The proof queue for Codex, whose sandbox can't start Chromium. Run it outside the sandbox while Codex works:
# a file pedidos/<nome>.txt with ids (`a+b` for two worn together; maybe --fundo #ff00ff) becomes provas/<id>.png
# (prova.py), then pedidos/<nome>.feito (or .erro, with <nome>.log). Only ids and a colour pass: nothing in the file
# runs as a command. Stops after 4 h.
cd "$(dirname "$0")"
P="$HOME/.local/share/muanlartins/criador/provas/pedidos"; mkdir -p "$P"
fim=$(( $(date +%s) + 14400 ))
while [ "$(date +%s)" -lt "$fim" ]; do
  for f in "$P"/*.txt; do
    [ -e "$f" ] || continue
    base="${f%.txt}"; mv "$f" "$base.rodando"
    # only ids and a background colour go through: nothing in the file runs as a command
    args=()
    set -f
    for w in $(tr -d "'\"" < "$base.rodando"); do
      if [[ "$w" =~ ^[a-z0-9+-]+$ ]] || [[ "$w" == "--fundo" ]] || [[ "$w" =~ ^#[0-9a-fA-F]{6}$ ]]; then args+=("$w"); fi
    done; set +f
    if uv run --no-project -q --with playwright --with pillow python3 prova.py "${args[@]}" > "$base.log" 2>&1; then
      mv "$base.rodando" "$base.feito"
    else
      mv "$base.rodando" "$base.erro"
    fi
  done
  sleep 3
done
