"""Recusei o duo (2026-12-05): destaque.py's "extra" for the reel of his solo ranked on the 12-05 live (Luan's picks
1, 11 and 12). One story: the aerial goal as the hook (match 2, a loss: shown as a goal, never as a win), an hour later
1 win and 5 losses, duoiinggoo inviting him to play together ("Duolingo, não faz esse convite… eu vou conseguir ganhar
sozinho… você é aquele diabinho aqui no ombro… vem jogar comigo. Não vou."), then match 7 at 2 × 2 in its last
seconds: his teammate taking the ball off him twice ("por quê?") and his own goal with 12 s left, "meu Deus" over the
game's replay, and "vocês têm acesso VIP aos meus pensamentos… ao cérebro de um homem genial. E a gente ganhou, pra
aqueles que duvidaram: faz o L. L de Luan Martins."

Effects, one per beat:
- the hook: the play as it was, the title on the camera's foot; then the aerial again, slowed from Jogo.mp4 under
  "agora eu tô jogando Rocket League", with an achievement popping ("CONQUISTA DESBLOQUEADA");
- the slump: "1 HORA DEPOIS" and the day's record (1 vitória, 5 derrotas) with a falling tune;
- the invite: a party invite in the channel's look from duoiinggoo (his own 3D fan's face), a pointer that drifts to
  ACEITAR on "aceitar esse convite", jumps back on "resistir" and settles on RECUSAR on "ganhar sozinho";
- the devil: duoiinggoo's own fan (the green bird he built, rubbing his hands) on his shoulder with horns, a tail, a
  trident and a red glow, from "diabinho"; whispering into his ear on "sussurrando"; on "não vou" the pointer clicks
  RECUSAR, the card bursts and the devil is flicked off his shoulder, RECUSADO stamped;
- the last seconds: 2 × 2 · ÚLTIMOS SEGUNDOS beating in red, a heartbeat; his goal: the stadium, confetti, a punch,
  3 × 2 · A 12 s DO FIM stamped once the play is over; a punch on each "meu Deus";
- the brain: an ACESSO VIP pass on a lanyard dropping in, punched on "exclusivo" and "prioritário", CÉREBRO DE UM HOMEM
  GENIAL lit on "cérebro", rays and sparkles round his head on "genial" with a choir;
- the win: VITÓRIA · 3 × 2 · MVP with gold confetti and a fanfare on "a gente ganhou"; the devil back, peeking from the
  corner on "duvidaram", and on "faz o L" a red L stamped on him, turned grey under a rain cloud with a sad trombone;
  L DE LUAN MARTINS in gold, applause on the echo.
Every sound but his voice and the game is synthesised.
"""
import importlib.util
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_ranked", "2026-12-03-comum.py")
P, S = C.P, C.S
C.JOGO = ("Lives", "2026-12-05", "15-29-15 Jogo.mp4")

HOOK, AGORA, CONVITE, CONVITE2, DIABO, VIRADA, DEUS, VIP = range(8)
OURO, VERMELHO, LARANJA = (255, 201, 60), (214, 32, 40), (255, 122, 26)
# duoiinggoo's fan as the stand draws it, rendered with the torcedor kit for the 12-04 narração reel (his T1 code)
FAS = "Lives/2026-12-04/Shorts/Partes/narracao/fas"

# ------------------------------------------------------------------------------------------- the beats (live s)
GOL1 = 1059.45  # match 2's aerial goal, seen in Jogo.mp4 at 1029.05 (+30.40); "Olha que golaço" from 1060.29
JOGANDO_RL, ENTREI = 1080.27, 1081.99
# Jogo.mp4 seconds: the car up under the ball, the touches, the goal
J_AEREO0, J_GOL1 = 1025.6, 1029.1
DUO, CONVITE_W, ACEITAR, RESISTIR, SOZINHO = 5162.71, 5164.10, 5169.12, 5173.37, 5176.6
TENTANDO, DIABINHO, SUSSURRA, VEM1, VEM2, NAO_VOU = 5185.40, 5188.08, 5190.27, 5192.31, 5194.02, 5195.45
TIROU, PORQUE, GOL7 = 5564.49, 5567.22, 5569.0  # GOL7: seen in Jogo.mp4 at 5537.6 (+31.40)
DEUS1, DEUS2 = 5577.04, 5578.71
VIP_W, EXCLUSIVO, PRIORITARIO, CEREBRO, GENIAL = 5597.08, 5600.61, 5602.63, 5604.45, 5605.85
GANHOU, DUVIDARAM, FAZ_L, L_DE, ECO = 5607.38, 5609.62, 5611.81, 5613.14, 5615.51

# where things sit in the short (1080×1920)
QUADRO_Y = 450  # "quadro": "camera" stretches: his camera from y 450 to 1470 (recorte 300,40,720,680 at ×1.5)
OMBRO = (905, 1205)  # the devil's centre on his left shoulder (screen right) in those stretches
OUVIDO = (740, 900)  # his ear there, for the whisper
CARTAO = (540, 245)  # the invite card, in the Klein above his camera
BOTOES = {"aceitar": (-170, 100), "recusar": (170, 100)}  # the buttons' centres from the card's centre
CABECA = (540, 300)  # his head in the camera's half of the split stretches (PALCO_RECORTE)


def _o(live, k):
    return C.T(live, k)


