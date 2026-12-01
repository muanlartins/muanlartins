"""Palhaçadas da live (2026-11-30): a live of private matches with the viewers where Luan narrated from the side,
and the speed flip he had finally learned (Luan, 12-01: palhaçadas = the pipoquinha, the pausa técnica and the speed
flip, "apenas os speed flips, como se fosse um montage", "edição rica").

- **Pipoquinha** (hook, 4792.1-4798.0): "uma pipoquinha fresquinha acabou de chegar, porque isso aqui é cinema" with a
  real popcorn bucket in his hands, under the title NARRADOR / PROFISSIONAL. On "pipoquinha" the bucket pops: kernels
  burst out of it and rain down, a crackle of pops; on "cinema" the reel turns into a film: letterbox bars slide in,
  a warm grade, grain, gate weave and flicker, "UM FILME DE LUAN MARTINS" on the lower bar, a projector rattling and a
  deep cinematic "braaam".
- **Pausa técnica** (3599.3-3604.2): "a gente precisa de uma pausa técnica" and the game's half glitches into a TV's
  colour bars with PAUSA TÉCNICA, the 1 kHz test tone under it.
- (3610.4-3617.0) "vamos fazer uma pausa técnica aqui, time" with the game really paused (his own pause menu, then
  the game's banner MUANLARTINS PAUSOU O JOGO), a referee's whistle; "isso aqui não é palco de RLCS": the plate
  PALCO DE RLCS lands and a red stroke crosses it out, a game show's buzzer.
- (3632.5-3634.4) "não fui eu que pausei, Luísa", the camera pushing in, then a record scratch: his face frozen grey,
  and the game's half rewinds to the banner (REPLAY), a ring drawn round MUANLARTINS, "dun dun duuun".
- **Speed flip** (94.1-98.5): "se liguem, porque agora eu sei fazer speed flip, JP, vou te mostrar", a riser into
- **the montage** (its own picture and sound, the roteiro's last stretch is "som": "mudo"): the three speed flips in a
  row from the training pack, Jogo.mp4 (clean, 1080 px) retimed here: each from the kickoff's go, the flip itself in
  slow motion (the game's sound slowed with it, the beat muffled), the touch on the ball at full speed with a flash,
  a punch and its number slamming in (1, 2, 3) while a meter fills a slot; the ball's flight to the first and the last
  goals fast-forwarded 4× with motion blur. On the third goal ("Head trick") the frame freezes, punches in, confetti
  bursts and "3 SPEED FLIPS / EM SEQUÊNCIA" stamps in over a crowd and the choir. Under it all a synthesised beat
  (120 bpm, 808, claps, hats) that drops on the cut into the montage.

Laid out for the montage: the whole frame is ours, the game's square in the middle on a blurred Klein-dark copy of
itself, SPEED FLIP and the meter above it. Everything drawn and synthesised here; no AI pictures. Helpers from
2026-11-24-palhacadas.py (stamps, plates, confetti, sounds) and 2026-11-20-hat-trick.py (808s, chime, riser).
"""
import hashlib
import importlib.util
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


P = _load("palhacadas_comum", "2026-11-24-palhacadas.py")
HT = _load("hat_trick_comum", "2026-11-20-hat-trick.py")
S = P.S  # P's helpers read S["ctx"]
SR = 48000

PIP, PAUSA, PAUSA2, NAOFUI, REPLAY, LINHA, MONT = range(7)

# ---- live seconds, from --palavras (whisper snapped to the mic) and sheets 0.1 s apart
PIPOQUINHA = 4792.87  # "pipoquinha": the bucket pops
POP_END = 4794.75
CINEMA = 4796.0  # "cinema" (whisper on a short window lost it; the mic and a 2.5 s window put it here)
BUCKET = (905, 640)  # the popcorn bucket in his hands, in the short (the camera's half), at that moment
PAUSA_T = 3602.79  # "pausa técnica." (the first): the TV card
PAUSA2_T = 3611.10  # "pausa" (the second): the whistle
PALCO = 3615.58  # "palco de RLCS"
RLCS = 3616.45  # the stroke
LUISA_END = 3634.41  # the stretch's end: "…pausei, Luísa"
SPEEDFLIP = 96.15  # "flip" (the mic: "speed" 95.9, "flip" 96.15-96.65, "JP" 96.75)
JP = 96.75

# ---- the montage, from Jogo.mp4 (clean game): (live from, live to, speed); speed 0 holds `from` for `to` seconds.
# Sheets 0.1 s apart (Live.mp4 at 138-162): the kickoff's go (the ball's glow pops) at 138.30 / 149.30 / 154.72, the
# speed flip (jump, diagonal flip, cancel) 138.62-139.47 / 149.70-150.47 / 155.05-155.85, the touch on the ball at
# 139.95 / 151.05 / 156.45; goals at 146.20 (the green explosion) and 161.40 ("Head trick"); the second attempt's
# ball went up the side wall and the pack reset at 154.0 without a goal on screen.
SEG = [(138.30, 138.62, 1), (138.62, 139.47, 0.4), (139.47, 140.12, 1), (140.12, 145.92, 4), (145.92, 146.45, 1),
       (149.30, 149.70, 1), (149.70, 150.47, 0.5), (150.47, 151.32, 1),
       (154.72, 155.05, 1), (155.05, 155.85, 0.35), (155.85, 156.60, 1), (156.60, 161.12, 4), (161.12, 161.45, 1),
       (161.45, 2.4, 0)]
HITS = [139.95, 151.05, 156.45]
GOALS = [146.20, 161.40]
GOS = [138.30, 149.30, 154.72]
SRC0, SRC1 = 138.20, 161.70  # what's decoded
GY = 420  # the game's square in the montage: rows GY..GY+1080
SQ = 1080
CAR = (540, 650)  # the car at the kickoff, in the square: the slow motion's zoom centre
FPS = 60


