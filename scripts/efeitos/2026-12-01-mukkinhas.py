"""Ele é bronze (2026-12-01): mukkinhas (in-game MUKKAL13), a young viewer ranked Bronze who doesn't play like one, in
four moments of the live, in its order. Luan's picks #2, #8 and #15, with the Grand Champion's verdict between them.

The beats (stretch numbers as in the roteiro):

- 0 (hook): Luan with both hands on his head under MUKKAL13 MARCOU!, "Meu Deus, que chute!", the title "Ele é bronze"
  slammed in (the roteiro's).
- 1 (the claim, #2, a casual where they're mates): over the replay of Mukkal's goal, "é inacreditável que o
  Mukkinhas seja bronze… ele se posiciona muito bem, ele antecipa o toque… um bom chute na bola": a scout's report
  slides in on "bronze" (his name, the Bronze emblem) and ticks POSICIONAMENTO, ANTECIPAÇÃO and CHUTE on his words,
  a bell a note higher each.
- 2 (the rule, #8): "a gente não pode usar boost nem pode usar pulo": the game is the team picker, so the lower half
  becomes a versus card (Luan, Champion, and Duolingo, Grand Champion, against Kaká and Mukkinhas, both Bronze), the
  boost gauge and a jump crossed out in red on his words, each with a wrong-answer buzzer.
- 3-4 (the proof): "SEM BOOST · SEM PULO" over the game, MUKKAL13 MARCOU! (the roteiro's flash and boom), the score
  slammed in (BRONZES 2 × 1), the punch into his hands on his head (the roteiro's); then the replay with his TV plate,
  "Você queria uma partida de igual pra igual? Olha aí."
- 5-6 (the verdict): the lower half a stage: VEREDITO DO DUOLINGO (the Grand Champion's call, Luan relaying it); on "facilmente um Diamante 1" the Bronze
  emblem evolves the way a Pokémon does (white silhouettes swapping faster and faster with the beeps, a dialog box
  typing "O quê? MUKKINHAS está evoluindo!"), the flash, Diamante 1 in rays; "Dima 1, Dima 1. Tá profetizado." pulses
  it twice and stamps PROFETIZADO (PELO DUOLINGO) with a choir.
- 7 (#15): the replay of his goal against Luan's team, "Isso é um Mukkinhas jogando? É sério?": a telestrator ring
  on his car on "bem posicionado", then the goal (the roteiro's flash and boom).
- 8 (the closer): "Dima 2. É, aqui ele subiu pra Dima 2.": Diamante 1 evolves into Diamante 2, the dialog, the
  ladder Bronze → Diamante 1 → Diamante 2 lighting up, confetti and a fanfare.

Everything drawn and synthesised here; the emblems are the channel's own (brand/youtube/thumbnails/ranks, public/ranks).
"""
import math

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HOOK, CLAIM, RULE, PA, PB, VA, VB, FA, FB = range(9)

# live seconds, from --palavras, the mic's level and sheets 0.05 s apart
BRONZE_WORD = 594.92  # "seja bronze"
TICKS = (596.82, 598.31, 600.91)  # "posiciona", "antecipa", "chute"
BOOST_WORD, PULO_WORD = 3246.28, 3247.42
GOAL8 = 3527.00  # the explosion's first frame (MUKKAL13 MARCOU!)
PLATE8 = (3533.15, 3535.45)
EVO = (6171.55, 6173.0)  # "facilmente um diamante 1": the evolution runs over it, the reveal on its end
CRAQUE = 6175.62
DIMA1 = (6246.6, 6247.05)
PROFETIZADO = 6249.0
RING15 = (6344.74, 6346.6)  # "bem posicionado"
EVO2 = (6359.05, 6359.45)  # "Dima 2"
SUBIU = 6361.25

BRONZE_INK = (150, 92, 40)
RED = (226, 38, 44)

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


def slam(x, d=0.14):
    """A slam's (scale, alpha) x seconds in."""
    if x < 0:
        return 0.0, 0.0
    scale = 1 + 0.9 * (1 - smooth(x / d)) if x < d else 1 + 0.05 * math.exp(-(x - d) * 13) * math.cos((x - d) * 38)
    return scale, clamp(x / 0.05)


def pop(x, d=0.16, over=0.18):
    """A pop-in's scale: overshooting a little, then settling."""
    if x < 0:
        return 0.0
    if x < d:
        return ease_out(x / d) * (1 + over)
    return 1 + over * math.exp(-(x - d) / 0.08)


def flash(part, a, color=(255, 255, 255)):
    if a > 0.004:
        part[:] = (part.astype(np.float32) * (1 - a) + np.array(color, np.float32) * a).astype(np.uint8)


def shadowed(img, blur=10, dy=8, alpha=150, m=30):
    out = Image.new("RGBA", (img.width + 2 * m, img.height + 2 * m))
    sh = Image.new("RGBA", out.size)
    a = img.getchannel("A").point(lambda v: v * alpha // 255)
    sh.paste((0, 0, 0, 255), (m, m + dy), a)
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur)))
    out.alpha_composite(img, (m, m))
    return out


def emblem(ctx, name, height):
    """A rank's emblem: the thumbnails' 480 px ones where there's one, else the site's 192 px."""
    big = ctx.ROOT / "brand" / "youtube" / "thumbnails" / "ranks" / f"{name}.png"
    path = big if big.exists() else ctx.ROOT / "public" / "ranks" / f"{name}.webp"
    im = Image.open(path).convert("RGBA")
    bb = im.getbbox()
    im = im.crop(bb)
    return im.resize((max(1, int(im.width * height / im.height)), height), Image.LANCZOS)


def text_plate(ctx, text, size, fill, ink, padx=30, pady=16, cut=None):
    f = ctx.grotesk(size, 700)
    b = f.getbbox(text)
    w, h = b[2] - b[0] + 2 * padx, b[3] - b[1] + 2 * pady
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 0, 0, w, h, fill, cut)
    d.text((padx - b[0], pady - b[1]), text, font=f, fill=ink)
    return img


def check_plate(ctx, text, size, fill, ink, checks=1, cut=10):
    """A plate with text and drawn check marks after it (Space Grotesk has no ✓)."""
    f = ctx.grotesk(size, 700)
    parts = text.split("|")
    padx, pady, cs = 26, 14, int(size * 0.9)
    widths = [int(f.getlength(t)) for t in parts]
    w = sum(widths) + len(parts) * (cs + 14) + (len(parts) - 1) * 26 + 2 * padx
    b = f.getbbox("HÁ")
    h = b[3] - b[1] + 2 * pady + 6
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 0, 0, w, h, fill, cut)
    x = padx
    for t, tw in zip(parts, widths):
        d.text((x, pady - b[1] + 3), t, font=f, fill=ink)
        x += tw + 12
        y0 = (h - cs) / 2
        d.rectangle((x, y0, x + cs, y0 + cs), fill=ink)
        d.line([(x + cs * 0.2, y0 + cs * 0.52), (x + cs * 0.42, y0 + cs * 0.74), (x + cs * 0.82, y0 + cs * 0.24)],
               fill=fill, width=max(3, int(cs * 0.16)), joint="curve")
        x += cs + 26
    return np.array(shadowed(img, 8, 6, 150, 20))


