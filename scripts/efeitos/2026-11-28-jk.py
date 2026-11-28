"""Jogadas dos viewers (2026-11-28): Luan narrating his viewers' private match like a TV commentator, then JK in
ranked. Round 2 (Luan, 11-28): the own goal is Max's (MaxVerstappen27, Platinum, on the orange team: the game credits
an own goal to the other team, so the banner says EMERSONRODRI422 MARCOU); JK is Grand Champion; Muquinhas goes by his
Twitch login, Mukkinhas.

- Hook (stretch 0): the ranked goal's replay, JK on the ceiling, "Caralho, que chute do teto!", the title slammed in.
- The own goal (stretches 1, 2): a TV-style name plate (MAX · PLATINA: the director's camera follows his white car),
  "Um belo passe, golaço!" with the goal's flash and applause; on "O problema" a record scratch, the game rewinds to
  the frame before the ball goes in off Max and freezes in grey, a telestrator ring drawn round the ball on "rede
  errada", "GOL CONTRA" stamped and Max's plate again; "foi um pequeno detalhe… mas aplausos" with a golf clap.
- The bronze (stretches 3, 4): Mukkinhas's plate over the replay of his goal, the goal and the replay's double tap;
  then Luan with his hands on his head, "E isso é porque é bronze, tá?", the Bronze emblem slamming in.
- The closer (stretches 5, 6): ranked, "Nossa! Que gol é esse?", JK's plate (Grand Champion) on the replay, the
  ceiling shot; "Nossa senhora, que pancada!" over the rest of the replay (from Jogo.mp4, carried on from where
  stretch 5 cut), the ball hitting the net on "pancada", freeze, "112 KM/H" (the dock's speed of that goal).

Everything here is drawn and synthesised; the emblems are the site's own (public/ranks).
"""
import json
import math
import subprocess

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HOOK, CONTRA, APLAUSOS, BRONZE_GOL, BRONZE, RANQ, PANCADA = range(7)

# live seconds, read off the live (sheets 0.05 s apart) and the mic
OWN_GOAL = 1696.05  # the explosion's first frame (the banner EMERSONRODRI422 MARCOU)
REWIND = 1697.68  # "O problema…": the scratch, the game runs back
REWIND_TO = 1695.95  # the frame it freezes on: the ball at the line, Max's white car under it
REWIND_LEN = 0.38  # seconds the rewind takes
RING = 1698.85  # "na rede": the telestrator ring drawn round the ball
STAMP = 1699.48  # "errada": GOL CONTRA
APLAUSO = 1712.12
MUQ_GOAL = 1790.30
REPLAY_GOAL = 1800.95
BRONZE_AT = 1822.93
RANKED_GOAL = 5687.60  # the live's explosion (the dock: 5687.62, 112 km/h, aerial, long)
REPLAY_HIT = 5695.55  # in the replay (the replay runs 10.65 s after the play: the explosion at 5698.25)
CARRY = (5695.74, 5702.43)  # the replay picks up at stretch 5's end when stretch 6 starts
REPLAY_EXPLODE = 5698.25
FREEZE_AT = 5698.45  # the replay's frame held after the explosion (the scoreboard covers it from 5698.62)
SPEED = 112

PLATES = [  # (stretch, live from, to, name, rank picture, rank's name, y)
    (CONTRA, 1693.45, 1696.0, "MAX", "platinum-1.webp", "PLATINA", 1185),
    (CONTRA, 1699.75, 1702.2, "MAX", "platinum-1.webp", "PLATINA", 1570),
    (BRONZE_GOL, 1793.9, 1797.2, "MUKKINHAS", "bronze-1.webp", "BRONZE", 1185),
    (RANQ, 5691.45, 5693.65, "JK", "grand-champion-1.webp", "GRAND CHAMPION", 1570),
]
CHIPS = [  # (stretch, live second, text): what match this is
    (CONTRA, 1693.35, "PARTIDA PRIVADA · LUAN NARRANDO"),
    (RANQ, 5686.70, "RANQUEADA 3V3 · COM O JK"),
]
CHIP_LEN, CHIP_Y = 2.0, 700
PLATE_X = 96  # the plates' left edge (their middles' y in PLATES, inside the safe area)

