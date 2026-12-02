"""O Duolingo é diferente (2026-11-30): the viewer Duolingo's day in the live of private matches with viewers. Luan
put a picture of a parrot with a Giga Chad's face up as "the Duolingo" and kept coming back to it. Luan's asks for
this reel (12-01): the picture first, pixelated as a teaser while he builds it up, then revealed with a bang; only the
plays he comments on; "corta a relação"; and more of the ending, him faking surprise at the sub he gifted.

The beats (stretch numbers as in the roteiro):

- 0 (hook): "Espera, que eu tenho uma missão muito importante: de colocar a imagem do…" over the parrot in big
  mosaic blocks under the roteiro's title, a "CARREGANDO IMAGEM" bar filling to 99% and hanging there, a heartbeat
  and a riser.
- 1-2 (the reveal): on "Olha isso, cara" the blocks resolve, white flash, shake, impact-boom and choir, glints
  twinkling round his head; "Esse aqui é o Duolingo" with a lower third (GRAND CHAMPION 1 NO 3V3: Luan's words at
  4158 s, "é você que tem o GC1 no 3v3").
- 3 (his kickoff goal, Luan narrating): the roteiro's flash and punch on DUOLINGGO MARCOU!
- 4-6 ("um replay da cara do Duolingo nesse exato momento"): the channel's band wipes in, the picture comes back as a
  TV replay (REPLAY tag, drained, vignette) pushing in on his face, and Luan's anatomy reading is drawn on it as a
  telestrator: a ring on the chin, QUEIXO DE BOLINHA; his cheeks blushing red, RUBRO; the jaw's folds, MÚSCULOS
  FACIAIS; then a BIZARRO stamp slammed on, kicked again on the second "bizarro".
- 7 (his goal in the narrated match, "deixou no meio e o Duolingo não dá mole"): the roteiro's flash and punch.
- 8 (the 1v1 against Luan, "se isso entra… corta a relação"): an AMIZADE plate cut in two by a blade on "relação",
  the halves falling to a slide whistle.
- 9-14 (the gifted sub): a gift box drops on "recompensa", shakes over a drum roll while he says "dar um sub… de
  presente de um mês" (a chip says it), the roteiro punches into his face on "Caraca, eu não acredito!" over a
  dun-dun-DUN, the box bursts on "Duolingo!" into confetti and the parrot pops out to a choir; on "Já tem o nível de
  atuação necessário pra esse ramo" a spotlight closes on him and MELHOR ATOR slams in to applause.

Everything drawn and synthesised here; the only picture is the parrot Luan showed on the live (papagaio.png, cut from
the live at 3414 s). No AI pictures.
"""
import math
import shutil

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

H0, H1, H2, K, F1, F2, F3, G2, C, S1, S2, S4, S5, S6, S8 = range(15)

# live seconds, from --palavras and the mic's level
REVEAL = 3405.58  # "Olha"
LOWER = 3412.95  # the lower third, "Esse aqui é o Duolingo"
QUEIXO, RUBRO, MUSC, BIZ, BIZ2 = 3577.37, 3579.78, 3581.28, 3583.09, 3584.17
AMIZADE_IN, AMIZADE_CUT = 10378.45, 10378.92  # "corta" … "relação"
DROP = 17923.19  # "momento de dar a recompensa"
CHIP = 17939.30  # "de presente de um mês"
CARACA = 17943.59
BURST = 17944.67  # "Duolingo!"
GOSTOU = 17952.47
SPOT = 17957.18  # "Já tem o nível…"
ATOR = 17958.45  # "atuação"

# the parrot (papagaio.png, 1077×1080 drawn into the 1080×1080 lower half): its face's points
FACE = (630, 430)
CHIN = (735, 610)
CHEEK = (585, 430)
JAW = (520, 540)

S = {}


# ---------------------------------------------------------------------------------------------------- helpers


def where(o, ctx):
    st, sp = ctx.clock.starts, ctx.clock.spans
    k = max([i for i in range(len(sp)) if st[i] <= o + 1e-9] or [0])
    return k, sp[k][0] + (o - st[k])


def at(ctx, live, k):
    return ctx.clock.out(live, k)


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


def centred(f, spr, cx, cy, scale=1.0, alpha=1.0, angle=0.0):
    """A sprite centred on (cx, cy), scaled and turned (degrees)."""
    if alpha <= 0.003 or scale <= 0.01:
        return
    if abs(angle) > 0.05 or abs(scale - 1) > 0.002:
        h, w = spr.shape[:2]
        side = int(math.hypot(w, h) * scale) + 4
        m = cv2.getRotationMatrix2D((w / 2, h / 2), angle, scale)
        m[0, 2] += side / 2 - w / 2
        m[1, 2] += side / 2 - h / 2
        spr = cv2.warpAffine(spr, m, (side, side), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
    h, w = spr.shape[:2]
    over(f, spr, cx - w / 2, cy - h / 2, alpha)


def flash(part, a, color=(255, 255, 255)):
    if a > 0.004:
        part[:] = (part.astype(np.float32) * (1 - a) + np.array(color, np.float32) * a).astype(np.uint8)


def pixelate(img, b):
    if b <= 1.5:
        return img
    h, w = img.shape[:2]
    small = cv2.resize(img, (max(1, int(round(w / b))), max(1, int(round(h / b)))), interpolation=cv2.INTER_AREA)
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_NEAREST)


