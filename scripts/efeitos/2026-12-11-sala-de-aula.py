"""The Aula's detention (2026-12-11), as a story across two lives: on 12-10 jpmartins_1 told the professor to shut up
("cala boca professor"), Luan promised detention on the spot and neilahm asked for "castigo virado pra parede"; on
12-11 it was there, and Luan sent leila_m_30 to copy lines on the board and neilahm to the corner, nose to the wall.

Luan, 2026-12-13: his audio as the narration and the improved Aula rendered over it with everyone's real character.
The roteiro's source is one file made of both lives' stretches (Partes/sala-de-aula/fonte: 12-10 735-790 s, then
12-11 5055-5125 s, all four tracks), so destaque.py does the edges, the captions and the sound; this module draws
every picture:
- 12-10 (stretches 0-2): the live itself, his Professor face over the old room's class (d10-<n>.mp4, cut from the
  12-10 Live.mp4 at the stretch's own seconds), with the chat lines he reads as their authors' cards.
- 12-11 (stretches 3-7): `demo.mp4`, the current aula.html (portrait copy, the class of that live, their characters
  by login) with the detentions and chat lines at the live's own seconds, page time = live time, a scripted camera;
  `demo.mp4.json` holds each frame's live second.
"""
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

if str(Path(__file__).resolve().parent.parent) not in sys.path:  # run on its own (--capa)
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_sala", "2026-12-03-comum.py")
P, S = C.P, C.S
SR = 48000
W, H = 1080, 1920
DIA = 5000.0  # 12-11 live second = the source's second + DIA (its 55 s mark is 12-11's 5055)
CARD_Y = 1060  # the 12-10 cards and the hook's title: on the empty board, inside the safe area
LEILA, NENA = 5084.3, 5104.6  # the detentions, 12-11 live seconds (as demo.py sends them)


class Leitor:
    """A video read frame by frame, forwards only."""

    def __init__(self, path):
        self.p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(path), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                                  stdout=subprocess.PIPE)
        self.n, self.f = -1, None

    def frame(self, k):
        while self.n < k:
            buf = self.p.stdout.read(W * H * 3)
            if len(buf) < W * H * 3:
                break
            self.f = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
            self.n += 1
        return self.f


def setup(ctx):
    C.setup(ctx)
    clock = ctx.clock
    S["starts"], S["spans"] = clock.starts, clock.spans
    S["d10"] = [Leitor(ctx.partes / f"d10-{k}.mp4") for k in (1, 2, 3)]
    S["demo"] = Leitor(ctx.partes / "demo.mp4")
    S["demo_t"] = json.loads((ctx.partes / "demo.mp4.json").read_text())
    S["titulo"] = ctx.title_sprite(["Mandaram o professor", "calar a boca"], 92)
    S["jp"] = C.chat_card("jpmartins_1", "cala boca professor", width=820)
    S["nena"] = C.chat_card("neilahm", "castigo virado pra parede kkkkk", width=860)
    S["dia"] = P.label_plate("No dia seguinte", 88)


def _k(o):
    st = S["starts"]
    return max(i for i in range(len(st) - 1) if st[i] <= o + 1e-6)


def antes(f, o, ctx):
    k = _k(o)
    if k < 3:
        g = S["d10"][k].frame(int(round((o - S["starts"][k]) * ctx.FPS)))
        if g is not None:
            f[:] = g
        return f
    a, _ = S["spans"][k]
    live = a + (o - S["starts"][k]) + DIA
    ts = S["demo_t"]
    i = int(np.searchsorted(ts, live - 1e-4))
    i = min(i, len(ts) - 1)
    g = S["demo"].frame(i)
    if g is not None:
        f[:] = g
    return f


def depois(f, o, ctx):
    st = S["starts"]
    # the hook: the title over the first words, then jpmartins_1's line as he reads it ("cala a boca, professor")
    if o < 2.6:
        x = o
        P.blit(f, S["titulo"], W / 2, CARD_Y - 24 * (1 - P.ease_out(x / 0.2)), 0.9 + 0.1 * P.back(x / 0.2),
               min(1, x / 0.08) * (1 - max(0.0, (o - 2.45) / 0.15)))
    C.card_in(f, S["jp"], W / 2, CARD_Y, o, 2.62, st[2] - 0.05)
    # neilahm's own idea, as he reads it out
    C.card_in(f, S["nena"], W / 2, CARD_Y, o, st[2] + 0.02, st[3] - 0.05)
    # the next day
    t3 = st[3]
    if t3 - 0.01 <= o < t3 + 1.9:
        x = o - t3
        a = min(1, x / 0.1) * (1 - max(0.0, (x - 1.65) / 0.25))
        P.blit(f, S["dia"], W / 2, 480 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.22), a)
    # the end: neilahm in the corner she asked for, her line again
    fim = st[-1]
    t_parede = ctx.clock.out(117.85)
    C.card_in(f, S["nena"], W / 2, 1150, o, t_parede, fim + 1)
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def trombone():
    """aula.html's sad trombone (tromboneTriste): three notes down and a long wobbling one, each through a plunger
    mute's "wah" (a lowpass opening and closing)."""
    notas = [(311, 0.42), (294, 0.42), (277, 0.42), (262, 1.3)]
    out = np.zeros(int(2.8 * SR), np.float32)
    at = 0.0
    for f0, d in notas:
        t = np.arange(int(d * SR)) / SR
        f = np.full(len(t), float(f0))
        if d > 1:
            f = f0 * (0.94 ** (t / d)) + 7 * np.sin(2 * np.pi * 5.5 * np.maximum(0, t - 0.25)) * (t > 0.25)
        ph = 2 * np.pi * np.cumsum(f) / SR
        saw = sum(np.sin(h * ph) / h for h in range(1, 14))
        cutoff = np.where(t < 0.12, 350 * (1700 / 350) ** (t / 0.12), 1700 * (500 / 1700) ** ((t - 0.12) / max(0.01, d * 0.9 - 0.12)))
        y = _lowpass_var(saw.astype(np.float32), np.clip(cutoff, 200, 4000))
        env = np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.06)
        P.place_in(out, (y * env).astype(np.float32), at)
        at += d
    return P.peak1(out)


