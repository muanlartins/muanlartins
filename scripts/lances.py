"""The day's plays for the end of the live (public/stream/encerramento.html, played by jogadas.html), served by the camera filters' server
(scripts/servidor_filtros.py, localhost:8126) under /lances.

On each of our goals and each of our team's saves (and every goal and epic save of a viewers' match Luan narrates, for
the Campeonato scene's post-game, campeonato.html), the Partidas dock has OBS save the game capture's replay buffer
(Source Record's, on "Gravar jogo": the game alone, without camera or overlays, the last REPLAY seconds of
brand/twitch/obs.py) a moment after the play, and OBS writes "Lance 2026-12-04 15-47-01 jogo.mkv" in Videos. Then the
dock posts what the play was here: the clip and its mark are paired by time (the file's name is when OBS saved it).
Each clip goes into ~/.cache/muanlartins/lances/<day>/ as two files the pages play side by side: the picture alone,
made light (<clip>.leve.mp4), and its sound alone (<clip>.som.m4a, the stream copied). The picture is light since
2026-12-11: OBS's AV1 at 1080p60 and ~40 Mbps froze every play of the Campeonato post-game in OBS's browser that day
(the same page and clips played smoothly in Brave, and in the post-credits an hour later), so the pages get H.264 at
720p60 and ~6 Mbps, which any browser decodes for next to nothing; Windows' ffmpeg makes it on the GPU (NVDEC and
NVENC) in about 4 s a clip. If that fails, the clip's own picture is copied (<clip>.video.mp4), as before. Apart since
2026-12-09: with its sound in the same file, the <video> keeps time by the sound, and when OBS's browser couldn't
keep up at the end of the 2026-12-08 live the sound starved and the picture slowed down with it (the post-credits
in slow motion, down to 0.65×). Picture alone, it keeps time by the clock and at worst skips a frame; the pages
play the sound through Web Audio. The day's marks are <day>.json there. The cache keeps only the last two days. **The
original goes as soon as its copies are made** (Luan, 2026-12-13, about the clips piling up in Videos: "apagá-los
após o uso é o mais razoável"): the pages only ever play the copies, and the game's picture of the whole live is
Jogo.mp4's; a clip the server never got to (it was down) is filed by videos.py in Lives\\<date>\\Lances\\.

    POST /lances/marcar            {"tipo": "gol" | "defesa" | "demolicao" (the referee's VAR's), "epica", "meu", "kmh", "partida", "modo", "em" (epoch ms),
                                   and for a viewers' match Luan narrates "campeonato" (its id), "autor", "lado",
                                   "assistencia"; "deles" and "autor" for the other side's goal in one he plays}
    GET  /lances[?dia=<date>]      the day's clips ready to play, oldest first: [{"nome", "url" (the picture),
                                   "som" (its sound, when the clip has one), "duracao", "em", and the mark's fields
                                   when it has one}]
    GET  /lances/video/<day>/<file>.mp4|.m4a   a clip's picture or sound, with byte ranges
    GET  /lances/obs/<day>/<picture>?ultimos=<s>   the clip for OBS's media source ("Jogadas · Vídeo"): its picture and
                                   sound in one file from a keyframe about `ultimos` seconds before its end (0: whole),
                                   made once: {"url", "duracao"}

    python3 scripts/lances.py [--dia <date>] [--pasta <folder>]   # lists (and remuxes) a day's clips, then stops
    LANCES_PASTA=<folder> python3 scripts/servidor_filtros.py 8141  # the server over a test folder's clips
"""

import json
import os
import re
import shutil
import subprocess
import threading
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

try:
    from windows import PROGRAMS, VIDEOS, to_windows
except ImportError:  # run from elsewhere
    import sys

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from windows import PROGRAMS, VIDEOS, to_windows

# A test points it at another folder (LANCES_PASTA=<folder> python3 scripts/servidor_filtros.py 8141).
if os.environ.get("LANCES_PASTA"):
    VIDEOS = Path(os.environ["LANCES_PASTA"])
