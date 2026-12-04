"""Natal na live (2026-12-01): the first live of December, the overlays dressed for Christmas, and three of Luan's
picks (#24, #3, #26: "um em palhaçadas ou espírito natalino").

- **O gorro do Octane** (hook, 11694.1-11698.4, Conversa): "Se ele der um flip, o que que acontece? Ah, ele flipa com
  o gorrinho e tudo": the camera filter's gold Octane with a Santa hat on his head, flipping. NATAL / NA LIVE slams
  in on the lower half with a Santa hat dropping onto it, then shrinks into the header of a toy's instructions,
  GORRO DE NATAL · MODO DE USAR: 1 FLIP, 2 DEMOLIÇÃO, 3 GORRO NA CABEÇA, each row ticked as it happens.
- (11701.6-11714.3) three demolitions: each a boom, a warm flash and a shake (a punch-in on the second, "na
  demolição"), the hat flying up trailing glitter and landing on his head with a bell and a burst of stars; "que
  bonitinho!": hearts float up from the hat.
- **O sorteio** (1550.5-1564.4, Sorteio): the roulette of fans with hats in the snow, Kaká to time 1, Exponja to
  time 2, sparkles where each lands; "ficou equilibrado, né?": the panel slides up and a balance rises under it,
  TIME 1 (GC 2 + Bronze 1) against TIME 2 (Campeão 1 + Platina 2), wobbling and settling; "o maior rank", "com o
  menor", "os dois no meio" light their emblems in turn.
- **Créditos natalinos** (13692.7-13699.3, Fim): a CRÉDITOS NATALINOS ribbon, an advent calendar's page on "1º de
  dezembro", the stand of everyone who watched (hats on all) filling in and pushed into on "torcida cheia!", a
  crowd and confetti; then the frame held under FELIZ NATAL (the last stretch, "som": "mudo").

All through: snow falling, a garland of twinkling bulbs along the seam (the stream's NATAL lights, its colours),
a music box playing Jingle Bells (the 1857 melody, public domain, synthesised here) with sleigh bells, and a
Christmas wipe (a Klein band with lights, a whoosh and sleigh bells) between the moments.

**The camera with the hat.** Câmera.mkv has no costume: the hat and the Octane are the filter page's, only in the
live's camera box, and destaque.py's "conversa" box (1280×720) is Fim's only: Conversa's camera that day is
1024×576 at (64, 64) and Sorteio's 640×360 at (64, 64) (both measured against Câmera.mkv: scale 1.00, offset 0).
So every stretch is "filtro": false and this module lays the costume over the sharp camera itself, hd_camera's way
(the box blown up to 1280×720; where it differs from Câmera.mkv it goes over), with both pictures blurred a little
before they're compared (the box is soft: unblurred, his glasses' and hair's edges came through) and the box's
picture 0.05 s behind Câmera.mkv's sound placement (measured on all four stretches: 0.05-0.067 s).
"""
import hashlib
import importlib.util
import json
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import destaque as D


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


P = _load("palhacadas_comum_natal", "2026-11-24-palhacadas.py")
HT = _load("hat_trick_comum_natal", "2026-11-20-hat-trick.py")
S = P.S
SR = 48000
FPS = 60

FLIP, DEMO, SORT, FIM, FINAL = range(5)

LIVE_DIR = "Lives/2026-12-01"
SOUND = -1.241  # Câmera.mkv's sound against the live's mic (sincronia.json, every stretch)
LAG = 0.05  # the live's camera box behind Câmera.mkv (the filter page's copy; cutouts only)
SYNC = 0.017  # destaque's camera placement against the sound (its stand-in: the lag search found no face to time)
AHEAD = 5  # frames of Câmera.mkv kept before the synced one, for the mask's match
BOXES = {FLIP: (64, 64, 1024, 576), DEMO: (64, 64, 1024, 576), SORT: (64, 64, 640, 360), FIM: (64, 64, 1280, 720),
         FINAL: (64, 64, 1280, 720)}
RECORTE = D.CAM_CROP  # (270, 0, 870, 676): the camera's part on top (Câmera.mkv taken at 1280×720)

# ---- live seconds (--palavras, the mic, sheets of the camera box 0.1 s apart)
FLIPS = [11695.15, 11696.05, 11697.15]  # the car turning over on his head
DEMOS = [11702.0, 11705.7, 11708.7]  # the explosion's first frame
LANDS = [11703.1, 11706.7, 11709.5]  # the hat back on his head
FLIGHTS = [(11702.05, 11703.15), (11705.75, 11706.75), (11708.75, 11709.55)]
BONITINHO = 11710.15
KAKA_LAND, EXP_LAND, FECHADOS = 1553.9, 1556.1, 1556.25
EQUILIBRADO = 1558.51
MAIOR, MENOR, MEIO = 1560.5, 1561.69, 1562.8
CREDITOS, DEZEMBRO, TORCIDA, CHEIA = 13693.08, 13694.74, 13697.22, 13698.2

COR = {"vermelho": (214, 40, 40), "ouro": (255, 201, 60), "verde": (46, 160, 90)}
LUZES = [(255, 77, 77), (255, 210, 63), (61, 220, 151), (133, 167, 255), (255, 159, 67)]


# ---------------------------------------------------------------------------------------------------- helpers


def where(o, ctx):
    st = ctx.clock.starts
    return max(i for i in range(len(st) - 1) if st[i] <= o + 1e-9)


def T(live, k):
    return S["ctx"].clock.out(live, k)


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def win(path):
    return subprocess.run(["wslpath", "-w", str(path)], capture_output=True, text=True).stdout.strip()


class Reader:
    """A clip's frames in order (reopened with a seek when asked to go back or far ahead)."""

    def __init__(self, path, w, h):
        self.path, self.w, self.h = path, w, h
        self.proc, self.k, self.last = None, None, None

    def open(self, k):
        if self.proc:
            self.proc.kill()
        self.proc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{k / FPS:.4f}", "-i", str(self.path), "-f",
                                      "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        self.k = k

    def frame(self, k):
        k = max(0, k)
        if self.proc is None or k < self.k or k > self.k + 30:
            self.open(k)
        size = self.w * self.h * 3
        while self.k <= k:
            raw = self.proc.stdout.read(size)
            if len(raw) < size:
                break
            self.last = np.frombuffer(raw, np.uint8).reshape(self.h, self.w, 3).copy()
            self.k += 1
        return None if self.last is None else self.last.copy()


# ---------------------------------------------------------------------------------------------------- the camera