def _lowpass_var(x, fc):
    """A one-pole lowpass with a moving cutoff (twice, for a steeper mute)."""
    y = np.zeros_like(x)
    for _ in range(2):
        a = np.exp(-2 * np.pi * fc / SR)
        prev = 0.0
        out = np.empty_like(x)
        for i in range(len(x)):
            prev = (1 - a[i]) * x[i] + a[i] * prev
            out[i] = prev
        x = out
    return x


def sino(d=1.6):
    """The school bell, short: a clapper on a metal dome, ~22 strikes a second."""
    t = np.arange(int(d * SR)) / SR
    dome = sum(a * np.sin(2 * np.pi * f0 * t) for f0, a in ((1180, 1.0), (2950, 0.5), (4100, 0.3)))
    batida = (np.sin(2 * np.pi * 22 * t) > 0.6).astype(np.float32)
    env = np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.3)
    return P.peak1((dome * (0.35 + 0.65 * P.band(batida, None, 400)) * env).astype(np.float32))


def sons(ctx):
    st = ctx.clock.starts
    out = [
        (0.0, P.whoosh(0.35), -16),
        (0.12, "pop", -10),  # the title slams in
        (2.62, P.ping(), -14),  # jpmartins_1's line
        (st[2] + 0.02, P.ping(), -14),  # neilahm's
        (st[3] - 0.18, P.whoosh(0.4), -14),  # the next day
        (st[3] + 0.05, sino(), -22),
        (ctx.clock.out(LEILA - DIA), trombone(), -15),
        (ctx.clock.out(NENA - DIA), trombone(), -15),
        (ctx.clock.out(117.85), P.ping(), -15),
    ]
    return out


# ---------------------------------------------------------------------------------------------------- the cover


# the 12-10 Live.mp4 was cleaned up (faxina) after the reel: its stretch lives on in the roteiro's source (12-10's
# 735-790 s at its 0-55 s)
LIVE_10 = ("Lives", "2026-12-11", "Shorts", "Partes", "sala-de-aula", "fonte", "2026-12-11 00-00-00 Live.mp4")
ROSTO = (742.3 - 735, (0, 430, 800, 640))  # 12-10's 742.3 s and where his Professor camera sits in the Aula (x y w h)
MEDIAPIPE = Path.home() / ".cache/muanlartins/venv-mediapipe/bin/python"


def capa():
    """capa.py's cover with his Professor face from the 12-10 live (the costume is the camera filter's, so not in
    Câmera.mkv; the Aula had him cut out over the room, so no Klein to key: MediaPipe's selfie mask puts him on Klein
    first). Run after destaque.py, which writes a plain frame there (the roteiro's "capa" is a number):
        scripts/.venv/bin/python scripts/efeitos/2026-12-11-sala-de-aula.py --capa"""
    import tempfile
    from io import BytesIO
    from PIL import Image, ImageFilter
    import capa as K
    from windows import VIDEOS
    live = VIDEOS.joinpath(*LIVE_10)
    t, (x, y, w, h) = ROSTO

    def frame(crop=None):
        vf = ["-vf", f"crop={crop[2]}:{crop[3]}:{crop[0]}:{crop[1]}"] if crop else []
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(live), "-frames:v", "1", *vf,
                              "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
        return Image.open(BytesIO(raw)).convert("RGB")

    face = frame((x, y, w, h))
    with tempfile.TemporaryDirectory() as tmp:
        face.save(f"{tmp}/rosto.png")
        subprocess.run([str(MEDIAPIPE), "-c", "import sys, numpy as np, mediapipe as mp\nfrom PIL import Image\n"
                        "im = np.asarray(Image.open(sys.argv[1]).convert('RGB'))\n"
                        "with mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=0) as s:\n"
                        "    np.save(sys.argv[2], s.process(im).segmentation_mask.astype(np.float32))",
                        f"{tmp}/rosto.png", f"{tmp}/mascara.npy"], check=True, capture_output=True)
        mask = np.load(f"{tmp}/mascara.npy")
    alpha = Image.fromarray((np.clip((mask - 0.35) / 0.3, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
    face = Image.composite(face, Image.new("RGB", face.size, (0, 47, 167)), alpha)
    room = frame()
    K.grab = lambda path, second, crop=None: face if crop else room  # the face for "conversa", the room behind
    roteiro = json.loads((Path(__file__).resolve().parents[1] / "roteiros" / "2026-12-11-sala-de-aula.json").read_text())
    roteiro["capa"] = {"quadro": 0, "origem": "conversa", "fundo": "live", "texto": "MANDARAM O PROFESSOR|CALAR A BOCA",
                       "etiqueta": "DA LIVE · 10 E 11/12"}
    K.compose(roteiro)


if __name__ == "__main__":
    if "--capa" in sys.argv:
        capa()
