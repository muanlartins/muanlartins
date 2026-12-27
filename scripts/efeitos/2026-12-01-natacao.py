"""O educativo da natação (2026-12-01): in a private 2v2 where Luan and Duolingo could only jump and drive (no boost),
Luan explains why it works: swimmers train "educativos", a stroke taken apart (only the crawl's legs, only the left
arm, only the right), so one element is trained alone; the match's rules do the same to the car; and that's how he
learned the speed flip: the flip cancel first, then adjusting the car, and only then all of it together.

A calm explainer: his line whole (trimmed only on his pauses), the game under it, and the analogy drawn:
- **Hook** (frame 0): NATAÇÃO NO / ROCKET LEAGUE? on the game, a drop and a thump; on "natação" the water floods the
  game's half from the bottom (a splash) and the pool is there.
- **The pool** (his swimming part): a side view, under water, in the channel's Klein: the back wall's tiles and the
  floor scrolling past, a lane rope at the surface, light rippling, bubbles; a swimmer in the Olympic pictograms'
  style (Branco, a Santa swim cap for December) swimming the crawl, arms windmilling and legs kicking. On "educativo"
  the plate EDUCATIVO lands with a coach's whistle; on "o crawl" three chips (PERNAS, BRAÇO ESQ., BRAÇO DIR.), all lit.
  Each drill as he names it: "só a perna" (arms on a kickboard, the legs kicking: PERNAS lit, the rest ghosted),
  "só o braço esquerdo" (a pull buoy, the far arm), "só o braço direito" (the near arm). On "isola" the light closes
  on the arm working, everything else in the dark.
- **"Aqui parece que é a mesma coisa"**: the pool drains off the game, EDUCATIVO stays, and the chips become the
  car's: ACELERAR and FLIP light as he says them, BOOST is struck out.
- **The speed flip**: his own from the 2026-11-30 live (the clip the palhaçadas reel retimed), taken apart as he
  says it: FLIP CANCEL (the jump, the flip and the cancel, slow), AJUSTAR (the car turned back onto its wheels), a
  rewind, then JUNTA TUDO at full speed into the ball on "tudo", and a freeze: ISOLA · TREINA / JUNTA TUDO.

Everything drawn and synthesised here; no AI pictures. Helpers from 2026-11-24-palhacadas.py and
2026-11-20-hat-trick.py.
"""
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


P = _load("palhacadas_comum_natacao", "2026-11-24-palhacadas.py")
HT = _load("hat_trick_comum_natacao", "2026-11-20-hat-trick.py")
S = P.S  # P's helpers read S["ctx"]
SR = 48000
FPS = 60

GANCHO, PISCINA, EDUC, ISOLADO, AQUI, FLIP, FORMA, QUANDO, JUNTA, FIM = range(10)

# ---- live seconds (his mic, checked against its envelope)
NATACAO = 3911.98  # "natação": the flood
EDUCATIVO = 3920.09
CRAWL = 3926.33
PERNA = 3934.40
ESQUERDO = 3936.52
DIREITO = 3937.71
ISOLA = 3940.04
ISOLADO_T = 3950.18
FAZER = 3956.49  # "só pode fazer…": the car's chips come in
FLIP_T = 3957.93
ACELERAR = 3958.21
BOOST = 3959.53
NE = 3963.6  # the chips go
QUANDO_T = 3968.42  # "Quando eu aprendi o speed flip": the clip
APRENDE = 3971.23
CANCEL = 3972.44  # "flip cancel": chip 1
DEPOIS = 3973.38
AJUSTAR = 3974.48  # chip 2
NAO_SEI = 3975.60  # the rewind
JUNTA_T = 3977.52  # chip 3
TUDO = 3978.20  # the touch on the ball lands here

# ---- the 11-30 speed flip (palhaçadas' montage clip, 1080², 60 fps): its first flip. Frames 0-19 the kickoff at
# speed, 19-147 the flip slowed to 0.4 (live 138.62-139.47), 147-186 at speed; the touch on the ball at frame 176.
CLIP = "Lives/2026-11-30/Shorts/Partes/palhacadas/montagem-3bdf4047.mp4"
CLIP_N = 192
F_START, F_JUMP, F_CANCEL_END, F_LAND, F_SLOW_END, F_TOUCH = 6, 19, 100, 150, 147, 176  # 0-5: the kickoff's glow

SWIM_X = 560  # the swimmer's middle, across the lower half
PISCINA_Y = 470  # the water's surface in the pool picture (rows of the lower half)
ROW_Y = 232  # the chips' row, in the lower half (abs ~1055: under the captions, above Instagram's bottom 35 %)
HEAD_Y = 128  # the header plate (EDUCATIVO, SPEED FLIP)
NEAR = (244, 245, 247)  # Branco: the near arm, the body
FAR = (176, 194, 232)  # the far side, a step back
PROP = (255, 106, 26)  # kickboard and pull buoy
GORRO = (214, 32, 40)


def T(live, k=None):
    return S["ctx"].clock.out(live, k)


def where(o):
    st = S["ctx"].clock.starts
    return max(i for i in range(len(st) - 1) if st[i] <= o + 1e-9)


def smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


# ---------------------------------------------------------------------------------------------------- the swimmer


def arm(u):
    """A crawl arm at cycle phase u: (upper arm, forearm) angles in degrees, screen y down: 0 reaches forward,
    90 points down (the pull under the body), 180 back along the hip, 270 up (the recovery over the water)."""
    u %= 1.0
    if u < 0.6:  # the catch and pull, under water
        v = u / 0.6
        th = 180 * (v - 0.10 * math.sin(2 * math.pi * v) / (2 * math.pi) * 2)
        return th, th + 28 * math.sin(math.pi * v)
    v = (u - 0.6) / 0.4  # the recovery, high elbow, the hand trailing
    th = 180 + 180 * v
    return th, th - 80 * math.sin(math.pi * v)


def pose(o):
    """Per drill weights blended over 0.3 s as he names them: (arm angles near/far, leg angles, props, speed)."""
    clock = S["ctx"].clock
    cut = [(T(PERNA, EDUC), "perna"), (T(ESQUERDO, EDUC), "esq"), (T(DIREITO, EDUC), "dir")]
    drill, prev, since = "crawl", "crawl", 99.0
    for at, name in cut:
        if o >= at:
            prev, drill, since = drill, name, o - at
    w = smooth(since / 0.3)
    return drill, prev, w


def joints(o, drill, cx, cy):
    """Where everything is for one drill at short second o (the lower half's pixels)."""
    period = 1.5  # one arm cycle
    u = o / period
    bob = 4 * K * math.sin(2 * math.pi * u * 2)
    sh = (cx + 62 * K, cy + bob)
    hip = (cx - 100 * K, cy + 12 * K + bob * 0.6)
    head = (sh[0] + 56 * K, sh[1] - 14 * K)
    still = (6.0, 6.0)  # an arm resting forward, just under the surface
    if drill == "crawl":
        near, far = arm(u), arm(u + 0.5)
        kick, amp = 2 * math.pi * 2.0 * o, 10.0
    elif drill == "perna":
        near, far = still, (10.0, 10.0)
        kick, amp = 2 * math.pi * 2.3 * o, 17.0
    elif drill == "esq":
        near, far = still, arm(u)
        kick, amp = 0.0, 0.0
    else:
        near, far = arm(u), still
        kick, amp = 0.0, 0.0
    legs = []
    for ph in (0.0, math.pi):
        a = 180 - amp * math.sin(kick + ph) - 3
        k = a - 22 * max(0.0, math.sin(kick + ph + 0.9)) * (amp / 17)
        legs.append((a, k))
    return dict(sh=sh, hip=hip, head=head, near=near, far=far, legs=legs)