def zoom_about(img, z, c, dx=0.0, dy=0.0):
    m = np.float32([[z, 0, (1 - z) * c[0] + dx], [0, z, (1 - z) * c[1] + dy]])
    return cv2.warpAffine(img, m, (img.shape[1], img.shape[0]), flags=cv2.INTER_LINEAR,
                          borderMode=cv2.BORDER_REFLECT101)


def mapped(p, z, c):
    return c[0] + z * (p[0] - c[0]), c[1] + z * (p[1] - c[1])


# ---------------------------------------------------------------------------------------------------- sprites


def plate_sprite(ctx, text, size, fill, ink, padx=32, pady=17, cut=None):
    """A line on the brand's plate cut at 45°, with a soft shadow."""
    f = ctx.grotesk(size)
    box = f.getbbox(text)
    w_, h_ = box[2] - box[0], box[3] - box[1]
    pw, ph = w_ + 2 * padx, h_ + 2 * pady
    img = Image.new("RGBA", (pw + 40, ph + 40))
    sh = Image.new("RGBA", img.size)
    ctx.plate(ImageDraw.Draw(sh), 25, 28, pw, ph, (0, 0, 0, 150), cut)
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(9)))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 20, 20, pw, ph, fill, cut)
    d.text((20 + padx - box[0], 20 + pady - box[1]), text, font=f, fill=ink)
    return np.array(img)


def sprite_lower(ctx, role, name):
    """A lower third: the role on a small Klein plate, the name big in Branco on the night plate (11-28's)."""
    c = ctx.cores
    fr, fn = ctx.grotesk(28), ctx.grotesk(60)
    wr, wn = int(fr.getlength(role)) + 40, int(fn.getlength(name)) + 64
    w = max(wr, wn) + 20
    im = Image.new("RGBA", (w + 16, 156))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 6, 46, wn, 92, (0, 0, 0, 130))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 0, 40, wn, 92, c["noite"] + (242,))
    d.rectangle((0, 40, 8, 132), fill=c["klein_claro"])
    d.text((32, 50), name, font=fn, fill=c["branco"])
    ctx.plate(d, 0, 0, wr, 46, c["klein"] + (255,), cut=12)
    d.text((20, 6), role, font=fr, fill=c["branco"])
    return np.array(im)


def sprite_replay(ctx):
    c = ctx.cores
    f = ctx.grotesk(34)
    w = int(f.getlength("REPLAY")) + 82
    im = Image.new("RGBA", (w + 10, 64))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 0, 4, w, 54, c["branco"] + (255,))
    d.polygon([(22, 18), (22, 44), (42, 31)], fill=c["klein"])
    d.text((54, 10), "REPLAY", font=f, fill=c["klein"])
    return np.array(im)


def lattice(w, h, base=(0, 47, 167), step=36):
    y, x = np.mgrid[0:h, 0:w]
    img = np.zeros((h, w, 3), np.float32) + np.array(base, np.float32)
    img *= np.clip(1 - np.abs((x / max(w, 1)) - 0.5) * 1.4, 0.55, 1)[..., None]
    lines = (((x + y) % step) < 2) | (((x - y) % step) < 2)
    return np.where(lines[..., None], img * 0.82 + 255 * 0.18, img).astype(np.uint8)


def sprite_wipe(ctx, h):
    """The channel's band (11-24's and 11-28's replay wipe): Klein with the lattice, cut at 45° both sides with Klein
    claro edges, the mark and "muanlartins" in its middle."""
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
    tww = 150 + 16 + f.getlength(txt)
    x0 = (bw + h) / 2 - tww / 2
    im.alpha_composite(mark, (int(x0), int(h / 2 - 75)))
    ImageDraw.Draw(im).text((x0 + 166, h / 2 - 58), txt, font=f, fill=c["branco"])
    return np.array(im)


def wipe(f, o, t0, spr, ctx, dur=0.5):
    """The band crossing the frame from right to left, covering it whole on t0."""
    x = (o - t0) / dur + 0.5
    if not 0 <= x <= 1:
        return
    w = spr.shape[1]
    v = 2 * x - 1
    u = 0.5 + 0.11 * v + 0.39 * v ** 3  # fast in, slow while it covers, fast out
    over(f, spr, ctx.W + 40 - u * (ctx.W + w + 80), 0)


def sprite_stamp(ctx, text, size=150):
    """A stamp: Klein capitals on the Branco plate inside a Klein claro frame."""
    c = ctx.cores
    f = ctx.grotesk(size)
    box = f.getbbox(text)
    w_, h_ = box[2] - box[0], box[3] - box[1]
    pw, ph = w_ + 90, h_ + 70
    im = Image.new("RGBA", (pw + 60, ph + 60))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 36, 40, pw, ph, (0, 0, 0, 170))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 30, 30, pw, ph, c["klein_claro"] + (255,))
    ctx.plate(d, 42, 42, pw - 24, ph - 24, c["branco"] + (255,))
    d.text((30 + 45 - box[0], 30 + 35 - box[1]), text, font=f, fill=c["klein"])
    return np.array(im)


def sprite_amizade(ctx):
    c = ctx.cores
    f = ctx.grotesk(130)
    text = "AMIZADE"
    box = f.getbbox(text)
    pw, ph = box[2] - box[0] + 100, box[3] - box[1] + 76
    im = Image.new("RGBA", (pw + 60, ph + 60))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 36, 40, pw, ph, (0, 0, 0, 160))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 30, 30, pw, ph, c["branco"] + (255,))
    d.text((30 + 50 - box[0], 30 + 38 - box[1]), text, font=f, fill=c["klein"])
    return np.array(im)


