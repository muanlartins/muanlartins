' The AI commentator of the viewers' matches (muanlartins/scripts/comentarista/servidor.mjs) in WSL, hidden, on
' 127.0.0.1:8809. Idle until a private match with "Galvao comentarista" on. Copied into Windows' Startup folder.
CreateObject("WScript.Shell").Run "wsl.exe -e bash -lc ""mkdir -p ~/.cache/muanlartins && cd ~/repos/muanlartins && exec node scripts/comentarista/servidor.mjs >> ~/.cache/muanlartins/comentarista.log 2>&1""", 0, False