def blend(j1, j2, w):
    """Two poses mixed (angles along the short way round)."""
    def mixa(a, b):
        d = (b - a + 180) % 360 - 180
        return a + d * w
    def mixp(p, q):
        return (p[0] + (q[0] - p[0]) * w, p[1] + (q[1] - p[1]) * w)
    out = {}
    for k in ("sh", "hip", "head"):
        out[k] = mixp(j1[k], j2[k])
    for k in ("near", "far"):
        out[k] = (mixa(j1[k][0], j2[k][0]), mixa(j1[k][1], j2[k][1]))
    out["legs"] = [(mixa(a[0], b[0]), mixa(a[1], b[1])) for a, b in zip(j1["legs"], j2["legs"])]
    return out


def ahead(p, ang, length):
    r = math.radians(ang)
    return (p[0] + math.cos(r) * length, p[1] + math.sin(r) * length)


K = 1.45  # the swimmer's size (his lengths below are at 1)
BOX = (1000, 820)  # the swimmer's canvas, centred on (cx, cy)
SHIFT = 2  # cv2's sub-pixel bits


def _pt(p, ox, oy):
    return (int(round((p[0] - ox) * (1 << SHIFT))), int(round((p[1] - oy) * (1 << SHIFT))))


def capsule(lay, p, q, width, fill, ox, oy):
    """A limb: a thick line with round ends, its colour solid and its edge antialiased in the mask."""
    col, mask = lay
    a, b = _pt(p, ox, oy), _pt(q, ox, oy)
    w = max(1, int(round(width * K)))
    cv2.line(col, a, b, fill, w + 2, cv2.LINE_8, SHIFT)
    cv2.line(mask, a, b, 255, w, cv2.LINE_AA, SHIFT)
    r = int(round(w / 2 * (1 << SHIFT)))
    for c in (a, b):
        cv2.circle(col, c, r + (1 << SHIFT), fill, -1, cv2.LINE_8, SHIFT)
        cv2.circle(mask, c, r, 255, -1, cv2.LINE_AA, SHIFT)


def poly(lay, pts, fill, ox, oy, alpha=255):
    col, mask = lay
    arr = np.array([_pt(p, ox, oy) for p in pts], np.int32)
    cv2.fillPoly(col, [arr], fill, cv2.LINE_8, SHIFT)
    cv2.fillPoly(mask, [arr], alpha, cv2.LINE_AA, SHIFT)


def disc(lay, c, r, fill, ox, oy, alpha=255):
    col, mask = lay
    p = _pt(c, ox, oy)
    rr = int(round(r * (1 << SHIFT)))
    cv2.circle(col, p, rr + (1 << SHIFT), fill, -1, cv2.LINE_8, SHIFT)
    cv2.circle(mask, p, rr, alpha, -1, cv2.LINE_AA, SHIFT)


def swimmer_layers(j, drill_w, cx, cy):
    """The swimmer as RGBA layers (far arm, legs, body, near arm, props), with their top-left corner at
    (cx - BOX/2, cy - BOX/2)."""
    bw, bh = BOX
    ox, oy = cx - bw / 2, cy - bh / 2
    L = {name: (np.zeros((bh, bw, 3), np.uint8), np.zeros((bh, bw), np.uint8))
         for name in ("far", "legs", "body", "near", "props")}
    sh, hip, head = j["sh"], j["hip"], j["head"]
    # the far arm (his left: we see him from his right side), behind everything
    up, fore = j["far"]
    sh_far = (sh[0] - 6 * K, sh[1] - 4 * K)
    el = ahead(sh_far, up, 76 * K)
    hand = ahead(el, fore, 72 * K)
    capsule(L["far"], sh_far, el, 24, FAR, ox, oy)
    capsule(L["far"], el, hand, 21, FAR, ox, oy)
    j["far_hand"] = hand
    # the legs: the far one a step back, then the near one
    for (a, k), col in zip(j["legs"][::-1], (FAR, NEAR)):
        knee = ahead(hip, a, 100 * K)
        ankle = ahead(knee, k, 92 * K)
        toe = ahead(ankle, k - 8, 34 * K)
        capsule(L["legs"], hip, knee, 34, col, ox, oy)
        capsule(L["legs"], knee, ankle, 26, col, ox, oy)
        capsule(L["legs"], ankle, toe, 15, col, ox, oy)
    # the body: torso, neck, the head with a Santa swim cap (he swims to the right, face down)
    capsule(L["body"], hip, sh, 58, NEAR, ox, oy)
    capsule(L["body"], sh, ahead(sh, -14, 30 * K), 30, NEAR, ox, oy)
    r = 31 * K
    disc(L["body"], head, r, NEAR, ox, oy)
    cap = [(head[0] - r * 1.02 * math.cos(math.radians(a)), head[1] - r * 1.02 * math.sin(math.radians(a)))
           for a in range(-80, 150, 5)] + [head]
    poly(L["body"], cap, GORRO, ox, oy)
    brim = [(head[0] - r * 1.04 * math.cos(math.radians(a)), head[1] - r * 1.04 * math.sin(math.radians(a)))
            for a in (-82, 152)]
    capsule(L["body"], brim[0], brim[1], 11, NEAR, ox, oy)
    disc(L["body"], (head[0] - r * 1.05, head[1] - r * 1.2), 12 * K, NEAR, ox, oy)
    # the near arm (his right), in front
    up, fore = j["near"]
    el = ahead(sh, up, 78 * K)
    hand = ahead(el, fore, 74 * K)
    capsule(L["near"], sh, el, 27, NEAR, ox, oy)
    capsule(L["near"], el, hand, 23, NEAR, ox, oy)
    j["near_hand"] = hand
    # the props: a kickboard held ahead ("só a perna"), a pull buoy between the thighs (one arm)
    kb, pb = drill_w.get("perna", 0.0), drill_w.get("esq", 0.0) + drill_w.get("dir", 0.0)
    if kb > 0.01:
        c = hand
        pts = [(c[0] - 40 * K, c[1] - 14 * K), (c[0] + 92 * K, c[1] - 20 * K), (c[0] + 100 * K, c[1] - 6 * K),
               (c[0] - 34 * K, c[1] + 4 * K)]
        poly(L["props"], pts, PROP, ox, oy, int(255 * kb))
    if pb > 0.01:
        m = ahead(hip, j["legs"][0][0], 42 * K)
        col, mask = L["props"]
        p = _pt(m, ox, oy)
        ax = (int(34 * K * (1 << SHIFT)), int(19 * K * (1 << SHIFT)))
        cv2.ellipse(col, p, ax, 0, 0, 360, PROP, -1, cv2.LINE_8, SHIFT)
        cv2.ellipse(mask, p, ax, 0, 0, 360, int(255 * pb), -1, cv2.LINE_AA, SHIFT)
    out = {}
    for name, (c, m) in L.items():  # each cut to what it covers: blending the whole canvas five times was slow
        x, y, w, h = cv2.boundingRect(m)
        if w and h:
            out[name] = (np.dstack([c[y:y + h, x:x + w], m[y:y + h, x:x + w]]), x, y)
        else:
            out[name] = (np.zeros((1, 1, 4), np.uint8), 0, 0)
    return out, (int(ox), int(oy))


