"""O narrador entrou em campo (2026-11-28): two of Luan's own plays from the live with viewers and the ranked that
followed. He spent the private matches narrating from the side like a TV commentator; when Duolingo's PC restarted he
had to step in ("O narrador vai ter que entrar. Só que ele não tem nem um pouco da qualidade do JK…") and scored within
seconds; in ranked match 2 (won 6–4, against Champion 3s) he made an epic save off the crossbar and then narrated his
own defence in the third person ("não empolga não, Martins", "a defesa de Luan Martins").

So the reel is the narrator's broadcast, in the channel's look (the 11-24 final's dressing, trimmed to what each beat
needs):

- Hook (stretch 0): "O narrador vai ter que entrar" under "O NARRADOR / ENTROU EM CAMPO" (the roteiro's title) and a
  thump on frame 0; then a football substitution board on his camera (ENTRA LUAN MARTINS · SAI DUOLINGO) with a
  stadium board's two-note chime; the goal is the roteiro's flash/punch/boom on the game's "MUANLARTINS MARCOU!".
- Stretch 1: a plate naming the match (ranked 3v3 against Champion 3s); the save is the roteiro's push, riser and
  punch on the touch.
- Stretch 2: "Que posicionamento! Desviando de bump!" over a TV replay of that save, cut in by the channel's band
  wipe: the save off the crossbar at ~0.6×, a tape rewind, then the bump he dodged at ~0.4×, telestrator rings drawn
  on the ball and on the car that tried to bump him, a REPLAY tag; the band wipes back to the live game on "Como
  pode?". On "não empolga não, Martins" a lower third names the player he is talking to: LUAN MARTINS, ZAGUEIRO E
  NARRADOR.
- Stretch 3: the 50/50 he wins in the air, then "A DEFESA DE / LUAN MARTINS" (the roteiro's closing title) with a
  thump and the choir.

The replay's frames are the game's half of this short's own clean pieces (limpo.mp4, stretch 1), so they are the
same crop and sync as the live stretch. Everything drawn and synthesised here; no AI pictures.
"""
import math
import subprocess

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HOOK, SAVE, REPLAY, FIM = range(4)

# live seconds, read off the live (sheets 0.05 s apart)
SUB = (2708.55, 2712.75)  # the substitution board, after the title, while he says why he's going in
CHIP = (SAVE, 5841.02, 2.3, "RANQUEADA 3V3 · CONTRA CHAMPION 3")
CHIP_Y = 700
# the replay: (short-time knots as live seconds of stretch 2, source live seconds of stretch 1), piecewise linear
R_OUT = 5858.11  # between "bump!" (ends 5858.05) and "Como" (5858.15): the band wipes back to the live game
R_KNOTS = [5854.74, 5856.20, 5856.42, R_OUT]
R_SRC = [5842.50, 5843.47, 5841.00, 5841.70]  # the crossbar bounce (5842.78) and the save (5843.3) at 0.66×; a
# tape rewind; the bump (IIDONTNOW from 5840.85, the cars touching 5841.0–5841.45) at 0.41×
REWIND = (R_KNOTS[1], R_KNOTS[2])
SAVE_T = 5843.3  # his touch (the live stretch's punch is on it too)
SRC_RANGE = (5840.99, 5843.55)
# telestrator rings, in the source's seconds: [(src s, x, y, r)] in the game's half (1080×1080), linear between
RINGS = [
    # the ball, from just before it comes off the crossbar (5842.78) to his touch (5843.3)
    [(5842.55, 549, 420, 60), (5842.70, 545, 378, 60), (5842.80, 535, 356, 62), (5842.90, 540, 346, 68),
     (5843.00, 540, 324, 92), (5843.10, 535, 310, 108), (5843.20, 540, 378, 140), (5843.28, 556, 460, 160)],
    # IIDONTNOW, the car that tried to bump him (5840.85–5841.45)
    [(5841.00, 950, 805, 150), (5841.10, 900, 808, 145), (5841.20, 864, 808, 140), (5841.30, 862, 800, 132),
     (5841.40, 835, 765, 120), (5841.50, 820, 700, 100), (5841.62, 776, 675, 90)],
]
LOWER = (5866.62, 5869.2, "ZAGUEIRO E NARRADOR", "LUAN MARTINS")  # on "Calma, não empolga não, Martins"
LOWER_Y = 600
CLOSE = 5881.75  # "…a defesa de Luan Martins": the closing title (roteiro) lands