def sprite_card(ctx, img, h=620):
    """The parrot as a card: the picture on the brand's plate shape with a Branco edge and a shadow."""
    c = ctx.cores
    pic = cv2.resize(img, (h, h), interpolation=cv2.INTER_AREA)
    edge = 14
    side = h + 2 * edge
    im = Image.new("RGBA", (side + 60, side + 60))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 36, 42, side, side, (0, 0, 0, 170), 70)
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 30, 30, side, side, c["branco"] + (255,), 70)
    mask = Image.new("L", (h, h))
    ctx.plate(ImageDraw.Draw(mask), 0, 0, h, h, 255, 60)
    im.paste(Image.fromarray(pic), (30 + edge, 30 + edge), mask)
    return np.array(im)


def sprite_box(ctx):
    """A gift box in the channel's colours: (body, lid) RGBA."""
    c = ctx.cores
    bw, bh, lw, lh = 360, 270, 410, 92
    body = Image.new("RGBA", (bw + 40, bh + 40))
    d = ImageDraw.Draw(body)
    d.rectangle((20, 20, 20 + bw, 20 + bh), fill=c["klein"] + (255,))
    d.rectangle((20, 20 + bh - 40, 20 + bw, 20 + bh), fill=c["klein_escuro"] + (255,))
    d.rectangle((20 + bw / 2 - 28, 20, 20 + bw / 2 + 28, 20 + bh), fill=c["branco"] + (255,))
    d.rectangle((20, 20, 20 + bw, 20 + bh), outline=c["klein_claro"] + (255,), width=6)
    lid = Image.new("RGBA", (lw + 40, lh + 130))
    d = ImageDraw.Draw(lid)
    top = 110
    # the bow: two loops and a knot
    d.ellipse((20 + lw / 2 - 120, top - 100, 20 + lw / 2 - 6, top - 4), outline=c["branco"] + (255,), width=26)
    d.ellipse((20 + lw / 2 + 6, top - 100, 20 + lw / 2 + 120, top - 4), outline=c["branco"] + (255,), width=26)
    d.rectangle((20, top, 20 + lw, top + lh), fill=(18, 72, 205, 255))
    d.rectangle((20, top, 20 + lw, top + lh), outline=c["klein_claro"] + (255,), width=6)
    d.rectangle((20 + lw / 2 - 30, top, 20 + lw / 2 + 30, top + lh), fill=c["branco"] + (255,))
    d.ellipse((20 + lw / 2 - 30, top - 40, 20 + lw / 2 + 30, top + 14), fill=c["branco"] + (255,))
    return np.array(body), np.array(lid)


def sprite_ator(ctx):
    """MELHOR ATOR on the Branco plate with five gold stars over it."""
    c = ctx.cores
    f = ctx.grotesk(104)
    text = "MELHOR ATOR"
    box = f.getbbox(text)
    pw, ph = box[2] - box[0] + 90, box[3] - box[1] + 60
    im = Image.new("RGBA", (pw + 60, ph + 150))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 36, 130, pw, ph, (0, 0, 0, 170))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 30, 120, pw, ph, c["branco"] + (255,))
    d.text((30 + 45 - box[0], 120 + 30 - box[1]), text, font=f, fill=c["klein"])
    gold = (255, 201, 60, 255)
    cx0 = 30 + pw / 2
    for i in range(5):
        x = cx0 + (i - 2) * 86
        r1, r2 = 36, 15
        pts = [(x + (r1 if j % 2 == 0 else r2) * math.sin(j * math.pi / 5),
                58 - (r1 if j % 2 == 0 else r2) * math.cos(j * math.pi / 5)) for j in range(10)]
        d.polygon(pts, fill=gold, outline=(140, 90, 0, 255))
    return np.array(im)


def sprite_glint(size=90):
    """A four-pointed glint, white with a soft halo."""
    s = size
    y, x = np.mgrid[-s:s + 1, -s:s + 1].astype(np.float32)
    r = np.hypot(x, y) + 1e-6
    arms = np.maximum(np.exp(-np.abs(x) / 3.5) * np.exp(-np.abs(y) / (s * 0.45)),
                      np.exp(-np.abs(y) / 3.5) * np.exp(-np.abs(x) / (s * 0.45)))
    a = np.clip(arms + 0.5 * np.exp(-r / 9), 0, 1)
    rgba = np.zeros((2 * s + 1, 2 * s + 1, 4), np.uint8)
    rgba[..., :3] = 255
    rgba[..., 3] = (a * 255).astype(np.uint8)
    return rgba


