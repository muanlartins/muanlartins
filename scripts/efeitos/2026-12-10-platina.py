"""Platina 3 no auge (2026-12-10): destaque.py's "extra" for the reel of Luan narrating the farra's MD3 2v2 in the
Campeonato scene (Luan's picks 10 and 11, one reel): Time arthurfeli_ (arthurfeli_, Grande Campeão 1, + duoiinggoo,
Grande Campeão 2) × Time o_jkxss (o_jkxss, Grande Campeão 2, + exp0nja, Platina 3), the ranks as the series' intro
screen showed them.

The story, in order:
- game 2, overtime, the series 1 × 0 for Time arthurfeli_: exp0nja (ExponjaBR in the game) puts the ball up, JK
  (EmersonRodri422) carries it on his hood, takes a flip reset and pops it into the goal (Jogo.mp4 5474.70, the dodge's
  ring under the ball): "um zen touch no capô, com carinho, um flip reset!";
- its replay, slowed and frozen on the reset: "olha que golaço, mais uma vez o flip reset popado";
- the post-game table (exp0nja 2 goals, JK MVP with 8 saves): "a série está 1 a 1, senhoras e senhores. Nenhum GC
  supera um Platina 3 e o JK no auge. É o lema do canal: aqui a gente respeita o elo baixo." (jump cut) "O elo baixo
  é o que tem o maior potencial de crescimento, Platina 3 é o que tem o maior potencial, não tenha dúvida.";
- game 3, decisive, 2 × 0 for Time arthurfeli_: "O Exponja vai fraquejar no final? O Exponja é aquele cara que, se
  você pede pra ele escolher o iFood, ele fica: 'ah, não sei…' (…) Vamos decidir, Exponja! Ou é sushi ou é pizza, mas
  faz uma decisão!"

Effects, one per beat:
- game 2: the hook over the first beat; EXP0NJA · PLATINA 3 and JK · GRANDE CAMPEÃO 2 tags with their emblems as each
  is named; a heartbeat while JK carries it; a burst of light on the reset's frame; GOL DE OURO with gold confetti and
  the stadium; the replay frozen and zoomed on the reset, FLIP RESET stamped, sparks off the ring;
- the table: the live's own post-game columns of JK and exp0nja, held; SÉRIE 1 × 1 on a ding; a drumroll and a
  spotlight on "senhoras e senhores"; the opponents' Grand Champion emblems popping in on "nenhum GC" and bowled
  over by the Platina 3 emblem slamming down on "Platina 3", JK's emblem joining it on "e o JK", rays, a choir and NO
  AUGE; "o lema do canal" as a neon sign buzzing on; the elo baixo's growth as a stonks chart with the Platina 3
  emblem riding the line, a till's ka-ching on "crescimento", the line breaking out of the chart on "maior
  potencial", a gavel and FATO. on "não tenha dúvida";
- game 3: JOGO 3 · DECISIVO; a kitchen sponge drawn here (exp0nja's own nick and look) in the corner, sweating on
  "fraquejar" with a dun-dun-duuun; a delivery app on a phone sliding up on "escolher o iFood", scrolling up and down
  without choosing, a spinner and the sponge's eyes spinning on "ah, não sei"; a countdown from "vamos decidir"; SUSHI
  and PIZZA cards slamming in on their words, the choice flicking between them faster and faster on "faz uma decisão"
  until the clock runs out: PEDIDO CANCELADO and a buzzer.
No 3D fans or characters (the live's table is cropped below its heads). Every sound but the voice is synthesised.
"""
import importlib.util
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_platina", "2026-12-03-comum.py")
P, S = C.P, C.S
C.JOGO = ("Lives", "2026-12-10", "14-45-30 Jogo.mp4")
J = 927.583  # Jogo.mp4 second = Live.mp4 second - J (matched by picture at 6401 and 6650)
LIVE = ("Lives", "2026-12-10", "14-30-03 Live.mp4")
RANKS = Path(__file__).resolve().parent.parent.parent / "public" / "ranks"

GOL, REPLAY, TABELA, TABELA_B, GRAFICO, FOME = range(6)  # TABELA_B: the live's stinger, his camera unfiltered
OURO, VERMELHO, VERDE = (255, 201, 60), (214, 32, 40), (40, 200, 110)
PLATINA_COR = (120, 230, 220)

# ------------------------------------------------------------------------------------------- the beats (live s)
EXPONJA, JK_SOBE, RESET, GOLO = 6393.16, 6400.08, 6402.28, 6403.38
SERIE, SENHORAS, NENHUM, GC, SUPERA, PLATINA, E_JK, AUGE = (6426.26, 6426.82, 6428.68, 6429.53, 6430.10, 6430.96,
                                                            6432.30, 6433.10)
LEMA, ELO_BAIXO = 6434.49, 6436.87
G_O, CRESC, PLAT2, MAIOR, DUVIDA, TENHA = 6440.65, 6442.32, 6443.95, 6445.15, 6446.84, 6446.45
F_EXPONJA, FRAQ, IFOOD0, IFOOD, AH, SERA, DECIDIR, SUSHI, PIZZA, MAS, DECISAO_FIM = (
    6646.05, 6646.75, 6651.45, 6653.60, 6654.60, 6656.20, 6659.55, 6661.88, 6663.15, 6664.25, 6665.60)

# the replay: [(clip second, Jogo.mp4 second)]; the carry, slowing into the reset (5474.70), held, then the shot
MAPA = [(0.0, 5473.70), (1.5, 5474.45), (2.85, 5474.70), (3.40, 5474.70), (3.80, 5475.05), (4.45, 5475.95)]
CROP = (950, 520, 920)
ZOOM = (535, 700, 1.35)  # the reset's ring and the ball, in the clip's square
RESET_SQ = (520, 810)  # the ring in the live stretch's square (Jogo.mp4's middle 1080)

# the table: o_jkxss's and exp0nja's columns of the live's post-game (6430), under their heads
TAB_CROP = (1140, 415, 725, 625)
TAB_W = 1000
TAB_Y = 1040
CHART = (70, 950, 940, 900)  # the stonks chart's box in the frame


def _o(live, k):
    return C.T(live, k)


def _env(o, a, b, fade_in=0.15, fade_out=0.2):
    if o < a or o > b:
        return 0.0
    return min(1.0, (o - a) / max(fade_in, 1e-3), (b - o) / max(fade_out, 1e-3))


def _clamp(x):
    return max(0.0, min(1.0, x))


# ---------------------------------------------------------------------------------------------------- pictures


def _emblem(name, h):
    im = Image.open(RANKS / f"{name}.webp").convert("RGBA")
    w = int(im.width * h / im.height)
    return np.array(im.resize((w, h), Image.LANCZOS))