S = {}


# ---------------------------------------------------------------------------------------------------- helpers


def where(o, ctx):
    st, sp = ctx.clock.starts, ctx.clock.spans
    k = max([i for i in range(len(sp)) if st[i] <= o + 1e-9] or [0])
    return k, sp[k][0] + (o - st[k])


def clamp(x, a=0.0, b=1.0):
    return min(b, max(a, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def over(f, spr, x, y, alpha=1.0):
    """A straight-alpha RGBA sprite onto f at its top-left (x, y), clipped."""
    if alpha <= 0.003:
        return
    h, w = spr.shape[:2]
    x, y = int(round(x)), int(round(y))
    X0, Y0, X1, Y1 = max(0, x), max(0, y), min(f.shape[1], x + w), min(f.shape[0], y + h)
    if X1 <= X0 or Y1 <= Y0:
        return
    s = spr[Y0 - y:Y1 - y, X0 - x:X1 - x].astype(np.float32)
    a = s[..., 3:4] / 255 * alpha
    roi = f[Y0:Y1, X0:X1].astype(np.float32)
    f[Y0:Y1, X0:X1] = (roi * (1 - a) + s[..., :3] * a).astype(np.uint8)


def flash(part, a, color=(255, 255, 255)):
    if a > 0.004:
        part[:] = (part.astype(np.float32) * (1 - a) + np.array(color, np.float32) * a).astype(np.uint8)


def tw(font, s):
    return font.getlength(s)


# ---------------------------------------------------------------------------------------------------- sprites


def plate_sprite(ctx, text, size, fill, ink, weight=700, padx=32, pady=17):
    """A line on the brand's plate cut at 45°, with a soft shadow (11-26's chips)."""
    f = ctx.grotesk(size, weight)
    box = f.getbbox(text)
    w_, h_ = box[2] - box[0], box[3] - box[1]
    pw, ph = w_ + 2 * padx, h_ + 2 * pady
    img = Image.new("RGBA", (pw + 40, ph + 40))
    sh = Image.new("RGBA", img.size)
    ctx.plate(ImageDraw.Draw(sh), 25, 28, pw, ph, (0, 0, 0, 150))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 20, 20, pw, ph, fill)
    d.text((20 + padx - box[0], 20 + pady - box[1]), text, font=f, fill=ink)
    return np.array(img)


def sprite_sub(ctx):
    """The substitution board: a Klein tab "SUBSTITUIÇÃO", then ENTRA (green ▲) LUAN MARTINS and SAI (red ▼)
    DUOLINGO on the night plate, as a football broadcast shows it."""
    c = ctx.cores
    tab, small, big = ctx.grotesk(28), ctx.grotesk(26, 600), ctx.grotesk(50)
    rows = [("ENTRA", "LUAN MARTINS", (40, 200, 110), True), ("SAI", "DUOLINGO", (230, 70, 70), False)]
    wname = max(tw(big, r[1]) for r in rows)
    w = int(40 + 34 + 18 + 96 + wname + 44)
    rh = 78
    h = 2 * rh + 20
    im = Image.new("RGBA", (w + 24, h + 70))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 8, 50, w, h, (0, 0, 0, 140))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 0, 42, w, h, c["noite"] + (242,))
    d.rectangle((0, 42 + 26, 8, 42 + h), fill=c["klein_claro"])
    tw_ = tw(tab, "SUBSTITUIÇÃO") + 40
    ctx.plate(d, 0, 0, tw_, 48, c["klein"] + (255,), cut=12)
    d.text((20, 7), "SUBSTITUIÇÃO", font=tab, fill=c["branco"])
    for i, (verb, name, col, up) in enumerate(rows):
        y = 42 + 10 + i * rh + rh / 2
        x = 34
        if up:
            d.polygon([(x, y + 13), (x + 34, y + 13), (x + 17, y - 15)], fill=col)
        else:
            d.polygon([(x, y - 13), (x + 34, y - 13), (x + 17, y + 15)], fill=col)
        d.text((x + 52, y - 14), verb, font=small, fill=col)
        d.text((x + 52 + 96, y - 31), name, font=big, fill=c["branco"])
        if i == 0:
            d.line((30, 42 + 10 + rh, w - 30, 42 + 10 + rh), fill=c["klein"] + (255,), width=2)
    return np.array(im)


