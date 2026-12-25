#!/usr/bin/env bash
# scripts/podio/fps.sh [seconds=50] [extra of the URL]: the ceremony in real time on Windows, where OBS draws it (WSL's
# GPU driver makes every draw call many times dearer), in a headless Edge with a profile of its own; prints its frames a
# second (it aims at 30) through servidor.py. Never while he's live.
seg=${1:-50}; extra=${2:+&$2}
log=~/.local/share/muanlartins/podio/fps.log; : > "$log"
perfil='C:\Users\muanl\AppData\Local\Temp\podio-fps'
base=http://127.0.0.1:8861
timeout "$seg" "/mnt/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --user-data-dir="$perfil" --no-first-run --window-size=1920,1080 --mute-audio --remote-debugging-port=0 \
  "$base/stream/campeonato.html?demo=podio&captura&medir&som=0&api=$base/api&narrador=$base/narrador$extra" > /dev/null 2>&1
powershell.exe -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | Where-Object { \$_.CommandLine -like '*podio-fps*' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force }" > /dev/null 2>&1
cat "$log"