def _tag(emblem, name, rank):
    """A rank's emblem beside a name and the rank on a Noite plate."""
    ctx = S["ctx"]
    big, small = ctx.grotesk(54), ctx.grotesk(36, 500)
    tw = max(P.text_w(big, name), P.text_w(small, rank))
    w, h = 150 + tw + 50, 130
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (235,))
    em = Image.fromarray(emblem)
    im.alpha_composite(em, (22, (h - em.height) // 2))
    d.text((150, 22), name, font=big, fill=ctx.cores["branco"] + (255,))
    d.text((150, 82), rank, font=small, fill=ctx.cores["klein_claro"] + (255,))
    return np.array(P.shadowed(im))


def _name_plate(text, fill=None, ink=None, size=40):
    ctx = S["ctx"]
    font = ctx.grotesk(size)
    tw = P.text_w(font, text)
    im, d = P.pil_rgba(tw + 50, int(size * 1.6))
    ctx.plate(d, 0, 0, tw + 50, int(size * 1.6), (fill or ctx.cores["noite"]) + (240,))
    d.text((25, size * 0.8), text, font=font, fill=(ink or ctx.cores["branco"]) + (255,), anchor="lm")
    return np.array(P.shadowed(im))


def _glow(spr, color, r=26):
    """The sprite's own shape blurred into a glow of `color` behind it."""
    h, w = spr.shape[:2]
    pad = r * 2
    out = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8)
    a = np.zeros((h + 2 * pad, w + 2 * pad), np.float32)
    a[pad:pad + h, pad:pad + w] = spr[..., 3] / 255.0
    a = cv2.GaussianBlur(a, (0, 0), r)
    out[..., :3] = color
    out[..., 3] = np.clip(a * 2.2 * 255, 0, 255).astype(np.uint8)
    im = Image.fromarray(out)
    im.alpha_composite(Image.fromarray(spr), (pad, pad))
    return np.array(im)


def _rays(size, n=14, color=(255, 230, 140)):
    im, d = P.pil_rgba(size, size)
    c = size / 2
    for i in range(n):
        a0 = 2 * math.pi * i / n
        a1 = a0 + math.pi / n * 0.8
        d.polygon([(c, c), (c + c * math.cos(a0), c + c * math.sin(a0)), (c + c * math.cos(a1), c + c * math.sin(a1))],
                  fill=color + (110,))
    arr = np.array(im.filter(ImageFilter.GaussianBlur(6)))
    yy, xx = np.mgrid[0:size, 0:size]
    fade = np.clip(1 - np.hypot(xx - c, yy - c) / c, 0, 1)
    arr[..., 3] = (arr[..., 3] * fade).astype(np.uint8)
    return arr


def _neon():
    """The channel's motto as a neon sign: three lines of tubes glowing on a dark board."""
    ctx = S["ctx"]
    w, h = 940, 560
    lines = [("AQUI A GENTE", (120, 220, 255)), ("RESPEITA O", (120, 220, 255)), ("ELO BAIXO", (255, 90, 200))]
    board, d = P.pil_rgba(w, h)
    d.rounded_rectangle((0, 0, w, h), 34, fill=(8, 10, 30, 235), outline=(40, 50, 90, 255), width=4)
    glow = Image.new("RGBA", (w, h))
    tubes = Image.new("RGBA", (w, h))
    dg, dt = ImageDraw.Draw(glow), ImageDraw.Draw(tubes)
    ys = (120, 270, 430)
    for (s, col), y in zip(lines, ys):
        font = ctx.grotesk(118 if s == "ELO BAIXO" else 96)
        dg.text((w / 2, y), s, font=font, fill=col + (255,), anchor="mm", stroke_width=10, stroke_fill=col + (255,))
        dt.text((w / 2, y), s, font=font, fill=(255, 255, 255, 255), anchor="mm", stroke_width=3, stroke_fill=col + (255,))
    glow = glow.filter(ImageFilter.GaussianBlur(16))
    board.alpha_composite(glow)
    board.alpha_composite(glow)
    board.alpha_composite(tubes)
    return np.array(board), np.array(glow)


def _sponge(t, sweat=0.0, look=0.0, dizzy=0.0, scared=0.0):
    """A kitchen sponge, drawn here: yellow foam with pores under a green scourer, eyes that look left and right,
    a worried mouth; `sweat` drops, `dizzy` spiral eyes, `scared` a wobble."""
    W_, H_ = 300, 300
    im, d = P.pil_rgba(W_, H_)
    wob = math.sin(t * 40) * 4 * scared
    x0, y0, x1, y1 = 40 + wob, 90, 260 + wob, 250
    d.rounded_rectangle((x0, y0 + 8, x1, y1 + 8), 26, fill=(30, 30, 30, 90))
    d.rounded_rectangle((x0, y0, x1, y1), 26, fill=(250, 214, 60, 255), outline=(150, 110, 10, 255), width=5)
    d.rounded_rectangle((x0, y0 - 46, x1, y0 + 14), 18, fill=(56, 160, 70, 255), outline=(20, 90, 30, 255), width=5)
    for i in range(14):
        xx = x0 + 18 + (i * 37) % (x1 - x0 - 36)
        d.line((xx, y0 - 38, xx + 10, y0 + 4), fill=(30, 120, 45, 255), width=3)
    rng = np.random.default_rng(7)
    for _ in range(16):
        px, py = rng.uniform(x0 + 14, x1 - 14), rng.uniform(y0 + 70, y1 - 12)
        r = rng.uniform(4, 9)
        d.ellipse((px - r, py - r * 0.7, px + r, py + r * 0.7), fill=(214, 168, 30, 255))
    for ex in (x0 + 70, x1 - 70):
        d.ellipse((ex - 26, y0 + 18, ex + 26, y0 + 70), fill=(255, 255, 255, 255), outline=(40, 40, 40, 255), width=3)
        if dizzy > 0.5:
            for k in range(3):
                a = t * 12 + k * 2.1
                r = 6 + k * 6
                d.arc((ex - r, y0 + 44 - r, ex + r, y0 + 44 + r), math.degrees(a), math.degrees(a) + 250,
                      fill=(40, 40, 40, 255), width=3)
        else:
            px = ex + 12 * look
            d.ellipse((px - 11, y0 + 33, px + 11, y0 + 55), fill=(20, 20, 20, 255))
            d.ellipse((px - 4, y0 + 36, px + 2, y0 + 42), fill=(255, 255, 255, 255))
    my = y0 + 102
    if scared > 0.3 or sweat > 0.3:
        pts = [(x0 + 80 + i * 10, my + (5 if i % 2 else -5)) for i in range(7)]
        d.line(pts, fill=(90, 40, 10, 255), width=5)
    else:
        d.arc((x0 + 80, my - 22, x1 - 80, my + 14), 20, 160, fill=(90, 40, 10, 255), width=5)
    if sweat > 0:
        for k, (sx, sy) in enumerate(((x1 - 8, y0 + 10), (x0 + 8, y0 + 30), (x1 + 6, y0 + 60))):
            fall = ((t * 1.6 + k * 0.37) % 1.0)
            yy = sy + fall * 70
            a = int(255 * sweat * (1 - fall))
            d.polygon([(sx, yy - 18), (sx - 10, yy + 4), (sx + 10, yy + 4)], fill=(120, 200, 255, a))
            d.ellipse((sx - 10, yy - 6, sx + 10, yy + 14), fill=(120, 200, 255, a))
    return np.array(im)


def _sushi(size):
    im, d = P.pil_rgba(size, size)
    s = size / 300
    d.rounded_rectangle((40 * s, 150 * s, 260 * s, 240 * s), 40 * s, fill=(250, 250, 245, 255),
                        outline=(200, 200, 190, 255), width=int(4 * s))
    d.rounded_rectangle((30 * s, 95 * s, 270 * s, 175 * s), 40 * s, fill=(255, 128, 70, 255))
    for i in range(5):
        x = 70 * s + i * 40 * s
        d.line((x, 100 * s, x + 26 * s, 170 * s), fill=(255, 220, 200, 255), width=int(7 * s))
    d.rectangle((130 * s, 90 * s, 170 * s, 245 * s), fill=(25, 45, 30, 255))
    return im


def _pizza(size):
    im, d = P.pil_rgba(size, size)
    s = size / 300
    d.polygon([(150 * s, 270 * s), (40 * s, 60 * s), (260 * s, 60 * s)], fill=(250, 200, 70, 255))
    d.rounded_rectangle((30 * s, 35 * s, 270 * s, 80 * s), 22 * s, fill=(200, 130, 50, 255))
    for cx, cy in ((110, 110), (185, 120), (150, 180), (150, 95)):
        d.ellipse(((cx - 20) * s, (cy - 20) * s, (cx + 20) * s, (cy + 20) * s), fill=(200, 40, 40, 255))
    return im


def _food_card(kind):
    ctx = S["ctx"]
    w, h = 400, 470
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (245,))
    d.rectangle((0, h - 120, w, h - 116), fill=ctx.cores["klein_claro"] + (255,))
    pic = (_sushi if kind == "SUSHI" else _pizza)(300)
    im.alpha_composite(pic, (50, 30))
    d.text((w / 2, h - 60), kind, font=ctx.grotesk(84), fill=ctx.cores["branco"] + (255,), anchor="mm")
    return np.array(P.shadowed(im))


