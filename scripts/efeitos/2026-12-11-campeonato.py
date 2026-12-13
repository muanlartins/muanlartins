"""Campeonato dos viewers (2026-12-11): destaque.py's "extra" for the reel of the viewers' 2v2 tournament (Luan's picks
17, 18 and 19, "cortes legais demonstrando o campeonato como um todo"), in its order:
- the draw (the Sorteio scene's roulette, "vamos ver esse sorteio aí") under the title CAMPEONATO DOS VIEWERS;
- semifinal 1: srsu_'s sidewall double tap ("Senhor Su, um double tap perfeitamente encaixado! Nossa senhora!");
- the final: "Senhoras e senhores, é campeão!" over the Campeão screen as the Campeonato scene draws it now (the live's
  froze on an empty confetti screen that day), then "é campeão, cai confete!" over Time srsu_'s characters celebrating
  on its 3D stage;
- "Campeão foi o time Senhor Su, terceiro lugar foi o time Duolingo" over the Pódio (released that evening, after the
  live): the 2º and the 1º, then a pan to the 3º as he names it;
(Luan's review, 12-13, took out the second semifinal's overtime, "Time Exp0nja segue para a final" and the 3rd place's
replay: they didn't read without the bracket.)
- duoiinggoo's chat line "time luan rebaixado" as he reads it, and REBAIXADO PRA SÉRIE B coming in on "Série B" as
  two plates (no rubber stamp: Luan dislikes it, 12-13).

The two screens are the real pages (prod's campeonato.html with its ?demo=podio tournament swapped for the kept draw of
the day, the bolão left out: it didn't exist yet), filmed frame by frame on a virtual clock in headless Chromium
(swiftshader), full 1920×1080 at 30 fps: Partes/campeonato/demo-campeao.mp4, demo-campeao-palco.mp4 and demo-podio.mp4 (the capture script is
described in the report; the films are inputs here). The draw's top half is the Sorteio scene's camera box from Live.mp4
(no Câmera.mkv before 16:08).
"""
import importlib.util
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_campeonato", "2026-12-03-comum.py")
P, S = C.P, C.S

SORTEIO, PRE, SEMI1, CAMPEAO, CAMPEAO2, PODIO, SERIE_B = range(7)
OURO, VERMELHO = (255, 201, 60), (214, 32, 40)

# the films' seconds at their stretch's start (the Campeão screen's "CAMPEÕES" slam lands on "é campeão")
CAMPEAO_DE = 0.4  # the ball bursting into "Fim da série · Time srsu_ · campeão 2-0", then the CAMPEÕES slam
PALCO_DE = 0.5  # demo-campeao-palco.mp4 (the same screen from 5.8 s on): the team on its 3D stage
PODIO_DE = 2.6  # the 2º landing as he starts, the 1º rising on "time Senhor Su"
# the Pódio's pan: the 2º and the 1º, then on to the 3º from "terceiro"
PAN_1, PAN_3 = 140, 840
TERCEIRO_DITO = 12232.68
TIME_LUAN, SERIE = 12271.03, 12272.64
SORTEIO_BOX = (152, 64, 463, 360)  # the Sorteio scene's camera box (64, 64, 640, 360), his head's columns, 1080:840

ETAPAS = {PRE: "SEMIFINAL", SEMI1: "SEMIFINAL", CAMPEAO: "FINAL", CAMPEAO2: "FINAL", PODIO: "PÓDIO"}


# the camera's hole of the page (its bottom left, x 30-530, y 760-1045) covered with the page's right side, mirrored,
# feathered: the reel's camera is on top already, and a black box under it read as broken
HOLE = ("[0:v]split[a][b];[b]crop=560:400:1360:680,hflip,format=rgba,"
        "geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*min(1,min(min(X,Y),min(559-X,399-Y))/40)'[p];"
        "[a][p]overlay=0:680,format=rgb24")


def _film(name, src, a, d, crop=None, pan=None, hole=False):
    """A 60 fps piece of a demo film, 1080×1080 (or of Live.mp4 for the draw's camera, 1080×840), written once.
    `crop` (x, y, w, h) scaled to the width and mirrored out to the square at its top and bottom; `pan` (x from, x to,
    film second from, to) a 1080 square sliding with an ease."""
    ctx = S["ctx"]
    out = ctx.partes / f"{name}.mp4"
    if out.exists():
        return out
    pre = HOLE + "[h];[h]" if hole else "[0:v]"
    if pan:
        x0, x1, t0, t1 = pan
        k = f"clip((t-{t0})/{t1 - t0},0,1)"
        e = f"({k})*({k})*(3-2*({k}))"
        vf = f"{pre}crop=1080:1080:'{x0}+{x1 - x0}*{e}':0,fps=60"
    elif name == "sorteio-camera":
        x, y, w, h = crop
        vf = f"{pre}crop={w}:{h}:{x}:{y},scale=1080:840:flags=lanczos,fps=60"
    else:
        x, y, w, h = crop
        sh = int(round(h * 1080 / w)) // 2 * 2
        top = (1080 - sh) // 2
        vf = (f"{pre}crop={w}:{h}:{x}:{y},scale=1080:{sh}:flags=lanczos,pad=1080:1080:0:{top},"
              f"fillborders=top={top}:bottom={1080 - sh - top}:mode=mirror,fps=60")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{d:.3f}", "-i", str(src),
                    "-filter_complex", vf + "[v]", "-map", "[v]", "-an", "-c:v", "libx264", "-crf", "14", "-preset",
                    "fast", "-pix_fmt", "yuv420p", str(out)], check=True)
    return out


