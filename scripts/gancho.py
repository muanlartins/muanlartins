"""The long cuts' hook: the first ~20 seconds of a video of whole matches (partidas.py), in the reels' edit, in the
place the intro had (Luan, 2026-12-13, on the first one: "O gancho do vídeo ficou EXCELENTE! Acho que é assim que tem
que ser mesmo").

Why: a month of YouTube Analytics (2026-12-13) had almost everyone who opened a cut still there at the intro's end
(~12 s) and only ~60% at ~24 s: the intro spent the viewer's patience promising "análises das minhas próprias
partidas", then the first match opened on a countdown. The hook spends those seconds on the video's own story instead.

What it is, the roteiro's "gancho" in partidas.py's roteiro:

    "gancho": {
      "capitulo": "Abertura",                       # its chapter's name (default "Abertura")
      "batidas": [                                  # in the order they happened in the live, never reordered
        {"de": "55:00.90", "ate": "55:06.30",       # Live.mp4 seconds, each edge on a pause of his microphone
         "titulo": ["3 A 3", "QUEM GANHA, SOBE PRO CHAMPION"],    # first line Branco, the rest on Branco plates
         "titulo_lugar": "baixo",                   # "topo" (default) or "baixo" (when the game's own scoreboard is up)
         "falas": [["55:01.14", "55:02.02", "Partida que chama"], …]},   # his words, written by hand and proofread
        {"lento": 0.5, "de": "56:57.08", "ate": "56:58.48", "contato": "56:57.88", "foco": [900, 420],
         "titulo": ["0:00 NO RELÓGIO"], "titulo_depois": ["NÃO ENTROU!"]},   # a play slowed, pushed in on `foco`
        {"cena": "Campeonato", …}                      # the OBS scene on air, when the camera isn't recognised
        {"fonte": "live", …}                         # the stream as it went out (its overlays, his camera) instead
      ],
      "pergunta": ["QUEM FAZ", "O GOL DE OURO?"]   # the last frame held, darkened, with the open question
    }

The rules (Luan's for the reels, which this is): the hook delivers what the title promises and never its payoff (the
video answers the question); beats from the video's own matches, chronological, cohesive (never the middle of a
sentence: each edge on a pause, `partidas.py` prints the mic's level there); his camera big in the brand's frame when
he talks; a slowed, pushed-in replay for the play that deserves it; captions written by hand and proofread (names by
nick); no tracking circles. A "fala" beat is the game alone (Jogo.mp4, placed by its sound and picture against the
live's, `cortes.offset`/`picture_lag`) with his camera (Câmera.mkv, `camera_sound`/`camera_lag`) in a box at the bottom
left, **as it went out on the stream**: cut from Live.mp4 itself, so his camera filter of the moment (the Narrador's,
Santa's hat…) is there as on the matches that follow, and it's in sync with the live's sound by construction (Luan,
2026-12-13, on the first hooks, cut from the raw Câmera.mkv: "não era pra eu tar com filtro de narrador? Achei um pouco
esquisito"). Where the camera sits depends on the scene (Jogo, Campeonato, Conversa, Cinema…): the scenes' camera
boxes are read from OBS's scene collection (`camera_boxes`), and each beat takes the box of the scene on air by OBS's log
(`scene_switches`); for a scene without one in the collection (renamed or retired since), the box whose picture matches
the raw camera at that moment (`camera_on_air`); with none, it falls back to Câmera.mkv and says so. Checked on the 12-12
live, a still per scene (Jogo, Campeonato with the Narrador, Sorteio, Conversa, the RLCS co-stream): the log picked
the right box every time; the picture match did too, but scores low (~0.4) under the Narrador's stadium. "fonte": "live" uses
Live.mp4 as it was (a scene the game recording doesn't have: the Campeonato's overlay).

Sound: the live's track 1 (everything) of each beat, a slowed one at half speed (atempo, pitch kept), a whoosh into a
slowed play, an impact on its `contato`, a riser into the question; all levelled to -14 LUFS like the matches. The hook
is drawn in Python and encoded once into the live's `Cortes\\Ganchos` on the recordings HD (`render`), then partidas.py joins it to the matches with the live's
stinger like every other join.
"""

