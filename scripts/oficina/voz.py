"""The oficina's voice: Luan's push-to-talk into text, and the host Claudinho's lines into speech.

    python3 scripts/oficina/voz.py servico          # push-to-talk: commands on stdin, JSON lines out (servico())
    python3 scripts/oficina/voz.py falar             # reads the text on stdin, streams the MP3 to stdout
    ~/.local/share/applio/.venv/bin/python …         # falar needs edge-tts (the narrator's venv has it)

servico is the live captions' own path (scripts/legenda.py): Windows' ffmpeg on the NVIDIA Broadcast mic, then
whisper.cpp's server on the GPU (Windows side, port 8791). It uses the server when it's up (the captions' or one this
started) and starts it otherwise; the captions may later restart it, which only means a retry. The audio is never kept.

falar is Microsoft's neural voice through edge-tts (as the narrator's Pix voices), Antonio a little higher and quicker:
the Claudinho's voice until a better one is picked.
"""

import asyncio
import json
import os
import subprocess
import sys
import threading
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
legenda = None  # the captions' module, loaded only to listen

VOZ = "pt-BR-AntonioNeural"
TOM = "+25Hz"
RITMO = "+8%"


def whisper_no_ar() -> bool:
    up = subprocess.run([legenda.CURL, "-s", "-o", "NUL", "-w", "%{http_code}", "--max-time", "2",
                         f"http://127.0.0.1:{legenda.WHISPER_PORT}/"], capture_output=True, text=True, cwd="/mnt/c").stdout
    return up == "200"


def garantir_whisper():
    """The captions' whisper-server, or one of our own (left running: the next push-to-talk is instant)."""
    if whisper_no_ar():
        return
    legenda.WHISPER_LOG.parent.mkdir(parents=True, exist_ok=True)
    with legenda.WHISPER_LOG.open("wb") as log:
        servidor = subprocess.Popen(
            [str(legenda.WHISPER / "whisper-server.exe"), "-m",
             legenda.to_windows(legenda.WHISPER / "models" / "ggml-large-v3-turbo-q5_0.bin"),
             "--host", "127.0.0.1", "--port", str(legenda.WHISPER_PORT), "-l", "pt", "-nt", "-sns", "-mc", "0"],
            stdout=log, stderr=subprocess.STDOUT, cwd="/mnt/c", start_new_session=True)
    legenda.wait_up(servidor, f"http://127.0.0.1:{legenda.WHISPER_PORT}/", legenda.WHISPER_LOG, "whisper-server")


def servico():
    """Push-to-talk, one command a line on stdin, one JSON a line on stdout:

    ligar      opens the mic (ffmpeg takes ~3 s to open dshow, so it stays open while the voice is on) and whisper
    comecar    he pressed: keeps what he says, from half a second before
    parar      he let go: {"texto", "segundos"}
    desligar   closes the mic (whisper stays loaded)
    """
    global legenda
    # Windows programs started from WSL (cmd.exe in windows.py at import, ffmpeg.exe) read whatever stdin they inherit:
    # they'd eat the commands. They get /dev/null; the commands come on a copy of the real stdin.
    comandos = os.fdopen(os.dup(0), "r", encoding="utf-8")
    nulo = os.open(os.devnull, os.O_RDONLY)
    os.dup2(nulo, 0)
    os.close(nulo)
    import legenda as _legenda

    legenda = _legenda
    estado = {"microfone": None, "gravando": None}
    folga = bytearray()  # the last half second, for the press's first syllable
    trava = threading.Lock()

    def dizer(**coisa):
        print(json.dumps(coisa, ensure_ascii=False), flush=True)

    def ler(microfone):
        for bloco in iter(lambda: microfone.stdout.read(3200), b""):
            with trava:
                if estado["gravando"] is not None:
                    estado["gravando"].extend(bloco)
                else:
                    folga.extend(bloco)
                    del folga[: max(0, len(folga) - legenda.RATE)]  # 0.5 s of 16-bit mono

    for linha in comandos:
        comando = linha.strip()
        try:
            if comando == "ligar":
                if not estado["microfone"] or estado["microfone"].poll() is not None:
                    estado["microfone"] = legenda.listen(None)
                    threading.Thread(target=ler, args=(estado["microfone"],), daemon=True).start()
                garantir_whisper()
                dizer(pronto=True)
            elif comando == "comecar":
                with trava:
                    estado["gravando"] = bytearray(folga)
                # the mic's ffmpeg.exe can die under it (2026-12-15: it lived in the console of the terminal that
                # started the server, and closing that window killed it): opened again, losing only its first seconds
                if not estado["microfone"] or estado["microfone"].poll() is not None:
                    estado["microfone"] = legenda.listen(None)
                    threading.Thread(target=ler, args=(estado["microfone"],), daemon=True).start()
                    dizer(pronto=True)
            elif comando == "parar":
                with trava:
                    ouvido, estado["gravando"] = estado["gravando"] or bytearray(), None
                segundos = len(ouvido) / 2 / legenda.RATE
                texto = ""
                if segundos >= 0.6:
                    for _ in range(2):  # the captions may have restarted the server meanwhile
                        texto = legenda.transcribe(bytes(ouvido), "pt")
                        if texto or whisper_no_ar():
                            break
                        garantir_whisper()
                dizer(texto=texto, segundos=round(segundos, 1))
            elif comando == "desligar":
                legenda.stop(estado["microfone"])
                estado["microfone"] = None
                dizer(desligado=True)
        except Exception as erro:  # noqa: BLE001 - the server shows it in the dock
            dizer(erro=str(erro))
    legenda.stop(estado["microfone"])


def falar():
    """Streams as Microsoft sends it: the first words play ~1.5 s in, not after the whole line (2–5 s more)."""
    import edge_tts

    texto = sys.stdin.read().strip()
    saida = sys.stdout.buffer

    async def tocar():
        async for parte in edge_tts.Communicate(texto, VOZ, rate=RITMO, pitch=TOM).stream():
            if parte["type"] == "audio":
                saida.write(parte["data"])
                saida.flush()

    asyncio.run(tocar())


if __name__ == "__main__":
    if sys.argv[1:2] == ["servico"]:
        servico()
    elif sys.argv[1:] == ["falar"]:
        falar()
    else:
        sys.exit(__doc__)
