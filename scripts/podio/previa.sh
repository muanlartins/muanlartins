#!/usr/bin/env bash
# scripts/podio/previa.sh <out.mp4> <seconds> [URL extra]: the whole ceremony as a video with its sound, filmed in four
# parts at once (each plays from the start, drawing only its own) and joined. ~6 min. Never while he's live.
cd "$(dirname "$0")/../.." || exit 1
saida=$1 total=$2 extra=${3:-} n=4
T=$(mktemp -d "${TMPDIR:-/tmp}/podio-previa.XXXX")
for ((i = 0; i < n; i++)); do
  nice -n 10 node scripts/podio/captura.mjs "$T/$i.mp4" $((total * i / n)) $((total * (i + 1) / n)) "$extra" > "$T/$i.log" 2>&1 &
done
wait
tail -qn 1 "$T"/?.log
for ((i = 0; i < n; i++)); do echo "file '$T/$i.mp4'"; done > "$T/lista"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$T/lista" -c copy "$T/tudo.mp4" || exit 1
# each part's own sounds, so they fall where its picture has them
python3 - "$T" "$total" "$n" <<'P'
import json, sys
T, total, n = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
r = [s for i in range(n) for s in json.load(open(f"{T}/{i}.mp4.sons.json")) if total * i // n <= max(0, s["t"]) < total * (i + 1) // n]
json.dump(r, open(f"{T}/sons.json", "w"))
P
node scripts/podio/mixar.mjs "$T/tudo.mp4" "$T/sons.json" "$saida" && uv run --no-project -q --with numpy --with scipy python3 scripts/podio/medir.py "$saida"
rm -rf "$T"
