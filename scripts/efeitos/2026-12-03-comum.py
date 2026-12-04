"""What the 2026-12-03 reels share (bot, palhaçadas, tecnologia): the game retimed and zoomed from Jogo.mp4 (a replay
in slow motion, following a car), a chat message as a card in the channel's look, and their sounds (a gavel, sleigh
bells, a car's horn and indicator, a sad trombone). The stamps, confetti and the rest come from 2026-11-24's
palhaçadas (`P`), whose helpers read `S["ctx"]`.
"""
import hashlib
import importlib.util
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


P = _load("palhacadas_1124", "2026-11-24-palhacadas.py")
S = P.S
SR = 48000
FPS = 60
SQ = 1080
JOGO = ("Lives", "2026-12-03", "14-06-42 Jogo.mp4")


def setup(ctx):
    S.clear()
    S["ctx"] = ctx


def T(live, k=None):
    return S["ctx"].clock.out(live, k)


# ---------------------------------------------------------------------------------------------------- the game, retimed


def _decoder(a, d, scale=None):
    game = S["ctx"].VIDEOS.joinpath(*JOGO)
    win = subprocess.run(["wslpath", "-w", str(game)], capture_output=True, text=True).stdout.strip()
    vf = ["-vf", f"scale={scale[0]}:{scale[1]}"] if scale else []
    return subprocess.Popen(["ffmpeg.exe", "-nostdin", "-v", "error", "-hwaccel", "cuda", "-ss", f"{a:.3f}", "-t",
                             f"{d:.3f}", "-i", win, *vf, "-r", str(FPS), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                            stdout=subprocess.PIPE)


def red_track(a, d):
    """The red car's centre in each frame from a (Jogo.mp4 s), at 60 fps: the largest patch of car-body red in the
    middle of the picture (the replay's camera keeps the car it follows there), smoothed both ways; None where none."""
    w, h = 480, 270
    dec = _decoder(a, d, (w, h))
    out = []
    while len(raw := dec.stdout.read(w * h * 3)) == w * h * 3:
        f = np.frombuffer(raw, np.uint8).reshape(h, w, 3)
        hsv = cv2.cvtColor(f, cv2.COLOR_RGB2HSV)
        m = (((hsv[..., 0] <= 6) | (hsv[..., 0] >= 172)) & (hsv[..., 1] > 140) & (hsv[..., 2] > 90)).astype(np.uint8)
        m[:, :110] = m[:, 370:] = 0
        m[:50] = m[235:] = 0
        n, lab, st, cen = cv2.connectedComponentsWithStats(m)
        if n > 1:
            k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
            out.append((cen[k][0] * 4, cen[k][1] * 4) if st[k, cv2.CC_STAT_AREA] > 25 else None)
        else:
            out.append(None)
    dec.kill()
    pts = np.array([p if p else (np.nan, np.nan) for p in out], np.float64)
    for c in range(2):  # gaps filled from their neighbours, then smoothed forwards and backwards
        v = pts[:, c]
        ok = ~np.isnan(v)
        if ok.any():
            v[~ok] = np.interp(np.flatnonzero(~ok), np.flatnonzero(ok), v[ok])
        for order in (range(len(v)), reversed(range(len(v)))):
            acc = None
            for i in order:
                acc = v[i] if acc is None else acc + 0.12 * (v[i] - acc)
                v[i] = acc
    return pts


def game_clip(nome, mapa, n, crop, track=None, offset=(0, 0)):
    """A 1080×1080 clip of n frames of Jogo.mp4, written once (named by its recipe) in the reel's Partes folder.
    `mapa`: [(clip second, Jogo.mp4 second), …] (linear between, so a stretch can be slowed and then let go); `crop`
    (cx, cy, side) in Jogo.mp4's 1920×1080, or with `track` ("vermelho") its side only, centred on the red car (plus
    `offset`). Slow frames are blended from their two neighbours."""
    ctx = S["ctx"]
    recipe = repr((nome, mapa, n, crop, track, offset, 2)).encode()
    out = ctx.partes / f"{nome}-{hashlib.sha1(recipe).hexdigest()[:8]}.mp4"
    if out.exists():
        return out
    out.parent.mkdir(parents=True, exist_ok=True)
    us, js = zip(*mapa)
    a, b = min(js) - 0.05, max(js) + 0.1
    centres = red_track(a, b - a) if track else None
    dec = _decoder(a, b - a)
    tmp = out.with_suffix(".tmp.mp4")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{SQ}x{SQ}",
                            "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-pix_fmt",
                            "yuv420p", str(tmp)], stdin=subprocess.PIPE)
    size = 1920 * 1080 * 3
    buf, nxt = {}, 0

    def get(i):
        nonlocal nxt
        i = max(0, i)
        while nxt <= i:
            raw = dec.stdout.read(size)
            if len(raw) < size:
                return buf[max(buf)]
            buf[nxt] = np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3)
            nxt += 1
        return buf[i] if i in buf else buf[min(buf, key=lambda k: abs(k - i))]

    for k in range(n):
        j = float(np.interp(k / FPS, us, js))
        q = (j - a) * FPS
        i = int(math.floor(q))
        w = q - i
        f = get(i) if w < 0.02 else (get(i).astype(np.float32) * (1 - w) + get(i + 1).astype(np.float32) * w)
        if centres is not None:
            p = centres[min(len(centres) - 1, max(0, int(round(q))))]
            cx, cy, side = p[0] + offset[0], p[1] + offset[1], crop
        else:
            cx, cy, side = crop
        side = int(side)
        x0 = int(min(max(cx - side / 2, 0), 1920 - side))
        y0 = int(min(max(cy - side / 2, 0), 1080 - side))
        sq = cv2.resize(np.ascontiguousarray(f[y0:y0 + side, x0:x0 + side]), (SQ, SQ),
                        interpolation=cv2.INTER_CUBIC if side < SQ else cv2.INTER_AREA)
        enc.stdin.write(np.clip(sq, 0, 255).astype(np.uint8).tobytes())
        for old in [x for x in buf if x < i - 2]:
            del buf[old]
    enc.stdin.close()
    enc.wait()
    dec.kill()
    tmp.rename(out)
    return out


