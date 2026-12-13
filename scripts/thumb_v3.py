"""Round 3 of the thumbnail experiment (2026-12-13): his close HD face on the clean Klein ground, and the game's
things touching him instead of floating beside him.

    ~/.cache/muanlartins/venv-matting/bin/python scripts/thumb_v3.py [cut…]

Luan on round 2: the close faces (C) worked, the game behind him was visual chaos, B's Klein ground was right but its
Octane and ball were lost, with no link to him; the quick chat bubble wasn't bad; a filter of ours now and then. So
every variant is his face close on the Klein ground, and the 3D interacts with him, lit like his photo
(scripts/thumb_v3_3d.py: key front-right-above, warm rim right, cool rim left) and sitting on him (contact shadow
only where he is, his body in front of what passes behind him):
- medalha: the cut's rank emblem worn as a medal on a Klein ribbon that goes behind his neck (champion);
- poleiro: a small Octane perched on his shoulder like a parrot, saying the cut's quick chat (champion, farra);
- bolada: the ball flying at his face with motion blur while he flinches (farra);
- boost: the Octane banking round him on boost, its trail passing behind him and out in front (md3);
- narrador: the real Narrador camera filter's output on his photo (public/stream/filtros/narrador), never redrawn:
  his cutout over NVIDIA Broadcast's Klein (as the live camera comes in), 1280x720 and turned into a still Y4M
  (ffmpeg -loop 1 -i foto.png -t 3 -r 30 -pix_fmt yuv420p foto.y4m), then
  uv run -q --with playwright --with pillow python scripts/filtros_teste.py narrador gol:3,6 --video=foto.y4m
  --params=zoom=1 --tela=1920x1080; its 6 s screenshot goes in $NARRADOR/narrador.png.
The models are Jako's (CC BY 4.0): a video whose thumbnail uses them credits them in its description.
Reads D:\\Videos\\Partes\\Reacoes and the renders in $TRES_D; writes D:\\Videos\\Previas\\experimentos\\thumbs\\v3\\
(or $SAIDA).
"""
import json
import math
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent / "reacoes"))
import retocar  # noqa: E402
import thumb_v2 as v2  # noqa: E402
from thumb import KLEIN, KLEIN_DARK, KLEIN_LIGHT, PAPER, W, H, font, plate  # noqa: E402
from windows import VIDEOS  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
REACOES = v2.REACOES
SAIDA = Path(os.environ.get("SAIDA3", VIDEOS / "Previas" / "experimentos" / "thumbs" / "v3"))
TRES_D = Path(os.environ.get("TRES_D3", SAIDA / "3d"))
NARRADOR = Path(os.environ.get("NARRADOR", SAIDA / "narrador"))
OURO = (255, 196, 70)
ROXO = (196, 150, 255)


# ---------- him ----------