TZ = ZoneInfo("America/Sao_Paulo")  # OBS names its files in Windows' local time
CACHE = Path.home() / ".cache" / "muanlartins" / "lances"
CLIP = re.compile(r"^Lance (\d{4}-\d{2}-\d{2}) (\d{2})-(\d{2})-(\d{2}) jogo\.(mkv|mp4)$")
# How far the clip's name may be from the dock's mark: the dock marks once OBS answers the save, a second or so after
# the file got its name.
PAREAR = 8
# "demolicao" (2026-12-18): a viewers' match's demolition, for the referee's VAR (arbitro.html), never a play.
TIPOS = {"gol", "defesa", "demolicao"}
CAMPOS = {"tipo": str, "epica": bool, "meu": bool, "kmh": int, "partida": int, "modo": str, "em": int,
          # A viewers' match Luan narrates (the Campeonato scene's post-game): the game's match id, the player's
          # in-game name and side, the assist's name.
          "campeonato": str, "autor": str, "lado": int, "assistencia": str, "vitima": str,
          # How long after the play its clip ends, in ms (the referee's VAR finds the hit in it).
          "depois": int,
          # A viewers' match Luan plays: a goal of the other side (kept for the Museu's titles, not the post-credits).
          "deles": bool}
ORIGENS = {"https://muanlartins.com.br", "https://muanlartins.com", "http://localhost:3000", "http://localhost:8126",
           "http://127.0.0.1:8126"}
trava = threading.Lock()
remuxando = threading.Lock()  # the background remux and a listing never write the same file at once


def hoje():
    return datetime.now(TZ).strftime("%Y-%m-%d")


def salvo_em(match):
    """When OBS saved the clip (epoch ms), from its name."""
    day, h, m, s = match[1], match[2], match[3], match[4]
    return int(datetime.fromisoformat(f"{day}T{h}:{m}:{s}").replace(tzinfo=TZ).timestamp() * 1000)


def marcas(dia):
    try:
        return json.loads((CACHE / f"{dia}.json").read_text())
    except (OSError, ValueError):
        return []


def marcar(dados):
    """Keeps the dock's mark of a play; its clip is remuxed in the background, ready for the page."""
    marca = {k: tipo(dados[k]) for k, tipo in CAMPOS.items() if dados.get(k) is not None}
    for k in ("campeonato", "autor", "assistencia", "modo"):
        if k in marca:
            marca[k] = marca[k][:80]
    if marca.get("tipo") not in TIPOS or not marca.get("em"):
        raise ValueError("tipo e em são obrigatórios")
    dia = datetime.fromtimestamp(marca["em"] / 1000, TZ).strftime("%Y-%m-%d")
    with trava:
        CACHE.mkdir(parents=True, exist_ok=True)
        todas = marcas(dia) + [marca]
        temp = CACHE / f".{dia}.json"
        temp.write_text(json.dumps(todas, ensure_ascii=False))
        temp.replace(CACHE / f"{dia}.json")
    threading.Thread(target=preparar_novo, args=(marca["em"],), daemon=True).start()
    return marca


def pronto(path, quieto=0.5):
    """Whether OBS has finished writing the file: its size holds for `quieto` seconds."""
    try:
        size = path.stat().st_size
        time.sleep(quieto)
        return size > 0 and path.stat().st_size == size
    except OSError:
        return False


def clipes(dia):
    """The day's clips in Videos: [(path, saved at, epoch ms)]."""
    achados = []
    for path in VIDEOS.glob(f"Lance {dia} *"):
        match = CLIP.match(path.name)
        if match and path.is_file():
            achados.append((path, salvo_em(match)))
    return sorted(achados, key=lambda c: c[1])


def prontos(dia):
    """The day's clips already made for the pages, whose originals are gone: {name as OBS saved it: (picture, saved
    at)}, the light copy over the copied picture."""
    achados = {}
    for alvo in sorted((CACHE / dia).glob("Lance *.video.mp4")) + sorted((CACHE / dia).glob("Lance *.leve.mp4")):
        stem = alvo.name.removesuffix(".leve.mp4").removesuffix(".video.mp4")
        match = CLIP.match(stem + ".mkv")
        if match:
            achados[stem] = (alvo, salvo_em(match))
    return achados


def som_de(alvo):
    """The sound file beside a clip's picture."""
    return alvo.with_name(alvo.name.removesuffix(".leve.mp4").removesuffix(".video.mp4") + ".som.m4a")


FFMPEG_WINDOWS = PROGRAMS / "ffmpeg" / "ffmpeg.exe"