# ---------------------------------------------------------------------------------------------------- the plan


def plan():
    """[(montage frame) → (source live second, kind)], kinds n / slow / ff / freeze, and each segment's frames."""
    out, segs = [], []
    for a, b, speed in SEG:
        if speed == 0:
            n = int(round(b * FPS))
            k0 = len(out)
            out += [(a, "freeze")] * n
        else:
            n = int(round((b - a) / speed * FPS))
            k0 = len(out)
            kind = "n" if speed == 1 else "slow" if speed < 1 else "ff"
            out += [(a + i / FPS * speed, kind) for i in range(n)]
        segs.append((k0, len(out), a, b, speed))
    return out, segs


def mt(live):
    """The montage's second showing live second `live` (the first frame at or past it, outside fast-forwards)."""
    frames, _ = S["plan"]
    for k, (s, kind) in enumerate(frames):
        if kind != "ff" and s >= live - 1e-6:
            return k / FPS
    return len(frames) / FPS


def montage_length():
    return len(plan()[0]) / FPS


# ---------------------------------------------------------------------------------------------------- the clip


def build_clip(ctx):
    """The montage's game square, retimed: Jogo.mp4's middle 1000×1000 (above the HUD's hint at the bottom left) at
    1080×1080, written once (named by its recipe)."""
    frames, _ = S["plan"]
    sync = S["sync"]
    recipe = repr((SEG, SRC0, SRC1, sync, "1000@460,10")).encode()
    out = ctx.partes / f"montagem-{hashlib.sha1(recipe).hexdigest()[:8]}.mp4"
    if out.exists():
        return out
    out.parent.mkdir(parents=True, exist_ok=True)
    game = next((ctx.VIDEOS / "Lives" / "2026-11-30").glob("* Jogo.mp4"))
    win = subprocess.run(["wslpath", "-w", str(game)], capture_output=True, text=True).stdout.strip()
    j0 = SRC0 + sync
    dec = subprocess.Popen(["ffmpeg.exe", "-nostdin", "-v", "error", "-hwaccel", "cuda", "-ss", f"{j0:.3f}", "-t",
                            f"{SRC1 - SRC0:.3f}", "-i", win, "-vf", "crop=1000:1000:460:10,scale=1080:1080:flags=lanczos", "-f", "rawvideo",
                            "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    tmp = out.with_suffix(".tmp.mp4")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{SQ}x{SQ}",
                            "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "13", "-pix_fmt",
                            "yuv420p", str(tmp)], stdin=subprocess.PIPE)
    size = SQ * SQ * 3
    buf, nxt = {}, 0

    def get(i):
        nonlocal nxt
        i = max(0, i)
        while nxt <= i:
            raw = dec.stdout.read(size)
            if len(raw) < size:
                return buf[max(buf)] if buf else np.zeros((SQ, SQ, 3), np.uint8)
            buf[nxt] = np.frombuffer(raw, np.uint8).reshape(SQ, SQ, 3)
            nxt += 1
        return buf[i] if i in buf else buf[min(buf, key=lambda k: abs(k - i))]

    for s, kind in frames:
        q = (s - SRC0) * FPS
        if kind == "slow":
            i = int(math.floor(q))
            w = q - i
            f = (get(i).astype(np.float32) * (1 - w) + get(i + 1).astype(np.float32) * w).astype(np.uint8)
        elif kind == "ff":
            i = int(round(q))
            f = np.mean([get(i + d).astype(np.float32) for d in range(4)], axis=0).astype(np.uint8)
        else:
            f = get(int(round(q)))
        lo = int(math.floor(q)) - 2
        for k in [k for k in buf if k < lo]:
            del buf[k]
        enc.stdin.write(np.ascontiguousarray(f).tobytes())
    enc.stdin.close()
    enc.wait()
    dec.kill()
    tmp.rename(out)
    return out


class Reader:
    """The clip's frames in order (reopened with a seek when asked to go back or far ahead)."""

    def __init__(self, path):
        self.path, self.proc, self.k = path, None, None
        self.last = None

    def open(self, k):
        if self.proc:
            self.proc.kill()
        self.proc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{k / FPS:.4f}", "-i", str(self.path), "-f",
                                      "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        self.k = k

    def frame(self, k):
        if self.proc is None or k < self.k or k > self.k + 30:
            self.open(k)
        while self.k <= k:
            raw = self.proc.stdout.read(SQ * SQ * 3)
            if len(raw) < SQ * SQ * 3:
                break
            self.last = np.frombuffer(raw, np.uint8).reshape(SQ, SQ, 3).copy()
            self.k += 1
        return self.last.copy()


# ---------------------------------------------------------------------------------------------------- sprites


def popcorn_sprite(rng, size=86):
    """A popped kernel: a few cream lobes with a warm shade and a thin dark edge."""
    im = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(im)
    c = size / 2
    lobes = [(c + rng.uniform(-14, 14) * size / 86, c + rng.uniform(-14, 14) * size / 86, rng.uniform(15, 23) * size / 86)
             for _ in range(rng.integers(4, 7))]
    for x, y, r in lobes:
        d.ellipse((x - r - 2, y - r - 2, x + r + 2, y + r + 2), fill=(120, 80, 30, 255))
    for x, y, r in lobes:
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 246, 222, 255))
    for x, y, r in lobes:
        d.ellipse((x - r * 0.55, y - r * 0.55 - r * 0.25, x + r * 0.35, y + r * 0.2), fill=(255, 255, 250, 255))
    d.ellipse((c - 9, c + 4, c + 7, c + 16), fill=(236, 170, 60, 255))  # the hull
    return np.array(im.filter(ImageFilter.GaussianBlur(0.6)))