def _phone_frame():
    """A phone with a delivery app (no brand): its header, a search bar; the list is drawn per frame."""
    ctx = S["ctx"]
    w, h = 460, 860
    im, d = P.pil_rgba(w, h)
    d.rounded_rectangle((0, 0, w, h), 60, fill=(20, 20, 24, 255))
    d.rounded_rectangle((16, 16, w - 16, h - 16), 48, fill=(250, 248, 246, 255))
    d.rounded_rectangle((w / 2 - 60, 30, w / 2 + 60, 50), 10, fill=(20, 20, 24, 255))
    d.rectangle((16, 70, w - 16, 190), fill=(235, 80, 40, 255))
    d.text((40, 100), "PEDIR COMIDA", font=ctx.grotesk(44), fill=(255, 255, 255, 255))
    d.rounded_rectangle((40, 160, w - 40, 210), 24, fill=(255, 255, 255, 255), outline=(220, 220, 220, 255), width=2)
    d.text((64, 185), "O que vamos pedir hoje?", font=ctx.grotesk(26, 500), fill=(140, 140, 140, 255), anchor="lm")
    return im


ITENS = [("Sushi", "sushi"), ("Pizza", "pizza"), ("Hambúrguer", (150, 90, 40)), ("Pastel", (240, 190, 90)),
         ("Açaí", (110, 40, 120)), ("Marmita", (90, 160, 70)), ("Coxinha", (220, 140, 50)), ("Yakisoba", (200, 120, 60))]


def _phone(scroll, spinner=None):
    ctx = S["ctx"]
    im = S["phone"].copy()
    w, h = im.size
    lst = Image.new("RGBA", (w - 32, h - 260))
    d = ImageDraw.Draw(lst)
    row = 120
    font = ctx.grotesk(38)
    small = ctx.grotesk(24, 500)
    for i in range(len(ITENS) * 2):
        name, icon = ITENS[i % len(ITENS)]
        y = i * row - scroll
        if y < -row or y > lst.height:
            continue
        d.rounded_rectangle((16, y + 8, lst.width - 16, y + row - 8), 20, fill=(255, 255, 255, 255),
                            outline=(230, 228, 226, 255), width=2)
        if icon == "sushi":
            lst.alpha_composite(S["sushi_s"], (26, int(y + 14)))
        elif icon == "pizza":
            lst.alpha_composite(S["pizza_s"], (26, int(y + 14)))
        else:
            d.ellipse((34, y + 24, 110, y + 96), fill=icon + (255,))
        d.text((130, y + 30), name, font=font, fill=(30, 30, 30, 255))
        d.text((130, y + 76), "30–40 min · ★ 4,8", font=small, fill=(140, 140, 140, 255))
    im.alpha_composite(lst, (16, 230))
    if spinner is not None:
        dd = ImageDraw.Draw(im)
        dd.rounded_rectangle((16, 230, w - 16, h - 16), 0, fill=(255, 255, 255, 215))
        cx, cy = w / 2, h / 2 + 40
        for k in range(10):
            a = spinner * 7 + k * 2 * math.pi / 10
            r0, r1 = 40, 70
            al = int(255 * (k + 1) / 10)
            dd.line((cx + r0 * math.cos(a), cy + r0 * math.sin(a), cx + r1 * math.cos(a), cy + r1 * math.sin(a)),
                    fill=(235, 80, 40, al), width=10)
        dd.text((cx, cy + 130), "Decidindo…", font=ctx.grotesk(42), fill=(60, 60, 60, 255), anchor="mm")
    return np.array(im)


def _timer(n, red=0.0):
    ctx = S["ctx"]
    im, d = P.pil_rgba(220, 220)
    col = tuple(int(a * (1 - red) + b * red) for a, b in zip(ctx.cores["klein"], VERMELHO))
    d.ellipse((10, 10, 210, 210), fill=ctx.cores["noite"] + (240,), outline=col + (255,), width=12)
    d.text((110, 112), f"0:{n:02d}", font=ctx.grotesk(64), fill=(255, 255, 255, 255), anchor="mm")
    return np.array(P.shadowed(im))


