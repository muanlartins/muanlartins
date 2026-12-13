"""Round 2 of the thumbnail experiment (2026-12-13): the HD reaction library over the game's own language.

    ~/.cache/muanlartins/venv-matting/bin/python scripts/thumb_v2.py

Three directions for each of 12-10's three cuts, each changing one idea against the current template:
- A "chat rápido": the hook is one of the game's quick chats in Portuguese (only strings seen on Luan's own game),
  in a speech bubble at his mouth, his HD reaction, the proof (rank emblem or score) under it;
- B "octane": the Octane and the ball as heroes (3D renders of public/models, Jako's CC BY 4.0 models) on the
  channel's Klein ground, his reaction beside them, the hook under;
- C "rosto": his face forward and big, HD now, the game sharp with a little bloom behind.
Effects kept tasteful: the retouched cutout graded for drama (retocar.grade: clarity, S curve, rim light from the
cutout's edge), a glow behind him, the game sharp with bloom instead of blurred and darkened.
The reactions come from D:\\Videos\\Partes\\Reacoes (scripts/reacoes/), the game's frames from the 12-10 Twitch VOD,
kept beside the output in fundos/. Writes D:\\Videos\\Previas\\experimentos\\thumbs\\v2\\ (or $SAIDA).
"""
import json
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent / "reacoes"))
import retocar  # noqa: E402
from thumb import KLEIN, KLEIN_DARK, KLEIN_LIGHT, PAPER, W, H, font, plate  # noqa: E402
from windows import VIDEOS  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
REACOES = Path(os.environ.get("REACOES", VIDEOS / "Partes" / "Reacoes"))
SAIDA = Path(os.environ.get("SAIDA", VIDEOS / "Previas" / "experimentos" / "thumbs" / "v2"))
TRES_D = Path(os.environ.get("TRES_D", SAIDA / "3d"))
RANKS = ROOT / "public" / "ranks"
TAG = "CORTE DA LIVE · 10/12"

CORTES = {
    "champion": dict(
        fundo="ouro.jpg", reacao={"A": "risada-2", "B": "raca-2", "C": "risada-1"},
        chat="Belo chute!",  # what he sent Pão after the golden goal (his game's chat, VOD 57:50)
        gancho="VALENDO O|CHAMPION", prova=dict(ranks=["diamond-3", "champion-1"], seta=True),
        placar="4 × 3 · PRORROGAÇÃO", bola="ouro"),
    "farra-3v3": dict(
        fundo="farra.jpg", reacao={"A": "foi-mal-1", "B": "maos-na-cabeca-1", "C": "maos-na-cabeca-2"},
        chat="Sinto muito",  # the game's "Sorry!" as Exponja sent it that day (no punctuation seen)
        gancho="PERDI PRA|MINHA TORCIDA", prova=None, placar="0 × 2 NA MD3", bola="laranja"),
    "md3-narrada": dict(
        fundo="md3.jpg", reacao={"A": "choque-1", "B": "apontando-1", "C": "choque-2"},
        chat="Mas que defesa!",
        gancho="PLATINA 3|NO AUGE", prova=dict(ranks=["platinum-3", "grand-champion-1"], versus=True),
        placar=None, bola="azul"),
}


def rgba(a):
    return Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))


def load_person(nome, head_px, drama=1.0):
    """The reaction scaled so the head (face box + hair) is head_px tall, graded for the thumbnail."""
    marcos = json.loads((REACOES / "marcos.json").read_text())[nome]
    im = Image.open(REACOES / f"{nome}.png")
    x0, y0, x1, y1 = marcos["rosto"] or guess_face(marcos)
    scale = head_px / ((y1 - y0) * 1.45)
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    a = np.asarray(im, np.float32) / 255
    graded = retocar.grade(a[..., :3], a[..., 3], strength=drama)
    out = np.dstack([graded, a[..., 3]])
    face = [v * scale for v in (x0, y0, x1, y1)]
    return rgba(out), face


def guess_face(m):
    x0, y0, x1, y1 = m["recorte"]
    w = (x1 - x0) * 0.35
    cx = (x0 + x1) / 2
    return [cx - w / 2, y0 + 60, cx + w / 2, y0 + 60 + w * 1.3]


def bloom(img, threshold=0.72, amount=0.45):
    a = np.asarray(img.convert("RGB"), np.float32) / 255
    lum = a.mean(-1, keepdims=True)
    hi = rgba(a * np.clip((lum - threshold) / (1 - threshold), 0, 1))
    b = (np.asarray(hi.filter(ImageFilter.GaussianBlur(14)), np.float32) * 0.6
         + np.asarray(hi.filter(ImageFilter.GaussianBlur(48)), np.float32) * 0.6) / 255
    out = 1 - (1 - a) * (1 - b * amount)
    return rgba(out).convert("RGBA")