def name_plate(ctx, name, rank_file, rank_name, rank_ink, em_h=150, size=70):
    """A TV name plate in the channel's look (the 11-28 reels'): the emblem, the name in Branco on Klein, the rank
    under it on Branco."""
    c = ctx.cores
    fn, fr = ctx.grotesk(size, 700), ctx.grotesk(int(size * 0.48), 700)
    em = emblem(ctx, rank_file, em_h)
    bn, br = fn.getbbox(name), fr.getbbox(rank_name)
    top_w, top_h = bn[2] - bn[0] + 70, bn[3] - bn[1] + 40
    bot_w, bot_h = br[2] - br[0] + 44, br[3] - br[1] + 22
    x0 = em.width - 22
    w, h = x0 + max(top_w, bot_w + 30), max(em.height, top_h + bot_h)
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    yt = (h - top_h - bot_h) // 2
    ctx.plate(d, x0, yt, top_w, top_h, c["klein"] + (255,))
    d.text((x0 + 40 - bn[0], yt + 20 - bn[1]), name, font=fn, fill=c["branco"])
    ctx.plate(d, x0 + 30, yt + top_h, bot_w, bot_h, c["branco"] + (255,), cut=bot_h * 0.3)
    d.text((x0 + 52 - br[0], yt + top_h + 11 - br[1]), rank_name, font=fr, fill=rank_ink)
    img.alpha_composite(em, (0, (h - em.height) // 2))
    return np.array(shadowed(img))


def lattice(w, h, step=44):
    """The live's stage: Klein brighter in the middle, the faint diagonal lattice (destaque's palco)."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    glow = np.clip(1 - np.sqrt(((x / w) - 0.5) ** 2 + (((y / h) - 0.5) * 1.2) ** 2) * 1.5, 0, 1)[..., None]
    img = np.array((0, 20, 71), np.float32) * (1 - glow) + np.array((0, 47, 167), np.float32) * glow
    k = np.mgrid[0:h, 0:w]
    lines = (((k[0] + k[1]) % step < 2) | ((k[0] - k[1]) % step < 2))[..., None]
    return np.where(lines, img * 0.9 + 25.5, img).astype(np.uint8)


def rewhip(part, o, ctx):
    """destaque's whip, done again on a half this module drew over (antes runs after the transitions)."""
    for c in S["whips"]:
        x = o - c
        if 0 <= x < 0.2:
            u = (1 - x / 0.2) ** 2
            m = np.float32([[1, 0, 0.5 * ctx.W * u], [0, 1, 0]])
            part[:] = cv2.warpAffine(part, m, (part.shape[1], part.shape[0]), flags=cv2.INTER_LINEAR,
                                     borderMode=cv2.BORDER_REFLECT101)
            k = 1 + int(140 * u)
            if k > 1:
                part[:] = cv2.blur(part, (k, 1))


# ---------------------------------------------------------------------------------------------------- the camera
# destaque's filter takes the costume from the live's camera box where it differs from Câmera.mkv, but never from the
# box's top 72 camera rows (clipe.PLATE, a rank plate that this live's box doesn't have) and blurs that edge 12 px:
# the Santa hat's tip, up there, came out red at partial alpha over the Klein wall, purple. Here (2026-12-01-natal.py's
# way) the box is matched frame by frame to the nearest Câmera.mkv frame for the mask, small blobs dropped, the mask
# hard, the whole box height used; the sound-synced Câmera.mkv frame is what shows under it.
import hashlib  # noqa: E402
import json  # noqa: E402
import subprocess  # noqa: E402

BOX = (16, 774, 288, 270)  # clipe.PALCO: the game scenes' camera box, the camera's middle 768 columns
RECORTE = (272, 56, 736, 572)  # clipe.PALCO_RECORTE, in Câmera.mkv's 1280×720
AHEAD = 5


class Reader:
    def __init__(self, path, w, h):
        self.path, self.w, self.h = path, w, h
        self.proc, self.k, self.last = None, None, None

    def open(self, k):
        if self.proc:
            self.proc.kill()
        self.proc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{k / 60:.4f}", "-i", str(self.path), "-f",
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


def camera_seconds(ctx):
    """Câmera.mkv's second at each stretch's start, destaque's way (sincronia.json's sound minus the picture lag, a
    poor face match borrowing the best one's)."""
    known = json.loads((ctx.work / "sincronia.json").read_text())
    cams = [known[f"{a:.2f}-camera"] for a, _ in ctx.clock.spans]
    good = [(q, late) for _, late, q in cams if late is not None and q >= 0.3]
    stand_in = max(good)[1] if good else 0.017
    return [a + snd - (late if late is not None and q >= 0.3 else stand_in)
            for (a, _), (snd, late, q) in zip(ctx.clock.spans, cams)]


def camera_clip(ctx, k, c_at):
    a, b = ctx.clock.spans[k]
    n = int(round((b - a) * 60))
    tag = hashlib.sha1(repr((a, n, round(c_at, 4), BOX, RECORTE, "v1")).encode()).hexdigest()[:8]
    out = ctx.partes / f"camera-{k}-{tag}.mp4"
    if out.exists():
        return out
    ctx.partes.mkdir(parents=True, exist_ok=True)
    folder = ctx.VIDEOS / "Lives/2026-12-01"
    live = next(folder.glob("* Live.mp4"))
    cam = next(folder.glob("* Câmera.mkv"))
    bx, by, bw, bh = BOX
    dl = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{a:.3f}", "-t", f"{n / 60 + 0.3:.3f}", "-i", str(live),
                           "-vf", f"crop={bw}:{bh}:{bx}:{by},scale=768:720:flags=bicubic,fps=60", "-f", "rawvideo",
                           "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    c0 = c_at - AHEAD / 60
    dc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{c0:.3f}", "-t", f"{n / 60 + 0.5:.3f}", "-i", str(cam),
                           "-vf", "scale=1280:720:flags=lanczos,fps=60,crop=768:720:256:0", "-f", "rawvideo",
                           "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    tmp = out.with_suffix(".tmp.mp4")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x840", "-r",
                            "60", "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "13", "-pix_fmt", "yuv420p",
                            str(tmp)], stdin=subprocess.PIPE)
    x, y, w, h = RECORTE
    x -= 256  # in the box's 768 columns
    size = 768 * 720 * 3
    edge = np.ones((720, 768), np.float32)
    edge[:6], edge[-14:], edge[:, :16], edge[:, -16:] = 0, 0, 0, 0  # the box's frame and its lights
    soft = lambda im: cv2.GaussianBlur(cv2.resize(im, (384, 360), interpolation=cv2.INTER_AREA), (0, 0), 1.6)
    buf = []

    def pull():
        rc = dc.stdout.read(size)
        if len(rc) < size:
            raise SystemExit(f"câmera {k}: Câmera.mkv acabou")
        cm = np.frombuffer(rc, np.uint8).reshape(720, 768, 3)
        buf.append((cm, soft(cm)))

    for _ in range(AHEAD + 2):
        pull()
    for i in range(n):
        rl = dl.stdout.read(size)
        if len(rl) < size:
            raise SystemExit(f"câmera {k}: o vídeo acabou no quadro {i} de {n}")
        lv = np.frombuffer(rl, np.uint8).reshape(720, 768, 3)
        ls = soft(lv)
        best, bd = 0, None
        for j, (_, cs) in enumerate(buf[:AHEAD + 2]):
            dd = np.abs(ls[::4, ::4].astype(np.int16) - cs[::4, ::4].astype(np.int16)).max(axis=2)
            score = float(np.minimum(dd, 40).mean())
            if bd is None or score < bd:
                best, bd = j, score
        cm = buf[AHEAD][0]
        d = np.abs(ls.astype(np.int16) - buf[best][1].astype(np.int16)).max(axis=2)
        m = (d > 30).astype(np.uint8)
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        nlab, lab, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
        keep = np.zeros(nlab, np.uint8)
        keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= 900  # the hat is one big piece; a mouth or an eyelid isn't
        m = keep[lab].astype(np.float32) * 255
        m = cv2.GaussianBlur(m, (0, 0), 3)
        m = np.where(m < 12, 0, np.minimum(255, m * 4)) / 255
        alpha = cv2.resize(m.astype(np.float32), (768, 720), interpolation=cv2.INTER_LINEAR) * edge
        a3 = alpha[..., None]
        comp = (cm.astype(np.float32) * (1 - a3) + lv.astype(np.float32) * a3).astype(np.uint8)
        top = cv2.resize(comp[y:y + h, x:x + w], (1080, 840), interpolation=cv2.INTER_LANCZOS4)
        enc.stdin.write(np.ascontiguousarray(top).tobytes())
        buf.pop(0)
        pull()
    enc.stdin.close()
    enc.wait()
    dl.kill()
    dc.kill()
    tmp.rename(out)
    return out


