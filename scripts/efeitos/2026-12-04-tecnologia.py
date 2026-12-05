"""Tecnologia da live (2026-12-04): the live's toys, one after the other (Luan's picks 6, 10 and 14).

- **Teaser** (stretch 0): John's power-up on the whole screen, lasers and the emblem, under the hook.
- **John Rocket League** (1-3): "Eu fiz um filtro de Sigma gigante… é o John Rocket League", the name slammed in
  purple; "se liga no músculo do pai" twice, punched in; "eu sou o champion": the Champion emblem pops and shatters
  into his real Diamond 3; then the F2 visit on the whole screen: our own camera over the live's picture (the live
  shows it full screen, the roteiro's camera box can't), purple flashes on its beats, MODO JOHN ATIVADO below.
- **O Mímico** (4-7): "eu tenho o filtro…" and the mute mime as a silent film: grain, flicker, scratches, a
  vignette, intertitles in the lower half, a saloon piano and the projector over the silence (his mic was off); a
  record scratch back to sound for "esse é pra quando eu quiser xingar"; the chat's "já ia avisar que tava sem som".
- **O narrador** (8-9): the stadium appears with a crowd, an AO VIVO bug, a chyron; "Olá, amigos da Rede Globo"
  with a two-note chime.
- **A coruja na arquibancada** (10-11): the chat's "quero ver na arquibancada", then our camera pushing into the
  live's stand onto the owl, ringed and named; APROVADO on "cara de Duolingo".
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


C = _load("comum_1203", "2026-12-03-comum.py")
P, S = C.P, C.S
SR = 48000

LIVE = ("Lives", "2026-12-04", "13-00-16 Live.mp4")
TEASER, JOHN, CHAMPION, VISITA, M1, M2, M3, M4, N1, N2, D1, D2 = range(12)
ROXO = (168, 80, 255)

# the F2 visit on the live's whole screen (frames: full screen from 4501.85 to 4507.65)
VISITA_DE, VISITA_ATE = 4501.85, 4507.68
# (live s, anchor x, anchor y, out x, out y, window width): the anchor's live point lands on the out point
CAM_VISITA = [(4501.85, 940, 560, 540, 440, 1389), (4504.2, 900, 540, 540, 430, 1330),
              (4507.68, 930, 540, 540, 430, 1240)]
BATIDAS = [4501.9, 4504.4, 4506.0, 4507.05]  # the visit's beats: on, lasers, the burst, the lightning
# the owl in the live's stand (duolinggoo's character, x 1310, head at y ~960), kept at (540, 320) of the lower half
CORUJA = (1310, 960)
CAM_CORUJA = [(9324.65, 1920), (9325.7, 1920), (9326.7, 430), (9338.4, 360)]

JOHN_NOME, MUSCULO = 4472.2, (4477.12, 4479.24)
CHAMPION_T, QUEBRA = 4494.98, 4495.95
FILME_DE = 6640.0  # the mime's title card: the silent film starts
XINGAR, BARULHO = 6685.61, 6691.34
NARRADOR_T, OLA, GLOBO = 6702.75, 6722.59, 6724.16
DUO_AH, DUO_CARA = 9326.0, 9336.86  # "Ah lá, ah lá o Duolingo", "cara de Duolingo"
SERIF = Path("/mnt/c/Windows/Fonts/georgiai.ttf")


def _win(path):
    return subprocess.run(["wslpath", "-w", str(path)], capture_output=True, text=True).stdout.strip()


def T(live, k):
    return S["ctx"].clock.out(live, k)


def live_at(o, k):
    """The live second shown at short second o, in stretch k (None outside it)."""
    ck = S["ctx"].clock
    if not ck.starts[k] <= o < ck.starts[k + 1]:
        return None
    return ck.spans[k][0] + o - ck.starts[k]


# ---------------------------------------------------------------------------------------------------- the live, re-framed


def _key_at(keys, t):
    if t <= keys[0][0]:
        return keys[0][1:]
    for ka, kb in zip(keys, keys[1:]):
        if ka[0] <= t <= kb[0]:
            u = (t - ka[0]) / (kb[0] - ka[0])
            u = u * u * (3 - 2 * u)
            return tuple(x + (y - x) * u for x, y in zip(ka[1:], kb[1:]))
    return keys[-1][1:]


def live_clip(nome, a, b, keys, size):
    """The live's picture from live second a to b at 60 fps through a camera of our own (keyframes `keys`: anchor
    x, y in the live → out x, y, at a window `w` live pixels wide), size (w, h); outside the live, dark Klein.
    Written once (named by its recipe) in the reel's Partes folder."""
    ctx = S["ctx"]
    recipe = repr((nome, a, b, keys, size, 2)).encode()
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
        if self.proc is None or k < self.k or k > self.k + 30:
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