def over(dst, rgba, x0, y0, alpha=1.0):
    """An RGBA layer over dst at its top-left (x0, y0), faded."""
    h, w = rgba.shape[:2]
    fx0, fy0 = max(0, x0), max(0, y0)
    fx1, fy1 = min(dst.shape[1], x0 + w), min(dst.shape[0], y0 + h)
    if fx1 <= fx0 or fy1 <= fy0 or alpha <= 0.003:
        return
    part = rgba[fy0 - y0:fy1 - y0, fx0 - x0:fx1 - x0].astype(np.float32)
    a = part[..., 3:4] / 255 * alpha
    reg = dst[fy0:fy1, fx0:fx1].astype(np.float32)
    dst[fy0:fy1, fx0:fx1] = (reg * (1 - a) + part[..., :3] * a).astype(np.uint8)


def glow(rgba, color, radius=14, strength=1.0):
    """A soft halo of a layer's shape, in a colour."""
    a = cv2.GaussianBlur(rgba[..., 3], (0, 0), radius).astype(np.float32) * strength
    out = np.zeros_like(rgba)
    out[..., :3] = color
    out[..., 3] = np.clip(a * 1.6, 0, 255).astype(np.uint8)
    return out


# ---------------------------------------------------------------------------------------------------- the pool


def pool_static(W, H):
    """What doesn't move: the water's gradient under the surface, the air above it (the hall in the dark)."""
    y = np.arange(H, dtype=np.float32)[:, None, None]
    klein = np.array((0, 58, 190), np.float32)
    deep = np.array((0, 20, 71), np.float32)
    k = np.clip((y - PISCINA_Y) / (H - PISCINA_Y), 0, 1)
    water = klein * (1 - k ** 0.8) + deep * k ** 0.8
    air_top, air_low = np.array((0, 12, 46), np.float32), np.array((0, 30, 104), np.float32)
    ka = np.clip(y / PISCINA_Y, 0, 1)
    air = air_top * (1 - ka) + air_low * ka
    img = np.where(y >= PISCINA_Y, water, air) * np.ones((1, W, 1), np.float32)
    return img