# ---------------------------------------------------------------------------------------------------- pictures


def _fa(name):
    im = Image.open(S["ctx"].VIDEOS / FAS / f"{name}.png").convert("RGBA")
    return im.crop(im.getbbox())


def _devil():
    """duoiinggoo's fan rubbing his hands, made a devil: two red horns on his head, a pointed tail, a trident and a
    red glow round him. Drawn at 760 px tall, shown at about 40%."""
    fan = _fa("duoiinggoo_palmas_f")
    w, h = fan.size
    pad = 160
    im = Image.new("RGBA", (w + 2 * pad, h + pad + 40))
    ox, oy = pad, pad
    d = ImageDraw.Draw(im)
    red, dark = (222, 30, 36, 255), (110, 8, 14, 255)
    # the tail, behind him: a curve out of his right side ending in an arrowhead
    pts = [(ox + w * 0.86 + 120 * math.sin(t * 2.4) * t, oy + h * 0.80 - 260 * t) for t in np.linspace(0, 1, 30)]
    d.line(pts, fill=dark, width=26, joint="curve")
    d.line(pts, fill=red, width=16, joint="curve")
    tx, ty = pts[-1]
    d.polygon([(tx - 34, ty + 18), (tx + 30, ty + 18), (tx - 2, ty - 50)], fill=red, outline=dark)
    # the trident, held up on his left (screen left)
    sx, top, bot = ox - 40, oy - 120, oy + h * 0.92
    d.line([(sx, top + 70), (sx, bot)], fill=dark, width=22)
    d.line([(sx, top + 70), (sx, bot)], fill=(250, 196, 60, 255), width=12)
    for dx in (-52, 0, 52):
        base = top + (70 if dx else 40)
        d.line([(sx + dx, base + 60), (sx + dx, base - 10)], fill=dark, width=18)
        d.polygon([(sx + dx - 18, base - 4), (sx + dx + 18, base - 4), (sx + dx, base - 52)], fill=red, outline=dark)
    d.line([(sx - 58, top + 120), (sx + 58, top + 120)], fill=dark, width=18)
    im.alpha_composite(fan, (ox, oy))
    # the horns, on the head's top corners
    d = ImageDraw.Draw(im)
    head_top = oy + int(h * 0.10)
    for side in (-1, 1):
        bx = ox + w / 2 + side * w * 0.26
        horn = [(bx - side * 40, head_top + 40), (bx + side * 34, head_top + 30),
                (bx + side * 70, head_top - 70), (bx + side * 40, head_top - 150)]
        d.polygon(horn, fill=red, outline=dark, width=6)
        d.line([(bx + side * 10, head_top + 10), (bx + side * 42, head_top - 80)], fill=(255, 120, 110, 255), width=6)
    # the red glow
    a = np.array(im)[..., 3]
    glow = cv2.GaussianBlur(cv2.dilate(a, np.ones((25, 25), np.uint8)), (0, 0), 28).astype(np.float32)
    out = np.zeros_like(np.array(im))
    out[..., 0], out[..., 1], out[..., 2] = 255, 40, 30
    out[..., 3] = (glow * 0.85).clip(0, 255).astype(np.uint8)
    back = Image.fromarray(out)
    back.alpha_composite(im)
    return np.array(back)


def _gray_blue(spr):
    """A loser: half the colour gone, a cold tint, a little darker (12-04's narração)."""
    out = spr.copy()
    rgb = out[..., :3].astype(np.float32)
    g = rgb.mean(axis=2, keepdims=True)
    rgb = (rgb * 0.45 + g * 0.55) * np.array([0.78, 0.86, 1.08], np.float32) * 0.82
    out[..., :3] = rgb.clip(0, 255).astype(np.uint8)
    return out


def _face_disc(size=150):
    """duoiinggoo's face in a circle, for the invite card."""
    fan = _fa("duoiinggoo_parado_f")
    w, h = fan.size
    side = int(w * 0.62)
    x0, y0 = int(w / 2 - side / 2), int(h * 0.06)
    face = fan.crop((x0, y0, x0 + side, y0 + side)).resize((size, size), Image.LANCZOS)
    bg = Image.new("RGBA", (size, size), S["ctx"].cores["klein"] + (255,))
    bg.alpha_composite(face)
    mask = Image.new("L", (size, size))
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    out = Image.new("RGBA", (size, size))
    out.paste(bg, (0, 0), mask)
    ImageDraw.Draw(out).ellipse((2, 2, size - 3, size - 3), outline=(255, 255, 255, 255), width=5)
    return out