class Pessoa:
    """A reaction placed on the canvas: its layer, its face box, its 478 landmarks and its alpha, in canvas pixels."""

    def __init__(self, nome, head_px, head_cx, head_top, drama=0.8):
        m = json.loads((REACOES / "marcos.json").read_text())[nome]
        im = Image.open(REACOES / f"{nome}.png")
        x0, y0, x1, y1 = m["rosto"]
        s = head_px / ((y1 - y0) * 1.45)
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        a = np.asarray(im, np.float32) / 255
        # the photos end at his shoulders: fade the cut sides into the ground instead of a straight edge
        ramp = max(8, round(im.width * 0.06))
        xs = np.arange(im.width, dtype=np.float32)
        side = np.clip(np.minimum(xs, im.width - 1 - xs) / ramp, 0, 1) ** 1.5
        a[..., 3] *= side[None, :]
        graded = retocar.grade(a[..., :3], a[..., 3], strength=drama)
        self.im = v2.rgba(np.dstack([graded, a[..., 3]]))
        face = [v * s for v in (x0, y0, x1, y1)]
        self.x = round(head_cx - (face[0] + face[2]) / 2)
        self.y = round(head_top - face[1] + (face[3] - face[1]) * 0.3)
        self.face = [face[0] + self.x, face[1] + self.y, face[2] + self.x, face[3] + self.y]
        self.pts = np.array(m["pontos"], np.float32) * s + [self.x, self.y]
        self.fw = self.face[2] - self.face[0]
        self.fh = self.face[3] - self.face[1]
        alpha = Image.new("L", (W, H), 0)
        alpha.paste(self.im.getchannel("A"), (self.x, self.y))
        self.alpha = np.asarray(alpha, np.float32) / 255
        layer = Image.new("RGBA", (W, H))
        layer.paste(self.im, (self.x, self.y))
        self.layer = layer

    def pt(self, i):
        return tuple(self.pts[i])

    def draw(self, canvas, glow=KLEIN_LIGHT, strength=0.8):
        v2.glow_behind(canvas, self.im, (self.x, self.y), glow, radius=50, strength=strength)
        canvas.alpha_composite(self.layer)

    def shoulder_top(self, x):
        """The silhouette's top at column x below the chin (the shoulder line), or None."""
        start = int(self.pt(152)[1] + self.fh * 0.12)  # under the hair that hangs to the chin
        col = self.alpha[start:, int(np.clip(x, 0, W - 1))]
        hit = np.nonzero(col > 0.4)[0]
        return start + hit[0] if len(hit) else None


def ground(accent=KLEIN_LIGHT):
    return v2.klein_background(accent)


def layer3d(name):
    return Image.open(TRES_D / f"{name}.png").convert("RGBA")


def fitted(im, width):
    im = im.crop(im.getbbox())
    return im.resize((round(width), round(im.height * width / im.width)), Image.LANCZOS)


def only_on(layer, mask):
    """layer's alpha multiplied by mask (canvas-sized, 0..1)."""
    a = np.asarray(layer.getchannel("A"), np.float32) * mask
    out = layer.copy()
    out.putalpha(Image.fromarray(a.clip(0, 255).astype(np.uint8)))
    return out


def text_plate(canvas, text, x, y, size, fill=PAPER, ink=KLEIN):
    """One line on the Branco plate (the hook's second line, alone)."""
    f = font(size)
    b = f.getbbox(text)
    ph = b[3] - b[1] + 30
    d = ImageDraw.Draw(canvas)
    plate(d, x, y, b[2] + 40, ph, fill)
    d.text((x + 20, y + 15 - b[1]), text, font=f, fill=ink)
    return y + ph


def small_bubble(canvas, text, box, tail_to, label=True):
    """The quick chat as a small bubble (round 2's was too big): Branco plate, tail to who says it."""
    x, y, w, h = box
    d = ImageDraw.Draw(canvas)
    sh = Image.new("RGBA", canvas.size)
    sd = ImageDraw.Draw(sh)
    bx = min(max(tail_to[0], x + 40), x + w - 40)
    tail = [(bx - 24, y + h - 4), (bx + 24, y + h - 4), tail_to]
    plate(sd, x + 6, y + 9, w, h, (0, 0, 0, 140), cut=24)
    sd.polygon([(px + 6, py + 9) for px, py in tail], fill=(0, 0, 0, 140))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    d.polygon(tail, fill=PAPER)
    plate(d, x, y, w, h, PAPER, cut=24)
    f = v2.fit(text, w - 44, 72)
    b = f.getbbox(text)
    d.text((x + (w - (b[2] - b[0])) / 2 - b[0], y + (h - (b[3] - b[1])) / 2 - b[1]), text, font=f, fill=KLEIN)
    if label:
        lab = font(22)
        plate(d, x + 20, y - 18, lab.getlength("CHAT RÁPIDO") + 26, 34, KLEIN, cut=10)
        d.text((x + 33, y - 15), "CHAT RÁPIDO", font=lab, fill=PAPER)


# ---------- the 3D on him ----------