def _chart_base():
    ctx = S["ctx"]
    x, y, w, h = CHART
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, (6, 14, 40, 240))
    for i in range(1, 6):
        d.line((90, i * h / 6, w - 30, i * h / 6), fill=(40, 70, 120, 255), width=2)
    d.line((90, 40, 90, h - 80), fill=(200, 210, 230, 255), width=5)
    d.line((90, h - 80, w - 30, h - 80), fill=(200, 210, 230, 255), width=5)
    d.text((110, 60), "POTENCIAL DE CRESCIMENTO", font=ctx.grotesk(40), fill=ctx.cores["klein_claro"] + (255,))
    d.text((w - 40, h - 40), "TEMPO", font=ctx.grotesk(32, 500), fill=(200, 210, 230, 255), anchor="rm")
    return np.array(im)


def _chart_path():
    """The stonks line: from the chart's bottom left up to its top right, jagged; then straight up off it."""
    x, y, w, h = CHART
    rng = np.random.default_rng(310)
    pts = []
    n = 40
    for i in range(n + 1):
        u = i / n
        px = x + 100 + u * (w - 220)
        py = y + h - 110 - (u ** 1.6) * (h - 260) + rng.normal(0, 18) * (1 - u ** 3)
        pts.append((px, py))
    return pts


def setup(ctx):
    C.setup(ctx)
    st = ctx.clock.starts
    t = S["t"] = {
        "exponja": _o(EXPONJA, GOL), "jk": _o(JK_SOBE, GOL), "reset": _o(RESET, GOL), "gol": _o(GOLO, GOL),
        "r0": st[REPLAY], "r1": st[TABELA],
        "serie": _o(SERIE, TABELA), "senhoras": _o(SENHORAS, TABELA), "nenhum": _o(NENHUM, TABELA),
        "gc": _o(GC, TABELA), "supera": _o(SUPERA, TABELA), "platina": _o(PLATINA, TABELA), "e_jk": _o(E_JK, TABELA),
        "auge": _o(AUGE, TABELA), "lema": _o(LEMA, TABELA), "elo": _o(ELO_BAIXO, TABELA_B),
        "g0": st[GRAFICO], "g_o": _o(G_O, GRAFICO), "cresc": _o(CRESC, GRAFICO), "plat2": _o(PLAT2, GRAFICO),
        "maior": _o(MAIOR, GRAFICO), "tenha": _o(TENHA, GRAFICO), "duvida": _o(DUVIDA, GRAFICO),
        "f0": st[FOME], "f_exponja": _o(F_EXPONJA, FOME), "fraq": _o(FRAQ, FOME), "ifood0": _o(IFOOD0, FOME),
        "ifood": _o(IFOOD, FOME), "ah": _o(AH, FOME), "sera": _o(SERA, FOME), "decidir": _o(DECIDIR, FOME),
        "sushi": _o(SUSHI, FOME), "pizza": _o(PIZZA, FOME), "mas": _o(MAS, FOME), "fim_dec": _o(DECISAO_FIM, FOME),
        "fim": ctx.clock.length,
    }
    t["g_fim"] = st[FOME]
    fps = ctx.FPS
    S["rep"] = C.Reader(C.game_clip("reset", MAPA, int(round((t["r1"] - t["r0"]) * fps)) + 4, CROP))
    # the table, held from the live's post-game (its frame at 6430)
    live = ctx.VIDEOS.joinpath(*LIVE)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", "6430.0", "-i", str(live), "-frames:v", "1", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    frame = np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3)
    x, y, w, h = TAB_CROP
    th = int(round(h * TAB_W / w))
    S["tabela"] = cv2.resize(np.ascontiguousarray(frame[y:y + h, x:x + w]), (TAB_W, th), interpolation=cv2.INTER_CUBIC)
    k = TAB_W / w
    S["col_jk"] = (int(40 + 198 * k), int(40 + 450 * k))
    S["col_ex"] = (int(40 + 463 * k), int(40 + 720 * k))
    # sprites
    S["plat_tag"] = _tag(_emblem("platinum-3", 100), "EXP0NJA", "PLATINA 3")
    S["jk_tag"] = _tag(_emblem("grand-champion-2", 100), "JK", "GRANDE CAMPEÃO 2")
    S["prorrogacao"] = P.label_plate("JOGO 2 · PRORROGAÇÃO|GOL DE OURO", size=54, fill=VERMELHO, ink=(255, 255, 255))
    S["ouro"] = P.stamp_sprite(["GOL DE OURO"], color=OURO, size=124, angle=-6)
    S["reset_st"] = P.stamp_sprite(["FLIP RESET!"], color=(90, 200, 255), size=110, angle=-7)
    S["serie_st"] = P.stamp_sprite(["SÉRIE 1 × 1"], color=OURO, size=100, angle=-5)
    S["placar"] = P.label_plate("TIME O_JKXSS 3 × 2 · JOGO 2", size=46)
    S["gc2"] = _glow(_emblem("grand-champion-2", 230), (255, 80, 80), 18)
    S["gc1"] = _glow(_emblem("grand-champion-1", 230), (255, 80, 80), 18)
    S["gc_jk"] = _glow(_emblem("grand-champion-2", 250), (255, 200, 80), 22)
    S["plat"] = _glow(_emblem("platinum-3", 300), PLATINA_COR, 30)
    S["plat_s"] = _glow(_emblem("platinum-3", 120), PLATINA_COR, 14)
    S["lbl_duo"] = _name_plate("DUOIINGGOO", size=34)
    S["lbl_art"] = _name_plate("ARTHURFELI_", size=34)
    S["lbl_ex"] = _name_plate("EXP0NJA", fill=(20, 110, 110), size=40)
    S["lbl_jk"] = _name_plate("O_JKXSS", fill=(150, 100, 10), size=40)
    S["rays"] = _rays(900)
    S["auge"] = P.stamp_sprite(["NO AUGE"], color=OURO, size=130, angle=-6)
    S["neon"], S["neon_glow"] = _neon()
    S["chart"] = _chart_base()
    S["path"] = _chart_path()
    S["kaching"] = P.stamp_sprite(["+999%"], color=VERDE, size=120, angle=-8)
    S["maior"] = P.stamp_sprite(["MAIOR POTENCIAL"], color=VERDE, size=84, angle=-5)
    S["fato"] = P.stamp_sprite(["FATO."], color=VERMELHO, size=130, angle=-8)
    S["jogo3"] = P.label_plate("JOGO 3 · DECISIVO|TIME ARTHURFELI_ 2 × 0", size=50, fill=VERMELHO, ink=(255, 255, 255))
    S["phone"] = _phone_frame()
    S["sushi_s"] = _sushi(92)
    S["pizza_s"] = _pizza(92)
    S["c_sushi"] = _food_card("SUSHI")
    S["c_pizza"] = _food_card("PIZZA")
    S["vs"] = P.label_plate("OU", size=70, fill=OURO, ink=ctx.cores["noite"])
    S["cancel"] = P.stamp_sprite(["PEDIDO", "CANCELADO"], color=VERMELHO, size=120, angle=-8)
    S["vig"] = _vignette(ctx.W, 1080)
    rng = np.random.default_rng(1210)
    S["conf_gol"] = (P.confetti_plan(rng, 180, t["gol"], 80, 1000, ctx.H + 20, burst=True,
                                     cores=[OURO, (255, 236, 150), (255, 255, 255), (255, 140, 40)])
                     + P.confetti_plan(rng, 120, t["gol"] + 0.25, 0, ctx.W, -10, cores=[OURO, (255, 255, 255)]))
    S["conf_auge"] = P.confetti_plan(rng, 160, t["auge"] + 0.25, 0, ctx.W, -10,
                                     cores=[OURO, PLATINA_COR, (255, 255, 255)])
    S["sparks"] = [(rng.uniform(0, 2 * math.pi), rng.uniform(260, 620), rng.uniform(4, 9)) for _ in range(26)]