def game_background(name, shade_left=0.55, shade_right=0.15):
    pic = Image.open(SAIDA / "fundos" / name).convert("RGB")
    scale = max(W / pic.width, H / pic.height)
    pic = pic.resize((round(pic.width * scale), round(pic.height * scale)), Image.LANCZOS)
    left, top = (pic.width - W) // 2, (pic.height - H) // 2
    pic = pic.crop((left, top, left + W, top + H))
    pic = pic.filter(ImageFilter.UnsharpMask(2, 60, 2))
    pic = ImageEnhance.Contrast(ImageEnhance.Color(pic).enhance(1.2)).enhance(1.08)
    pic = bloom(pic)
    x = np.linspace(0, 1, W)[None, :]
    shade = np.clip(shade_left + (shade_right - shade_left) * x * 1.4, shade_right, shade_left) * np.ones((H, 1))
    y = np.linspace(-1, 1, H)[:, None]
    shade = np.clip(shade + 0.22 * y ** 4, 0, 0.9)
    tint = Image.new("RGBA", (W, H), KLEIN_DARK + (255,))
    return Image.composite(tint, pic, rgba(shade).convert("L"))


def klein_background(accent=(133, 167, 255)):
    """The channel's ground for B: navy to Klein, a light from the upper middle, the 45° lattice faint."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    base = np.array(KLEIN_DARK, np.float32) / 255
    top = np.array(KLEIN, np.float32) / 255
    r = np.sqrt(((x - W * 0.42) / W) ** 2 + ((y - H * 0.35) / H) ** 2)
    t = np.clip(1 - r * 1.6, 0, 1)[..., None]
    img = base + (top - base) * t
    glow = np.clip(1 - r * 3.2, 0, 1)[..., None] ** 2 * (np.array(accent, np.float32) / 255) * 0.55
    img = img + glow
    lattice = (((x + y) % 64) < 1.5) | (((x - y) % 64) < 1.5)
    img = img + lattice[..., None] * 0.035 * t
    return rgba(img).convert("RGBA")


def glow_behind(canvas, person, pos, color, radius=40, strength=0.9):
    a = person.getchannel("A").point(lambda v: int(v * strength))
    layer = Image.new("RGBA", canvas.size)
    layer.paste(Image.new("RGBA", person.size, color + (255,)), pos, a)
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(radius)))
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(radius / 3)), (0, 0))


def shadow_text(canvas, xy, text, f, fill=PAPER, stroke=10):
    sh = Image.new("RGBA", canvas.size)
    ImageDraw.Draw(sh).text((xy[0] + 6, xy[1] + 8), text, font=f, fill=(0, 0, 0, 170), stroke_width=stroke,
                            stroke_fill=(0, 0, 0, 170))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8)))
    ImageDraw.Draw(canvas).text(xy, text, font=f, fill=fill, stroke_width=stroke, stroke_fill=KLEIN_DARK)


def fit(text, width, start):
    size = start
    while size > 36 and font(size).getlength(text) > width:
        size -= 4
    return font(size)


def hook(canvas, text, x, y, width, size1=128, size2=92):
    """The current template's hook: the first line Branco outlined, the second on the Branco plate."""
    lines = [s.strip().upper() for s in text.split("|")]
    f1 = fit(lines[0], width, size1)
    b1 = f1.getbbox(lines[0])
    shadow_text(canvas, (x, y - b1[1]), lines[0], f1)
    y += b1[3] - b1[1] + 24
    if len(lines) > 1:
        f2 = fit(lines[1], width - 48, size2)
        b2 = f2.getbbox(lines[1])
        ph = b2[3] - b2[1] + 36
        d = ImageDraw.Draw(canvas)
        plate(d, x, y, b2[2] + 48, ph, PAPER)
        d.text((x + 24, y + 18 - b2[1]), lines[1], font=f2, fill=KLEIN)
        y += ph
    return y


def tag(canvas):
    d = ImageDraw.Draw(canvas)
    f = font(30)
    tw = f.getlength(TAG)
    plate(d, 48, 40, tw + 40, 54, KLEIN)
    d.text((68, 48), TAG, font=f, fill=PAPER)


def emblem(name, side):
    im = Image.open(RANKS / f"{name}.webp").convert("RGBA")
    return im.resize((side, round(im.height * side / im.width)), Image.LANCZOS)


def glow_paste(canvas, im, pos, color=(120, 200, 255), radius=22):
    layer = Image.new("RGBA", canvas.size)
    layer.paste(Image.new("RGBA", im.size, color + (255,)), pos, im)
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(radius)))
    canvas.alpha_composite(im, pos)