def camera_top(f, o, ctx):
    """The camera half from this module's clip, then destaque's own moves on it again (the whip, the punch, the shake,
    a flash on the camera), since antes runs after them."""
    k, _ = where(o, ctx)
    top = S["cams"][k].frame(int(round((o - ctx.clock.starts[k]) * 60)))
    if top is None:
        return
    fx = S["fx"]
    g = np.zeros_like(f)
    g[:ctx.CAM_H] = top
    fx.transition(g, o)
    part = g[:ctx.CAM_H]
    dx, dy = fx.shake(o)
    z, (cx, cy) = fx.zoom(o, "camera")
    if abs(z - 1) > 1e-3 or dx or dy:
        z *= 1 + (abs(dx) + abs(dy)) / 400
        m = np.float32([[z, 0, (1 - z) * cx + dx], [0, z, (1 - z) * cy + dy]])
        part = cv2.warpAffine(part, m, (ctx.W, ctx.CAM_H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT101)
    color, a = fx.flash(o, "camera")
    if a > 0.004:
        part = (part.astype(np.float32) * (1 - a) + np.array(color, np.float32) * a).astype(np.uint8)
    f[:ctx.CAM_H] = part


# ---------------------------------------------------------------------------------------------------- sprites


def sprite_report_head(ctx):
    c = ctx.cores
    em = emblem(ctx, "bronze", 128)
    f1, f2 = ctx.grotesk(26, 700), ctx.grotesk(60, 700)
    t1, t2 = "RELATÓRIO DO OLHEIRO", "MUKKINHAS"
    w2 = int(f2.getlength(t2)) + 60
    w = em.width - 14 + w2 + 10
    img = Image.new("RGBA", (w, 150))
    d = ImageDraw.Draw(img)
    x0 = em.width - 14
    ctx.plate(d, x0, 4, int(f1.getlength(t1)) + 40, 40, c["branco"] + (255,), cut=10)
    d.text((x0 + 20, 8), t1, font=f1, fill=c["klein"])
    ctx.plate(d, x0, 46, w2, 84, c["klein"] + (255,))
    d.text((x0 + 30, 52), t2, font=f2, fill=c["branco"])
    img.alpha_composite(em, (0, 150 - em.height - 8))
    return np.array(shadowed(img))


def sprite_row(ctx, text, ticked):
    c = ctx.cores
    f = ctx.grotesk(40, 700)
    w = int(f.getlength(text)) + 130
    img = Image.new("RGBA", (w, 70))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 0, 0, w, 70, c["noite"] + (236,))
    bx, by, bs = 18, 13, 44
    if ticked:
        d.rectangle((bx, by, bx + bs, by + bs), fill=c["klein_claro"] + (255,))
        d.line([(bx + 9, by + 23), (bx + 19, by + 34), (bx + 37, by + 10)], fill=c["branco"] + (255,), width=8,
               joint="curve")
        d.text((86, 12), text, font=f, fill=c["branco"])
    else:
        d.rectangle((bx, by, bx + bs, by + bs), outline=(255, 255, 255, 120), width=4)
        d.text((86, 12), text, font=f, fill=(255, 255, 255, 120))
    return np.array(shadowed(img, 6, 5, 120, 20))


def sprite_boost(ctx, size=150):
    """The game's boost gauge: a ring of ticks round a disc with 100 in it."""
    s = size
    img = Image.new("RGBA", (s, s))
    d = ImageDraw.Draw(img)
    d.ellipse((6, 6, s - 6, s - 6), fill=(20, 26, 60, 255), outline=(255, 160, 40, 255), width=10)
    for i in range(24):
        a = math.radians(-220 + i * 260 / 23)
        r0, r1 = s / 2 - 24, s / 2 - 14
        d.line([(s / 2 + r0 * math.cos(a), s / 2 + r0 * math.sin(a)), (s / 2 + r1 * math.cos(a), s / 2 + r1 * math.sin(a))],
               fill=(255, 200, 80, 255), width=4)
    f = ctx.grotesk(int(s * 0.3), 700)
    t = "100"
    b = f.getbbox(t)
    d.text((s / 2 - (b[2] - b[0]) / 2 - b[0], s / 2 - (b[3] - b[1]) / 2 - b[1]), t, font=f, fill=(255, 255, 255, 255))
    return img


def sprite_jump(ctx, size=150):
    """A jump: a car's side over an arrow going up."""
    s = size
    img = Image.new("RGBA", (s, s))
    d = ImageDraw.Draw(img)
    d.ellipse((6, 6, s - 6, s - 6), fill=(20, 26, 60, 255), outline=ctx.cores["klein_claro"] + (255,), width=10)
    w = ctx.cores["branco"] + (255,)
    # the arrow
    d.polygon([(s / 2, 26), (s / 2 - 22, 52), (s / 2 + 22, 52)], fill=w)
    d.rectangle((s / 2 - 7, 50, s / 2 + 7, 70), fill=w)
    # the car
    d.rounded_rectangle((34, 80, s - 34, 104), 8, fill=w)
    d.polygon([(52, 80), (66, 66), (s - 58, 66), (s - 46, 80)], fill=w)
    d.ellipse((42, 96, 62, 116), fill=(20, 26, 60, 255), outline=w, width=5)
    d.ellipse((s - 62, 96, s - 42, 116), fill=(20, 26, 60, 255), outline=w, width=5)
    return img