def leve(path, parcial):
    """The clip's picture made light for the pages (H.264, 1280x720, 60 fps, ~6 Mbps), on the GPU with Windows'
    ffmpeg; False when it couldn't."""
    if not FFMPEG_WINDOWS.exists():
        return False
    feito = subprocess.run(
        [str(FFMPEG_WINDOWS), "-v", "error", "-y", "-hwaccel", "cuda", "-hwaccel_output_format", "cuda",
         "-i", to_windows(path), "-map", "0:v:0", "-an", "-vf", "scale_cuda=1280:720",
         "-c:v", "h264_nvenc", "-preset", "p2", "-rc", "vbr", "-cq", "26", "-b:v", "5M", "-maxrate", "6M",
         "-bufsize", "12M", "-g", "60", "-bf", "0", "-movflags", "+faststart", to_windows(parcial)],
        cwd="/mnt/c", capture_output=True, text=True, timeout=60)
    if feito.returncode != 0 or not parcial.exists() or parcial.stat().st_size == 0:
        print(time.strftime("%H:%M:%S"), "lances: versão leve falhou", path.name, feito.stderr.strip()[-300:],
              flush=True)
        parcial.unlink(missing_ok=True)
        return False
    return True


def mp4(path, dia):
    """The clip's picture alone as an MP4 a <video> plays (light, else its own copied), and its sound alone beside it
    (som_de), in the day's cache (made once). A clip without sound gets no sound file."""
    alvo = CACHE / dia / (path.stem + ".leve.mp4")
    copia = alvo.with_name(path.stem + ".video.mp4")
    with remuxando:
        for pronto_ in (alvo, copia):  # the light one, else the copy made once when it couldn't be
            if pronto_.exists() and pronto_.stat().st_mtime >= path.stat().st_mtime:
                usado(path)
                return pronto_
        alvo.parent.mkdir(parents=True, exist_ok=True)
        parcial = alvo.with_name(path.stem + ".parcial.mp4")
        if leve(path, parcial):
            copia.unlink(missing_ok=True)
        else:
            alvo = copia
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-map", "0:v:0", "-an", "-c", "copy",
                            "-movflags", "+faststart", str(parcial)], check=True, timeout=60)
        som = som_de(alvo)
        som_parcial = som.with_name(path.stem + ".parcial.m4a")
        feito = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-map", "0:a:0", "-vn", "-c", "copy",
                                "-movflags", "+faststart", str(som_parcial)], timeout=60)
        if feito.returncode == 0:
            som_parcial.replace(som)
        else:
            som_parcial.unlink(missing_ok=True)
        parcial.replace(alvo)
        usado(path)
    return alvo


def usado(path):
    """The original goes once its copies are made: the pages play the copies from here on."""
    try:
        path.unlink()
    except OSError as erro:
        print(time.strftime("%H:%M:%S"), "lances: original ficou", path.name, erro, flush=True)


def preparar_novo(em, espera=20):
    """Remuxes the clip saved around `em` as soon as OBS has written it."""
    dia = datetime.fromtimestamp(em / 1000, TZ).strftime("%Y-%m-%d")
    fim = time.time() + espera
    while time.time() < fim:
        perto = [p for p, salvo in clipes(dia) if abs(salvo - em) <= PAREAR * 1000]
        if perto and pronto(perto[-1]):
            try:
                mp4(perto[-1], dia)
            except (OSError, subprocess.SubprocessError) as erro:
                print(time.strftime("%H:%M:%S"), "lances: remux falhou", perto[-1].name, erro, flush=True)
            return
        time.sleep(0.5)