def _vignette(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    return np.clip((d - 0.45) / 0.6, 0, 1) ** 1.4


# ---------------------------------------------------------------------------------------------------- per frame


def _dim(f, y0, y1, k):
    if k > 0.003:
        f[y0:y1] = (f[y0:y1].astype(np.float32) * (1 - k)).astype(np.uint8)


def _zoom(o):
    t = S["t"]
    a, b = t["r0"] + MAPA[2][0] - 0.08, t["r0"] + MAPA[3][0]
    if o < a or o > b + 0.3:
        return 1.0
    k = _clamp((o - a) / 0.18) if o <= b else 1 - (o - b) / 0.3
    return 1 + (ZOOM[2] - 1) * P.ease_out(_clamp(k))


def antes(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    # --- the replay, slowed and frozen on the reset
    if t["r0"] <= o < t["r1"]:
        sq = S["rep"].frame(int(round((o - t["r0"]) * ctx.FPS)))
        z = _zoom(o)
        if z > 1.001:
            cx, cy, _ = ZOOM
            half = 540 / z
            x0 = min(max(cx - half, 0), 1080 - 2 * half)
            y0 = min(max(cy - half, 0), 1080 - 2 * half)
            sq = cv2.resize(np.ascontiguousarray(sq[int(y0):int(y0 + 2 * half), int(x0):int(x0 + 2 * half)]),
                            (1080, 1080), interpolation=cv2.INTER_LINEAR)
        f[g0:g0 + 1080] = sq
        C.replay_chrome(f, g0, o, t["r0"], "REPLAY", lento=o < t["r0"] + MAPA[4][0])
    # --- game 2's heartbeat while JK carries it: a red pulse round the game
    e = _env(o, t["jk"], t["gol"], 0.2, 0.05)
    if e > 0:
        x = o - t["jk"]
        beat = max(0.0, math.cos(2 * math.pi * x * 2.0)) ** 6
        k = e * (0.25 + 0.45 * beat)
        v = S["vig"][..., None]
        half = f[g0:g0 + 1080]
        half[:] = (half.astype(np.float32) * (1 - k * v * 0.6) + np.array([200, 20, 30], np.float32) * k * v * 0.6
                   ).clip(0, 255).astype(np.uint8)
    # --- the table, held, and its theatre
    if t["r1"] <= o < t["g0"]:
        tab = S["tabela"].copy()
        # the two columns glow: exp0nja's from "Platina 3", JK's from "e o JK"
        for key, at, col in (("col_ex", t["platina"], PLATINA_COR), ("col_jk", t["e_jk"], OURO)):
            a = _env(o, at, t["g0"], 0.15, 0.1)
            if a > 0:
                x0, x1 = S[key]
                x0, x1 = x0 - 40, x1 - 40
                pulse = 0.5 + 0.5 * math.sin((o - at) * 6)
                band = tab[:, x0:x1].astype(np.float32)
                tab[:, x0:x1] = (band * (1 + 0.25 * a) + np.array(col, np.float32) * 0.12 * a * (0.6 + 0.4 * pulse)
                                 ).clip(0, 255).astype(np.uint8)
                cv2.rectangle(tab, (x0 + 3, 3), (x1 - 3, tab.shape[0] - 4), col, 6)
        th = tab.shape[0]
        f[TAB_Y:TAB_Y + th, 40:40 + TAB_W] = tab
        # the spotlight on "senhoras e senhores", the theatre's dark from "nenhum" to "é o lema"
        k = 0.65 * _env(o, t["senhoras"], t["lema"] + 0.2, 0.2, 0.3)
        if k > 0:
            sub = f[g0 + 60:].astype(np.float32)
            hh, ww = sub.shape[:2]
            yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
            u = o - t["senhoras"]
            sx, sy = 540 + 300 * math.sin(u * 2.4), hh * 0.5 + 180 * math.cos(u * 1.7)
            spot = np.exp(-((xx - sx) ** 2 + (yy - sy) ** 2) / (2 * 230 ** 2)) * _env(o, t["senhoras"], t["nenhum"],
                                                                                       0.2, 0.3)
            m = (1 - k * (1 - spot))[..., None]
            f[g0 + 60:] = (sub * m).astype(np.uint8)
        # the neon's board darkens what's behind it
        _dim(f, g0 + 60, ctx.H, 0.45 * _env(o, t["lema"], t["g0"], 0.15, 0.05))
    # --- the chart's panel
    if t["g0"] <= o < t["g_fim"]:
        _dim(f, g0 + 60, ctx.H, 0.35)
    # --- the order cancelled: the game dims under the stamp
    if o >= t["fim_dec"]:
        _dim(f, g0, ctx.H, 0.55 * _clamp((o - t["fim_dec"]) / 0.15))
    return f


def _draw_chart(f, o):
    t = S["t"]
    x, y, w, h = CHART
    a = _clamp((o - t["g0"]) / 0.2)
    P.blit(f, S["chart"], x + w / 2, y + h / 2, 1.0, a)
    pts = S["path"]
    # the line drawn from "o elo baixo" to "crescimento", then straight up off the chart from "Platina 3"
    u = _clamp((o - t["g_o"]) / max(t["cresc"] + 0.4 - t["g_o"], 0.1))
    n = max(2, int(round(u * (len(pts) - 1))) + 1)
    line = list(pts[:n])
    up = _clamp((o - t["plat2"]) / (t["maior"] - t["plat2"] + 0.2))
    if up > 0:
        ex, ey = pts[-1]
        line.append((ex + 30 * up, ey - (ey - 160) * P.ease_out(up) ** 1.4))
    arr = np.array(line, np.int32).reshape(-1, 1, 2)
    cv2.polylines(f, [arr], False, (20, 120, 60), 22, cv2.LINE_AA)
    cv2.polylines(f, [arr], False, (60, 230, 120), 12, cv2.LINE_AA)
    tip = line[-1]
    # the tip: an arrow head, the Platina 3 emblem riding it
    P.blit(f, S["plat_s"], tip[0], tip[1] - 70, 1.0 + 0.08 * math.sin(o * 9), a)


def depois(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    W = ctx.W
    # --- game 2
    a = _env(o, t["exponja"] - 0.05, t["exponja"] + 2.8, 0.12, 0.25)
    if a > 0:
        x = o - t["exponja"] + 0.05
        P.blit(f, S["plat_tag"], W - 30 - S["plat_tag"].shape[1] / 2 + 60 * (1 - P.ease_out(_clamp(x / 0.25))),
               g0 - 100, 1.0, a)
    a = _env(o, t["jk"] - 0.05, t["jk"] + 1.8, 0.12, 0.25)
    if a > 0:
        x = o - t["jk"] + 0.05
        P.blit(f, S["jk_tag"], W - 30 - S["jk_tag"].shape[1] / 2 + 60 * (1 - P.ease_out(_clamp(x / 0.25))),
               g0 - 100, 1.0, a)
    a = _env(o, 3.25, 6.0, 0.15, 0.25)
    if a > 0 and o < t["r0"]:
        x = o - 3.25
        P.blit(f, S["prorrogacao"], W / 2, g0 + 170 - 30 * (1 - P.ease_out(_clamp(x / 0.25))),
               0.9 + 0.1 * P.back(x / 0.2), a)
    # the reset's frame: a ring of light and sparks where it happened
    x = o - t["reset"]
    if 0 <= x < 0.5:
        cx, cy = RESET_SQ[0], g0 + RESET_SQ[1]
        r = int(40 + 420 * P.ease_out(x / 0.5))
        al = 1 - x / 0.5
        over = f.copy()
        cv2.circle(over, (cx, cy), r, (150, 230, 255), 14, cv2.LINE_AA)
        f[:] = (f.astype(np.float32) * (1 - al) + over.astype(np.float32) * al).astype(np.uint8)
    P.draw_confetti(f, o, S["conf_gol"], y_min=0, y_max=ctx.H)
    if t["gol"] + 0.15 <= o < t["r0"]:
        P.stamp_in(f, S["ouro"], W / 2, g0 + 820, o, t["gol"] + 0.15)
    # --- the replay's freeze
    fz0 = t["r0"] + MAPA[2][0]
    if fz0 <= o < t["r1"]:
        P.stamp_in(f, S["reset_st"], W / 2, g0 + 930, o, fz0)
        x = o - fz0
        if x < 0.8:
            cx, cy = 540, g0 + 760
            for ang, dist, rr in S["sparks"]:
                d = dist * P.ease_out(_clamp(x / 0.6))
                px, py = int(cx + d * math.cos(ang)), int(cy + d * 0.55 * math.sin(ang))
                cv2.circle(f, (px, py), int(rr * (1 - x / 0.8)) + 1, (200, 240, 255), -1, cv2.LINE_AA)
    # --- the table
    if t["r1"] <= o < t["g0"]:
        a = _env(o, t["r1"] + 0.1, t["g0"], 0.15, 0.05)
        P.blit(f, S["placar"], W / 2, TAB_Y - 60, 0.95, a * (1 - _env(o, t["nenhum"], t["lema"], 0.2, 0.2)))
        if t["serie"] <= o < t["senhoras"] + 1.0:
            P.stamp_in(f, S["serie_st"], W / 2, g0 + 520, o, t["serie"])
        # the opponents' emblems pop in, tremble on "supera", fly off as the Platina lands
        cy = g0 + 620
        for key, lbl, at, cx, side in (("gc2", "lbl_duo", t["nenhum"] + 0.1, 290, -1),
                                      ("gc1", "lbl_art", t["gc"], 790, 1)):
            if not at <= o < t["lema"]:
                continue
            x = o - at
            sc = 0.6 + 0.4 * P.back(_clamp(x / 0.22))
            dx = dy = ang = 0.0
            if o >= t["supera"]:
                dx = 7 * math.sin((o - t["supera"]) * 70)
            if o >= t["platina"]:
                u = o - t["platina"]
                dx = side * 900 * u
                dy = -500 * u + 1800 * u * u
                ang = side * -540 * u
            P.blit(f, S[key], cx + dx, cy + dy, sc, 1.0, angle=ang)
            if o < t["platina"]:
                P.blit(f, S[lbl], cx, cy + 170, 1.0, _clamp(x / 0.15))
        if t["platina"] - 0.12 <= o < t["lema"] + 0.2:
            a = 1 - _clamp((o - t["lema"]) / 0.2)
            u = o - t["platina"] + 0.12
            drop = 1 - P.ease_out(_clamp(u / 0.14))
            px = 540 - 200 * P.ease_out(_clamp((o - t["e_jk"]) / 0.3))
            if o >= t["auge"]:
                ra = _clamp((o - t["auge"]) / 0.3)
                P.blit(f, S["rays"], 540, cy, 1.0 + 0.05 * math.sin(o * 3), ra * a, angle=(o - t["auge"]) * 25)
            P.blit(f, S["plat"], px, cy - 700 * drop, 1.0 + 0.05 * math.sin(o * 5), a)
            P.blit(f, S["lbl_ex"], px, cy + 215, 1.0, a * _clamp((u - 0.2) / 0.15))
            if o >= t["e_jk"]:
                v = o - t["e_jk"]
                P.blit(f, S["gc_jk"], 740 + 400 * (1 - P.ease_out(_clamp(v / 0.3))), cy, 1.0, a)
                P.blit(f, S["lbl_jk"], 740, cy + 205, 1.0, a * _clamp((v - 0.2) / 0.15))
        if t["auge"] <= o < t["lema"] + 0.2:
            P.stamp_in(f, S["auge"], W / 2, g0 + 960, o, t["auge"] + 0.25)
        P.draw_confetti(f, o, S["conf_auge"], y_min=0, y_max=ctx.H, alpha=1 - _clamp((o - t["lema"]) / 0.3))
        # the motto in neon
        if o >= t["lema"]:
            x = o - t["lema"]
            flick = 1.0
            for a0, a1 in ((0.05, 0.12), (0.2, 0.26), (0.34, 0.37)):
                if a0 <= x < a1:
                    flick = 0.15
            if t["elo"] <= o < t["elo"] + 0.25 and int((o - t["elo"]) * 30) % 2:
                flick = 0.55
            P.blit(f, S["neon"], W / 2, g0 + 620, 1.0, flick * _clamp(x / 0.05))
    # --- the chart
    if t["g0"] <= o < t["g_fim"]:
        _draw_chart(f, o)
        if t["cresc"] + 0.2 <= o:
            P.stamp_in(f, S["kaching"], 800, g0 + 380, o, t["cresc"] + 0.2, size=0.9)
        if t["maior"] <= o < t["tenha"]:
            P.stamp_in(f, S["maior"], W / 2, g0 + 640, o, t["maior"])
        if t["duvida"] <= o:
            P.stamp_in(f, S["fato"], W / 2, g0 + 620, o, t["duvida"])
    # --- game 3
    if o >= t["f0"]:
        _fome(f, o, ctx)
    return f


def _fome(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    W = ctx.W
    a = _env(o, t["f0"] + 0.1, t["f_exponja"] + 2.0, 0.15, 0.25)
    if a > 0:
        x = o - t["f0"] - 0.1
        P.blit(f, S["jogo3"], W / 2, g0 + 190 - 30 * (1 - P.ease_out(_clamp(x / 0.25))), 0.9 + 0.1 * P.back(x / 0.2), a)
    # the phone, from "se você pede" until "será que"
    pa = _env(o, t["ifood0"], t["sera"] + 0.2, 0.01, 0.01)
    if pa > 0:
        rise = P.ease_out(_clamp((o - t["ifood0"]) / 0.3)) - P.ease_out(_clamp((o - t["sera"]) / 0.3))
        u = o - t["ifood0"]
        scroll = 260 + 230 * math.sin(u * 2.6) + 120 * math.sin(u * 5.1)
        spin = (o - t["ah"]) if o >= t["ah"] else None
        ph = _phone(scroll, spin)
        P.blit(f, ph, 360, ctx.H + 500 - (ctx.H + 500 - (g0 + 560)) * rise, 0.95, 1.0, angle=-4 + 2 * math.sin(u * 1.3))
    # the countdown, from "vamos decidir" to the end
    if o >= t["decidir"]:
        left = t["fim_dec"] - o
        n = max(0, int(math.ceil(left))) if left > 0 else 0
        red = 1.0 if left <= 0 else _clamp(1 - left / 3)
        x = o - t["decidir"]
        tick = math.exp(-((left % 1.0) if left > 0 else 1) * 8) if left > 0 else 0
        P.blit(f, _timer(n, red), W / 2, g0 + 200, (0.7 + 0.3 * P.back(_clamp(x / 0.2))) * (1 + 0.08 * tick), 1.0)
    # the two cards; the choice flicking between them, faster and faster, until the clock runs out
    for key, at, cx, ang in (("c_sushi", t["sushi"], 280, -6), ("c_pizza", t["pizza"], 800, 6)):
        if o < at:
            continue
        x = o - at
        sc = 0.85 * (1.6 - 0.6 * P.ease_out(_clamp(x / 0.12)))
        dy = 0.0
        if o >= t["fim_dec"]:
            u = o - t["fim_dec"]
            dy = 2400 * u * u
            ang += (1 if cx > 540 else -1) * 120 * u
        hi = 0.0
        if t["mas"] <= o < t["fim_dec"]:
            u = (o - t["mas"]) / (t["fim_dec"] - t["mas"])
            phase = 3 * u + 9 * u * u  # flips accelerating
            side = int(phase * 2) % 2
            hi = 1.0 if (side == 0) == (key == "c_sushi") else 0.0
        P.blit(f, S[key], cx, g0 + 560 + dy, sc * (1 + 0.1 * hi), 1.0 if hi or o < t["mas"] else 0.55, angle=ang)
    if t["pizza"] + 0.15 <= o < t["fim_dec"]:
        P.blit(f, S["vs"], W / 2, g0 + 560, 0.9 + 0.1 * P.back(_clamp((o - t["pizza"] - 0.15) / 0.2)), 1.0)
    if o >= t["fim_dec"]:
        P.stamp_in(f, S["cancel"], W / 2, g0 + 560, o, t["fim_dec"] + 0.05, size=1.15)
    # the sponge in the corner, from "O Exponja"
    if o >= t["f_exponja"]:
        x = o - t["f_exponja"]
        sweat = _env(o, t["fraq"], t["fraq"] + 2.4, 0.2, 0.4) + _env(o, t["mas"], t["fim"] + 1, 0.2, 0.1)
        dizzy = 1.0 if t["ah"] <= o < t["sera"] else 0.0
        look = 0.0
        if t["sushi"] <= o < t["pizza"]:
            look = -1.0
        elif t["pizza"] <= o < t["mas"]:
            look = 1.0
        elif t["mas"] <= o < t["fim_dec"]:
            u = (o - t["mas"]) / (t["fim_dec"] - t["mas"])
            look = math.sin((3 * u + 9 * u * u) * math.pi * 2)
        elif o < t["ifood0"]:
            look = 0.6 * math.sin(x * 1.5)
        scared = 1.0 if o >= t["fim_dec"] or t["fraq"] <= o < t["fraq"] + 1.4 else 0.0
        sp = _sponge(o, min(1.0, sweat), look, dizzy, scared)
        pop = 0.6 + 0.4 * P.back(_clamp(x / 0.25))
        P.blit(f, sp, W - 170, ctx.H - 190, pop * (1 + 0.03 * math.sin(o * 4)), 1.0)
        if t["ah"] <= o < t["sera"]:
            q = P.label_plate("AH, NÃO SEI…", size=44, fill=(255, 255, 255), ink=(60, 60, 60))
            P.blit(f, q, W - 230, ctx.H - 400 - 10 * math.sin((o - t["ah"]) * 3), 1.0, _clamp((o - t["ah"]) / 0.12))


# ---------------------------------------------------------------------------------------------------- sounds


def _heart(d, bpm=120):
    sr = C.SR
    out = np.zeros(int(d * sr), np.float32)
    t = np.arange(int(0.25 * sr)) / sr

    def beat(f0, g):
        return g * np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-t / 0.03))) / sr) * C.env(t, 0.004, 0.06)

    at = 0.0
    while at < d - 0.25:
        P.place_in(out, beat(58, 1.0).astype(np.float32), at)
        P.place_in(out, beat(50, 0.7).astype(np.float32), at + 0.2)
        at += 60 / bpm
    return P.peak1(np.tanh(2.2 * out))


