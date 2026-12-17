#!/usr/bin/env bash
# The party TV's programme (festa/tv.js): the Museu's works (public/museu/<id>-momento.mp4, the game alone, names
# already blurred by museu.py) as JPEG frame sheets, 12 × 12 frames of 320×180 at 10 fps, so the TV draws them on its
# canvas with no <video> (a video inside a 3D page froze in OBS's browser on the 2026-12-11/12 lives).
# Run it after a new work enters the Museu; the list and the plates are festa/tv.js's PROGRAMA.
set -euo pipefail
cd "$(dirname "$0")/../.."
SAIDA=public/stream/festa/tv
mkdir -p "$SAIDA"
for id in "$@"; do
  rm -f "$SAIDA/$id"-*.jpg
  ffmpeg -loglevel error -y -i "public/museu/$id-momento.mp4" \
    -vf "fps=10,scale=320:180:flags=lanczos,tile=12x12" -q:v 5 "$SAIDA/$id-%d.jpg"
  n=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 \
        -f lavfi "movie=public/museu/$id-momento.mp4,fps=10")
  echo "$id $n quadros, $(ls "$SAIDA/$id"-*.jpg | wc -l) folhas, $(du -ch "$SAIDA/$id"-*.jpg | tail -1 | cut -f1)"
done
