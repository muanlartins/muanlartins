"""The stream's voices, during the live only, on a stream-only audio track ("Live", track 5) so they stay out
of the recording and of the YouTube VOD: the goal narrator for the crowd overlay (public/stream/torcida.html)
and the Pix alerts' voices for the Pix overlay (public/stream/pix.html). edge-tts reads a line in pt-BR and
Applio's RVC turns it into the chosen voice; a viewer's recorded message is transcribed by whisper and turned
into that voice, or kept as their own.

    ~/.local/share/applio/.venv/bin/python scripts/narrador.py

Windows starts it at login ("Narrador muanlartins.vbs" in the Startup folder runs it in WSL, logging to
~/.cache/muanlartins/narrador.log). Runs in WSL on the GPU, from anywhere (it moves into Applio's folder to
import it), and keeps the models loaded.

    POST /falar {"texto", "voz"?, "tom"?}     the WAV; Galvão when no voice is given. Each line is kept, so
                                              the openers the overlay asks for when it loads come back at once.
                                              `tom` (the podium's: abertura, anuncio, suspense, campeao, medalhas,
                                              ouro, final): performed instead of read (interpretacao.py).
                                              `ja`: read by whichever reader answers first (the AI commentator's).
    POST /gravacao {"id", "dados", "voz"?}    a recording (base64, any format ffmpeg reads): {"texto", "audio"},
                                              the transcript and the WAV (base64), loudness-normalized.
    GET /                                     says it's up.

Setup, once: Applio 3.7.1 in ~/.local/share/applio with its venv (engine requirements, CUDA torch, edge-tts) and
its prerequisite models; each voice in ~/.local/share/muanlartins/vozes/<id>, unzipped and checked with
handoff/piloto/unpack_check.py (community models: Applio loads them with weights_only=True). whisper.cpp on
the Windows side, as for the lives (scripts/live.py).
"""

import asyncio
import base64
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import interpretacao  # noqa: E402
from windows import PROGRAMS, TEMP, run, to_windows  # noqa: E402

APPLIO = Path.home() / ".local" / "share" / "applio"
VOZES = Path.home() / ".local" / "share" / "muanlartins" / "vozes"
WHISPER = PROGRAMS / "whisper"
# id: (edge-tts voice, model and index in VOZES/<id>/x/, semitones). No model: the TTS as it is. The ids are the
# ones the site's /pix offers (content/pix.ts); "propria" keeps a recording as the viewer recorded it.
VOZ = {
    "antonio": ("pt-BR-AntonioNeural", None, None, 0),
    "francisca": ("pt-BR-FranciscaNeural", None, None, 0),
    "galvao": ("pt-BR-AntonioNeural", "Download/Galvao.pth", "Download/added_IVF392_Flat_nprobe_1_Galvao_v2.index", 0),
    "bob": ("pt-BR-AntonioNeural", "bobesponja.pth", "added_IVF176_Flat_nprobe_1_bobesponja_v2.index", 6),
    "patrick": ("pt-BR-AntonioNeural", "patrickbr.pth", "added_IVF133_Flat_nprobe_1_patrickbr_v2.index", 0),
    "lula": ("pt-BR-AntonioNeural", "lulamoluscov2.pth", "added_IVF269_Flat_nprobe_1_lulamoluscov2_v2.index", 0),
    "madruga": ("pt-BR-AntonioNeural", "seuMadrugaHarv.pth", "added_IVF123_Flat_nprobe_1_seuMadrugaHarv_v2.index", 0),
    "chaves": ("pt-BR-AntonioNeural", "model.pth", "model.index", 0),
    "silvio": ("pt-BR-AntonioNeural", "SilvioSantos.pth", "added_IVF386_Flat_nprobe_1_SilvioSantos_v2.index", 0),
    "faustao": ("pt-BR-AntonioNeural", "Faustao.pth", "added_IVF607_Flat_nprobe_1_Faustao_v2.index", 0),
    "picapau": ("pt-BR-AntonioNeural", "model.pth", "model.index", 6),
    "goku": ("pt-BR-AntonioNeural", "Goku.pth", "added_IVF500_Flat_nprobe_1_Goku_v2.index", 0),
    "cid": ("pt-BR-AntonioNeural", "cidmoreira.pth", "added_IVF273_Flat_nprobe_1_cidmoreira_v2.index", 0),
    "datena": ("pt-BR-AntonioNeural", "Datena.pth", "added_IVF280_Flat_nprobe_1_Datena_v2.index", 0),
}
# When edge-tts gives no audio (ler): how many times to ask the voice's own reader, the longest one try may take, for
# how long to keep trying, and who reads it then. The Pix overlay waits 15 s for a line nobody rendered ahead.
TENTATIVAS, PACIENCIA, LEITURA, RESERVA = 3, 6, 6, "pt-BR-FranciscaNeural"
# RVC comes out hot (peaks well over full scale); every line is brought to the same peak, under the alerts.
PICO = 0.7
# A recording can be anything from a whisper to a shout: EBU R128 brings it to the lines' loudness.
LOUDNORM = "loudnorm=I=-16:TP=-2:LRA=11"
CACHE = Path.home() / ".cache" / "muanlartins" / "narrador"
PORT = int(os.environ.get("NARRADOR_PORTA", 8788))
# The overlay is served by the site; Chrome asks before a public page reaches a local address.
ORIGINS = {"https://muanlartins.com.br", "https://muanlartins.com", "http://localhost:3000", "http://localhost:8130"}

