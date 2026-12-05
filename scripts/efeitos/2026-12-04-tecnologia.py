"""Tecnologia da live (2026-12-04), redone after Luan's review of 12-05 ("coloca a câmera em destaque no meio da tela",
"cortes coesos", "edição pra valorizar"; the narração reel is the bar).

Every stretch's camera (destaque's top 1080×840) is moved to the middle of the frame (y 540-1380) on the live's Klein
with its lattice: titles and the gags' pictures above it, the captions below (legenda_y 1475), no filler.

- **Hook** (0-3): four flashes of what's coming, cut on booms under a riser: John's power-up bursting, the mime's
  scream, the narrator's stadium, the fan in the stand; "EU PROGRAMEI ISSO PRA MINHA LIVE".
- **1 · John Rocket League** (4-10): the Grinch says "eu fiz um filtro de Sigma gigante… é o meu alter ego" and on
  "John" a white-purple flash turns him into John (punch-in, the name slammed above); "se liga no músculo do pai":
  a punch-in on the chest with glints; "aqui, ó… eu sou o champion": a push into the Champion emblem in his hand, the
  emblem in the title shattering into "DIAMANTE 3 NA VIDA REAL"; "tá doido, tá louco": a photo shoot (five
  polaroids of his poses, shutter flashes); "olha agora": the power-up on the whole block with kicks on its beats
  and "MODO JOHN ATIVADO"; "meu Deus"; and the payoff: his girlfriend's message ("quando é que você vai malhar pra
  ficar assim?"), "MALHAR? NÃO", "FICAR ASSIM? SIM", "O SHAPE VEM DO CÓDIGO".
- **2 · O Mímico** (11-14): the silent film on the whole frame (black, grain, flicker, scratches, sprocket holes
  running), intertitles above, a saloon rag and a projector over his muted mic; a record scratch back to colour for
  "esse é pra quando eu quiser xingar"; duoiinggoo's chat message.
- **3 · O Narrador** (15-16): the stadium appears with a roar, AO VIVO and a scorebug on the block; "Olá, amigos da
  Rede Globo" with a chyron and a two-bell chime.
- **4 · A arquibancada** (17-19): duoiinggoo's "quero ver na arquibancada", the live's stand pushed into on "ah lá";
  his "meu Deus"; the stand again with APROVADO and confetti. Only the live's own footage of that fan, no stills,
  renders or montages of it: its look is a lookalike of a brand's mascot (12-05).
"""
import hashlib
import importlib.util
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_tec", "2026-12-03-comum.py")
F = _load("final_1124_tec", "2026-11-24-final.py")  # roar()
P, S = C.P, C.S
SR = 48000

LIVE = ("Lives", "2026-12-04", "13-00-16 Live.mp4")
(H0, H1, H2, H3, J1, J2, J3, J4A, J4B, J6, J7, M1, M2, M3, M4, N1, N2, D1, D2, D3) = range(20)
HOOK = (H0, H1, H2, H3)
JOHN = (J1, J2, J3, J4A, J4B, J6, J7)
MIMO = (M1, M2, M3, M4)
NARR = (N1, N2)
ARQ = (D1, D2, D3)

TOP = 540  # the camera's block: y 540-1380
BW, BH = 1080, 840
HEAD_Y = 290  # the titles above it
ROXO = (168, 80, 255)
VERDE = (88, 204, 2)
SERIF = Path("/mnt/c/Windows/Fonts/georgiai.ttf")

# John
VIRA = 4472.40  # the Grinch gone at 4472.17, John's body fading in from 4472.43: the flash covers it
MUSCULO = 4479.25
AQUI = 4491.55
EMBLEMA = (452, 170)  # the Champion emblem in his raised hand, in the block (4491.6-4496.5)
CHAMPION_T, QUEBRA = 4495.0, 4495.45
FOTOS = 4497.78  # "Tá doido": the photo shoot, one every 0.52 s
VISITA_DE, VISITA_ATE = 4501.85, 4507.68
BATIDAS = [4501.9, 4504.4, 4506.0, 4507.05]  # on, lasers, the burst, the lightning
CAM_VISITA = [(4501.85, 1000, 520, 540, 420, 1389), (4507.68, 1000, 520, 540, 420, 1240)]
NAMORADA, MENSAGEM = 4536.23, 4537.17
NAO, SIM, SHAPE = 4540.10, 4541.40, 4544.40
# the mime
FILME_DE = 6640.0
XINGAR, BARULHO = 6685.46, 6691.34
# the narrator
NARRADOR_T, OLA, GLOBO = 6702.75, 6722.59, 6724.30
# the stand: the fan (duoiinggoo) in the live's stand at x 1310, head y ~950
ARQ_DE, ARQ_ATE = 9324.66, 9340.40
CAM_ARQ = [(9324.66, 1130, 930, 540, 600, 1000), (9325.95, 1130, 930, 540, 600, 1000),
           (9326.65, 1310, 945, 540, 470, 400), (9340.40, 1310, 945, 540, 470, 380)]
AH_LA, FOTO_ARQ = 9326.0, 9326.95
OLHA_ELE, CARA, MUITO_BOM = 9333.80, 9336.90, 9339.30


def T(live, k):
    return S["ctx"].clock.out(live, k)


def stretch(o):
    ck = S["ctx"].clock
    for k in range(len(ck.spans)):
        if ck.starts[k] <= o < ck.starts[k + 1]:
            return k
    return len(ck.spans) - 1


def live_at(o, k):
    ck = S["ctx"].clock
    return ck.spans[k][0] + o - ck.starts[k]


def _win(path):
    return subprocess.run(["wslpath", "-w", str(path)], capture_output=True, text=True).stdout.strip()


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


# ---------------------------------------------------------------------------------------------------- the live, re-framed


def _key_at(keys, t):
    if t <= keys[0][0]:
        return keys[0][1:]
    for ka, kb in zip(keys, keys[1:]):
        if ka[0] <= t <= kb[0]:
            u = ease((t - ka[0]) / (kb[0] - ka[0]))
            return tuple(x + (y - x) * u for x, y in zip(ka[1:], kb[1:]))
    return keys[-1][1:]