def sprite_icon_card(ctx, icon, label):
    c = ctx.cores
    f = ctx.grotesk(34, 700)
    w = max(icon.width, int(f.getlength(label)) + 40)
    img = Image.new("RGBA", (w, icon.height + 56))
    img.alpha_composite(icon, ((w - icon.width) // 2, 0))
    d = ImageDraw.Draw(img)
    lw = int(f.getlength(label)) + 36
    ctx.plate(d, (w - lw) / 2, icon.height + 8, lw, 46, c["noite"] + (240,), cut=10)
    d.text(((w - lw) / 2 + 18, icon.height + 12), label, font=f, fill=c["branco"])
    return np.array(shadowed(img, 8, 6, 140, 20))


def sprite_cross(size=170):
    """A red no-sign slash over an icon."""
    img = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(img)
    d.ellipse((8, 8, size - 8, size - 8), outline=RED + (255,), width=16)
    d.line([(size * 0.22, size * 0.22), (size * 0.78, size * 0.78)], fill=RED + (255,), width=18)
    return np.array(shadowed(img, 6, 4, 160, 16))


def sprite_vs(ctx):
    f = ctx.grotesk(150, 700)
    b = f.getbbox("VS")
    img = Image.new("RGBA", (b[2] - b[0] + 40, b[3] - b[1] + 40))
    d = ImageDraw.Draw(img)
    d.text((20 - b[0], 20 - b[1]), "VS", font=f, fill=ctx.cores["branco"], stroke_width=10,
           stroke_fill=ctx.cores["klein_escuro"])
    return np.array(shadowed(img, 10, 8, 170))


def sprite_player(ctx, name, rank_file, rank_name, ink, em_h=170):
    """A versus card's player: the emblem over the name, the rank under it."""
    c = ctx.cores
    em = emblem(ctx, rank_file, em_h)
    fn, fr = ctx.grotesk(56, 700), ctx.grotesk(28, 700)
    nw, rw = int(fn.getlength(name)) + 56, int(fr.getlength(rank_name)) + 36
    w = max(em.width, nw, rw) + 10
    h = em_h + 10 + 76 + 44
    img = Image.new("RGBA", (w, h))
    img.alpha_composite(em, ((w - em.width) // 2, 0))
    d = ImageDraw.Draw(img)
    y = em_h + 10
    ctx.plate(d, (w - nw) / 2, y, nw, 76, c["klein"] + (255,))
    d.text(((w - nw) / 2 + 28, y + 6), name, font=fn, fill=c["branco"])
    ctx.plate(d, (w - rw) / 2, y + 76, rw, 44, c["branco"] + (255,), cut=12)
    d.text(((w - rw) / 2 + 18, y + 80), rank_name, font=fr, fill=ink)
    return np.array(shadowed(img, 10, 8, 150))


def sprite_score(ctx):
    """BRONZES 2 × 1 CHAMPION + GC, the score after Mukkal's goal."""
    c = ctx.cores
    fl, fn = ctx.grotesk(36, 700), ctx.grotesk(84, 700)
    left, right = "BRONZES", "CHAMPION + GC"
    wl, wr = int(fl.getlength(left)) + 40, int(fl.getlength(right)) + 40
    wn = 90
    w = wl + wn + 60 + wn + wr
    h = 110
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 0, 20, wl + wn, 70, c["klein"] + (255,))
    d.text((20, 36), left, font=fl, fill=c["branco"])
    ctx.plate(d, wl, 0, wn, h, c["branco"] + (255,))
    d.text((wl + 22, 4), "2", font=fn, fill=c["klein"])
    d.text((wl + wn + 14, 22), "×", font=ctx.grotesk(60, 700), fill=c["branco"], stroke_width=4,
           stroke_fill=c["klein_escuro"])
    x = wl + wn + 60
    ctx.plate(d, x, 10, wn, h - 20, c["noite"] + (240,))
    d.text((x + 26, 10), "1", font=ctx.grotesk(74, 700), fill=(255, 255, 255, 170))
    ctx.plate(d, x + wn, 28, wr, 56, c["noite"] + (230,))
    d.text((x + wn + 20, 38), right, font=fl, fill=(255, 255, 255, 190))
    return np.array(shadowed(img))


def sprite_dialog(ctx, lines):
    """The Pokémon-style dialog box (the joke is that look): white with a dark double edge, dark text."""
    w, h = 960, 170
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 18, fill=(40, 48, 72, 255))
    d.rounded_rectangle((8, 8, w - 9, h - 9), 14, fill=(250, 250, 250, 255))
    d.rounded_rectangle((16, 16, w - 17, h - 17), 10, outline=(104, 160, 200, 255), width=5)
    return img


def dialog_frame(ctx, key, text, shown):
    """The dialog with the first `shown` characters of text typed in (the typewriter), cached per length."""
    ck = (key, shown)
    if ck not in S["dlg"]:
        img = S["dlg_box"].copy()
        d = ImageDraw.Draw(img)
        f = ctx.grotesk(44, 700)
        lines = text.split("\n")
        n = shown
        y = 36
        for line in lines:
            part = line[:max(0, n)]
            n -= len(line)
            d.text((44, y), part, font=f, fill=(34, 40, 58))
            y += 58
        if shown >= len(text.replace("\n", "")):
            d.polygon([(900, 128), (924, 128), (912, 142)], fill=(220, 60, 60))
        S["dlg"][ck] = np.array(shadowed(img, 10, 8, 160))
    return S["dlg"][ck]


def sprite_header(ctx):
    """Duolingo's read: he asked in chat what rank Mukkinhas could reach and called Diamante 1 (Luan relays it:
    "facilmente um Diamante 1... você ouviu do craque"). His Grand Champion emblem and VEREDITO DO DUOLINGO."""
    c = ctx.cores
    em = emblem(ctx, "grand-champion-1", 96)
    f1, f2 = ctx.grotesk(40, 700), ctx.grotesk(28, 700)
    t1, t2 = "VEREDITO DO DUOLINGO", "GRAND CHAMPION"
    w1 = int(f1.getlength(t1)) + 56
    w = em.width - 10 + w1
    img = Image.new("RGBA", (w, 110))
    d = ImageDraw.Draw(img)
    x0 = em.width - 10
    ctx.plate(d, x0, 8, w1, 62, c["noite"] + (240,))
    d.text((x0 + 28, 16), t1, font=f1, fill=c["branco"])
    w2 = int(f2.getlength(t2)) + 36
    ctx.plate(d, x0 + 28, 70, w2, 38, c["branco"] + (255,), cut=10)
    d.text((x0 + 46, 74), t2, font=f2, fill=RED)
    img.alpha_composite(em, (0, 6))
    return np.array(shadowed(img))


def silhouette(img_np, color=(255, 255, 255)):
    out = img_np.copy()
    out[..., :3] = color
    return out


def glow(img_np, r=18, k=1.0):
    a = img_np[..., 3].astype(np.float32) / 255
    g = cv2.GaussianBlur(a, (0, 0), r) * k
    out = np.zeros_like(img_np)
    out[..., :3] = 255
    out[..., 3] = np.clip(g * 255, 0, 255).astype(np.uint8)
    return out


def sprite_stamp(ctx, text, size, fill, ink, angle, sub=None):
    """A stamp; `sub` a credit under the word, small (PROFETIZADO · PELO DUOLINGO)."""
    f = ctx.grotesk(size, 700)
    b = f.getbbox(text)
    w, h = b[2] - b[0] + 90, b[3] - b[1] + 60
    fs = ctx.grotesk(int(size * 0.36), 700)
    if sub:
        bs = fs.getbbox(sub)
        h += bs[3] - bs[1] + 18
    img = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 0, 0, w, h, fill)
    d.text((45 - b[0], 30 - b[1]), text, font=f, fill=ink)
    if sub:
        sw = bs[2] - bs[0]
        d.text(((w - sw) / 2 - bs[0], 30 + b[3] - b[1] + 14 - bs[1]), sub, font=fs, fill=ink)
    img = shadowed(img, 12, 10, 170)
    return np.array(img.rotate(angle, resample=Image.BICUBIC, expand=True))


def sprite_ladder(ctx):
    """Bronze → Diamante 1 → Diamante 2, small, each as (dim, lit)."""
    out = []
    for name in ("bronze", "diamond-1", "diamond-2"):
        em = np.array(shadowed(emblem(ctx, name, 120), 6, 5, 140, 16))
        dim = em.copy()
        g = dim[..., :3].astype(np.float32).mean(axis=2, keepdims=True)
        dim[..., :3] = (g * 0.6).astype(np.uint8)
        dim[..., 3] = (dim[..., 3] * 0.7).astype(np.uint8)
        out.append((dim, em))
    return out


def sprite_arrow(ctx):
    img = Image.new("RGBA", (70, 50))
    d = ImageDraw.Draw(img)
    d.polygon([(4, 18), (40, 18), (40, 4), (66, 25), (40, 46), (40, 32), (4, 32)], fill=ctx.cores["branco"] + (230,))
    return np.array(img)


def rays(size, n=14):
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) - size / 2
    ang = np.arctan2(y, x)
    r = np.hypot(x, y) / (size / 2)
    return ang, r


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    c = ctx.clock
    import destaque as D
    S["fx"] = D.Effects(ctx.roteiro, c, ctx.roteiro["trechos"])
    S["cams"] = {k: Reader(camera_clip(ctx, k, at_), ctx.W, ctx.CAM_H) for k, at_ in enumerate(camera_seconds(ctx))}
    S["whips"] = [c.starts[k] for k, t in enumerate(ctx.roteiro["trechos"]) if k and t.get("entrada", "whip") == "whip"]
    g = ctx.H - ctx.CAM_H
    S["stage"] = lattice(ctx.W, g)
    S["ang"], S["rr"] = rays(g)
    # the claim's report
    S["head"] = sprite_report_head(ctx)
    S["rows"] = [(sprite_row(ctx, t, False), sprite_row(ctx, t, True))
                 for t in ("POSICIONAMENTO", "ANTECIPAÇÃO", "CHUTE NA BOLA")]
    # the versus card
    S["chip_priv"] = np.array(shadowed(text_plate(ctx, "PARTIDA PRIVADA · 2V2", 36, ctx.cores["branco"] + (255,),
                                                  ctx.cores["klein"], cut=12), 8, 6, 140, 20))
    S["players"] = [sprite_player(ctx, "LUAN", "champion-1", "CHAMPION", (110, 60, 170)),
                    sprite_player(ctx, "DUOLINGO", "grand-champion-1", "GRAND CHAMPION", RED),
                    sprite_player(ctx, "KAKÁ", "bronze", "BRONZE", BRONZE_INK),
                    sprite_player(ctx, "MUKKINHAS", "bronze", "BRONZE", BRONZE_INK)]
    S["vs"] = sprite_vs(ctx)
    S["boost"] = sprite_icon_card(ctx, sprite_boost(ctx), "BOOST")
    S["jump"] = sprite_icon_card(ctx, sprite_jump(ctx), "PULO")
    S["cross"] = sprite_cross()
    S["pode"] = check_plate(ctx, "BOOST|PULO", 34, ctx.cores["klein_claro"] + (255,), ctx.cores["klein_escuro"])
    # the proof
    S["chip_rule"] = np.array(shadowed(text_plate(ctx, "LUAN E DUOLINGO: SEM BOOST · SEM PULO", 34,
                                                  ctx.cores["noite"] + (236,), ctx.cores["branco"], cut=10),
                                       8, 6, 140, 20))
    S["score"] = sprite_score(ctx)
    S["plate8"] = name_plate(ctx, "MUKKINHAS", "bronze", "BRONZE", BRONZE_INK, 140, 66)
    # the verdict
    S["header"] = sprite_header(ctx)
    em = {n: np.array(emblem(ctx, n, 380)) for n in ("bronze", "diamond-1", "diamond-2")}
    side = 460
    for n, im in em.items():  # each on a square canvas, centred, so the swaps line up
        can = np.zeros((side, side, 4), np.uint8)
        h, w = im.shape[:2]
        can[(side - h) // 2:(side - h) // 2 + h, (side - w) // 2:(side - w) // 2 + w] = im
        em[n] = can
    S["em"] = em
    S["sil"] = {n: silhouette(im) for n, im in em.items()}
    S["glow"] = {n: glow(im, 22, 1.4) for n, im in em.items()}
    S["dlg_box"] = sprite_dialog(ctx, [])
    S["dlg"] = {}
    S["profetizado"] = sprite_stamp(ctx, "PROFETIZADO", 92, ctx.cores["branco"] + (255,), ctx.cores["klein"], 7,
                                     sub="PELO DUOLINGO")
    S["ladder"] = sprite_ladder(ctx)
    S["arrow"] = sprite_arrow(ctx)
    S["ring_label"] = check_plate(ctx, "BEM POSICIONADO", 38, ctx.cores["branco"] + (255,), ctx.cores["klein"])
    rng = np.random.default_rng(12)
    n = 220
    ang = rng.uniform(-math.pi * 0.95, -math.pi * 0.05, n)
    sp = rng.uniform(500, 1600, n)
    cols = [(255, 255, 255), ctx.cores["klein_claro"], (255, 201, 60), (120, 220, 255), (255, 120, 60)]
    S["conf"] = dict(vx=np.cos(ang) * sp, vy=np.sin(ang) * sp, w=rng.uniform(12, 20, n), h=rng.uniform(22, 34, n),
                     rot=rng.uniform(0, 360, n), spin=rng.uniform(-720, 720, n), sway=rng.uniform(0, 6.3, n),
                     col=[cols[i % len(cols)] for i in range(n)])
    S["car"] = None
    S["o"] = {
        "bronze": at(ctx, BRONZE_WORD, CLAIM), "ticks": [at(ctx, t, CLAIM) for t in TICKS],
        "boost": at(ctx, BOOST_WORD, RULE), "pulo": at(ctx, PULO_WORD, RULE),
        "goal8": at(ctx, GOAL8, PA), "plate8": (at(ctx, PLATE8[0], PB), at(ctx, PLATE8[1], PB)),
        "evo": (at(ctx, EVO[0], VA), at(ctx, EVO[1], VA)), "craque": at(ctx, CRAQUE, VA),
        "dima1": [at(ctx, t, VB) for t in DIMA1], "prof": at(ctx, PROFETIZADO, VB),
        "ring": (at(ctx, RING15[0], FA), at(ctx, RING15[1], FA)),
        "evo2": (at(ctx, EVO2[0], FB), at(ctx, EVO2[1], FB)), "subiu": at(ctx, SUBIU, FB),
        **{f"s{k}": c.starts[k] for k in range(9)}, "end": c.length,
    }
    S["swaps"] = evo_swaps(*S["o"]["evo"])
    S["swaps2"] = evo_swaps(*S["o"]["evo2"], f0=8.0, f1=20.0)


# ---------------------------------------------------------------------------------------------------- the stage


def evo_swaps(a, b, f0=2.5, f1=16.0):
    """The evolution's swap instants between a and b: the rate climbing from f0 to f1 swaps a second."""
    t, out, d = a, [], b - a
    while t < b:
        out.append(t)
        u = (t - a) / d
        t += 1 / (f0 * (f1 / f0) ** u)
    return out


def emblem_stage(g, o, ctx, name, scale=1.0, cy=400, ray_a=0.0, alpha=1.0):
    """An emblem in the middle of the stage with light rays turning behind it."""
    cx = 540
    if ray_a > 0.01:
        ang, rr = S["ang"], S["rr"]
        h = g.shape[0]
        yoff = int(cy - h / 2)
        beams = (0.5 + 0.5 * np.cos(14 * (ang + 0.35 * o))) ** 6
        fall = np.clip(1 - rr * 1.1, 0, 1) ** 1.5
        m = np.roll(beams * fall, yoff, axis=0)[..., None] * ray_a * 0.55
        g[:] = (g.astype(np.float32) * (1 - m) + np.array((200, 220, 255), np.float32) * m).astype(np.uint8)
    ctx.place(g, S["glow"][name], cx, cy, scale * 1.05, 0.55 * alpha * (1 if ray_a > 0 else 0.4))
    ctx.place(g, S["em"][name], cx, cy, scale, alpha)


def ladder(g, o, ctx, lit, y=118):
    xs = (330, 540, 750)
    for i, (dim, on) in enumerate(S["ladder"]):
        x = o - lit[i] if lit[i] is not None else -1
        if x >= 0:
            ctx.place(g, on, xs[i], y, pop(x, 0.12, 0.25), 1.0)
        else:
            ctx.place(g, dim, xs[i], y, 1.0, 1.0)
    for x in (435, 645):
        ctx.place(g, S["arrow"], x, y, 0.8, 0.9)


def verdict(f, o, ctx, k):
    T = S["o"]
    g = f[ctx.CAM_H:]
    g[:] = S["stage"]
    e0, e1 = T["evo"]
    # the header
    if k in (VA, VB):
        x = o - T["s5"]
        kick = 1 + 0.08 * math.exp(-(o - T["craque"]) / 0.1) if o >= T["craque"] else 1.0
        ctx.place(g, S["header"], 540, 140 - 60 * (1 - ease_out(x / 0.25)), kick, clamp(x / 0.12))
    if k == VA and o < e1:
        # Bronze, then the evolution: white silhouettes swapping faster and faster
        if o < e0:
            emblem_stage(g, o, ctx, "bronze", pop(o - T["s5"] - 0.1, 0.18, 0.12))
        else:
            sw = S["swaps"]
            n = sum(1 for s in sw if s <= o)
            name = "bronze" if n % 2 == 1 else "diamond-1"
            u = (o - e0) / (e1 - e0)
            ctx.place(g, S["glow"][name], 540, 400, 1.08, 0.6 + 0.4 * u)
            ctx.place(g, S["sil"][name], 540, 400, 1.0, 1.0)
            flash(g, 0.25 * u * u)
        txt = "O quê? MUKKINHAS\nestá evoluindo!"
        t0 = T["s5"] + 0.1
        shown = int(clamp((o - t0) / 0.9) * len(txt.replace("\n", "")))
        ctx.place(g, dialog_frame(ctx, "a", txt, shown), 540, 700, 1.0, clamp((o - T["s5"]) / 0.1))
    elif k == VA or k == VB:
        x = o - e1
        s = pop(x, 0.14, 0.2) if k == VA else 1.0
        for t in T["dima1"]:
            if k == VB and o >= t:
                s *= 1 + 0.1 * math.exp(-(o - t) / 0.09)
        emblem_stage(g, o, ctx, "diamond-1", s, ray_a=smooth(x / 0.3) if k == VA else 1.0)
        if k == VA:
            flash(g, 0.95 * math.exp(-max(x, 0) / 0.12))
            txt = "MUKKINHAS evoluiu para\nDIAMANTE 1!"
            shown = int(clamp((x - 0.1) / 0.8) * len(txt.replace("\n", "")))
            ctx.place(g, dialog_frame(ctx, "b", txt, shown), 540, 700, 1.0, 1.0)
        else:
            y = o - T["prof"]
            if y >= 0:
                sc, a = slam(y, 0.13)
                ctx.place(g, S["profetizado"], 540, 660, sc, a)
    rewhip(g, o, ctx)


def closer(f, o, ctx):
    T = S["o"]
    g = f[ctx.CAM_H:]
    g[:] = S["stage"]
    a, b = T["evo2"]
    sub = T["subiu"]
    x0 = o - T["s8"]
    if o < a:
        emblem_stage(g, o, ctx, "diamond-1", 1.0, ray_a=1.0)
    elif o < b:
        sw = S["swaps2"]
        n = sum(1 for s in sw if s <= o)
        name = "diamond-1" if n % 2 == 1 else "diamond-2"
        ctx.place(g, S["glow"][name], 540, 400, 1.08, 1.0)
        ctx.place(g, S["sil"][name], 540, 400, 1.0, 1.0)
    else:
        x = o - b
        s = pop(x, 0.14, 0.2)
        if o >= sub:
            s *= 1 + 0.12 * math.exp(-(o - sub) / 0.1)
        emblem_stage(g, o, ctx, "diamond-2", s, ray_a=1.0)
        flash(g, 0.95 * math.exp(-x / 0.12))
        txt = "MUKKINHAS evoluiu para\nDIAMANTE 2!"
        shown = int(clamp((x - 0.1) / 0.8) * len(txt.replace("\n", "")))
        ctx.place(g, dialog_frame(ctx, "c", txt, shown), 540, 700, 1.0, 1.0)
    ladder(g, o, ctx, (T["s8"] + 0.05, T["s8"] + 0.2, b), y=100 - 40 * (1 - ease_out(x0 / 0.25)))
    if o >= sub:
        confetti(g, o - sub)
    rewhip(g, o, ctx)


def versus(f, o, ctx):
    T = S["o"]
    g = f[ctx.CAM_H:]
    g[:] = S["stage"]
    x = o - T["s2"]
    ctx.place(g, S["chip_priv"], 540, 118, 1.0, clamp(x / 0.1))
    slide = 1 - ease_out((x - 0.05) / 0.3)
    pos = [(260, 315), (260, 640), (820, 315), (820, 640)]
    for i, (spr, (px, py)) in enumerate(zip(S["players"], pos)):
        dx = (-600 if px < 540 else 600) * slide
        ctx.place(g, spr, px + dx, py, 0.92, 1.0)
    sc = pop(x - 0.2, 0.14, 0.3)
    ctx.place(g, S["vs"], 540, 480, sc, clamp((x - 0.2) / 0.05))
    # the restrictions under Luan and Duolingo's side, crossed out on his words
    for key, t0, px in (("boost", T["boost"], 160), ("jump", T["pulo"], 360)):
        y = o - t0
        if y >= -0.05:
            ctx.place(g, S[key], px, 905, 0.85 * pop(y + 0.05, 0.12, 0.15), 1.0)
        if y >= 0.08:
            sc, a = slam(y - 0.08, 0.1)
            ctx.place(g, S["cross"], px, 890, sc * 0.85, a)
    y = o - T["pulo"] - 0.35
    if y >= 0:
        ctx.place(g, S["pode"], 820, 900, pop(y, 0.12, 0.2), 1.0)
    rewhip(g, o, ctx)


def antes(f, o, ctx):
    camera_top(f, o, ctx)
    k, _ = where(o, ctx)
    if k == RULE:
        versus(f, o, ctx)
    elif k in (VA, VB):
        verdict(f, o, ctx, k)
    elif k == FB:
        closer(f, o, ctx)
    return f


# ---------------------------------------------------------------------------------------------------- overlays


def report(f, o, ctx):
    T = S["o"]
    x = o - T["bronze"]
    if x < 0:
        return
    end = T["s2"]
    out = clamp((end - o) / 0.2)
    slide = 1 - ease_out(x / 0.28)
    hw = S["head"].shape[1]
    y0 = ctx.CAM_H + 178
    ctx.place(f, S["head"], 40 + hw / 2 - 700 * slide, y0, 1.0, out)
    for i, (off, on) in enumerate(S["rows"]):
        xi = x - 0.12 - 0.08 * i
        if xi < 0:
            continue
        s = 1 - ease_out(xi / 0.25)
        t = T["ticks"][i]
        spr = on if o >= t else off
        sc = 1 + 0.14 * math.exp(-(o - t) / 0.08) if o >= t else 1.0
        w = spr.shape[1]
        ctx.place(f, spr, 60 + w / 2 - 700 * s, y0 + 125 + 80 * i, sc, out)


def proof(f, o, ctx, k):
    T = S["o"]
    if k == PA:
        x = o - T["s3"]
        g8 = T["goal8"]
        if o < g8 + 0.1:
            a = clamp(x / 0.12) * clamp((g8 + 0.1 - o) / 0.1)
            ctx.place(f, S["chip_rule"], 540, ctx.CAM_H + 150 + 20 * (1 - smooth(x / 0.2)), 1.0, a)
        y = o - g8 - 0.12
        if y >= 0:
            sc, a = slam(y, 0.13)
            ctx.place(f, S["score"], 540, ctx.CAM_H + 150, sc, a)
    else:
        a, b = T["plate8"]
        if a <= o < b:
            x, left = o - a, b - o
            u = smooth(x / 0.22) * smooth(left / 0.18)
            w = S["plate8"].shape[1]
            ctx.place(f, S["plate8"], 70 + w / 2 - (1 - u) * (w + 70), ctx.CAM_H + 150, 1.0, clamp(u * 1.5))


def find_car(g):
    """Mukkal's lime car in the replay: the biggest blob of its yellow-green."""
    hsv = cv2.cvtColor(g, cv2.COLOR_RGB2HSV)
    m = ((hsv[..., 0] > 26) & (hsv[..., 0] < 42) & (hsv[..., 1] > 150) & (hsv[..., 2] > 150)).astype(np.uint8)
    m[:120] = 0
    n, lab, stats, cent = cv2.connectedComponentsWithStats(m)
    if n < 2:
        return None
    i = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    if stats[i, cv2.CC_STAT_AREA] < 300:
        return None
    return cent[i]


def ring_on_car(f, o, ctx):
    T = S["o"]
    a, b = T["ring"]
    if not a - 0.3 <= o < b + 0.2:
        return
    g = f[ctx.CAM_H:]
    p = find_car(g)
    if p is not None:
        S["car"] = p if S["car"] is None else 0.6 * S["car"] + 0.4 * p
    if S["car"] is None or o < a:
        return
    x = o - a
    u = clamp(x / 0.3)
    fade = clamp((b + 0.2 - o) / 0.2)
    cx, cy = S["car"]
    pts = []
    n = 90
    for i in range(int(n * u) + 1):
        an = -2.2 + i / n * 2 * math.pi * 1.08
        r = 120 * (1 + 0.06 * math.sin(3 * an + 0.7)) * (1 + 0.04 * i / n)
        pts.append((cx + r * math.cos(an) * 1.25, cy + r * math.sin(an) * 0.8))
    if len(pts) > 1 and fade > 0:
        layer = g.copy()
        arr = np.array(pts, np.int32).reshape(-1, 1, 2)
        cv2.polylines(layer, [arr], False, (0, 0, 0), 17, cv2.LINE_AA)
        cv2.polylines(layer, [arr], False, ctx.cores["klein_claro"], 11, cv2.LINE_AA)
        g[:] = (g.astype(np.float32) * (1 - fade) + layer.astype(np.float32) * fade).astype(np.uint8)
    sc = pop(x - 0.15, 0.12, 0.2)
    ctx.place(f, S["ring_label"], clamp(cx, 260, 820), ctx.CAM_H + cy - 170, sc, fade)


def confetti(g, x, y0=0):
    c = S["conf"]
    if x > 6:
        return
    k = 2.6
    e = 1 - math.exp(-k * x)
    px = 540 + c["vx"] / k * e + 40 * np.sin(c["sway"] + 3 * x) * min(1, x)
    py = y0 + 400 + c["vy"] / k * e + 170.0 * x
    rot = np.radians(c["rot"] + c["spin"] * x)
    for i in range(len(px)):
        if not (-40 < py[i] < g.shape[0] + 40):
            continue
        w, h = c["w"][i] / 2, c["h"][i] / 2 * abs(math.cos(rot[i] * 1.7)) + 3
        cs, sn = math.cos(rot[i]), math.sin(rot[i])
        pts = np.array([[px[i] + cs * dx - sn * dy, py[i] + sn * dx + cs * dy]
                        for dx, dy in ((-w, -h), (w, -h), (w, h), (-w, h))], np.int32)
        cv2.fillConvexPoly(g, pts, c["col"][i], cv2.LINE_AA)


def depois(f, o, ctx):
    k, _ = where(o, ctx)
    if k == CLAIM:
        report(f, o, ctx)
    elif k in (PA, PB):
        proof(f, o, ctx, k)
    elif k == FA:
        ring_on_car(f, o, ctx)
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def norm(x):
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def thump(SR):
    t = np.arange(int(0.5 * SR)) / SR
    x = np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 9) + 45) / SR) * np.exp(-t * 7)
    x = np.tanh(3 * x) + 0.4 * np.sin(2 * np.pi * 220 * t) * np.exp(-t * 25)
    return norm(x)


