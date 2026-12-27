"""Arte e artista (2026-12-12, the Aula): his explanation with his Professor face big, as the pizza reel's camera
(Luan, 2026-12-14: "igual o da pizza", the crop, "manter o filtro do professor"), the board in its place now and then
with his voice going on, and the reformed Aula rendered over "vale para as pessoas…" (the live's room was still the
old one). Every picture is in partes (Lives\\2026-12-12\\Shorts\\Partes\\arte-e-artista), 1080×1920 at 60 fps, each with
a .json of its frames' live seconds:
- rosto-<k>.mp4: Live.mp4's Professor camera (the filter's costume is only there, not in Câmera.mkv) cut out with
  MediaPipe's selfie mask onto the channel's Klein, 1080×1020 at y 450 as the pizza reel's camera;
- lousa-<k>.mp4: the board as the live showed it (his chalk: ARTE | ARTISTA, the tick, the circles);
- demo.mp4: the current aula.html in portrait with that live's class seated, a scripted camera.
Made by the scratchpad's fontes.py and the demo capture (ferramentas/), not by destaque.py."""
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

if str(Path(__file__).resolve().parent.parent) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_arte", "2026-12-03-comum.py")
P = C.P
W, H = 1080, 1920

# live seconds → which picture (in order; the first window holding the second wins, else the face of its stretch)
PLANOS = [
    (16609.6, 16611.7, "lousa-1"),   # "você pode achar": the tick under ARTE
    (16643.9, 16651.0, "demo"),      # "vale para as pessoas com as quais você se relaciona": the class
    (16715.1, 16720.0, "lousa-2"),   # "fulano faz essa micro coisinha": the circle and the small one
]
ROSTOS = [(16601.6, 16615.9, "rosto-1"), (16660.7, 16674.0, "rosto-2"), (16719.3, 16723.0, "rosto-3")]
FLASHES = [16613.7, 16720.05]  # "babaca", "Não, não é assim"


class Video:
    """A 1080×1920 video read forwards, frame by frame, by live second."""

    def __init__(self, path):
        self.path = path
        self.ts = np.array(json.loads(Path(f"{path}.json").read_text()))
        self.p, self.n, self.f = None, -1, None

    def at(self, live):
        if self.p is None:
            self.p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(self.path), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                                      stdout=subprocess.PIPE)
        k = int(min(len(self.ts) - 1, max(0, np.searchsorted(self.ts, live - 1e-4))))
        while self.n < k:
            buf = self.p.stdout.read(W * H * 3)
            if len(buf) < W * H * 3:
                break
            self.f = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
            self.n += 1
        return self.f


S = {}


def setup(ctx):
    C.setup(ctx)
    S["clock"] = ctx.clock
    S["v"] = {n: Video(ctx.partes / f"{n}.mp4") for *_, n in PLANOS + ROSTOS if (ctx.partes / f"{n}.mp4.json").exists()}


def _live(o):
    st, spans = S["clock"].starts, S["clock"].spans
    k = max(i for i in range(len(st) - 1) if st[i] <= o + 1e-6)
    return k, spans[k][0] + (o - st[k])


def _qual(live):
    for a, z, n in PLANOS + ROSTOS:
        if a <= live < z and n in S["v"]:
            return n
    return None


def antes(f, o, ctx):
    k, live = _live(o)
    n = _qual(live)
    g = S["v"][n].at(live) if n else None
    if g is None:
        return f
    if n == "rosto-3" and live > 16720.0:  # "Não, não é assim": a push in on him
        z = 1 + 0.12 * P.ease_out(min(1, (live - 16720.0) / 0.5))
        from PIL import Image
        cw, ch = round(W / z), round(H / z)
        x0, y0 = (W - cw) // 2, round((960 - 0.5 * ch) + (1 - 1 / z) * -150)
        g = np.asarray(Image.fromarray(g[y0:y0 + ch, x0:x0 + cw]).resize((W, H), Image.BILINEAR))
    f[:] = g
    return f


def depois(f, o, ctx):
    _, live = _live(o)
    for t in FLASHES:
        x = live - t
        if 0 <= x < 0.3:
            a = 0.55 * (1 - x / 0.3)
            f[:] = (f * (1 - a) + 255 * a).astype(np.uint8)
    return f


def sons(ctx):
    out = []
    for a, _, n in PLANOS:  # each cut to the board or the room
        out.append((ctx.clock.out(a + 0.1 if n != "demo" else 16644.2) - 0.12, P.whoosh(0.3), -18))
    for t in FLASHES:
        out.append((ctx.clock.out(t), "impact-boom", -16))
    return out