def _card(state):
    """The party invite: duoiinggoo's face, "te convidou pro grupo", ACEITAR and RECUSAR. `state` lights a button:
    None, "aceitar" (gold hover), "recusar" (red hover) or "recusado" (pressed)."""
    ctx = S["ctx"]
    w, h = 860, 340
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (245,))
    d.rectangle((0, 0, 12, h - 40), fill=ctx.cores["klein_claro"] + (255,))
    im.alpha_composite(_face_disc(130), (44, 34))
    d.text((200, 48), "CONVITE DE GRUPO", font=ctx.grotesk(30), fill=ctx.cores["klein_claro"] + (255,))
    d.text((200, 86), "duoiinggoo", font=ctx.grotesk(58), fill=(255, 255, 255, 255))
    d.text((200, 152), "quer jogar 2v2 com você", font=ctx.grotesk(34), fill=(200, 210, 235, 255))
    for name, (dx, dy) in BOTOES.items():
        cx, cy = w / 2 + dx, h / 2 + dy
        bw, bh = 300, 76
        lit = state == name or (state == "recusado" and name == "recusar")
        if name == "aceitar":
            fill = OURO if lit else ctx.cores["klein"]
            ink = ctx.cores["noite"] if lit else (255, 255, 255)
        else:
            fill = VERMELHO if lit else (40, 52, 88)
            ink = (255, 255, 255)
        if state == "recusado" and name == "recusar":
            fill = (150, 16, 22)
        ctx.plate(d, cx - bw / 2, cy - bh / 2, bw, bh, fill + (255,))
        d.text((cx, cy), name.upper(), font=ctx.grotesk(38), fill=ink + (255,), anchor="mm")
    return np.array(P.shadowed(im))


def _pointer():
    """A mouse pointer, white with a dark edge."""
    im, d = P.pil_rgba(70, 100)
    pts = [(6, 4), (6, 76), (24, 60), (38, 92), (50, 86), (36, 56), (60, 56)]
    d.polygon(pts, fill=(255, 255, 255, 255), outline=(12, 16, 30, 255), width=4)
    return np.array(P.shadowed(im))


def _achievement():
    """The achievement toast: a gold cup in a circle, CONQUISTA DESBLOQUEADA, the line."""
    ctx = S["ctx"]
    w, h = 1000, 156
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (240,))
    d.ellipse((26, 22, 138, 134), fill=OURO + (255,))
    cx = 82
    d.pieslice((cx - 30, 32, cx + 30, 92), 0, 180, fill=ctx.cores["noite"] + (255,))
    d.rectangle((cx - 30, 52, cx + 30, 62), fill=ctx.cores["noite"] + (255,))
    for s in (-1, 1):
        d.arc((cx + s * 30 - 14, 54, cx + s * 30 + 14, 80), 0, 360, fill=ctx.cores["noite"] + (255,), width=5)
    d.rectangle((cx - 5, 88, cx + 5, 104), fill=ctx.cores["noite"] + (255,))
    d.rectangle((cx - 22, 104, cx + 22, 114), fill=ctx.cores["noite"] + (255,))
    d.text((166, 46), "CONQUISTA DESBLOQUEADA", font=ctx.grotesk(32), fill=OURO + (255,), anchor="lm")
    d.text((166, 104), "Agora eu tô jogando Rocket League", font=ctx.grotesk(42), fill=(255, 255, 255, 255),
           anchor="lm")
    return np.array(P.shadowed(im))


def _vip():
    """ACESSO VIP: a gold pass on a lanyard, with CÉREBRO DE UM HOMEM GENIAL under it (drawn apart, lit later)."""
    ctx = S["ctx"]
    w, h = 640, 330
    im, d = P.pil_rgba(w, h + 260)
    # the lanyard, up off the top
    d.line([(w / 2 - 70, 0), (w / 2 - 16, 250)], fill=VERMELHO + (255,), width=18)
    d.line([(w / 2 + 70, 0), (w / 2 + 16, 250)], fill=VERMELHO + (255,), width=18)
    d.rounded_rectangle((w / 2 - 34, 236, w / 2 + 34, 282), 10, fill=(190, 196, 210, 255))
    y0 = 260
    d.rounded_rectangle((0, y0, w, y0 + h), 34, fill=(246, 190, 46, 255), outline=(196, 128, 18, 255), width=8)
    d.rounded_rectangle((w / 2 - 50, y0 + 20, w / 2 + 50, y0 + 42), 10, fill=(196, 128, 18, 255))
    d.text((w / 2, y0 + 140), "ACESSO VIP", font=ctx.grotesk(108), fill=ctx.cores["noite"] + (255,), anchor="mm")
    d.text((w / 2, y0 + 240), "EXCLUSIVO · PRIORITÁRIO", font=ctx.grotesk(38), fill=(110, 70, 0, 255), anchor="mm")
    return np.array(P.shadowed(im))


def _star(size=64, color=(255, 214, 60)):
    im, d = P.pil_rgba(size, size)
    pts = []
    for i in range(10):
        r = size * (0.48 if i % 2 == 0 else 0.2)
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((size / 2 + r * math.cos(a), size / 2 + r * math.sin(a)))
    d.polygon(pts, fill=color + (255,), outline=(60, 30, 0, 255))
    return np.array(im)


