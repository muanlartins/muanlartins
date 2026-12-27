"""Podcast + Chuva de Pix (2026-12-11): destaque.py's "extra" for the reel of the live's two new things (Luan's picks
11 and 12: "usar o nosso áudio com as demonstrações… usando os personagens de verdade das pessoas, mostrando as
comparações de pix"). His voice from the live is the narration; over it, what he describes, rendered from the pages as
they are now (scripts/efeitos/2026-12-11-podcast-pix-captura.py, the call's people as their real characters):

- the hook: his camera from the live asking "mas sabe o que é mais legal que isso?", the call's cards (Conversa's NA CALL,
  as the live had them) popping in under it;
- "é se a gente fizesse o podcast do Luan Martins": the studio from the front, O PODCAST DO LUAN MARTINS stamped on
  "podcast", applause;
- "era pra aparecer ali embaixo na esquerda quem é que tá falando… esse aí sou eu, muanlartins, apresentador": his close
  with the lower third coming in at the bottom left (the frame slid left to hold it); "aí eu vou falando e minha boquinha
  vai mexendo ali": the ultra close on his mouth, moving with his own mic;
- "aí você vai falando, a câmera vai fazendo os cortes automáticos": the four guests in turn, a cut on each word, a
  shutter's click on each;
- "essa é a outra novidade, a gente faz chover dinheiro agora": the Pix of that moment (Nena's, R$ 1) raining over the
  studio with its plate, CHUVA DE PIX stamped;
- "quanto maior o Pix, tem algumas categorias": the same character's rain at R$ 1, R$ 20 and R$ 200, stacked, each
  coming in on a word, the amounts on plates;
- "a personagem aparece ali na tela e faz chover dinheiro, entendeu?": the R$ 200 one whole, walking in on "aparece".

The picture: a 4:3 window 4:5 (1080×1350, y 285) on the Klein with the lattice, each take cropped round its action, the captions on their plate over the picture's lower part (y 1250).
"""
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

LIVE = Path("/mnt/d/Videos/Lives/2026-12-11/14-30-02 Live.mp4")
JX, JY, JW, JH = 0, 285, 1080, 1350  # the picture's window in the short (4:5)
CW = 864  # a 4:5 crop of the 1920×1080 takes (1080 tall), scaled 1.25× into the window
FPS = 30

# the takes (live seconds each one's frame 0 stands for)
A0 = 4156.8  # podcast-a
B0, B_CORTE, B1 = 4188.6, 4201.0, 4208.6  # podcast-b: [B0, B_CORTE) then [B1, …)
FUNDO0 = 4300.5

# the beats (live s)
CARDS = 4153.9
PODCAST = 4159.54
PALMAS = 4161.6
CLOSE_LUAN = 4190.6
TERCO = 4191.1  # the lower third in (0.5 s into his close)
ULTRA = 4197.95
CORTES = (4209.55, 4210.25, 4211.12, 4211.74)
GERAL = 4212.36
PIX = 4531.31  # the rain's take starts here (chuva-1's frame 0)
TRIPTICO, TRIPTICO_FIM = 4535.45, 4539.65
TH = 400  # the comparison's tiles' height
TILE_Y = (290, 700, 1235)  # its caption in the gap over the third (legenda_y 1168)
TILES = (4535.45, 4536.09, 4536.62)  # R$ 1 as the stretch opens (no empty frame), then "maior" and "Pix"
CATEGORIAS = 4538.31
GRANDE = 4539.65  # chuva-200 from here, the walk-in on "aparece"


class Leitor:
    """A take read in order through ffmpeg (cropped and scaled there), any frame by its index; backwards reopens."""

    def __init__(self, path, w, h, vf, alfa=False, ss=0.0):
        self.path, self.w, self.h, self.vf, self.alfa, self.ss = path, w, h, vf, alfa, ss
        self.proc, self.i, self.last = None, -1, None

    def _abrir(self, i):
        if self.proc:
            self.proc.kill()
        start = self.ss + i / FPS
        self.proc = subprocess.Popen(
            ["ffmpeg", "-v", "error", "-ss", f"{start:.4f}", "-i", str(self.path), "-vf", self.vf, "-f", "rawvideo",
             "-pix_fmt", "rgba" if self.alfa else "rgb24", "-"], stdout=subprocess.PIPE)
        self.i = i - 1

    def get(self, i):
        i = max(0, i)
        if self.proc is None or i <= self.i - 1 or i > self.i + 90:
            if self.last is not None and i == self.i:
                return self.last
            self._abrir(i)
        n = self.w * self.h * (4 if self.alfa else 3)
        while self.i < i:
            buf = self.proc.stdout.read(n)
            if len(buf) < n:
                return self.last
            self.i += 1
            self.last = np.frombuffer(buf, np.uint8).reshape(self.h, self.w, 4 if self.alfa else 3)
        return self.last


