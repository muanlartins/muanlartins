' The RLCS co-stream's hub (muanlartins/scripts/rlcs/rlcs.mjs) in WSL, hidden: BLAST's bracket and scores, the chat's
' !palpite and !torco, the official replays from ballchasing, on 127.0.0.1:8803 for the RLCS scenes, the stand and the
' dock. Copied into Windows' Startup folder for the RLCS weekend (take it out after); log ~/.cache/muanlartins/rlcs.log.
CreateObject("WScript.Shell").Run "wsl.exe -e bash -lc ""mkdir -p ~/.cache/muanlartins && cd ~/repos/muanlartins/scripts/rlcs && exec node rlcs.mjs >> ~/.cache/muanlartins/rlcs.log 2>&1""", 0, False