def _ray_sprite(size):
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) - size / 2
    ang = np.arctan2(yy, xx)
    r = np.sqrt(xx ** 2 + yy ** 2) / (size / 2)
    rays = (np.cos(ang * 12) > 0.55).astype(np.float32) * np.clip(1 - r, 0, 1) ** 1.2
    rays = cv2.GaussianBlur(rays, (0, 0), 3)
    out = np.zeros((size, size, 4), np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = 255, 225, 120
    out[..., 3] = (rays * 255).clip(0, 255).astype(np.uint8)
    return out


def _cloud():
    im, d = P.pil_rgba(560, 200)
    for x, y, r in ((130, 120, 70), (220, 85, 90), (330, 95, 85), (420, 125, 65), (270, 135, 75), (170, 140, 55)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=(112, 118, 134, 255))
    for x, y, r in ((215, 75, 60), (325, 85, 55)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=(140, 146, 160, 255))
    return np.array(im)


def _whisper():
    """Three small arcs, the sound of a whisper going out to the left."""
    im, d = P.pil_rgba(160, 160)
    for i, r in enumerate((30, 55, 80)):
        d.arc((80 - r, 80 - r, 80 + r, 80 + r), 135, 225, fill=(255, 255, 255, 230 - 50 * i), width=7)
    return np.array(im)


def _vignette(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w / 2) / (w * 0.55)) ** 2 + ((yy - h / 2) / (h * 0.55)) ** 2)
    return np.clip(r - 0.45, 0, 1) ** 0.9


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    C.setup(ctx)
    st = ctx.clock.starts
    t = S["t"] = {
        "gol1": _o(GOL1, HOOK), "agora": st[AGORA], "jogando": _o(JOGANDO_RL, AGORA), "entrei": _o(ENTREI, AGORA),
        "convite": st[CONVITE], "duo": _o(DUO, CONVITE), "card": _o(CONVITE_W, CONVITE),
        "aceitar": _o(ACEITAR, CONVITE), "resistir": _o(RESISTIR, CONVITE2), "sozinho": _o(SOZINHO, CONVITE2),
        "diabo0": st[DIABO], "tentando": _o(TENTANDO, DIABO), "diabinho": _o(DIABINHO, DIABO),
        "sussurra": _o(SUSSURRA, DIABO), "vem1": _o(VEM1, DIABO), "vem2": _o(VEM2, DIABO),
        "nao_vou": _o(NAO_VOU, DIABO), "click": _o(NAO_VOU + 0.22, DIABO), "diabo1": st[DIABO + 1],
        "virada": st[VIRADA], "porque": _o(PORQUE, VIRADA), "gol7": _o(GOL7, VIRADA), "deus0": st[DEUS],
        "deus": [_o(DEUS1, DEUS), _o(DEUS2, DEUS)],
        "vip0": st[VIP], "vip": _o(VIP_W, VIP), "exclusivo": _o(EXCLUSIVO, VIP), "prioritario": _o(PRIORITARIO, VIP),
        "cerebro": _o(CEREBRO, VIP), "genial": _o(GENIAL, VIP), "ganhou": _o(GANHOU, VIP),
        "duvidaram": _o(DUVIDARAM, VIP), "faz_l": _o(FAZ_L, VIP), "l_de": _o(L_DE, VIP), "eco": _o(ECO, VIP),
        "fim": ctx.clock.length,
    }
    # the aerial again, slowed (≈0.7×) from the car under the ball to the net, under "agora eu tô jogando"
    d = st[AGORA + 1] - st[AGORA]
    n = int(round(d * ctx.FPS)) + 2
    slow = (J_GOL1 - J_AEREO0) / 0.72
    mapa = [(0.0, J_AEREO0), (slow, J_GOL1), (d + 0.1, J_GOL1 + (d + 0.1 - slow))]
    S["replay"] = C.Reader(C.game_clip("aereo-lento", mapa, n, (960, 540, 1080)))
    S["conquista"] = _achievement()
    S["depois"] = P.label_plate("1 HORA DEPOIS", size=56)
    S["placar"] = P.label_plate("HOJE: 1 VITÓRIA · 5 DERROTAS", size=48, fill=VERMELHO, ink=(255, 255, 255))
    S["cards"] = {s: _card(s) for s in (None, "aceitar", "recusar", "recusado")}
    S["ponteiro"] = _pointer()
    S["diabo"] = _devil()
    S["diabo_cinza"] = _gray_blue(np.array(_fa("duoiinggoo_parado_f")))
    S["sussurro"] = _whisper()
    S["recusado"] = P.stamp_sprite(["RECUSADO"], color=VERMELHO, size=110, angle=-8)
    S["ultimos"] = P.label_plate("2 × 2 · ÚLTIMOS SEGUNDOS", size=54, fill=VERMELHO, ink=(255, 255, 255))
    S["tres"] = P.stamp_sprite(["3 × 2", "A 12 s DO FIM"], color=OURO, size=130, angle=-6)
    S["vip"] = _vip()
    S["genial"] = P.label_plate("CÉREBRO DE UM|HOMEM GENIAL", size=56, fill=OURO, ink=ctx.cores["noite"])
    S["vitoria"] = P.label_plate("VITÓRIA · 3 × 2 · MVP", size=80, fill=OURO, ink=ctx.cores["noite"])
    S["l"] = P.stamp_sprite(["L"], color=VERMELHO, size=230, angle=-10)
    S["l_luan"] = P.label_plate("L DE LUAN MARTINS", size=64, fill=OURO, ink=ctx.cores["noite"])
    S["star"] = _star()
    S["rays"] = _ray_sprite(900)
    S["nuvem"] = _cloud()
    S["vig"] = _vignette(1080, 1080)
    rng = np.random.default_rng(1205)
    S["conf_gol"] = P.confetti_plan(rng, 160, t["gol7"], 100, 980, ctx.CAM_H, burst=True,
                                    cores=[LARANJA, (255, 190, 80), (255, 255, 255), OURO])
    S["conf_win"] = (P.confetti_plan(rng, 200, t["ganhou"], 60, 1020, ctx.H + 20, burst=True,
                                     cores=[OURO, (255, 236, 150), (255, 255, 255), LARANJA])
                     + P.confetti_plan(rng, 200, t["ganhou"] + 0.6, 0, ctx.W, -10, cores=[OURO, LARANJA, (255, 255, 255)]))
    S["chuva"] = [(rng.uniform(0, 1), rng.uniform(-120, 120), rng.uniform(0.55, 0.8)) for _ in range(26)]