def tv_card(ctx):
    """The game's half as a TV off the air: SMPTE-like colour bars with PAUSA TÉCNICA on a Klein plate."""
    w, h = ctx.W, ctx.GAME_H
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    bars = [(192, 192, 192), (192, 192, 0), (0, 192, 192), (0, 192, 0), (192, 0, 192), (192, 0, 0), (0, 0, 192)]
    bw = w / 7
    for i, c in enumerate(bars):
        d.rectangle((i * bw, 0, (i + 1) * bw, h * 0.67), fill=c)
    rev = [(0, 0, 192), (19, 19, 19), (192, 0, 192), (19, 19, 19), (0, 192, 192), (19, 19, 19), (192, 192, 192)]
    for i, c in enumerate(rev):
        d.rectangle((i * bw, h * 0.67, (i + 1) * bw, h * 0.75), fill=c)
    for i, c in enumerate([(0, 33, 76), (255, 255, 255), (50, 0, 106), (19, 19, 19), (9, 9, 9), (29, 29, 29)]):
        d.rectangle((i * w / 6, h * 0.75, (i + 1) * w / 6, h), fill=c)
    arr = np.array(img)
    plate = P.label_plate("PAUSA TÉCNICA", 92, fill=ctx.cores["klein"], ink=ctx.cores["branco"])
    P.blit(arr, plate, w / 2, h * 0.36)
    chip = P.label_plate("VOLTAMOS JÁ", 44)
    P.blit(arr, chip, w / 2, h * 0.36 + 150)
    return arr


def meter_sprites(ctx):
    """EM SEQUÊNCIA and three slots (0-3 filled), the hat-trick meter's look."""
    c = ctx.cores
    out = {}
    small = ctx.grotesk(40)
    label = "EM SEQUÊNCIA"
    lb = small.getbbox(label)
    sw, sh, sgap = 104, 38, 16
    lw = lb[2] - lb[0]
    for filled in range(4):
        w, h = lw + 22 + 3 * sw + 2 * sgap + 40, sh + 40
        img = Image.new("RGBA", (w, h))
        d = ImageDraw.Draw(img)
        ctx.plate(d, 0, 0, w, h, c["noite"] + (215,), cut=16)
        d.text((20, 20 + sh / 2), label, font=small, fill=c["branco"], anchor="lm")
        x = 20 + lw + 22
        for k in range(3):
            if k < filled:
                ctx.plate(d, x, 20, sw, sh, c["branco"] + (255,), cut=10)
                nb = ctx.grotesk(30)
                d.text((x + sw / 2, 20 + sh / 2), str(k + 1), font=nb, fill=c["klein"], anchor="mm")
            else:
                ctx.plate(d, x, 20, sw, sh, c["klein_claro"] + (255,), cut=10)
                ctx.plate(d, x + 3, 23, sw - 6, sh - 6, c["noite"] + (255,), cut=8)
            x += sw + sgap
        out[filled] = np.array(img)
    out["slot_x"] = [20 + lw + 22 + k * (sw + sgap) + sw / 2 - (lw + 22 + 3 * sw + 2 * sgap + 40) / 2 for k in range(3)]
    return out


def number_sprite(ctx, n, size=330):
    font = ctx.grotesk(size)
    s = str(n)
    b = font.getbbox(s)
    edge = 16
    w, h = b[2] - b[0] + 2 * edge + 60, b[3] - b[1] + 2 * edge + 60
    img = Image.new("RGBA", (w, h))
    sh = Image.new("RGBA", (w, h))
    ImageDraw.Draw(sh).text((30 + edge - b[0] + 8, 30 + edge - b[1] + 12), s, font=font, fill=(0, 0, 0, 170),
                            stroke_width=edge, stroke_fill=(0, 0, 0, 170))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    ImageDraw.Draw(img).text((30 + edge - b[0], 30 + edge - b[1]), s, font=font, fill=ctx.cores["branco"],
                             stroke_width=edge, stroke_fill=ctx.cores["klein_escuro"])
    return np.array(img)


def square_frame(ctx):
    """The square's mask (corners cut at 45°) and its Klein claro outline."""
    m = Image.new("L", (SQ, SQ))
    ctx.plate(ImageDraw.Draw(m), 0, 0, SQ, SQ, 255, cut=90)
    line = Image.new("RGBA", (SQ + 24, SQ + 24))
    d = ImageDraw.Draw(line)
    ctx.plate(d, 0, 0, SQ + 24, SQ + 24, ctx.cores["klein_claro"] + (255,), cut=96)
    ctx.plate(d, 8, 8, SQ + 8, SQ + 8, (0, 0, 0, 0), cut=90)
    return (np.array(m).astype(np.float32) / 255)[..., None], np.array(line)