def bell(SR, f0, d=0.9):
    t = np.arange(int(d * SR)) / SR
    x = sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * (4 + 3 * m)) for m, a in ((1, 1), (2.76, 0.4), (5.4, 0.2)))
    return norm(x * np.minimum(1, t / 0.003))


def buzzer(SR):
    """A game show's wrong answer: two low square tones, the second lower."""
    out = []
    for f0, d in ((196, 0.16), (147, 0.34)):
        t = np.arange(int(d * SR)) / SR
        x = np.sign(np.sin(2 * np.pi * f0 * t)) * 0.6 + np.sign(np.sin(2 * np.pi * f0 * 1.007 * t)) * 0.4
        out.append(x * np.minimum(1, t / 0.005) * np.minimum(1, (d - t) / 0.02))
        out.append(np.zeros(int(0.03 * SR)))
    from edicao import lowpass
    return norm(lowpass(np.concatenate(out).astype(np.float32), 3000))


def beep(SR, f0, d=0.06):
    t = np.arange(int(d * SR)) / SR
    x = np.sign(np.sin(2 * np.pi * f0 * t)) * 0.5 + np.sin(2 * np.pi * f0 * t) * 0.5
    return norm(x * np.minimum(1, t / 0.003) * np.minimum(1, (d - t) / 0.01))