def camera_clip(ctx, k):
    """Stretch k's camera half, 1080×840 at 60 fps, with the filter's costume from the live's box over Câmera.mkv,
    and per frame where the red hat is (short pixels) and whether the box froze. Named by its recipe."""
    a, b = ctx.clock.spans[k]
    n = int(round((b - a) * FPS))
    box = BOXES[k]
    recipe = repr((a, n, box, SOUND, SYNC, RECORTE, "v4")).encode()
    tag = hashlib.sha1(recipe).hexdigest()[:8]
    out = ctx.partes / f"camera-{k}-{tag}.mp4"
    meta = ctx.partes / f"camera-{k}-{tag}.json"
    if out.exists() and meta.exists():
        return out, json.loads(meta.read_text())
    ctx.partes.mkdir(parents=True, exist_ok=True)
    folder = ctx.VIDEOS / LIVE_DIR
    live = next(folder.glob("* Live.mp4"))
    cam = next(folder.glob("* Câmera.mkv"))
    bx, by, bw, bh = box
    dl = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{a:.3f}", "-t", f"{n / FPS + 0.3:.3f}", "-i", str(live),
                           "-vf", f"crop={bw}:{bh}:{bx}:{by},scale=1280:720:flags=bicubic,fps={FPS}", "-f", "rawvideo",
                           "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    # Câmera.mkv from AHEAD frames before the sound-synced picture (destaque's own placement): the frame shown is the
    # synced one, the costume's mask is taken against whichever of the nearby frames the box copied best
    c0 = a + SOUND - SYNC - AHEAD / FPS
    dc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{c0:.3f}", "-t", f"{n / FPS + 0.5:.3f}", "-i", str(cam),
                           "-vf", f"scale=1280:720:flags=lanczos,fps={FPS}", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-"], stdout=subprocess.PIPE)
    tmp = out.with_suffix(".tmp.mp4")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x840", "-r",
                            str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "13", "-pix_fmt",
                            "yuv420p", str(tmp)], stdin=subprocess.PIPE)
    x, y, w, h = RECORTE
    size = 1280 * 720 * 3
    hats, still, lags, prev = [], [], [], None
    edge = np.ones((720, 1280), np.float32)
    edge[:14], edge[-14:], edge[:, :14], edge[:, -14:] = 0, 0, 0, 0
    soft = lambda im: cv2.GaussianBlur(cv2.resize(im, (640, 360), interpolation=cv2.INTER_AREA), (0, 0), 1.6)
    buf = []  # (full, softened) Câmera.mkv frames; buf[j] is synced frame - AHEAD + j for the current i

    def pull():
        rc = dc.stdout.read(size)
        if len(rc) < size:
            raise SystemExit(f"câmera {k}: Câmera.mkv acabou")
        cm = np.frombuffer(rc, np.uint8).reshape(720, 1280, 3)
        buf.append((cm, soft(cm)))

    for _ in range(AHEAD + 2):
        pull()
    for i in range(n):
        rl = dl.stdout.read(size)
        if len(rl) < size:
            raise SystemExit(f"câmera {k}: o vídeo acabou no quadro {i} de {n}")
        lv = np.frombuffer(rl, np.uint8).reshape(720, 1280, 3)
        ls = soft(lv)
        # the box copies the camera a few frames late: the closest of them, compared outside the costume's bulk
        best, bd = None, None
        for j, (_, cs) in enumerate(buf[:AHEAD + 2]):
            dd = np.abs(ls[::4, ::4].astype(np.int16) - cs[::4, ::4].astype(np.int16)).max(axis=2)
            score = float(np.minimum(dd, 40).mean())
            if bd is None or score < bd:
                best, bd = j, score
        lags.append(AHEAD - best)
        cm = buf[AHEAD][0]
        d = np.abs(ls.astype(np.int16) - buf[best][1].astype(np.int16)).max(axis=2)
        m = (d > 30).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        nlab, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
        keep = np.zeros(nlab, np.uint8)
        keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= 900  # the costume's pieces are big; a mouth or an eyelid moving isn't
        m = keep[lab].astype(np.float32) * 255
        m = cv2.GaussianBlur(m, (0, 0), 4)
        m = np.where(m < 12, 0, np.minimum(255, m * 4)) / 255
        alpha = cv2.resize(m.astype(np.float32), (1280, 720), interpolation=cv2.INTER_LINEAR) * edge
        a3 = alpha[..., None]
        comp = (cm.astype(np.float32) * (1 - a3) + lv.astype(np.float32) * a3).astype(np.uint8)
        top = cv2.resize(comp[y:y + h, x:x + w], (1080, 840), interpolation=cv2.INTER_LANCZOS4)
        enc.stdin.write(np.ascontiguousarray(top).tobytes())
        # the hat: red where the costume is
        r, g, bb = (lv[..., c].astype(np.int16) for c in range(3))
        red = (r > 140) & (g < 95) & (bb < 100) & (r - g > 80) & (alpha > 0.5)
        ys, xs = np.nonzero(red[::2, ::2])
        if len(xs) > 120:
            hx, hy = xs.mean() * 2, ys.mean() * 2
            hats.append([round((hx - x) * 1080 / w, 1), round((hy - y) * 840 / h, 1), int(len(xs))])
        else:
            hats.append(None)
        small = cv2.resize(lv, (160, 90), interpolation=cv2.INTER_AREA).astype(np.int16)
        still.append(bool(prev is not None and np.abs(small - prev).mean() < 0.25))
        prev = small
        buf.pop(0)
        pull()
    enc.stdin.close()
    enc.wait()
    dl.kill()
    dc.kill()
    tmp.rename(out)
    # runs of a still box (the filter page's copy freezing): reported
    runs, s0 = [], None
    for i, st in enumerate(still + [False]):
        if st and s0 is None:
            s0 = i
        elif not st and s0 is not None:
            if i - s0 >= 10:
                runs.append((round(a + s0 / FPS, 2), round((i - s0) / FPS, 2)))
            s0 = None
    info = {"hats": hats, "congelado": runs, "atraso": {str(v): lags.count(v) for v in sorted(set(lags))}}
    meta.write_text(json.dumps(info))
    return out, info


def cutout(ctx, live_s, box, region=None, red_only=False):
    """The costume at a live second as an RGBA sprite (the box against Câmera.mkv), cropped to it."""
    folder = ctx.VIDEOS / LIVE_DIR
    live = next(folder.glob("* Live.mp4"))
    cam = next(folder.glob("* Câmera.mkv"))
    bx, by, bw, bh = box

    def one(path, ss, vf):
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{ss:.3f}", "-i", str(path), "-frames:v", "1", "-vf", vf,
                              "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
        return np.frombuffer(raw, np.uint8).reshape(720, 1280, 3)

    lv = one(live, live_s, f"crop={bw}:{bh}:{bx}:{by},scale=1280:720:flags=bicubic")
    cm = one(cam, live_s + SOUND - LAG, "scale=1280:720:flags=lanczos")
    d = np.abs(cv2.GaussianBlur(lv, (0, 0), 2).astype(np.int16) - cv2.GaussianBlur(cm, (0, 0), 2).astype(np.int16))
    m = (d.max(axis=2) > 34).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    if red_only:  # the hat alone: the biggest blob holding red
        r, g, b = (lv[..., c].astype(np.int16) for c in range(3))
        red = ((r > 140) & (g < 95) & (r - g > 80)).astype(np.uint8)
        nlab, lab = cv2.connectedComponents(m)
        keep = np.zeros_like(m)
        for lbl in range(1, nlab):
            part = lab == lbl
            if (red & part).sum() > 400:
                keep[part] = 255
        m = keep
    if region:
        x0, y0, x1, y1 = region
        cut = np.zeros_like(m)
        cut[y0:y1, x0:x1] = m[y0:y1, x0:x1]
        m = cut
    m = cv2.GaussianBlur(m, (0, 0), 1.2)
    ys, xs = np.nonzero(m > 20)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    rgba = np.dstack([lv, m])[y0:y1, x0:x1]
    return np.ascontiguousarray(rgba)


def stand_clip(ctx, k):
    """The Fim scene's stand (everyone who watched, hats on), 1080 wide, for stretch k. Named by its recipe."""
    a, b = ctx.clock.spans[k]
    n = int(round((b - a) * FPS))
    out = ctx.partes / f"torcida-{hashlib.sha1(repr((a, n, STAND)).encode()).hexdigest()[:8]}.mp4"
    if not out.exists():
        live = next((ctx.VIDEOS / LIVE_DIR).glob("* Live.mp4"))
        x, y, w, h = STAND
        tmp = out.with_suffix(".tmp.mp4")
        D.ffmpeg("-ss", f"{a:.3f}", "-t", f"{n / FPS + 0.2:.3f}", "-i", str(live), "-vf",
                 f"crop={w}:{h}:{x}:{y},scale={STAND_W}:{STAND_H}:flags=lanczos,fps={FPS}", "-an", "-c:v", "libx264",
                 "-preset", "fast", "-crf", "14", "-pix_fmt", "yuv420p", str(tmp))
        tmp.rename(out)
    return out


STAND = (150, 776, 1100, 304)  # the Fim scene's stand, under the camera (live pixels): its middle
STAND_W, STAND_H = 1080, 298


# ---------------------------------------------------------------------------------------------------- sprites