# ---------------------------------------------------------------------------------------------------- per frame


def _in(o, a, b):
    return a <= o < b


def _env(o, a, b, fade_in=0.15, fade_out=0.2):
    if not a <= o < b:
        return 0.0
    return min(1.0, (o - a) / fade_in) * min(1.0, (b - o) / fade_out)


def _pointer_at(o):
    """Where the pointer is (short px) and whether it's pressed, from the card's pop to the click."""
    t = S["t"]
    cx, cy = CARTAO
    rest = (cx + 330, cy + 210)
    ace = (cx + BOTOES["aceitar"][0] + 40, cy + BOTOES["aceitar"][1] + 30)
    rec = (cx + BOTOES["recusar"][0] + 40, cy + BOTOES["recusar"][1] + 30)
    keys = [(t["card"] + 0.4, rest), (t["aceitar"], rest), (t["aceitar"] + 0.5, ace), (t["resistir"], ace),
            (t["resistir"] + 0.18, (ace[0] + 160, ace[1] + 140)), (t["sozinho"], (ace[0] + 160, ace[1] + 140)),
            (t["sozinho"] + 0.45, rec), (t["vem1"], rec), (t["vem1"] + 1.4, ace), (t["nao_vou"], ace),
            (t["nao_vou"] + 0.14, rec), (t["click"] + 0.3, rec)]
    if o <= keys[0][0]:
        return keys[0][1], False
    for (a, pa), (b, pb) in zip(keys, keys[1:]):
        if a <= o < b:
            k = P.ease_out((o - a) / max(b - a, 1e-3))
            jit = 0.0
            if t["aceitar"] + 0.5 <= o < t["resistir"] or t["vem1"] + 1.4 <= o < t["nao_vou"]:  # tempted
                jit = 3
            return ((pa[0] + (pb[0] - pa[0]) * k + jit * math.sin(o * 37), pa[1] + (pb[1] - pa[1]) * k
                     + jit * math.cos(o * 41)), False)
    return rec, _in(o, t["click"] - 0.04, t["click"] + 0.14)


def _card_state(o):
    t = S["t"]
    if o >= t["click"]:
        return "recusado"
    if t["aceitar"] + 0.45 <= o < t["resistir"] + 0.1 or t["vem1"] + 1.0 <= o < t["nao_vou"] + 0.08:
        return "aceitar"
    if o >= t["sozinho"] + 0.4:
        return "recusar"
    return None