S = {}


# ---------------------------------------------------------------------------------------------------- helpers


def where(o, ctx):
    st, sp = ctx.clock.starts, ctx.clock.spans
    k = max(i for i in range(len(sp)) if st[i] <= o + 1e-9) if o >= 0 else 0
    return k, sp[k][0] + (o - st[k])


def clamp(x, a=0.0, b=1.0):
    return min(b, max(a, x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def kick(x, size, tau):
    return size * math.exp(-x / tau) if x >= 0 else 0.0


def flash(part, a, color=(255, 255, 255)):
    if a > 0.004:
        part[:] = (part.astype(np.float32) * (1 - a) + np.array(color, np.float32) * a).astype(np.uint8)


def game_clock(ctx):
    """Jogo.mp4's second for a live second: destaque's own measure (sincronia.json, the part's median)."""
    known = json.loads((ctx.work / "sincronia.json").read_text())
    v = np.array([x[:2] for k, x in known.items() if k.endswith("-jogo") and x], np.float64)
    shift, lag = np.median(v, axis=0)
    return lambda t: t + shift - lag


def grab_game(ctx, a, b):
    """The game's middle square (as destaque lays it below) from live a to b, 60 fps, JPEG in memory."""
    path = next((ctx.VIDEOS / "Lives" / ctx.roteiro["live"]).glob("* Jogo.mp4"))
    j = S["jogo"](a)
    n = int(round((b - a) * 60)) + 1
    g = ctx.GAME_H
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{j:.3f}", "-i", str(path), "-frames:v", str(n), "-vf",
                          f"crop={g}:{g}:{(1920 - g) // 2}:0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    arr = np.frombuffer(raw, np.uint8).reshape(-1, g, g, 3)
    return [cv2.imencode(".jpg", f[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 93])[1] for f in arr]


def frame_at(store, start, live):
    i = min(max(int(round((live - start) * 60)), 0), len(store) - 1)
    return cv2.imdecode(store[i], cv2.IMREAD_COLOR)[..., ::-1].copy()


def shadowed(img, blur=10, dy=8, alpha=150):
    """An RGBA picture on its own soft shadow, 30 px of margin."""
    out = Image.new("RGBA", (img.width + 60, img.height + 60))
    sh = Image.new("RGBA", out.size)
    a = img.getchannel("A").point(lambda v: v * alpha // 255)
    sh.paste((0, 0, 0, 255), (30, 30 + dy), a)
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur)))
    out.alpha_composite(img, (30, 30))
    return out


def emblem(ctx, name, height):
    im = Image.open(ctx.ROOT / "public" / "ranks" / name).convert("RGBA")
    return im.resize((int(im.width * height / im.height), height), Image.LANCZOS)


def chip_sprite(ctx, text):
    c = ctx.cores
    f = ctx.grotesk(46, 700)
    box = f.getbbox(text)
    w, h = box[2] - box[0] + 56, box[3] - box[1] + 32
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 0, 0, w, h, c["noite"] + (236,))
    d.text((28 - box[0], 16 - box[1]), text, font=f, fill=c["branco"])
    return np.array(shadowed(img))