def santa_hat(size=200, tilt=0.0):
    """A Santa hat in the stream's look (gorro.js): a velvet cone bending to one side, white fur brim, pompom."""
    W_, H_ = int(size * 1.5), int(size * 1.3)
    im = Image.new("RGBA", (W_, H_))
    d = ImageDraw.Draw(im)
    cx, base = W_ * 0.42, H_ * 0.80
    bw = size * 0.92
    tip = (W_ * 0.86, H_ * 0.30)
    # the cone, bending: a polygon from the brim's ends to the tip through a bulge
    pts = [(cx - bw / 2, base - size * 0.06)]
    for t in np.linspace(0, 1, 14):
        x = (cx - bw / 2) * (1 - t) ** 2 + (cx - bw * 0.1) * 2 * t * (1 - t) + tip[0] * t * t
        yy = (base - size * 0.06) * (1 - t) ** 2 + (H_ * 0.02) * 2 * t * (1 - t) + tip[1] * t * t
        pts.append((x, yy))
    for t in np.linspace(1, 0, 14):
        x = (cx + bw / 2) * (1 - t) ** 2 + (cx + bw * 0.35) * 2 * t * (1 - t) + tip[0] * t * t
        yy = (base - size * 0.06) * (1 - t) ** 2 + (H_ * 0.32) * 2 * t * (1 - t) + tip[1] * t * t
        pts.append((x, yy))
    d.polygon(pts, fill=(196, 28, 36, 255))
    # velvet shading: a darker side
    shade = Image.new("RGBA", im.size)
    ds = ImageDraw.Draw(shade)
    ds.polygon(pts[len(pts) // 2:] + [(cx + bw * 0.1, base)], fill=(120, 10, 20, 120))
    im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(size * 0.05)))
    hi = Image.new("RGBA", im.size)
    ImageDraw.Draw(hi).ellipse((cx - bw * 0.3, base - size * 0.62, cx - bw * 0.05, base - size * 0.12),
                               fill=(255, 120, 120, 70))
    im.alpha_composite(hi.filter(ImageFilter.GaussianBlur(size * 0.06)))
    d = ImageDraw.Draw(im)
    # the fur brim: a row of soft white puffs
    rng = np.random.default_rng(3)
    for t in np.linspace(0, 1, 11):
        x = cx - bw * 0.56 + bw * 1.12 * t
        r = size * rng.uniform(0.11, 0.14)
        d.ellipse((x - r, base - r * 0.9, x + r, base + r * 0.9), fill=(235, 238, 244, 255))
    for t in np.linspace(0, 1, 9):
        x = cx - bw * 0.5 + bw * t
        r = size * 0.06
        d.ellipse((x - r, base - size * 0.05 - r, x + r, base - size * 0.05 + r), fill=(255, 255, 255, 255))
    # the pompom
    r = size * 0.15
    d.ellipse((tip[0] - r, tip[1] - r, tip[0] + r, tip[1] + r), fill=(238, 240, 246, 255))
    d.ellipse((tip[0] - r * 0.55, tip[1] - r * 0.7, tip[0] + r * 0.2, tip[1] - r * 0.05), fill=(255, 255, 255, 255))
    out = im.rotate(tilt, expand=True, resample=Image.BICUBIC)
    sh = Image.new("RGBA", out.size)
    sh.paste((0, 0, 0, 110), mask=out.split()[3])
    sh = sh.filter(ImageFilter.GaussianBlur(6))
    final = Image.new("RGBA", out.size)
    final.alpha_composite(sh, (4, 8))
    final.alpha_composite(out)
    return np.array(final)


def star_sprite(r=26, color=(255, 236, 150)):
    """A four-pointed sparkle with a glow."""
    s = int(r * 2.6)
    im = Image.new("RGBA", (s, s))
    d = ImageDraw.Draw(im)
    c = s / 2
    pts = []
    for i in range(8):
        a = i * math.pi / 4 - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.22
        pts.append((c + rr * math.cos(a), c + rr * math.sin(a)))
    glow = Image.new("RGBA", (s, s))
    ImageDraw.Draw(glow).ellipse((c - r * 0.7, c - r * 0.7, c + r * 0.7, c + r * 0.7), fill=color + (150,))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(r * 0.35)))
    d.polygon(pts, fill=color + (255,))
    d.ellipse((c - r * 0.16, c - r * 0.16, c + r * 0.16, c + r * 0.16), fill=(255, 255, 255, 255))
    return np.array(im)


def heart_sprite(size=64, color=(255, 92, 130)):
    im = Image.new("RGBA", (size + 16, size + 16))
    d = ImageDraw.Draw(im)
    pts = []
    for t in np.linspace(0, 2 * math.pi, 80):
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((8 + size / 2 + x * size / 34, 8 + size / 2 - y * size / 34))
    d.polygon(pts, fill=color + (255,), outline=(255, 255, 255, 255))
    d.ellipse((8 + size * 0.24, 8 + size * 0.22, 8 + size * 0.38, 8 + size * 0.34), fill=(255, 255, 255, 170))
    return np.array(im)


def burst_sprite(size=120):
    """A cartoon explosion: a jagged star in orange and yellow."""
    im = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(im)
    c = size / 2
    rng = np.random.default_rng(5)
    for scale, col in ((1.0, (255, 120, 30, 255)), (0.66, (255, 214, 60, 255)), (0.32, (255, 250, 220, 255))):
        pts = []
        for i in range(22):
            a = i * 2 * math.pi / 22
            rr = c * scale * (0.95 if i % 2 == 0 else 0.55) * rng.uniform(0.9, 1.05)
            pts.append((c + rr * math.cos(a), c + rr * math.sin(a)))
        d.polygon(pts, fill=col)
    return np.array(im)


def check_sprite(size, checked):
    c = S["ctx"].cores
    im = Image.new("RGBA", (size + 8, size + 8))
    d = ImageDraw.Draw(im)
    if checked:
        S["ctx"].plate(d, 4, 4, size, size, c["branco"] + (255,), cut=size * 0.22)
        d.line([(4 + size * 0.22, 4 + size * 0.52), (4 + size * 0.42, 4 + size * 0.72), (4 + size * 0.8, 4 + size * 0.28)],
               fill=c["klein"] + (255,), width=int(size * 0.14), joint="curve")
    else:
        S["ctx"].plate(d, 4, 4, size, size, c["klein_claro"] + (255,), cut=size * 0.22)
        S["ctx"].plate(d, 9, 9, size - 10, size - 10, c["noite"] + (255,), cut=size * 0.2)
    return np.array(im)


def fit(spr, box):
    h, w = spr.shape[:2]
    k = min(box / w, box / h)
    return cv2.resize(spr, (max(1, int(w * k)), max(1, int(h * k))), interpolation=cv2.INTER_AREA)


def row_sprite(ctx, n, text, lit):
    """One instruction: its number, its words, on a night plate (bright when it's done)."""
    c = ctx.cores
    w, h = 900, 150
    im = Image.new("RGBA", (w + 20, h + 20))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 10, 16, w, h, (0, 0, 0, 110))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 10, 10, w, h, (c["klein"] if lit else c["noite"]) + (235,), cut=34)
    num = ctx.grotesk(64)
    ctx.plate(d, 34, 38, 94, 94, (c["branco"] if lit else c["klein_claro"]) + (255,), cut=22)
    d.text((81, 85), str(n), font=num, fill=c["klein"] if lit else c["noite"], anchor="mm")
    f = ctx.grotesk(62 if len(text) < 12 else 54)
    d.text((310, 85), text, font=f, fill=c["branco"] if lit else c["klein_claro"], anchor="lm")
    return np.array(im)


def emblem(ctx, name, size):
    im = Image.open(ctx.ROOT / "public" / "ranks" / f"{name}.webp").convert("RGBA")
    k = size / max(im.size)
    return np.array(im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS))


def text_sprite(ctx, text, size, fill, ink, pad=(26, 12), cut=None):
    f = ctx.grotesk(size)
    b = f.getbbox(text)
    w, h = b[2] - b[0] + 2 * pad[0], f.getbbox("ÃQ")[3] - f.getbbox("ÃQ")[1] + 2 * pad[1] + 6
    im = Image.new("RGBA", (w + 16, h + 16))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 8, 12, w, h, (0, 0, 0, 100), cut=cut)
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 8, 8, w, h, fill + (255,), cut=cut)
    d.text((8 + w / 2, 8 + h / 2), text, font=f, fill=ink, anchor="mm")
    return np.array(im)