def sprite_lower(ctx, role, name):
    """A lower third (the 11-24 final's): the role on a small Klein plate, the name big in Branco on the night plate."""
    c = ctx.cores
    fr, fn = ctx.grotesk(28), ctx.grotesk(56)
    wr, wn = int(tw(fr, role)) + 40, int(tw(fn, name)) + 64
    w = max(wr, wn) + 20
    im = Image.new("RGBA", (w + 16, 150))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 6, 46, wn, 88, (0, 0, 0, 130))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 0, 40, wn, 88, c["noite"] + (242,))
    d.rectangle((0, 40, 8, 128), fill=c["klein_claro"])
    d.text((32, 50), name, font=fn, fill=c["branco"])
    ctx.plate(d, 0, 0, wr, 46, c["klein"] + (255,), cut=12)
    d.text((20, 6), role, font=fr, fill=c["branco"])
    return np.array(im)


def sprite_replay(ctx, text="REPLAY", rewind=False):
    c = ctx.cores
    f = ctx.grotesk(34)
    w = int(tw(f, text)) + 82
    im = Image.new("RGBA", (w + 10, 64))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 0, 4, w, 54, c["branco"] + (255,))
    if rewind:  # ◀◀
        for x0 in (40, 24):
            d.polygon([(x0, 18), (x0, 44), (x0 - 16, 31)], fill=c["klein"])
    else:
        d.polygon([(22, 18), (22, 44), (42, 31)], fill=c["klein"])
    d.text((54, 10), text, font=f, fill=c["klein"])
    return np.array(im)


def lattice(w, h, base=(0, 47, 167), step=36):
    y, x = np.mgrid[0:h, 0:w]
    img = np.zeros((h, w, 3), np.float32) + np.array(base, np.float32)
    img *= np.clip(1 - np.abs((x / max(w, 1)) - 0.5) * 1.4, 0.55, 1)[..., None]
    lines = (((x + y) % step) < 2) | (((x - y) % step) < 2)
    return np.where(lines[..., None], img * 0.82 + 255 * 0.18, img).astype(np.uint8)


def sprite_wipe(ctx, h):
    """The band (the 11-24 final's replay wipe): Klein with the lattice, cut at 45° both sides with Klein claro edges,
    the channel's mark and "muanlartins" in its middle."""
    c = ctx.cores
    bw = ctx.W + 520
    band = lattice(bw + h, h)
    a = np.zeros((h, bw + h), np.uint8)
    cv2.fillPoly(a, [np.array([[h, 0], [bw + h, 0], [bw, h], [0, h]], np.int32)], 255)
    edge = np.zeros_like(a)
    cv2.polylines(edge, [np.array([[h, 0], [0, h]], np.int32)], False, 255, 22)
    cv2.polylines(edge, [np.array([[bw + h, 0], [bw, h]], np.int32)], False, 255, 22)
    rgb = band.copy()
    rgb[edge > 0] = c["klein_claro"]
    im = Image.fromarray(np.dstack([rgb, a]))
    mark = Image.open(ctx.partes / "marca-branca.png").convert("RGBA").resize((150, 150), Image.LANCZOS)
    f = ctx.grotesk(84)
    txt = "muanlartins"
    tww = 150 + 16 + tw(f, txt)
    x0 = (bw + h) / 2 - tww / 2
    im.alpha_composite(mark, (int(x0), int(h / 2 - 75)))
    ImageDraw.Draw(im).text((x0 + 166, h / 2 - 58), txt, font=f, fill=c["branco"])
    return np.array(im)