def perch(canvas, p, side="esq", shoulder_x=None, width=None, sink=6):
    """A small Octane on his shoulder: the car rotated to the shoulder's slope, its tyres pressed a few pixels into
    the shirt, its contact shadow kept only where his body is. Returns the car's box."""
    name = f"poleiro-{side}"
    car = layer3d(f"{name}-carro")
    full = layer3d(name)
    x0, y0, x1, y1 = car.getbbox()
    mx, my = (x1 - x0) * 0.35, (y1 - y0) * 0.35  # room round the car for its shadow
    box = (max(0, round(x0 - mx)), max(0, round(y0 - my)), min(car.width, round(x1 + mx)), min(car.height, round(y1 + my)))
    car, full = car.crop(box), full.crop(box)
    width = width or p.fw * 1.0
    k = width / (x1 - x0)
    car = car.resize((round(car.width * k), round(car.height * k)), Image.LANCZOS)
    full = full.resize(car.size, Image.LANCZOS)
    cx = shoulder_x if shoulder_x is not None else (p.face[0] - p.fw * 0.3 if side == "esq" else p.face[2] + p.fw * 0.3)
    # the slope between where its front and back tyres land
    xa, xb = cx - car.width * 0.28, cx + car.width * 0.30
    ya, yb = p.shoulder_top(xa), p.shoulder_top(xb)
    ang = math.degrees(math.atan2(yb - ya, xb - xa)) if ya and yb else 0
    ang = float(np.clip(ang, -24, 24))  # steeper reads as climbing, not perched
    car = car.rotate(-ang, resample=Image.BICUBIC, expand=True)
    full = full.rotate(-ang, resample=Image.BICUBIC, expand=True)
    ca = np.asarray(car.getchannel("A"), np.float32) / 255
    left = round(cx - car.width / 2)
    # rest it on him: lowered until its lowest pixel in any column meets his outline there, then pressed in a little
    gaps = []
    for col in range(car.width):
        rows = np.nonzero(ca[:, col] > 0.5)[0]
        top = p.shoulder_top(left + col)
        if len(rows) and top:
            gaps.append(top - rows[-1])
    pos = (left, round(min(gaps) + sink) if gaps else round(H * 0.6))
    # the shadow alone: the composite render's alpha where the car isn't
    fa = np.asarray(full.getchannel("A"), np.float32) / 255
    near = Image.fromarray((ca > 0.3).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(9))
    near = np.asarray(near.filter(ImageFilter.GaussianBlur(width * 0.12)), np.float32) / 255
    sh_a = np.clip(fa - ca, 0, 1) * np.clip(near * 1.6, 0, 1) * 0.9  # only near the car: no edge of the render
    shadow = Image.new("RGBA", canvas.size)
    sh_img = Image.fromarray(np.dstack([np.zeros(fa.shape + (3,), np.uint8), (sh_a * 255).astype(np.uint8)]), "RGBA")
    shadow.paste(sh_img, pos)
    canvas.alpha_composite(only_on(shadow, p.alpha))
    # occlusion right under the tyres
    ao = Image.new("RGBA", canvas.size)
    for col in range(0, car.width, 3):
        rows = np.nonzero(ca[:, col] > 0.5)[0]
        if len(rows):
            y = pos[1] + rows[-1]
            ImageDraw.Draw(ao).ellipse((pos[0] + col - 6, y - 8, pos[0] + col + 6, y + 6), fill=(0, 0, 10, 120))
    canvas.alpha_composite(only_on(ao.filter(ImageFilter.GaussianBlur(7)), p.alpha))
    layer = Image.new("RGBA", canvas.size)
    layer.paste(car, pos)
    # its paint's light spilling on the shirt under it: what says it's right there on him
    spill = Image.new("RGBA", canvas.size)
    spill.paste(Image.new("RGBA", car.size, (70, 120, 255, 255)), (pos[0], pos[1] + round(car.height * 0.08)), car.getchannel("A"))
    canvas.alpha_composite(only_on(spill.filter(ImageFilter.GaussianBlur(car.width * 0.07)), p.alpha * 0.45))
    canvas.alpha_composite(layer)
    cb = car.getbbox()
    return (pos[0] + cb[0], pos[1] + cb[1], pos[0] + cb[2], pos[1] + cb[3])


