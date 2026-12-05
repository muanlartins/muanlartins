"""Terapia (2026-12-04), redone after Luan's review (12-05: "o framing da minha câmera não faz sentido nenhum, muito
menos o de baixo mostrando o paciente. Não tem praticamente edição nenhuma"): his camera big and centred with the
Freud costume, the scene shown only in two deliberate full-width moments (the diploma, the first patient on the
divã), and a gag every couple of seconds.

- Hook: "Ah, porque você é um pão!" with MEU 1º PACIENTE ERA UM PÃO, a loaf popping, then a VHS rewind.
- The disclaimer (SEM LICENÇA stamped), "mas eu tenho um divã, uma estante, um certificado" as polaroids of the
  consultório, "diploma" on the diploma itself, stamped 100% VÁLIDO (confia).
- Session 1, the Pão: the scene and its first patient, his message as a card, the patient's file (FICHA DO
  PACIENTE, his fan's own head from the live), "o que isso sequer significa?" with question marks, PÃO stamped as the
  diagnosis, the camera toasting while he says "passou muito tempo na airfryer" and an oven's ding.
- Session 2, the tantrum: the Pão's threat as a card, MOMENTO TERAPIA slammed, the girl and her iPhone 18 (a phone
  popping at each "18"), the lesson as BIRRA → iPHONE 18, NÃO with a buzzer, the cats (MODO IGNORAR, a heart
  cracking, a cat's "miau"), Leila's "Aí eu não concordo", CARA DE PAU on a plank with a knock, a prescription for
  the cats, "barriguinhas de verme" a jelly wobble and a boing, CULPADA with the gavel, SESSÃO ENCERRADA with
  applause.
(Luan, 12-05: no bug talk: Freud not switching on, fans overlapping on the couch.)
"""
import importlib.util
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203", "2026-12-03-comum.py")
P, S = C.P, C.S

# the stretches, in the roteiro's order
# (his pauses cut out of the Pão's bit: "o… que… que isso sequer significa", "pão! … passou … no forno")
(HOOK, AVISO1, AVISO2, AVISO3, DIVA, ESTANTE, DIPLOMA, CENA, QUEIXA, QUEIXA2, SIGNIFICA, SIG2, SIG3, PAO, PAO2, PAO3,
 AMEACA, TERAPIA, POIS, PROBLEMA, MERCADO, IPHONE, CEDE, SINAL, CONSEGUE, NAO, GATAS, OUSEJA, CARA, CARA2, APOSTO, VERME,
 CULPA, ENTENDO, FIM) = range(35)

TOP = 400  # the camera's block: full width, from here down
BLOCK = 1.32  # its zoom over destaque's 1080×840 (the middle 818 px of it, so a 1080×1109 block)
TOPZONE = 235  # the middle of the strip above it: titles, cards, slips
LIVE = ("Lives", "2026-12-04", "13-00-16 Live.mp4")


# ---------------------------------------------------------------------------------------------------- setup


def _live_frame(second):
    path = S["ctx"].VIDEOS.joinpath(*LIVE)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{second:.3f}", "-i", str(path), "-frames:v", "1",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3)


def _bg(ctx):
    """The live's Klein with its lattice, the whole frame tall (destaque's palco, 1080×1920)."""
    W, H = ctx.W, ctx.H
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    y, x = y / H - 0.5, x / W - 0.5
    glow = np.clip(1 - np.sqrt((x * 1.1) ** 2 + (y * 1.0) ** 2) * 1.5, 0, 1)[..., None]
    dark, klein = np.array((0, 20, 71), np.float32), np.array((0, 47, 167), np.float32)
    img = dark * (1 - glow) + klein * glow
    k = np.mgrid[0:H, 0:W]
    lattice = (((k[0] + k[1]) % 44 < 2) | ((k[0] - k[1]) % 44 < 2))[..., None]
    return np.where(lattice, img * 0.9 + 255 * 0.1, img).astype(np.uint8)