def pool_frame(o, ctx, spot=None):
    """The pool at short second o (1080×1080 RGB, the lower half): wall tiles, floor, lane rope, light, bubbles and
    the swimmer; `spot` (0-1) closes the light on the element being trained."""
    W, H = ctx.W, ctx.GAME_H
    x_off = float(np.interp(o, S["px_t"], S["px_x"]))  # how far he has swum, in pixels
    img = S["pool_bg"].copy()
    # the back wall's tiles (parallax 0.55) and the floor (1.0) scrolling past
    tile = 66
    sx = int(x_off * 0.55) % tile
    for x in range(-sx, W, tile):
        img[PISCINA_Y + 6:H - 120, max(0, x):max(0, x) + 2] += 16
    for y in range(PISCINA_Y + 6 + 50, H - 120, tile):
        img[y:y + 2] += 16
    floor = H - 120
    img[floor:] *= 0.62
    img[floor:floor + 4] += 40
    fx = int(x_off) % 180
    for x in range(-fx, W, 180):  # the lane's black line on the floor, its tiles' seams
        img[floor + 40:floor + 70, max(0, x + 20):max(0, x + 160)] = np.array((0, 10, 38), np.float32)
    # light rippling under the surface (caustics), computed small and blown up
    t = o
    yy, xx = S["caus_grid"]
    xs = xx + x_off * 0.55 / 4
    c = (np.sin(xs * 0.21 + t * 1.7) + np.sin(yy * 0.27 - t * 1.3 + xs * 0.08) +
         np.sin((xs + yy) * 0.13 + t * 2.1))
    c = np.clip(1 - np.abs(c) / 1.2, 0, 1) ** 6
    c = cv2.resize(c.astype(np.float32), (W, H - PISCINA_Y), interpolation=cv2.INTER_CUBIC)
    depth = np.linspace(1.0, 0.35, H - PISCINA_Y, dtype=np.float32)[:, None]
    img[PISCINA_Y:] += (c * depth * 70)[..., None] * np.array((0.55, 0.8, 1.0), np.float32)
    # rays from the surface, leaning and drifting (a band drawn once, sliding)
    rays = S["rays"]
    rx0 = int(x_off * 0.3 + 40 * math.sin(t * 0.6)) % 1300
    img[PISCINA_Y:] += rays[:, rx0:rx0 + W][..., None] * (0.85 + 0.15 * math.sin(t * 1.3))
    out = np.clip(img, 0, 255).astype(np.uint8)
    # the backstroke flags over the pool, far behind (parallax 0.4), swaying a little
    fy = PISCINA_Y - 150
    fo = (x_off * 0.4) % 52
    cv2.line(out, (0, fy), (W, fy), (60, 90, 170), 2, cv2.LINE_AA)
    for x in np.arange(-fo, W + 52, 52):
        n = int((x + x_off * 0.4) // 52)
        col = ((214, 32, 40), NEAR, (133, 167, 255))[n % 3]
        sway = 3 * math.sin(t * 2 + n)
        tri = np.array([[x - 15, fy], [x + 15, fy], [x + sway, fy + 34]], np.int32)
        cv2.fillConvexPoly(out, tri, tuple(int(v * 0.55) for v in col), cv2.LINE_AA)
    # the lane rope at the surface, behind him (parallax 0.85): floats half under water
    rx = (x_off * 0.85) % 44
    for i, x in enumerate(np.arange(-rx, W + 44, 44)):
        n = int((x + x_off * 0.85) // 44)
        col = NEAR if n % 4 else (255, 106, 26)
        yb = PISCINA_Y - 2 + 2 * math.sin(t * 2.4 + x * 0.05)
        cv2.ellipse(out, (int(x), int(yb)), (19, 10), 0, 0, 360, tuple(int(v * 0.72) for v in col), -1, cv2.LINE_AA)
    # the surface: a bright wavy line, the water a shade lighter just under it
    xs = np.arange(W)
    wave = PISCINA_Y + 4 * np.sin(xs / 60 + t * 3.1) + 2 * np.sin(xs / 23 - t * 5.3)
    pts = np.stack([xs, wave], 1).astype(np.int32)
    cv2.polylines(out, [pts], False, (150, 190, 255), 3, cv2.LINE_AA)
    # the swimmer, in the middle
    cx, cy = SWIM_X, PISCINA_Y + int(24 * K)
    drill, prev, w = pose(o)
    j = blend(joints(o, prev, cx, cy), joints(o, drill, cx, cy), w) if w < 1 else joints(o, drill, cx, cy)
    weights = {prev: 1 - w, drill: w} if prev != drill else {drill: 1.0}
    layers, (lx, ly) = swimmer_layers(j, weights, cx, cy)
    # what's ghosted: the drill's active part stays, the rest fades as he names it
    act = {"crawl": {"far", "legs", "body", "near"}, "perna": {"legs"}, "esq": {"far"}, "dir": {"near"}}
    alpha = {}
    for name in ("far", "legs", "body", "near"):
        a1 = 1.0 if name in act[prev] else 0.38
        a2 = 1.0 if name in act[drill] else 0.38
        alpha[name] = a1 + (a2 - a1) * w
    # bubbles (his mouth, the hands going in) under everything else of him
    for b in S["bolhas"]:
        x = o - b["t"]
        if 0 <= x < b["life"]:
            bx = b["x"] - (x_off - b["xo"]) * 1.0 + 6 * math.sin(x * 9 + b["ph"])
            by = b["y"] - 130 * x
            if by < PISCINA_Y + 6 or bx < -20 or bx > W + 20:
                continue
            cv2.circle(out, (int(bx), int(by)), b["r"], (170, 205, 255), 2, cv2.LINE_AA)
    for name in ("far", "legs", "body", "near"):
        rgba, bx, by = layers[name]
        if name in act[drill] and drill != "crawl" and w > 0:
            pad = 40
            big = np.zeros((rgba.shape[0] + 2 * pad, rgba.shape[1] + 2 * pad, 4), np.uint8)
            big[pad:-pad, pad:-pad] = rgba
            over(out, glow(big, (133, 167, 255), 12, 0.9), lx + bx - pad, ly + by - pad, w)
        over(out, rgba, lx + bx, ly + by, alpha[name])
        if name == "legs":
            rgba, bx, by = layers["props"]
            over(out, rgba, lx + bx, ly + by, 1.0)
    # the light closing on the element trained ("isola")
    if spot:
        part = "far" if drill == "esq" else "near" if drill == "dir" else "legs"
        anchor = {"far": j["sh"], "near": j["sh"], "legs": j["hip"]}[part]
        ax, ay = anchor[0] + (40 if part != "legs" else -90), anchor[1] - 10
        mask = S["spot_mask"]
        mh, mw = mask.shape
        m = np.full((H, W), 0.0, np.float32)
        x0, y0 = int(ax - mw / 2), int(ay - mh / 2)
        fx0, fy0, fx1, fy1 = max(0, x0), max(0, y0), min(W, x0 + mw), min(H, y0 + mh)
        m[fy0:fy1, fx0:fx1] = mask[fy0 - y0:fy1 - y0, fx0 - x0:fx1 - x0]
        dark = 1 - spot * 0.66 * (1 - m)
        out[:] = (out.astype(np.float32) * dark[..., None]).astype(np.uint8)
        S["spot_anchor"] = (ax, ay)
    S["joints"] = j
    return out


def bubbles_plan(ctx):
    """Bubbles from his mouth every breath and from the hands going in."""
    rng = np.random.default_rng(21)
    out = []
    o0, o1 = ctx.clock.starts[GANCHO] + 2.5, ctx.clock.starts[AQUI]
    o = o0
    while o < o1:
        x_at = None
        for k in range(rng.integers(2, 5)):
            out.append(dict(t=o + k * 0.07, x=SWIM_X + 190 + rng.uniform(-6, 6), y=PISCINA_Y + 50,
                            xo=None, r=int(rng.integers(4, 9)), life=2.2, ph=rng.uniform(0, 6)))
        o += rng.uniform(0.5, 0.9)
    return out


# ---------------------------------------------------------------------------------------------------- the chips


def chip_sprite(ctx, text, state, size=40):
    """A chip: lit (Branco plate, Klein letters), dim (night plate, Klein claro letters faded) or struck."""
    c = ctx.cores
    font = ctx.grotesk(size)
    b = font.getbbox(text)
    tw, th = b[2] - b[0], font.getbbox("ÃQ")[3] - font.getbbox("ÃQ")[1]
    w, h = tw + 50, th + int(size * 0.7)
    im = Image.new("RGBA", (w + 24, h + 24))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 12, 16, w, h, (0, 0, 0, 120), cut=14)
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(im)
    if state == "on":
        ctx.plate(d, 12, 12, w, h, c["branco"] + (255,), cut=14)
        d.text((12 + 25 - b[0], 12 + h / 2), text, font=font, fill=c["klein"], anchor="lm")
    else:
        ctx.plate(d, 12, 12, w, h, c["klein_claro"] + (150,), cut=14)
        ctx.plate(d, 15, 15, w - 6, h - 6, c["noite"] + (235,), cut=12)
        d.text((12 + 25 - b[0], 12 + h / 2), text, font=font, fill=c["klein_claro"] + (150,), anchor="lm")
    return np.array(im)


class Row:
    """Three chips side by side, each lighting on its own moment (with a pop), and maybe struck out."""

    def __init__(self, ctx, labels, size=40):
        self.labels = labels
        self.on = [chip_sprite(ctx, s, "on", size) for s in labels]
        self.off = [chip_sprite(ctx, s, "off", size) for s in labels]
        gap = 26
        ws = [x.shape[1] - 24 for x in self.on]
        total = sum(ws) + gap * (len(ws) - 1)
        self.scale = min(1.0, 820 / total)
        x = 540 - total * self.scale / 2
        self.cx = []
        for w in ws:
            self.cx.append(x + w * self.scale / 2)
            x += (w + gap) * self.scale

    def draw(self, f, y, o, lit, t_in, alpha=1.0, struck=None, ring=None):
        """lit: per chip, the short second it lit (None: dim; a pair (on, off) dims it again at off)."""
        drop = P.back((o - t_in) / 0.3)
        for k, cx in enumerate(self.cx):
            a = alpha * min(1.0, max(0.0, (o - t_in - 0.05 * k) / 0.15))
            if a <= 0:
                continue
            state, sc = "off", 1.0
            on = lit[k]
            if on is not None:
                t_on, t_off = on if isinstance(on, tuple) else (on, None)
                if o >= t_on and (t_off is None or o < t_off):
                    state = "on"
                    sc = 1 + P.kick(o - t_on, 0.12, 0.07)
            spr = self.on[k] if state == "on" else self.off[k]
            P.blit(f, spr, cx, y - 40 * (1 - drop), self.scale * sc, a)
            if struck and struck[k] is not None and o >= struck[k]:
                u = P.ease_out((o - struck[k]) / 0.14)
                w = (spr.shape[1] - 40) * self.scale
                x0 = cx - w / 2
                cv2.line(f, (int(x0), int(y + 14)), (int(x0 + w * u), int(y - 16)), (214, 32, 40), 9, cv2.LINE_AA)
            if ring is not None and ring[k] is not None and o >= ring[k]:
                u = P.ease_out((o - ring[k]) / 0.35)
                w = (spr.shape[1] - 6) * self.scale * (1 + 0.25 * (1 - u))
                h = (spr.shape[0] - 2) * self.scale * (1 + 0.25 * (1 - u))
                cv2.ellipse(f, (int(cx), int(y)), (int(w / 2), int(h / 2)), 0, -90, -90 + 360 * u, (133, 167, 255),
                            5, cv2.LINE_AA)


def header(f, spr, y, o, t_in, t_out=None):
    if o < t_in:
        return
    a = 1.0 if t_out is None else max(0.0, 1 - (o - t_out) / 0.2)
    P.stamp_in(f, spr, 540, y, o, t_in, 1.0) if a >= 1 else P.blit(f, spr, 540, y, 1.0, a)


# ---------------------------------------------------------------------------------------------------- the clip


class Clip:
    """The 11-30 speed flip's first frames, kept as JPEGs in memory (never the raw frames: ~190 × 3.5 MB)."""

    def __init__(self, ctx):
        path = ctx.VIDEOS / CLIP
        proc = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(path), "-frames:v", str(CLIP_N), "-f", "rawvideo",
                                 "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        self.jpgs = []
        n = 1080 * 1080 * 3
        while len(self.jpgs) < CLIP_N:
            raw = proc.stdout.read(n)
            if len(raw) < n:
                break
            fr = np.frombuffer(raw, np.uint8).reshape(1080, 1080, 3)
            self.jpgs.append(cv2.imencode(".jpg", fr[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 94])[1])
        proc.kill()
        self.cache = {}

    def frame(self, i):
        i = int(min(max(i, 0), len(self.jpgs) - 1))
        if i not in self.cache:
            if len(self.cache) > 6:
                self.cache.pop(next(iter(self.cache)))
            self.cache[i] = cv2.imdecode(self.jpgs[i], cv2.IMREAD_COLOR)[..., ::-1].copy()
        return self.cache[i]

    def at(self, q):
        """Frame q (fractional: the two neighbours blended)."""
        i = int(math.floor(q))
        w = q - i
        a = self.frame(i)
        if w < 0.02 or i + 1 >= len(self.jpgs):
            return a.copy()
        return (a.astype(np.float32) * (1 - w) + self.frame(i + 1).astype(np.float32) * w).astype(np.uint8)


def real_time_frame(tau):
    """The clip's frame tau seconds into the speed flip played at its real speed (the slowed part sped back up)."""
    n = F_START + tau * FPS
    if n < F_JUMP:
        return n
    n -= F_JUMP
    slow = (F_SLOW_END - F_JUMP) / 2.5  # output frames the 0.4× part takes at real speed
    if n < slow:
        return F_JUMP + n * 2.5
    return F_SLOW_END + (n - slow)


TOUCH_TAU = (F_JUMP - F_START + (F_SLOW_END - F_JUMP) / 2.5 + (F_TOUCH - F_SLOW_END)) / FPS


def clip_index(o):
    """The clip's (fractional) frame shown at short second o, and how it's playing ("lento", "volta", "real")."""
    q0, c1, c2 = T(QUANDO_T, QUANDO), T(APRENDE, JUNTA), T(DEPOIS, JUNTA)
    r0, r1 = T(NAO_SEI, JUNTA), T(NAO_SEI, JUNTA) + 0.75
    touch = T(TUDO, JUNTA)
    play = touch - TOUCH_TAU
    if o < c1:  # the kickoff, crawling up to the jump
        return F_START + (F_JUMP - F_START) * smooth((o - q0) / (c1 - q0)), "lento"
    if o < c2:  # jump, flip, cancel
        return F_JUMP + (F_CANCEL_END - F_JUMP) * (o - c1) / (c2 - c1), "lento"
    if o < r0:  # adjusting the car back onto its wheels
        return F_CANCEL_END + (F_LAND - F_CANCEL_END) * min(1.0, (o - c2) / (r0 - 0.15 - c2)), "lento"
    if o < r1:  # the rewind
        return F_START + (F_LAND - F_START) * (1 - smooth((o - r0) / (r1 - r0))), "volta"
    if o < play:
        return float(F_START), "espera"
    return min(real_time_frame(o - play), F_TOUCH + 6), "real"


def clip_picture(o, ctx):
    q, mode = clip_index(o)
    g = S["clip"].at(q)
    touch = T(TUDO, JUNTA)
    z = 1.5 if mode != "real" else 1.5 - 0.25 * smooth((o - (touch - TOUCH_TAU)) / TOUCH_TAU)
    if o >= touch:
        z = 1.25 + 0.08 * P.ease_out((o - touch) / 0.25)
    g = P.warp(g, z, 540, 1080)  # about the bottom: the car (low in the picture) rises out of Instagram's bottom
    if mode == "volta":  # the tape rewinding: a cool cast, rolling bars
        g = (g.astype(np.float32) * np.array([0.85, 0.95, 1.15], np.float32)).clip(0, 255).astype(np.uint8)
        rows = (np.arange(g.shape[0]) + int(o * 2600)) % 150 < 8
        g[rows] = np.clip(g[rows].astype(np.int16) + 70, 0, 255).astype(np.uint8)
    return g, mode


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    S.clear()
    S["ctx"] = ctx
    S["box"], S["box_m"] = BoxReader(ctx), box_affine(ctx)
    S["cam_zoom"] = (ctx.clock.out(CAM_ZOOM[0], FORMA), ctx.clock.out(CAM_ZOOM[1], FORMA), CAM_ZOOM[2])
    W, H, GH = ctx.W, ctx.H, ctx.GAME_H
    clock = ctx.clock
    S["pool_bg"] = pool_static(W, GH)
    yy, xx = np.mgrid[0:(GH - PISCINA_Y) // 4, 0:W // 4].astype(np.float32)
    S["caus_grid"] = (yy, xx)
    rays = np.zeros((GH - PISCINA_Y, 1300 + W), np.float32)
    for k in range(9):
        x0 = k * 260 + 100
        pts = np.array([[x0, 0], [x0 + 70, 0], [x0 - 120, GH - PISCINA_Y], [x0 - 260, GH - PISCINA_Y]], np.int32)
        cv2.fillConvexPoly(rays, pts, 1.0)
    S["rays"] = cv2.GaussianBlur(rays, (0, 0), 18) * 14
    # how far he swims: faster in the crawl, slower kicking, between in one arm
    ts = np.arange(0, clock.length + 0.1, 1 / FPS)
    speed = []
    for o in ts:
        drill, prev, w = pose(o)
        v = {"crawl": 260, "perna": 120, "esq": 180, "dir": 180}
        speed.append(v[prev] * (1 - w) + v[drill] * w)
    S["px_t"], S["px_x"] = ts, np.cumsum(np.array(speed) / FPS)
    S["bolhas"] = bubbles_plan(ctx)
    for b in S["bolhas"]:
        b["xo"] = float(np.interp(b["t"], S["px_t"], S["px_x"]))
    y, x = np.mgrid[-260:260, -320:320].astype(np.float32)
    S["spot_mask"] = np.clip(1.25 - np.sqrt((x / 300) ** 2 + (y / 230) ** 2) * 1.15, 0, 1) ** 1.6
    # texts
    S["educativo"] = P.label_plate("EDUCATIVO", 64)
    S["speedflip"] = P.label_plate("SPEED FLIP", 64)
    S["live1130"] = P.label_plate("LIVE DE 30/11", 30, fill=ctx.cores["klein"], ink=ctx.cores["branco"])
    S["fim"] = P.label_plate("ISOLA · TREINA|JUNTA TUDO", 74)
    S["row_nado"] = Row(ctx, ["PERNAS", "BRAÇO ESQ.", "BRAÇO DIR."])
    S["row_carro"] = Row(ctx, ["ACELERAR", "FLIP", "BOOST"])
    S["row_flip"] = Row(ctx, ["FLIP CANCEL", "AJUSTAR", "JUNTA TUDO"])
    S["clip"] = Clip(ctx)
    S["last_top"] = None
    S["last_bottom"] = None
    S["foam"] = [np.random.default_rng(k).random(W).astype(np.float32) for k in range(4)]
    # the camera's framing changes at each jump cut, so a cut inside his talk reads as a new shot
    S["enquadra"] = {PISCINA: 1.07, ISOLADO: 1.07, FLIP: 1.0}
    S["flood"] = (T(NATACAO, GANCHO), clock.starts[PISCINA] - 0.12)
    S["drain"] = (clock.starts[AQUI] + 0.02, clock.starts[AQUI] + 0.6)
    print("  natação:", {"enchente": [round(x, 2) for x in S["flood"]], "ralo": [round(x, 2) for x in S["drain"]],
                         "toque": round(T(TUDO, JUNTA), 2), "fim": round(clock.length, 2)})


# ---------------------------------------------------------------------------------------------------- per frame


def water_edge(f, bottom, pool, y_edge, o):
    """The pool under a wavy edge at y_edge (rows of the lower half), the game above it, foam on the line."""
    W, GH = bottom.shape[1], bottom.shape[0]
    xs = np.arange(W)
    edge = y_edge + 10 * np.sin(xs / 70 + o * 7) + 5 * np.sin(xs / 29 - o * 11)
    rows = np.arange(GH)[:, None]
    m = (rows >= edge[None, :]).astype(np.float32)
    m = cv2.GaussianBlur(m, (0, 0), 1.2)[..., None]
    above = bottom.astype(np.float32)
    # the game just above the line shimmers and darkens a little, as if wet
    near_line = np.clip(1 - (edge[None, :] - rows) / 90, 0, 1)[..., None]
    above = above * (1 - 0.35 * near_line) + np.array((0, 47, 167), np.float32) * 0.35 * near_line
    out = above * (1 - m) + pool.astype(np.float32) * m
    foam = np.clip(1 - np.abs(rows - edge[None, :]) / 7, 0, 1) * (0.6 + 0.4 * S["foam"][int(o * 20) % 4][None, :])
    out = out * (1 - foam[..., None]) + 245 * foam[..., None]
    bottom[:] = np.clip(out, 0, 255).astype(np.uint8)


# ---------------------------------------------------------------------------------------------------- the hat


LIVE_MP4 = "Lives/2026-12-01/14-26-45 Live.mp4"
CAM_ZOOM = (3965.5, 3968.25, 1.1)  # the roteiro's camera "zoom" (stretch FORMA): applied before antes, so the hat too


class BoxReader:
    """The live's camera box (palco's, with the filter's costume), frame by frame from a stretch's start, the way
    destaque.piece reads it (-ss at the stretch's start, 60 fps); restarts when asked out of order (previews)."""

    def __init__(self, ctx):
        self.path, self.box, self.proc, self.at = ctx.VIDEOS / LIVE_MP4, D.PALCO, None, None

    def frame(self, k, i):
        if self.at != (k, i):
            if self.proc:
                self.proc.kill()
            bx, by, bw, bh = self.box
            t = S["ctx"].clock.spans[k][0] + i / D.FPS
            self.proc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(self.path), "-vf",
                                          f"crop={bw}:{bh}:{bx}:{by},fps={D.FPS}", "-f", "rawvideo", "-pix_fmt",
                                          "rgb24", "-"], stdout=subprocess.PIPE)
        bw, bh = self.box[2], self.box[3]
        raw = self.proc.stdout.read(bw * bh * 3)
        if len(raw) < bw * bh * 3:
            self.at = None
            return None
        self.at = (k, i + 1)
        return np.frombuffer(raw, np.uint8).reshape(bh, bw, 3)