class Reader:
    """A clip's frames in order (reopened with a seek when asked to go back or far ahead)."""

    def __init__(self, path):
        self.path, self.proc, self.k, self.last = path, None, None, None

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


def replay_chrome(f, y0, o, t0, rotulo="REPLAY", lento=True):
    """Over a replayed square (rows y0..y0+1080): thin Klein bars top and bottom, a red dot with REPLAY on a plate,
    and "CÂMERA LENTA" when it's slowed."""
    ctx = S["ctx"]
    blink = (int((o - t0) * 2) % 2 == 0)
    im, d = P.pil_rgba(ctx.W, 120)
    font = ctx.grotesk(44)
    text = rotulo + ("  ·  CÂMERA LENTA" if lento else "")
    tw = P.text_w(font, text)
    ctx.plate(d, 40, 26, tw + 110, 72, ctx.cores["noite"] + (225,))
    if blink:
        d.ellipse((66, 48, 94, 76), fill=(230, 40, 50, 255))
    d.text((112, 62), text, font=font, fill=ctx.cores["branco"] + (255,), anchor="lm")
    P.blit(f, np.array(im), ctx.W / 2, y0 + 150, 1.0, min(1.0, (o - t0) / 0.15))  # under the captions' plate


# ---------------------------------------------------------------------------------------------------- a chat message