os.chdir(APPLIO)
sys.path.insert(0, str(APPLIO))
import edge_tts  # noqa: E402
import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
from rvc.infer.infer import VoiceConverter  # noqa: E402

converter_rvc = VoiceConverter()
lock = Lock()


def converter(entrada: Path, saida: Path, voz: str, desce: int = 0):
    """entrada in the voice's model, into saida (a WAV), `desce` semitones off the voice's own shift."""
    _, pth, index, tom = VOZ[voz]
    with lock:
        converter_rvc.convert_audio(audio_input_path=str(entrada), audio_output_path=str(saida),
                                    model_path=str(VOZES / voz / "x" / pth), index_path=str(VOZES / voz / "x" / index),
                                    pitch=tom + desce, f0_method="rmvpe", index_rate=0.5, protect=0.33, export_format="WAV")


def ler(texto: str, tts: str, ritmo: str, destino: Path) -> int:
    """edge-tts's reading into destino, asked again when it comes back empty: Microsoft's service answers with no audio
    now and then, in bursts, mostly for Antonio (a R$ 13 Pix played mute on 2026-12-28; 5 of 8 tries of its line failed
    a day later while Francisca's all came). Past LEITURA seconds Francisca reads it instead, about 8 semitones above
    him: returns what to add to the voice's pitch to bring her down to his."""
    inicio = time.time()
    fila = [tts] * TENTATIVAS + [RESERVA] * 2
    for n, quem in enumerate(fila):
        if quem != RESERVA and time.time() - inicio > LEITURA:
            continue
        try:
            asyncio.run(asyncio.wait_for(edge_tts.Communicate(texto, quem, rate=ritmo).save(str(destino)), PACIENCIA))
            return -8 if quem == RESERVA != tts else 0
        except Exception as erro:
            print(f"{quem} não leu (tentativa {n + 1}): {type(erro).__name__} {erro}", flush=True)
            if n == len(fila) - 1:
                raise


def ler_ja(texto: str, ritmo: str, destino: Path) -> int:
    """The same for a line said in the heat of a match (the AI commentator's): the readers race, each starting a little
    after the last, and the first to finish is taken, as interpretacao.py does. Two ask at once since 2027-01-01: the
    same line took him from 1.1 to 3.6 s, and nothing tells which."""
    async def tentar(espera, quem):
        await asyncio.sleep(espera)
        som = bytearray()
        async for c in edge_tts.Communicate(texto, quem, rate=ritmo).stream():
            if c["type"] == "audio":
                som += c["data"]
        return bytes(som), quem

    async def corrida():
        tarefas = [asyncio.create_task(tentar(*x)) for x in ((0, "pt-BR-AntonioNeural"), (0.15, "pt-BR-AntonioNeural"), (1.5, RESERVA), (4, RESERVA))]
        try:
            erro = None
            for feita in asyncio.as_completed(tarefas, timeout=12):
                try:
                    return await feita
                except asyncio.TimeoutError:
                    raise
                except Exception as e:
                    erro = e
            raise erro
        finally:
            for t in tarefas:
                t.cancel()
            await asyncio.gather(*tarefas, return_exceptions=True)

    som, quem = asyncio.run(corrida())
    destino.write_bytes(som)
    return -8 if quem == RESERVA else 0