def sprite_loading(ctx, p, done=False):
    """The hook's loading bar: CARREGANDO IMAGEM on the night plate, the bar under it and the percentage."""
    c = ctx.cores
    w, h = 680, 132
    im = Image.new("RGBA", (w + 40, h + 40))
    sh = Image.new("RGBA", im.size)
    ctx.plate(ImageDraw.Draw(sh), 24, 28, w, h, (0, 0, 0, 140))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    d = ImageDraw.Draw(im)
    ctx.plate(d, 20, 20, w, h, c["noite"] + (236,))
    f = ctx.grotesk(36)
    d.text((48, 36), "IMAGEM CARREGADA" if done else "CARREGANDO IMAGEM", font=f, fill=c["branco"])
    pct = f"{int(round(p * 100))}%"
    d.text((20 + w - 30 - f.getlength(pct), 36), pct, font=f, fill=c["klein_claro"])
    x0, y0, x1, y1 = 48, 100, 20 + w - 30, 124
    d.rectangle((x0, y0, x1, y1), fill=(255, 255, 255, 40))
    d.rectangle((x0, y0, x0 + (x1 - x0) * p, y1), fill=c["klein_claro"] + (255,))
    return np.array(im)


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    ctx.partes.mkdir(parents=True, exist_ok=True)
    mark = ctx.partes / "marca-branca.png"
    if not mark.exists():  # the channel's white mark, as the 11-28 reels had it
        shutil.copy(ctx.VIDEOS / "Lives" / "2026-11-28" / "Shorts" / "Partes" / "narrador" / "marca-branca.png", mark)
    pic = np.array(Image.open(ctx.partes / "papagaio.png").convert("RGB"))
    g = ctx.H - ctx.CAM_H
    S["parrot"] = cv2.resize(pic, (ctx.W, g), interpolation=cv2.INTER_AREA)
    y, x = np.mgrid[0:g, 0:ctx.W].astype(np.float32)
    S["vig"] = np.clip(np.hypot((x - ctx.W / 2) / ctx.W, (y - g / 2) / g) * 1.7 - 0.35, 0, 1) ** 1.4
    S["blush"] = np.clip(np.exp(-(((x - CHEEK[0]) / 120) ** 2 + ((y - CHEEK[1]) / 85) ** 2)) * 1.2, 0, 1)
    S["wipe"] = sprite_wipe(ctx, ctx.H)
    S["lower"] = sprite_lower(ctx, "GRAND CHAMPION 1 NO 3V3", "DUOLINGO")
    S["replay"] = sprite_replay(ctx)
    noite, branco, klein = ctx.cores["noite"] + (238,), ctx.cores["branco"], ctx.cores["klein"]
    S["l_queixo"] = plate_sprite(ctx, "QUEIXO DE BOLINHA", 44, noite, branco)
    S["l_rubro"] = plate_sprite(ctx, "RUBRO", 44, noite, branco)
    S["l_musc"] = plate_sprite(ctx, "MÚSCULOS FACIAIS", 44, noite, branco)
    S["bizarro"] = sprite_stamp(ctx, "BIZARRO", 140)
    S["amizade"] = sprite_amizade(ctx)
    S["chip"] = plate_sprite(ctx, "SUB DE PRESENTE · 1 MÊS", 46, noite, branco)
    S["box"], S["lid"] = sprite_box(ctx)
    body, lid = S["box"], S["lid"]
    hb, wb, hl, wl = *body.shape[:2], *lid.shape[:2]
    yb = 172  # the body's picture under the lid's: its top edge 10 px under the lid's bottom (202)
    canvas = np.zeros((yb + hb, max(wb, wl), 4), np.uint8)
    for spr, y0 in ((body, yb), (lid, 0)):
        x0 = (canvas.shape[1] - spr.shape[1]) // 2
        sub = canvas[y0:y0 + spr.shape[0], x0:x0 + spr.shape[1]]
        a = spr[..., 3:4].astype(np.float32) / 255
        sub[..., :3] = (sub[..., :3] * (1 - a) + spr[..., :3] * a).astype(np.uint8)
        sub[..., 3] = np.maximum(sub[..., 3], spr[..., 3])
    k = 1.35  # drawn small, shown bigger
    S["box_all"], S["box_cy"] = cv2.resize(canvas, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC), (yb + hb / 2) * k
    S["lid_dy"] = (hl / 2 - (yb + hb / 2)) * k
    S["box"] = cv2.resize(body, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    S["lid"] = cv2.resize(lid, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    S["card"] = sprite_card(ctx, pic)
    S["ator"] = sprite_ator(ctx)
    S["glint"] = sprite_glint()
    S["load"] = [sprite_loading(ctx, i / 100) for i in range(100)] + [sprite_loading(ctx, 1.0, True)]
    # the spotlight on his camera in Conversa: dark round his face
    yy, xx = np.mgrid[0:ctx.CAM_H, 0:ctx.W].astype(np.float32)
    d = np.hypot((xx - 540) / 300, (yy - 560) / 330)
    S["spot"] = np.clip((d - 0.85) / 0.35, 0, 1)
    # confetti from the box's burst
    rng = np.random.default_rng(30)
    n = 230
    ang = rng.uniform(-math.pi * 0.95, -math.pi * 0.05, n)
    sp = rng.uniform(500, 1700, n)
    cols = [(255, 255, 255), ctx.cores["klein_claro"], (255, 201, 60), (70, 190, 80), (255, 120, 60)]
    S["conf"] = dict(vx=np.cos(ang) * sp, vy=np.sin(ang) * sp, w=rng.uniform(12, 20, n), h=rng.uniform(22, 34, n),
                     rot=rng.uniform(0, 360, n), spin=rng.uniform(-720, 720, n), sway=rng.uniform(0, 6.3, n),
                     col=[cols[i % len(cols)] for i in range(n)])
    S["rng"] = np.random.default_rng(31)
    c = ctx.clock
    S["o"] = {
        "reveal": at(ctx, REVEAL, H1), "h1": c.starts[H1], "lower": at(ctx, LOWER, H2),
        "k": c.starts[K], "f": c.starts[F1], "f_end": c.starts[G2], "g2": c.starts[G2],
        "queixo": at(ctx, QUEIXO, F2), "rubro": at(ctx, RUBRO, F2), "musc": at(ctx, MUSC, F3),
        "biz": at(ctx, BIZ, F3), "biz2": at(ctx, BIZ2, F3),
        "am_in": at(ctx, AMIZADE_IN, C), "am_cut": at(ctx, AMIZADE_CUT, C),
        "s1": c.starts[S1], "drop": at(ctx, DROP, S1), "s2": c.starts[S2], "chip": at(ctx, CHIP, S4),
        "caraca": at(ctx, CARACA, S5), "burst": at(ctx, BURST, S5), "gostou": at(ctx, GOSTOU, S6),
        "spot": at(ctx, SPOT, S8), "ator": at(ctx, ATOR, S8), "end": c.length,
    }


# ---------------------------------------------------------------------------------------------------- the lower half


def hook(f, o, ctx):
    """Stretches 0-2: the parrot, in blocks until the reveal, then pushing in."""
    T = S["o"]
    r = T["reveal"]
    img = S["parrot"]
    dx = dy = 0.0
    kick = 1.0
    if o < r - 0.1:  # the teaser: big blocks, slowly getting a little smaller
        b = 100 - 32 * clamp(o / max(T["h1"], 0.1))
        z = 1.0 + 0.05 * smooth(o / max(r, 0.1))
        img = pixelate(zoom_about(img, z, FACE), b)
    else:
        x = o - r
        if x < 0.04:  # the blocks resolving fast
            b = 66 * (1 / 66) ** clamp((x + 0.1) / 0.14)
        else:
            b = 1
        a = 12 * math.exp(-max(x, 0) / 0.12)
        dx, dy = a * math.sin(2 * math.pi * 19 * x), a * math.cos(2 * math.pi * 23 * x)
        kick = 1 + 0.09 * math.exp(-max(x, 0) / 0.1) if x >= 0 else 1.0
        z = (1.05 + 0.13 * smooth(x / 3.2)) * kick
        img = pixelate(zoom_about(img, z, FACE, dx, dy), b)
    part = img.copy()
    if o >= r - 0.02:
        x = o - r
        flash(part, 0.9 * math.exp(-max(x, 0) / 0.13))
    f[ctx.CAM_H:] = part


def replay(f, o, ctx):
    """Stretches 4-6: the picture again as a TV replay, pushing in, the cheeks going red on "rubro"."""
    T = S["o"]
    u = (o - T["f"]) / (T["f_end"] - T["f"])
    z = 1.0 + 0.42 * smooth(u)
    kick = 1 + 0.06 * math.exp(-(o - T["biz2"]) / 0.08) if o >= T["biz2"] else 1.0
    img = S["parrot"].astype(np.float32)
    if o >= T["rubro"]:
        a = 0.55 * smooth((o - T["rubro"]) / 0.35)
        m = S["blush"][..., None] * a
        img = img * (1 - m) + np.array((235, 40, 50), np.float32) * m
    dx = dy = 0.0
    for t0, amp in ((T["biz"], 16), (T["biz2"], 10)):
        x = o - t0
        if 0 <= x < 0.6:
            a = amp * math.exp(-x / 0.12)
            dx += a * math.sin(2 * math.pi * 19 * x)
            dy += a * math.cos(2 * math.pi * 23 * x)
    g = zoom_about(img, z * kick, FACE, dx, dy)
    grey = g.mean(axis=2, keepdims=True)
    g = g * 0.8 + grey * 0.2
    g = g * (1 - 0.4 * S["vig"][..., None]) + np.array((0, 20, 70), np.float32) * 0.4 * S["vig"][..., None]
    f[ctx.CAM_H:] = np.clip(g, 0, 255).astype(np.uint8)
    S["z_now"] = z * kick


def antes(f, o, ctx):
    k, live = where(o, ctx)
    if k in (H0, H1, H2):
        hook(f, o, ctx)
    elif k in (F1, F2, F3):
        replay(f, o, ctx)
    return f


# ---------------------------------------------------------------------------------------------------- the overlays


def ring(g, p, r, drawn, alpha, ctx, ry=None):
    layer = np.zeros(g.shape[:2], np.uint8)
    end = -90 + 360 * ease_out(drawn)
    cv2.ellipse(layer, (int(p[0]), int(p[1])), (int(r), int(ry or r * 0.85)), -8, -90, end, 255, 10, cv2.LINE_AA)
    glow = cv2.GaussianBlur(layer, (0, 0), 9).astype(np.float32) / 255 * 0.8
    core = layer.astype(np.float32) / 255
    col = np.array(ctx.cores["klein_claro"], np.float32)
    gg = g.astype(np.float32)
    gg = gg * (1 - glow[..., None] * alpha) + col * glow[..., None] * alpha
    gg = gg * (1 - core[..., None] * alpha) + 255 * core[..., None] * alpha
    g[:] = gg.astype(np.uint8)


def leader(g, a, b, alpha):
    if alpha > 0.05:
        cv2.line(g, (int(a[0]), int(a[1])), (int(b[0]), int(b[1])), (255, 255, 255), 5, cv2.LINE_AA)


def callouts(f, o, ctx):
    T = S["o"]
    g = f[ctx.CAM_H:]
    z = S.get("z_now", 1.0)
    over(g, S["replay"], 36, 70)
    # (time, point, ring r, label, label's centre in the lower half, the label's end the line leaves from)
    items = [
        (T["queixo"], CHIN, 95, "l_queixo", (330, 925)),
        (T["rubro"], CHEEK, 120, "l_rubro", (190, 175)),
        (T["musc"], JAW, 120, "l_musc", (280, 760)),
    ]
    for t0, p, r, key, (lx, ly) in items:
        x = o - t0
        if x < 0:
            continue
        q = mapped(p, z, FACE)
        a = clamp(x / 0.1)
        if key != "l_rubro":  # the blush says it on its own
            ring(g, q, r * z, clamp(x / 0.22), a, ctx)
        spr = S[key]
        pop = 1 + 0.25 * (1 - ease_out(x / 0.16))
        leader(g, (lx, ly), q, a)
        centred(g, spr, lx, ly, pop, a)
    x = o - T["biz"]
    if x >= 0:
        d = 0.13
        scale = 1 + 0.9 * (1 - ease_out(x / d)) if x < d else 1.0
        if o >= T["biz2"]:
            scale *= 1 + 0.22 * math.exp(-(o - T["biz2"]) / 0.1)
        centred(g, S["bizarro"], 540, 520, scale, clamp(x / 0.05), angle=8)


def lower_third(f, o, ctx):
    T = S["o"]
    x = o - T["lower"]
    if 0 <= x and o < T["k"]:
        slide = ease_out(x / 0.25)
        over(f, S["lower"], 40 - 700 * (1 - slide), ctx.CAM_H + 600, clamp(x / 0.1))


def loading(f, o, ctx):
    T = S["o"]
    r = T["reveal"]
    if o >= r + 0.35:
        return
    if o < T["h1"]:
        p = 0.99 * ease_out(o / (T["h1"] - 0.3))
    else:
        p = 0.99
    i = 100 if o >= r - 0.04 else min(99, int(p * 100))
    a = 1.0 if o < r else clamp(1 - (o - r) / 0.3)
    spr = S["load"][i]
    over(f, spr, ctx.W / 2 - spr.shape[1] / 2, ctx.CAM_H + 640, a)


def glints(f, o, ctx):
    T = S["o"]
    x = o - T["reveal"]
    if not 0.05 <= x < 1.8:
        return
    g = f[ctx.CAM_H:]
    for i, (px, py, d0) in enumerate(((330, 120, 0.05), (900, 280, 0.25), (250, 470, 0.45), (960, 640, 0.6),
                                      (620, 70, 0.8))):
        u = (x - d0) / 0.55
        if 0 <= u <= 1:
            s = math.sin(math.pi * u) * (0.7 + 0.3 * (i % 2))
            spr = S["glint"]
            ang = 45 * u
            centred(g, spr, px, py, max(s, 0.02), min(1, s * 1.3), ang)


def amizade(f, o, ctx):
    T = S["o"]
    x = o - T["am_in"]
    if not 0 <= x < (T["am_cut"] - T["am_in"]) + 1.6:
        return
    g = f[ctx.CAM_H:]
    spr = S["amizade"]
    h, w = spr.shape[:2]
    cx, cy = 540, 430
    cut = o - T["am_cut"]
    if cut < 0:
        pop = 1 + 0.3 * (1 - ease_out(x / 0.15))
        centred(g, spr, cx, cy, pop, clamp(x / 0.06))
        return
    # the blade: a white slash across the plate, then the two halves going their ways
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    side = (yy - h / 2) - math.tan(math.radians(-14)) * (xx - w / 2) < 0
    top = spr.copy()
    top[~side, 3] = 0
    bot = spr.copy()
    bot[side, 3] = 0
    s = max(cut - 0.06, 0)
    a = clamp(1 - (cut - 1.0) / 0.5)
    centred(g, top, cx - 260 * s, cy - 220 * s + 900 * s * s, 1.0, a, angle=22 * s)
    centred(g, bot, cx + 200 * s, cy + 80 * s + 1500 * s * s, 1.0, a, angle=-35 * s)
    if cut < 0.16:  # the slash
        u = clamp(cut / 0.07)
        x0, y0 = cx - w / 2 - 40, cy - math.tan(math.radians(-14)) * (w / 2 + 40)
        x1, y1 = cx + w / 2 + 40, cy + math.tan(math.radians(-14)) * (w / 2 + 40)
        xe, ye = x0 + (x1 - x0) * u, y0 + (y1 - y0) * u
        layer = np.zeros(g.shape[:2], np.uint8)
        cv2.line(layer, (int(x0), int(y0)), (int(xe), int(ye)), 255, 12, cv2.LINE_AA)
        fade = clamp(1 - (cut - 0.07) / 0.09)
        glow = cv2.GaussianBlur(layer, (0, 0), 10).astype(np.float32) / 255
        m = np.clip(glow * 1.5 + layer / 255, 0, 1)[..., None] * fade
        g[:] = (g.astype(np.float32) * (1 - m) + 255 * m).astype(np.uint8)


def gift(f, o, ctx):
    T = S["o"]
    if o < T["s1"]:
        return
    g = f[ctx.CAM_H:]
    bx, by = 540, 700  # the box's body centre, resting, in the lower half
    body, lid = S["box"], S["lid"]
    x = o - T["drop"]
    if x < 0:
        return
    if o < T["burst"]:
        fall = 0.32
        if x < fall:
            y = -260 + (by + 260) * (x / fall) ** 2
            sq = 1.0
        else:
            y = by
            sq = 1 - 0.12 * math.exp(-(x - fall) / 0.07) * math.cos((x - fall) * 30)
        ang = 0.0
        if o >= T["s2"]:
            u = clamp((o - T["s2"]) / max(T["burst"] - T["s2"], 0.1))
            ang = (2 + 9 * u ** 2) * math.sin(2 * math.pi * (7 + 6 * u) * (o - T["s2"]))
        canvas = S["box_all"]
        if sq != 1.0:
            canvas = cv2.resize(canvas, (int(canvas.shape[1] * (2 - sq)), int(canvas.shape[0] * sq)))
        off = (S["box_all"].shape[0] / 2 - S["box_cy"]) * sq
        centred(g, canvas, bx, y + off, 1.0, 1.0, ang)
    else:
        x = o - T["burst"]
        # the lid flies off, the body fades under the flash
        ly = by + S["lid_dy"]
        centred(g, lid, bx - 160 * x, ly - 1500 * x + 1800 * x * x, 1.0, clamp(1 - x / 0.8), angle=200 * x)
        centred(g, body, bx, by, 1.0, clamp(1 - x / 0.18))
        confetti(f, x, ctx.CAM_H)  # behind the card: the payoff is his face
        # the parrot card popping out, a little turned, settling
        s = 1.08 * ease_out(x / 0.22) if x < 0.22 else 1 + 0.08 * math.exp(-(x - 0.22) / 0.12)
        cy = 560 + 140 * (1 - ease_out(x / 0.3))
        kick = 1 + 0.07 * math.exp(-(o - T["gostou"]) / 0.09) if o >= T["gostou"] else 1.0
        centred(g, S["card"], bx, cy, s * kick, 1.0, angle=-4 + 4 * ease_out(x / 0.4))
        if x < 0.5:
            flash(g, 0.85 * math.exp(-x / 0.1))
    x = o - T["chip"]
    if 0 <= x and o < T["burst"] + 0.25:
        a = clamp(x / 0.1) * clamp(1 - (o - T["burst"]) / 0.2)
        spr = S["chip"]
        over(g, spr, 540 - spr.shape[1] / 2, 90 + 30 * (1 - smooth(x / 0.2)), a)


def confetti(g, x, y0=0):
    c = S["conf"]
    if x > 9:
        return
    # a quick burst, then drag down to a flutter
    k = 2.6
    e = 1 - math.exp(-k * x)
    px = 540 + c["vx"] / k * e + 40 * np.sin(c["sway"] + 3 * x) * min(1, x)
    vt = 170.0  # falling slowly, fluttering
    py = y0 + 640 + c["vy"] / k * e + vt * x
    rot = np.radians(c["rot"] + c["spin"] * x)
    for i in range(len(px)):
        if not (-40 < py[i] < g.shape[0] + 40):
            continue
        w, h = c["w"][i] / 2, c["h"][i] / 2 * abs(math.cos(rot[i] * 1.7)) + 3
        cs, sn = math.cos(rot[i]), math.sin(rot[i])
        pts = np.array([[px[i] + cs * dx - sn * dy, py[i] + sn * dx + cs * dy]
                        for dx, dy in ((-w, -h), (w, -h), (w, h), (-w, h))], np.int32)
        cv2.fillConvexPoly(g, pts, c["col"][i], cv2.LINE_AA)


def spotlight(f, o, ctx):
    T = S["o"]
    x = o - T["spot"]
    if x < 0:
        return
    a = 0.68 * smooth(x / 0.35)
    m = S["spot"][..., None] * a
    top = f[:ctx.CAM_H].astype(np.float32)
    f[:ctx.CAM_H] = (top * (1 - m) + np.array((0, 8, 30), np.float32) * m).astype(np.uint8)
    # and the lower half dims a little under the award
    g = f[ctx.CAM_H:]
    g[:] = (g.astype(np.float32) * (1 - 0.35 * smooth(x / 0.35))).astype(np.uint8)
    y = o - T["ator"]
    if y >= 0:
        d = 0.14
        scale = 1 + 0.8 * (1 - ease_out(y / d)) if y < d else 1 + 0.04 * math.exp(-(y - d) * 14) * math.cos((y - d) * 40)
        centred(g, S["ator"], 540, 200, scale, clamp(y / 0.06))


def depois(f, o, ctx):
    k, live = where(o, ctx)
    T = S["o"]
    if k in (H0, H1):
        loading(f, o, ctx)
    if k in (H1, H2):
        glints(f, o, ctx)
        lower_third(f, o, ctx)
    if k in (F1, F2, F3):
        callouts(f, o, ctx)
    if k == C:
        amizade(f, o, ctx)
    if k >= S1:
        gift(f, o, ctx)
    if k == S8:
        spotlight(f, o, ctx)
    for cut in (T["k"], T["f"], T["g2"]):
        wipe(f, o, cut, S["wipe"], ctx)
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def norm(x):
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def thump(SR):
    t = np.arange(int(0.5 * SR)) / SR
    x = np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 9) + 45) / SR) * np.exp(-t * 7)
    x = np.tanh(3 * x) + 0.4 * np.sin(2 * np.pi * 220 * t) * np.exp(-t * 25)  # the mid that phones play
    return norm(x)