def crop_scale(x, y, w, h, ow, oh):
    return f"crop={w}:{h}:{x}:{y},scale={ow}:{oh}:flags=lanczos"


def setup(ctx):
    p = ctx.partes
    ctx.r = {
        # the hook: his camera (Conversa's big box) and the call's cards, from the live
        # the hook: his camera (Conversa's big box) on the window's top, the call's cards under it
        "cam": Leitor(LIVE, JW, 810, crop_scale(232, 64, 768, 576, JW, 810), ss=4153.0),
        "cards": Leitor(LIVE, 1026, 333, crop_scale(1205, 680, 540, 175, 1026, 333), ss=4153.0),
        # the studio and the rain whole (1920×1080), cropped to 4:5 per frame (a pan, the speaker, the character)
        "a": Leitor(p / "podcast-a.mp4", 1920, 1080, "null"),
        "b": Leitor(p / "podcast-b.mp4", 1920, 1080, "null"),
        "fundo": Leitor(p / "fundo.mp4", 1920, 1080, "null"),
        "c1": Leitor(p / "chuva-1.mov", 1920, 1080, "null", alfa=True),
        "c200": Leitor(p / "chuva-200.mov", 1920, 1080, "null", alfa=True),
    }
    # the comparison's tiles: 1440×533 of the bottom (the character and the pile), 1080×400
    for k in ("1", "20", "200"):
        ctx.r[f"t{k}"] = Leitor(p / f"chuva-{k}.mov", 1080, TH, crop_scale(480, 440, 1440, 533, 1080, TH), alfa=True)
    ctx.r["tfundo"] = Leitor(p / "fundo.mp4", 1080, TH, crop_scale(480, 440, 1440, 533, 1080, TH))
    ctx.fundo = fundo_klein(ctx)
    ctx.placas = {k: placa(ctx, k) for k in ("R$ 1", "R$ 20", "R$ 200")}
    ctx.simulacao = placa(ctx, "SIMULAÇÃO", 34)
    ctx.cartoes_tag = placa(ctx, "NA CALL", 44)


def fundo_klein(ctx):
    """The live's Klein with its lattice (45°, faint), darker towards the bottom."""
    W, H = ctx.W, ctx.H
    k = np.array(ctx.cores["klein"], np.float32)
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    f = np.broadcast_to(k * (1 - 0.45 * y), (H, W, 3)).copy()
    yy, xx = np.mgrid[0:H, 0:W]
    linha = ((xx + yy) % 96 < 2) | ((xx - yy) % 96 < 2)
    f[linha] = f[linha] * 0.82 + np.array(ctx.cores["klein_claro"], np.float32) * 0.18
    return f.astype(np.uint8)


def placa(ctx, texto, tam=64):
    f = ctx.grotesk(tam)
    w = int(f.getlength(texto)) + 56
    h = int(tam * 1.35) + 24
    img = Image.new("RGBA", (w + 20, h + 20))
    d = ImageDraw.Draw(img)
    ctx.plate(d, 10, 10, w, h, tuple(ctx.cores["branco"]) + (255,))
    d.text((38, 18), texto, font=f, fill=tuple(ctx.cores["klein"]))
    return np.array(img)


def sobre(base, rgba, x=0, y=0):
    """rgba laid over base at (x, y), in place."""
    h, w = rgba.shape[:2]
    a = rgba[..., 3:4].astype(np.float32) / 255
    alvo = base[y:y + h, x:x + w]
    alvo[:] = (alvo * (1 - a) + rgba[..., :3] * a).astype(np.uint8)


def moldura(f, x, y, w, h, cor, e=4):
    f[y - e:y, x - e:x + w + e] = cor
    f[y + h:y + h + e, x - e:x + w + e] = cor
    f[y:y + h, x - e:x] = cor
    f[y:y + h, x + w:x + w + e] = cor