def chip(ctx, text):
    return P.label_plate(text, 40, fill=ctx.cores["klein"], ink=ctx.cores["branco"])


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    S.clear()
    S["ctx"] = ctx
    W, H, CAM_H = ctx.W, ctx.H, ctx.CAM_H
    clock = ctx.clock
    import json
    known = json.loads((ctx.work / "sincronia.json").read_text())
    de = ctx.roteiro["trechos"][MONT]["de"]
    shift, lag = known.get(f"{de:.2f}-jogo") or known["94.06-jogo"]
    S["sync"] = round(shift - lag, 4)
    S["plan"] = plan()
    S["m0"] = clock.starts[MONT]
    S["clip"] = Reader(build_clip(ctx))
    rng = np.random.default_rng(30)
    # popcorn: kernels thrown up out of the bucket from "pipoquinha", falling with gravity
    S["pipocas"] = [popcorn_sprite(rng, int(rng.uniform(64, 104))) for _ in range(8)]
    o0, o1 = clock.out(PIPOQUINHA, PIP), clock.out(POP_END, PIP)
    S["kernels"] = []
    for i in range(34):
        t = o0 + (o1 - o0) * (i / 34) ** 1.3 + rng.uniform(-0.03, 0.03)
        ang = rng.uniform(-2.65, -1.35)  # up, mostly leftwards: the bucket is on the right
        sp = rng.uniform(700, 1500)
        S["kernels"].append(dict(t=t, x=BUCKET[0] + rng.uniform(-60, 60), y=BUCKET[1] + rng.uniform(-30, 10),
                                 vx=math.cos(ang) * sp, vy=math.sin(ang) * sp, rot=rng.uniform(0, 360),
                                 vr=rng.uniform(-400, 400), spr=int(rng.integers(8))))
    # the cinema
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    S["vinheta"] = (1 - 0.55 * np.clip(((x - W / 2) / (W * 0.62)) ** 2 + ((y - H / 2) / (H * 0.6)) ** 2, 0, 1))[..., None]
    font = ctx.grotesk(34)
    credit = Image.new("RGBA", (W, 80))
    d = ImageDraw.Draw(credit)
    text = "UM FILME DE LUAN MARTINS"
    spaced = " ".join(text)  # tracked out, as film credits are
    d.text((W / 2, 40), spaced, font=font, fill=(236, 230, 214, 255), anchor="mm")
    S["credito"] = np.array(credit)
    S["grao"] = [np.random.default_rng(k).normal(0, 1, (H // 2, W // 2)).astype(np.float32) for k in range(6)]
    # the TV card, PALCO DE RLCS, the replay's chip
    S["tv"] = tv_card(ctx)
    S["rlcs"] = P.label_plate("PALCO DE RLCS", 84)
    S["replay"] = chip(ctx, "REPLAY")
    # the montage's pieces
    S["titulo"] = ctx.title_sprite(["Speed flip"], 128)
    S["meter"] = meter_sprites(ctx)
    S["numeros"] = {n: number_sprite(ctx, n) for n in (1, 2, 3)}
    S["lenta"] = chip(ctx, "CÂMERA LENTA")
    S["rapido"] = chip(ctx, "ACELERADO 4×")
    S["gol"] = P.label_plate("GOL", 70)
    S["fim"] = P.label_plate("3 SPEED FLIPS|EM SEQUÊNCIA", 86)
    S["mask"], S["borda"] = square_frame(ctx)
    k = np.mgrid[0:H, 0:W]
    S["trelica"] = (((k[0] + k[1]) % 48 < 2) | ((k[0] - k[1]) % 48 < 2))[..., None]
    S["linhas"] = [(rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(0, 1)) for _ in range(46)]
    m = S["m0"]
    S["hits"] = [m + mt(h) for h in HITS]
    S["goals"] = [m + mt(g) for g in GOALS]
    S["gos"] = [m + mt(g) for g in GOS]
    _, segs = S["plan"]
    S["slow"] = [(m + k0 / FPS, m + k1 / FPS) for k0, k1, a, b, sp in segs if 0 < sp < 1]
    S["ff"] = [(m + k0 / FPS, m + k1 / FPS) for k0, k1, a, b, sp in segs if sp > 1]
    S["freeze"] = next(m + k0 / FPS for k0, k1, a, b, sp in segs if sp == 0)
    S["confete"] = P.confetti_plan(rng, 140, S["freeze"] + 0.12, 140, 940, GY + SQ - 60, burst=True)
    S["last_top"] = None
    S["replay_bottom"] = None
    print("  montagem:", {"hits": [round(x, 2) for x in S["hits"]], "gols": [round(x, 2) for x in S["goals"]],
                          "congela": round(S["freeze"], 2), "fim": round(clock.length, 2)})


# ---------------------------------------------------------------------------------------------------- the gags


def where(o, ctx):
    st = ctx.clock.starts
    return max(i for i in range(len(st) - 1) if st[i] <= o + 1e-9)


def T(live, k):
    return S["ctx"].clock.out(live, k)


def popcorn(f, o):
    g = 1900.0
    for p in S["kernels"]:
        x = o - p["t"]
        if x < 0 or x > 2.4:
            continue
        px = p["x"] + p["vx"] * x
        py = p["y"] + p["vy"] * x + 0.5 * g * x * x
        if py > S["ctx"].H + 60:
            continue
        sc = min(1.0, 0.3 + x / 0.08)
        P.blit(f, S["pipocas"][p["spr"]], px, py, sc, 1.0, p["rot"] + p["vr"] * x)


def cinema(f, o, c0, end):
    """The film look from c0: bars sliding in, warm grade, grain, gate weave and flicker, the credit."""
    x = o - c0
    if x < 0:
        return
    H, W = f.shape[:2]
    rng_k = int(o * FPS)
    img = f.astype(np.float32)
    # warm, a little crushed: teal shadows, amber highlights
    lum = img.mean(axis=2, keepdims=True) / 255
    img = img * np.array([1.07, 1.0, 0.86], np.float32) + (1 - lum) * np.array([-6, 4, 10], np.float32)
    img = (img - 128) * 1.08 + 128
    img *= S["vinheta"]
    img *= 1 + 0.035 * math.sin(o * 47.0) * math.sin(o * 13.0)  # the projector's flicker
    g = cv2.resize(S["grao"][rng_k % 6], (W, H), interpolation=cv2.INTER_NEAREST)
    img += g[..., None] * 11
    out = np.clip(img, 0, 255).astype(np.uint8)
    dy = int(round(2.0 * math.sin(o * 9.7) + 1.2 * math.sin(o * 23.1)))  # gate weave
    if dy:
        out = np.roll(out, dy, axis=0)
    if rng_k % 37 < 2:  # a scratch on the film now and then
        sx = 200 + (rng_k * 97) % 680
        out[:, sx:sx + 2] = np.clip(out[:, sx:sx + 2].astype(np.int16) + 60, 0, 255).astype(np.uint8)
    bar = int(round(170 * P.ease_out(x / 0.32)))
    if bar > 0:
        out[:bar] = 0
        out[H - bar:] = 0
    f[:] = out
    if x > 0.25:
        a = min(1.0, (x - 0.25) / 0.3)
        P.blit(f, S["credito"], W / 2, H - 85, 1.0, a)


def glitch(part, u, seed):
    """A TV losing its signal: rows torn sideways and the channels split, u 0-1."""
    rng = np.random.default_rng(seed)
    h = part.shape[0]
    out = part.copy()
    for _ in range(int(14 * u) + 2):
        y0 = int(rng.integers(0, h - 20))
        hh = int(rng.integers(8, 70))
        out[y0:y0 + hh] = np.roll(out[y0:y0 + hh], int(rng.integers(-160, 160) * u), axis=1)
    s = int(18 * u)
    if s:
        out[..., 0] = np.roll(out[..., 0], s, axis=1)
        out[..., 2] = np.roll(out[..., 2], -s, axis=1)
    return out


def tv(f, o, ctx):
    t0 = T(PAUSA_T, PAUSA)
    x = o - t0
    if x < 0:
        return
    bottom = f[ctx.CAM_H:]
    card = S["tv"]
    k = int(o * FPS)
    if x < 0.12:  # the signal breaking up into the card
        u = x / 0.12
        bottom[:] = glitch(bottom if u < 0.5 else card, 1.0 - abs(u - 0.5), k)
    else:
        noise = np.random.default_rng(k).normal(0, 5, card.shape[:2]).astype(np.float32)[..., None]
        bottom[:] = np.clip(card.astype(np.float32) + noise, 0, 255).astype(np.uint8)
        if k % 47 < 2:
            bottom[:] = glitch(bottom, 0.4, k)


def rlcs(f, o, ctx):
    t0, t1 = T(PALCO, PAUSA2), T(RLCS, PAUSA2)
    end = ctx.clock.starts[PAUSA2 + 1]
    if not t0 <= o < end + 0.05:
        return
    y = ctx.CAM_H + 610
    P.stamp_in(f, S["rlcs"], ctx.W / 2, y, o, t0)
    x = o - t1
    if x >= 0:  # the red stroke, drawn left to right in 0.12 s
        w = S["rlcs"].shape[1] - 50
        u = P.ease_out(x / 0.12)
        x0 = ctx.W / 2 - w / 2
        cv2.line(f, (int(x0), y + 30), (int(x0 + w * u), y - 26), (214, 32, 40), 18, cv2.LINE_AA)


def replay(f, o, ctx):
    """The record scratch: his face frozen grey (the last frame of "…Luísa"), the game rewinding to the banner."""
    t0, t1 = ctx.clock.starts[REPLAY], ctx.clock.starts[REPLAY + 1]
    CAM_H, W = ctx.CAM_H, ctx.W
    x = o - t0
    top = S["last_top"]
    if top is not None:
        grey = cv2.cvtColor(top, cv2.COLOR_RGB2GRAY)
        g = np.repeat(grey[..., None], 3, axis=2).astype(np.float32)
        tint = g * np.array([0.98, 1.0, 1.06], np.float32)
        z = 1.0 + 0.06 * P.ease_out(x / (t1 - t0))
        tint = P.warp(tint, z, W / 2, CAM_H * 0.42)
        f[:CAM_H] = np.clip(tint, 0, 255).astype(np.uint8)
    bottom = f[CAM_H:]
    if x >= HOLD:  # the tape stops on the banner and holds there (it fades from the game at ~3613)
        if S.get("replay_bottom") is None:
            S["replay_bottom"] = bottom.copy()
        bottom[:] = S["replay_bottom"]
    cx, cy, rx, ry = RING
    z = 1 + 0.32 * P.ease_out((x - 0.3) / 0.6)  # pushing in on the banner once the tape stops
    bottom[:] = P.warp(bottom, z, cx, cy - CAM_H)
    if x < 0.3:  # the tape rewinding
        u = 1 - x / 0.3
        k = int(o * FPS)
        bottom[:] = glitch(bottom, 0.7 * u, k)
        rows = (np.arange(bottom.shape[0]) + int(x * 2400)) % 140 < 6
        bottom[rows] = np.clip(bottom[rows].astype(np.int16) + 90, 0, 255).astype(np.uint8)
    # a ring drawn round MUANLARTINS once the tape stops
    if x > 0.45:
        u = P.ease_out((x - 0.45) / 0.3)
        rx, ry = int(rx * z), int(ry * z)
        cv2.ellipse(f, (cx, cy), (rx, ry), -4, -90, -90 + 360 * u, (214, 32, 40), 10, cv2.LINE_AA)
    blink = (int(x * 3) % 2 == 0)
    P.blit(f, S["replay"], 190, CAM_H + 70, 1.0, 1.0 if blink else 0.55)
    flash = 0.9 * math.exp(-x / 0.05)
    P.flash(f, flash)


HOLD = 0.5  # s into the replay: the frame it freezes on
RING = (300, 1268, 245, 60)  # MUANLARTINS in the replay's lower half (baixo [480, 80, 1280, 720]): x y rx ry


def montage(f, o, ctx):
    W, H = ctx.W, ctx.H
    m0 = S["m0"]
    k = int(round((o - m0) * FPS))
    g = S["clip"].frame(k)
    # the background: the same picture, tiny then blown up (a cheap heavy blur), darkened into Klein night
    small = cv2.resize(g, (27, 48), interpolation=cv2.INTER_AREA)
    bg = cv2.resize(small, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    bg = bg * 0.32 + np.array(ctx.cores["noite"], np.float32) * 0.55
    bg = np.where(S["trelica"], bg + 14, bg)
    out = np.clip(bg, 0, 255).astype(np.uint8)
    # the square: zoom (slow motion, punches), shake, flashes
    z, cx, cy, dx, dy = 1.0, SQ / 2, SQ / 2, 0.0, 0.0
    for a, b in S["slow"]:
        if a <= o < b:
            u = (o - a) / (b - a)
            z *= 1 + 0.24 * (P.ease_out(u / 0.35) if u < 0.65 else 1 - P.ease_out((u - 0.65) / 0.35))
            cx, cy = CAR
    for h in S["hits"]:
        x = o - h
        z *= 1 + P.kick(x, 0.14, 0.1)
        if 0 <= x < 0.5:
            a = 18 * math.exp(-x / 0.1)
            dx += a * math.sin(2 * math.pi * 19 * x + 1.3)
            dy += a * math.cos(2 * math.pi * 23 * x)
    z *= 1 + P.kick(o - m0, 0.16, 0.12)
    fr = S["freeze"]
    if o >= fr:
        z *= 1 + 0.12 * P.ease_out((o - fr) / 0.18)
        cx, cy = SQ / 2, SQ * 0.45
    if abs(z - 1) > 1e-3 or dx or dy:
        z *= 1 + (abs(dx) + abs(dy)) / 400
        g = P.warp(g, z, cx, cy, dx, dy)
    for a, b in S["slow"]:  # speed lines rushing at the car in the slow motion
        if a <= o < b:
            u = (o - a) / (b - a)
            P.speed_lines(g, o, min(1, u / 0.15, (1 - u) / 0.15) * 0.8, CAR[0], CAR[1])
    for a, b in S["ff"]:
        if a <= o < b:  # fast forward: a cool cast and scanlines
            g = (g.astype(np.float32) * np.array([0.9, 0.98, 1.1], np.float32)).clip(0, 255).astype(np.uint8)
            g[::4] = (g[::4] * 0.8).astype(np.uint8)
    if o >= fr:  # the freeze: colour draining a little, a vignette
        u = min(1.0, (o - fr) / 0.3)
        grey = g.mean(axis=2, keepdims=True)
        g = (g * (1 - 0.35 * u) + grey * 0.35 * u).astype(np.uint8)
    a = 0.0
    for h in S["hits"]:
        x = o - h
        if 0 <= x < 0.6:
            a = max(a, 0.62 * min(1, x / 0.02 + 0.4) * math.exp(-x / 0.08))
    for gl in S["goals"]:
        x = o - gl
        if 0 <= x < 0.6:
            a = max(a, 0.6 * math.exp(-x / 0.1))
    for st in S["gos"][1:]:
        x = o - st
        if 0 <= x < 0.3:
            a = max(a, 0.5 * math.exp(-x / 0.05))
    x = o - m0
    a = max(a, 0.9 * math.exp(-x / 0.06) if x >= 0 else 0)
    P.flash(g, a)
    region = out[GY:GY + SQ]
    region[:] = (g.astype(np.float32) * S["mask"] + region.astype(np.float32) * (1 - S["mask"])).astype(np.uint8)
    P.blit(out, S["borda"], W / 2, GY + SQ / 2)
    f[:] = out


def montage_top(f, o, ctx):
    """What sits over the montage: the title, the meter, the chips, the numbers, the end's stamp and confetti."""
    W = ctx.W
    m0, fr = S["m0"], S["freeze"]
    x = o - m0
    drop = P.back(x / 0.35)
    P.blit(f, S["titulo"], W / 2, 175 - 200 * (1 - drop), 1.0, min(1, x / 0.15))
    filled = sum(o >= h for h in S["hits"])
    meter = S["meter"][filled]
    pulse = 1.0
    if filled:
        xh = o - S["hits"][filled - 1]
        pulse = 1 + P.kick(xh, 0.12, 0.08)
    P.blit(f, meter, W / 2, 330 - 200 * (1 - drop), pulse, min(1, x / 0.15))
    for a, b in S["slow"]:
        if a <= o < b:
            P.blit(f, S["lenta"], 250, GY + 70, 1.0, min(1, (o - a) / 0.1, (b - o) / 0.1))
    for a, b in S["ff"]:
        if a <= o < b:
            blink = 1.0 if int((o - a) * 4) % 2 == 0 else 0.6
            P.blit(f, S["rapido"], 270, GY + 70, 1.0, blink)
    for n, h in enumerate(S["hits"], 1):
        xh = o - h
        if 0 <= xh < 0.75:
            sc = 1 + 0.9 * (1 - P.ease_out(xh / 0.12)) if xh < 0.12 else 1.0
            al = 1.0 if xh < 0.55 else 1 - (xh - 0.55) / 0.2
            P.blit(f, S["numeros"][n], W / 2, GY + 330, sc, al)
    g1 = S["goals"][0]
    if 0 <= o - g1 < 0.9 and o < S["gos"][1]:
        P.stamp_in(f, S["gol"], W / 2, GY + 300, o, g1, 1.0)
    if o >= fr:
        P.draw_confetti(f, o, S["confete"], 0, ctx.H)
        P.stamp_in(f, S["fim"], W / 2, GY + 780, o, fr + 0.1, 1.0)


def antes(f, o, ctx):
    k = where(o, ctx)
    if k == PIP:
        popcorn(f, o)
        cinema(f, o, T(CINEMA, PIP), ctx.clock.starts[PIP + 1])
    elif k == PAUSA:
        tv(f, o, ctx)
    elif k == NAOFUI:
        S["last_top"] = f[:ctx.CAM_H].copy()
    elif k == REPLAY:
        replay(f, o, ctx)
    elif k == MONT:
        montage(f, o, ctx)


def depois(f, o, ctx):
    k = where(o, ctx)
    if k == PAUSA2:
        rlcs(f, o, ctx)
    elif k == MONT:
        montage_top(f, o, ctx)


# ---------------------------------------------------------------------------------------------------- the sound


def kernel_pop(seed):
    """One kernel popping: a short dry crack."""
    rng = np.random.default_rng(seed)
    t = np.arange(int(0.05 * SR)) / SR
    x = P.band(rng.standard_normal(len(t)).astype(np.float32), 700, 5000) * np.exp(-t / 0.006)
    body = np.sin(2 * np.pi * rng.uniform(380, 620) * t) * np.exp(-t / 0.01)
    return P.peak1(x + 0.5 * body)


def whistle(d=0.55):
    """A referee's pea whistle: ~2.9 kHz trilled by the pea at ~38 Hz, breathy."""
    t = np.arange(int(d * SR)) / SR
    f = 2900 * (1 + 0.035 * np.sin(2 * np.pi * 38 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    air = P.band(np.random.default_rng(3).standard_normal(len(t)).astype(np.float32), 2000, 6000) * 0.15
    e = np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.05)
    return P.peak1((x * (0.75 + 0.25 * np.sin(2 * np.pi * 38 * t)) + air) * e)


def projector(d):
    """A film projector: the shutter's clatter at 24 frames a second over a motor's whirr."""
    t = np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(12)
    n = rng.standard_normal(len(t)).astype(np.float32)
    clicks = np.zeros_like(t)
    for k in range(int(d * 24)):
        i = int(k / 24 * SR)
        L = int(0.012 * SR)
        seg = n[i:i + L] * np.exp(-np.arange(min(L, len(t) - i)) / SR / 0.003)
        clicks[i:i + len(seg)] += seg
    whirr = np.sin(2 * np.pi * 96 * t) * 0.2 + P.band(n, 300, 900) * 0.25
    e = np.minimum(1, t / 0.15)
    return P.peak1((P.band(clicks.astype(np.float32), 900, 6000) + whirr) * e)


def braaam(d=1.6):
    """A deep cinematic brass hit: low brass in octaves with a boom."""
    out = np.zeros(int(d * SR), np.float32)
    for f0, g in ((55.0, 1.0), (110.0, 0.8), (164.8, 0.45), (220.0, 0.3)):
        out += g * P.brass(f0, d, tau=0.7)[:len(out)]
    t = np.arange(len(out)) / SR
    boom = np.sin(2 * np.pi * np.cumsum(45 + 60 * np.exp(-t / 0.05)) / SR) * P.env(t, 0.002, 0.5)
    return P.peak1(np.tanh(1.3 * P.peak1(out) + 0.8 * boom) * np.minimum(1, (d - t) / 0.3))


def tone1k(d):
    t = np.arange(int(d * SR)) / SR
    return (np.sin(2 * np.pi * 1000 * t) * np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.02)).astype(np.float32)


def static(d=0.15):
    t = np.arange(int(d * SR)) / SR
    n = np.random.default_rng(8).standard_normal(len(t)).astype(np.float32)
    return P.peak1(P.band(n, 1500, None) * np.minimum(1, (d - t) / 0.03))


def dun_dun_duuun():
    out = np.zeros(int(2.0 * SR), np.float32)
    for at, f0, d in ((0.0, 311.13, 0.22), (0.27, 311.13, 0.22), (0.54, 246.94, 1.2)):
        P.place_in(out, P.brass(f0, d), at)
        P.place_in(out, 0.6 * P.brass(f0 / 2, d), at)
    return P.peak1(out)


def kick(n=0.35):
    t = np.arange(int(n * SR)) / SR
    f = 48 + 110 * np.exp(-t / 0.03)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * P.env(t, 0.001, 0.12)
    click = P.band(np.random.default_rng(1).standard_normal(len(t)).astype(np.float32), 1500, 6000) * np.exp(-t / 0.004)
    return P.peak1(np.tanh(2.2 * body) + 0.4 * click)


def clap():
    t = np.arange(int(0.3 * SR)) / SR
    rng = np.random.default_rng(6)
    x = np.zeros_like(t)
    for k, dl in enumerate((0.0, 0.010, 0.021)):
        i = int(dl * SR)
        x[i:] += rng.standard_normal(len(t) - i) * np.exp(-t[:len(t) - i] / (0.01 if k < 2 else 0.09))
    return P.peak1(P.band(x.astype(np.float32), 900, 6000))


def hat(open_=False):
    t = np.arange(int((0.25 if open_ else 0.06) * SR)) / SR
    n = np.random.default_rng(2).standard_normal(len(t)).astype(np.float32)
    return P.peak1(P.band(n, 7000, None) * np.exp(-t / (0.08 if open_ else 0.015)))


def beat(d, bpm=120.0):
    """A hype beat: four-on-the-floor kick, claps on 2 and 4, hats on the eighths, an 808 note every bar."""
    out = np.zeros(int(d * SR), np.float32)
    q = 60 / bpm
    k, c, h, ho = kick(), clap(), hat(), hat(True)
    i = 0
    while i * q / 2 < d:
        at = i * q / 2
        if i % 2 == 0:
            P.place_in(out, 0.9 * k, at)
            if (i // 2) % 2 == 1:
                P.place_in(out, 0.55 * c, at)
            if (i // 2) % 4 == 0:
                P.place_in(out, 0.55 * HT.kick808(SR, 0.9, 2.0), at)
        P.place_in(out, (0.22 if i % 2 else 0.14) * (ho if i % 8 == 7 else h), at)
        i += 1
    return out


def montage_sound(ctx):
    """The montage's own track (montage seconds from 0): the beat (muffled through the slow motions, opening on each
    touch), the game's sound retimed with the picture (slowed and deep in slow motion, silent fast-forwarding, a tape
    whine there instead); the beat goes on through the freeze."""
    frames, segs = S["plan"]
    n = int(round(len(frames) / FPS * SR))
    m0 = S["m0"]
    # the game, retimed sample by sample along the plan
    live = next((ctx.VIDEOS / "Lives" / "2026-11-30").glob("* Live.mp4"))
    src = D.pcm(live, SRC0, SRC1 - SRC0, stream="0:a:2", channels=1)[:, 0]
    game = np.zeros(n, np.float32)
    for k0, k1, a, b, sp in segs:
        if sp == 0 or sp > 1:
            continue
        i0, i1 = int(k0 / FPS * SR), min(n, int(k1 / FPS * SR))
        pos = (a - SRC0) * SR + np.arange(i1 - i0) * sp
        seg = np.interp(pos, np.arange(len(src)), src).astype(np.float32)
        if sp < 1:
            seg = P.band(seg, None, 2500) * 1.3
        fade = min(int(0.01 * SR), len(seg) // 2)
        seg[:fade] *= np.linspace(0, 1, fade)
        seg[-fade:] *= np.linspace(1, 0, fade)
        game[i0:i1] = seg
    game = game / (np.percentile(np.abs(game), 99.5) + 1e-9)
    # the beat, muffled in the slow motions
    bed = beat(n / SR)  # on through the freeze, to the end
    muff = P.band(bed, None, 380) * 1.4
    w = np.zeros(len(bed), np.float32)
    for a, b in S["slow"]:
        i0, i1 = int((a - m0) * SR), int((b - m0) * SR)
        w[i0:i1] = 1
    w = np.convolve(w, np.ones(int(0.06 * SR)) / int(0.06 * SR), mode="same")
    bed = bed * (1 - w) + muff * w
    tail = int(0.3 * SR)
    bed[-tail:] *= np.linspace(1, 0, tail)
    track = np.zeros(n, np.float32)
    track[:len(bed)] += 0.55 * P.peak1(bed)
    track += 0.45 * game
    return P.peak1(np.tanh(2.2 * P.peak1(track)))  # saturated: denser, so it stands as loud as his voice


def sons(ctx):
    clock = ctx.clock
    m0, fr = S["m0"], S["freeze"]
    out = []
    # the hook: a thump on frame 0, the bucket popping, the film
    out.append((0.0, HT.kick808(SR, 0.7, 2.4), -12))
    o0 = clock.out(PIPOQUINHA, PIP)
    out.append((o0 - 0.02, "impact-boom", -16))
    for p in S["kernels"][::2]:
        out.append((p["t"], kernel_pop(int(p["t"] * 1000)), -19))
    c0 = clock.out(CINEMA, PIP)
    out.append((c0, braaam(), -11))
    out.append((c0 + 0.05, projector(clock.starts[PIP + 1] - c0 + 0.1), -22))
    # the TV card
    t0 = clock.out(PAUSA_T, PAUSA)
    out.append((t0, static(0.14), -16))
    out.append((t0 + 0.12, tone1k(clock.starts[PAUSA + 1] - t0 - 0.14), -24))
    # the real pause: the whistle; RLCS crossed out
    out.append((clock.out(PAUSA2_T, PAUSA2), whistle(0.6), -19))
    out.append((clock.out(PALCO, PAUSA2), "pop", -14))
    out.append((clock.out(RLCS, PAUSA2), P.slash(0.25), -16))
    out.append((clock.out(RLCS, PAUSA2) + 0.06, P.buzzer(0.5), -17))
    # "não fui eu que pausei": the record scratch, the rewind, dun dun duuun
    r0 = clock.starts[REPLAY]
    out.append((r0 - 0.06, P.scratch(), -11))
    out.append((r0 + 0.02, "rebobinar", -18))
    out.append((r0 + 0.42, dun_dun_duuun(), -13))
    # the speed flip line: a punch on "speedflip", a riser into the montage
    out.append((clock.out(SPEEDFLIP, LINHA), "impact-boom", -15))
    rs = clock.out(JP, LINHA)
    out.append((rs, HT.riser(SR, m0 - rs), -17))
    # the montage: its track, the drop, the touches, the goals, the freeze
    out.append((m0, montage_sound(ctx), 0))
    out.append((m0, "impact-boom", -6))
    for a, b in S["slow"]:
        out.append((a, P.whoosh(0.45), -13))
    for n, h in enumerate(S["hits"], 1):
        out.append((h, "impact-boom", -5))
        out.append((h, "hit", -8))
        out.append((h + 0.05, HT.chime(SR, (1046.5, 1318.5, 1568.0)[:n]), -11))
    for a, b in S["ff"]:
        out.append((a, "rebobinar", -16))
    out.append((S["goals"][0], "palmas", -14))
    out.append((fr, HT.kick808(SR, 1.2, 2.6), -5))
    out.append((fr, "impact-boom", -5))
    out.append((fr + 0.05, P.crowd(clock.length - fr), -7))
    out.append((fr + 0.08, "palmas", -7))
    out.append((fr + 0.15, "coro", -9))
    return out