def setup(ctx):
    C.setup(ctx)
    T = C.T
    S["bg"] = _bg(ctx)
    S["starts"] = list(ctx.clock.starts)
    a, b = _live_frame(4223.0), _live_frame(4262.0)
    S["hook"] = (0.0, ctx.clock.starts[HOOK + 1], ctx.title_sprite(["MEU 1º PACIENTE", "ERA UM PÃO"], 96))
    S["pao_at"] = [(T(4275.7, HOOK), ctx.clock.starts[HOOK + 1]), (T(4275.7, PAO), ctx.clock.starts[PAO3 + 1])]
    S["loaf"] = _loaf()
    # the disclaimer
    S["sem_licenca"] = (T(4214.8, AVISO3), ctx.clock.starts[AVISO3 + 1],
                        P.stamp_sprite(["SEM LICENÇA"], color=(214, 32, 40), size=110, angle=-6))
    S["letras"] = (T(4210.46, AVISO1), ctx.clock.starts[AVISO3 + 1], _fine_print(ctx))
    S["freud"] = T(4219.5, DIVA)
    # the polaroids: the divã with its patient, the camera's bookshelf, the diploma
    S["polaroids"] = [(T(4220.34, DIVA), _polaroid(a[560:1080, 520:1500], "DIVÃ", -7), 200),
                      (T(4222.12, ESTANTE), _polaroid(b[84:394, 58:468], "ESTANTE", 5), 540),
                      (T(4223.24, ESTANTE), _polaroid(a[0:250, 1040:1390], "CERTIFICADO", -4), 880)]
    S["polaroids_end"] = ctx.clock.starts[DIPLOMA]
    S["valido"] = (T(4226.85, DIPLOMA), ctx.clock.starts[DIPLOMA + 1],
                   P.stamp_sprite(["100% VÁLIDO", "(CONFIA)"], color=(214, 32, 40), size=104, angle=8))
    # session 1
    S["paciente"] = (ctx.clock.starts[CENA] + 0.25, ctx.clock.starts[CENA + 1],
                     P.label_plate("PACIENTE Nº 1|pao_919", 64))
    S["cards"] = [
        (ctx.clock.starts[QUEIXA] + 0.05, ctx.clock.starts[QUEIXA2 + 1] - 0.05,
         C.chat_card("pao_919", "to me sentindo meio massivo hoje, sei la parece que minha massa ta aumentando e "
                     "minha casca ta meio dura...", width=1000)),
        (ctx.clock.starts[AMEACA] + 0.05, ctx.clock.starts[AMEACA + 1],
         C.chat_card("pao_919", "se tu nao for x1 comigo vou deita no chao e fazer birra kkkkk", width=1000)),
        (ctx.clock.starts[OUSEJA] + 0.05, ctx.clock.starts[OUSEJA + 1] - 0.05,
         C.chat_card("Leila_M_30", "Aí eu não concordo", width=900)),
    ]
    S["ficha"] = (ctx.clock.starts[SIGNIFICA], ctx.clock.starts[PAO3 + 1], _ficha(ctx, a[560:900, 620:1020]))
    S["diagnostico"] = (T(4275.7, PAO), P.stamp_sprite(["PÃO"], color=(214, 32, 40), size=120, angle=-10))
    S["significa"] = T(4266.31, SIGNIFICA)
    S["forno"] = (T(4276.63, PAO2), T(4279.4, PAO3), ctx.clock.starts[PAO3 + 1])
    S["tostado"] = P.stamp_sprite(["TOSTADO"], color=(150, 70, 10), size=90, angle=7)
    # session 2
    S["terapia"] = (T(9402.91, TERAPIA), ctx.clock.starts[TERAPIA + 1],
                    ctx.title_sprite(["MOMENTO", "TERAPIA"], 150))
    S["confete"] = P.confetti_plan(np.random.default_rng(9), 90, T(9402.91, TERAPIA), 60, 1020, 1520, burst=True)
    S["sessoes"] = [(ctx.clock.starts[CENA] + 0.3, ctx.clock.starts[AMEACA], P.label_plate("SESSÃO 1 · O PÃO", 44)),
                    (ctx.clock.starts[PROBLEMA], ctx.clock.length, P.label_plate("SESSÃO 2 · A BIRRA", 44))]
    S["reencenacao"] = (ctx.clock.starts[IPHONE], ctx.clock.starts[IPHONE + 1],
                        P.label_plate("REENCENAÇÃO DRAMÁTICA", 52, fill=(214, 32, 40), ink=ctx.cores["branco"]))
    S["phones"] = [(T(s, IPHONE), x, ang) for s, x, ang in ((9548.15, 170, -14), (9549.22, 910, 12),
                                                            (9550.43, 540, -4))]
    S["phone"] = _phone(ctx)
    S["equacao"] = [(T(9558.53, CEDE), P.label_plate("BIRRA", 70, fill=(214, 32, 40), ink=ctx.cores["branco"]), 250),
                    (T(9562.67, SINAL), _arrow(), 540),
                    (T(9567.98, CONSEGUE), P.label_plate("iPHONE 18", 70), 830)]
    S["equacao_end"] = ctx.clock.starts[NAO]
    S["nao"] = (T(9576.05, NAO), ctx.clock.starts[NAO + 1],
                P.stamp_sprite(["NÃO."], color=(214, 32, 40), size=170, angle=-5))
    S["ignorar"] = (T(9582.04, GATAS), ctx.clock.starts[GATAS + 1],
                    P.label_plate("MODO IGNORAR: ON", 56, fill=ctx.cores["noite"], ink=ctx.cores["branco"]))
    S["coracao"] = (T(9583.0, GATAS), ctx.clock.starts[GATAS + 1], _heart_sprites())
    S["gato"] = (T(9583.98, GATAS), ctx.clock.starts[GATAS + 1], _cat(ctx))
    S["pau"] = (T(9617.58, CARA2), ctx.clock.starts[CARA2 + 1], _plank(ctx, "CARA DE PAU"))
    S["receita"] = (T(9620.6, APOSTO), ctx.clock.starts[VERME + 1],
                    _receita_text(ctx, ["Gatas: MENOS RAÇÃO", "Tia Leila: MENOS PIEDADE"], -4))
    S["verme"] = T(9626.57, VERME)
    S["culpada"] = (T(9628.08, CULPA), ctx.clock.starts[CULPA + 1] + 0.6,
                    P.stamp_sprite(["CULPADA"], color=(214, 32, 40), size=150, angle=7))
    S["entendo"] = (ctx.clock.starts[ENTENDO], ctx.clock.starts[ENTENDO + 1])
    S["encerrada"] = (T(9633.6, FIM), ctx.clock.length,
                      _receita_stamp(ctx, ["SESSÃO", "ENCERRADA"], (0, 47, 167), -5))
    S["busy"] = ([(a, b + 0.3) for a, b, _ in S["cards"]] +
                 [(S[n][0], S[n][1] + 0.1) for n in ("hook", "sem_licenca", "valido", "paciente", "ficha", "terapia",
                                                     "reencenacao", "nao", "ignorar", "pau", "receita", "culpada",
                                                     "encerrada")] +
                 [(S["polaroids"][0][0], S["polaroids_end"]), (S["equacao"][0][0], S["equacao_end"])])
    S["reparo"] = _repair_starts(ctx)
    S["confete_fim"] = P.confetti_plan(np.random.default_rng(4), 80, T(9633.85, FIM), 60, 1020, 1520, burst=True)


# ---------------------------------------------------------------------------------------------------- the sprites