def medal(canvas, p, rank, width=None):
    """The rank emblem as a medal: two Klein straps with a Branco edge from round his neck to the emblem on his
    chest, drawn only on the shirt, so his neck and jaw stay in front and the ribbon goes behind them."""
    chin = np.array(p.pt(152))
    jaw_l, jaw_r = np.array(p.pt(172)), np.array(p.pt(397))
    neck_half = (jaw_r[0] - jaw_l[0]) * 0.36
    collar_y = chin[1] + p.fh * 0.30
    em = v2.emblem(rank, round(width or p.fw * 0.78))
    medal_c = (chin[0] + p.fw * 0.04, chin[1] + p.fh * 0.86)
    strap = p.fw * 0.17
    lay = Image.new("RGBA", canvas.size)
    d = ImageDraw.Draw(lay)
    for sgn in (-1, 1):
        top = (chin[0] + sgn * neck_half * 2.1, chin[1] - p.fh * 0.02)
        bot = (medal_c[0] + sgn * strap * 0.35, medal_c[1] - em.height * 0.42)
        dx, dy = bot[0] - top[0], bot[1] - top[1]
        n = math.hypot(dx, dy)
        nx, ny = -dy / n * strap / 2, dx / n * strap / 2
        quad = [(top[0] - nx, top[1] - ny), (top[0] + nx, top[1] + ny), (bot[0] + nx, bot[1] + ny), (bot[0] - nx, bot[1] - ny)]
        d.polygon(quad, fill=KLEIN + (255,))
        e = 0.16
        for side in (-1, 1):
            a0 = (top[0] + side * nx * (1 - e), top[1] + side * ny * (1 - e))
            b0 = (bot[0] + side * nx * (1 - e), bot[1] + side * ny * (1 - e))
            d.line([a0, b0], fill=PAPER + (255,), width=max(2, round(strap * 0.08)))
    yy = np.arange(H, dtype=np.float32)[:, None]
    rgb = np.asarray(p.layer, np.float32)[..., :3] / 255
    shirt = (p.alpha > 0.5) & (rgb.mean(-1) < 0.2) & (yy > chin[1] + p.fh * 0.08)
    shirt = np.asarray(Image.fromarray(shirt.astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255
    # a soft shadow on the shirt under it
    sh = Image.new("RGBA", canvas.size)
    sh.paste(Image.new("RGBA", lay.size, (0, 0, 0, 255)), (6, 8), lay.getchannel("A"))
    canvas.alpha_composite(only_on(sh.filter(ImageFilter.GaussianBlur(7)), shirt * 0.7))
    fade = np.clip((yy - collar_y) / (p.fh * 0.5), 0, 1) * 0.35 + 0.65
    arr = np.asarray(lay, np.float32)
    arr[..., :3] *= fade[..., None]
    lay = Image.fromarray(arr.astype(np.uint8), "RGBA")
    canvas.alpha_composite(only_on(lay, shirt))
    # the medal, tilted a touch, with a glow and a shadow on the shirt
    em = em.rotate(-6, resample=Image.BICUBIC, expand=True)
    pos = (round(medal_c[0] - em.width / 2), round(medal_c[1] - em.height / 2))
    s2 = Image.new("RGBA", canvas.size)
    s2.paste(Image.new("RGBA", em.size, (0, 0, 0, 255)), (pos[0] + 10, pos[1] + 14), em.getchannel("A"))
    canvas.alpha_composite(only_on(s2.filter(ImageFilter.GaussianBlur(10)), p.alpha * 0.8))
    v2.glow_paste(canvas, em, pos, ROXO, radius=26)
    return pos, em.size


def motion_ball(canvas, centre, diameter, direction=(-1, 0.18), length=2.4, spin=-28):
    """The ball flying along -direction (it comes from where the trail is), blurred behind and sharp at its front."""
    b = fitted(layer3d("bola"), diameter).rotate(spin, resample=Image.BICUBIC)
    dx, dy = direction
    n = math.hypot(dx, dy)
    dx, dy = dx / n, dy / n
    trail = Image.new("RGBA", canvas.size)
    steps = 26
    for i in range(steps, 0, -1):
        t = i / steps
        off = t * diameter * length
        ghost = b.copy()
        ghost.putalpha(b.getchannel("A").point(lambda v, t=t: int(v * (1 - t) ** 1.6 * 0.5)))
        trail.alpha_composite(ghost, (round(centre[0] - b.width / 2 + dx * off), round(centre[1] - b.height / 2 + dy * off)))
    canvas.alpha_composite(trail.filter(ImageFilter.GaussianBlur(6)))
    # speed lines from its back, thin, Branco
    lines = Image.new("RGBA", canvas.size)
    d = ImageDraw.Draw(lines)
    for k in (-0.38, -0.16, 0.06, 0.27, 0.42):
        px, py = -dy, dx
        sx = centre[0] + px * diameter * k + dx * diameter * 0.55
        sy = centre[1] + py * diameter * k + dy * diameter * 0.55
        L = diameter * (1.2 + abs(k) * 1.6)
        d.line([(sx, sy), (sx + dx * L, sy + dy * L)], fill=PAPER + (150,), width=4)
    canvas.alpha_composite(lines.filter(ImageFilter.GaussianBlur(1.2)))
    v2.glow_paste(canvas, b, (round(centre[0] - b.width / 2), round(centre[1] - b.height / 2)), (255, 150, 60), radius=30)


def boost(canvas, p, path_pts, width, behind_until=0.45):
    """The Octane on boost round him: a trail along a curve, behind him for its first part, then in front."""
    pts = np.array(path_pts, np.float32)
    # a smooth curve through the points (Catmull-Rom)
    curve = []
    P = np.vstack([pts[0], pts, pts[-1]])
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, 24, endpoint=False):
            t2, t3 = t * t, t * t * t
            c = 0.5 * ((2 * P[i]) + (-P[i - 1] + P[i + 1]) * t + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * t2
                       + (-P[i - 1] + 3 * P[i] - 3 * P[i + 1] + P[i + 2]) * t3)
            curve.append(c)
    curve.append(pts[-1])
    curve = np.array(curve)

    rng = np.random.default_rng(7)

    # resample the curve evenly, every 3 px
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(curve, axis=0).T))]
    even = np.linspace(0, seg[-1], max(2, int(seg[-1] / 3)))
    curve = np.c_[np.interp(even, seg, curve[:, 0]), np.interp(even, seg, curve[:, 1])]
    flame_len = width * 1.1  # the jet's own length behind the car

    def trail(sub, t0, t1):
        """Rocket League's boost: a white-yellow jet at the exhaust, orange flame, then a red smoky trail fading
        out, with sparks; round all along (circles, no cut ends)."""
        lay = Image.new("RGBA", canvas.size)
        d = ImageDraw.Draw(lay)
        core = Image.new("RGBA", canvas.size)
        dc = ImageDraw.Draw(core)
        n = len(sub)
        for j in range(n):
            t = t0 + (t1 - t0) * j / max(1, n - 1)  # 0 at the tail, 1 at the car
            dist = (1 - t) * seg[-1]  # px from the exhaust
            jet = max(0.0, 1 - dist / flame_len)
            r = width * (0.07 + 0.12 * t + 0.05 * jet)
            x, y = sub[j]
            col = (255, int(60 + 110 * t + 60 * jet), int(20 + 30 * t + 60 * jet), int(255 * min(1, 0.5 + 0.5 * t + jet)))
            d.ellipse((x - r, y - r, x + r, y + r), fill=col)
            if jet > 0:
                rc = r * (0.2 + 0.3 * jet)
                dc.ellipse((x - rc, y - rc, x + rc, y + rc), fill=(255, 250, 215, int(255 * min(1, jet * 1.4))))
            if rng.random() < 0.10 + 0.25 * t:
                ox, oy = rng.normal(0, r * 0.9, 2)
                rs = rng.uniform(1.5, 4)
                dc.ellipse((x + ox - rs, y + oy - rs, x + ox + rs, y + oy + rs), fill=(255, 210, 120, int(230 * t)))
        out = Image.new("RGBA", canvas.size)
        out.alpha_composite(lay.filter(ImageFilter.GaussianBlur(20)))
        out.alpha_composite(lay.filter(ImageFilter.GaussianBlur(5)))
        out.alpha_composite(core.filter(ImageFilter.GaussianBlur(2.5)))
        return out

    cut = int(len(curve) * behind_until)
    back = trail(curve[:cut + 1], 0, behind_until)
    front = trail(curve[cut:], behind_until, 1)
    return back, front