import json
import re
import subprocess
import sys
from datetime import datetime, timedelta
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from content import ROOT  # noqa: E402
from cortes import camera_lag, camera_sound, local, offset, parts as pieces, picture_lag  # noqa: E402
from destaque import CAMERA_LAG, KLEIN, KLEIN_CLARO, KLEIN_DARK, NOITE, PAPER, grotesk, plate  # noqa: E402
from thumb import recording  # noqa: E402
from windows import VIDEOS, cortes_dir, home  # noqa: E402

W, H, FPS = 1920, 1080, 60
SFX = ROOT / ".claude" / "skills" / "short-editing" / "assets" / "sfx"
CAM_CROP = (300, 135, 340, 340)  # his head and shoulders in Câmera.mkv, in units of 854×480 whatever its size
BOX = (40, 476, 580, 580)  # the camera's box on the frame (x, y, w, h): bottom left
CAP = (1180, 970)  # the captions' centre, right of the box
TITLE_AT = {"topo": (W / 2 + 120, 190), "baixo": (W / 2 + 160, 760)}
LEVEL = "loudnorm=I=-14:TP=-1.5:LRA=11"


def seconds(text):
    total = 0.0
    for part in str(text).split(":"):
        total = total * 60 + float(part)
    return total


def batidas(roteiro):
    """The beats with their times as Live.mp4 seconds and their length in frames."""
    out = []
    for b in roteiro["gancho"]["batidas"]:
        b = dict(b)
        b["de"], b["ate"] = seconds(b["de"]), seconds(b["ate"])
        if b.get("contato"):
            b["contato"] = seconds(b["contato"])
        b["falas"] = [(seconds(a), seconds(z), text) for a, z, text in b.get("falas", [])]
        b["vel"] = float(b.get("lento", 1.0))
        b["frames"] = int(round((b["ate"] - b["de"]) / b["vel"] * FPS))
        out.append(b)
    return out


FREEZE = 1.5  # s: the question held


def length(roteiro):
    return (sum(b["frames"] for b in batidas(roteiro)) + int(round(FREEZE * FPS))) / FPS


def captions(roteiro):
    """[(start, end, text)] in the hook's seconds: his words as written in the roteiro."""
    out, at = [], 0.0
    for b in batidas(roteiro):
        for a, z, text in b["falas"]:
            out.append((round(at + (a - b["de"]) / b["vel"], 2), round(at + (z - b["de"]) / b["vel"], 2), text))
        at += b["frames"] / FPS
    return out


TALKING = -45  # dBFS: his microphone over 50 ms at an edge above this is a word being cut


def bordas(roteiro):
    """[(beat number, edge, dBFS)]: his microphone over the 50 ms around each edge of the beats at full speed (a slowed
    one carries no words of his to cut). The live's 0.25 s readings (partidas.pauses) can't see the gaps between two
    sentences, where a beat usually starts."""
    live, out = recording(roteiro["data"], "Live"), []
    for i, b in enumerate(batidas(roteiro), 1):
        if b["vel"] != 1.0:
            continue
        for edge in (b["de"], b["ate"]):
            raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{edge - 0.025:.3f}", "-t", "0.05", "-i", str(live),
                                  "-map", "0:a:1", "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                                 capture_output=True, check=True).stdout
            pcm = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
            out.append((i, edge, float(20 * np.log10(np.sqrt((pcm ** 2).mean()) + 1e-6)) if len(pcm) else -90.0))
    return out


def pasta(date):
    """Where a live's hooks are rendered: beside its cuts on the recordings HD (Cortes\\Ganchos), not Windows' temp
    folder on C: (Luan, 2026-12-14)."""
    folder = cortes_dir(date) / "Ganchos"
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def arquivo(roteiro):
    return pasta(roteiro["data"]) / f"gancho {roteiro['data']} {roteiro['nome']}.mp4"


# --- Where each beat is in the game's and the camera's recordings --------------------------------------------