def _loaf(w=330):
    """A bread loaf: a golden dome with a darker crust, three diagonal cuts and a shine."""
    im, d = P.pil_rgba(w, int(w * 0.62))
    h = im.height
    d.rounded_rectangle((8, h * 0.28, w - 8, h - 8), radius=int(h * 0.3), fill=(150, 82, 30, 255))
    d.ellipse((8, 8, w - 8, h * 0.95), fill=(150, 82, 30, 255))
    d.ellipse((22, 20, w - 22, h * 0.86), fill=(214, 140, 62, 255))
    for i in range(3):
        x = w * (0.28 + 0.22 * i)
        d.line((x - 26, h * 0.62, x + 26, h * 0.22), fill=(246, 214, 150, 255), width=16)
    d.ellipse((w * 0.18, h * 0.16, w * 0.38, h * 0.3), fill=(255, 236, 190, 150))
    return np.array(P.shadowed(im))


def _fine_print(ctx):
    font = ctx.grotesk(34)
    text = "*NÃO É PSICÓLOGO. NÃO TEM LICENÇA. TEM UM DIVÃ."
    w = P.text_w(font, text) + 56
    im, d = P.pil_rgba(w, 64)
    ctx.plate(d, 0, 0, w, 64, ctx.cores["noite"] + (215,))
    d.text((28, 32), text, font=font, fill=ctx.cores["branco"] + (255,), anchor="lm")
    return np.array(im)


def _polaroid(photo, caption, angle, w=290):
    ctx = S["ctx"]
    ph = Image.fromarray(np.ascontiguousarray(photo))
    ph = ph.resize((w, round(ph.height * w / ph.width)), Image.LANCZOS)
    if ph.height > 230:
        top = (ph.height - 230) // 2
        ph = ph.crop((0, top, w, top + 230))
    pad = 16
    im, d = P.pil_rgba(w + 2 * pad, ph.height + pad + 62)
    d.rectangle((0, 0, im.width, im.height), fill=(250, 248, 240, 255))
    im.paste(ph, (pad, pad))
    d.text((im.width / 2, ph.height + pad + 31), caption, font=ctx.grotesk(34), fill=(30, 30, 40, 255), anchor="mm")
    im = im.rotate(angle, expand=True, resample=Image.BICUBIC)
    return np.array(P.shadowed(im))


def _ficha(ctx, photo):
    """The patient's file: cream card, his fan's head from the live on the left, the fields on the right, the
    diagnosis left blank for the stamp."""
    w, h = 1000, 300
    im, d = P.pil_rgba(w, h)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 16, fill=(250, 246, 234, 255))
    d.rectangle((0, 0, w, 58), fill=ctx.cores["klein"] + (255,))
    d.text((24, 29), "FICHA DO PACIENTE", font=ctx.grotesk(36), fill=ctx.cores["branco"] + (255,), anchor="lm")
    d.text((w - 24, 29), "Dr. muanlartins", font=ctx.grotesk(28), fill=ctx.cores["klein_claro"] + (255,), anchor="rm")
    ph = Image.fromarray(np.ascontiguousarray(photo)).resize((250, 212), Image.LANCZOS)
    im.paste(ph, (20, 74))
    d.rectangle((20, 74, 270, 286), outline=(30, 30, 40, 255), width=3)
    lab, val = ctx.grotesk(30), ctx.grotesk(38)
    ink, soft = (20, 24, 40, 255), (0, 47, 167, 255)
    rows = [("PACIENTE", "pao_919"), ("QUEIXA", "massa aumentando, casca dura"), ("DIAGNÓSTICO", "")]
    for i, (k, v) in enumerate(rows):
        y = 92 + i * 68
        d.text((300, y), k, font=lab, fill=soft)
        if v:
            d.text((300, y + 28), v, font=val, fill=ink)
    d.line((300, 92 + 2 * 68 + 74, w - 40, 92 + 2 * 68 + 74), fill=(20, 24, 40, 120), width=2)
    return np.array(P.shadowed(im))


def _phone(ctx):
    """An original phone: a dark rounded body, a notch, a Klein screen with a big 18."""
    w, h = 210, 400
    im, d = P.pil_rgba(w, h)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 38, fill=(24, 24, 30, 255))
    d.rounded_rectangle((12, 12, w - 13, h - 13), 30, fill=ctx.cores["klein"] + (255,))
    d.rounded_rectangle((w / 2 - 40, 22, w / 2 + 40, 44), 11, fill=(24, 24, 30, 255))
    d.text((w / 2, h / 2 + 10), "18", font=ctx.grotesk(130), fill=ctx.cores["branco"] + (255,), anchor="mm")
    return np.array(P.shadowed(im))


def _arrow():
    im, d = P.pil_rgba(170, 110)
    d.rectangle((10, 42, 110, 68), fill=(250, 248, 240, 255))
    d.polygon([(100, 12), (160, 55), (100, 98)], fill=(250, 248, 240, 255))
    return np.array(P.shadowed(im))


def _heart_sprites(s=150):
    """A red heart, whole and cracked in two (each half its own sprite, to fall apart)."""
    def heart():
        im, d = P.pil_rgba(s, s)
        d.ellipse((4, 10, s / 2 + 6, s / 2 + 22), fill=(214, 32, 40, 255))
        d.ellipse((s / 2 - 6, 10, s - 4, s / 2 + 22), fill=(214, 32, 40, 255))
        d.polygon([(8, s / 2), (s - 8, s / 2), (s / 2, s - 6)], fill=(214, 32, 40, 255))
        return im
    whole = heart()
    crack = [(s / 2, 18), (s / 2 - 12, 50), (s / 2 + 10, 74), (s / 2 - 8, 102), (s / 2 + 4, s)]
    left_mask, right_mask = Image.new("L", (s, s)), Image.new("L", (s, s))
    ImageDraw.Draw(left_mask).polygon([(0, 0)] + crack + [(0, s)], fill=255)
    ImageDraw.Draw(right_mask).polygon([(s, 0)] + crack + [(s, s)], fill=255)
    left, right = Image.new("RGBA", (s, s)), Image.new("RGBA", (s, s))
    left.paste(whole, (0, 0), left_mask)
    right.paste(whole, (0, 0), right_mask)
    return [np.array(P.shadowed(x)) for x in (whole, left, right)]