def heartbeat(SR, d):
    """Lub-dub every 0.8 s for d seconds, a little faster towards the end."""
    out = np.zeros(int(d * SR), np.float32)
    t = np.arange(int(0.25 * SR)) / SR
    beat = np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t * 8) + 40) / SR) * np.exp(-t * 16))
    beat += 0.3 * np.sin(2 * np.pi * 180 * t) * np.exp(-t * 30)
    at_, period = 0.0, 0.8
    while at_ < d - 0.3:
        for off, g in ((0.0, 1.0), (0.2, 0.7)):
            i = int((at_ + off) * SR)
            n = min(len(beat), len(out) - i)
            if n > 0:
                out[i:i + n] += beat[:n] * g
        at_ += period
        period = max(0.55, period * 0.93)
    return norm(out)


def sting(SR):
    """The band's swish (the 11-24 final's)."""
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


def shimmer(SR):
    """Glints: a few high bell tones sparkling."""
    t = np.arange(int(1.4 * SR)) / SR
    x = np.zeros_like(t)
    for d0, f0 in ((0.0, 2637), (0.18, 3136), (0.36, 3951), (0.55, 4699), (0.75, 3520)):
        tt = np.clip(t - d0, 0, None)
        x += np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 7) * (t >= d0)
    return norm(x)