def _invite(f, o):
    """The invite card above his camera, from "convite" to its burst on "não vou"."""
    t = S["t"]
    if not t["card"] - 0.01 <= o < t["diabo1"]:
        return
    cx, cy = CARTAO
    x = o - t["card"]
    spr = S["cards"][_card_state(o)]
    if o < t["click"] + 0.12:
        sc = 0.9 + 0.1 * P.back(x / 0.18)
        shake = 0.0
        if t["diabinho"] <= o < t["click"]:  # the devil's around: the card trembles
            shake = 4 * math.sin(o * 31)
        P.blit(f, spr, cx + shake, cy - 20 * (1 - P.ease_out(x / 0.2)), sc, min(1.0, x / 0.1))
    else:  # burst: pieces flying apart
        y = o - t["click"] - 0.12
        h, w = spr.shape[:2]
        for i in range(4):
            for j in range(2):
                piece = spr[j * h // 2:(j + 1) * h // 2, i * w // 4:(i + 1) * w // 4]
                px = cx - w / 2 + (i + 0.5) * w / 4 + (i - 1.5) * 520 * y
                py = cy - h / 2 + (j + 0.5) * h / 2 + (j - 0.5) * 260 * y + 1500 * y * y - 200 * y
                P.blit(f, piece, px, py, 1.0, max(0.0, 1 - y / 0.6), angle=(i - 1.5) * 160 * y)
    if t["click"] + 0.12 <= o < t["diabo1"]:
        P.stamp_in(f, S["recusado"], cx, cy, o, t["click"] + 0.12)
    # the pointer
    if t["card"] + 0.3 <= o < t["click"] + 0.3:
        (px, py), down = _pointer_at(o)
        P.blit(f, S["ponteiro"], px + 20, py + 34, 0.85 if down else 1.0, min(1.0, (o - t["card"] - 0.3) / 0.15))


def _devil_on(f, o):
    """The devil on his shoulder, from "diabinho" until he's flicked off on "não vou"."""
    t = S["t"]
    a0 = t["diabinho"] - 0.05
    if not a0 <= o < t["diabo1"]:
        return
    x = o - a0
    spr = S["diabo"]
    base = 380 / spr.shape[0]
    cx, cy = OMBRO
    if o < t["click"] + 0.1:
        sc = base * P.back(min(1.0, x / 0.3))
        bob = 8 * math.sin(o * 6)
        ang = 3 * math.sin(o * 2.3)
        if t["sussurra"] <= o < t["vem2"] + 0.9:  # leaning in to his ear
            k = _env(o, t["sussurra"], t["vem2"] + 0.9, 0.35, 0.35)
            cx -= 30 * k
            cy -= 20 * k
            ang += 10 * k
        P.blit(f, spr, cx, cy + bob, sc, min(1.0, x / 0.1), angle=ang)
    else:  # flicked off: up and away to the right, spinning
        y = o - t["click"] - 0.1
        P.blit(f, spr, cx + 1400 * y, cy - 900 * y + 1800 * y * y, base * (1 - 0.3 * min(1, y)), 1.0,
               angle=-720 * y)


def _whispers(f, o):
    t = S["t"]
    e = _env(o, t["sussurra"] + 0.2, t["vem2"] + 0.9, 0.2, 0.3)
    if e <= 0:
        return
    for i in range(3):
        k = ((o - t["sussurra"]) * 1.6 + i / 3) % 1.0
        sx = OMBRO[0] - 150 + (OUVIDO[0] - OMBRO[0] + 150) * k
        sy = OMBRO[1] - 140 + (OUVIDO[1] - OMBRO[1] + 140) * k
        P.blit(f, S["sussurro"], sx, sy, 0.6 + 0.3 * k, e * (1 - k))


def _replay(f, o, ctx):
    t = S["t"]
    if not t["agora"] <= o < t["convite"]:
        return
    sq = S["replay"].frame(int(round((o - t["agora"]) * ctx.FPS)))
    f[ctx.CAM_H:ctx.CAM_H + 1080] = sq
    C.replay_chrome(f, ctx.CAM_H, o, t["agora"], "REPLAY", lento=o < t["agora"] + (J_GOL1 - J_AEREO0) / 0.72)


def antes(f, o, ctx):
    t = S["t"]
    _replay(f, o, ctx)
    # the last seconds: a red vignette beating on the game until the goal
    if _in(o, t["virada"], t["gol7"]):
        x = o - t["virada"]
        rate = 1.2 + 1.2 * x / max(t["gol7"] - t["virada"], 0.1)
        beat = max(0.0, math.cos(2 * math.pi * x * rate)) ** 6
        k = 0.3 + 0.4 * beat
        game = f[ctx.CAM_H:ctx.CAM_H + 1080]
        v = S["vig"][..., None]
        game[:] = (game.astype(np.float32) * (1 - k * v * 0.7) + np.array([170, 10, 20], np.float32) * k * v * 0.5
                   ).clip(0, 255).astype(np.uint8)
    return f


def _genius(f, o):
    """Rays and sparkles round his head on "genial", until "a gente ganhou"."""
    t = S["t"]
    e = _env(o, t["genial"] - 0.1, t["ganhou"] + 0.3, 0.25, 0.4)
    if e <= 0:
        return
    m = cv2.getRotationMatrix2D((450, 450), o * 30, 1.0)
    spr = cv2.warpAffine(S["rays"], m, (900, 900))
    # under him would need a mask: the rays go behind his head's top, light enough to read as a halo
    P.blit(f, spr, CABECA[0], CABECA[1] - 60, 1.0, 0.5 * e)
    x = o - t["genial"]
    for i in range(6):
        ang = x * 2.2 + i * math.pi / 3
        px = CABECA[0] + 300 * math.cos(ang)
        py = CABECA[1] - 40 + 90 * math.sin(ang)
        tw = 0.5 + 0.5 * math.sin(x * 7 + i)
        P.blit(f, S["star"], px, py, 0.6 * e * (0.6 + 0.4 * tw), e, angle=x * 120 + i * 30)


def depois(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    # the hook's aerial: the achievement
    a = _env(o, t["jogando"] - 0.05, t["convite"], 0.2, 0.2)
    if a > 0:
        x = o - t["jogando"] + 0.05
        # under the car, on the pitch: slides up from the bottom edge
        P.blit(f, S["conquista"], ctx.W / 2, g0 + 930 + 150 * (1 - P.ease_out(min(1.0, x / 0.3))), 1.0, a)
    # the slump: an hour later, the day's record
    a = _env(o, t["convite"] + 0.05, t["card"] - 0.05, 0.15, 0.2)
    if a > 0:
        x = o - t["convite"]
        P.blit(f, S["depois"], ctx.W / 2, 170 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2), a)
        if x > 0.35:
            y = x - 0.35
            P.blit(f, S["placar"], ctx.W / 2, 300 + 8 * math.sin(y * 9) * math.exp(-y * 3),
                   0.9 + 0.1 * P.back(y / 0.2), a)
    _invite(f, o)
    _devil_on(f, o)
    _whispers(f, o)
    # the last seconds
    a = _env(o, t["virada"] + 0.1, t["gol7"] - 0.4, 0.15, 0.15)
    if a > 0:
        x = o - t["virada"] - 0.1
        pulse = 1 + 0.04 * max(0.0, math.sin(x * 9))
        P.blit(f, S["ultimos"], ctx.W / 2, g0 + 200, pulse * (0.9 + 0.1 * P.back(x / 0.2)), a)
    P.draw_confetti(f, o, S["conf_gol"], y_min=0, y_max=ctx.H)
    if _in(o, t["gol7"] + 0.9, t["deus0"]):
        P.stamp_in(f, S["tres"], ctx.W / 2, g0 + 860, o, t["gol7"] + 0.9)
    # ACESSO VIP: drops in on its lanyard, punched on each word, CÉREBRO… lit on "cérebro"
    a = _env(o, t["vip"] - 0.05, t["ganhou"] - 0.1, 0.1, 0.25)
    if a > 0:
        x = o - t["vip"] + 0.05
        drop = 1 - P.back(min(1.0, x / 0.4))
        sc = 0.86
        for w in (t["exclusivo"], t["prioritario"]):
            if 0 <= o - w < 0.25:
                sc *= 1 + 0.08 * math.sin(math.pi * (o - w) / 0.25)
        swing = 4 * math.sin(x * 3) * math.exp(-x * 0.8)
        cy = g0 + 120 - 520 * drop
        P.blit(f, S["vip"], ctx.W / 2, cy, sc, a, angle=swing)
        # a shine across it now and then
        if o >= t["cerebro"]:
            y = o - t["cerebro"]
            P.blit(f, S["genial"], ctx.W / 2, g0 + 470, 0.9 + 0.1 * P.back(y / 0.2), a * min(1.0, y / 0.1))
    _genius(f, o)
    # the win
    P.draw_confetti(f, o, S["conf_win"], y_min=0, y_max=ctx.H)
    a = _env(o, t["ganhou"], t["l_de"] - 0.05, 0.12, 0.2)
    if a > 0:
        x = o - t["ganhou"]
        P.blit(f, S["vitoria"], ctx.W / 2, g0 + 180 - 30 * (1 - P.ease_out(x / 0.25)), 0.75 + 0.08 * P.back(x / 0.2), a)
    # the devil back for "duvidaram", the L on him, grey under a cloud
    if o >= t["duvidaram"]:
        x = o - t["duvidaram"]
        rise = P.ease_out(min(1.0, x / 0.35))
        cx, base_y = 840, ctx.H + 10
        if o < t["faz_l"]:
            spr = S["diabo"]
            sc = 460 / spr.shape[0]
            P.blit(f, spr, cx, base_y - sc * spr.shape[0] / 2 * rise + 4 * math.sin(o * 6), sc, 1.0)
        else:
            spr = S["diabo_cinza"]
            sc = 360 / spr.shape[0]
            cy = base_y - sc * spr.shape[0] / 2
            P.blit(f, spr, cx, cy, sc, 1.0, angle=2 * math.sin(o * 1.3))
            y = o - t["faz_l"]
            # the rain cloud over him
            ccx, ccy = cx, cy - 250
            if y > 0.3:
                ca = min(1.0, (y - 0.3) / 0.3)
                for j, (ph, dx, sp) in enumerate(S["chuva"]):
                    yy = ((y * sp * 2.2 + ph) % 1.0)
                    py = ccy + 20 + yy * 200
                    px = ccx + dx - yy * 10
                    cv2.line(f, (int(px), int(py)), (int(px - 4), int(py + 22)), (150, 185, 235), 3, cv2.LINE_AA)
                P.blit(f, S["nuvem"], ccx, ccy, 0.5, ca)
            P.stamp_in(f, S["l"], cx + 10, cy + 70, o, t["faz_l"] + 0.05, size=0.55)
    if o >= t["l_de"]:
        x = o - t["l_de"]
        bump = 1.0
        if 0 <= o - t["eco"] < 0.3:
            bump = 1 + 0.07 * math.sin(math.pi * (o - t["eco"]) / 0.3)
        P.blit(f, S["l_luan"], ctx.W / 2 - 120, g0 + 200 - 30 * (1 - P.ease_out(x / 0.25)),
               (0.9 + 0.1 * P.back(x / 0.2)) * bump, min(1.0, x / 0.1))
        for i in range(3):
            tw = max(0.0, math.sin(x * 5 + i * 2))
            P.blit(f, S["star"], ctx.W / 2 - 120 + (-330, 330, 0)[i], g0 + 200 + (-40, 30, -80)[i], 0.45 * tw + 0.01, tw,
                   angle=x * 90)
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def _heart(d, start_gap=0.8):
    sr = C.SR
    out = np.zeros(int(d * sr), np.float32)
    t = np.arange(int(0.25 * sr)) / sr

    def beat(f0, g):
        return g * np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-t / 0.03))) / sr) * C.env(t, 0.004, 0.06)

    at, gap = 0.05, start_gap
    while at < d - 0.1:
        g = 0.55 + 0.45 * at / d
        P.place_in(out, beat(58, g).astype(np.float32), at)
        P.place_in(out, beat(50, 0.7 * g).astype(np.float32), at + 0.2)
        at += gap
        gap = max(0.4, gap * 0.88)
    x = np.tanh(2.2 * out)
    x = x + 0.5 * np.tanh(6 * out) * (np.abs(out) > 0.05)
    return P.peak1(x)