def _cat(ctx):
    """An original cartoon cat's head, big sad eyes, with a "miau" bubble."""
    w, h = 520, 330
    im, d = P.pil_rgba(w, h)
    fur, dark = (150, 150, 160, 255), (60, 60, 70, 255)
    cx, cy, r = 130, 200, 110
    d.polygon([(cx - 100, cy - 40), (cx - 80, cy - 150), (cx - 20, cy - 90)], fill=fur, outline=dark)
    d.polygon([(cx + 100, cy - 40), (cx + 80, cy - 150), (cx + 20, cy - 90)], fill=fur, outline=dark)
    d.ellipse((cx - r, cy - r + 10, cx + r, cy + r - 10), fill=fur, outline=dark, width=4)
    for ex in (-42, 42):
        d.ellipse((cx + ex - 30, cy - 46, cx + ex + 30, cy + 18), fill=(250, 250, 250, 255), outline=dark, width=3)
        d.ellipse((cx + ex - 20, cy - 30, cx + ex + 20, cy + 14), fill=(20, 20, 26, 255))
        d.ellipse((cx + ex - 12, cy - 26, cx + ex, cy - 14), fill=(255, 255, 255, 255))
        d.ellipse((cx + ex + 4, cy - 6, cx + ex + 10, cy), fill=(255, 255, 255, 255))
    d.polygon([(cx - 10, cy + 30), (cx + 10, cy + 30), (cx, cy + 42)], fill=(230, 130, 150, 255))
    d.arc((cx - 24, cy + 36, cx, cy + 60), 0, 180, fill=dark, width=3)
    d.arc((cx, cy + 36, cx + 24, cy + 60), 0, 180, fill=dark, width=3)
    for s in (-1, 1):
        for dy in (-6, 10):
            d.line((cx + s * 30, cy + 40 + dy / 2, cx + s * 100, cy + 30 + dy), fill=dark, width=3)
    # the bubble
    bx0, by0, bx1, by1 = 270, 30, 510, 150
    d.rounded_rectangle((bx0, by0, bx1, by1), 40, fill=(255, 255, 255, 255), outline=dark, width=4)
    d.polygon([(bx0 + 20, by1 - 30), (bx0 - 40, by1 + 30), (bx0 + 60, by1 - 4)], fill=(255, 255, 255, 255))
    d.text(((bx0 + bx1) / 2, (by0 + by1) / 2), "miau", font=ctx.grotesk(64), fill=(20, 20, 26, 255), anchor="mm")
    return np.array(P.shadowed(im))


def _plank(ctx, text):
    """A wooden plank with the words burnt in: "cara de pau", taken at its word."""
    w, h = 760, 180
    rng = np.random.default_rng(3)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    grain = np.sin(y / 5.0 + 3 * np.sin(x / 90.0) + rng.uniform(0, 6)) * 0.5 + 0.5
    base = np.array((176, 116, 62), np.float32) * (0.82 + 0.18 * grain[..., None])
    knot = np.exp(-(((x - 600) / 40) ** 2 + ((y - 60) / 18) ** 2))[..., None]
    base = base * (1 - 0.35 * knot)
    rgba = np.dstack([base.clip(0, 255).astype(np.uint8), np.full((h, w), 255, np.uint8)])
    im = Image.fromarray(rgba, "RGBA")
    mask = Image.new("L", (w, h))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), 18, fill=255)
    im.putalpha(mask)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 18, outline=(90, 50, 20, 255), width=6)
    for nx in (30, w - 30):
        d.ellipse((nx - 10, h / 2 - 10, nx + 10, h / 2 + 10), fill=(70, 70, 76, 255))
    d.text((w / 2 + 3, h / 2 + 4), text, font=ctx.grotesk(96), fill=(60, 30, 10, 160), anchor="mm")
    d.text((w / 2, h / 2), text, font=ctx.grotesk(96), fill=(70, 36, 12, 255), anchor="mm")
    im = im.rotate(-4, expand=True, resample=Image.BICUBIC)
    return np.array(P.shadowed(im))


def _slip(ctx, w, body_h):
    im, d = P.pil_rgba(w, body_h + 86)
    d.rounded_rectangle((0, 0, w - 1, im.height - 1), 14, fill=(250, 246, 234, 255))
    d.line((40, 66, w - 40, 66), fill=(0, 47, 167, 120), width=2)
    d.text((w / 2, 38), "RECEITUÁRIO · Dr. muanlartins", font=ctx.grotesk(30), fill=(0, 47, 167, 255), anchor="mm")
    return im, d


def _receita_text(ctx, lines, angle):
    font = ctx.grotesk(46)
    w = max(P.text_w(font, ("Rx  " if i == 0 else "      ") + x) for i, x in enumerate(lines)) + 130
    im, d = _slip(ctx, max(w, 640), 66 * len(lines) + 20)
    for i, line in enumerate(lines):
        d.text((50, 96 + i * 66), ("Rx  " if i == 0 else "      ") + line, font=font, fill=(20, 24, 40, 255))
    im = im.rotate(angle, expand=True, resample=Image.BICUBIC)
    return np.array(P.shadowed(im))