def box_affine(ctx):
    """Box pixels to the short's camera half, as clipe.hd_camera places them: the box blown up to 720 rows in the
    middle of 1280×720, then PALCO_RECORTE scaled to W×CAM_H (pixel centres kept, as ffmpeg's scale does)."""
    bx, by, bw, bh = D.PALCO
    x, y, w, h = D.PALCO_RECORTE
    vw = round(720 * bw / bh / 2) * 2
    left = (1280 - vw) // 2
    s1x, s1y, s2x, s2y = vw / bw, 720 / bh, ctx.W / w, ctx.CAM_H / h
    # centre mapping: X = (x + .5) s1 - .5 + left; Y' = (X - x0 + .5) s2 - .5
    ax, ay = s1x * s2x, s1y * s2y
    cx = ((0.5 * s1x - 0.5 + left - x) + 0.5) * s2x - 0.5
    cy = ((0.5 * s1y - 0.5 - y) + 0.5) * s2y - 0.5
    return np.float64([[ax, 0, cx], [0, ay, cy]])


def solid_hat(f, o, k, ctx):
    """The costume's Santa hat opaque, as the live's box shows it. destaque's mask (the box against Câmera.mkv, the
    difference in luma) misses the hat's red over Klein (about the same brightness), so the soft mask's edge blurred
    it to purple. Here the hat is keyed by colour in the box itself (red cone + the white fur and pompom joined to it)
    and laid over the camera half where destaque put the box."""
    i = int(round((o - ctx.clock.starts[k]) * D.FPS))
    box = S["box"].frame(k, i)
    if box is None:
        return
    m = S["box_m"].copy()
    a0, a1, z = S["cam_zoom"]
    if k == FORMA and a0 <= o < a1:  # destaque's camera zoom, centred as its default
        u = 1 + (z - 1) * D.ease((o - a0) / (a1 - a0))
        cx, cy = ctx.W / 2, ctx.CAM_H * 0.45
        zm = np.float64([[u, 0, (1 - u) * cx], [0, u, (1 - u) * cy], [0, 0, 1]])
        m = (zm @ np.vstack([m, [0, 0, 1]]))[:2]
    W, CH = ctx.W, ctx.CAM_H
    pic = cv2.warpAffine(box, m, (W, CH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
    sm = cv2.resize(box, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC).astype(np.int16)
    r, g, b = sm[..., 0], sm[..., 1], sm[..., 2]
    red = (r > 105) & (r - g > 65) & (r - b > 45)
    lo, hi = sm.min(axis=2), sm.max(axis=2)
    white = (lo > 150) & (hi - lo < 60)
    both = cv2.morphologyEx((red | white).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(both, connectivity=8)
    if n < 2:
        return
    reds = np.bincount(lab[red], minlength=n)
    keep = np.zeros(n, np.uint8)
    keep[1:] = reds[1:] > 300
    if not keep.any():
        return
    hat = keep[lab] * 255
    # holes (the velvet's dark folds) filled: everything the outer contour holds
    cs, _ = cv2.findContours(hat, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(hat, cs, -1, 255, -1)
    hat = cv2.dilate(hat, np.ones((3, 3), np.uint8))
    m2 = m.copy()
    m2[:, :2] /= 2
    m2[:, 2] -= m[:, 0:2].sum(axis=1) * 0.25  # the 2× key's pixel centres
    alpha = cv2.warpAffine(hat, m2, (W, CH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    alpha = cv2.GaussianBlur(alpha, (0, 0), 1.6).astype(np.float32)[..., None] / 255
    top = f[:CH]
    ys, xs = np.nonzero(alpha[..., 0] > 0.004)
    if not len(ys):
        return
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    a = alpha[y0:y1, x0:x1]
    top[y0:y1, x0:x1] = (top[y0:y1, x0:x1] * (1 - a) + pic[y0:y1, x0:x1] * a).astype(np.uint8)


def frame_camera(f, o, k, ctx):
    z = S["enquadra"].get(k, 1.0)
    if abs(z - 1) > 1e-3:
        f[:ctx.CAM_H] = P.warp(f[:ctx.CAM_H], z, ctx.W / 2, ctx.CAM_H * 0.6)


def antes(f, o, ctx):
    k = where(o)
    CAM_H = ctx.CAM_H
    solid_hat(f, o, k, ctx)
    frame_camera(f, o, k, ctx)
    bottom = f[CAM_H:]
    a, b = S["flood"]
    if k == GANCHO and o >= a:
        u = smooth((o - a) / (b - a))
        pool = pool_frame(o, ctx)
        water_edge(f, bottom, pool, ctx.GAME_H * (1 - u) - 30 * u, o)
    elif k in (PISCINA, EDUC, ISOLADO):
        spot = None
        if k == EDUC and o >= T(ISOLA, EDUC):
            spot = smooth((o - T(ISOLA, EDUC)) / 0.5)
        elif k == ISOLADO:
            spot = 1.0
        bottom[:] = pool_frame(o, ctx, spot)
    elif k == AQUI:
        a, b = S["drain"]
        if o < b:
            u = smooth((o - a) / (b - a))
            pool = pool_frame(o, ctx, 1.0 - u)
            water_edge(f, bottom, pool, -30 + (ctx.GAME_H + 60) * u, o)
    elif k in (QUANDO, JUNTA):
        w0 = T(QUANDO_T, QUANDO)
        if o >= w0:
            g, mode = clip_picture(o, ctx)
            x = o - w0
            if x < 0.3:  # a 45° wipe from the left, the brand's cut
                u = P.ease_out(x / 0.3)
                GH = ctx.GAME_H
                edge = -GH + (ctx.W + 2 * GH) * u
                yy, xx = np.mgrid[0:GH, 0:ctx.W]
                m = ((xx + yy * 0.6) < edge).astype(np.float32)[..., None]
                bottom[:] = (bottom.astype(np.float32) * (1 - m) + g.astype(np.float32) * m).astype(np.uint8)
                band = np.abs((xx + yy * 0.6) - edge) < 10
                bottom[band] = (244, 245, 247)
            else:
                bottom[:] = g
            touch = T(TUDO, JUNTA)
            if o >= touch:
                P.flash(bottom, 0.85 * math.exp(-(o - touch) / 0.09))
        if k == JUNTA:
            S["last_top"] = f[:CAM_H].copy()
            S["last_bottom"] = bottom.copy()
    elif k == FIM:
        x = o - ctx.clock.starts[FIM]
        if S["last_top"] is not None:
            f[:CAM_H] = P.warp(S["last_top"], 1 + 0.03 * smooth(x / 1.2), ctx.W / 2, CAM_H * 0.42)
            bottom[:] = P.warp(S["last_bottom"], 1 + 0.05 * smooth(x / 1.2), ctx.W / 2, 600)
        # the colour going a little, so the stamp is what's left to read
        grey = f.mean(axis=2, keepdims=True)
        u = smooth(x / 0.3) * 0.45
        f[:] = (f * (1 - u) + grey * u).astype(np.uint8)


def depois(f, o, ctx):
    k = where(o)
    CAM_H = ctx.CAM_H
    clock = ctx.clock
    y_head, y_row = CAM_H + HEAD_Y, CAM_H + ROW_Y
    # EDUCATIVO: from the word to the car's chips going (the same plate over the pool and over the car)
    e0 = T(EDUCATIVO, PISCINA)
    ne = T(NE, FLIP)
    if PISCINA <= k <= FLIP and o >= e0:
        header(f, S["educativo"], y_head, o, e0, ne)
    if k in (PISCINA, EDUC, ISOLADO) and o >= T(CRAWL, PISCINA):
        row = S["row_nado"]
        t_in = T(CRAWL, PISCINA)
        perna, esq, dir_ = T(PERNA, EDUC), T(ESQUERDO, EDUC), T(DIREITO, EDUC)
        on0 = t_in + 0.1
        lit = [(on0, esq), (on0, perna) if o < esq else (esq, dir_), (on0, perna) if o < dir_ else (dir_, None)]
        if o >= perna:
            lit = [(perna, esq), (esq, dir_), (dir_, None)]
        ring = [None, None, T(ISOLA, EDUC)]
        row.draw(f, y_row, o, lit, t_in, ring=ring)
    if k == AQUI or k == FLIP:
        t_in = T(FAZER, AQUI)
        if o >= t_in and o < ne + 0.25:
            row = S["row_carro"]
            a = 1.0 if o < ne else max(0.0, 1 - (o - ne) / 0.2)
            row.draw(f, y_row, o, [T(ACELERAR, FLIP), T(FLIP_T, FLIP), None], t_in, alpha=a,
                     struck=[None, None, T(BOOST, FLIP)])
    if k in (QUANDO, JUNTA):
        w0 = T(QUANDO_T, QUANDO)
        if o >= w0 + 0.15:
            header(f, S["speedflip"], y_head, o, w0 + 0.15)
            P.blit(f, S["live1130"], 540, CAM_H + 300, 1.0, min(1.0, (o - w0 - 0.3) / 0.2))
            row = S["row_flip"]
            lit = [T(CANCEL, JUNTA), T(AJUSTAR, JUNTA), T(JUNTA_T, JUNTA)]
            row.draw(f, y_row, o, lit, w0 + 0.25)
    if k == FIM:
        x = o - clock.starts[FIM]
        row = S["row_flip"]
        row.draw(f, y_row, o, [0, 0, 0], -1)
        P.blit(f, S["speedflip"], 540, y_head, 1.0, 1.0)
        P.stamp_in(f, S["fim"], 540, CAM_H + 560, o, clock.starts[FIM] + 0.08, 1.0)


# ---------------------------------------------------------------------------------------------------- the sound


def drop():
    """A water drop: a short pitched bloop with a splash."""
    t = np.arange(int(0.25 * SR)) / SR
    f = 600 + 1500 * (1 - np.exp(-t / 0.03))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)
    n = P.band(np.random.default_rng(31).standard_normal(len(t)).astype(np.float32), 1500, 8000) * np.exp(-t / 0.03)
    return P.peak1(tone + 0.3 * n)


def splash(d=1.0, seed=3, bright=1.0):
    """A body of water thrown: a noise burst through a falling band, then droplets."""
    t = np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(seed)
    n = rng.standard_normal(len(t)).astype(np.float32)
    body = P.band(n, 300, 5000 * bright) * P.env(t, 0.01, 0.18)
    hiss = P.band(n, 2500, 11000) * P.env(t, 0.03, 0.35) * 0.5
    drops = np.zeros(len(t), np.float32)
    for _ in range(int(14 * d)):
        at = rng.uniform(0.08, d * 0.8)
        dd = drop()[: int(0.12 * SR)] * rng.uniform(0.1, 0.35)
        i = int(at * SR)
        drops[i:i + len(dd)] += dd[: len(drops) - i]
    return P.peak1(np.tanh(1.4 * (body + hiss)) + drops)


def stroke_splash(seed):
    """A hand going in: small."""
    return splash(0.28, seed, 0.8) * 0.8


def underwater(d):
    """Under water: a low rumble with slow bubbles."""
    t = np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(41)
    n = rng.standard_normal(len(t)).astype(np.float32)
    rumble = P.band(n, 40, 380) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.3 * t))
    out = rumble.astype(np.float32)
    for _ in range(int(d * 2.2)):
        at = rng.uniform(0, d - 0.3)
        tt = np.arange(int(0.09 * SR)) / SR
        b = np.sin(2 * np.pi * np.cumsum(300 + 900 * (tt / 0.09) ** 1.5) / SR) * np.exp(-tt / 0.03)
        i = int(at * SR)
        out[i:i + len(b)] += b * rng.uniform(0.3, 0.8)
    e = np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.3)
    return P.peak1(out * e)


def whistle(d=0.55):
    """A coach's pea whistle: ~2.9 kHz trilled by the pea at ~38 Hz (palhaçadas 11-30's)."""
    t = np.arange(int(d * SR)) / SR
    f = 2900 * (1 + 0.035 * np.sin(2 * np.pi * 38 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    air = P.band(np.random.default_rng(3).standard_normal(len(t)).astype(np.float32), 2000, 6000) * 0.15
    e = np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.05)
    return P.peak1((x * (0.75 + 0.25 * np.sin(2 * np.pi * 38 * t)) + air) * e)


def gurgle(d=0.9):
    """The pool draining: bubbling resonances sliding down, a suck at the end."""
    t = np.arange(int(d * SR)) / SR
    rng = np.random.default_rng(55)
    out = np.zeros(len(t), np.float32)
    k = 0
    at = 0.0
    while at < d - 0.1:
        tt = np.arange(int(0.07 * SR)) / SR
        f0 = 700 - 400 * at / d + rng.uniform(-80, 80)
        b = np.sin(2 * np.pi * np.cumsum(f0 + 500 * tt / 0.07) / SR) * np.exp(-tt / 0.02)
        i = int(at * SR)
        out[i:i + len(b)] += b[: len(out) - i] * rng.uniform(0.4, 1.0)
        at += rng.uniform(0.025, 0.06)
        k += 1
    n = P.band(rng.standard_normal(len(t)).astype(np.float32), 200, 1200) * np.minimum(1, t / d) ** 2 * 0.6
    return P.peak1(out + n)


def swell(d=1.2):
    """A soft low swell: the light closing in."""
    t = np.arange(int(d * SR)) / SR
    x = sum(np.sin(2 * np.pi * f0 * t) * g for f0, g in ((110, 1.0), (165, 0.5), (220, 0.35), (330, 0.15)))
    e = np.minimum(1, t / (d * 0.7)) ** 2 * np.minimum(1, (d - t) / 0.25)
    return P.peak1(x * e)


def chord(d=2.0):
    """The ending: a warm major chord, bell-like on top."""
    t = np.arange(int(d * SR)) / SR
    out = np.zeros(len(t), np.float32)
    for f0, g in ((261.63, 1.0), (329.63, 0.8), (392.0, 0.7), (523.25, 0.5)):
        out += g * np.sin(2 * np.pi * f0 * t) * np.exp(-t / 1.2) * np.minimum(1, t / 0.01)
        out += 0.25 * g * np.sin(2 * np.pi * f0 * 2.0 * t) * np.exp(-t / 0.5)
    return P.peak1(out * np.minimum(1, (d - t) / 0.4))


def sons(ctx):
    clock = ctx.clock
    out = []
    # the hook: a drop and a thump under the title; the flood
    out.append((0.0, drop(), -14))
    out.append((0.0, HT.kick808(SR, 0.6, 2.2), -15))
    a, b = S["flood"]
    out.append((a - 0.05, splash(1.4, 3), -11))
    out.append((a, P.whoosh(0.9), -18))
    # under water, all the pool long (each stretch its own, so the cuts cut it too)
    for k in (PISCINA, EDUC, ISOLADO):
        s0, s1 = clock.starts[k], clock.starts[k + 1]
        out.append((s0, underwater(s1 - s0), -27))
    # the hands going in: each windmilling arm's entry, the crawl's both, one arm's one
    o = clock.starts[PISCINA]
    period = 1.5
    seed = 0
    while o < clock.starts[AQUI]:
        drill, _, _ = pose(o)
        for off, active in ((0.0, drill in ("crawl", "dir")), (0.5, drill in ("crawl", "esq"))):
            if active:
                out.append((o + off * period, stroke_splash(seed), -27))
                seed += 1
        o += period
    out.append((T(EDUCATIVO, PISCINA), whistle(0.5), -17))
    out.append((T(EDUCATIVO, PISCINA), "pop", -20))
    out.append((T(CRAWL, PISCINA) + 0.1, "pop", -20))
    for t in (PERNA, ESQUERDO, DIREITO):
        out.append((T(t, EDUC), "pop", -18))
        out.append((T(t, EDUC) + 0.02, splash(0.4, int(t), 0.7), -24))
    out.append((T(ISOLA, EDUC), swell(1.0), -17))
    out.append((T(ISOLA, EDUC) + 0.3, P.ding(1318.5, 1.0), -22))
    out.append((T(ISOLADO_T, ISOLADO) + 0.2, P.ding(1568.0, 1.0), -22))
    # the drain
    a, b = S["drain"]
    out.append((a - 0.05, gurgle(0.9), -15))
    out.append((a, P.whoosh(0.6), -18))
    # the car's chips: in, lit, struck
    out.append((T(FAZER, AQUI), "pop", -21))
    out.append((T(FLIP_T, FLIP), "pop", -18))
    out.append((T(ACELERAR, FLIP), "pop", -18))
    out.append((T(BOOST, FLIP), P.slash(0.25), -16))
    # the speed flip: the wipe, chips, the rewind, the riser into the touch, the touch
    w0 = T(QUANDO_T, QUANDO)
    out.append((w0 - 0.1, P.whoosh(0.4), -15))
    out.append((T(CANCEL, JUNTA), "pop", -17))
    out.append((T(AJUSTAR, JUNTA), "pop", -17))
    r0 = T(NAO_SEI, JUNTA)
    out.append((r0, "rebobinar", -17))
    touch = T(TUDO, JUNTA)
    play = touch - TOUCH_TAU
    out.append((play - 0.3, HT.riser(SR, touch - play + 0.3), -19))
    out.append((T(JUNTA_T, JUNTA), "pop", -16))
    out.append((touch, "impact-boom", -9))
    out.append((touch, "hit", -12))
    out.append((touch + 0.04, HT.chime(SR, (1046.5, 1318.5, 1568.0)), -14))
    # the ending
    f0 = clock.starts[FIM]
    out.append((f0 + 0.08, HT.kick808(SR, 1.0, 2.4), -12))
    out.append((f0 + 0.1, chord(clock.length - f0), -15))
    return out