def _noise(d, seed=1):
    return np.random.default_rng(seed).standard_normal(int(d * C.SR)).astype(np.float32)


def _drumroll(d):
    """A snare roll swelling into a crash."""
    sr = C.SR
    n = int(d * sr)
    out = np.zeros(n + int(1.2 * sr), np.float32)
    hit = P.band(_noise(0.08, 3), 1500, 7000) * C.env(np.arange(int(0.08 * sr)) / sr, 0.001, 0.025)
    at, k = 0.0, 0
    while at < d:
        g = 0.4 + 0.6 * (at / d) ** 1.5
        P.place_in(out, (hit * g * (0.8 + 0.2 * (k % 2))).astype(np.float32), at)
        at += 0.045
        k += 1
    crash = P.band(_noise(1.2, 4), 3000, 12000) * C.env(np.arange(int(1.2 * sr)) / sr, 0.002, 0.45)
    P.place_in(out, crash.astype(np.float32) * 1.2, d)
    return P.peak1(out)


def _strike():
    """Bowling pins: a heavy thump, then wooden clacks scattering."""
    sr = C.SR
    out = np.zeros(int(1.0 * sr), np.float32)
    t = np.arange(int(0.3 * sr)) / sr
    thump = np.sin(2 * np.pi * np.cumsum(90 * (1 + 1.5 * np.exp(-t / 0.02))) / sr) * C.env(t, 0.002, 0.08)
    P.place_in(out, thump.astype(np.float32), 0.0)
    rng = np.random.default_rng(9)
    for i in range(12):
        at = 0.02 + rng.uniform(0, 0.45) * (i / 12) ** 0.7
        f0 = rng.uniform(900, 1800)
        tt = np.arange(int(0.08 * sr)) / sr
        clack = (np.sin(2 * np.pi * f0 * tt) * 0.6 + P.band(_noise(0.08, i), 1500, 6000) * 0.5) * C.env(tt, 0.001, 0.02)
        P.place_in(out, (clack * rng.uniform(0.4, 1.0)).astype(np.float32), at)
    return P.peak1(np.tanh(1.5 * out))