def live_clip(nome, a, b, keys, size):
    """The live's picture from live second a to b at 60 fps through a camera of our own (keyframes: anchor x, y in
    the live → out x, y, at a window w live pixels wide), cached in the reel's Partes folder by its recipe."""
    ctx = S["ctx"]
    recipe = repr((nome, a, b, keys, size, 3)).encode()
    out = ctx.partes / f"{nome}-{hashlib.sha1(recipe).hexdigest()[:8]}.mp4"
    if out.exists():
        return out
    out.parent.mkdir(parents=True, exist_ok=True)
    W_, H_ = size
    dec = subprocess.Popen(["ffmpeg.exe", "-nostdin", "-v", "error", "-hwaccel", "cuda", "-ss", f"{a:.3f}", "-t",
                            f"{b - a + 0.2:.3f}", "-i", _win(ctx.VIDEOS.joinpath(*LIVE)), "-r", "60", "-f",
                            "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    tmp = out.with_suffix(".tmp.mp4")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W_}x{H_}",
                            "-r", "60", "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-pix_fmt",
                            "yuv420p", str(tmp)], stdin=subprocess.PIPE)
    n, size_b, last = int(round((b - a) * 60)) + 2, 1920 * 1080 * 3, None
    bg = tuple(int(c) for c in ctx.cores["klein_escuro"])
    for i in range(n):
        raw = dec.stdout.read(size_b)
        if len(raw) == size_b:
            last = np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3)
        ax, ay, px, py, w = _key_at(keys, a + i / 60)
        s = W_ / w
        m = np.float32([[s, 0, px - ax * s], [0, s, py - ay * s]])
        enc.stdin.write(cv2.warpAffine(last, m, (W_, H_), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT,
                                       borderValue=bg).tobytes())
    enc.stdin.close()
    enc.wait()
    dec.kill()
    tmp.rename(out)
    return out


class Reader:
    """A clip's frames by index (reopened with a seek when asked to go back or far ahead)."""

    def __init__(self, path, size):
        self.path, self.size, self.proc, self.k, self.last = path, size, None, None, None

    def frame(self, k):
        w, h = self.size
        if self.proc is None or k < self.k - 1 or k > self.k + 30:
            if self.proc:
                self.proc.kill()
            self.proc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{max(0, k) / 60:.4f}", "-i",
                                          str(self.path), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                                         stdout=subprocess.PIPE)
            self.k = max(0, k)
        while self.k <= k:
            raw = self.proc.stdout.read(w * h * 3)
            if len(raw) < w * h * 3:
                break
            self.last = np.frombuffer(raw, np.uint8).reshape(h, w, 3).copy()
            self.k += 1
        return self.last


def short_frame(o):
    """Destaque's own picture (limpo.mp4, before any effect) at short second o: 1080×1920."""
    ctx = S["ctx"]
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{o:.3f}", "-i", str(ctx.work / "limpo.mp4"),
                          "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(ctx.H, ctx.W, 3).copy()


# ---------------------------------------------------------------------------------------------------- pictures


def rgba(path, height):
    im = Image.open(path).convert("RGBA")
    im = im.resize((int(im.width * height / im.height), height), Image.LANCZOS)
    return np.array(im)


def glow(spr, color, radius=28, gain=1.6):
    pad = radius * 2
    h, w = spr.shape[:2]
    out = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.float32)
    a = np.zeros((h + 2 * pad, w + 2 * pad), np.float32)
    a[pad:pad + h, pad:pad + w] = spr[..., 3] / 255
    a = np.clip(cv2.GaussianBlur(a, (0, 0), radius) * gain, 0, 1)
    out[..., :3] = color
    out[..., 3] = a * 255
    s = spr.astype(np.float32)
    k = s[..., 3:4] / 255
    reg = out[pad:pad + h, pad:pad + w]
    reg[..., :3] = reg[..., :3] * (1 - k) + s[..., :3] * k
    reg[..., 3] = np.maximum(reg[..., 3], s[..., 3])
    return out.astype(np.uint8)