def _sem_buraco(src):
    """The Pódio film with the page's camera hole (bottom left) filled with the background: each row's median over a
    narrow strip right of it (confetti gone), so the pan can start on the 2º. A mirrored patch, as the Campeão's,
    would bring the destaques row in mirror writing."""
    out = src.with_name(src.stem + "-limpo.mp4")
    if out.exists():
        return out
    w, h = 1920, 1080
    x1, y0, s0, s1 = 562, 668, 562, 588
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(src), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                           stdout=subprocess.PIPE)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}",
                            "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-pix_fmt",
                            "yuv420p", str(out)], stdin=subprocess.PIPE)
    ramp = np.clip((np.arange(x1) - (x1 - 24)) / 24, 0, 1)[None, :, None]  # blends into the page at the right edge
    while True:
        raw = dec.stdout.read(w * h * 3)
        if len(raw) < w * h * 3:
            break
        f = np.frombuffer(raw, np.uint8).reshape(h, w, 3).copy()
        col = np.median(f[y0:, s0:s1].astype(np.float32), axis=1)[:, None, :]
        f[y0:, :x1] = (col * (1 - ramp) + f[y0:, :x1] * ramp).astype(np.uint8)
        enc.stdin.write(f.tobytes())
    enc.stdin.close()
    enc.wait()
    dec.wait()
    return out


class Reader:
    def __init__(self, path, w, h):
        self.path, self.w, self.h, self.proc, self.k, self.last = path, w, h, None, None, None

    def frame(self, k):
        if self.proc is None or k < self.k or k > self.k + 30:
            if self.proc:
                self.proc.kill()
            self.proc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{k / 60:.4f}", "-i", str(self.path), "-f",
                                          "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
            self.k = k
        n = self.w * self.h * 3
        while self.k <= k:
            raw = self.proc.stdout.read(n)
            if len(raw) < n:
                break
            self.last = np.frombuffer(raw, np.uint8).reshape(self.h, self.w, 3).copy()
            self.k += 1
        return self.last.copy()


def _tag(text):
    """The tournament's stage on a small Noite plate with a Klein edge (the lower thirds' look)."""
    ctx = S["ctx"]
    font = ctx.grotesk(40)
    tw = P.text_w(font, text)
    im, d = P.pil_rgba(tw + 70, 72)
    ctx.plate(d, 0, 0, tw + 70, 72, ctx.cores["noite"] + (235,))
    d.rectangle((0, 0, 10, 72 - 22), fill=ctx.cores["klein_claro"] + (255,))
    d.text((38, 36), text, font=font, fill=ctx.cores["branco"] + (255,), anchor="lm")
    return np.array(P.shadowed(im))


def _faixa(text, size, fill, ink, accent=None):
    """A line on the brand's plate cut at 45° (Noite or Branco), upright, optionally a red accent bar on its left."""
    ctx = S["ctx"]
    font = ctx.grotesk(size)
    tw = P.text_w(font, text)
    h = int(size * 1.45)
    w = tw + int(size * 0.9) + (16 if accent else 0)
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, fill + (255,))
    x0 = int(size * 0.45)
    if accent:
        d.rectangle((0, int(h * 0.28), 14, h - 1), fill=accent + (255,))
        x0 += 16
    d.text((x0, h / 2), text, font=font, fill=ink + (255,), anchor="lm")
    return np.array(P.shadowed(im))


def _entra(f, spr, cx, cy, o, t0, lado):
    """Slides in from a side (lado -1 left, +1 right) with a small pop, then holds."""
    x = o - t0
    if x < 0:
        return
    k = P.ease_out(min(1.0, x / 0.22))
    pop = 1.0 + 0.08 * math.sin(math.pi * min(1.0, x / 0.3))
    P.blit(f, spr, cx + lado * 140 * (1 - k), cy, pop, min(1.0, x / 0.1))