def _receita_stamp(ctx, lines, color, angle):
    stamp = Image.fromarray(P.stamp_sprite(lines, color=color, size=120, angle=0))
    im, d = _slip(ctx, stamp.width + 90, stamp.height + 30)
    im.alpha_composite(stamp, ((im.width - stamp.width) // 2, 80))
    im = im.rotate(angle, expand=True, resample=Image.BICUBIC)
    return np.array(P.shadowed(im))


# ---------------------------------------------------------------------------------------------------- the picture


def _repair_starts(ctx):
    """{frame: camera picture}: a costume stretch's first or last frame or two come out without the costume
    (hd_camera's overlay waits for the live's first frame, the live's piece ends a frame early), Câmera.mkv's Klein
    flashing in at the cut: they take the nearest frame of the stretch with it. Its Klein shows where the
    consultório's shelf should be."""
    def decode(vf, size):
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(ctx.work / "limpo.mp4"), "-vf", vf, "-f", "rawvideo",
                              "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        while len(raw := p.stdout.read(size)) == size:
            yield raw
        p.wait()
    raw = [float(np.frombuffer(x, np.uint8).reshape(-1, 3)[:, 2].mean())
           - float(np.frombuffer(x, np.uint8).reshape(-1, 3)[:, 0].mean()) > 60
           for x in decode("crop=140:160:140:60", 140 * 160 * 3)]
    take = {}  # frame → the frame it takes
    for k, (start, t) in enumerate(zip(ctx.clock.starts, ctx.roteiro["trechos"])):
        if t["camera"] != "conversa" or t.get("filtro") is False or t.get("baixo") not in (None, "palco"):
            continue
        n0, n1 = int(round(start * ctx.FPS)), min(len(raw), int(round(ctx.clock.starts[k + 1] * ctx.FPS)))
        good = next((n for n in range(n0, min(n1, n0 + 10)) if not raw[n]), None)
        if good is not None:
            take.update({n: good for n in range(n0, good)})
        good = next((n for n in range(n1 - 1, max(n0, n1 - 10), -1) if not raw[n]), None)
        if good is not None:
            take.update({n: good for n in range(good + 1, n1)})
    wanted = set(take.values())
    pictures = {n: np.frombuffer(x, np.uint8).reshape(ctx.CAM_H, ctx.W, 3).copy()
                for n, x in enumerate(decode(f"crop={ctx.W}:{ctx.CAM_H}:0:0", ctx.W * ctx.CAM_H * 3)) if n in wanted}
    print(f"  terapia: {len(take)} quadros sem o figurino trocados")
    return {n: pictures[m] for n, m in take.items()}


def _stretch(o):
    starts = S["starts"]
    return max(i for i, s in enumerate(starts[:-1]) if s <= o + 1e-6)


def _warp(img, z, cx, cy, sy=1.0):
    h, w = img.shape[:2]
    m = np.float32([[z, 0, (1 - z) * cx], [0, z * sy, (1 - z * sy) * cy]])
    return cv2.warpAffine(img, m, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT101)


def _block(f, k, o, ctx):
    """The picture of the moment, full width: his camera (destaque's top, its middle zoomed to 1080×1109), or the
    scene's square (the first patient), or the diploma."""
    if k == CENA:
        sq = f[ctx.CAM_H:].copy()
        x = (o - ctx.clock.starts[CENA]) / (ctx.clock.starts[CENA + 1] - ctx.clock.starts[CENA])
        return _warp(sq, 1 + 0.22 * P.ease_out(min(1.0, x * 1.1)), 400, 760)
    if k == DIPLOMA:
        part = f[ctx.CAM_H + 159:ctx.CAM_H + 921]
        x = (o - ctx.clock.starts[DIPLOMA]) / (ctx.clock.starts[DIPLOMA + 1] - ctx.clock.starts[DIPLOMA])
        part = _warp(part, 1.05 + 0.12 * x, 540, 380)
        out = np.zeros((1109, 1080, 3), np.uint8)
        out[:] = (8, 18, 60)
        y = (1109 - part.shape[0]) // 2
        out[y:y + part.shape[0]] = part
        return out
    cam = f[:ctx.CAM_H]
    w = int(round(ctx.W / BLOCK))
    x0 = (ctx.W - w) // 2
    return cv2.resize(cam[:, x0:x0 + w], (ctx.W, int(round(ctx.CAM_H * BLOCK))), interpolation=cv2.INTER_CUBIC)


def antes(f, o, ctx):
    k = _stretch(o)
    fix = S["reparo"].get(int(round(o * ctx.FPS)))
    if fix is not None:
        f[:ctx.CAM_H] = fix
    blk = _block(f, k, o, ctx)
    # "passou muito tempo na airfryer, no forno": the camera toasting
    t0, t1, end = S["forno"]
    if k in (PAO2, PAO3) and o >= t0:
        x = min(1.0, (o - t0) / (t1 - t0))
        warm = blk.astype(np.float32) * np.array((1.0, 0.82, 0.58), np.float32) * (1 - 0.12 * x)
        blk = (blk.astype(np.float32) * (1 - 0.75 * x) + warm * 0.75 * x).clip(0, 255).astype(np.uint8)
    # "barriguinhas de verme": a jelly wobble
    v = o - S["verme"]
    if 0 <= v < 0.7:
        sy = 1 + 0.07 * math.sin(2 * math.pi * 6 * v) * math.exp(-v / 0.18)
        blk = _warp(blk, 1.0 + max(0.0, 1 - sy) * 0.5 + 0.01, ctx.W / 2, blk.shape[0], sy / (1.01))
    # "tô te entendendo": suspicion, a vignette closing in
    e0, e1 = S["entendo"]
    if e0 <= o < e1:
        x = min(1.0, (o - e0) / 0.5)
        h, w = blk.shape[:2]
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        r = np.sqrt(((xx - w / 2) / (w * 0.55)) ** 2 + ((yy - h * 0.45) / (h * 0.55)) ** 2)
        dim = 1 - 0.65 * x * np.clip((r - 0.55) / 0.45, 0, 1)
        blk = (blk.astype(np.float32) * dim[..., None]).astype(np.uint8)
    out = S["bg"].copy()
    y = TOP + (1109 - blk.shape[0]) // 2
    out[y:y + blk.shape[0]] = blk
    out[y - 6:y] = ctx.cores["branco"]
    out[y + blk.shape[0]:y + blk.shape[0] + 6] = ctx.cores["branco"]
    # the hook's end: a VHS rewind into the start of the story
    r = o - (ctx.clock.starts[HOOK + 1] - 0.32)
    if k == HOOK and r >= 0:
        _rewind(out, r / 0.32, o)
    f[:] = out
    return f


def _rewind(f, x, o):
    rng = np.random.default_rng(int(o * 60))
    g = f.astype(np.float32).mean(axis=2, keepdims=True)
    f[:] = (f * (1 - 0.6 * x) + g * 0.6 * x).astype(np.uint8)
    for _ in range(int(6 + 14 * x)):
        y = rng.integers(0, f.shape[0] - 30)
        hgt = rng.integers(6, 30)
        f[y:y + hgt] = np.roll(f[y:y + hgt], int(rng.integers(-80, 80)), axis=1)
        f[y:y + 3] = 235
    im, d = P.pil_rgba(260, 130)
    for i in range(2):
        d.polygon([(120 + i * 110, 10), (120 + i * 110, 120), (10 + i * 110, 65)], fill=(255, 255, 255, 255))
    P.blit(f, np.array(im), 540, 960, 1.0, min(1.0, x * 3))


def depois(f, o, ctx):
    k = _stretch(o)
    # chapter labels, only while the strip above the camera is free
    if not any(a <= o < b for a, b in S["busy"]):
        for t0, t1, spr in S["sessoes"]:
            if t0 <= o < t1 and k != TERAPIA:
                P.blit(f, spr, ctx.W / 2, 70, 1.0, min(1.0, (o - t0) / 0.2))
    # hook
    t0, t1, spr = S["hook"]
    if t0 <= o < t1:
        x = o - t0
        sc = 1.5 - 0.5 * P.ease_out(x / 0.12) if x < 0.12 else 1.0
        P.blit(f, spr, ctx.W / 2, TOPZONE, sc, min(1.0, x / 0.06 + 0.4))
    for t, k_end in S["pao_at"]:
        x = o - t
        if 0 <= x and o < k_end:
            sc = 0.3 + 0.7 * P.back(min(1.0, x / 0.2))
            P.blit(f, S["loaf"], 860, TOP + 880, sc, 1.0, -12 + 4 * math.sin(o * 9))
    # the disclaimer
    t0, t1, spr = S["letras"]
    if t0 <= o < t1:
        P.blit(f, spr, ctx.W / 2, 1625, 1.0, min(1.0, (o - t0) / 0.15))
    t0, t1, spr = S["sem_licenca"]
    if t0 <= o < t1 + 0.05:
        P.stamp_in(f, spr, ctx.W / 2, TOPZONE, o, t0)
    for t0, spr, x in S["polaroids"]:
        if t0 <= o < S["polaroids_end"]:
            a = o - t0
            P.blit(f, spr, x, TOPZONE - 20 * (1 - P.ease_out(a / 0.2)), 0.6 + 0.4 * P.back(min(1.0, a / 0.2)),
                   min(1.0, a / 0.08))
    t0, t1, spr = S["valido"]
    if t0 <= o < t1 + 0.05:
        P.stamp_in(f, spr, 760, TOP + 860, o, t0)
    t0, t1, spr = S["paciente"]
    if t0 <= o < t1:
        P.blit(f, spr, ctx.W / 2, TOPZONE + 30, 0.8 + 0.2 * P.back(min(1.0, (o - t0) / 0.2)),
               min(1.0, (o - t0) / 0.1))
    # cards
    for t0, t1, spr in S["cards"]:
        C.card_in(f, spr, ctx.W / 2, TOPZONE, o, t0, t1)
    # the patient's file and its diagnosis
    t0, t1, spr = S["ficha"]
    if t0 <= o < t1:
        x = o - t0
        P.blit(f, spr, ctx.W / 2, TOPZONE - 30 * (1 - P.ease_out(x / 0.25)), 1.0, min(1.0, x / 0.12))
        d0, stamp = S["diagnostico"]
        if o >= d0:
            P.stamp_in(f, stamp, 760, TOPZONE + 75, o, d0, 0.62)
    s0 = S["significa"]
    if k in (SIGNIFICA, SIG2, SIG3) and o >= s0:
        q = ctx.grotesk(190)
        for i, (x, y, ang) in enumerate(((150, TOP + 380, 12), (930, TOP + 330, -14), (880, TOP + 760, 8))):
            a = o - s0 - 0.3 * i
            if a < 0:
                continue
            im, d = P.pil_rgba(160, 230)
            d.text((80, 115), "?", font=q, fill=(255, 255, 255, 255), anchor="mm", stroke_width=8,
                   stroke_fill=ctx.cores["klein_escuro"] + (255,))
            P.blit(f, np.array(im), x, y + 8 * math.sin(o * 6 + i), 0.4 + 0.6 * P.back(min(1.0, a / 0.2)), 1.0,
                   ang)
    t0, t1, end = S["forno"]
    if k == PAO3 and o >= t1:
        P.stamp_in(f, S["tostado"], 250, TOP + 860, o, t1, 0.9)
    # MOMENTO TERAPIA
    t0, t1, spr = S["terapia"]
    if t0 <= o < t1 + 0.1:
        x = o - t0
        sc = 2.2 - 1.2 * P.ease_out(x / 0.1) if x < 0.1 else 1 + 0.03 * math.exp(-(x - 0.1) * 10) * math.cos(x * 50)
        P.blit(f, spr, ctx.W / 2, TOP + 520, sc, min(1.0, x / 0.04 + 0.3))
        P.draw_confetti(f, o, S["confete"])
    # the iPhone 18
    t0, t1, spr = S["reencenacao"]
    if t0 <= o < t1:
        P.blit(f, spr, ctx.W / 2, 90, 1.0, min(1.0, (o - t0) / 0.12))
        for p0, x, ang in S["phones"]:
            a = o - p0
            if a >= 0:
                P.blit(f, S["phone"], x, TOP + 820 - 30 * P.ease_out(min(1.0, a / 0.2)),
                       0.3 + 0.55 * P.back(min(1.0, a / 0.18)), 1.0, ang + 5 * math.sin(o * 14 + x))
    # the lesson: BIRRA → iPHONE 18
    for t0, spr, x in S["equacao"]:
        if t0 <= o < S["equacao_end"]:
            a = o - t0
            P.blit(f, spr, x, TOPZONE + 10, 0.5 + 0.5 * P.back(min(1.0, a / 0.2)), min(1.0, a / 0.08))
    t0, t1, spr = S["nao"]
    if t0 <= o < t1 + 0.05:
        P.stamp_in(f, spr, ctx.W / 2, TOPZONE, o, t0)
    # the cats
    t0, t1, spr = S["ignorar"]
    if t0 <= o < t1:
        P.blit(f, spr, ctx.W / 2, TOPZONE - 40, 0.8 + 0.2 * P.back(min(1.0, (o - t0) / 0.2)),
               min(1.0, (o - t0) / 0.1))
    t0, t1, (whole, left, right) = S["coracao"]
    if t0 <= o < t1:
        a = o - t0
        if a < 0.45:
            P.blit(f, whole, 170, TOP + 300, (1 + 0.12 * abs(math.sin(a * 14))) * min(1.0, 0.4 + a / 0.1), 1.0)
        else:
            s = a - 0.45
            P.blit(f, left, 170 - 30 * s - 4, TOP + 300 + 600 * s * s, 1.0, max(0.0, 1 - s / 0.8), -20 * s)
            P.blit(f, right, 170 + 30 * s + 4, TOP + 300 + 700 * s * s, 1.0, max(0.0, 1 - s / 0.8), 24 * s)
    t0, t1, spr = S["gato"]
    if t0 <= o < t1 + 0.1:
        a = o - t0
        P.blit(f, spr, 790, TOP + 880 - 40 * (1 - P.ease_out(min(1.0, a / 0.2))),
               0.4 + 0.6 * P.back(min(1.0, a / 0.2)), min(1.0, a / 0.06))
    # the verdict
    t0, t1, spr = S["pau"]
    if t0 <= o < t1:
        a = o - t0
        P.blit(f, spr, ctx.W / 2, TOPZONE + 10 + 4 * math.sin(a * 40) * math.exp(-a / 0.15),
               1.6 - 0.6 * P.ease_out(min(1.0, a / 0.1)), min(1.0, a / 0.05 + 0.3))
    t0, t1, spr = S["receita"]
    if t0 <= o < t1:
        a = o - t0
        P.blit(f, spr, ctx.W / 2, TOPZONE + 10 - 40 * (1 - P.ease_out(min(1.0, a / 0.25))), 1.0,
               min(1.0, a / 0.12))
    t0, t1, spr = S["culpada"]
    if t0 <= o < t1:
        P.stamp_in(f, spr, ctx.W / 2, TOPZONE, o, t0)
    t0, t1, spr = S["encerrada"]
    if t0 <= o < t1 + 0.1:
        P.stamp_in(f, spr, ctx.W / 2, TOPZONE + 10, o, t0, 0.85)
        P.draw_confetti(f, o, S["confete_fim"])
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def sons(ctx):
    T = C.T
    out = [(S["hook"][0], P.whoosh(0.35), -14),
           (S["pao_at"][0][0] - 0.02, P.boing(0.45), -13),
           (ctx.clock.starts[HOOK + 1] - 0.34, _rewind_sound(), -10),
           (S["sem_licenca"][0], _thud(), -6),
           (S["freud"] - 0.1, _choir(), -13),
           (S["valido"][0], _thud(), -7),
           (S["paciente"][0], P.ping(), -14),
           (S["ficha"][0], _paper(), -12),
           (S["significa"], P.question(), -12),
           (S["diagnostico"][0], _thud(), -6),
           (S["forno"][1] + 0.05, _oven_ding(), -9),
           (S["terapia"][0] + 0.2, _choir(1.4), -14),
           (S["nao"][0], P.buzzer(0.5), -12),
           (S["ignorar"][0], _toggle(), -11),
           (S["coracao"][0] + 0.45, _crack(), -9),
           (S["gato"][0] + 0.12, _meow(), -10),
           (S["pau"][0], _knock(), -5),
           (S["receita"][0], _paper(), -12),
           (S["verme"], P.boing(0.6), -10),
           (S["culpada"][0] - 0.02, C.gavel(), -4),
           (S["entendo"][0], _hmm(S["entendo"][1] - S["entendo"][0]), -18),
           (S["encerrada"][0] - 0.02, C.gavel(), -5),
           (S["encerrada"][0] + 0.1, C.applause(2.0), -12)]
    for t0, _x, _ang in S["phones"]:
        out.append((t0, P.pops(2, 0.25, seed=int(t0 * 10)), -12))
    for t0, _spr, _x in S["polaroids"]:
        out.append((t0 - 0.02, _shutter(), -10))
    for t0, _spr, _x in S["equacao"]:
        out.append((t0, P.ping(), -13))
    for t0, _t1, _spr in S["cards"]:
        out.append((t0, P.ping(), -13))
    return out


def _thud():
    """A rubber stamp hitting the desk: a low knock and a slap of paper."""
    sr = C.SR
    t = np.arange(int(0.35 * sr)) / sr
    low = np.sin(2 * np.pi * np.cumsum(95 + 80 * np.exp(-t / 0.02)) / sr) * C.env(t, 0.002, 0.07)
    rng = np.random.default_rng(1)
    slap = P.band(rng.standard_normal(len(t)).astype(np.float32), 900, 5000) * C.env(t, 0.001, 0.025) * 0.6
    return P.peak1(np.tanh(1.6 * (low + slap)).astype(np.float32))


def _knock():
    """Two knocks on wood."""
    sr = C.SR
    out = np.zeros(int(0.5 * sr), np.float32)
    t = np.arange(int(0.12 * sr)) / sr
    rng = np.random.default_rng(5)
    for at in (0.0, 0.16):
        tone = sum(np.sin(2 * np.pi * f * t) * g for f, g in ((420, 1.0), (980, 0.5), (1730, 0.25)))
        click = P.band(rng.standard_normal(len(t)).astype(np.float32), 1500, 6000) * 0.4
        P.place_in(out, ((tone + click) * C.env(t, 0.0008, 0.022)).astype(np.float32), at)
    return P.peak1(out)


def _shutter():
    sr = C.SR
    out = np.zeros(int(0.2 * sr), np.float32)
    t = np.arange(int(0.03 * sr)) / sr
    rng = np.random.default_rng(8)
    for at, g in ((0.0, 1.0), (0.07, 0.7)):
        P.place_in(out, (P.band(rng.standard_normal(len(t)).astype(np.float32), 2000, 9000) * g *
                         C.env(t, 0.0005, 0.008)).astype(np.float32), at)
    return P.peak1(out)


def _paper(d=0.3):
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    rng = np.random.default_rng(6)
    x = P.band(rng.standard_normal(len(t)).astype(np.float32), 1500, 8000)
    return P.peak1((x * np.sin(np.pi * t / d) ** 2).astype(np.float32))


def _oven_ding():
    """An oven timer's ding: a bright bell, twice."""
    out = np.zeros(int(1.4 * C.SR), np.float32)
    P.place_in(out, P.ding(2093.0, 1.0), 0.0)
    P.place_in(out, 0.7 * P.ding(2093.0, 1.0), 0.32)
    return P.peak1(out)


def _toggle():
    sr = C.SR
    t = np.arange(int(0.08 * sr)) / sr
    out = np.zeros(int(0.2 * sr), np.float32)
    for at, f0 in ((0.0, 1200), (0.06, 1800)):
        P.place_in(out, (np.sin(2 * np.pi * f0 * t) * C.env(t, 0.001, 0.015)).astype(np.float32), at)
    return P.peak1(out)


def _crack():
    """Glass-like crack: a sharp noise burst with a falling ring."""
    sr = C.SR
    t = np.arange(int(0.45 * sr)) / sr
    rng = np.random.default_rng(11)
    burst = P.band(rng.standard_normal(len(t)).astype(np.float32), 2500, 10000) * C.env(t, 0.001, 0.04)
    ring = np.sin(2 * np.pi * np.cumsum(1800 - 900 * t) / sr) * C.env(t, 0.002, 0.12) * 0.4
    return P.peak1((burst + ring).astype(np.float32))


def _meow(d=0.75):
    """A synthesised "miau": a voiced glide up and down through cat-like formants."""
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    f0 = 520 + 300 * np.sin(np.pi * np.clip(t / d * 1.1, 0, 1)) ** 1.5
    ph = 2 * np.pi * np.cumsum(f0) / sr
    src = sum(np.sin(k * ph) / k for k in range(1, 14))
    vowel = np.clip(t / d, 0, 1)
    out = np.zeros(len(t), np.float32)
    for lo, hi, g in ((700, 1400, 1.0), (1400, 2600, 0.6), (2800, 4200, 0.25)):
        out += g * P.band(src.astype(np.float32), lo * (0.7 + 0.5 * float(vowel.mean())), hi)
    env = np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.2)
    return P.peak1((out * env).astype(np.float32))


def _hmm(d):
    """Suspicion: a low drone with a slow pulse."""
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    x = np.sin(2 * np.pi * 73.4 * t) + 0.6 * np.sin(2 * np.pi * 110 * t) + 0.3 * np.sin(2 * np.pi * 146.8 * t)
    env = np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.3) * (0.75 + 0.25 * np.sin(2 * np.pi * 2 * t))
    return P.peak1((x * env).astype(np.float32))