def live_s(o, ctx):
    """The stretch and the live second a short second stands for."""
    c = ctx.clock
    k = max(i for i, s in enumerate(c.starts[:-1]) if s <= o + 1e-6)
    return k, c.spans[k][0] + (o - c.starts[k])


def quatro_por_cinco(img, x):
    """A 4:5 crop of a 1920×1080 frame from x, scaled to the window."""
    x = int(max(0, min(1920 - CW, x)))
    return cv2.resize(np.ascontiguousarray(img[:, x:x + CW]), (JW, JH), interpolation=cv2.INTER_CUBIC)


def terco(full):
    """The lower third (muanlartins / Apresentador, bottom left of his close) cut from the studio's frame by its blue:
    a 4:5 crop of his close leaves it out, so it's laid back over the window's lower left."""
    reg = full[885:995, 110:430].astype(np.int16)
    azul = reg[..., 2] - reg[..., 0] > 40
    if azul.mean() < 0.15:
        return None
    m = np.zeros(azul.shape, np.float32)  # each row filled between its first and last blue pixel: the white text kept
    for y in np.flatnonzero(azul.sum(1) > 8):
        xs = np.flatnonzero(azul[y])
        m[y, xs[0]:xs[-1] + 1] = 1
    m = cv2.GaussianBlur(m, (3, 3), 0)
    rgba = np.dstack([full[885:995, 110:430], (m * 255).astype(np.uint8)])
    return cv2.resize(rgba, (400, 138), interpolation=cv2.INTER_CUBIC)


def janela(ctx, L):
    """The picture of live second L in the window (1080×1350)."""
    r = ctx.r
    if L < 4156.0:
        out = np.zeros((JH, JW, 3), np.uint8)
        out[:] = ctx.fundo[JY:JY + JH]
        cam = r["cam"].get(int(round((L - 4153.0) * FPS)))
        if cam is not None:
            out[:810] = cam
        return out
    if L < 4170:  # the wide, panned left to right: everyone, Luan in the middle as the stamp lands
        full = r["a"].get(int(round((L - A0) * FPS)))
        u = (L - 4157.3) / (4162.26 - 4157.3)
        u = u * u * (3 - 2 * u) if 0 < u < 1 else max(0.0, min(1.0, u))
        return quatro_por_cinco(full, 1056 * u)
    if L < 4300:  # the director frames whoever talks in the middle
        i = int(round((L - B0) * FPS)) if L < B_CORTE else int(round((B_CORTE - B0) * FPS)) + int(round((L - B1) * FPS))
        full = r["b"].get(i)
        out = quatro_por_cinco(full, 528)
        if CLOSE_LUAN <= L < ULTRA:
            t = terco(full)
            if t is not None:
                sobre(out, t, 30, 760)
        return out
    if L < TRIPTICO:
        return quatro_por_cinco(chuva(r["fundo"], r["c1"], L - PIX), 1056)
    return quatro_por_cinco(chuva(r["fundo"], r["c200"], L - GRANDE), 1056)


def chuva(fundo, leitor, t):
    i = max(0, int(round(t * FPS)))
    f = fundo.get(i % 300).copy()
    c = leitor.get(i)
    if c is not None:
        sobre(f, c)
    return f


def triptico(f, ctx, L):
    """R$ 1, R$ 20 and R$ 200 stacked, each in on its word."""
    for n, (k, y, em) in enumerate(zip(("1", "20", "200"), TILE_Y, TILES)):
        if L < em - 0.05:
            continue
        t = 2.2 + (L - TRIPTICO)  # into each rain: the character already throwing
        i = int(round(t * FPS))
        tile = ctx.r["tfundo"].get(i % 300).copy()
        c = ctx.r[f"t{k}"].get(i)
        if c is not None:
            sobre(tile, c)
        x = L - em
        s = min(1.0, 0.85 + 0.15 * x / 0.12)
        h, w = int(TH * s), int(1080 * s)
        im = cv2.resize(tile, (w, h), interpolation=cv2.INTER_AREA)
        x0, y0 = (1080 - w) // 2, y + (TH - h) // 2
        f[y0:y0 + h, x0:x0 + w] = im
        moldura(f, max(4, x0), y0, min(1072, w), h,
                ctx.cores["branco"] if L >= CATEGORIAS and n == 2 else ctx.cores["klein_claro"])
        pl = ctx.placas[f"R$ {k}"]
        ctx.place(f, pl, 40 + pl.shape[1] / 2, y + 30 + pl.shape[0] / 2, min(1.0, 0.6 + 4 * x), min(1.0, x / 0.08))
        if n == 0:  # the amounts are a demonstration (the live had one Pix, R$ 1)
            sm = ctx.simulacao
            ctx.place(f, sm, 1040 - sm.shape[1] / 2, y + 30 + sm.shape[0] / 2, 1.0, min(1.0, x / 0.08))


