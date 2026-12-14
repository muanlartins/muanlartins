' The oficina's server (muanlartins/scripts/oficina/oficina.mjs) in WSL, hidden: it hears what each Claude Code session
' on this PC is doing (the hook scripts/oficina/instalar.mjs puts in ~/.claude/settings.json) and serves the Oficina
' scene and the Sala dock's Oficina tab on 127.0.0.1:8807. Copied into Windows' Startup folder.
CreateObject("WScript.Shell").Run "wsl.exe -e bash -lc ""mkdir -p ~/.cache/muanlartins && cd ~/repos/muanlartins && exec node scripts/oficina/oficina.mjs >> ~/.cache/muanlartins/oficina.log 2>&1""", 0, False