def calendar_sprite(ctx):
    """An advent calendar's page: DEZEMBRO on a red band, a big 1."""
    c = ctx.cores
    w, h = 250, 270
    im = Image.new("RGBA", (w + 24, h + 24))
    sh = Image.new("RGBA", im.size)
    ImageDraw.Draw(sh).rounded_rectangle((12, 20, 12 + w, 20 + h), 26, fill=(0, 0, 0, 120))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((12, 12, 12 + w, 12 + h), 26, fill=c["branco"] + (255,))
    d.rounded_rectangle((12, 12, 12 + w, 12 + 76), 26, fill=COR["vermelho"] + (255,))
    d.rectangle((12, 60, 12 + w, 12 + 76), fill=COR["vermelho"] + (255,))
    d.text((12 + w / 2, 50), "DEZEMBRO", font=ctx.grotesk(34), fill=c["branco"], anchor="mm")
    d.text((12 + w / 2, 12 + 76 + (h - 76) / 2), "1", font=ctx.grotesk(170), fill=c["klein"], anchor="mm")
    for x in (12 + w * 0.3, 12 + w * 0.7):  # the rings on top
        d.rounded_rectangle((x - 8, 0, x + 8, 34), 8, fill=(60, 70, 100, 255))
    return np.array(im)


def garland(ctx, width, y0, span=180, sag=16):
    """The stream's lights (stream.js acender): a dark wire sagging between hooks, bulbs on it hanging in and out in
    turn, five colours, three groups. Returns the layer (wire and bulbs) and each group's glow, as float RGBA."""
    h = 90
    base = Image.new("RGBA", (width, h))
    glows = [Image.new("RGBA", (width, h)) for _ in range(3)]
    d = ImageDraw.Draw(base)
    xs = np.arange(0, width + 1, 2)
    ys = 30 + sag * np.sin(np.pi * (xs % span) / span)
    d.line(list(zip(xs.tolist(), ys.tolist())), fill=(11, 31, 77, 255), width=3)
    n = int(width / 46)
    for i in range(n):
        x = (i + 0.5) * width / n
        y = 30 + sag * math.sin(math.pi * (x % span) / span)
        down = i % 2 == 0
        by = y + (14 if down else -12)
        col = LUZES[i % len(LUZES)]
        gd = ImageDraw.Draw(glows[i % 3])
        gd.ellipse((x - 22, by - 22, x + 22, by + 22), fill=col + (150,))
        d.rectangle((x - 4, by - (10 if down else -4), x + 4, by - (2 if down else -10)), fill=(11, 31, 77, 255))
        d.ellipse((x - 7, by - 9 + (4 if down else -4), x + 7, by + 9 + (4 if down else -4)), fill=col + (255,))
        d.ellipse((x - 3, by - 6 + (4 if down else -4), x + 1, by - 2 + (4 if down else -4)), fill=(255, 255, 255, 190))
    glows = [np.array(g.filter(ImageFilter.GaussianBlur(9))).astype(np.float32) for g in glows]
    return np.array(base).astype(np.float32), glows, y0 - 30