def wipe(f, o, t0, y0, y1, spr, ctx, dur=0.5):
    """The band crossing [y0, y1) from right to left, covering it whole on t0."""
    x = (o - t0) / dur + 0.5
    if not 0 <= x <= 1:
        return
    w = spr.shape[1]
    v = 2 * x - 1
    u = 0.5 + 0.11 * v + 0.39 * v ** 3  # fast in, slow while it covers, fast out
    left = ctx.W + 40 - u * (ctx.W + w + 80)
    sub = f[y0:y1]
    over(sub, spr, left, 0)


# ---------------------------------------------------------------------------------------------------- setup


def grab_limpo(ctx, a, b):
    """The game's half of limpo.mp4 (this short's clean pieces) for live seconds a..b of stretch SAVE, JPEG in memory."""
    o0 = ctx.clock.out(a, SAVE)
    n = int(round((b - a) * ctx.FPS)) + 2
    g = ctx.H - ctx.CAM_H
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{o0:.4f}", "-i", str(ctx.work / "limpo.mp4"), "-frames:v",
                          str(n), "-vf", f"crop={ctx.W}:{g}:0:{ctx.CAM_H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, np.uint8).reshape(-1, g, ctx.W, 3)
    return [cv2.imencode(".jpg", fr[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 93])[1] for fr in arr]


def setup(ctx):
    S["src"] = grab_limpo(ctx, *SRC_RANGE)
    S["src_t0"] = SRC_RANGE[0]
    S["sub"] = sprite_sub(ctx)
    S["chip"] = plate_sprite(ctx, CHIP[3], 46, ctx.cores["noite"] + (236,), ctx.cores["branco"], 700, 28, 15)
    S["lower"] = sprite_lower(ctx, LOWER[2], LOWER[3])
    S["replay"] = sprite_replay(ctx)
    S["rewind"] = sprite_replay(ctx, "REPLAY", rewind=True)
    S["wipe_full"] = sprite_wipe(ctx, ctx.H)
    S["wipe_game"] = sprite_wipe(ctx, ctx.H - ctx.CAM_H)
    g = ctx.H - ctx.CAM_H
    y, x = np.mgrid[0:g, 0:ctx.W].astype(np.float32)
    S["vig"] = np.clip(np.hypot((x - ctx.W / 2) / ctx.W, (y - g / 2) / g) * 1.7 - 0.35, 0, 1) ** 1.4
    S["rng"] = np.random.default_rng(28)


# ---------------------------------------------------------------------------------------------------- the replay


def src_frame(s, ctx):
    x = (s - S["src_t0"]) * ctx.FPS
    i = int(math.floor(x))
    u = x - i
    n = len(S["src"])
    i = min(max(i, 0), n - 2)
    a = cv2.imdecode(S["src"][i], cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32)
    if u < 0.02:
        return a
    b = cv2.imdecode(S["src"][i + 1], cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32)
    return a * (1 - u) + b * u


def ring_at(s):
    """The telestrator rings at source second s: [(x, y, r, drawn 0..1, alpha)]."""
    out = []
    for keys in RINGS:
        t0, t1 = keys[0][0], keys[-1][0]
        if not t0 - 0.02 <= s <= t1 + 0.02:
            continue
        ts = [k[0] for k in keys]
        x = float(np.interp(s, ts, [k[1] for k in keys]))
        y = float(np.interp(s, ts, [k[2] for k in keys]))
        r = float(np.interp(s, ts, [k[3] for k in keys]))
        drawn = clamp((s - t0) / 0.18)
        alpha = clamp((t1 + 0.02 - s) / 0.08)
        out.append((x, y, r, drawn, alpha))
    return out