def _falling(notes=(784.0, 659.25, 523.25, 392.0)):
    """A little tune going down: the day's record."""
    sr = C.SR
    out = np.zeros(int((0.16 * len(notes) + 0.6) * sr), np.float32)
    for i, f0 in enumerate(notes):
        P.place_in(out, P.tone(f0, 0.5, harm=((1, 1.0), (2, 0.3), (3, 0.12)), tau=0.18), 0.16 * i)
    return P.peak1(out)


def _notify():
    """A notification's two notes, up."""
    sr = C.SR
    out = np.zeros(int(0.7 * sr), np.float32)
    P.place_in(out, P.tone(988.0, 0.35, harm=((1, 1.0), (2, 0.25)), tau=0.12), 0.0)
    P.place_in(out, P.tone(1318.5, 0.45, harm=((1, 1.0), (2, 0.25)), tau=0.16), 0.11)
    return P.peak1(out)


def _achievement_chime():
    sr = C.SR
    out = np.zeros(int(1.4 * sr), np.float32)
    for i, f0 in enumerate((659.25, 830.6, 987.8, 1318.5)):
        P.place_in(out, P.tone(f0, 0.9, harm=((1, 1.0), (2, 0.35), (4, 0.1)), tau=0.35), 0.07 * i)
    return P.peak1(out)