def _buzz(d):
    """A neon tube's hum and the clicks of it starting."""
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    hum = (np.sign(np.sin(2 * np.pi * 120 * t)) * 0.25 + np.sin(2 * np.pi * 240 * t) * 0.2)
    hum *= np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.2)
    out = hum.astype(np.float32) * 0.5
    for at in (0.05, 0.2, 0.34):
        P.place_in(out, (P.band(_noise(0.03, int(at * 100)), 2000, 8000) * 0.8).astype(np.float32), at)
    return P.peak1(out)


def _kaching():
    sr = C.SR
    out = np.zeros(int(1.4 * sr), np.float32)
    t = np.arange(int(0.12 * sr)) / sr
    P.place_in(out, (P.band(_noise(0.12, 5), 1500, 9000) * C.env(t, 0.001, 0.03)).astype(np.float32), 0.0)
    for at, f0 in ((0.08, 2637.0), (0.12, 3520.0)):
        P.place_in(out, P.ding(f0, 1.2) * 0.7, at)
    return P.peak1(out)


def _tick(f0=2000.0):
    sr = C.SR
    t = np.arange(int(0.05 * sr)) / sr
    return P.peak1((np.sin(2 * np.pi * f0 * t) * C.env(t, 0.0005, 0.008)
                    + P.band(_noise(0.05, 2), 3000, 9000) * C.env(t, 0.0005, 0.004)).astype(np.float32))