def chat_card(login, text, width=860):
    """A chat message as the stand shows it, in the channel's look: the Noite plate cut at 45°, the login in Klein
    claro over the message in Branco, wrapped."""
    ctx = S["ctx"]
    who, body = ctx.grotesk(40), ctx.grotesk(56)
    words, lines, line = text.split(), [], ""
    for w in words:
        if line and P.text_w(body, line + " " + w) > width - 120:
            lines.append(line)
            line = w
        else:
            line = (line + " " + w).strip()
    lines.append(line)
    lh = 70
    h = 40 + 52 + lh * len(lines) + 34
    w = min(width, max(P.text_w(body, x) for x in lines + [login]) + 120)
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (240,))
    d.rectangle((0, 0, 12, h - 30), fill=ctx.cores["klein_claro"] + (255,))
    d.text((48, 40), login, font=who, fill=ctx.cores["klein_claro"] + (255,))
    for i, x in enumerate(lines):
        d.text((48, 40 + 52 + i * lh), x, font=body, fill=ctx.cores["branco"] + (255,))
    return np.array(P.shadowed(im))


def card_in(f, spr, cx, cy, o, t0, t1):
    """A card popping up (from 90% with a little overshoot) and fading out at t1."""
    if not t0 - 0.01 <= o <= t1 + 0.25:
        return
    x = o - t0
    sc = 0.9 + 0.1 * P.back(x / 0.18)
    a = min(1.0, x / 0.1) * (1 - max(0.0, (o - t1) / 0.25))
    P.blit(f, spr, cx, cy - 20 * (1 - P.ease_out(x / 0.2)), sc, a)


# ---------------------------------------------------------------------------------------------------- sounds


def env(t, attack, tau):
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-t / tau)


def gavel():
    """A judge's gavel: a wooden knock (a low thump and a click) in a small hard room, twice."""
    out = np.zeros(int(0.9 * SR), np.float32)
    rng = np.random.default_rng(31)
    for at, g in ((0.0, 1.0), (0.22, 0.75)):
        t = np.arange(int(0.35 * SR)) / SR
        thump = np.sin(2 * np.pi * np.cumsum(110 + 140 * np.exp(-t / 0.012)) / SR) * env(t, 0.0008, 0.05)
        click = P.band(rng.standard_normal(len(t)).astype(np.float32), 1200, 6000) * env(t, 0.0003, 0.006)
        wood = sum(np.sin(2 * np.pi * f0 * t) * env(t, 0.0005, dd) for f0, dd in ((520, 0.03), (870, 0.02)))
        room = P.band(rng.standard_normal(len(t)).astype(np.float32), 300, 3000) * env(t, 0.004, 0.07) * 0.15
        P.place_in(out, g * (thump + 0.7 * click + 0.5 * wood + room).astype(np.float32), at)
    return P.peak1(np.tanh(1.4 * out))


def bells(d=2.2, seed=3):
    """Sleigh bells shaken: little metal bells (inharmonic partials, fast decay) in bursts with the shake."""
    rng = np.random.default_rng(seed)
    out = np.zeros(int(d * SR), np.float32)
    t = np.arange(int(0.25 * SR)) / SR
    for shake in np.arange(0, d - 0.3, 0.19):
        for _ in range(rng.integers(5, 10)):
            f0 = rng.uniform(2600, 4200)
            x = sum(a * np.sin(2 * np.pi * f0 * r * t + rng.uniform(0, 6)) * np.exp(-t / dd)
                    for r, a, dd in ((1, 1.0, 0.06), (1.48, 0.6, 0.04), (2.31, 0.35, 0.025)))
            P.place_in(out, (x * rng.uniform(0.3, 1)).astype(np.float32), shake + rng.uniform(0, 0.06))
    swell = np.minimum(1, np.arange(len(out)) / SR / 0.4) * np.minimum(1, (d - np.arange(len(out)) / SR) / 0.6)
    return P.peak1(out * swell)


def horn():
    """A small car's horn, twice ("bi-bi"): two detuned square tones through a car body's band."""
    out = np.zeros(int(0.7 * SR), np.float32)
    for at, d in ((0.0, 0.16), (0.24, 0.3)):
        t = np.arange(int(d * SR)) / SR
        x = np.sign(np.sin(2 * np.pi * 415 * t)) + 0.8 * np.sign(np.sin(2 * np.pi * 523 * t))
        x = P.band(x.astype(np.float32), 300, 2500) * np.minimum(1, t / 0.008) * np.minimum(1, (d - t) / 0.02)
        P.place_in(out, x, at)
    return P.peak1(np.tanh(1.3 * out))