def draw_rings(g, s, ctx):
    for x, y, r, drawn, alpha in ring_at(s):
        layer = np.zeros(g.shape[:2], np.uint8)
        end = -90 + 360 * ease_out(drawn)
        cv2.ellipse(layer, (int(x), int(y)), (int(r), int(r * 0.82)), -8, -90, end, 255, 10, cv2.LINE_AA)
        glow = cv2.GaussianBlur(layer, (0, 0), 9).astype(np.float32) / 255 * 0.8
        core = layer.astype(np.float32) / 255
        col = np.array(ctx.cores["klein_claro"], np.float32)
        g[:] = g * (1 - glow[..., None] * alpha) + col * glow[..., None] * alpha
        g[:] = g * (1 - core[..., None] * alpha) + np.array((255, 255, 255), np.float32) * core[..., None] * alpha


def replay(f, o, live, ctx):
    s = float(np.interp(live, R_KNOTS, R_SRC))
    g = src_frame(s, ctx)
    rew = REWIND[0] <= live < REWIND[1]
    # the TV replay's look: colour a little drained, a cool tint, a vignette
    grey = g.mean(axis=2, keepdims=True)
    g = g * 0.78 + grey * 0.22
    g = g * (1 - 0.4 * S["vig"][..., None]) + np.array((0, 20, 70), np.float32) * 0.4 * S["vig"][..., None]
    if rew:  # the tape rewinding: tracking lines rolling, a jitter, colour split
        u = (live - REWIND[0]) / (REWIND[1] - REWIND[0])
        dx = int(S["rng"].integers(-14, 15))
        g = np.roll(g, dx, axis=1)
        g[..., 0] = np.roll(g[..., 0], 8, axis=1)
        g[..., 2] = np.roll(g[..., 2], -8, axis=1)
        hh = g.shape[0]
        for k in range(3):
            y0 = int((u * 2.5 + k / 3) % 1 * hh)
            g[y0:y0 + 26] = g[y0:y0 + 26] * 0.35 + 200 * 0.65
        g = g * 0.85 + S["rng"].normal(0, 10, g.shape[:2])[..., None]
    else:
        draw_rings(g, s, ctx)
        if live < REWIND[0] and s >= SAVE_T:  # the save again, a lighter flash than the live one
            g = g + (255 - g) * 0.45 * math.exp(-(s - SAVE_T) / 0.06)
    f[ctx.CAM_H:] = np.clip(g, 0, 255).astype(np.uint8)
    over(f, S["rewind"] if rew else S["replay"], 36, ctx.CAM_H + 70)


# ---------------------------------------------------------------------------------------------------- frames


def antes(f, o, ctx):
    k, live = where(o, ctx)
    if k == REPLAY and live < R_OUT + 0.25 and live >= R_KNOTS[0]:
        if live < R_OUT:
            replay(f, o, live, ctx)
    return f


def depois(f, o, ctx):
    k, live = where(o, ctx)
    if k == HOOK and SUB[0] <= live < SUB[1]:
        x = live - SUB[0]
        out = SUB[1] - live
        slide = ease_out(x / 0.28)
        a = clamp(x / 0.12) * clamp(out / 0.18)
        over(f, S["sub"], 40 - 560 * (1 - slide), 560, a)
    if k == CHIP[0]:
        x = o - ctx.clock.out(CHIP[1], CHIP[0])
        if 0 <= x < CHIP[2]:
            a = clamp(x / 0.1) * (1 - smooth((x - CHIP[2] + 0.2) / 0.2))
            ctx.place(f, S["chip"], ctx.W / 2, CHIP_Y + 24 * (1 - smooth(x / 0.2)), 1.0, a)
    if k == REPLAY and LOWER[0] <= live < LOWER[1]:
        x = live - LOWER[0]
        slide = ease_out(x / 0.28)
        a = clamp(x / 0.12) * clamp((LOWER[1] - live) / 0.15)
        over(f, S["lower"], 40 - 700 * (1 - slide), LOWER_Y, a)
    # the band: over the whole frame at the cut into the replay, over the game's half on the way back
    if k in (SAVE, REPLAY):
        cut = ctx.clock.starts[REPLAY]
        wipe(f, o, cut, 0, ctx.H, S["wipe_full"], ctx)
        wipe(f, o, ctx.clock.out(R_OUT, REPLAY), ctx.CAM_H, ctx.H, S["wipe_game"], ctx)
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def norm(x):
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def thump(SR):
    t = np.arange(int(0.5 * SR)) / SR
    x = np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 9) + 45) / SR) * np.exp(-t * 7)
    x = np.tanh(3 * x) + 0.4 * np.sin(2 * np.pi * 220 * t) * np.exp(-t * 25)  # the mid that phones play
    return norm(x)