def _rewind_sound(d=0.36):
    """A tape rewinding: a chirpy squeal climbing fast over hiss."""
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    rng = np.random.default_rng(2)
    f0 = 600 + 2600 * (t / d) ** 1.4
    chirp = np.sin(2 * np.pi * np.cumsum(f0 + 120 * np.sin(2 * np.pi * 37 * t)) / sr)
    hiss = P.band(rng.standard_normal(len(t)).astype(np.float32), 2000, 9000) * 0.4
    env = np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.05)
    return P.peak1(((chirp * 0.6 + hiss) * env).astype(np.float32))


def _choir(d=1.6):
    """A soft choir's "aaah" as the doctor's beard comes on: a major chord of breathy voices, swelling and fading."""
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    rng = np.random.default_rng(12)
    x = np.zeros(len(t), np.float32)
    for f0 in (261.63, 329.63, 392.0, 523.25):
        for det in (-0.004, 0.0, 0.005):
            ph = 2 * np.pi * np.cumsum(f0 * (1 + det + 0.004 * np.sin(2 * np.pi * 5.2 * t + rng.uniform(0, 6)))) / sr
            x += sum(np.sin(k * ph) / k ** 1.6 for k in range(1, 7)).astype(np.float32)
    breath = P.band(rng.standard_normal(len(t)).astype(np.float32), 600, 3000) * 0.15
    swell = np.sin(np.pi * np.minimum(1, t / d)) ** 1.5
    x = P.band(x, 200, 3500) + breath
    return P.peak1(x * swell)