def _dun():
    """Dun, dun, duuun: a low brass falling a semitone, the last held."""
    out = np.zeros(int(2.2 * C.SR), np.float32)
    for at, f0, d in ((0.0, 146.83, 0.3), (0.35, 138.59, 0.3), (0.7, 116.54, 1.4)):
        P.place_in(out, P.brass(f0, d, tau=0.9 if d > 1 else 0.3), at)
    return P.peak1(out)


def _swipe():
    return P.whoosh(0.18)


def sons(ctx):
    t = S["t"]
    out = [(0.0, "impact-boom", -12), (t["exponja"], "pop", -16), (t["jk"], "pop", -16)]
    # game 2
    out += [(t["jk"], _heart(t["gol"] - t["jk"], 130), -10), (t["reset"], P.ding(1975.5), -13),
            (t["reset"], P.whoosh(0.4), -16), (t["gol"] - 0.03, P.crowd(3.0, seed=9), -7),
            (t["gol"], "impact-boom", -8), (t["gol"], P.pops(10), -12), (t["gol"] + 0.15, "pop", -12),
            (3.25, P.whoosh(0.4), -16)]
    # the replay's freeze
    fz0 = t["r0"] + MAPA[2][0]
    out += [(t["r0"], C.slow_down(), -13), (fz0, "impact-boom", -11), (fz0, P.ding(2349.3), -12),
            (fz0 + 0.02, "pop", -13)]
    # the table
    out += [(t["serie"], P.ding(1318.5), -13), (t["serie"], "pop", -14),
            (t["senhoras"], _drumroll(t["nenhum"] - t["senhoras"]), -11),
            (t["nenhum"] + 0.1, "pop", -13), (t["gc"], "pop", -13),
            (t["platina"], "impact-boom", -8), (t["platina"] + 0.02, _strike(), -9),
            (t["e_jk"], P.whoosh(0.35), -15), (t["e_jk"] + 0.2, "pop", -14),
            (t["auge"], "coro", -12), (t["auge"] + 0.25, P.pops(8), -14),
            (t["lema"], _buzz(t["g0"] - t["lema"]), -20)]
    # the chart
    out += [(t["g_o"], P.whoosh(0.6), -16), (t["cresc"] + 0.15, _kaching(), -10),
            (t["plat2"], P.whoosh(1.2), -14), (t["maior"], "pop", -13),
            (t["duvida"], C.gavel(), -11)]
    # game 3
    out += [(t["f0"] + 0.1, P.whoosh(0.4), -15), (t["f_exponja"], "pop", -15), (t["fraq"], _dun(), -9),
            (t["ifood0"], P.whoosh(0.35), -14)]
    u, k = t["ifood0"] + 0.4, 0
    while u < t["sera"] - 0.2:
        out.append((u, _swipe(), -22))
        u += 0.45 + 0.15 * (k % 3)
        k += 1
    out += [(t["ah"], P.question(), -13), (t["sera"], P.whoosh(0.3, up=False), -16)]
    s = t["decidir"]
    while s < t["fim_dec"] - 0.05:
        out.append((s, _tick(), -16))
        s += 1.0
    out += [(t["sushi"], "hit", -11), (t["sushi"], "pop", -14), (t["pizza"], "hit", -11), (t["pizza"], "pop", -14)]
    # the flicks
    n = 0
    while True:
        # phase = 3u + 9u², a flick every half step: solve for u at phase = n/2
        ph = n / 2
        u = (-3 + math.sqrt(9 + 36 * ph)) / 18
        if u >= 1:
            break
        out.append((t["mas"] + u * (t["fim_dec"] - t["mas"]), _tick(1500 + 120 * n), -15))
        n += 1
    out += [(t["fim_dec"], P.buzzer(), -10), (t["fim_dec"] + 0.05, "impact-boom", -10)]
    return out