def para_obs(dia, imagem, ultimos):
    """The clip as OBS's own media source plays it (jogadas.html, since 2026-12-13: in OBS's browser the post-game's
    plays still froze, ~10 s on one frame, while the post-credits' played smoothly through the same page): picture and
    sound in one file, so OBS keeps them together itself, cut from the last keyframe at least `ultimos` seconds before
    the end (1 s apart in the light copy), both streams copied from that same instant, so it's ready at once and
    starts where it should without a seek. Returns (path, seconds)."""
    pasta = CACHE / dia
    origem = pasta / imagem
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", dia) or "/" in imagem or not imagem.endswith((".leve.mp4", ".video.mp4")) \
            or not origem.is_file():
        raise FileNotFoundError(imagem)
    ultimos = max(0, min(60, int(ultimos)))
    stem = imagem.removesuffix(".leve.mp4").removesuffix(".video.mp4")
    alvo = pasta / f"{stem}.obs{ultimos}.mp4"
    with remuxando:
        if not alvo.exists() or alvo.stat().st_mtime < origem.stat().st_mtime:
            desde = 0.0
            if ultimos:
                total = duracao(origem) or 0
                chaves = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-skip_frame", "nokey",
                                         "-show_entries", "frame=pts_time", "-of", "csv=p=0", str(origem)],
                                        capture_output=True, text=True, timeout=15).stdout.split()
                antes = [float(t) for t in chaves if t.strip() and float(t) <= total - ultimos]
                desde = max(antes, default=0.0)
            som = som_de(origem)
            entradas = ["-ss", f"{desde:.3f}", "-i", str(origem)]
            mapas = ["-map", "0:v:0"]
            if som.exists():
                entradas += ["-ss", f"{desde:.3f}", "-i", str(som)]
                mapas += ["-map", "1:a:0"]
            parcial = alvo.with_name(f"{stem}.obs{ultimos}.parcial.mp4")
            subprocess.run(["ffmpeg", "-v", "error", "-y", *entradas, *mapas, "-c", "copy", "-movflags", "+faststart",
                            str(parcial)], check=True, timeout=60)
            parcial.replace(alvo)
    return alvo, duracao(alvo)


def podar():
    """Only today's and yesterday's clips stay in the cache."""
    ontem = (datetime.now(TZ) - timedelta(days=1)).strftime("%Y-%m-%d")
    for velho in CACHE.glob("????-??-??*"):
        if velho.name[:10] < ontem:
            shutil.rmtree(velho) if velho.is_dir() else velho.unlink()


def lista(dia=None, base=""):
    """The day's clips ready to play, oldest first, each with its mark when the dock sent one."""
    dia = dia or hoje()
    soltas = marcas(dia)
    saida = []
    feitos = prontos(dia)
    # Measured together, once: one after the other, the 228 clips of 2026-12-29 took 6.6 s at each listing, with the
    # pages waiting.
    with ThreadPoolExecutor(8) as varios:
        list(varios.map(duracao, [alvo for alvo, _ in feitos.values()]))
    todos = [(path.name, salvo, path) for path, salvo in clipes(dia)]
    todos += [(stem + ".mkv", salvo, None) for stem, (_, salvo) in feitos.items()
              if not any(n.startswith(stem + ".") for n, _, _ in todos)]
    for nome, salvo, path in sorted(todos, key=lambda c: c[1]):
        if path is None:
            alvo = feitos[nome.rsplit(".", 1)[0]][0]
        else:
            if time.time() * 1000 - path.stat().st_mtime * 1000 < 1500 and not pronto(path, 0.3):
                continue  # OBS is still writing it
            try:
                alvo = mp4(path, dia)
            except (OSError, subprocess.SubprocessError):
                continue
        marca = min((m for m in soltas if abs(m["em"] - salvo) <= PAREAR * 1000),
                    key=lambda m: abs(m["em"] - salvo), default=None)
        if marca:
            soltas.remove(marca)
        url = f"{base}/lances/video/{dia}/{urllib.parse.quote(alvo.name)}"
        som = som_de(alvo)
        sons = {"som": f"{base}/lances/video/{dia}/{urllib.parse.quote(som.name)}"} if som.exists() else {}
        saida.append({**(marca or {}), "nome": nome, "url": url, **sons, "duracao": duracao(alvo), "em": salvo})
    return saida


duracoes = {}  # (file, its date) → seconds: a clip's never changes, and a day has over 200


def duracao(path):
    chave = (str(path), path.stat().st_mtime_ns)
    if duracoes.get(chave) is None:
        duracoes[chave] = medir(path)
    return duracoes[chave]


def medir(path):
    saida = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                           capture_output=True, text=True, timeout=15).stdout.strip()
    return round(float(saida), 2) if saida else None


# --- The routes, for servidor_filtros.py's handler -----------------------------------------------------------------

def cabecalhos(handler, code, tipo=None, tamanho=None):
    handler.send_response(code)
    origem = handler.headers.get("Origin")
    if origem in ORIGENS:
        handler.send_header("Access-Control-Allow-Origin", origem)
        # Chromium asks before a public page (the site, in OBS) reaches this machine's loopback.
        handler.send_header("Access-Control-Allow-Private-Network", "true")
    if tipo:
        handler.send_header("Content-Type", tipo)
    if tamanho is not None:
        handler.send_header("Content-Length", str(tamanho))


