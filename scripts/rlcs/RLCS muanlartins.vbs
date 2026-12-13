' The RLCS hub (muanlartins/scripts/rlcs/rlcs.mjs) in WSL, hidden: BLAST's bracket and scores and the official
' replays' numbers from ballchasing, on 127.0.0.1:8803 for the Cinema's RLCS session and the RLCS tape. Copied into
' Windows' Startup folder for an event's days (take it out after); log ~/.cache/muanlartins/rlcs.log.
CreateObject("WScript.Shell").Run "wsl.exe -e bash -lc ""mkdir -p ~/.cache/muanlartins && cd ~/repos/muanlartins/scripts/rlcs && exec node rlcs.mjs >> ~/.cache/muanlartins/rlcs.log 2>&1""", 0, False