def shards(spr, n=14, seed=3):
    """The sprite cut in n wedges from its centre: (piece sprite, its offset from the centre, its flight)."""
    h, w = spr.shape[:2]
    rng = np.random.default_rng(seed)
    cuts = np.sort(rng.uniform(0, 2 * np.pi, n))
    out = []
    for i in range(n):
        a0, a1 = cuts[i], cuts[(i + 1) % n] + (2 * np.pi if i == n - 1 else 0)
        mask = np.zeros((h, w), np.uint8)
        r = max(w, h)
        pts = [(w / 2, h / 2)] + [(w / 2 + r * math.cos(a), h / 2 + r * math.sin(a))
                                  for a in np.linspace(a0, a1, 6)]
        cv2.fillPoly(mask, [np.array(pts, np.int32)], 255)
        piece = spr.copy()
        piece[..., 3] = (piece[..., 3].astype(np.uint16) * mask // 255).astype(np.uint8)
        ys, xs = np.nonzero(piece[..., 3] > 8)
        if len(xs) == 0:
            continue
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        mid = (a0 + a1) / 2
        out.append((piece[y0:y1, x0:x1], ((x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2),
                    (math.cos(mid) * rng.uniform(500, 1000), math.sin(mid) * rng.uniform(500, 1000) - 300,
                     rng.uniform(-400, 400))))
    return out


def sparkle(size=90, color=(255, 255, 255)):
    """A four-pointed glint with a soft halo."""
    im = np.zeros((size, size, 4), np.float32)
    c = size / 2
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) - c
    star = np.maximum(np.exp(-np.abs(x) / (size * 0.03)) * np.exp(-np.abs(y) / (size * 0.22)),
                      np.exp(-np.abs(y) / (size * 0.03)) * np.exp(-np.abs(x) / (size * 0.22)))
    halo = np.exp(-(x ** 2 + y ** 2) / (2 * (size * 0.12) ** 2)) * 0.7
    a = np.clip(star + halo, 0, 1)
    im[..., :3] = color
    im[..., 3] = a * 255
    return im.astype(np.uint8)


def polaroid(photo, caption, w=420):
    """A photo on a polaroid: white, a wider bottom with a caption in a marker hand, a soft shadow."""
    ctx = S["ctx"]
    ph = cv2.resize(photo, (w, w), interpolation=cv2.INTER_AREA)
    pad, foot = 22, 96
    im = Image.new("RGBA", (w + 2 * pad, w + pad + foot), (250, 248, 242, 255))
    im.paste(Image.fromarray(ph), (pad, pad))
    d = ImageDraw.Draw(im)
    d.text(((w + 2 * pad) / 2, w + pad + foot / 2), caption, font=ctx.grotesk(44), fill=ctx.cores["klein"],
           anchor="mm")
    return np.array(P.shadowed(im))


def square(img, cx, cy, side):
    h, w = img.shape[:2]
    x0 = int(min(max(cx - side / 2, 0), w - side))
    y0 = int(min(max(cy - side / 2, 0), h - side))
    return img[y0:y0 + side, x0:x0 + side]


def bubble(name, text, w=900):
    """A phone's message notification: Branco card, the sender in Klein with a little heart, the message."""
    ctx = S["ctx"]
    small, body = ctx.grotesk(38), ctx.grotesk(52)
    words, lines, line = text.split(), [], ""
    for x in words:
        if line and P.text_w(body, line + " " + x) > w - 110:
            lines.append(line)
            line = x
        else:
            line = (line + " " + x).strip()
    lines.append(line)
    h = 110 + 66 * len(lines) + 30
    im, d = P.pil_rgba(w, h)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 40, fill=ctx.cores["branco"] + (255,))
    d.rounded_rectangle((40, 32, 100, 92), 16, fill=ctx.cores["klein"] + (255,))
    hx, hy = 70, 64  # a heart: two circles and a triangle
    d.ellipse((hx - 18, hy - 16, hx, hy + 2), fill=(255, 80, 120, 255))
    d.ellipse((hx, hy - 16, hx + 18, hy + 2), fill=(255, 80, 120, 255))
    d.polygon([(hx - 18, hy - 5), (hx + 18, hy - 5), (hx, hy + 18)], fill=(255, 80, 120, 255))
    d.text((124, 46), name, font=small, fill=ctx.cores["klein"])
    d.text((w - 44, 46), "agora", font=ctx.grotesk(32), fill=(120, 130, 160), anchor="ra")
    for i, x in enumerate(lines):
        d.text((44, 112 + i * 66), x, font=body, fill=ctx.cores["noite"])
    return np.array(P.shadowed(im))


