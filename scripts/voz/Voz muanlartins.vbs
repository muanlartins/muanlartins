' Who's talking in the Discord call (muanlartins/scripts/voz/voz.mjs) in WSL, hidden: the bot follows Luan into the
' server's voice channel and serves each member's loudness on 127.0.0.1:8799 for the Call overlay and the Podcast scene.
' Copied into Windows' Startup folder; installs its packages the first time (and after package-lock.json changes).
CreateObject("WScript.Shell").Run "wsl.exe -e bash -lc ""mkdir -p ~/.cache/muanlartins && cd ~/repos/muanlartins/scripts/voz && { [ node_modules/.package-lock.json -nt package-lock.json ] || npm ci --no-audit --no-fund; } >> ~/.cache/muanlartins/voz.log 2>&1; exec node voz.mjs >> ~/.cache/muanlartins/voz.log 2>&1""", 0, False