def _hell(d=1.6):
    """The devil's entrance: a low minor chord swelling with a tremolo, a rumble under it."""
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    x = np.zeros_like(t, dtype=np.float32)
    for f0, g in ((73.4, 1.0), (87.3, 0.7), (110.0, 0.6), (146.8, 0.4)):
        x += g * np.sin(2 * np.pi * f0 * t + 2 * np.sin(2 * np.pi * 0.7 * t)).astype(np.float32)
    trem = 0.7 + 0.3 * np.sin(2 * np.pi * 7 * t)
    env = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.6)
    rng = np.random.default_rng(66)
    rumble = P.band(rng.standard_normal(len(t)).astype(np.float32), 30, 160) * 0.8
    return P.peak1(np.tanh(1.6 * (x * trem + rumble) * env).astype(np.float32))


def _psst(d=0.5, seed=13):
    """A whisper: breathy noise in a sibilant band."""
    sr = C.SR
    rng = np.random.default_rng(seed)
    t = np.arange(int(d * sr)) / sr
    x = P.band(rng.standard_normal(len(t)).astype(np.float32), 2500, 8000)
    env = np.minimum(1, t / 0.06) * np.minimum(1, (d - t) / 0.2)
    return P.peak1((x * env).astype(np.float32))


def _rain(d):
    sr = C.SR
    rng = np.random.default_rng(21)
    n = int(d * sr)
    x = P.band(rng.standard_normal(n).astype(np.float32), 1500, 7000) * 0.35
    t = np.arange(int(0.02 * sr)) / sr
    for at in rng.uniform(0, d - 0.03, int(d * 25)):
        drop = P.band(rng.standard_normal(len(t)).astype(np.float32), 2500, 9000) * C.env(t, 0.0005, 0.005)
        P.place_in(x, drop * rng.uniform(0.4, 1.0), at)
    k = np.arange(n) / sr
    return P.peak1(x * np.minimum(1, k / 0.6) * np.minimum(1, (d - k) / 0.8))


def sons(ctx):
    t = S["t"]
    out = [(0.0, "impact-boom", -10)]
    # the hook: the goal, then the slowed aerial and the achievement
    out += [(t["gol1"] - 0.03, P.crowd(2.6), -9), (t["gol1"], P.pops(8), -14),
            (t["agora"], C.slow_down(), -12), (t["jogando"] - 0.05, _achievement_chime(), -11)]
    # the slump and the invite
    out += [(t["convite"] + 0.05, P.whoosh(0.4), -14), (t["convite"] + 0.4, _falling(), -12),
            (t["card"] - 0.02, _notify(), -10), (t["aceitar"] + 0.5, "pop", -18),
            (t["resistir"] + 0.05, P.whoosh(0.25), -18), (t["sozinho"] + 0.45, "pop", -18)]
    # the devil
    out += [(t["diabinho"] - 0.05, _hell(), -9), (t["diabinho"] - 0.05, "pop", -13),
            (t["sussurra"] + 0.2, _psst(1.2), -20), (t["vem1"], _psst(0.6, 4), -24), (t["vem2"], _psst(0.6, 5), -24),
            (t["click"], "pop", -10), (t["click"] + 0.12, "glass-shatter", -12),
            (t["click"] + 0.1, P.boing(0.6), -11), (t["click"] + 0.15, C.gavel(), -13)]
    # the last seconds and the goal
    out += [(t["virada"], _heart(t["gol7"] - t["virada"]), -8),
            (t["gol7"] - 0.03, P.crowd(3.2, seed=9), -5), (t["gol7"], "impact-boom", -7), (t["gol7"], P.pops(10), -12),
            (t["gol7"] + 0.9, C.gavel(), -12)]
    out += [(x + 0.02, "hit", -14) for x in t["deus"]]
    # the brain and the win
    out += [(t["vip"] - 0.05, P.whoosh(0.4, up=False), -14), (t["vip"] + 0.3, P.ding(1568.0), -15),
            (t["exclusivo"], P.ding(1175.0), -18), (t["prioritario"], P.ding(1318.5), -18),
            (t["cerebro"], "pop", -15), (t["genial"] - 0.1, "coro", -11),
            (t["ganhou"] - 0.03, P.fanfare(), -8), (t["ganhou"], P.pops(10), -13),
            (t["duvidaram"], "pop", -14), (t["faz_l"] + 0.05, C.gavel(), -9),
            (t["faz_l"] + 0.15, C.sad_trombone(), -12), (t["faz_l"] + 0.6, _rain(t["fim"] - t["faz_l"] - 0.6), -28),
            (t["l_de"], P.ding(1568.0), -14), (t["eco"] - 0.1, C.applause(t["fim"] - t["eco"] + 0.2), -11)]
    return out