def proof(canvas, cfg, x, y, side=118):
    """Rank emblems (with an arrow or VS) and/or the score plate; returns the bottom."""
    d = ImageDraw.Draw(canvas)
    p = cfg.get("prova")
    if p:
        cx = x
        for i, r in enumerate(p["ranks"]):
            im = emblem(r, side)
            glow_paste(canvas, im, (round(cx), round(y)))
            cx += side
            if i < len(p["ranks"]) - 1:
                mid = y + im.height / 2
                if p.get("seta"):
                    d.polygon([(cx + 14, mid - 14), (cx + 44, mid - 14), (cx + 44, mid - 30), (cx + 76, mid),
                               (cx + 44, mid + 30), (cx + 44, mid + 14), (cx + 14, mid + 14)], fill=PAPER)
                    cx += 90
                else:
                    f = font(54)
                    shadow_text(canvas, (cx + 14, mid - 40), "VS", f, stroke=6)
                    cx += 14 + f.getlength("VS") + 22
        y += side + 18
    if cfg.get("placar"):
        f = font(40)
        t = cfg["placar"]
        tw = f.getlength(t)
        plate(d, x, y, tw + 44, 62, KLEIN)
        d.text((x + 22, y + 9), t, font=f, fill=PAPER)
        y += 62
    return y


def bubble(canvas, text, box, mouth):
    """A quick chat in a speech bubble: Branco, corners cut at 45° as the brand's plate, a tail to his mouth;
    above it the game's own chat line marker, so it reads as the game's quick chat."""
    x, y, w, h = box
    d = ImageDraw.Draw(canvas)
    sh = Image.new("RGBA", canvas.size)
    sd = ImageDraw.Draw(sh)
    tail_base = (x + w - 40, y + h * 0.55)
    poly_tail = [(tail_base[0] - 30, y + h - 10), (tail_base[0] + 30, y + h * 0.35), mouth]
    plate(sd, x + 8, y + 12, w, h, (0, 0, 0, 150), cut=34)
    sd.polygon([(px + 8, py + 12) for px, py in poly_tail], fill=(0, 0, 0, 150))
    canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    d.polygon(poly_tail, fill=PAPER)
    plate(d, x, y, w, h, PAPER, cut=34)
    f = fit(text, w - 60, 104)
    b = f.getbbox(text)
    d.text((x + (w - (b[2] - b[0])) / 2 - b[0], y + (h - (b[3] - b[1])) / 2 - b[1]), text, font=f, fill=KLEIN)
    lab = font(26)
    plate(d, x + 26, y - 22, lab.getlength("CHAT RÁPIDO") + 32, 40, KLEIN, cut=12)
    d.text((x + 42, y - 18), "CHAT RÁPIDO", font=lab, fill=PAPER)


def place_person(canvas, person, face, head_cx, head_top, glow=KLEIN_LIGHT):
    px = round(head_cx - (face[0] + face[2]) / 2)
    py = round(head_top - face[1] + (face[3] - face[1]) * 0.3)
    glow_behind(canvas, person, (px, py), glow, radius=50, strength=0.8)
    canvas.alpha_composite(person, (px, py))
    return px, py


# ---------- the three directions ----------

def direction_a(cfg):
    c = game_background(cfg["fundo"], shade_left=0.45, shade_right=0.12)
    person, face = load_person(cfg["reacao"]["A"], head_px=H * 0.50)
    px, py = place_person(c, person, face, W * 0.76, H * 0.20)
    mouth = (px + (face[0] + face[2]) / 2 - (face[2] - face[0]) * 0.42, py + face[1] + (face[3] - face[1]) * 0.78)
    bubble(c, cfg["chat"], (48, 150, 640, 170), mouth)
    proof(c, cfg, 56, 380 if cfg.get("prova") else 400)
    tag(c)
    return c


def octane_layer(name):
    f = TRES_D / f"{name}.png"
    return Image.open(f).convert("RGBA") if f.exists() else None


def boost_trail(canvas, start, end, width=120):
    """The boost's flame behind the car: a tapering streak, white hot at the car, orange then gone."""
    layer = Image.new("RGBA", canvas.size)
    d = ImageDraw.Draw(layer)
    steps = 40
    for i in range(steps):
        t = i / steps
        x = start[0] + (end[0] - start[0]) * t
        y = start[1] + (end[1] - start[1]) * t
        r = width * (1 - t) * 0.5 + 6
        col = (255, round(240 - 150 * t), round(200 - 200 * t), round(230 * (1 - t) ** 1.2))
        d.ellipse((x - r, y - r, x + r, y + r), fill=col)
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(18)))
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(5)))