def responder_json(handler, dados, code=200):
    corpo = json.dumps(dados, ensure_ascii=False).encode()
    cabecalhos(handler, code, "application/json", len(corpo))
    handler.send_header("Cache-Control", "no-store")
    handler.end_headers()
    handler.wfile.write(corpo)


def opcoes(handler):
    cabecalhos(handler, 204)
    handler.send_header("Access-Control-Allow-Methods", "GET, POST")
    handler.send_header("Access-Control-Allow-Headers", "content-type, range")
    handler.end_headers()


def get(handler):
    """Answers GET /lances…; False when the path isn't this module's."""
    url = urllib.parse.urlparse(handler.path)
    if url.path == "/lances":
        dia = urllib.parse.parse_qs(url.query).get("dia", [None])[0]
        if dia and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", dia):
            responder_json(handler, {"erro": "dia"}, 400)
            return True
        host = handler.headers.get("Host") or "127.0.0.1:8126"
        try:
            responder_json(handler, lista(dia, f"http://{host}"))
        except OSError as erro:
            responder_json(handler, {"erro": type(erro).__name__}, 500)
        return True
    if url.path.startswith("/lances/video/"):
        video(handler, urllib.parse.unquote(url.path[len("/lances/video/"):]))
        return True
    if url.path.startswith("/lances/obs/"):
        dia, _, imagem = urllib.parse.unquote(url.path[len("/lances/obs/"):]).partition("/")
        try:
            ultimos = int(urllib.parse.parse_qs(url.query).get("ultimos", ["0"])[0])
            alvo, segundos = para_obs(dia, imagem, ultimos)
        except (FileNotFoundError, ValueError):
            responder_json(handler, {"erro": "não achei"}, 404)
            return True
        except (OSError, subprocess.SubprocessError) as erro:
            responder_json(handler, {"erro": type(erro).__name__}, 500)
            return True
        host = handler.headers.get("Host") or "127.0.0.1:8126"
        responder_json(handler, {"url": f"http://{host}/lances/video/{dia}/{urllib.parse.quote(alvo.name)}",
                                 "duracao": segundos})
        return True
    return False


def post(handler):
    if urllib.parse.urlparse(handler.path).path != "/lances/marcar":
        return False
    try:
        tamanho = int(handler.headers.get("Content-Length", 0))
        if not 0 < tamanho <= 4096:
            raise ValueError("tamanho")
        marca = marcar(json.loads(handler.rfile.read(tamanho)))
        podar()
        responder_json(handler, marca)
    except (ValueError, TypeError, KeyError) as erro:
        responder_json(handler, {"erro": str(erro)}, 400)
    return True


def video(handler, nome):
    dia, _, arquivo = nome.partition("/")
    path = CACHE / dia / arquivo
    tipo = "video/mp4" if arquivo.endswith(".mp4") else "audio/mp4" if arquivo.endswith(".m4a") else None
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", dia) or "/" in arquivo or not tipo or not path.is_file():
        responder_json(handler, {"erro": "não achei"}, 404)
        return
    size = path.stat().st_size
    start, end = 0, size - 1
    pedido = re.match(r"bytes=(\d*)-(\d*)$", handler.headers.get("Range", ""))
    if pedido and (pedido[1] or pedido[2]):
        if pedido[1]:
            start, end = int(pedido[1]), min(int(pedido[2]) if pedido[2] else size - 1, size - 1)
        else:
            start = max(0, size - int(pedido[2]))
        cabecalhos(handler, 206, tipo, end - start + 1)
        handler.send_header("Content-Range", f"bytes {start}-{end}/{size}")
    else:
        cabecalhos(handler, 200, tipo, size)
    handler.send_header("Accept-Ranges", "bytes")
    handler.send_header("Cache-Control", "no-store")
    handler.end_headers()
    with path.open("rb") as file:
        file.seek(start)
        falta = end - start + 1
        try:
            while falta > 0:
                pedaco = file.read(min(1 << 20, falta))
                if not pedaco:
                    break
                handler.wfile.write(pedaco)
                falta -= len(pedaco)
        except OSError:
            pass  # the <video> closed the connection (a seek): normal


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dia", help="the day (default today)")
    parser.add_argument("--pasta", type=Path, help="the clips' folder instead of Videos (a test)")
    args = parser.parse_args()
    if args.pasta:
        VIDEOS = args.pasta
    for clip in lista(args.dia):
        print(json.dumps(clip, ensure_ascii=False))
