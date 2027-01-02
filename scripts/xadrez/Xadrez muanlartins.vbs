' The chess bridge (muanlartins/scripts/xadrez/ponte.mjs) in WSL, hidden, on 127.0.0.1:8821: the chess.com game for the
' live's Xadrez scene. Idle until the reader shares a tab. Copied into Windows' Startup folder.
CreateObject("WScript.Shell").Run "wsl.exe -e bash -lc ""mkdir -p ~/.cache/muanlartins && cd ~/repos/muanlartins && { [ -f scripts/xadrez/ponte.mjs ] || cd .claude/worktrees/xadrez-praca; } && { [ -d scripts/xadrez/node_modules ] || (cd scripts/xadrez && npm ci --silent); } && exec node scripts/xadrez/ponte.mjs >> ~/.cache/muanlartins/xadrez.log 2>&1""", 0, False