def blip(SR):
    t = np.arange(int(0.03 * SR)) / SR
    return norm(np.sign(np.sin(2 * np.pi * 880 * t)) * np.exp(-t * 60))


def shimmer(SR):
    t = np.arange(int(1.4 * SR)) / SR
    x = np.zeros_like(t)
    for d0, f0 in ((0.0, 2637), (0.12, 3136), (0.24, 3951), (0.38, 4699), (0.55, 3520)):
        tt = np.clip(t - d0, 0, None)
        x += np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * 7) * (t >= d0)
    return norm(x)


def fanfare(SR):
    """A short brass fanfare: G C E G, the last held."""
    notes = ((0.0, 392.0, 0.12), (0.13, 523.25, 0.12), (0.26, 659.25, 0.12), (0.39, 783.99, 0.9))
    out = np.zeros(int(1.4 * SR), np.float32)
    for d0, f0, dur in notes:
        n = int(dur * SR)
        t = np.arange(n) / SR
        ph = np.cumsum(f0 * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t))) / SR
        saw = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 12))
        env = np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.06)
        i = int(d0 * SR)
        out[i:i + n] += np.tanh(0.7 * saw * env).astype(np.float32)
    return norm(out)


def pen(SR, d=0.3):
    t = np.arange(int(d * SR)) / SR
    from edicao import svf_bandpass
    n = np.random.default_rng(5).standard_normal(len(t)).astype(np.float32)
    x = svf_bandpass(n, (2600 + 700 * np.sin(2 * np.pi * 7 * t)).astype(np.float32), 3.0)
    return norm(x * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.05))