def falar(texto: str, voz: str = "galvao", ja: bool = False) -> Path:
    """The line in the voice, as a WAV, rendered once (`ja`: read by whoever answers first)."""
    voz = voz if voz in VOZ else "antonio"
    chave = texto if voz == "galvao" else f"{voz}\n{texto}"  # Galvão's lines keep their old cache
    saida = CACHE / f"{hashlib.sha256(chave.encode()).hexdigest()[:20]}.wav"
    if saida.exists():
        return saida
    tts, pth, _, _ = VOZ[voz]
    with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
        base = Path(tmp) / "base.mp3"
        ritmo = "+12%" if voz == "galvao" else "+5%"
        desce = ler_ja(texto, ritmo, base) if ja and voz == "galvao" else ler(texto, tts, ritmo, base)
        if pth:
            converter(base, Path(tmp) / "voz.wav", voz, desce)
        else:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(base), str(Path(tmp) / "voz.wav")], check=True)
        audio, taxa = sf.read(Path(tmp) / "voz.wav", dtype="float32")
        sf.write(Path(tmp) / "pronta.wav", audio * (PICO / max(float(np.abs(audio).max()), 1e-6)), taxa, subtype="PCM_16")
        (Path(tmp) / "pronta.wav").replace(saida)
    return saida


def interpretar(texto: str, tom: str) -> Path:
    """Galvão's line performed in `tom` (interpretacao.py), as a WAV, rendered once; read as ever if that fails."""
    chave = f"tom {tom} {interpretacao.VERSAO}\n{texto}"
    saida = CACHE / f"{hashlib.sha256(chave.encode()).hexdigest()[:20]}.wav"
    if saida.exists():
        return saida
    try:
        with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
            tmp = Path(tmp)
            subprocess.run([str(interpretacao.PYTHON), interpretacao.__file__, tom, str(tmp / "base.wav"), str(tmp / "plano.json")],
                           input=texto, text=True, check=True, timeout=25)
            converter(tmp / "base.wav", tmp / "voz.wav", "galvao")
            audio, taxa = sf.read(tmp / "voz.wav", dtype="float32")
            audio = interpretacao.finalizar(audio, taxa, json.loads((tmp / "plano.json").read_text()))
            sf.write(tmp / "pronta.wav", audio * (PICO / max(float(np.abs(audio).max()), 1e-6)), taxa, subtype="PCM_16")
            (tmp / "pronta.wav").replace(saida)
        return saida
    except Exception as erro:
        print(f"interpretação falhou ({tom}): {erro}", flush=True)
        return falar(texto)


def transcrever(wav: Path) -> str:
    """What the recording says, by whisper on the Windows side (it reads Windows paths)."""
    stem = TEMP / f"muanlartins-pix-{wav.parent.name}"
    copia = stem.with_suffix(".wav")
    copia.write_bytes(wav.read_bytes())
    try:
        run(WHISPER / "whisper-cli.exe", "-m", to_windows(WHISPER / "models" / "ggml-large-v3-turbo-q5_0.bin"),
            "-l", "pt", "-mc", "0", "--vad", "-vm", to_windows(WHISPER / "models" / "ggml-silero-v5.1.2.bin"),
            "-oj", "-of", to_windows(stem), "-np", to_windows(copia), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        resultado = json.loads(stem.with_suffix(".json").read_text(encoding="utf-8"))
        return " ".join(" ".join(s["text"].split()) for s in resultado["transcription"]).strip()
    finally:
        copia.unlink(missing_ok=True)
        stem.with_suffix(".json").unlink(missing_ok=True)


def gravacao(id: str, dados: bytes, voz: str | None) -> tuple[str, Path]:
    """A viewer's recorded message: its transcript, and the WAV to play (in the voice, if one was chosen)."""
    voz = voz if voz in VOZ and VOZ[voz][1] else None
    nome = hashlib.sha256(f"{id}\n{voz}".encode()).hexdigest()[:20]
    saida, texto = CACHE / f"{nome}.wav", CACHE / f"{nome}.txt"
    if saida.exists() and texto.exists():
        return texto.read_text(encoding="utf-8"), saida
    with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
        tmp = Path(tmp)
        (tmp / "entrada").write_bytes(dados)
        # /pix records up to a minute; a little over it is cut. 60 s takes ~20 s here warm on the 4070 (whisper ~8,
        # RVC ~8), ~40 s cold, and the overlay starts it as soon as the reservation shows, while the viewer pays.
        ffmpeg = ["ffmpeg", "-v", "error", "-y", "-i", str(tmp / "entrada"), "-t", "62", "-ac", "1"]
        subprocess.run([*ffmpeg, "-ar", "16000", str(tmp / "whisper.wav")], check=True)
        subprocess.run([*ffmpeg, "-ar", "48000", "-af", LOUDNORM, str(tmp / "voz.wav")], check=True)
        palavras = transcrever(tmp / "whisper.wav")
        if voz:
            converter(tmp / "voz.wav", tmp / "convertida.wav", voz)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp / "convertida.wav"), "-af", LOUDNORM,
                            "-ar", "48000", str(tmp / "pronta.wav")], check=True)
        else:
            (tmp / "voz.wav").replace(tmp / "pronta.wav")
        texto.write_text(palavras, encoding="utf-8")
        (tmp / "pronta.wav").replace(saida)
    return palavras, saida