def setup(ctx):
    C.setup(ctx)
    ctx.partes.mkdir(parents=True, exist_ok=True)
    st = ctx.clock.starts
    S["st"] = st
    S["fim"] = [s + (b - a) for s, (a, b) in zip(st, ctx.clock.spans)]
    live = ctx.VIDEOS / "Lives" / "2026-12-11" / "14-30-02 Live.mp4"
    tr = ctx.roteiro["trechos"]
    x, y, w, h = SORTEIO_BOX
    S["cam0"] = Reader(_film("sorteio-camera", live, tr[SORTEIO]["de"], tr[SORTEIO]["ate"] - tr[SORTEIO]["de"] + 0.3,
                             crop=(x, y, w, h)), 1080, 840)
    d5 = tr[CAMPEAO]["ate"] - tr[CAMPEAO]["de"] + 0.3
    S["camp"] = Reader(_film("campeao-1080", ctx.partes / "demo-campeao.mp4", CAMPEAO_DE, d5, crop=(375, 0, 1170, 1080), hole=True), 1080, 1080)
    d6 = tr[CAMPEAO2]["ate"] - tr[CAMPEAO2]["de"] + 0.3
    S["palco"] = Reader(_film("campeao-palco-1080", ctx.partes / "demo-campeao-palco.mp4", PALCO_DE, d6,
                              crop=(375, 0, 1170, 1080), hole=True), 1080, 1080)
    d7 = tr[PODIO]["ate"] - tr[PODIO]["de"] + 0.3
    pan_at = PODIO_DE + (TERCEIRO_DITO - tr[PODIO]["de"]) - 0.15
    S["podio"] = Reader(_film("podio-1080", _sem_buraco(ctx.partes / "demo-podio.mp4"), PODIO_DE, d7,
                              pan=(PAN_1, PAN_3, pan_at - PODIO_DE, pan_at - PODIO_DE + 0.9)), 1080, 1080)
    S["tags"] = {k: _tag(v) for k, v in ETAPAS.items()}
    S["chat"] = C.chat_card("duoiinggoo", "time luan rebaixado", width=860)
    S["serieb"] = (_faixa("REBAIXADO", 104, ctx.cores["noite"], ctx.cores["branco"], VERMELHO),
                   _faixa("PRA SÉRIE B", 84, ctx.cores["branco"], ctx.cores["klein"]))
    S["t_luan"] = ctx.clock.out(TIME_LUAN, SERIE_B)
    S["t_serie"] = ctx.clock.out(SERIE, SERIE_B)


def _in(o, k):
    return S["st"][k] <= o < S["fim"][k]


def antes(f, o, ctx):
    st = S["st"]
    g0 = ctx.CAM_H
    if _in(o, SORTEIO):
        f[:g0] = S["cam0"].frame(int(round((o - st[SORTEIO]) * 60)))
    if _in(o, CAMPEAO):
        x = o - st[CAMPEAO]
        f[g0:g0 + 1080] = S["camp"].frame(int(round(x * 60)))
        if x < 0.3:
            P.flash(f[g0:], 0.7 * math.exp(-x / 0.08))
    if _in(o, CAMPEAO2):
        f[g0:g0 + 1080] = S["palco"].frame(int(round((o - st[CAMPEAO2]) * 60)))
    if _in(o, PODIO):
        x = o - st[PODIO]
        f[g0:g0 + 1080] = S["podio"].frame(int(round(x * 60)))
        if x < 0.3:
            P.flash(f[g0:], 0.6 * math.exp(-x / 0.08))
    return f


def depois(f, o, ctx):
    W = ctx.W
    for k, spr in S["tags"].items():
        if _in(o, k):
            first = k == 0 or ETAPAS.get(k - 1) != ETAPAS[k]
            x = o - (S["st"][k] if first else S["st"][k - 1])
            a = min(1.0, x / 0.12)
            P.blit(f, spr, 40 + spr.shape[1] / 2 - 30 * (1 - P.ease_out(min(1.0, x / 0.25))), ctx.CAM_H - 100, 1.0, a)
    if _in(o, SERIE_B):
        C.card_in(f, S["chat"], W / 2, ctx.CAM_H + 330, o, S["t_luan"] - 0.15, S["fim"][SERIE_B] + 1)
        if o >= S["t_serie"]:
            a, b = S["serieb"]
            _entra(f, a, W / 2, ctx.CAM_H + 660, o, S["t_serie"], -1)
            _entra(f, b, W / 2, ctx.CAM_H + 660 + a.shape[0] / 2 + b.shape[0] / 2 + 10, o, S["t_serie"] + 0.12, 1)
    return f


def _mp3(path, d=None):
    sr = S["ctx"].SR
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), *(["-t", str(d)] if d else []), "-ac", "1", "-ar",
                          str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    n = len(x)
    fade = np.ones(n, np.float32)
    k = min(n, int(0.4 * sr))
    fade[-k:] = np.linspace(1, 0, k)
    return x * fade


def sons(ctx):
    st = S["st"]
    sons = ctx.ROOT / "public" / "stream" / "sons" / "campeonato"
    out = [
        (st[CAMPEAO], _mp3(sons / "torcida-campeao.mp3", S["fim"][CAMPEAO2] - st[CAMPEAO] + 0.2), -15),
        (st[CAMPEAO], P.slash(), -14),
        (st[PODIO], P.fanfare(), -17),
        (st[PODIO] + (TERCEIRO_DITO - ctx.roteiro["trechos"][PODIO]["de"]) - 0.15, P.whoosh(0.5), -16),
        (S["t_luan"] - 0.15, P.ping(), -16),
        (S["t_serie"], P.buzzer(), -16),
    ]
    return out