def indicator(n=4):
    """A car's indicator: tick… tock…, every 0.38 s."""
    out = np.zeros(int((n * 0.38 + 0.1) * SR), np.float32)
    t = np.arange(int(0.03 * SR)) / SR
    rng = np.random.default_rng(5)
    for i in range(n):
        f0 = 2400 if i % 2 == 0 else 1900
        x = np.sin(2 * np.pi * f0 * t) * env(t, 0.0003, 0.004) + 0.4 * P.band(
            rng.standard_normal(len(t)).astype(np.float32), 1500, 6000) * env(t, 0.0002, 0.003)
        P.place_in(out, x.astype(np.float32), i * 0.38)
    return P.peak1(out)


def sad_trombone():
    """Wah, wah, wah, waaah: a muted trombone stepping down, the last note wobbling."""
    out = np.zeros(int(2.6 * SR), np.float32)
    for i, (at, f0, d) in enumerate(((0.0, 293.66, 0.42), (0.45, 277.18, 0.42), (0.9, 261.63, 0.42),
                                     (1.35, 246.94, 1.15))):
        t = np.arange(int(d * SR)) / SR
        vib = 1 + (0.025 * np.sin(2 * np.pi * 6 * t) * np.minimum(1, t / 0.3) if i == 3 else 0)
        ph = 2 * np.pi * np.cumsum(f0 * vib) / SR
        x = sum(np.sin(k * ph) / k ** 1.1 for k in range(1, 12))
        wah = 0.5 + 0.5 * np.sin(np.pi * np.minimum(1, t / (d * 0.9)))  # each note opening and closing
        x = P.band(x.astype(np.float32), 150, 900 + 1400 * float(np.mean(wah))) * wah
        x *= np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.08)
        P.place_in(out, x.astype(np.float32), at)
    return P.peak1(np.tanh(1.2 * out))


def slow_down(d=0.9):
    """Into slow motion: a deep whoosh falling in pitch, a low boom under it."""
    t = np.arange(int(d * SR)) / SR
    n = np.random.default_rng(8).standard_normal(len(t)).astype(np.float32)
    sweep = P.band(n, 150, 1800) * np.sin(np.pi * np.minimum(1, t / d)) ** 2
    boom = np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t / 0.5) + 35) / SR) * env(t, 0.01, 0.4)
    return P.peak1(0.6 * sweep + boom)


def applause(d=3.0, seed=6):
    """An audience clapping: many short noise claps, thickening then thinning."""
    rng = np.random.default_rng(seed)
    out = np.zeros(int(d * SR), np.float32)
    t = np.arange(int(0.03 * SR)) / SR
    for _ in range(int(d * 90)):
        at = rng.uniform(0, d - 0.05)
        clap = P.band(rng.standard_normal(len(t)).astype(np.float32), 700, 5000) * env(t, 0.0005, 0.008)
        P.place_in(out, clap * rng.uniform(0.3, 1), at)
    k = np.arange(len(out)) / SR
    return P.peak1(out * np.minimum(1, k / 0.3) * np.minimum(1, (d - k) / 0.8))


def silhouette_ring(f, cx, cy, r, o, t0, color=(255, 210, 60)):
    """A ring drawn round a point (grows in, then pulses)."""
    x = o - t0
    if x < 0:
        return
    rr = int(r * (0.6 + 0.4 * P.ease_out(x / 0.2)) * (1 + 0.04 * math.sin(x * 9)))
    cv2.circle(f, (int(cx), int(cy)), rr, (0, 0, 0), 14, cv2.LINE_AA)
    cv2.circle(f, (int(cx), int(cy)), rr, color, 8, cv2.LINE_AA)