def intertitle(lines, big=None, w=900, h=360):
    """A silent film's intertitle: black, a double frame with corner dots, Georgia italic."""
    im = Image.new("RGBA", (w, h), (8, 8, 8, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((14, 14, w - 15, h - 15), outline=(235, 230, 220, 255), width=3)
    d.rectangle((26, 26, w - 27, h - 27), outline=(235, 230, 220, 255), width=1)
    for cx, cy in ((26, 26), (w - 27, 26), (26, h - 27), (w - 27, h - 27)):
        d.ellipse((cx - 7, cy - 7, cx + 7, cy + 7), fill=(235, 230, 220, 255))
    y = h / 2
    if big:
        d.text((w / 2, y - 30), big, font=ImageFont.truetype(str(SERIF), 128), fill=(245, 240, 230, 255),
               anchor="mm")
        y += 85
    f = ImageFont.truetype(str(SERIF), 62 if not big else 44)
    step = 74
    y0 = y - step * (len(lines) - 1) / 2
    for i, s in enumerate(lines):
        d.text((w / 2, y0 + i * step), s, font=f, fill=(235, 230, 220, 255), anchor="mm")
    return np.array(im)


def ao_vivo():
    ctx = S["ctx"]
    im, d = P.pil_rgba(250, 70)
    ctx.plate(d, 0, 0, 250, 70, (214, 32, 40, 255), cut=16)
    d.ellipse((22, 23, 46, 47), fill=(255, 255, 255, 255))
    d.text((60, 35), "AO VIVO", font=ctx.grotesk(40), fill=(255, 255, 255), anchor="lm")
    return np.array(im)


def scorebug(clock_s):
    """A broadcast's scorebug: LIVE 0 × 0 CHAT and a running clock."""
    ctx = S["ctx"]
    im, d = P.pil_rgba(520, 76)
    ctx.plate(d, 0, 0, 520, 76, ctx.cores["noite"] + (235,), cut=18)
    d.rectangle((150, 0, 290, 76), fill=ctx.cores["branco"] + (255,))
    f = ctx.grotesk(40)
    d.text((76, 38), "LIVE", font=f, fill=ctx.cores["branco"], anchor="mm")
    d.text((220, 38), "0 × 0", font=f, fill=ctx.cores["klein"], anchor="mm")
    d.text((360, 38), "CHAT", font=f, fill=ctx.cores["branco"], anchor="mm")
    m, s = divmod(int(clock_s), 60)
    d.text((470, 38), f"{m:02d}:{s:02d}", font=ctx.grotesk(32), fill=ctx.cores["klein_claro"], anchor="mm")
    return np.array(im)


def chyron():
    ctx = S["ctx"]
    w = 760
    im, d = P.pil_rgba(w, 170)
    ctx.plate(d, 0, 0, w, 96, ctx.cores["branco"] + (255,))
    d.text((40, 48), "LUAN MARTINS", font=ctx.grotesk(58), fill=ctx.cores["klein"], anchor="lm")
    ctx.plate(d, 0, 100, 560, 62, ctx.cores["klein"] + (255,))
    d.text((40, 131), "NARRAÇÃO · AO VIVO", font=ctx.grotesk(38), fill=ctx.cores["branco"], anchor="lm")
    return np.array(P.shadowed(im))


def background(ctx):
    """The live's Klein, brighter in the middle, with its faint diagonal lattice: 1080×1920."""
    H, W = ctx.H, ctx.W
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    g = np.clip(1 - np.sqrt(((x - W / 2) / W) ** 2 + ((y - H / 2) / H * 0.9) ** 2) * 1.6, 0, 1)[..., None]
    dark, klein = np.array(ctx.cores["klein_escuro"], np.float32), np.array(ctx.cores["klein"], np.float32)
    img = dark * (1 - g) + klein * g
    k = np.mgrid[0:H, 0:W]
    lattice = (((k[0] + k[1]) % 44 < 2) | ((k[0] - k[1]) % 44 < 2))[..., None]
    img = np.where(lattice, img * 0.9 + 255 * 0.08, img)
    # the block's shadow
    sh = np.zeros((H, W), np.float32)
    sh[TOP + 14:TOP + BH + 22, 10:W - 10] = 1
    sh = cv2.GaussianBlur(sh, (0, 0), 18)[..., None]
    img = img * (1 - 0.55 * sh)
    return img.astype(np.uint8)


# ---------------------------------------------------------------------------------------------------- the film


def film(img, o, strength=1.0):
    """An old film over img (in place): a warm grey, flicker, grain, a vignette, scratches, dust, a little jitter."""
    h, w = img.shape[:2]
    rng = np.random.default_rng(int(o * 60) + 7)
    g = img.astype(np.float32)
    grey = g.mean(axis=2, keepdims=True)
    g = g * (1 - 0.85 * strength) + grey * np.array((1.06, 1.0, 0.86), np.float32) * 0.85 * strength
    g *= 0.9 + 0.1 * rng.random()
    g += rng.normal(0, 13 * strength, (h // 3 + 1, w // 3 + 1, 1)).repeat(3, 0).repeat(3, 1)[:h, :w]
    y, x = np.mgrid[0:h:8, 0:w:8].astype(np.float32)
    vig = np.clip(1.3 - np.hypot((x - w / 2) / w, (y - h / 2) / h) * 1.5, 0.3, 1)
    g *= cv2.resize(vig, (w, h))[..., None]
    for _ in range(rng.integers(1, 4)):
        sx = int(rng.uniform(0, w))
        cv2.line(g, (sx, 0), (sx + int(rng.normal(0, 6)), h), (230, 225, 210) if rng.random() < 0.6 else (30, 30, 30),
                 1, cv2.LINE_AA)
    for _ in range(rng.integers(0, 6)):
        cv2.circle(g, (int(rng.uniform(0, w)), int(rng.uniform(0, h))), int(rng.uniform(1, 4)), (20, 20, 20), -1)
    out = np.clip(g, 0, 255).astype(np.uint8)
    dy = int(rng.integers(-3, 4))
    if dy:
        out = np.roll(out, dy, axis=0)
    img[:] = out


def sprockets(f, o):
    """The film strip's edges: black bands with rounded holes, running down."""
    h = f.shape[0]
    f[:, :46] = (10, 10, 10)
    f[:, -46:] = (10, 10, 10)
    off = int(o * 240) % 70
    for y in range(-70 + off, h, 70):
        for x0 in (12, f.shape[1] - 34):
            cv2.rectangle(f, (x0, y), (x0 + 22, y + 34), (215, 210, 198), -1, cv2.LINE_AA)


def rag(d):
    """A saloon piano's little rag for d seconds through an old recording's band, with crackle."""
    beat = 60 / 150
    out = np.zeros(int((d + 1.5) * SR), np.float32)

    def note(midi, at, dur, vel):
        f0 = 440 * 2 ** ((midi - 69) / 12)
        t = np.arange(int((dur + 0.6) * SR)) / SR
        x = np.zeros_like(t)
        for det in (-0.0018, 0.0021):
            for k in range(1, 8):
                x += np.sin(2 * np.pi * f0 * (1 + det) * k * t) / k ** 1.3 * np.exp(-t * (1.6 + 0.9 * k))
        x *= np.minimum(1, t / 0.003) * np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.08))
        P.place_in(out, (vel * x).astype(np.float32), at)

    chords = {"C": (48, (60, 64, 67)), "G": (43, (59, 62, 65, 67)), "F": (41, (60, 65, 69))}
    prog = ["C", "C", "G", "C", "F", "C", "G", "C"]
    melody = [[76, 79, 81, 79, 76, 72, 74, 76], [79, 81, 79, 76, 72, 74, 72, None],
              [71, 74, 77, 74, 71, 67, 69, 71], [72, 76, 79, 76, 84, None, 79, None],
              [77, 81, 84, 81, 77, 76, 74, 72], [76, 79, 76, 72, 74, 76, 79, 81],
              [83, 81, 79, 77, 76, 74, 71, 74], [72, 79, 76, 72, 60, None, None, None]]
    bar, at = 0, 0.0
    while at < d:
        bass, chord = chords[prog[bar % 8]]
        for b in range(4):
            if b % 2 == 0:
                note(bass - (0 if b == 0 else 5 if prog[bar % 8] != "G" else -2), at + b * beat, beat * 0.8, 0.55)
            else:
                for c in chord:
                    note(c, at + b * beat, beat * 0.5, 0.18)
        for i, m in enumerate(melody[bar % 8]):
            if m:
                note(m, at + i * beat / 2 + (0.06 * beat if i % 2 else 0), beat / 2 * 0.9, 0.42)
        at += 4 * beat
        bar += 1
    out = P.band(out[:int(d * SR)], 250, 3800)
    rng = np.random.default_rng(12)
    crackle = np.zeros_like(out)
    idx = rng.integers(0, len(out), int(d * 25))
    crackle[idx] = rng.uniform(-1, 1, len(idx))
    out = P.peak1(out) + 0.08 * P.band(crackle, 1500, 7000) + 0.01 * rng.standard_normal(len(out)).astype(np.float32)
    k = np.arange(len(out)) / SR
    return P.peak1(out * np.minimum(1, k / 0.15) * np.minimum(1, (d - k) / 0.2))


def projector(d):
    out = np.zeros(int(d * SR), np.float32)
    rng = np.random.default_rng(18)
    t = np.arange(int(0.012 * SR)) / SR
    click = P.band(rng.standard_normal(len(t)).astype(np.float32), 1200, 6000) * np.exp(-t / 0.003)
    for at in np.arange(0, d - 0.02, 1 / 18):
        P.place_in(out, click * rng.uniform(0.6, 1), at)
    k = np.arange(len(out)) / SR
    hum = 0.15 * np.sin(2 * np.pi * 100 * k) + 0.06 * np.sin(2 * np.pi * 200 * k)
    return P.peak1((out + hum) * np.minimum(1, k / 0.1) * np.minimum(1, (d - k) / 0.2))


def plim():
    out = np.zeros(int(1.4 * SR), np.float32)
    for at in (0.0, 0.2):
        t = np.arange(int(1.1 * SR)) / SR
        x = sum(a * np.sin(2 * np.pi * 1975.5 * r * t) * np.exp(-t / dd) for r, a, dd in
                ((1, 1.0, 0.5), (2.76, 0.25, 0.12), (5.4, 0.1, 0.05)))
        P.place_in(out, (x * np.minimum(1, t / 0.002)).astype(np.float32), at)
    return P.peak1(out)


def shutter(seed=0):
    """A camera's shutter: a sharp click, the mirror's clack 60 ms later, a little wind."""
    rng = np.random.default_rng(40 + seed)
    out = np.zeros(int(0.35 * SR), np.float32)
    for at, d, lo, hi, g in ((0.0, 0.006, 2500, 9000, 1.0), (0.06, 0.012, 900, 5000, 0.8),
                             (0.062, 0.03, 120, 600, 0.6)):
        t = np.arange(int(0.1 * SR)) / SR
        x = P.band(rng.standard_normal(len(t)).astype(np.float32), lo, hi) * np.exp(-t / d) * g
        P.place_in(out, x.astype(np.float32), at)
    return P.peak1(out)


def notification():
    """A phone's message tone: two quick soft notes, up a fifth."""
    out = np.zeros(int(0.6 * SR), np.float32)
    for at, f0 in ((0.0, 1046.5), (0.11, 1568.0)):
        t = np.arange(int(0.4 * SR)) / SR
        x = (np.sin(2 * np.pi * f0 * t) + 0.3 * np.sin(4 * np.pi * f0 * t)) * np.minimum(1, t / 0.004) * \
            np.exp(-t / 0.09)
        P.place_in(out, x.astype(np.float32), at)
    return P.peak1(out)


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    C.setup(ctx)
    S["bg"] = background(ctx)
    S["visita"] = Reader(live_clip("visita", VISITA_DE, VISITA_ATE, CAM_VISITA, (BW, BH)), (BW, BH))
    S["arq"] = Reader(live_clip("arquibancada", ARQ_DE, ARQ_ATE, CAM_ARQ, (BW, BH)), (BW, BH))
    ranks = ctx.ROOT / "brand" / "youtube" / "thumbnails" / "ranks"
    S["champion"] = glow(rgba(ranks / "champion.png", 300), ROXO, 30)
    S["cacos"] = shards(S["champion"])
    S["diamante"] = glow(rgba(ranks / "diamond-3.png", 150), (120, 200, 255), 18)
    S["vida_real"] = P.stamp_sprite(["DIAMANTE 3", "NA VIDA REAL"], color=(214, 32, 40), size=92, angle=-6)
    S["hook"] = ctx.title_sprite(["EU PROGRAMEI ISSO", "PRA MINHA LIVE"], 100)
    S["hook_tags"] = [P.label_plate(x, 60) for x in ("JOHN ROCKET LEAGUE", "O MÍMICO", "O NARRADOR",
                                                       "A ARQUIBANCADA")]
    S["n1"] = P.label_plate("FILTRO Nº 1", 64)
    S["john"] = ctx.title_sprite(["JOHN", "ROCKET LEAGUE"], 124)
    S["modo"] = ctx.title_sprite(["MODO JOHN", "ATIVADO"], 124)
    S["sessao"] = ctx.title_sprite(["SESSÃO DE FOTOS"], 96)
    S["brilho"] = sparkle(110)
    S["brilho_roxo"] = sparkle(110, (230, 200, 255))
    S["msg"] = bubble("Namorada", "E aí, quando é que você vai malhar pra ficar assim?")
    S["nao"] = P.stamp_sprite(["MALHAR?", "NÃO"], color=(214, 32, 40), size=96, angle=-8)
    S["sim"] = P.stamp_sprite(["FICAR ASSIM?", "SIM"], color=VERDE, size=96, angle=6)
    S["shape"] = P.label_plate("O SHAPE VEM|DO CÓDIGO", 74)
    S["mimo"] = P.label_plate("O MÍMICO", 84)
    S["inter"] = {M1: intertitle(["Filtro nº 2:", "o microfone desligado."]),
                  M2: intertitle(["Preso numa caixa", "invisível."]),
                  M3: intertitle(["(xingando à vontade)"], big="#@$%&!!"),
                  H1: intertitle(["(sem som)"])}
    S["card_som"] = C.chat_card("duoiinggoo", "já ia avisar que tava sem som mas percebi que era de propóstio")
    S["n3"] = P.label_plate("FILTRO Nº 3", 64)
    S["narrador"] = ctx.title_sprite(["O NARRADOR"], 124)
    S["aovivo"] = ao_vivo()
    S["chyron"] = chyron()
    S["card_arq"] = C.chat_card("duoiinggoo", "quero ver na arquibancada")
    S["arq_t"] = ctx.title_sprite(["A ARQUIBANCADA"], 110)
    S["aprovado"] = P.stamp_sprite(["APROVADO"], color=VERDE, size=110, angle=-8)
    rng = np.random.default_rng(1204)
    S["confete"] = P.confetti_plan(rng, 140, T(CARA, D3), -40, ctx.W + 40, -20)
    # the photo shoots, from destaque's own picture (the camera's half of limpo.mp4)
    poses = [(4472.85, J2, "O SHAPE"), (4479.6, J3, "O MÚSCULO"), (4492.6, J4A, "O PODER"),
             (4495.1, J4A, "O CHAMPION"), (4541.5, J7, "O SORRISO")]
    S["poses"] = []
    for t, k, cap in poses:
        cam = short_frame(T(t, k))[:BH]
        S["poses"].append(polaroid(square(cam, BW / 2, 400, 700), cap))


# ---------------------------------------------------------------------------------------------------- per frame


def punch(img, z, cx, cy, dx=0.0, dy=0.0):
    if abs(z - 1) < 1e-3 and not dx and not dy:
        return img
    m = np.float32([[z, 0, (1 - z) * cx + dx], [0, z, (1 - z) * cy + dy]])
    return cv2.warpAffine(img, m, (img.shape[1], img.shape[0]), flags=cv2.INTER_LINEAR,
                          borderMode=cv2.BORDER_REFLECT101)


def kick(o, t0, tau=0.18):
    return math.exp(-(o - t0) / tau) if o >= t0 else 0.0


def tint(img, color, a):
    if a > 0.004:
        img[:] = (img.astype(np.float32) * (1 - a) + np.array(color, np.float32) * a).astype(np.uint8)


def block_of(f, o, k, t):
    """The block's picture for stretch k at live second t: the camera, or the live re-framed (the power-up, the
    stand), with the stretch's punches."""
    cam = f[:BH].copy()
    rng = np.random.default_rng(int(o * 60))
    if (k == H0 or k == J4B) and VISITA_DE <= t < VISITA_ATE:
        # the clip's first frames still show the game scene (the live goes full screen a few frames late)
        cam = S["visita"].frame(max(6, int(round((t - VISITA_DE) * 60))))
        kk = max((kick(t, b, 0.2) for b in BATIDAS), default=0)
        cam = punch(cam, 1 + 0.08 * kk, BW / 2, BH / 2, *rng.normal(0, 12 * kk, 2))
        tint(cam, ROXO, 0.35 * kk)
        return cam
    if k in (H3, D2) or (k == D3 and OLHA_ELE <= t < MUITO_BOM):
        return S["arq"].frame(int(round((t - ARQ_DE) * 60))).copy()
    # John's punches
    if k == J1:  # a slow push on the Grinch
        cam = punch(cam, 1 + 0.06 * ease((t - 4465.62) / 2.0), BW / 2, 380)
    elif k == J2:
        z = 1.08 + 0.04 * ease((t - 4469.12) / 3.0)
        kk = kick(t, VIRA, 0.3)
        cam = punch(cam, z + 0.25 * kk, BW / 2, 400, *rng.normal(0, 14 * kick(t, VIRA, 0.15), 2))
    elif k == J3:
        z = 1.0 + (0.35 * min(1, (t - MUSCULO) / 0.08) * (1 - 0.3 * ease((t - MUSCULO - 0.3) / 1.2))
                   if t >= MUSCULO else 0)
        cam = punch(cam, 0.04 + z, BW / 2, 700)
    elif k == J4A:
        z = 1 + 0.3 * ease((t - AQUI) / 3.2)
        if t >= CHAMPION_T:
            z = 1.3 + 0.45 * min(1, (t - CHAMPION_T) / 0.07)
        if t >= QUEBRA:
            z = 1.75 - 0.6 * ease((t - QUEBRA) / 0.6)
        cam = punch(cam, z, *EMBLEMA, *rng.normal(0, 16 * kick(t, QUEBRA, 0.15), 2))
    elif k == J4B:  # "tá doido, tá louco": the photo shoot over the camera, "olha agora": a push in
        z = 1.0 + 0.12 * ease((t - 4500.7) / 1.2)
        cam = punch(cam, z, BW / 2, 380)
    elif k == J6:
        cam = punch(cam, 1.18, BW / 2, 360)
    elif k == J7:
        z = 1.0 + 0.1 * ease((t - SHAPE) / 0.8) + 0.12 * kick(t, NAO, 0.25) + 0.12 * kick(t, SIM, 0.25)
        cam = punch(cam, z, BW / 2, 520 if t >= SHAPE else 400)
    elif k == M3 or k == H1:
        cam = punch(cam, 1.05, BW / 2, BH / 2, *rng.normal(0, 7, 2))
    elif k == N1 and t >= NARRADOR_T:
        cam = punch(cam, 1 + 0.15 * kick(t, NARRADOR_T, 0.35), BW / 2, 380)
    elif k == D3:
        cam = punch(cam, 1.1 if t < 9331.9 else 1.22, BW / 2, 380)
    return cam


def filmed(k, t):
    return k in (M2, M3) or (k == M1 and t >= FILME_DE - 0.02)


def antes(f, o, ctx):
    k = stretch(o)
    t = live_at(o, k)
    cam = block_of(f, o, k, t)
    if filmed(k, t):
        out = np.full_like(f, 10)
    else:
        out = S["bg"].copy()
    out[TOP:TOP + BH] = cam
    if not filmed(k, t):
        cv2.rectangle(out, (0, TOP), (BW - 1, TOP + BH - 1), ctx.cores["branco"], 3)
    return out


def flash_all(f, a, color=(255, 255, 255)):
    tint(f, color, min(1.0, a))


def header_out(f, spr, o, t0, y=HEAD_Y, size=1.0):
    """A title slammed in at t0 above the block."""
    x = o - t0
    if x < 0:
        return
    sc = size * (1.45 - 0.45 * P.ease_out(min(1, x / 0.14)))
    P.blit(f, spr, BW / 2, y, sc, min(1, x / 0.06))


def depois(f, o, ctx):
    k = stretch(o)
    t = live_at(o, k)
    ck = ctx.clock
    s0 = ck.starts[k]
    W = ctx.W
    # ------------------------------------------------------------------ hook
    if k in HOOK:
        P.blit(f, S["hook"], W / 2, HEAD_Y, 1.25 - 0.25 * P.ease_out(min(1, o / 0.16)), min(1, o / 0.05 + 0.4))
        i = HOOK.index(k)
        x = o - s0
        P.blit(f, S["hook_tags"][i], W / 2, 1490 - 18 * (1 - P.ease_out(min(1, x / 0.12))), 1.0, min(1, x / 0.06))
        flash_all(f, 0.85 * kick(o, s0, 0.09))
        if k == H1:
            film(f[TOP:TOP + BH], o)
    # ------------------------------------------------------------------ John
    if k in JOHN:
        if k == J1:
            flash_all(f, 0.8 * kick(o, s0, 0.1))
        if k in (J1, J2) and t < VIRA:
            header_out(f, S["n1"], o, ck.starts[J1] + 0.05)
        elif k in (J2, J3, J4B, J6, J7) and not (k == J4B and (t >= 4504.4 or t < 4500.6)) \
                and not (k == J7 and t >= MENSAGEM):
            header_out(f, S["john"], o, T(VIRA, J2) if k == J2 else s0 - 1)
        if k == J2:
            a = kick(t, VIRA - 0.06, 0.28) if t >= VIRA - 0.06 else 0
            flash_all(f, 0.95 * a, (255, 255, 255) if t < VIRA + 0.08 else ROXO)
        if k == J3 and t >= MUSCULO:  # glints on the chest and the arms
            for i, (gx, gy, d) in enumerate(((330, TOP + 640, 0.0), (760, TOP + 600, 0.12), (540, TOP + 720, 0.25),
                                             (180, TOP + 760, 0.4), (900, TOP + 770, 0.5))):
                x = t - MUSCULO - d
                if 0 <= x < 0.7:
                    P.blit(f, S["brilho"], gx, gy, 0.4 + 1.0 * math.sin(math.pi * x / 0.7), 1.0, x * 120)
        if k == J4A:
            if CHAMPION_T <= t < QUEBRA:  # the emblem big over the title
                x = t - CHAMPION_T
                P.blit(f, S["champion"], W / 2, HEAD_Y - 10, 0.5 + 0.55 * P.back(min(1, x / 0.22)), min(1, x / 0.06))
                flash_all(f, 0.4 * kick(t, CHAMPION_T, 0.12), ROXO)
            elif t >= QUEBRA:
                x = t - QUEBRA
                for spr, (ox, oy), (vx, vy, vr) in S["cacos"]:
                    px = W / 2 + ox * 1.05 + vx * x
                    py = HEAD_Y - 10 + oy * 1.05 + vy * x + 0.5 * 2600 * x * x
                    if py < ctx.H + 200:
                        P.blit(f, spr, px, py, 1.05, max(0, 1 - x / 0.9), vr * x)
                flash_all(f, 0.8 * kick(t, QUEBRA, 0.1))
                if x >= 0.16:
                    y = x - 0.16
                    P.blit(f, S["diamante"], W / 2 - 300, HEAD_Y - 10, 0.9 + 0.1 * P.back(min(1, y / 0.2)),
                           min(1, y / 0.08), -8)
                P.stamp_in(f, S["vida_real"], W / 2 + 110, HEAD_Y - 10, t, QUEBRA + 0.16, 0.92)
            elif t < CHAMPION_T:
                header_out(f, S["john"], o, s0 - 1)
        if k == J4B and t < 4500.6:  # the photo shoot
            header_out(f, S["sessao"], o, s0 + 0.02, HEAD_Y - 120, 0.9)
            spots = [(300, TOP + 330, -9), (780, TOP + 300, 7), (330, TOP + 620, 6), (760, TOP + 640, -7),
                     (540, TOP + 450, -2)]
            for i, (spr, (px, py, ang)) in enumerate(zip(S["poses"], spots)):
                t0 = FOTOS + 0.5 * i
                x = t - t0
                if x < 0:
                    continue
                out = max(0.0, (t - 4500.25) / 0.3)
                sc = (0.85 + 0.15 * P.ease_out(min(1, x / 0.15))) * (1 - 0.3 * out)
                P.blit(f, spr, px, py - 1400 * out * out, sc, min(1, x / 0.05), ang + 25 * (1 - P.ease_out(min(1, x / 0.2))))
                if x < 0.12:
                    flash_all(f, 0.6 * (1 - x / 0.12))
        if k == J4B and t >= VISITA_DE - 0.15:
            flash_all(f, 0.5 * kick(t, BATIDAS[2], 0.15) + 0.4 * kick(t, BATIDAS[0], 0.12), (235, 215, 255))
            if t >= 4504.4:
                header_out(f, S["modo"], o, T(4504.4, J4B))
        if k == J6:
            flash_all(f, 0.5 * kick(o, s0, 0.1))
        if k == J7:
            if t >= MENSAGEM and t < NAO:
                x = t - MENSAGEM
                P.blit(f, S["msg"], W / 2, HEAD_Y - 260 * (1 - P.ease_out(min(1, x / 0.25))), 1.0, min(1, x / 0.1))
            if NAO <= t < SHAPE:
                P.stamp_in(f, S["nao"], W / 2 - 160, HEAD_Y - 20, t, NAO, 0.85)
                if t >= SIM:
                    P.stamp_in(f, S["sim"], W / 2 + 170, HEAD_Y + 60, t, SIM, 0.85)
                    for i, (gx, gy) in enumerate(((300, TOP + 650), (790, TOP + 630), (540, TOP + 760))):
                        x = t - SIM - 0.15 * i
                        if 0 <= x < 0.8:
                            P.blit(f, S["brilho"], gx, gy, 0.4 + 0.9 * math.sin(math.pi * x / 0.8), 1.0, x * 100)
            if t >= SHAPE:
                x = t - SHAPE
                P.blit(f, S["shape"], W / 2, HEAD_Y + 20 * (1 - P.ease_out(min(1, x / 0.2))),
                       0.85 + 0.15 * P.back(min(1, x / 0.22)), min(1, x / 0.08))
    # ------------------------------------------------------------------ the mime
    if k in MIMO:
        if k == M1:
            flash_all(f, 0.8 * kick(o, s0, 0.1))
        if filmed(k, t):
            spr = S["inter"][k]
            P.blit(f, spr, W / 2, HEAD_Y, 1.0, 1.0)
            film(f, o)
            sprockets(f, o)
        elif k == M1:
            header_out(f, S["mimo"], o, s0 + 0.05)
        if k == M4:
            flash_all(f, 0.7 * kick(o, s0, 0.12))
            if t < BARULHO:
                header_out(f, S["mimo"], o, s0 - 1)
            else:
                C.card_in(f, S["card_som"], W / 2, HEAD_Y, o, T(BARULHO, M4), ck.starts[M4 + 1] + 1)
    # ------------------------------------------------------------------ the narrator
    if k in NARR:
        if k == N1:
            flash_all(f, 0.8 * kick(o, s0, 0.1))
        on = k == N2 or t >= NARRADOR_T
        if not on:
            header_out(f, S["n3"], o, s0 + 0.05)
        else:
            t0 = T(NARRADOR_T, N1) if k == N1 else s0 - 1
            header_out(f, S["narrador"], o, t0)
            x = o - t0
            blink = 0.65 + 0.35 * (int(x * 2) % 2 == 0)
            P.blit(f, S["aovivo"], 40 + 125, TOP + 60, 1.0, min(1, x / 0.15) * blink)
            sb = scorebug(x + 12)
            P.blit(f, sb, BW - 40 - 260, TOP + 60, 1.0, min(1, x / 0.15))
            if k == N1:
                flash_all(f, 0.7 * kick(t, NARRADOR_T, 0.14))
        if k == N2 and t >= OLA:
            x = t - OLA
            P.blit(f, S["chyron"], 40 + 380 - 80 * (1 - P.ease_out(min(1, x / 0.25))), TOP + BH - 110, 1.0,
                   min(1, x / 0.12))
    # ------------------------------------------------------------------ the stand
    if k in ARQ:
        if k == D1:
            flash_all(f, 0.8 * kick(o, s0, 0.1))
            C.card_in(f, S["card_arq"], W / 2, HEAD_Y, o, s0 + 0.05, ck.starts[D2] + 0.2)
        if k in (D2, D3):
            header_out(f, S["arq_t"], o, ck.starts[D2] + 0.15)
        if k == D2:
            flash_all(f, 0.5 * kick(t, FOTO_ARQ, 0.12))
        if k == D3:
            if t >= OLHA_ELE and t < MUITO_BOM:
                flash_all(f, 0.5 * kick(t, OLHA_ELE, 0.1))
            if t >= CARA:
                P.stamp_in(f, S["aprovado"], W / 2, TOP + 170, t, CARA + 1.1, 0.95)
                P.draw_confetti(f, o, S["confete"])
            if t >= MUITO_BOM:
                flash_all(f, 0.5 * kick(t, MUITO_BOM, 0.1))
    return f


def sons(ctx):
    ck = ctx.clock
    st = ck.starts
    out = []
    # hook: a riser under four booms
    out += [(0.0, "riser", -16)]
    for k in HOOK:
        out += [(st[k] + 0.01, "impact-boom", -11), (st[k], P.whoosh(0.25), -17)]
    out += [(st[H1] + 0.05, rag(st[H2] - st[H1]), -14)]
    # John
    out += [(st[J1], P.whoosh(0.4), -14), (T(VIRA, J2) - 0.25, P.whoosh(0.3), -15),
            (T(VIRA, J2), "impact-boom", -9), (T(VIRA, J2) + 0.05, "coro", -16)]
    out += [(T(MUSCULO, J3), "hit", -12), (T(MUSCULO, J3) + 0.05, P.ding(2637.0, 0.8), -20),
            (T(MUSCULO, J3) + 0.3, P.ding(3136.0, 0.6), -22)]
    out += [(T(CHAMPION_T, J4A), "coro", -13), (T(CHAMPION_T, J4A), "hit", -15),
            (T(QUEBRA, J4A), "glass-shatter", -9), (T(QUEBRA, J4A) + 0.16, P.buzzer(), -17)]
    for i in range(5):
        out += [(T(FOTOS + 0.5 * i, J4B), shutter(i), -10)]
    out += [(T(4500.3, J4B), P.whoosh(0.4), -16), (T(4500.7, J4B), "riser", -18)]
    out += [(T(BATIDAS[0], J4B), "impact-boom", -11), (T(BATIDAS[1], J4B), "laser", -17),
            (T(BATIDAS[2], J4B), "impact-boom", -10), (T(BATIDAS[3], J4B), "zap", -22)]
    out += [(st[J6], "hit", -16)]
    out += [(T(MENSAGEM, J7), notification(), -13), (T(NAO, J7), P.buzzer(), -15), (T(NAO, J7), "hit", -16),
            (T(SIM, J7), P.ding(1568.0), -15), (T(SIM, J7) + 0.1, P.ding(2637.0, 0.7), -21),
            (T(SHAPE, J7), "pop", -13), (T(SHAPE, J7) + 0.05, P.ding(1318.5), -17)]
    # the mime
    f0 = T(FILME_DE, M1)
    out += [(f0, rag(st[M4] - f0), -8), (f0, projector(st[M4] - f0), -22)]
    out += [(st[M1], P.whoosh(0.4), -14), (st[M4] - 0.05, P.scratch(), -11), (T(BARULHO, M4) + 0.1, P.pops(1, 0.2), -14)]
    # the narrator
    out += [(st[N1], P.whoosh(0.4), -14), (T(NARRADOR_T, N1) - 0.05, F.roar(SR, 2.4, 9), -12),
            (T(NARRADOR_T, N1), "impact-boom", -14),
            (st[N2], P.crowd(3.4, seed=10), -21), (T(GLOBO, N2), plim(), -13)]
    # the stand
    out += [(st[D1], P.whoosh(0.4), -14), (st[D1] + 0.05, P.pops(1, 0.2), -14),
            (T(AH_LA, D2), P.whoosh(0.5), -16), (T(FOTO_ARQ, D2), "hit", -15),
            (T(OLHA_ELE, D3), "hit", -16)]
    out += [(T(CARA + 1.1, D3), "impact-boom", -13),
            (T(CARA + 1.1, D3) + 0.05, P.pops(6, 0.6), -15), (T(MUITO_BOM, D3), P.ding(1568.0), -16)]
    return out