def bell(SR, f0, d=0.9):
    t = np.arange(int(d * SR)) / SR
    x = sum(np.sin(2 * np.pi * f0 * m * t) * a * np.exp(-t * dd) for m, a, dd in ((1, 1, 4), (2, 0.4, 7), (3.01, 0.2, 10)))
    return norm(x * np.minimum(1, t / 0.004))


def board(SR):
    """A stadium board's two notes (the substitution)."""
    a, b = bell(SR, 784.0), bell(SR, 587.33)
    out = np.zeros(int(1.3 * SR), np.float32)
    out[:len(a)] += a
    i = int(0.28 * SR)
    out[i:i + len(b)] += b[:len(out) - i]
    return norm(out)


def sting(SR):
    """The band's swish: a fast airy sweep with a bright shimmer on top (the 11-24 final's)."""
    from edicao import svf_bandpass
    rng = np.random.default_rng(14)
    d = 0.5
    n = int(d * SR)
    t = np.arange(n) / SR
    centre = 500 * (5000 / 500) ** np.sin(np.pi * t / d / 2) ** 2
    nz = svf_bandpass(rng.standard_normal(n).astype(np.float32), centre.astype(np.float32), 2.0)
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    shim = sum(np.sin(2 * np.pi * f0 * t) for f0 in (2093, 2637, 3136)) * np.exp(-np.abs(t - d / 2) / 0.08) * 0.15
    return norm(nz / (np.abs(nz).max() + 1e-9) * env + shim)


def rewind_sound(SR, d):
    """A tape rewinding: a chirpy squeal climbing over noise, cut dead."""
    from edicao import svf_bandpass
    rng = np.random.default_rng(15)
    n = int(d * SR)
    t = np.arange(n) / SR
    f = 900 + 2600 * (t / d) ** 0.7
    sq = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 37 * t))
    nz = svf_bandpass(rng.standard_normal(n).astype(np.float32), (f * 1.5).astype(np.float32), 3.0)
    env = np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.01)
    return norm((0.6 * sq + 0.5 * nz / (np.abs(nz).max() + 1e-9)) * env)


def sons(ctx):
    SR, clock = ctx.SR, ctx.clock
    out = [(0.0, thump(SR), -13)]
    out.append((clock.out(SUB[0], HOOK), "whoosh_curto", -19))
    out.append((clock.out(SUB[0], HOOK) + 0.15, board(SR), -20))
    out.append((clock.out(CHIP[1], SAVE), "whoosh_curto", -19))
    cut = clock.starts[REPLAY]
    out.append((cut - 0.25, sting(SR), -14))
    out.append((cut, thump(SR), -18))
    out.append((clock.out(REWIND[0], REPLAY), rewind_sound(SR, REWIND[1] - REWIND[0]), -20))
    out.append((clock.out(R_OUT, REPLAY) - 0.25, sting(SR), -16))
    out.append((clock.out(LOWER[0], REPLAY), "whoosh_curto", -20))
    out.append((clock.out(CLOSE, FIM), thump(SR), -12))
    out.append((clock.out(CLOSE, FIM), "coro", -19))
    return out