# ---------- the variants ----------

def tag(canvas):
    v2.tag(canvas)


def champion_medalha():
    c = ground(ROXO)
    p = Pessoa("risada-1", head_px=H * 0.56, head_cx=W * 0.70, head_top=H * 0.03, drama=0.75)
    p.draw(c, glow=ROXO)
    medal(c, p, "champion-1")
    y = v2.hook(c, "VALENDO O|CHAMPION", 48, 150, 520, size1=104, size2=80)
    f = font(36)
    t = "4 × 3 · PRORROGAÇÃO"
    d = ImageDraw.Draw(c)
    plate(d, 56, y + 30, f.getlength(t) + 40, 56, KLEIN)
    d.text((76, y + 38), t, font=f, fill=PAPER)
    tag(c)
    return c


def champion_poleiro():
    c = ground(OURO)
    p = Pessoa("risada-2", head_px=H * 0.60, head_cx=W * 0.74, head_top=H * 0.05, drama=0.75)
    p.draw(c, glow=OURO, strength=0.6)
    box = perch(c, p, "esq", width=p.fw * 0.78)
    y = v2.hook(c, "VALENDO O|CHAMPION", 48, 130, 470, size1=88, size2=68)
    bw = 330
    small_bubble(c, "Belo chute!", (box[0] - bw - 40, y + 50, bw, 84), (box[0] + 10, box[1] + (box[3] - box[1]) * 0.45))
    v2.proof(c, {"prova": dict(ranks=["diamond-3", "champion-1"], seta=True)}, 56, H - 118, side=72)
    tag(c)
    return c