def streaks(canvas, centre, color, n=7):
    """Speed lines behind the ball, out of the lower left at 45°, as the brand's cut."""
    layer = Image.new("RGBA", canvas.size)
    d = ImageDraw.Draw(layer)
    for i in range(n):
        off = (i - n // 2) * 34
        length = 260 + (i * 53) % 140
        x0, y0 = centre[0] - off * 0.7 - 40, centre[1] + off * 0.7 + 40
        d.line([(x0, y0), (x0 - length * 0.7, y0 + length * 0.7)], fill=color + (200,), width=10 - abs(i - n // 2))
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(3)))


def direction_b(cfg):
    accent = {"ouro": (255, 196, 70), "laranja": (255, 130, 40), "azul": (133, 167, 255)}[cfg["bola"]]
    c = klein_background(accent)
    ball = octane_layer("bola")
    car = octane_layer("carro-b")
    if ball:
        b = ball.crop(ball.getbbox())
        b = b.resize((290, round(b.height * 290 / b.width)), Image.LANCZOS)
        bpos = (500, 170)
        glow_paste(c, b, bpos, accent, radius=60)
    if car:
        k = car.crop(car.getbbox())
        k = k.resize((330, round(k.height * 330 / k.width)), Image.LANCZOS)
        cpos = (150, H - k.height - 22)
        shadow = Image.new("RGBA", c.size)
        ImageDraw.Draw(shadow).ellipse((cpos[0] + 20, H - 60, cpos[0] + k.width - 20, H - 6), fill=(0, 0, 20, 160))
        c.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))
        glow_paste(c, k, cpos, (90, 140, 255), radius=26)
    person, face = load_person(cfg["reacao"]["B"], head_px=H * 0.46)
    place_person(c, person, face, W * 0.82, H * 0.16, glow=accent)
    y = hook(c, cfg["gancho"], 48, 130, 440, size1=84, size2=64)
    if cfg.get("prova"):
        proof(c, {"prova": cfg["prova"]}, 56, y + 18, side=70)
    tag(c)
    return c


def direction_c(cfg):
    c = game_background(cfg["fundo"], shade_left=0.5, shade_right=0.08)
    person, face = load_person(cfg["reacao"]["C"], head_px=H * 0.82, drama=0.7)
    place_person(c, person, face, W * 0.72, H * 0.02)
    y = hook(c, cfg["gancho"], 48, 150, 560, size1=118, size2=88)
    proof(c, cfg, 56, y + 30, side=104)
    tag(c)
    return c


def comparison(rows, out):
    """Each direction at full size beside its 320×180 and 168×94, as YouTube shows it on a phone's feed."""
    pad = 24
    full = 640
    cw = full + 320 + 168 + pad * 4
    ch = (360 + pad) * len(rows) + pad
    s = Image.new("RGB", (cw, ch + 50), (15, 15, 15))
    d = ImageDraw.Draw(s)
    f = font(26)
    for j, t in enumerate(["640 px", "320×180", "168×94"]):
        d.text((pad + [0, full + pad, full + 320 + pad * 2][j], 14), t, font=f, fill=(170, 180, 200))
    for i, (label, img) in enumerate(rows):
        y = 50 + pad + i * (360 + pad)
        s.paste(img.convert("RGB").resize((full, 360), Image.LANCZOS), (pad, y))
        s.paste(img.convert("RGB").resize((320, 180), Image.LANCZOS), (pad * 2 + full, y))
        s.paste(img.convert("RGB").resize((168, 94), Image.LANCZOS), (pad * 3 + full + 320, y))
        d.text((pad * 2 + full, y + 200), label, font=font(30), fill=PAPER)
    s.save(out, quality=90)


def main():
    SAIDA.mkdir(parents=True, exist_ok=True)
    only = sys.argv[1:]
    for nome, cfg in CORTES.items():
        if only and nome not in only:
            continue
        rows = []
        atual = ROOT.parent / "muanlartins-pos-live-1210" / "brand" / "youtube" / "thumbnails" / f"2026-12-10-{nome}.jpg"
        if atual.exists():
            rows.append(("atual", Image.open(atual)))
        for key, fn, label in (("A", direction_a, "A · chat rápido"), ("B", direction_b, "B · octane"),
                               ("C", direction_c, "C · rosto HD")):
            img = fn(cfg)
            img.convert("RGB").save(SAIDA / f"2026-12-10-{nome} {key}.jpg", quality=92)
            rows.append((label, img))
            print(nome, key, flush=True)
        comparison(rows, SAIDA / f"2026-12-10-{nome} comparacao.jpg")


if __name__ == "__main__":
    main()