def plate_sprite(ctx, name, rank_file, rank_name):
    """A TV name plate (a "GC") in the channel's look: the rank's emblem, the name big in Branco on Klein, the rank
    under it in Klein on Branco."""
    c = ctx.cores
    fn, fr = ctx.grotesk(78, 700), ctx.grotesk(38, 700)
    em = emblem(ctx, rank_file, 150)
    bn, br = fn.getbbox(name), fr.getbbox(rank_name)
    nw, nh = bn[2] - bn[0], bn[3] - bn[1]
    rw, rh = br[2] - br[0], br[3] - br[1]
    top_w, top_h = nw + 70, nh + 40
    bot_w, bot_h = rw + 44, rh + 22
    x0 = em.width - 22
    w, h = x0 + max(top_w, bot_w + 30), max(em.height, top_h + bot_h)
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    y_top = (h - top_h - bot_h) // 2
    ctx.plate(d, x0, y_top, top_w, top_h, c["klein"] + (255,))
    d.text((x0 + 40 - bn[0], y_top + 20 - bn[1]), name, font=fn, fill=c["branco"])
    ctx.plate(d, x0 + 30, y_top + top_h, bot_w, bot_h, c["branco"] + (255,), cut=bot_h * 0.3)
    d.text((x0 + 30 + 22 - br[0], y_top + top_h + 11 - br[1]), rank_name, font=fr, fill=c["klein"])
    img.alpha_composite(em, (0, (h - em.height) // 2))
    return np.array(shadowed(img))


def stamp_sprite(ctx, lines, size, fill, ink, angle):
    """A stamp: lines on a plate, tilted."""
    f = ctx.grotesk(size, 700)
    boxes = [f.getbbox(t) for t in lines]
    w = max(b[2] - b[0] for b in boxes) + 2 * 44
    lh = [b[3] - b[1] for b in boxes]
    h = sum(lh) + 2 * 28 + 18 * (len(lines) - 1)
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 0, 0, w, h, fill)
    y = 28
    for t, b, hh in zip(lines, boxes, lh):
        d.text(((w - (b[2] - b[0])) / 2 - b[0], y - b[1]), t, font=f, fill=ink)
        y += hh + 18
    img = shadowed(img, 12, 10, 170)
    return np.array(img.rotate(angle, resample=Image.BICUBIC, expand=True))


def slam(o, at, d=0.14):
    """A slam's (scale, alpha) o - at seconds in."""
    x = o - at
    if x < 0:
        return 0.0, 0.0
    scale = 1 + 0.9 * (1 - smooth(x / d)) if x < d else 1 + 0.05 * math.exp(-(x - d) * 13) * math.cos((x - d) * 38)
    return scale, clamp(x / 0.05)


def grey(part, amount, dark=0.0):
    g = part.astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
    out = part.astype(np.float32) * (1 - amount) + g[..., None] * amount
    return np.clip(out * (1 - dark), 0, 255).astype(np.uint8)


def ring(part, cx, cy, r, u, color=(255, 46, 46), width=11):
    """The telestrator's ring drawn round (cx, cy), u of the way (0-1), a little uneven like a pen on a screen."""
    if u <= 0:
        return
    pts = []
    n = 90
    for i in range(int(n * u) + 1):
        a = -2.2 + i / n * 2 * math.pi * 1.08
        rr = r * (1 + 0.06 * math.sin(3 * a + 0.7)) * (1 + 0.04 * i / n)
        pts.append((cx + rr * math.cos(a) * 1.12, cy + rr * math.sin(a)))
    pts = np.array(pts, np.int32).reshape(-1, 1, 2)
    cv2.polylines(part, [pts], False, (0, 0, 0), width + 6, cv2.LINE_AA)
    cv2.polylines(part, [pts], False, color, width, cv2.LINE_AA)


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    S["jogo"] = game_clock(ctx)
    S["rewind"] = grab_game(ctx, REWIND_TO, REWIND + 0.05)
    S["carry"] = grab_game(ctx, CARRY[0], FREEZE_AT + 0.02)
    S["plates"] = [plate_sprite(ctx, name, rf, rn) for _, _, _, name, rf, rn, _ in PLATES]
    S["chips"] = [chip_sprite(ctx, text) for *_, text in CHIPS]
    S["contra"] = stamp_sprite(ctx, ["GOL CONTRA"], 104, (226, 38, 44, 255), ctx.cores["branco"], 6)
    S["bronze"] = np.array(shadowed(emblem(ctx, "bronze-1.webp", 430), 16, 12, 190))
    S["bronze_txt"] = stamp_sprite(ctx, ["BRONZE"], 92, ctx.cores["branco"] + (255,), (140, 82, 45), -4)
    S["speed"] = stamp_sprite(ctx, [f"{SPEED} KM/H"], 120, ctx.cores["branco"] + (255,), ctx.cores["klein"], -5)
    S["teto"] = chip_sprite(ctx, "CHUTE DO TETO · JK")
    S["ball"] = (524, 524)  # the ball at REWIND_TO in the game's square (measured on the frame)


# ---------------------------------------------------------------------------------------------------- frames


def antes(f, o, ctx):
    k, live = where(o, ctx)
    G = f[ctx.CAM_H:]
    if k == CONTRA and live >= REWIND:
        x = live - REWIND
        if x < REWIND_LEN:  # running back, accelerating, blurred along
            u = smooth(x / REWIND_LEN) ** 0.8
            part = frame_at(S["rewind"], REWIND_TO, REWIND - u * (REWIND - REWIND_TO))
            part = cv2.blur(part, (1 + int(30 * math.sin(math.pi * u)), 1))
            part = grey(part, 0.6 * u)
        else:  # frozen in grey, pushing slowly to the ball
            part = grey(frame_at(S["rewind"], REWIND_TO, REWIND_TO), 0.88, 0.12)
            bx, by = S["ball"]
            z = 1 + 0.16 * smooth((x - REWIND_LEN) / 2.2)
            m = np.float32([[z, 0, (1 - z) * bx], [0, z, (1 - z) * by]])
            part = cv2.warpAffine(part, m, (ctx.GAME_H, ctx.GAME_H), flags=cv2.INTER_LINEAR,
                                  borderMode=cv2.BORDER_REFLECT101)
            ring(part, bx, by, 92, clamp((live - RING) / 0.3))
        G[:] = part
        flash(G, kick(x, 0.55, 0.06))
    elif k == PANCADA:
        t = CARRY[0] + (live - CARRY[1])  # the replay's second, carried on from stretch 5
        if t < FREEZE_AT:
            part = frame_at(S["carry"], CARRY[0], t)
        else:
            part = frame_at(S["carry"], CARRY[0], FREEZE_AT)
            part = grey(part, 0.0)
        hit = live - (CARRY[1] + REPLAY_EXPLODE - CARRY[0])
        if hit >= 0:  # the punch on the net after the explosion
            z = 1 + 0.16 * smooth(hit / 0.09) - 0.04 * smooth((hit - 0.5) / 0.8)
            dx = kick(hit, 16, 0.1) * math.sin(hit * 120)
            dy = kick(hit, 16, 0.1) * math.cos(hit * 97)
            cx, cy = 540, 430
            m = np.float32([[z, 0, (1 - z) * cx + dx], [0, z, (1 - z) * cy + dy]])
            part = cv2.warpAffine(part, m, (ctx.GAME_H, ctx.GAME_H), flags=cv2.INTER_LINEAR,
                                  borderMode=cv2.BORDER_REFLECT101)
        G[:] = part
        flash(G, kick(hit, 0.75, 0.08), (255, 236, 205))
        if hit >= 0:
            flash(f[:ctx.CAM_H], kick(hit, 0.35, 0.1), (255, 236, 205))
    return f


def depois(f, o, ctx):
    k, live = where(o, ctx)
    for (kk, at, _), sprite in zip(CHIPS, S["chips"]):
        if k == kk:
            x = o - ctx.clock.out(at, kk)
            if 0 <= x < CHIP_LEN:
                a = clamp(x / 0.1) * (1 - smooth((x - CHIP_LEN + 0.2) / 0.2))
                ctx.place(f, sprite, ctx.W / 2, CHIP_Y + 24 * (1 - smooth(x / 0.2)), 1.0, a)
    for (kk, a, b, *_, py), sprite in zip(PLATES, S["plates"]):
        if k == kk and a <= live < b:
            x, left = live - a, b - live
            u = smooth(x / 0.22) * smooth(left / 0.18)
            w = sprite.shape[1]
            ctx.place(f, sprite, PLATE_X + w / 2 - (1 - u) * (w + PLATE_X), py, 1.0, clamp(u * 1.5))
    if k == CONTRA and live >= STAMP:
        s, a = slam(live, STAMP)
        ctx.place(f, S["contra"], ctx.W / 2, 1120, s, a)
    if k == BRONZE and live >= BRONZE_AT:
        s, a = slam(live, BRONZE_AT, 0.16)
        x = live - BRONZE_AT
        glow = 1 + 0.025 * math.sin(x * 9)
        ctx.place(f, S["bronze"], ctx.W / 2, 1290, s * glow, a)
        s2, a2 = slam(live, BRONZE_AT + 0.12)
        ctx.place(f, S["bronze_txt"], ctx.W / 2, 1530, s2, a2)
    if k == PANCADA:
        hit = live - (CARRY[1] + REPLAY_EXPLODE - CARRY[0])
        if hit >= 0.12:
            s, a = slam(live, CARRY[1] + REPLAY_EXPLODE - CARRY[0] + 0.12)
            ctx.place(f, S["speed"], ctx.W / 2, 1300, s, a)
            s2, a2 = slam(live, CARRY[1] + REPLAY_EXPLODE - CARRY[0] + 0.3)
            ctx.place(f, S["teto"], ctx.W / 2, 1480, s2, a2)
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def peak1(x):
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def scratch(SR):
    """A record scratch: noise through a band swept down and up fast (the 11-24 palhaçadas' recipe)."""
    t = np.arange(int(0.45 * SR)) / SR
    n = np.random.default_rng(21).standard_normal(len(t))
    f = 600 + 2400 * np.abs(np.sin(2 * np.pi * 3.2 * t))
    out = np.zeros_like(t)
    low = bp = 0.0
    for i in range(len(t)):
        g = 2 * math.sin(math.pi * f[i] / SR)
        high = n[i] - low - 0.35 * bp
        bp += g * high
        low += g * bp
        out[i] = bp
    return peak1(out * np.minimum(1, t / 0.005) * np.minimum(1, (0.45 - t) / 0.05))


def thump(SR):
    t = np.arange(int(0.5 * SR)) / SR
    x = np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 9) + 45) / SR) * np.exp(-t * 7)
    x = np.tanh(3 * x) + 0.4 * np.sin(2 * np.pi * 220 * t) * np.exp(-t * 25)  # the mid that phones play
    return x.astype(np.float32)