def farra_bolada():
    c = ground((255, 140, 60))
    p = Pessoa("maos-na-cabeca-1", head_px=H * 0.62, head_cx=W * 0.73, head_top=H * 0.06, drama=0.75)
    p.draw(c, glow=(255, 150, 70), strength=0.55)
    face_l = p.face[0]
    motion_ball(c, (face_l - p.fw * 0.18, p.face[1] + p.fh * 0.62), p.fw * 0.95, direction=(-1, 0.22))
    y = v2.hook(c, "PERDI PRA|MINHA TORCIDA", 48, 150, 470, size1=96, size2=62)
    f = font(36)
    t = "0 × 2 NA MD3"
    d = ImageDraw.Draw(c)
    plate(d, 56, y + 28, f.getlength(t) + 40, 56, KLEIN)
    d.text((76, y + 36), t, font=f, fill=PAPER)
    tag(c)
    return c


def farra_poleiro():
    c = ground((255, 140, 60))
    p = Pessoa("careta-2", head_px=H * 0.60, head_cx=W * 0.74, head_top=H * 0.06, drama=0.75)
    p.draw(c, glow=(255, 150, 70), strength=0.55)
    box = perch(c, p, "esq", width=p.fw * 0.78)
    y = v2.hook(c, "PERDI PRA|MINHA TORCIDA", 48, 130, 500, size1=96, size2=62)
    bw = 330
    small_bubble(c, "Sinto muito", (box[0] - bw - 40, y + 50, bw, 84), (box[0] + 10, box[1] + (box[3] - box[1]) * 0.45))
    tag(c)
    return c