SCENES = "AppData/Roaming/obs-studio/basic/scenes/Live.json"  # OBS's scene collection, under %USERPROFILE%
LOGS = "AppData/Roaming/obs-studio/logs"  # OBS's logs: every scene switch, with its time
CAMERA_SIZE = (1280, 720)  # what the Filtros page (the camera with its filter) draws, filled into its box
HEAD = ((300 + 170) / 854, (135 + 170) / 480)  # CAM_CROP's centre (his head) as a fraction of the camera
INSET = 6  # px kept off a box's edge: December's lights and the frames are drawn over it
MATCH = 0.5  # the least correlation between a box on the live and the raw camera to call it his camera


def camera_boxes():
    """{(x, y, w, h): [scenes]}: where each scene of OBS's collection shows his camera on the 1920×1080 canvas (the
    "Filtros" item, the camera with its filter, filling its bounds). Scenes that cut him out of it (Terapia, Aula: the
    box runs off the canvas) have none."""
    data = json.loads((home() / SCENES).read_text(encoding="utf-8"))
    boxes = {}
    for scene in data["sources"]:
        if scene.get("id") != "scene":
            continue
        for item in scene["settings"].get("items", []):
            if item["name"] != "Filtros" or not item.get("visible", True) or item.get("bounds_type") != 3:
                continue
            x, y = round(item["pos"]["x"]), round(item["pos"]["y"])
            w, h = round(item["bounds"]["x"]), round(item["bounds"]["y"])
            if x >= 0 and y >= 0 and x + w <= W and y + h <= H and w > 0 and h > 0:
                boxes.setdefault((x, y, w, h), []).append(scene["name"])
    return boxes


def scene_switches(date, table):
    """[(Live.mp4 second, scene)]: every switch of OBS's program scene in the day's logs (as momentos.py reads them)."""
    day, found = datetime.fromisoformat(date), []
    first = datetime.fromisoformat(table["Live"][0]["inicio"]).timestamp()
    for log in sorted((home() / LOGS).glob("*.txt")):
        try:
            opened = datetime.strptime(log.stem, "%Y-%m-%d %H-%M-%S")
        except ValueError:
            continue
        if not timedelta(days=-1) <= opened - day <= timedelta(days=1):
            continue
        clock, last = opened, None
        for line in log.read_text(encoding="utf-8", errors="replace").splitlines():
            m = re.match(r"(\d\d):(\d\d):(\d\d)\.(\d{3}): (?:User )?[Ss]witched to scene '(.*)'", line)
            if not m:
                continue
            at = clock.replace(hour=int(m[1]), minute=int(m[2]), second=int(m[3]), microsecond=int(m[4]) * 1000)
            if last and at < last:  # past midnight
                clock += timedelta(days=1)
                at += timedelta(days=1)
            last = at
            found.append((local(table, "Live", at.timestamp()) if at.timestamp() >= first else -1.0, m[5]))
    return sorted(found)


def scene_at(switches, t):
    return next((scene for at, scene in reversed(switches) if at <= t), None)