class Pedido(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.responder(204, b"")

    def do_GET(self):
        self.responder(200, b'{"ok": true}', "application/json")

    def do_POST(self):
        try:
            pedido = json.loads(self.rfile.read(int(self.headers["content-length"])))
            inicio = time.time()
            if self.path == "/gravacao":
                palavras, wav = gravacao(str(pedido["id"])[:40], base64.b64decode(pedido["dados"]), pedido.get("voz"))
                print(f"{time.time() - inicio:4.1f}s  gravação {pedido.get('voz') or 'própria'}: {palavras}", flush=True)
                corpo = json.dumps({"texto": palavras, "audio": base64.b64encode(wav.read_bytes()).decode()})
                return self.responder(200, corpo.encode(), "application/json")
            texto = str(pedido["texto"]).strip()[:400]
            voz, tom = pedido.get("voz") or "galvao", pedido.get("tom")
            audio = (interpretar(texto, tom) if voz == "galvao" and tom in interpretacao.TONS else falar(texto, voz, bool(pedido.get("ja")))).read_bytes()
            print(f"{time.time() - inicio:4.1f}s  {voz}{f' ({tom})' if tom else ''}: {texto}", flush=True)
            self.responder(200, audio, "audio/wav")
        except Exception as erro:  # a bad line mustn't take the narrator down mid-live
            print(f"erro: {erro}", flush=True)
            self.responder(500, json.dumps({"erro": str(erro)}).encode(), "application/json")

    def responder(self, code, corpo, tipo=None):
        self.send_response(code)
        origem = self.headers.get("origin")
        if origem in ORIGINS:
            self.send_header("access-control-allow-origin", origem)
            self.send_header("access-control-allow-headers", "content-type")
            self.send_header("access-control-allow-private-network", "true")
        if tipo:
            self.send_header("content-type", tipo)
        self.send_header("content-length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    CACHE.mkdir(parents=True, exist_ok=True)
    # Recordings and Pix lines are kept a week (the alert may be replayed); the openers are asked for again.
    for velho in CACHE.glob("*"):
        if velho.is_file() and time.time() - velho.stat().st_mtime > 7 * 86400:
            velho.unlink()
    # Taking the port first: a second copy (started again at login) stops here, before loading anything.
    servidor = ThreadingHTTPServer(("127.0.0.1", PORT), Pedido)
    # A line converted anew loads the models before the first goal (one from the cache would leave them for the live's
    # first line, which then took 20 s more); without Microsoft, they load with that first line as before.
    (CACHE / f"{hashlib.sha256('É gol!'.encode()).hexdigest()[:20]}.wav").unlink(missing_ok=True)
    try:
        falar("É gol!")
    except Exception as erro:
        print(f"erro ao aquecer: {erro}", flush=True)
    print(f"Narrador em http://127.0.0.1:{PORT}", flush=True)
    servidor.serve_forever()