def pen(SR, d=0.3):
    """A marker squeaking round the ring."""
    t = np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(5)
    n = rng.standard_normal(len(t)).astype(np.float32)
    f = 2600 + 700 * np.sin(2 * np.pi * 7 * t)
    out = np.zeros_like(t)
    low = bp = 0.0
    for i in range(len(t)):
        g = 2 * math.sin(math.pi * f[i] / SR)
        high = n[i] - low - 0.2 * bp
        bp += g * high
        low += g * bp
        out[i] = bp
    return peak1(out * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.05))


def cut(x, SR, seconds, fade=0.04):
    x = x[:int(seconds * SR)].copy()
    n = min(len(x), int(fade * SR))
    x[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
    return x


def sons(ctx):
    SR, clock = ctx.SR, ctx.clock
    out = [(0.0, thump(SR), -13)]
    for k, at, _ in CHIPS:
        out.append((clock.out(at, k), "whoosh_curto", -19))
    for k, a, *_ in PLATES:
        out.append((clock.out(a, k), "whoosh_curto", -18))
    # the own goal: applause for the golaço, cut by the scratch; the tape running back; the pen; the stamp
    goal, rew = clock.out(OWN_GOAL, CONTRA), clock.out(REWIND, CONTRA)
    out.append((goal + 0.08, cut(ctx.sound("palmas"), SR, rew - goal - 0.08, 0.03), -15))
    out.append((rew, scratch(SR), -11))
    out.append((rew + 0.05, cut(ctx.sound("rebobinar"), SR, REWIND_LEN, 0.05), -17))
    out.append((clock.out(RING, CONTRA), pen(SR), -24))
    out.append((clock.out(STAMP, CONTRA), "hit", -11))
    out.append((clock.out(STAMP, CONTRA), "bonk", -16))
    # the closer: the explosion on "pancada", the speed stamp
    boom = clock.out(CARRY[1] + REPLAY_EXPLODE - CARRY[0], PANCADA)
    out.append((boom, "impact-boom", -6))
    out.append((boom, "hit", -12))
    out.append((boom + 0.1, "palmas", -15))
    out.append((boom + 0.12, "click", -16))
    out.append((boom - 1.4, "riser", -14))
    return out