def antes(f, o, ctx):
    k, L = live_s(o, ctx)
    out = ctx.fundo.copy()
    if TRIPTICO <= L < TRIPTICO_FIM:
        triptico(out, ctx, L)
        return out
    pic = janela(ctx, L)
    if pic is not None:
        out[JY:JY + JH, JX:JX + JW] = pic
    moldura(out, JX + 4, JY, JW - 8, JH, ctx.cores["klein_claro"])
    if L < 4156.0 and L >= CARDS - 0.05:  # the call's cards, from the live, popping in under his face
        x = L - CARDS
        s = min(1.0, 0.7 + 3 * x) + 0.05 * math.exp(-max(0, x - 0.1) / 0.1) * (x > 0.1)
        cards = ctx.r["cards"].get(int(round((L - 4153.0) * FPS)))
        if cards is not None:
            img = np.dstack([cards, np.full(cards.shape[:2], 255, np.uint8)])
            pad = np.zeros((img.shape[0] + 16, img.shape[1] + 16, 4), np.uint8)
            pad[..., :3] = ctx.cores["branco"]
            pad[..., 3] = 255
            pad[8:-8, 8:-8] = img
            ctx.place(out, pad, 540, JY + 810 + 130 + pad.shape[0] / 2, s, min(1.0, x / 0.08))
    return out


def depois(f, o, ctx):
    """Cuts made by hand (the whole picture is this module's): a white flash on the stamps, a whip into each stretch."""
    k, L = live_s(o, ctx)
    for em, forca in ((PODCAST, 0.55), (PIX + 0.25, 0.5)):
        x = L - em
        if 0 <= x < 0.25:
            a = forca * math.exp(-x / 0.06)
            f[:] = (f.astype(np.float32) * (1 - a) + 255 * a).astype(np.uint8)
    # a whip: the first 0.18 s of each stretch after the first, smeared sideways and sliding in
    for s in ctx.clock.starts[1:-1]:
        x = o - s
        if 0 <= x < 0.18:
            e = 1 - x / 0.18
            shift = int(220 * e * e)
            band = f[JY - 60:JY + JH + 60]
            m = np.float32([[1, 0, -shift], [0, 1, 0]])
            band[:] = cv2.warpAffine(band, m, (band.shape[1], band.shape[0]), borderMode=cv2.BORDER_REFLECT101)
            kx = max(1, int(60 * e)) | 1
            band[:] = cv2.blur(band, (kx, 1))
    return f


def sons(ctx):
    c = ctx.clock
    out = []
    for s in c.starts[1:-1]:
        out.append((s - 0.12, "whoosh_curto", -14))
    out += [(c.out(CARDS), "pop", -14), (c.out(PODCAST), "hit", -11), (c.out(PALMAS), "palmas", -16),
            (c.out(TERCO), "pop", -16), (c.out(GERAL), "whoosh_curto", -18)]
    out += [(c.out(t), "click", -12) for t in CORTES]
    out += [(c.out(t), "pop", -13) for t in TILES]
    out += [(c.out(CATEGORIAS), "ding", -16)]
    # the rain's own sounds (the till, the riffles, December's bells), as the page played them
    for nome, de, ate, desde in (("chuva-1.wav", PIX, TRIPTICO, 0.0), ("chuva-200.wav", GRANDE, 4544.6, 0.0)):
        x = wav(ctx.partes / nome, ctx.SR)
        a, b = int((desde) * ctx.SR), int((desde + ate - de) * ctx.SR)
        seg = x[a:b].copy()
        f = int(0.05 * ctx.SR)
        seg[-f:] *= np.linspace(1, 0, min(f, len(seg)), dtype=np.float32)
        out.append((c.out(de), seg * 0.5, -8))
    return out


def wav(path, sr):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
