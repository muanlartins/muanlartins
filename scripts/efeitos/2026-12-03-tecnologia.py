"""Tecnologia da live (2026-12-03): a Pix on the live turns into presents for the Christmas tree (Luan, 12-04: the
Pix's voice must be heard, "a edição mostrando a arquibancada indo pegar os presentes poderia ser consideravelmente
melhor").

- **The stand's moment** (1002.8-1011.85 and 1221.75-1236.4, and the teaser): a camera of our own over the live's
  stand that follows the sleigh in, the presents falling and the elves carrying them to the tree (`follow_clip`,
  keyframes from the live's frames), the Pix's band as the live showed it under it while its voice plays (the voice
  itself, from the narrator's cache, is the roteiro's "sons": the live's Pix track wasn't recorded), each step named
  as it happens (the same chips as his explanation), sleigh bells, the presents' pops and a ding at the tree.
- **The susto** (1011.85-1023.95): the band he's reading, big over the site, "500 reais" lit; "pelos 500 reais"
  its PIX · R$ 1,01 circled and the stamp FOI R$ 1,01.
- **The idea** (1187.65-1196.2): the three steps as chips popping as he says them.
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


C = _load("comum_1203", "2026-12-03-comum.py")
P, S = C.P, C.S

LIVE = ("Lives", "2026-12-03", "14-01-37 Live.mp4")
TEASER, INTRO, BANDA1, PALCO1, SUSTO, VOZ, CAIXA, QR, IDEIA, BANDA2, PALCO2 = range(11)

# the follow camera: live second → (centre x, crop width) in the live's 1920×1080, its bottom on the frame's
CAM1 = [(1002.8, 1450, 980), (1003.6, 1330, 900), (1004.5, 1150, 840), (1005.5, 1000, 760), (1006.5, 900, 680),
        (1007.6, 920, 680), (1008.6, 1080, 780), (1009.6, 1080, 920), (1011.85, 1000, 1040)]
CAM2 = [(1221.75, 1120, 1500), (1222.6, 1180, 1400), (1223.5, 1330, 1040), (1224.5, 1220, 900), (1225.5, 960, 820),
        (1226.5, 820, 760), (1227.5, 720, 700), (1229.6, 700, 700), (1230.5, 780, 740), (1231.5, 1040, 900),
        (1233.0, 1000, 1080), (1236.4, 1000, 1080)]
REGION = (840, 720)  # the follow camera's rows in the short: y 840-1560, 1080×720 (3:2)
BAND_Y = 1700  # the band's centre under it

PASSOS = ["1 · O PAPAI NOEL PASSA", "2 · JOGA OS PRESENTES", "3 · A TORCIDA LEVA PRA ÁRVORE"]
IDEIA_T = [1190.16, 1191.85, 1193.13]  # "Papai Noel passar", "jogar uns presentes", "a arquibancada"
PASSOS1 = [1002.8, 1003.3, 1006.3]  # the sleigh in, the present falling, the elf at the tree
PASSOS2 = [1222.4, 1223.8, 1226.9]
VOZ1, VOZ2 = (1001.45, 1001.45 + 10.32), (1223.15, 1223.15 + 6.36)
QUINHENTOS, PELOS = 1017.92, 1022.45


def _live():
    return S["ctx"].VIDEOS.joinpath(*LIVE)


def _win(path):
    return subprocess.run(["wslpath", "-w", str(path)], capture_output=True, text=True).stdout.strip()


def _grab(t, crop):
    x, y, w, h = crop
    raw = subprocess.run(["ffmpeg.exe", "-nostdin", "-v", "error", "-ss", f"{t:.3f}", "-i", _win(_live()),
                          "-frames:v", "1", "-vf", f"crop={w}:{h}:{x}:{y}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(h, w, 3).copy()


def _cam_at(keys, t):
    """The camera at live second t: smoothstep between keyframes."""
    if t <= keys[0][0]:
        return keys[0][1:]
    for (a, xa, wa), (b, xb, wb) in zip(keys, keys[1:]):
        if a <= t <= b:
            u = (t - a) / (b - a)
            u = u * u * (3 - 2 * u)
            return xa + (xb - xa) * u, wa + (wb - wa) * u
    return keys[-1][1:]


def follow_clip(nome, a, b, keys):
    """The live's picture from live second a to b at 60 fps, a 3:2 window sliding and zooming over the stand
    (keyframes `keys`), 1080×720, written once in the reel's Partes folder."""
    import hashlib
    ctx = S["ctx"]
    out = ctx.partes / f"{nome}-{hashlib.sha1(repr((a, b, keys, 1)).encode()).hexdigest()[:8]}.mp4"
    if out.exists():
        return out
    out.parent.mkdir(parents=True, exist_ok=True)
    W_, H_ = 1080, REGION[1]
    dec = subprocess.Popen(["ffmpeg.exe", "-nostdin", "-v", "error", "-hwaccel", "cuda", "-ss", f"{a:.3f}", "-t",
                            f"{b - a + 0.1:.3f}", "-i", _win(_live()), "-r", "60", "-f", "rawvideo", "-pix_fmt",
                            "rgb24", "-"], stdout=subprocess.PIPE)
    tmp = out.with_suffix(".tmp.mp4")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W_}x{H_}",
                            "-r", "60", "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-pix_fmt",
                            "yuv420p", str(tmp)], stdin=subprocess.PIPE)
    n = int(round((b - a) * 60))
    size = 1920 * 1080 * 3
    last = None
    for i in range(n):
        raw = dec.stdout.read(size)
        if len(raw) == size:
            last = np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3)
        cx, cw = _cam_at(keys, a + i / 60)
        ch = cw * H_ / W_
        x0 = min(max(cx - cw / 2, 0), 1920 - cw)
        y0 = 1080 - ch
        s = W_ / cw
        m = np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]])
        frame = cv2.warpAffine(last, m, (W_, H_), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        enc.stdin.write(frame.tobytes())
    enc.stdin.close()
    enc.wait()
    dec.kill()
    tmp.rename(out)
    return out


class Reader:
    """A 1080×720 clip's frames in order."""

    def __init__(self, path):
        self.path, self.proc, self.k, self.last = path, None, None, None

    def frame(self, k):
        if self.proc is None or k < self.k or k > self.k + 30:
            if self.proc:
                self.proc.kill()
            self.proc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{k / 60:.4f}", "-i", str(self.path), "-f",
                                          "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
            self.k = k
        n = 1080 * REGION[1] * 3
        while self.k <= k:
            raw = self.proc.stdout.read(n)
            if len(raw) < n:
                break
            self.last = np.frombuffer(raw, np.uint8).reshape(REGION[1], 1080, 3).copy()
            self.k += 1
        return self.last


def setup(ctx):
    C.setup(ctx)
    ck = ctx.clock
    S["follow"] = []
    for k, (a, b), keys in ((PALCO1, (1002.8, 1011.85), CAM1), (BANDA2, (1221.75, 1224.45), CAM2),
                            (PALCO2, (1224.45, 1236.4), CAM2), (TEASER, (1224.65, 1230.9), CAM2)):
        o0, o1 = ck.starts[k], ck.starts[k + 1]
        S["follow"].append((o0, o1, Reader(follow_clip(f"palco-{k}", a, a + (o1 - o0), keys))))
    band1 = _grab(1003.0, (540, 120, 1180, 210))
    band2 = _grab(1226.0, (790, 120, 680, 210))
    S["band1"], S["band2"] = band1, band2
    S["band1_s"] = _sprite(band1, 1000)
    S["band2_s"] = _sprite(band2, 760)
    S["band1_big"] = cv2.resize(band1, (1040, int(210 * 1040 / 1180)), interpolation=cv2.INTER_CUBIC)
    # when each band shows under the follow camera: (short from, short to, sprite)
    S["bands"] = [(ck.starts[PALCO1], C.T(VOZ1[1], PALCO1) + 0.4, S["band1_s"]),
                  (C.T(1222.3, BANDA2), C.T(VOZ2[1], PALCO2) + 0.4, S["band2_s"]),
                  (ck.starts[TEASER], ck.starts[TEASER + 1], S["band2_s"])]
    S["passos"] = [P.label_plate(p, size=72) for p in PASSOS]
    S["qual"] = P.label_plate("QUAL É A IDEIA?", size=84, fill=(255, 201, 60), ink=ctx.cores["noite"])
    S["qual_t"] = C.T(1188.4, IDEIA)
    S["passos_on"] = [P.label_plate(p, size=60, fill=(255, 201, 60), ink=ctx.cores["noite"]) for p in PASSOS]
    S["ideia"] = [C.T(t, IDEIA) for t in IDEIA_T]
    S["evento"] = [(ck.starts[PALCO1], ck.starts[PALCO1 + 1], [C.T(t, PALCO1) for t in PASSOS1]),
                   (ck.starts[BANDA2], ck.starts[PALCO2 + 1],
                    [C.T(PASSOS2[0], BANDA2)] + [C.T(t, PALCO2) for t in PASSOS2[1:]])]
    S["foi"] = P.stamp_sprite(["FOI R$ 1,01"], size=120, angle=-8)
    S["t"] = {"quinhentos": C.T(QUINHENTOS, SUSTO), "pelos": C.T(PELOS, SUSTO)}


def _sprite(rgb, width):
    """A band grabbed from the live, as a sprite with a thin shadow, `width` wide."""
    h = int(rgb.shape[0] * width / rgb.shape[1])
    im = cv2.resize(rgb, (width, h), interpolation=cv2.INTER_AREA if width < rgb.shape[1] else cv2.INTER_CUBIC)
    rgba = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    from PIL import Image
    return np.array(P.shadowed(Image.fromarray(rgba)))


def antes(f, o, ctx):
    y0, h = REGION
    for o0, o1, reader in S["follow"]:
        if o0 <= o < o1:
            f[ctx.CAM_H:] = ctx.cores["klein_escuro"]
            f[y0:y0 + h] = reader.frame(int(round((o - o0) * ctx.FPS)))
            cv2.line(f, (0, y0 + h), (ctx.W, y0 + h), ctx.cores["klein_claro"], 4)
            break
    if ctx.clock.starts[SUSTO] <= o < ctx.clock.starts[SUSTO + 1]:
        _susto(f, o, ctx)
    return f


def _susto(f, o, ctx):
    """The band he's reading, big over the site darkened; "500 reais" lit; "pelos 500 reais" PIX · R$ 1,01
    circled."""
    t = S["t"]
    game = f[ctx.CAM_H:]
    game[:] = (game.astype(np.float32) * 0.35).astype(np.uint8)
    band = S["band1_big"].copy()
    k = 1040 / 1180
    if o >= t["quinhentos"]:  # "William mandou 500 reais" underlined in fire
        a = min(1.0, (o - t["quinhentos"]) / 0.2)
        x1 = int(168 * k + (840 - 168) * k * a)
        cv2.line(band, (int(168 * k), int(138 * k)), (x1, int(138 * k)), (255, 106, 26), 7, cv2.LINE_AA)
    bh = band.shape[0]
    cy = 1080
    yb = cy - bh // 2
    x0 = (ctx.W - 1040) // 2
    f[yb:yb + bh, x0:x0 + 1040] = band
    if o >= t["pelos"]:
        x = o - t["pelos"]
        r = int(110 * (0.7 + 0.3 * P.ease_out(min(1.0, x / 0.2))))
        cx, cyy = x0 + int(238 * k), yb + int(48 * k)
        cv2.ellipse(f, (cx, cyy), (r + 20, int(r * 0.42)), -4, 0, 360 * min(1.0, x / 0.25), (214, 32, 40), 9,
                    cv2.LINE_AA)
        P.stamp_in(f, S["foi"], ctx.W / 2, 1300, o, t["pelos"] + 0.15)


def depois(f, o, ctx):
    # the bands under the follow camera
    for a, b, spr in S["bands"]:
        if a <= o < b:
            x = o - a
            al = min(1.0, x / 0.25) * (1 - max(0.0, (o - (b - 0.3)) / 0.3))
            P.blit(f, spr, ctx.W / 2, BAND_Y + 30 * (1 - P.ease_out(min(1.0, x / 0.3))), 1.0, al)
    # the steps as they happen, the current one gold
    for a, b, ts in S["evento"]:
        if a <= o < b:
            cur = max((i for i, t in enumerate(ts) if o >= t), default=None)
            if cur is not None:
                x = o - ts[cur]
                spr = S["passos_on"][cur]
                P.blit(f, spr, ctx.W / 2, REGION[0] + 110 - 20 * (1 - P.ease_out(min(1.0, x / 0.2))),
                       0.9 + 0.1 * P.back(min(1.0, x / 0.2)), min(1.0, x / 0.1))
    # the idea, step by step
    if ctx.clock.starts[IDEIA] <= o < ctx.clock.starts[IDEIA + 1]:
        q = S["qual_t"]
        if q <= o < S["ideia"][0] + 0.25:
            x = o - q
            P.blit(f, S["qual"], ctx.W / 2, 1110, 0.85 + 0.15 * P.back(min(1.0, x / 0.22)),
                   min(1.0, x / 0.1) * (1 - max(0.0, (o - S["ideia"][0]) / 0.25)))
        for i, t in enumerate(S["ideia"]):
            if o >= t:
                x = o - t
                P.blit(f, S["passos"][i], ctx.W / 2, 980 + 140 * i - 30 * (1 - P.ease_out(min(1.0, x / 0.2))),
                       0.85 + 0.15 * P.back(min(1.0, x / 0.22)), min(1.0, x / 0.1))
    return f


def sons(ctx):
    ck = ctx.clock
    out = [(ck.starts[PALCO1] - 0.3, C.bells(2.6), -15), (C.T(1222.3, BANDA2), C.bells(3.0, seed=4), -15),
           (ck.starts[TEASER] + 0.05, C.bells(2.0, seed=5), -17)]
    for _a, _b, ts in S["evento"]:
        out += [(ts[1], P.pops(3, 0.5), -15), (ts[2], P.ding(1318.5, 0.8), -15)]
    for t in S["ideia"]:
        out.append((t, P.pops(1, 0.2), -13))
    out.append((S["qual_t"], P.whoosh(0.4), -14))
    out += [(S["t"]["pelos"] + 0.1, P.buzzer(), -15), (S["t"]["pelos"] + 0.15, P.pops(2, 0.3), -14)]
    return out