def snip(SR):
    """Scissors: two short metallic clicks."""
    from edicao import svf_bandpass
    rng = np.random.default_rng(5)
    n = int(0.2 * SR)
    t = np.arange(n) / SR
    out = np.zeros(n, np.float32)
    for d0 in (0.0, 0.06):
        tt = np.clip(t - d0, 0, None)
        nz = svf_bandpass(rng.standard_normal(n).astype(np.float32), np.full(n, 5200.0), 3.0)
        ring_ = np.sin(2 * np.pi * 3100 * tt) * 0.5
        out += ((nz / (np.abs(nz).max() + 1e-9) + ring_) * np.exp(-tt * 70) * (t >= d0)).astype(np.float32)
    return norm(out)


def drumroll(SR, d):
    """A snare roll growing for d seconds."""
    from edicao import svf_bandpass
    rng = np.random.default_rng(9)
    n = int(d * SR)
    t = np.arange(n) / SR
    nz = svf_bandpass(rng.standard_normal(n).astype(np.float32), np.full(n, 2600.0), 0.8)
    nz = nz / (np.abs(nz).max() + 1e-9)
    rate = 17 + 9 * t / d
    ph = np.cumsum(rate) / SR
    hits = np.exp(-(ph % 1) * 9)
    body = np.sin(2 * np.pi * 190 * t) * 0.3
    env = (0.25 + 0.75 * (t / d) ** 1.6) * np.minimum(1, (d - t) / 0.01)
    return norm((nz + body) * hits * env)