def md3_boost():
    c = ground(KLEIN_LIGHT)
    p = Pessoa("choque-2", head_px=H * 0.60, head_cx=W * 0.74, head_top=H * 0.05, drama=0.75)
    car = fitted(layer3d("voo"), p.fw * 1.3)
    chin = p.pt(152)
    # pitched nose-down along the trail's way in
    tilt = 14
    tx, ty = car.width * 0.95 - car.width / 2, car.height * 0.36 - car.height / 2  # its back, where the boost comes out
    car = car.rotate(tilt, resample=Image.BICUBIC, expand=True)
    rad = math.radians(tilt)
    tx, ty = tx * math.cos(rad) + ty * math.sin(rad), -tx * math.sin(rad) + ty * math.cos(rad)
    car_pos = (round(p.face[0] - p.fw * 2.35), round(chin[1] + p.fh * 0.05))
    tail = (car_pos[0] + car.width / 2 + tx, car_pos[1] + car.height / 2 + ty)
    # from over his right shoulder (seen), behind his head and neck, out at his left and on to the car
    path = [(p.face[2] + p.fw * 0.55, p.face[1] - p.fh * 0.30), (p.face[2] - p.fw * 0.1, p.face[1] + p.fh * 0.25),
            (p.face[0] - p.fw * 0.32, p.face[1] + p.fh * 0.8), tail]
    back, front = boost(c, p, path, car.height, behind_until=0.71)
    c.alpha_composite(back)
    p.draw(c, glow=KLEIN_LIGHT, strength=0.7)
    c.alpha_composite(front)
    v2.glow_paste(c, car, car_pos, (255, 170, 90), radius=18)
    y = v2.hook(c, "PLATINA 3|NO AUGE", 48, 130, 460, size1=96, size2=76)
    v2.proof(c, {"prova": dict(ranks=["platinum-3", "grand-champion-1"], versus=True)}, 56, y + 26, side=66)
    tag(c)
    return c


def md3_narrador(shot):
    """The Narrador filter's real frame (1920×1080 screenshot), cropped past the test's HUD, the hook over a shade."""
    im = Image.open(shot).convert("RGBA")
    crop = im.crop((90, 130, 90 + W, 130 + H))  # him at ~0.68 W, 1:1, the HUD above it left out
    c = crop.copy()
    x = np.linspace(0, 1, W)[None, :]
    shade = np.clip(0.88 - x * 1.5, 0, 0.88) * np.ones((H, 1))
    tint = Image.new("RGBA", (W, H), KLEIN_DARK + (255,))
    c = Image.composite(tint, c, v2.rgba(shade).convert("L"))
    y = v2.hook(c, "PLATINA 3|NO AUGE", 48, 150, 470, size1=100, size2=78)
    v2.proof(c, {"prova": dict(ranks=["platinum-3", "grand-champion-1"], versus=True)}, 56, y + 30, side=70)
    tag(c)
    return c


VARIANTES = {
    "champion": [("medalha", "medalha · rank no peito", champion_medalha),
                 ("poleiro", "poleiro · octane no ombro + chat", champion_poleiro)],
    "farra-3v3": [("bolada", "bolada · bola na cara", farra_bolada),
                  ("poleiro", "poleiro · octane pede desculpas", farra_poleiro)],
    "md3-narrada": [("boost", "boost · octane em volta", md3_boost),
                    ("narrador", "narrador · filtro de verdade", lambda: md3_narrador(NARRADOR / "narrador.png"))],
}


def main():
    SAIDA.mkdir(parents=True, exist_ok=True)
    only = sys.argv[1:]
    for nome, vs in VARIANTES.items():
        if only and nome not in only:
            continue
        rows = []
        atual = ROOT.parent / "muanlartins-pos-live-1210" / "brand" / "youtube" / "thumbnails" / f"2026-12-10-{nome}.jpg"
        if atual.exists():
            rows.append(("atual", Image.open(atual)))
        c2 = v2.SAIDA / f"2026-12-10-{nome} C.jpg"
        if c2.exists():
            rows.append(("v2 C (a base)", Image.open(c2)))
        for key, label, fn in vs:
            img = fn()
            img.convert("RGB").save(SAIDA / f"2026-12-10-{nome} {key}.jpg", quality=92)
            rows.append((label, img))
            print(nome, key, flush=True)
        v2.comparison(rows, SAIDA / f"2026-12-10-{nome} comparacao.jpg")


if __name__ == "__main__":
    main()