# ---------------------------------------------------------------------------------------------------- pictures


def rgba(path, height):
    im = Image.open(path).convert("RGBA")
    im = im.resize((int(im.width * height / im.height), height), Image.LANCZOS)
    return np.array(im)


def glow(spr, color, radius=28, gain=1.6):
    """A sprite with a coloured glow round it (its alpha blurred, tinted)."""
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


def intertitle(lines, big=None, w=900, h=400):
    """A silent film's intertitle: black, a double white frame with corner ornaments, Georgia italic."""
    im = Image.new("RGBA", (w, h), (8, 8, 8, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((14, 14, w - 15, h - 15), outline=(235, 230, 220, 255), width=3)
    d.rectangle((26, 26, w - 27, h - 27), outline=(235, 230, 220, 255), width=1)
    for cx, cy in ((26, 26), (w - 27, 26), (26, h - 27), (w - 27, h - 27)):
        d.ellipse((cx - 7, cy - 7, cx + 7, cy + 7), fill=(235, 230, 220, 255))
    y = h / 2
    if big:
        fb = ImageFont.truetype(str(SERIF), 132)
        d.text((w / 2, y - 30), big, font=fb, fill=(245, 240, 230, 255), anchor="mm")
        y += 85
    f = ImageFont.truetype(str(SERIF), 60 if not big else 46)
    step = 72
    y0 = y - step * (len(lines) - 1) / 2
    for i, s in enumerate(lines):
        d.text((w / 2, y0 + i * step), s, font=f, fill=(235, 230, 220, 255), anchor="mm")
    d.line((w / 2 - 90, h - 62, w / 2 + 90, h - 62), fill=(235, 230, 220, 255), width=2)
    return np.array(im)


def ao_vivo():
    ctx = S["ctx"]
    font = ctx.grotesk(40)
    im, d = P.pil_rgba(250, 70)
    ctx.plate(d, 0, 0, 250, 70, (214, 32, 40, 255), cut=16)
    d.ellipse((22, 23, 46, 47), fill=(255, 255, 255, 255))
    d.text((60, 35), "AO VIVO", font=font, fill=(255, 255, 255), anchor="lm")
    return np.array(im)


def chyron():
    """A broadcast's lower third: the name on Branco, the role on Klein."""
    ctx = S["ctx"]
    f1, f2 = ctx.grotesk(58), ctx.grotesk(38)
    w = 820
    im, d = P.pil_rgba(w, 170)
    ctx.plate(d, 0, 0, w, 96, ctx.cores["branco"] + (255,))
    d.text((40, 48), "LUAN MARTINS", font=f1, fill=ctx.cores["klein"], anchor="lm")
    ctx.plate(d, 0, 100, 560, 62, ctx.cores["klein"] + (255,))
    d.text((40, 131), "NARRAÇÃO · AO VIVO", font=f2, fill=ctx.cores["branco"], anchor="lm")
    return np.array(P.shadowed(im))


# ---------------------------------------------------------------------------------------------------- the silent film


def film(img, o, strength=1.0):
    """An old film over img (in place): a warm grey, flicker, grain, a vignette, scratches and dust, a little jitter."""
    h, w = img.shape[:2]
    rng = np.random.default_rng(int(o * 60) + 7)
    g = img.astype(np.float32)
    grey = g.mean(axis=2, keepdims=True)
    g = g * (1 - 0.85 * strength) + grey * np.array((1.06, 1.0, 0.86), np.float32) * 0.85 * strength
    g *= 0.9 + 0.1 * rng.random()  # flicker
    g += rng.normal(0, 14 * strength, (h // 3 + 1, w // 3 + 1, 1)).repeat(3, 0).repeat(3, 1)[:h, :w]
    y, x = np.mgrid[0:h:4, 0:w:4].astype(np.float32)
    vig = np.clip(1.3 - np.hypot((x - w / 2) / w, (y - h / 2) / h) * 1.6, 0.25, 1)
    g *= cv2.resize(vig, (w, h))[..., None]
    for _ in range(rng.integers(1, 4)):  # scratches
        sx = int(rng.uniform(0, w))
        cv2.line(g, (sx, 0), (sx + int(rng.normal(0, 6)), h), (230, 225, 210) if rng.random() < 0.6 else (30, 30, 30),
                 1, cv2.LINE_AA)
    for _ in range(rng.integers(0, 5)):  # dust
        cv2.circle(g, (int(rng.uniform(0, w)), int(rng.uniform(0, h))), int(rng.uniform(1, 4)), (20, 20, 20), -1)
    out = np.clip(g, 0, 255).astype(np.uint8)
    dy = int(rng.integers(-3, 4))
    if dy:
        out = np.roll(out, dy, axis=0)
    img[:] = out


def rag(d):
    """A saloon piano playing a little rag for d seconds: stride bass and chords, a melody in eighths, two strings
    a few cents apart per note, through an old recording's band, with crackle."""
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

    chords = {"C": (48, (60, 64, 67)), "G": (43, (59, 62, 65, 67)), "F": (41, (60, 65, 69)), "A": (45, (60, 64, 69))}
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
                swing = 0.06 * beat if i % 2 else 0
                note(m, at + i * beat / 2 + swing, beat / 2 * 0.9, 0.42)
        at += 4 * beat
        bar += 1
    out = out[:int(d * SR)]
    out = P.band(out, 250, 3800)
    rng = np.random.default_rng(12)
    crackle = np.zeros_like(out)
    idx = rng.integers(0, len(out), int(d * 25))
    crackle[idx] = rng.uniform(-1, 1, len(idx))
    out = P.peak1(out) + 0.08 * P.band(crackle, 1500, 7000) + 0.01 * rng.standard_normal(len(out)).astype(np.float32)
    k = np.arange(len(out)) / SR
    return P.peak1(out * np.minimum(1, k / 0.15) * np.minimum(1, (d - k) / 0.35))


def projector(d):
    """A film projector's claw clicking 18 times a second, with its motor's hum."""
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
    """Two bright bell notes, the same pitch twice."""
    out = np.zeros(int(1.4 * SR), np.float32)
    for at in (0.0, 0.2):
        t = np.arange(int(1.1 * SR)) / SR
        x = sum(a * np.sin(2 * np.pi * 1975.5 * r * t) * np.exp(-t / dd) for r, a, dd in
                ((1, 1.0, 0.5), (2.76, 0.25, 0.12), (5.4, 0.1, 0.05)))
        P.place_in(out, (x * np.minimum(1, t / 0.002)).astype(np.float32), at)
    return P.peak1(out)


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    C.setup(ctx)
    ck = ctx.clock
    W, CAM_H = ctx.W, ctx.CAM_H
    S["visita"] = Reader(live_clip("visita", VISITA_DE, VISITA_ATE, CAM_VISITA, (W, CAM_H)), (W, CAM_H))
    keys = [(t, CORUJA[0], CORUJA[1], 540, 320, w) for t, w in CAM_CORUJA]
    a, b = ck.spans[D2]
    S["coruja"] = Reader(live_clip("coruja", a, b, keys, (W, ctx.GAME_H)), (W, ctx.GAME_H))
    ranks = ctx.ROOT / "brand" / "youtube" / "thumbnails" / "ranks"
    S["champion"] = glow(rgba(ranks / "champion.png", 300), ROXO, 30)
    S["diamante"] = glow(rgba(ranks / "diamond-3.png", 300), (120, 200, 255), 26)
    S["nome"] = ctx.title_sprite(["JOHN", "ROCKET LEAGUE"], 120)
    S["musculo"] = P.label_plate("SE LIGA NO|MÚSCULO DO PAI", 70)
    S["vida_real"] = P.stamp_sprite(["DIAMANTE 3", "NA VIDA REAL"], color=(214, 32, 40), size=96, angle=-7)
    S["modo"] = ctx.title_sprite(["MODO JOHN", "ATIVADO"], 120)
    S["cards"] = [  # (live s, stretch, until live s, sprite)
        (4476.6, JOHN, ck.spans[JOHN][1], C.chat_card("neilahm", "tira o óculos kkkk")),
        (ck.spans[VISITA][0], VISITA, VISITA_DE, C.chat_card("Leila_M_30", "Tá lindo, meu filho")),
        (BARULHO, M4, ck.spans[M4][1], C.chat_card("duolinggoo", "já ia avisar que tava sem som mas percebi "
                                                                  "que era de propósito")),
        (ck.spans[D1][0], D1, ck.spans[D1][1], C.chat_card("duolinggoo", "quero ver na arquibancada")),
    ]
    S["inter"] = {M1: intertitle(["O microfone", "foi desligado."]),
                  M2: intertitle(["Preso numa caixa", "invisível."]),
                  M3: intertitle(["(xingando à vontade)"], big="#@$%&!!")}
    S["aovivo"] = ao_vivo()
    S["chyron"] = chyron()
    S["narrador"] = P.label_plate("O NARRADOR", 84)
    S["duo_nome"] = P.label_plate("DUOLINGO", 64)
    S["duo_titulo"] = P.label_plate("A CORUJA|NA ARQUIBANCADA", 60)
    S["aprovado"] = P.stamp_sprite(["APROVADO"], color=(88, 204, 2), size=104, angle=-8)
    rng = np.random.default_rng(1204)
    S["confete"] = P.confetti_plan(rng, 120, T(DUO_AH + 0.55, D2), -40, W + 40, CAM_H - 20)


# ---------------------------------------------------------------------------------------------------- per frame


def _purple(f, a, y0, y1):
    if a > 0.004:
        reg = f[y0:y1].astype(np.float32)
        f[y0:y1] = (reg * (1 - a) + np.array(ROXO, np.float32) * a).astype(np.uint8)


def antes(f, o, ctx):
    CAM_H = ctx.CAM_H
    # the visit on the whole screen, in the teaser and in its own stretch
    for k in (TEASER, VISITA):
        t = live_at(o, k)
        if t is not None and VISITA_DE <= t < VISITA_ATE:
            top = S["visita"].frame(int(round((t - VISITA_DE) * 60)))
            kick = max((math.exp(-(t - b) / 0.18) for b in BATIDAS if t >= b), default=0)
            if kick > 0.02:
                z = 1 + 0.06 * kick
                m = cv2.getRotationMatrix2D((ctx.W / 2, CAM_H / 2), 0, z)
                m[:, 2] += np.random.default_rng(int(o * 60)).normal(0, 10 * kick, 2)
                top = cv2.warpAffine(top, m, (ctx.W, CAM_H), borderMode=cv2.BORDER_REFLECT)
            f[:CAM_H] = top
            _purple(f, 0.45 * kick, 0, ctx.H)
    # the owl's stand
    t = live_at(o, D2)
    if t is not None:
        f[CAM_H:] = S["coruja"].frame(int(round((o - ctx.clock.starts[D2]) * 60)))
    # the silent film: from the mime's title card to the end of the screaming
    for k in (M1, M2, M3):
        t = live_at(o, k)
        if t is not None and t >= FILME_DE - 0.05:
            f[CAM_H:] = (8, 8, 8)
            P.blit(f, S["inter"][k], ctx.W / 2, 1150, 1.0, 1.0)
            film(f, o)
    return f


def depois(f, o, ctx):
    W, CAM_H = ctx.W, ctx.CAM_H
    ck = ctx.clock
    # --- John
    if ck.starts[JOHN] <= o < ck.starts[JOHN + 1]:
        t0 = T(JOHN_NOME, JOHN)
        if o >= t0:
            x = o - t0
            P.blit(f, S["nome"], W / 2, 1120, 1.6 - 0.6 * P.ease_out(min(1, x / 0.14)), min(1, x / 0.06))
        if o >= T(MUSCULO[0], JOHN):
            x = o - T(MUSCULO[0], JOHN)
            P.blit(f, S["musculo"], W / 2, 1390 - 20 * (1 - P.ease_out(min(1, x / 0.2))),
                   0.85 + 0.15 * P.back(min(1, x / 0.22)), min(1, x / 0.1))
    if ck.starts[CHAMPION] <= o < ck.starts[CHAMPION + 1]:
        tc, tq = T(CHAMPION_T, CHAMPION), T(QUEBRA, CHAMPION)
        if tc <= o < tq:
            x = o - tc
            P.blit(f, S["champion"], W / 2, 1180, (0.4 + 0.6 * P.back(min(1, x / 0.25))) *
                   (1 + 0.03 * math.sin(x * 12)), min(1, x / 0.08))
        elif o >= tq:
            x = o - tq
            P.blit(f, S["diamante"], W / 2, 1150, 0.9 + 0.1 * P.back(min(1, x / 0.2)), min(1, x / 0.08))
            P.stamp_in(f, S["vida_real"], W / 2, 1450, o, tq + 0.12, 0.9)
    for k in (TEASER, VISITA):
        t = live_at(o, k)
        if t is not None and t >= VISITA_DE and k == VISITA:
            x = o - T(VISITA_DE, VISITA)
            pulse = 1 + 0.05 * math.sin(x * 9)
            P.blit(f, S["champion"], W / 2, 1180, (0.5 + 0.5 * P.back(min(1, x / 0.3))) * pulse, min(1, x / 0.1))
            if t >= BATIDAS[1]:
                y = o - T(BATIDAS[1], VISITA)
                P.blit(f, S["modo"], W / 2, 1460, 1.5 - 0.5 * P.ease_out(min(1, y / 0.14)), min(1, y / 0.06))
        elif t is not None and k == TEASER:
            pulse = 1 + 0.05 * math.sin((o - ck.starts[TEASER]) * 9)
            P.blit(f, S["champion"], W / 2, 1560, 0.7 * pulse, 0.9)
    # --- the chat's cards
    for t0, k, t1, spr in S["cards"]:
        if ck.starts[k] <= o < ck.starts[k + 1]:
            y = 1660 if k in (JOHN, VISITA) else (1560 if k == M4 else 1180)
            C.card_in(f, spr, W / 2, y, o, T(t0, k), T(t1, k) - 0.25)
    # --- the narrator
    if ck.starts[N1] <= o < ck.starts[N2 + 1]:
        tn = T(NARRADOR_T, N1)
        if o >= tn:
            x = o - tn
            if o < ck.starts[N2]:
                P.blit(f, S["narrador"], W / 2, 1160, 0.85 + 0.15 * P.back(min(1, x / 0.22)), min(1, x / 0.1))
            blink = 0.65 + 0.35 * (int(x * 2) % 2 == 0)
            P.blit(f, S["aovivo"], 170, 80, 1.0, min(1, x / 0.15) * blink)
        if o >= ck.starts[N2]:
            x = o - T(OLA, N2)
            if x >= 0:
                P.blit(f, S["chyron"], 120 + 410 - 60 * (1 - P.ease_out(min(1, x / 0.25))), 1180, 1.0,
                       min(1, x / 0.12))
    # --- the owl
    if ck.starts[D2] <= o < ck.starts[D2 + 1]:
        ta = T(DUO_AH + 0.55, D2)
        if o >= ta:
            C.silhouette_ring(f, 540, CAM_H + 320, 150, o, ta, color=(88, 204, 2))
            x = o - ta
            P.blit(f, S["duo_nome"], 540, CAM_H + 560, 0.85 + 0.15 * P.back(min(1, x / 0.22)), min(1, x / 0.1))
            P.draw_confetti(f, o, S["confete"], y_min=CAM_H)
        else:
            P.blit(f, S["duo_titulo"], 540, CAM_H + 620, 1.0, min(1, (o - ck.starts[D2]) / 0.2))
        tc = T(DUO_CARA, D2)
        P.stamp_in(f, S["aprovado"], W / 2, 1500, o, tc + 0.3, 0.95)
    return f


def sons(ctx):
    ck = ctx.clock
    out = []
    # John
    out += [(T(JOHN_NOME, JOHN), "impact-boom", -13), (T(JOHN_NOME, JOHN) - 0.05, P.whoosh(0.35), -16)]
    for m in MUSCULO:
        out += [(T(m, JOHN), "hit", -14)]
    out += [(T(4476.6, JOHN), P.pops(1, 0.2), -14)]
    out += [(T(CHAMPION_T, CHAMPION), "coro", -15), (T(QUEBRA, CHAMPION), "glass-shatter", -12),
            (T(QUEBRA, CHAMPION) + 0.15, P.buzzer(), -18)]
    out += [(T(VISITA_DE, VISITA) - 0.9, "riser", -17), (T(BATIDAS[0], VISITA), "impact-boom", -14),
            (T(BATIDAS[2], VISITA), "impact-boom", -15), (ck.starts[TEASER] + 0.02, "impact-boom", -14),
            (T(ck.spans[VISITA][0], VISITA) + 0.05, P.pops(1, 0.2), -15)]
    # the silent film
    f0 = T(FILME_DE, M1)
    d = ck.starts[M4] - f0
    out += [(f0, rag(d), -8), (f0, projector(d), -21), (ck.starts[M4] - 0.05, P.scratch(), -13),
            (T(BARULHO, M4), P.pops(1, 0.2), -14)]
    # the narrator
    out += [(T(NARRADOR_T, N1) - 0.1, P.crowd(2.6, seed=9), -13), (T(GLOBO, N2) + 0.05, plim(), -14),
            (ck.starts[N2], P.crowd(3.4, seed=10), -20)]
    # the owl
    out += [(ck.starts[D1] + 0.05, P.pops(1, 0.2), -14), (T(DUO_AH + 0.55, D2), P.ding(1568.0, 1.0), -13),
            (T(DUO_AH + 0.55, D2) + 0.12, P.pops(4, 0.5), -16), (T(DUO_CARA, D2) + 0.3, "impact-boom", -16)]
    return out