def dun(SR):
    """Dun dun DUNNN: three brass hits, the last one low and long."""
    out = np.zeros(int(2.0 * SR), np.float32)
    for d0, f0, dur in ((0.0, 146.83, 0.18), (0.22, 155.56, 0.18), (0.46, 123.47, 1.4)):
        n = int(dur * SR)
        t = np.arange(n) / SR
        ph = np.cumsum(f0 * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t))) / SR
        saw = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 14))
        saw += 0.5 * sum(np.sin(2 * np.pi * k * 2 * ph) / k for k in range(1, 7))
        env = np.minimum(1, t / 0.015) * np.minimum(1, (dur - t) / 0.08) * (1 if dur < 1 else np.exp(-t * 0.9))
        i = int(d0 * SR)
        out[i:i + n] += np.tanh(0.8 * saw * env).astype(np.float32)
    return norm(out)


def sons(ctx):
    SR = ctx.SR
    T = S["o"]
    r = T["reveal"]
    riser = ctx.sound("riser")
    out = [(0.0, thump(SR), -12),
           (0.05, heartbeat(SR, T["h1"] - 0.05), -19),
           (r - len(riser) / SR, riser, -15),
           (r, "impact-boom", -6),
           (r, thump(SR), -11),
           (r + 0.05, "coro", -14),
           (r + 0.1, shimmer(SR), -22),
           (T["lower"], "whoosh_curto", -20)]
    for cut in (T["k"], T["f"], T["g2"]):
        out += [(cut - 0.25, sting(SR), -14), (cut, thump(SR), -18)]
    out += [(T["queixo"], "ding", -17), (T["rubro"], "ding", -17), (T["musc"], "ding", -17),
            (T["biz"], "hit", -8), (T["biz"], thump(SR), -11), (T["biz2"], "bonk", -13)]
    out += [(T["am_in"], "pop", -15), (T["am_cut"], snip(SR), -9), (T["am_cut"] + 0.12, "apito", -18)]
    out += [(T["drop"] + 0.32, thump(SR), -11),
            (T["s2"], drumroll(SR, T["burst"] - T["s2"]), -20),
            (T["chip"], "whoosh_curto", -21),
            (T["caraca"], dun(SR), -13),
            (T["burst"], "impact-boom", -7), (T["burst"], "pop", -12), (T["burst"] + 0.06, "coro", -14),
            (T["gostou"], "bloop", -16),
            (T["ator"], "ding", -15), (T["ator"] + 0.05, "palmas", -15)]
    return out