def frame_at(path, t, w, h, gray=True):
    raw = subprocess.run(["nice", "-n", "19", "ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(path), "-frames:v",
                          "1", "-vf", f"scale={w}:{h},format={'gray' if gray else 'rgb24'}", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(h, w, *(() if gray else (3,))).astype(np.float32)


def filled(w, h):
    """The camera (CAMERA_SIZE) filled into a w×h box, as OBS's "scale outer" bounds draw it: [x0, y0, scale] of the
    camera's own pixels at the box's corner."""
    k = max(w / CAMERA_SIZE[0], h / CAMERA_SIZE[1])
    return (CAMERA_SIZE[0] * k - w) / 2, (CAMERA_SIZE[1] * k - h) / 2, k


def camera_on_air(live, t, cam_file, c, boxes):
    """(box, score): which of the scenes' camera boxes shows his camera in Live.mp4 at t, compared with the raw camera
    at c (Câmera.mkv) filled into each. Only where he is counts: the raw camera's background is one blue (NVIDIA
    Broadcast's), which a filter may swap (the Narrador's stadium), so pixels near that blue are left out."""
    shot = frame_at(live, t, W, H, gray=False)
    cam = frame_at(cam_file, c, *CAMERA_SIZE, gray=False)
    bg = np.median(np.concatenate([cam[:8].reshape(-1, 3), cam[:, :8].reshape(-1, 3), cam[:, -8:].reshape(-1, 3)]),
                   axis=0)
    best = (None, -1.0)
    for (x, y, w, h) in boxes:
        x0, y0, k = filled(w, h)
        crop = cam[int(y0 / k):int((y0 + h) / k), int(x0 / k):int((x0 + w) / k)]
        b = np.array(Image.fromarray(crop.astype(np.uint8)).resize((128, 72))).astype(np.float32)
        a = np.array(Image.fromarray(shot[y:y + h, x:x + w].astype(np.uint8)).resize((128, 72))).astype(np.float32)
        him = np.abs(b - bg).sum(axis=2) > 90
        if him.mean() < 0.05:
            continue
        a, b = a.mean(axis=2)[him], b.mean(axis=2)[him]
        a, b = a - a.mean(), b - b.mean()
        score = float((a * b).sum() / (np.sqrt((a * a).sum() * (b * b).sum()) + 1e-6))
        if score > best[1]:
            best = ((x, y, w, h), score)
    return best


def head_square(box):
    """[x, y, side] on the live's canvas: a square around his head and shoulders inside the camera's box, the size of
    CAM_CROP's 340 px of the camera widened by 1.4 (a small box would be blown up past its pixels), never past it."""
    x, y, w, h = box
    x0, y0, k = filled(w, h)
    side = int(min(w - 2 * INSET, h - 2 * INSET, 1.4 * 340 / 854 * CAMERA_SIZE[0] * k))
    cx = x + HEAD[0] * CAMERA_SIZE[0] * k - x0
    cy = y + HEAD[1] * CAMERA_SIZE[1] * k - y0
    qx = int(min(max(cx - side / 2, x + INSET), x + w - INSET - side))
    qy = int(min(max(cy - side / 2, y + INSET), y + h - INSET - side))
    return [qx, qy, side]


def sincronia(roteiro, beats):
    """{beat start: (Jogo.mp4 second, Câmera.mkv second)} for the beats drawn from the separate recordings, cached in
    the hooks' folder. Measured as destaque.py does (the game by its sound, then its picture; the camera by the mic, then his head),
    and a beat whose measure is poor (a menu, a car over his head) takes the others' median."""
    date = roteiro["data"]
    cache = pasta(date) / f"gancho {date} {roteiro['nome']} sincronia.json"
    known = json.loads(cache.read_text()) if cache.exists() else {}
    live, game, cam = recording(date, "Live"), recording(date, "Jogo"), recording(date, "Câmera")
    table = pieces(VIDEOS / "Lives" / date)
    for b in beats:
        if b.get("fonte") == "live" or f"{b['de']:.2f}" in known:
            continue
        a = b["de"]
        shift, corr = offset(live, game, table, max(0.0, a - 18), 40)
        lag, q = picture_lag(live, game, a - 8, shift, 24.0) if corr >= 0.3 else (0.0, 0.0)
        sound = camera_sound(live, cam, table, a)
        late, cq = camera_lag(live, cam, table, a, 8.0) if sound is not None else (None, 0.0)
        known[f"{a:.2f}"] = {"jogo": a + shift - lag if corr >= 0.3 and q >= 0.4 else None,
                             "camera": a + sound - late if sound is not None and late is not None and cq >= 0.3 else None,
                             "som": sound}
        cache.write_text(json.dumps(known, indent=1))
    # Where his camera was on the screen: the scene on air by OBS's log, when it's one of the collection's with a camera
    # box all through the beat; otherwise (a scene renamed or retired since, no log) the box whose picture matches the
    # raw camera's.
    boxes = switches = None
    for b in beats:
        v = known[f"{b['de']:.2f}"] if b.get("fonte") != "live" else None
        if v is None or ("tela" in v and not b.get("cena")):
            continue
        if boxes is None:
            boxes, switches = camera_boxes(), scene_switches(date, table)
        by_name = {name: box for box, names in boxes.items() for name in names}
        c = v["camera"] if v["camera"] is not None else b["de"] + (v["som"] or 0.0) - CAMERA_LAG
        mid = (b["ate"] - b["de"]) / 2
        scenes = {scene_at(switches, t) for t in (b["de"] + 0.5, b["de"] + mid, b["ate"] - 0.5)}
        box, score = camera_on_air(live, b["de"] + mid, cam, c + mid, boxes)
        how = "imagem"
        if b.get("cena"):  # said by hand: he leans out of the picture's match (2026-12-17's final)
            scenes = {b["cena"]}
        if len(scenes) == 1 and (scene := scenes.pop()) in by_name:
            box, how = by_name[scene], f"cena {scene} ({'roteiro' if b.get('cena') else 'log do OBS'})"
        v["tela"] = {"caixa": list(box) if box else None, "cenas": boxes.get(box), "nota": round(score, 2),
                     "como": how,
                     "quadrado": head_square(box) if box and (how != "imagem" or score >= MATCH) else None}
        cache.write_text(json.dumps(known, indent=1))
    games = [v["jogo"] - float(k) for k, v in known.items() if v["jogo"] is not None]
    cams = [v["camera"] - float(k) for k, v in known.items() if v["camera"] is not None]
    out = {}
    for b in beats:
        if b.get("fonte") == "live":
            continue
        v = known[f"{b['de']:.2f}"]
        j = v["jogo"] if v["jogo"] is not None else (b["de"] + float(np.median(games)) if games else None)
        if j is None:
            sys.exit(f"gancho {b['de']:.1f}: o Jogo.mp4 não bateu com a live; use \"fonte\": \"live\"")
        c = v["camera"]
        if c is None:
            c = b["de"] + (float(np.median(cams)) if cams else (v["som"] or 0.0) - CAMERA_LAG)
        out[b["de"]] = (j, c, v["tela"]["quadrado"])
        if v["tela"]["quadrado"] and v["tela"]["nota"] < MATCH:
            print(f"  gancho {b['de']:.1f}: câmera pela {v['tela']['como']}, a imagem bate pouco ({v['tela']['nota']}):"
                  " olhe o quadro")
        if v["tela"]["quadrado"] is None:
            print(f"! gancho {b['de']:.1f}: a câmera não aparece na live (melhor caixa {v['tela']['caixa']}, nota "
                  f"{v['tela']['nota']}): vai a do Câmera.mkv, sem o filtro")
    return out


# --- Drawing -------------------------------------------------------------------------------------------------

def reader(path, start, n, w, h, vf=""):
    """Frames of a recording one at a time (a whole beat in memory would be gigabytes)."""
    p = subprocess.Popen(["nice", "-n", "19", "ffmpeg", "-v", "error", "-ss", f"{start:.3f}", "-i", str(path),
                          "-frames:v", str(n + 2), "-an", "-vf", (vf + "," if vf else "") +
                          f"fps={FPS},scale={w}:{h},format=rgb24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    last = None
    for _ in range(n):
        raw = p.stdout.read(w * h * 3)
        if len(raw) == w * h * 3:
            last = np.frombuffer(raw, np.uint8).reshape(h, w, 3)
        yield last
    p.stdout.close()
    p.wait()


def title_img(lines, size=74):
    """First line Branco with a dark Klein edge, the next ones on Branco plates in Klein (the reels' title)."""
    first, rest = grotesk(size), grotesk(size * 0.8)
    probe = ImageDraw.Draw(Image.new("L", (1, 1)))
    w1 = probe.textlength(lines[0], font=first)
    ws = [probe.textlength(x, font=rest) + 56 for x in lines[1:]]
    edge, pad, gap = max(6, int(size * 0.085)), 30, int(size * 0.18)
    b1 = first.getbbox(lines[0])
    h1 = b1[3] - b1[1]
    boxes = [rest.getbbox(x) for x in lines[1:]]
    plates = [(b[3] - b[1]) + int(size * 0.34) for b in boxes]
    w = int(max([w1, *ws])) + 2 * pad
    h = h1 + sum(p + gap for p in plates) + 2 * pad + 16
    img, sh = Image.new("RGBA", (w, h)), Image.new("RGBA", (w, h))
    ds = ImageDraw.Draw(sh)
    y = pad - b1[1]
    ds.text(((w - w1) / 2 + 5, y + 8), lines[0], font=first, fill=(0, 0, 0, 170), stroke_width=edge,
            stroke_fill=(0, 0, 0, 170))
    yy = pad + h1 + gap
    for p, lw in zip(plates, ws):
        plate(ds, (w - lw) / 2 + 5, yy + 8, lw, p, (0, 0, 0, 150))
        yy += p + gap
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    d = ImageDraw.Draw(img)
    d.text(((w - w1) / 2, y), lines[0], font=first, fill=PAPER, stroke_width=edge, stroke_fill=KLEIN_DARK)
    yy = pad + h1 + gap
    for line, box, p, lw in zip(lines[1:], boxes, plates, ws):
        x0 = (w - lw) / 2
        plate(d, x0, yy, lw, p, PAPER)
        d.text((x0 + 28, yy + (p - (box[3] - box[1])) / 2 - box[1]), line, font=rest, fill=KLEIN)
        yy += p + gap
    return img


def caption_img(text, upto):
    """A caption on the dark Klein plate: the word being said Branco, the said ones Klein claro (as destaque.py's
    since 2026-12-31), the rest not yet."""
    words = text.upper().split()
    f = grotesk(62)
    asc, desc = f.getmetrics()
    gap, px, py, m = 18, 28, 14, 30
    widths = [f.getlength(w) for w in words]
    width, height = sum(widths) + gap * (len(words) - 1) + 2 * px, asc + desc + 2 * py
    img = Image.new("RGBA", (int(width) + 2 * m, int(height) + 2 * m))
    sh = Image.new("RGBA", img.size)
    plate(ImageDraw.Draw(sh), m, m + 6, width, height, (0, 0, 0, 120))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    d = ImageDraw.Draw(img)
    plate(d, m, m, width, height, NOITE + (228,))
    x = m + px
    for i, (wd, ww) in enumerate(zip(words, widths)):
        if i <= upto:
            d.text((x, m + py), wd, font=f, fill=PAPER if i == upto else KLEIN_CLARO)
        x += ww + gap
    return img


def place(canvas, img, cx, cy, scale=1.0, alpha=1.0):
    if scale != 1.0:
        img = img.resize((max(1, int(img.width * scale)), max(1, int(img.height * scale))), Image.LANCZOS)
    if alpha < 1.0:
        a = np.array(img)
        a[..., 3] = (a[..., 3] * alpha).astype(np.uint8)
        img = Image.fromarray(a)
    canvas.alpha_composite(img, (int(cx - img.width / 2), int(cy - img.height / 2)))


def put_caption(canvas, img):
    """A caption right of the camera's box and inside the frame: a long one moved left, then shrunk, never under the
    box or past the edge (12-10's "Olha a Exponjinha com uma excelente ofensiva," ran off the right)."""
    left, right = BOX[0] + BOX[2] + 10, W - 10  # the plate image has a 30 px margin for its shadow
    scale = min(1.0, (right - left) / img.width)
    w = img.width * scale
    cx = min(max(CAP[0], left + w / 2), right - w / 2)
    place(canvas, img, cx, CAP[1], scale)


class CamBox:
    """His camera in the brand's frame: two corners cut at 45°, a thin Branco edge, a soft shadow."""

    def __init__(self):
        x, y, w, h = BOX
        self.mask = Image.new("L", (w, h))
        plate(ImageDraw.Draw(self.mask), 0, 0, w, h, 255, cut=56)
        edge = Image.new("L", (w + 16, h + 16))
        plate(ImageDraw.Draw(edge), 0, 0, w + 16, h + 16, 255, cut=60)
        self.rim = Image.new("RGBA", edge.size, PAPER + (255,))
        self.rim.putalpha(edge)
        shadow = Image.new("RGBA", (w + 80, h + 80))
        plate(ImageDraw.Draw(shadow), 32, 44, w + 16, h + 16, (0, 0, 0, 150), cut=60)
        self.shadow = shadow.filter(ImageFilter.GaussianBlur(14))

    def __call__(self, canvas, cam):
        x, y, _, _ = BOX
        canvas.alpha_composite(self.shadow, (x - 40, y - 40))
        canvas.alpha_composite(self.rim, (x - 8, y - 8))
        pic = Image.fromarray(cam).convert("RGBA")
        pic.putalpha(self.mask)
        canvas.alpha_composite(pic, (x, y))


def word_starts(falas):
    """[(start, end, text, [word starts])]: within a short phrase his speech is even, so words by their letters."""
    out = []
    for a, z, text in falas:
        lens = np.array([len(w) + 1 for w in text.split()], float)
        out.append((a, z, text, list(a + (z - a) * np.concatenate([[0], np.cumsum(lens)[:-1]]) / lens.sum())))
    return out


def frames(roteiro, beats, sync):
    """Every frame of the hook, in order."""
    live = recording(roteiro["data"], "Live")
    game_file, cam_file = recording(roteiro["data"], "Jogo"), recording(roteiro["data"], "Câmera")
    box = CamBox()
    pop = lambda t: min(1.0, max(0.0, t) / 0.12)  # noqa: E731
    clean = None  # the last frame before any title or caption, for the question's freeze
    for b in beats:
        n = b["frames"]
        own = b.get("fonte") == "live"
        j, c, square = sync.get(b["de"], (None, None, None))
        if b["vel"] == 1.0:
            pics = reader(live if own else game_file, b["de"] if own else j, n, W, H)
            if own:
                cams = None
            elif square:  # the camera as it went out, filter and all, from the live itself
                qx, qy, side = square
                cams = reader(live, b["de"], n, BOX[2], BOX[3], vf=f"crop={side}:{side}:{qx}:{qy}")
            else:
                cx, cy, cw, ch = b.get("recorte", CAM_CROP)
                cams = reader(cam_file, c, n, BOX[2], BOX[3], vf=f"crop=iw*{cw}/854:ih*{ch}/480:iw*{cx}/854:ih*{cy}/480")
            title = title_img(b["titulo"]) if b.get("titulo") else None
            tx, ty = TITLE_AT[b.get("titulo_lugar", "topo")]
            groups = word_starts(b["falas"])
            for i in range(n):
                t = b["de"] + i / FPS
                canvas = Image.fromarray(next(pics)).convert("RGBA")
                if cams:
                    box(canvas, next(cams))
                clean = canvas.copy()
                if title:
                    place(canvas, title, tx, ty, 0.85 + 0.15 * pop(i / FPS), pop(i / FPS))
                g = next((g for g in groups if g[0] - 0.05 <= t < g[1] + 0.35), None)
                if g:
                    upto = max([k for k, w0 in enumerate(g[3]) if w0 <= t + 0.05] or [0])
                    put_caption(canvas, caption_img(g[2], upto))
                yield np.asarray(canvas.convert("RGB"))
        else:
            src = list(reader(live if own else game_file, b["de"] if own else j,
                              int(round((b["ate"] - b["de"]) * FPS)) + 2, W, H))
            hit = (b["contato"] - b["de"]) / b["vel"] if b.get("contato") else None
            before = title_img(b["titulo"]) if b.get("titulo") else None
            after = title_img(b["titulo_depois"], size=96) if b.get("titulo_depois") else None
            zx, zy = b.get("foco", (W / 2, H / 2))
            for i in range(n):
                ot = i / FPS
                k = ot * b["vel"] * FPS
                k0 = min(int(k), len(src) - 1)
                k1 = min(k0 + 1, len(src) - 1)
                fr = k - int(k)
                img = src[k0].astype(np.float32) * (1 - fr) + src[k1].astype(np.float32) * fr
                hard = 0.12 * min(1.0, (ot - hit) / 0.15) if hit is not None and ot > hit else 0.0
                z = 1.0 + 0.18 * (ot / (n / FPS)) + hard
                w2, h2 = W / z, H / z
                x0 = min(max(zx - w2 / 2, 0), W - w2)
                y0 = min(max(zy - h2 / 2, 0), H - h2)
                im = Image.fromarray(img.astype(np.uint8))
                canvas = im.crop((int(x0), int(y0), int(x0 + w2), int(y0 + h2))).resize((W, H), Image.BICUBIC)
                canvas = canvas.convert("RGBA")
                clean = canvas.copy()
                if hit is not None and ot >= hit:
                    flash = max(0.0, 1 - (ot - hit) / 0.18)
                    if flash > 0:
                        canvas = Image.blend(canvas, Image.new("RGBA", (W, H), (255, 255, 255, 255)), flash * 0.8)
                    if after:
                        place(canvas, after, W / 2, 900, 1.25 - 0.25 * pop(ot - hit))
                    elif before:
                        place(canvas, before, W / 2, 900)
                elif before:
                    place(canvas, before, W / 2, 900, 0.85 + 0.15 * pop(ot), pop(ot))
                yield np.asarray(canvas.convert("RGB"))
    # The open question over the last picture as it was, without its title or caption (the prototype's kept the last
    # caption, dimmed, under it)
    big = title_img(roteiro["gancho"]["pergunta"], size=110)
    for i in range(int(round(FREEZE * FPS))):
        ot = i / FPS
        dark = Image.blend(clean, Image.new("RGBA", (W, H), NOITE + (255,)), min(0.55, ot / 0.25 * 0.55))
        place(dark, big, W / 2, H / 2, 0.8 + 0.2 * pop(ot) + 0.02 * ot, pop(ot))
        yield np.asarray(dark.convert("RGB"))


def sound(roteiro, beats, out):
    """The live's sound of each beat, the slowed ones at half speed, silence under the question, the effects; levelled
    to -14 LUFS as a whole."""
    live = recording(roteiro["data"], "Live")
    args, graph = [], []
    lens = [b["frames"] / FPS for b in beats]
    for k, (b, n) in enumerate(zip(beats, lens)):
        args += ["-ss", f"{b['de']:.3f}", "-t", f"{b['ate'] - b['de'] + 0.1:.3f}", "-i", str(live)]
        tempo = f",atempo={b['vel']}" if b["vel"] != 1.0 else ""
        graph.append(f"[{k}:a:0]asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo{tempo},"
                     f"apad,atrim=duration={n:.4f},afade=t=in:d=0.03,afade=t=out:st={n - 0.03:.4f}:d=0.03[a{k}]")
    hold = int(round(FREEZE * FPS)) / FPS
    graph.append(f"anullsrc=r=48000:cl=stereo,atrim=duration={hold:.4f}[sil]")
    graph.append("".join(f"[a{k}]" for k in range(len(beats))) + f"[sil]concat=n={len(beats) + 1}:v=0:a=1,{LEVEL},"
                 "aresample=48000[voz]")
    effects, at = [], 0.0
    for b, n in zip(beats, lens):
        if b["vel"] != 1.0:
            effects.append((SFX / "zhhh.mp3", max(0.0, at - 0.25), 0.7))
            if b.get("contato"):
                effects.append((SFX / "impact-boom.mp3", at + (b["contato"] - b["de"]) / b["vel"], 1.0))
        at += n
    effects.append((SFX / "riser.mp3", max(0.0, at - 0.4), 0.6))
    mix = ["[voz]"]
    for j, (f, when, vol) in enumerate(effects):
        args += ["-i", str(f)]
        ms = int(when * 1000)
        graph.append(f"[{len(beats) + j}:a]aresample=48000,aformat=channel_layouts=stereo,volume={vol},"
                     f"adelay={ms}|{ms}[fx{j}]")
        mix.append(f"[fx{j}]")
    graph.append("".join(mix) + f"amix=inputs={len(mix)}:normalize=0:duration=first,alimiter=limit=0.89:level=false,"
                 f"atrim=duration={at + hold:.4f}[out]")
    subprocess.run(["nice", "-n", "19", "ffmpeg", "-v", "error", "-y", *args, "-filter_complex", ";".join(graph),
                    "-map", "[out]", "-c:a", "pcm_s16le", str(out)], check=True)


def render(roteiro, out=None):
    """The hook as an mp4 (1080p60, x264 at CRF 15, so the video's own encode is the only real loss)."""
    beats = batidas(roteiro)
    out = out or arquivo(roteiro)
    sync = sincronia(roteiro, beats)
    wav = out.with_suffix(".wav")
    sound(roteiro, beats, wav)
    temp = out.with_name(out.stem + " (renderizando).mp4")
    p = subprocess.Popen(["nice", "-n", "19", "ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", str(wav), "-c:v", "libx264", "-preset",
                          "medium", "-crf", "15", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-shortest",
                          str(temp)], stdin=subprocess.PIPE)
    for f in frames(roteiro, beats, sync):
        p.stdin.write(f.tobytes())
    p.stdin.close()
    if p.wait():
        sys.exit("gancho: o ffmpeg falhou")
    temp.replace(out)
    wav.unlink(missing_ok=True)
    return out