def sons(ctx):
    SR = ctx.SR
    T = S["o"]
    out = [(0.0, thump(SR), -12), (0.0, "impact-boom", -10)]
    # the report: a whoosh in, a bell a note higher on each tick
    out.append((T["bronze"], "whoosh_curto", -18))
    for t, f0 in zip(T["ticks"], (1046.5, 1318.5, 1568.0)):
        out.append((t, bell(SR, f0), -17))
    # the versus card
    out.append((T["s2"] + 0.2, thump(SR), -15))
    out += [(T["boost"] + 0.08, buzzer(SR), -15), (T["pulo"] + 0.08, buzzer(SR), -15)]
    out.append((T["pulo"] + 0.35, "ding", -20))
    # the proof: the score's slam, the plate
    out.append((T["goal8"] + 0.12, "hit", -14))
    out.append((T["plate8"][0], "whoosh_curto", -19))
    # the evolution: beeps on each swap, a riser into the reveal, the reveal
    for i, s in enumerate(S["swaps"]):
        out.append((s, beep(SR, 660 if i % 2 else 880), -24))
    riser = ctx.sound("riser")
    e1 = T["evo"][1]
    out += [(e1 - len(riser) / SR, riser, -17), (e1, "impact-boom", -9), (e1, thump(SR), -12),
            (e1 + 0.03, shimmer(SR), -19), (e1 + 0.05, "coro", -16)]
    txt_n = len("O quê? MUKKINHAS está evoluindo!".replace(" ", ""))
    for i in range(0, txt_n, 2):
        out.append((T["s5"] + 0.1 + 0.9 * i / txt_n, blip(SR), -30))
    for i in range(0, 30, 2):
        out.append((e1 + 0.1 + 0.8 * i / 30, blip(SR), -30))
    out.append((T["craque"], "whoosh_curto", -22))
    # "Dima 1, Dima 1. Tá profetizado."
    for t in T["dima1"]:
        out.append((t, bell(SR, 1318.5, 0.6), -21))
    out += [(T["prof"], "hit", -11), (T["prof"], thump(SR), -13), (T["prof"] + 0.04, "coro", -14)]
    # #15: the pen round his car
    out.append((T["ring"][0], pen(SR), -24))
    # the closer
    for i, s in enumerate(S["swaps2"]):
        out.append((s, beep(SR, 660 if i % 2 else 990), -24))
    b = T["evo2"][1]
    out += [(b, "impact-boom", -10), (b + 0.03, shimmer(SR), -19)]
    for i in range(0, 28, 2):
        out.append((b + 0.1 + 0.8 * i / 28, blip(SR), -30))
    out += [(T["subiu"], "pop", -14), (T["subiu"] + 0.02, fanfare(SR), -15), (T["subiu"] + 0.1, "palmas", -17)]
    return out