def wipe_sprite(ctx):
    """The Christmas wipe: a tall Klein band with the lattice, a garland of lights on each edge."""
    W, H = ctx.W, ctx.H
    bw = 900
    band_ = np.zeros((H, bw, 4), np.uint8)
    yy, xx = np.mgrid[0:H, 0:bw]
    klein = np.array(ctx.cores["klein"], np.uint8)
    band_[..., :3] = klein
    lat = ((xx + yy) % 48 < 2) | ((xx - yy) % 48 < 2)
    band_[lat, :3] = (band_[lat, :3] * 0.85 + 255 * 0.15).astype(np.uint8)
    band_[..., 3] = 255
    rng = np.random.default_rng(2)
    for i, y in enumerate(range(20, H, 52)):  # bulbs along both edges
        for x in (16, bw - 16):
            col = LUZES[(i + (x > 100)) % len(LUZES)]
            cv2.circle(band_, (x, y), 18, col + (90,), -1, cv2.LINE_AA)
            cv2.circle(band_, (x, y), 8, col + (255,), -1, cv2.LINE_AA)
    for _ in range(26):  # big flakes
        x, y, r = rng.uniform(80, bw - 80), rng.uniform(0, H), rng.uniform(5, 11)
        cv2.circle(band_, (int(x), int(y)), int(r), (255, 255, 255, 230), -1, cv2.LINE_AA)
    return band_


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    S.clear()
    S["ctx"] = ctx
    W, H, CAM_H = ctx.W, ctx.H, ctx.CAM_H
    clock = ctx.clock
    ctx.partes.mkdir(parents=True, exist_ok=True)
    S["cams"], S["hats"] = {}, {}
    for k in BOXES:
        path, info = camera_clip(ctx, k)
        S["cams"][k] = Reader(path, W, CAM_H)
        S["hats"][k] = info["hats"]
        if info["congelado"]:
            print(f"  câmera {k}: a caixa da live parada em {info['congelado']}")
        print(f"  câmera {k}: atraso da caixa (quadros) {info.get('atraso')}")
    S["stand"] = {k: Reader(stand_clip(ctx, k), STAND_W, STAND_H) for k in (FIM, FINAL)}
    # the costume's own pictures, for the instructions' icons
    car = ctx.partes / "icone-octane.png"
    if not car.exists():
        Image.fromarray(cutout(ctx, 11694.6, BOXES[FLIP], region=(300, 0, 1000, 560))).save(car)
    hat = ctx.partes / "icone-gorro.png"
    if not hat.exists():
        Image.fromarray(cutout(ctx, 11707.3, BOXES[DEMO], red_only=True)).save(hat)
    S["icon_car"] = fit(np.array(Image.open(car).convert("RGBA")), 128)
    S["icon_hat"] = fit(np.array(Image.open(hat).convert("RGBA")), 120)
    S["icon_boom"] = burst_sprite(118)
    # snow: three depths
    rng = np.random.default_rng(12)
    S["flakes"] = [dict(x=rng.uniform(0, W), y=rng.uniform(0, H), v=v, r=r, a=a, ph=rng.uniform(0, 6.3),
                        sw=rng.uniform(10, 30)) for v, r, a, n in ((70, 2.2, 0.55, 60), (120, 3.4, 0.7, 40),
                                                                   (190, 5.0, 0.85, 18)) for _ in range(n)]
    S["flake"] = {}
    for r in (2.2, 3.4, 5.0):
        s = int(r * 4) | 1
        spr = np.zeros((s, s, 4), np.uint8)
        cv2.circle(spr, (s // 2, s // 2), int(round(r)), (255, 255, 255, 255), -1, cv2.LINE_AA)
        spr[..., 3] = cv2.GaussianBlur(spr[..., 3], (0, 0), r * 0.35)
        S["flake"][r] = spr
    # the garland on the seam
    S["garland"] = garland(ctx, W, CAM_H)
    # the hook's title and its hat
    S["titulo"] = ctx.title_sprite(["Natal", "na live"], 150)
    S["gorro"] = santa_hat(150, tilt=-12)
    S["gorro_fim"] = santa_hat(170, tilt=-12)  # tilted like the hook's
    S["header"] = text_sprite(ctx, "GORRO DE NATAL · MODO DE USAR", 40, ctx.cores["branco"], ctx.cores["klein"],
                              pad=(28, 14), cut=14)
    S["rows"] = [{lit: row_sprite(ctx, n, txt, lit) for lit in (False, True)}
                 for n, txt in ((1, "FLIP"), (2, "DEMOLIÇÃO"), (3, "GORRO NA CABEÇA"))]
    S["check"] = {v: check_sprite(84, v) for v in (False, True)}
    S["star"] = star_sprite(26)
    S["star_small"] = star_sprite(12, (255, 255, 255))
    S["heart"] = heart_sprite(70)
    S["wipe"] = wipe_sprite(ctx)
    # the draw: label, the balance and its emblems
    S["sorteio"] = text_sprite(ctx, "SORTEIO DA TORCIDA · COM RANK", 42, ctx.cores["branco"], ctx.cores["klein"],
                               pad=(28, 14), cut=14)
    S["emb"] = {n: emblem(ctx, n, 96) for n in ("grand-champion-2", "bronze-1", "champion-1", "platinum-2")}
    lab = ctx.grotesk(23)
    S["emb_txt"] = {}
    for n, txt in (("grand-champion-2", "GC 2"), ("bronze-1", "BRONZE 1"), ("champion-1", "CAMPEÃO 1"),
                   ("platinum-2", "PLATINA 2")):
        im = Image.new("RGBA", (200, 40))
        ImageDraw.Draw(im).text((100, 20), txt, font=lab, fill=ctx.cores["branco"], anchor="mm",
                                stroke_width=3, stroke_fill=ctx.cores["noite"])
        S["emb_txt"][n] = np.array(im)
    S["time"] = {t: text_sprite(ctx, t, 34, ctx.cores["branco"], ctx.cores["klein"], pad=(18, 8), cut=10)
                 for t in ("TIME 1", "TIME 2")}
    S["equilibrado"] = text_sprite(ctx, "EQUILIBRADO", 46, ctx.cores["klein"], ctx.cores["branco"], pad=(26, 10), cut=14)
    # the credits
    S["creditos"] = text_sprite(ctx, "CRÉDITOS NATALINOS", 70, COR["vermelho"], ctx.cores["branco"], pad=(34, 16), cut=22)
    S["calendario"] = calendar_sprite(ctx)
    S["feliz"] = ctx.title_sprite(["Feliz", "Natal"], 170)
    S["confete"] = P.confetti_plan(rng, 150, T(CHEIA, FIM), 80, 1000, 900, cores=[COR["vermelho"], COR["ouro"],
                                                                                   COR["verde"], (255, 255, 255),
                                                                                   ctx.cores["klein_claro"]])
    S["confete_fim"] = P.confetti_plan(rng, 120, clock.starts[FINAL] + 0.05, 140, 940, 1500, burst=True,
                                       cores=[COR["vermelho"], COR["ouro"], COR["verde"], (255, 255, 255)])
    # sparkles: a trail behind the flying hat, a burst where it lands
    S["trail"] = []
    for (f0, f1) in FLIGHTS:
        for live_s in np.arange(f0, f1, 1 / FPS):
            p = hat_at(DEMO, live_s)
            if p is None:
                continue
            for _ in range(2):
                S["trail"].append(dict(t=T(live_s, DEMO), x=p[0] + rng.uniform(-30, 30), y=p[1] + rng.uniform(-20, 30),
                                       vx=rng.uniform(-60, 60), vy=rng.uniform(40, 160), s=rng.uniform(0.5, 1.0)))
    S["bursts"] = []
    for live_s in LANDS:
        p = hat_at(DEMO, live_s + 0.1) or (540, 160)
        S["bursts"].append((T(live_s, DEMO), p))
    S["hearts"] = []
    p = hat_at(DEMO, BONITINHO) or (540, 160)
    for i in range(9):
        S["hearts"].append(dict(t=T(BONITINHO, DEMO) + i * 0.09, x=p[0] + rng.uniform(-170, 170),
                                y=p[1] + rng.uniform(40, 220), ph=rng.uniform(0, 6.3), s=rng.uniform(0.6, 1.1)))
    S["sort_sparks"] = [(T(KAKA_LAND, SORT), (300, 1590)), (T(EXP_LAND, SORT), (838, 1590))]
    S["last_fim"] = None
    print("  natal:", {"cortes": [round(x, 2) for x in clock.starts], "fim": round(clock.length, 2)})


def hat_at(k, live_s):
    a, _ = S["ctx"].clock.spans[k]
    hats = S["hats"][k]
    i = int(round((live_s - a) * FPS))
    for d in (0, 1, -1, 2, -2, 3, -3):
        if 0 <= i + d < len(hats) and hats[i + d]:
            return hats[i + d][:2]
    return None


# ---------------------------------------------------------------------------------------------------- every frame


def snow(f, o, y0=0, y1=None, amount=1.0):
    H = f.shape[0] if y1 is None else y1
    span = H - y0 + 40
    for p in S["flakes"]:
        y = y0 + (p["y"] + p["v"] * o) % span - 20
        x = (p["x"] + p["sw"] * math.sin(o * 1.3 + p["ph"])) % f.shape[1]
        P.blit(f, S["flake"][p["r"]], x, y, 1.0, p["a"] * amount)


def lights(f, o):
    base, glows, y = S["garland"]
    h = base.shape[0]
    part = f[y:y + h].astype(np.float32)
    add = np.zeros_like(part)
    for g, glow in enumerate(glows):
        tw = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(2 * math.pi * 0.9 * o + g * 2.1))
        add += glow[..., :3] * (glow[..., 3:4] / 255) * tw
    part = np.minimum(255, part + add * 0.8)
    a = base[..., 3:4] / 255
    part = part * (1 - a) + base[..., :3] * a
    f[y:y + h] = part.astype(np.uint8)


def wipe(f, o, cut):
    """The band sweeping right to left over the cut: in 0.18 s, out 0.24 s."""
    x = o - cut
    if not -0.18 <= x < 0.24:
        return
    W = f.shape[1]
    bw = S["wipe"].shape[1]
    u = (x + 0.18) / 0.42  # 0 → 1 across the whole move
    u = 0.5 - 0.5 * math.cos(math.pi * u)
    left = int(W - u * (W + bw))
    P.blit(f, S["wipe"], left + bw / 2, f.shape[0] / 2)


def camera_top(f, o, ctx, k):
    a, _ = ctx.clock.spans[k]
    i = int(round((o - ctx.clock.starts[k]) * FPS))
    top = S["cams"][k].frame(i)
    if top is not None:
        f[:ctx.CAM_H] = top


def warp_top(f, ctx, z, cx, cy, dx=0.0, dy=0.0):
    if abs(z - 1) > 1e-3 or dx or dy:
        z *= 1 + (abs(dx) + abs(dy)) / 400
        f[:ctx.CAM_H] = P.warp(f[:ctx.CAM_H], z, cx, cy, dx, dy)


def shake_of(o, times, amp, tau=0.12):
    dx = dy = 0.0
    for t in times:
        x = o - t
        if 0 <= x < 0.6:
            a = amp * math.exp(-x / tau)
            dx += a * math.sin(2 * math.pi * 19 * x + 1.3)
            dy += a * math.cos(2 * math.pi * 23 * x)
    return dx, dy


def gag_camera(f, o, ctx, k):
    """The flips and the demolitions on the camera: shakes, warm flashes, a punch-in on the second."""
    z, dx, dy = 1.0, 0.0, 0.0
    if k == DEMO:
        c0 = ctx.clock.starts[DEMO]
        z *= 1 + 0.05 * math.exp(-(o - c0) / 0.12) if o >= c0 else 1  # the jump cut, eased in
        demos = [T(t, DEMO) for t in DEMOS]
        dx, dy = shake_of(o, demos[:2], 11)
        x = o - demos[1]  # "na demolição": a punch that holds
        if 0 <= x < 1.1:
            kk = P.ease_out(x / 0.08) if x < 0.08 else 1.0 if x < 0.75 else 1 - P.ease_out((x - 0.75) / 0.3)
            z *= 1 + 0.1 * kk
        warp_top(f, ctx, z, ctx.W / 2, ctx.CAM_H * 0.3, dx, dy)
        a = 0.0
        for t in demos:
            x = o - t
            if 0 <= x < 0.5:
                a = max(a, (0.42 if t != demos[2] else 0.25) * math.exp(-x / 0.12))
        P.flash(f[:ctx.CAM_H], a, (255, 214, 160))
    else:
        warp_top(f, ctx, z, ctx.W / 2, ctx.CAM_H * 0.4, dx, dy)


def hook(f, o, ctx):
    """NATAL NA LIVE slammed in on the lower half, a hat dropping onto it, then shrinking into the header."""
    W = ctx.W
    spr = S["titulo"]
    t_shrink = 1.75
    if o < t_shrink:
        x = o
        sc = 1.55 - 0.55 * P.ease_out(x / 0.12) if x < 0.12 else 1 + 0.03 * math.exp(-(x - 0.12) * 10) * math.cos((x - 0.12) * 40)
        cy = 1280
        P.blit(f, spr, W / 2, cy, sc, min(1, x / 0.05 + 0.3))
        hx = W / 2 - spr.shape[1] * 0.38
        top = cy - spr.shape[0] / 2
        xh = o - 0.28
        if xh >= 0:  # the hat falling onto the title's top left, bouncing once
            fall = P.back(xh / 0.22, 2.2)
            y = top - 300 * (1 - fall) - 20
            P.blit(f, S["gorro"], hx, y, 0.9, min(1, xh / 0.06))


def manual(f, o, ctx):
    """GORRO DE NATAL · MODO DE USAR and the three steps, through the first two stretches."""
    W = ctx.W
    t0 = 1.75
    if o < t0:
        return
    x = o - t0
    end = ctx.clock.starts[SORT]
    # the title, small, as the header
    u = P.ease_out(x / 0.3)
    spr = S["titulo"]
    sc = 1 - 0.55 * u
    cy = 1280 + (1012 - 1280) * u
    P.blit(f, spr, W / 2, cy, sc, 1.0)
    hx = W / 2 - spr.shape[1] * 0.38 * sc
    P.blit(f, S["gorro"], hx, cy - spr.shape[0] / 2 * sc - 20 * sc, 0.9 * sc + 0.0, 1.0)
    if x > 0.2:
        P.blit(f, S["header"], W / 2, 1122, 1.0, min(1, (x - 0.2) / 0.15))
    ticks = [T(FLIPS[1], FLIP), T(DEMOS[0], DEMO), T(LANDS[0], DEMO)]
    for i, (rows, tick) in enumerate(zip(S["rows"], ticks)):
        appear = 0.3 + 0.1 * i
        if x < appear:
            continue
        slide = P.ease_out((x - appear) / 0.25)
        cx = W / 2 + 700 * (1 - slide)
        cy_r = 1252 + i * 158
        lit = o >= tick
        pop = 1 + P.kick(o - tick, 0.1, 0.09)
        P.blit(f, rows[lit], cx, cy_r, pop)
        # its icon, left of the words
        ix, iy = cx - 450 + 215, cy_r
        if i == 0:
            spin = 0.0
            for fl in (T(FLIPS[1], FLIP), T(FLIPS[2], FLIP)):
                xf = o - fl
                if 0 <= xf < 0.4:
                    spin = 360 * P.ease_out(xf / 0.4)
            P.blit(f, S["icon_car"], ix, iy, 0.95 * pop, 1.0 if lit else 0.55, spin)
        elif i == 1:
            P.blit(f, S["icon_boom"], ix, iy, (0.9 + 0.15 * math.sin(o * 9)) * pop if lit else 0.85, 1.0 if lit else 0.5)
        else:
            bob = -8 * math.sin(o * 4) if lit else 0
            P.blit(f, S["icon_hat"], ix, iy + bob, pop, 1.0 if lit else 0.5)
        P.blit(f, S["check"][lit], cx + 450 - 70, cy_r, pop)
    if o > end - 0.25:
        return


def sparkles(f, o, ctx):
    for p in S["trail"]:
        x = o - p["t"]
        if 0 <= x < 0.55:
            a = 1 - x / 0.55
            P.blit(f, S["star_small"] if p["s"] < 0.75 else S["star"], p["x"] + p["vx"] * x,
                   p["y"] + p["vy"] * x, p["s"] * (0.6 + 0.4 * a), a)
    for t, (px, py) in S["bursts"]:
        x = o - t
        if 0 <= x < 0.7:
            for j in range(12):
                ang = j * 2 * math.pi / 12 + 0.3
                r = 40 + 260 * P.ease_out(x / 0.5)
                a = 1 - x / 0.7
                P.blit(f, S["star"], px + r * math.cos(ang), py + r * math.sin(ang) * 0.8, 0.9 * a + 0.3, a, x * 200)
            cv2.circle(f, (int(px), int(py)), int(30 + 330 * P.ease_out(x / 0.45)), (255, 236, 150),
                       max(1, int(10 * (1 - x / 0.7))), cv2.LINE_AA)


def hearts(f, o, ctx):
    for p in S["hearts"]:
        x = o - p["t"]
        if 0 <= x < 1.6:
            a = min(1, x / 0.15) * (1 - max(0, x - 1.1) / 0.5)
            sc = p["s"] * (0.4 + 0.6 * P.back(x / 0.3))
            P.blit(f, S["heart"], p["x"] + 28 * math.sin(x * 5 + p["ph"]), p["y"] - 330 * x, sc, a,
                   12 * math.sin(x * 4 + p["ph"]))


# ---------------------------------------------------------------------------------------------------- the draw


SLIDE = 189  # how far the live's panel (249 px down the lower half: baixo [760, 50, 1110, 600] fitted) slides up,
# its header just under the captions


def sorteio(f, o, ctx):
    """Antes: the live's panel slides up on "equilibrado", night under it for the balance."""
    t0 = T(EQUILIBRADO, SORT) - 0.1
    if o < t0:
        return
    u = P.ease_out((o - t0) / 0.35)
    lower = f[ctx.CAM_H:].copy()
    shift = int(round(SLIDE * u))
    out = np.empty_like(lower)
    out[:] = np.array(D.NOITE, np.uint8)
    out[:1080 - shift] = lower[shift:]
    f[ctx.CAM_H:] = out


def balance(f, o, ctx):
    t0 = T(EQUILIBRADO, SORT) - 0.1
    if o < t0:
        return
    W = ctx.W
    x = o - t0
    rise = P.back(x / 0.4, 1.4)
    py = 1480 + 300 * (1 - rise)  # the pivot
    alpha = min(1.0, x / 0.15)
    # the beam wobbles and settles a little down on time 2's side (its average is higher: Diamante 2 against Platina 2)
    settle = T(EQUILIBRADO, SORT) + 0.5
    if o < settle:
        ang = 9 * math.sin(2 * math.pi * 1.6 * x) * math.exp(-x * 1.2)
    else:
        y = o - settle
        ang = 2.0 + 5 * math.exp(-y * 4) * math.cos(2 * math.pi * 1.8 * y)
    L = 300
    r = math.radians(ang)
    lx, ly = W / 2 - L * math.cos(r), py - L * math.sin(r)
    rx, ry = W / 2 + L * math.cos(r), py + L * math.sin(r)
    gold = COR["ouro"]
    dark = (150, 110, 20)
    over = f.copy()
    cv2.line(over, (int(W / 2), int(py)), (int(W / 2), int(py + 150)), dark, 14, cv2.LINE_AA)  # the post
    cv2.ellipse(over, (int(W / 2), int(py + 160)), (70, 14), 0, 0, 360, gold, -1, cv2.LINE_AA)
    cv2.line(over, (int(lx), int(ly)), (int(rx), int(ry)), gold, 12, cv2.LINE_AA)
    cv2.circle(over, (int(W / 2), int(py)), 16, gold, -1, cv2.LINE_AA)
    cv2.circle(over, (int(W / 2), int(py)), 7, dark, -1, cv2.LINE_AA)
    pans = []
    for (ex, ey), names, team in (((lx, ly), ("grand-champion-2", "bronze-1"), "TIME 1"),
                                  ((rx, ry), ("champion-1", "platinum-2"), "TIME 2")):
        pan_y = ey + 70
        for dxs in (-95, 95):
            cv2.line(over, (int(ex), int(ey)), (int(ex + dxs), int(pan_y)), (230, 230, 240), 3, cv2.LINE_AA)
        cv2.ellipse(over, (int(ex), int(pan_y)), (118, 20), 0, 0, 180, gold, -1, cv2.LINE_AA)
        cv2.line(over, (int(ex - 118), int(pan_y)), (int(ex + 118), int(pan_y)), dark, 4, cv2.LINE_AA)
        pans.append((ex, pan_y, names, team))
    f[:] = (f.astype(np.float32) * (1 - alpha) + over.astype(np.float32) * alpha).astype(np.uint8)
    lit = {"grand-champion-2": T(MAIOR, SORT), "bronze-1": T(MENOR, SORT), "champion-1": T(MEIO, SORT),
           "platinum-2": T(MEIO, SORT) + 0.12}
    for ex, pan_y, names, team in pans:
        P.blit(f, S["time"][team], ex, pan_y + 74, 1.0, alpha)
        for j, n in enumerate(names):
            cx = ex + (-60 if j == 0 else 60)
            cy = pan_y - 52
            t = lit[n]
            on = o >= t
            pop = 1 + P.kick(o - t, 0.35, 0.12)
            if on:  # a gold halo behind the emblem
                halo = 0.55 + 0.25 * math.sin(o * 6)
                cv2.circle(f, (int(cx), int(cy)), int(54 * pop), COR["ouro"], 5, cv2.LINE_AA)
                P.blit(f, S["star"], cx, cy, 2.2 * pop, halo * alpha)
            P.blit(f, S["emb"][n], cx, cy, (0.95 if on else 0.8) * pop, alpha if on else 0.75 * alpha)
            if on:
                P.blit(f, S["emb_txt"][n], cx, pan_y + 24, 1.0, min(1, (o - t) / 0.1) * alpha)
    s0 = T(EQUILIBRADO, SORT) + 0.5
    if o >= s0:
        P.stamp_in(f, S["equilibrado"], W / 2, py - 6, o, s0, 0.78)


def sort_top(f, o, ctx):
    x = o - ctx.clock.starts[SORT]
    end = T(EQUILIBRADO, SORT) - 0.1
    if o < end + 0.3:
        a = min(1, max(0, (x - 0.15) / 0.15)) * (1 - max(0, (o - end) / 0.3))
        y = 965 if o < end else 965 - 200 * (o - end) / 0.3
        P.blit(f, S["sorteio"], ctx.W / 2, y, 1.0, a)
    for t, (px, py) in S["sort_sparks"]:
        x = o - t
        if 0 <= x < 0.6:
            for j in range(10):
                ang = j * 2 * math.pi / 10
                r = 30 + 150 * P.ease_out(x / 0.45)
                a = 1 - x / 0.6
                P.blit(f, S["star"], px + r * math.cos(ang), py + r * math.sin(ang) * 0.7, 0.8 * a + 0.2, a)


# ---------------------------------------------------------------------------------------------------- the credits


def credits_lower(f, o, ctx):
    """Antes: the lower half on the Klein night, the stand of everyone who watched, pushed into on "cheia"."""
    CAM_H = ctx.CAM_H
    base = np.array(Image.open(D.palco()))
    f[CAM_H:] = base
    k = where(o, ctx)
    i = int(round((o - ctx.clock.starts[k]) * FPS))
    st = S["stand"][k].frame(i)
    if st is None:
        return
    x = o - T(TORCIDA, FIM)
    z = 1 + 0.25 * P.ease_out(x / 1.4) if x > 0 else 1.0
    big = cv2.resize(st, (int(STAND_W * z), int(STAND_H * z)), interpolation=cv2.INTER_LINEAR)
    cy = 1470
    y0 = int(cy - big.shape[0] / 2)
    x0 = int(ctx.W / 2 - big.shape[1] / 2)
    sx0, sy0 = max(0, -x0), 0
    w = min(ctx.W, big.shape[1] - sx0)
    f[y0:y0 + big.shape[0], max(0, x0):max(0, x0) + w] = big[:, sx0:sx0 + w]
    # a soft fade of its edges into the night
    for yy, a in ((y0, 1), (y0 + big.shape[0] - 1, -1)):
        for d in range(18):
            row = yy + a * d
            f[row] = (f[row].astype(np.float32) * (d / 18) + np.array(D.NOITE, np.float32) * (1 - d / 18)).astype(np.uint8)


def credits_top(f, o, ctx):
    W = ctx.W
    t = T(CREDITOS, FIM)
    if o >= t - 0.05:  # the ribbon unrolling from the middle
        x = o - t + 0.05
        u = P.ease_out(x / 0.3)
        spr = S["creditos"]
        w = max(2, int(spr.shape[1] * u))
        part = spr[:, (spr.shape[1] - w) // 2:(spr.shape[1] - w) // 2 + w]
        P.blit(f, part, W / 2, 975, 1 + P.kick(x - 0.3, 0.06, 0.1))
    t = T(DEZEMBRO, FIM)
    if o >= t:
        x = o - t
        sc = P.back(x / 0.3, 1.8)
        sway = 6 * math.sin(x * 5) * math.exp(-x * 1.5)
        P.blit(f, S["calendario"], W / 2, 1160, sc, min(1, x / 0.08), sway)
    P.draw_confetti(f, o, S["confete"], 840, ctx.H)


def final(f, o, ctx):
    """FELIZ NATAL over the held frame, a burst of confetti, the hat on the title."""
    W = ctx.W
    t0 = ctx.clock.starts[FINAL]
    x = o - t0
    P.flash(f, 0.4 * min(1, x / 0.2), tuple(D.NOITE))
    P.draw_confetti(f, o, S["confete_fim"], 0, ctx.H)
    spr = S["feliz"]
    sc = 1.6 - 0.6 * P.ease_out(x / 0.14) if x < 0.14 else 1 + 0.03 * math.exp(-(x - 0.14) * 9) * math.cos((x - 0.14) * 38)
    P.blit(f, spr, W / 2, 1180, sc, min(1, x / 0.05 + 0.2))
    xh = x - 0.25
    if xh >= 0:
        fall = P.back(xh / 0.22, 2.2)
        top = 1180 - spr.shape[0] / 2
        # seated on the F's top-left corner (the F's white starts 73 px in, 40 px down the sprite)
        fx, fy = W / 2 - spr.shape[1] / 2 + 73, top + 40
        P.blit(f, S["gorro_fim"], fx + 5, fy - 80 - 320 * (1 - fall), 0.9, min(1, xh / 0.06))
    for j in range(7):
        ph = j * 0.9
        a = 0.5 + 0.5 * math.sin(o * 7 + ph)
        P.blit(f, S["star"], 160 + j * 127, 900 + 40 * math.sin(j * 1.7), 0.8 + 0.4 * a, a)


# ---------------------------------------------------------------------------------------------------- hooks


def antes(f, o, ctx):
    k = where(o, ctx)
    if k in BOXES:
        camera_top(f, o, ctx, k)
    if k in (FLIP, DEMO):
        gag_camera(f, o, ctx, k)
    elif k == SORT:
        sorteio(f, o, ctx)
    elif k in (FIM, FINAL):
        credits_lower(f, o, ctx)


def depois(f, o, ctx):
    k = where(o, ctx)
    if k in (FLIP, DEMO):
        snow(f, o, ctx.CAM_H, ctx.H, 0.8)
        hook(f, o, ctx)
        manual(f, o, ctx)
        if k == DEMO:
            sparkles(f, o, ctx)
            hearts(f, o, ctx)
    elif k == SORT:
        sort_top(f, o, ctx)
        balance(f, o, ctx)
        snow(f, o, ctx.CAM_H, ctx.H, 0.6)
    elif k == FIM:
        snow(f, o, ctx.CAM_H, ctx.H, 0.9)
        credits_top(f, o, ctx)
    snow(f, o, 0, ctx.CAM_H, 0.55 if k != FINAL else 1.0)
    if k == FINAL:
        snow(f, o, ctx.CAM_H, ctx.H, 1.0)
        final(f, o, ctx)
    lights(f, o)
    for c in (ctx.clock.starts[SORT], ctx.clock.starts[FIM]):
        wipe(f, o, c)
    x = o - ctx.clock.starts[FINAL]
    if 0 <= x < 0.2:
        P.flash(f, 0.7 * math.exp(-x / 0.05))


# ---------------------------------------------------------------------------------------------------- the sound


NOTE = {"C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.0, "A4": 440.0, "B4": 493.88,
        "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.0, "C6": 1046.5,
        "C3": 130.81, "F3": 174.61, "G3": 196.0, "E6": 1318.5, "G6": 1568.0, "C7": 2093.0, "D3": 146.83}

# Jingle Bells' chorus (James Lord Pierpont, 1857: public domain), an octave up, in beats
REFRAO = ([("E5", 1), ("E5", 1), ("E5", 2), ("E5", 1), ("E5", 1), ("E5", 2), ("E5", 1), ("G5", 1), ("C5", 1.5),
           ("D5", 0.5), ("E5", 4), ("F5", 1), ("F5", 1), ("F5", 1.5), ("F5", 0.5), ("F5", 1), ("E5", 1), ("E5", 1),
           ("E5", 0.5), ("E5", 0.5), ("E5", 1), ("D5", 1), ("D5", 1), ("E5", 1), ("D5", 2), ("G5", 2)] +
          [("E5", 1), ("E5", 1), ("E5", 2), ("E5", 1), ("E5", 1), ("E5", 2), ("E5", 1), ("G5", 1), ("C5", 1.5),
           ("D5", 0.5), ("E5", 4), ("F5", 1), ("F5", 1), ("F5", 1.5), ("F5", 0.5), ("F5", 1), ("E5", 1), ("E5", 1),
           ("E5", 0.5), ("E5", 0.5), ("G5", 1), ("G5", 1), ("F5", 1), ("D5", 1), ("C5", 4)])
# the bass, a bar (4 beats) at a time, under the chorus
BAIXO = ["C3", "C3", "F3", "C3", "F3", "C3", "D3", "G3", "C3", "C3", "F3", "C3", "F3", "C3", "G3", "C3"]


def music_box(f0, d=1.4):
    """A music box's tine: a sine with a bright inharmonic partial, a quick attack, a long ring."""
    t = np.arange(int(d * SR)) / SR
    x = (np.sin(2 * np.pi * f0 * t) * np.exp(-t / 0.55) + 0.35 * np.sin(2 * np.pi * f0 * 3.0 * t) * np.exp(-t / 0.18)
         + 0.18 * np.sin(2 * np.pi * f0 * 5.4 * t) * np.exp(-t / 0.06))
    return (x * np.minimum(1, t / 0.002)).astype(np.float32)


def pluck(f0, d=0.9):
    t = np.arange(int(d * SR)) / SR
    x = sum(np.sin(2 * np.pi * f0 * k * t) / k ** 1.4 for k in range(1, 6)) * np.exp(-t / 0.3)
    return (x * np.minimum(1, t / 0.004)).astype(np.float32)


def sleigh(d=0.18, seed=0):
    """Sleigh bells shaken once: a cluster of tiny high bells with a noisy jangle."""
    rng = np.random.default_rng(seed)
    t = np.arange(int(d * SR)) / SR
    x = np.zeros_like(t)
    for _ in range(9):
        f0 = rng.uniform(4200, 8200)
        at = rng.uniform(0, d * 0.35)
        e = np.where(t >= at, np.exp(-(t - at) / rng.uniform(0.03, 0.07)), 0)
        x += np.sin(2 * np.pi * f0 * t + rng.uniform(0, 6)) * e
    n = P.band(rng.standard_normal(len(t)).astype(np.float32), 5000, None) * np.exp(-t / 0.04) * 0.5
    return P.peak1(x + n)


def shake(d=0.6, seed=1):
    """A longer sleigh-bell shake (on a wipe)."""
    out = np.zeros(int(d * SR), np.float32)
    for i, at in enumerate(np.arange(0, d - 0.15, 0.055)):
        P.place_in(out, sleigh(0.16, seed + i) * (0.5 + 0.5 * math.sin(math.pi * at / d)), at)
    return P.peak1(out)


def bell(f0=2093.0, d=1.6):
    """A bright handbell, 'plim'."""
    t = np.arange(int(d * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t / dd)
            for r, a, dd in ((1, 1.0, 0.6), (2.0, 0.5, 0.3), (2.76, 0.35, 0.18), (5.4, 0.2, 0.07)))
    return P.peak1(x * np.minimum(1, t / 0.001))


def twinkle():
    """'Awww': a celesta arpeggio up, C6 E6 G6 C7."""
    out = np.zeros(int(1.8 * SR), np.float32)
    for i, n in enumerate(("C6", "E6", "G6", "C7")):
        P.place_in(out, music_box(NOTE[n], 1.4) * (0.8 + 0.1 * i), i * 0.09)
    return P.peak1(out)


def chord_bells(notes=("C5", "E5", "G5", "C6"), d=2.4):
    out = np.zeros(int(d * SR), np.float32)
    for n in notes:
        P.place_in(out, bell(NOTE[n], d), 0)
    return P.peak1(out)


def boom():
    """A demolition: a saturated low thump with a crackle (heard on phones)."""
    t = np.arange(int(0.9 * SR)) / SR
    body = np.sin(2 * np.pi * np.cumsum(42 + 120 * np.exp(-t / 0.04)) / SR) * P.env(t, 0.002, 0.25)
    n = np.random.default_rng(4).standard_normal(len(t)).astype(np.float32)
    crack = P.band(n, 600, 5000) * P.env(t, 0.001, 0.05)
    rumble = P.band(n, 80, 600) * P.env(t, 0.01, 0.35) * 0.6
    return P.peak1(np.tanh(2.0 * (body + 0.5 * crack + rumble)))


def music(length, finale):
    """The Jingle Bells chorus as a music box with a plucked bass and sleigh bells on the beat, laid so that its
    last C lands on `finale` (the short's second); quiet under his voice, opening up on the finale."""
    bpm = 132.0
    q = 60 / bpm
    notes, at = [], 0.0
    for name, beats in REFRAO * 3:
        notes.append((at, name, beats))
        at += beats * q
    total = at
    shift = finale - (total - 4 * q)  # the last note (C, 4 beats) starts on the finale
    out = np.zeros(int((length + 0.1) * SR), np.float32)
    for t, name, beats in notes:
        s = t + shift
        if 0 <= s < length:
            P.place_in(out, 0.55 * music_box(NOTE[name], 1.4 if beats < 4 else 2.4), s)
    bars = int(total / (4 * q))
    for b in range(bars):
        s = b * 4 * q + shift
        nm = BAIXO[b % len(BAIXO)]
        for beat in (0, 2):
            if 0 <= s + beat * q < length:
                P.place_in(out, 0.28 * pluck(NOTE[nm]), s + beat * q)
    beats = int(total / q)
    for b in range(beats * 2):
        s = b * q / 2 + shift
        if 0 <= s < length - 0.05 and s < finale + 0.01:
            P.place_in(out, (0.16 if b % 2 == 0 else 0.09) * sleigh(0.15, b % 7), s)
    return out


def sons(ctx):
    clock = ctx.clock
    L = clock.length
    fin = clock.starts[FINAL]
    out = []
    bed = music(L, fin + 0.02)
    env = np.ones(len(bed), np.float32) * 0.17  # under his voice
    i0 = int((fin - 0.4) * SR)
    env[i0:] = np.linspace(0.17, 1.0, len(env) - i0) ** 0.5
    env[: int(0.3 * SR)] = np.linspace(0.6, 0.17, int(0.3 * SR))  # a little louder under the hook's slam
    out.append((0.0, P.peak1(bed) * env, -12))
    # the hook: a thump and sleigh bells on the slam, the hat's bell
    out.append((0.0, HT.kick808(SR, 0.7, 2.4), -13))
    out.append((0.0, shake(0.5, 3), -15))
    out.append((0.46, bell(1568.0, 1.2), -18))
    # the instructions: a pop as each row lands, the flips' whooshes, the ticks
    out.append((1.95, P.whoosh(0.35), -20))
    for fl in FLIPS[1:]:
        out.append((T(fl, FLIP) - 0.05, P.whoosh(0.3), -19))
    out.append((T(FLIPS[1], FLIP), "pop", -15))
    # the demolitions and the hat coming back
    for j, t in enumerate(DEMOS):
        out.append((T(t, DEMO), boom(), -9 if j < 2 else -14))
        if j == 0:
            out.append((T(t, DEMO), "pop", -16))
    for t in LANDS:
        out.append((T(t, DEMO), bell(2093.0, 1.4), -15))
    out.append((T(LANDS[0], DEMO) + 0.02, "pop", -17))
    out.append((T(BONITINHO, DEMO), twinkle(), -14))
    # the wipes
    for c in (clock.starts[SORT], clock.starts[FIM]):
        out.append((c - 0.26, P.whoosh(0.45), -13))
        out.append((c - 0.2, shake(0.55, int(c)), -15))
    # the draw: its own ticks and landings are in the live's sound; a bell on each landing, the balance
    for t, _ in S["sort_sparks"]:
        out.append((t, bell(2637.0, 1.0), -21))
    e0 = T(EQUILIBRADO, SORT) - 0.1
    out.append((e0, P.whoosh(0.4), -16))
    out.append((e0 + 0.6, P.ding(1318.5, 1.2), -15))
    for t in (MAIOR, MENOR, MEIO):
        out.append((T(t, SORT), "pop", -15))
    # the credits: the ribbon, the calendar's page, the crowd
    out.append((T(CREDITOS, FIM) - 0.05, shake(0.5, 9), -14))
    out.append((T(DEZEMBRO, FIM), bell(1760.0, 1.2), -15))
    out.append((T(TORCIDA, FIM), P.crowd(clock.starts[FINAL] - T(TORCIDA, FIM) + 1.6), -15))
    out.append((T(CHEIA, FIM), "palmas", -14))
    out.append((T(CHEIA, FIM), P.pops(6, 0.5), -18))
    # FELIZ NATAL
    out.append((fin, HT.kick808(SR, 1.0, 2.4), -9))
    out.append((fin, chord_bells(), -11))
    out.append((fin + 0.27, bell(2093.0, 1.4), -15))
    return out
