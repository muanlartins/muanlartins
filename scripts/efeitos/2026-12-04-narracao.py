"""Narrando a final (2026-12-04): destaque.py's "extra" for the reel of his first narrated final, the fans' MD5 3v3
(game 5 at 2×2), in the Campeonato scene with the Narrador filter (the booth behind him, the headset).

The story, in five stretches: "quem ganhar, ganhou"; the chat's meme of him ("Luan pra narrar uma partida: cheio de
confiança. Luan pra dar um chute no gol: triste que só") with the goal against the meme-maker's team landing on "chute
no gol", and "o time dele levou gol, merecido"; the last five seconds, the equaliser at 0:00, "meu Deus" ×4, its
replay, "absolute cinema", the narrator's blood pressure falling ("vou desmaiar… o ouvido tá zunindo… um salzinho");
then overtime: the golden goal, "se consagra campeão", the replay, "é campeão" ×3, "açúcar pra dentro", "palmas,
que jogo, senhoras e senhores".

Effects, one per beat:
- a broadcast's dressing: AO VIVO and NARRAÇÃO · LUAN MARTINS on the camera, the series plate (JOGO 5 · 2 × 2) on the
  game; PRORROGAÇÃO · GOL DE OURO when overtime starts;
- the meme drawn as a meme: a white two-panel card over the camera, his live face under "LUAN PRA NARRAR UMA
  PARTIDA", then his own hands-on-head frame from a minute before, grey and blue, under "LUAN PRA DAR UM CHUTE NO GOL";
  a sad trombone on "triste que só"; KARMA on "levou gol", a gavel and MERECIDO on "merecido";
- the last seconds as tension: a red vignette beating on the game with a heartbeat speeding up, ÚLTIMOS SEGUNDOS;
- the goals: the stadium roaring "Gooool!" (11-24's edge-tts voices), confetti, EMPATE NO ÚLTIMO SEGUNDO; a punch
  on his camera on each "meu Deus";
- "absolute cinema": the meme's look, the whole frame black and white with film grain, letterbox bars, the words in a
  serif, an orchestra's hit;
- the blood pressure: a PRESSÃO meter falling with a slide whistle; then dizzy (the camera swaying with a double
  image, stars circling his head), a tinnitus ring with rings off his ear, salt falling on him;
- the title: a trophy rising on the game with glints and a fanfare, then parked in the corner; "é campeão" chanted by
  the stadium (11-20's edge-tts voices) under his three, a CAMPEÃO! plate bouncing on each, gold confetti raining;
  sugar falling on "açúcar pra dentro", applause;
- the champions' stage (Luan, 12-05: "mais emoção" at the end): from "o time laranja grita" the game gives way to a
  stage where the winning team's 3D fans (the stand's own, rendered with the torcedor kit) jump on each "é campeão",
  the cup flying from its corner into the scorer's raised hands, and the losers' fans in front, grey and sad, under
  a rain cloud, watching them; on "palmas" the champions clap. No QUE JOGO! plate: the caption says it.
Every sound but the voices is synthesised.
"""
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


C = _load("comum_1203_narr", "2026-12-03-comum.py")
F = _load("final_1124_narr", "2026-11-24-final.py")  # roar(), crowd_voices(), whistle()
CH = _load("champion_1120_narr", "2026-11-20-champion.py")  # coro(): the stadium's "É campeão!"
P, S = C.P, C.S

QUEM, MEME, FALTAM, ULTIMOS, PRORROGACAO = range(5)
OURO, LARANJA, VERMELHO = (255, 201, 60), (255, 122, 26), (214, 32, 40)
CAMERA = "Lives/2026-12-04/13-00-58 Câmera.mkv"
SERIF = "/mnt/c/Windows/Fonts/georgiab.ttf"

# ------------------------------------------------------------------------------------------- the beats (live s)
# the meme and the goal against its maker's team (Kevinxz270's, 0-1 → 1-1)
OLHA, MEME1, CONFIANCA, MEME2, GOL_KEVIN, TRISTE, MEME_FIM, LEVOU, MERECIDO = (
    12969.69, 12973.13, 12975.09, 12976.32, 12976.85, 12978.25, 12979.75, 12982.70, 12984.04)
TRISTE_CAMERA = 12944.1  # Câmera.mkv: his hands on his head after the 0-1 (live ~12962)
# the last seconds and the equaliser at 0:00 (BlacklistOficial, assisted by ExponjaBR)
EMPATE = 13345.25
MEU_DEUS = [13345.22, 13346.59, 13347.99, 13349.98]
REPLAY1 = (13349.0, 13359.4)
CINEMA = (13359.11, 13361.39)
PRESSAO, DESMAIAR, ZUNINDO, SAL, SAL_FIM = 13361.39, 13363.21, 13364.79, 13366.37, 13369.9
# overtime: the golden goal (ExponjaBR, assisted by Duolinggo)
OT, CAMPEAO, CONSAGRA = 13405.5, 13409.95, 13415.07
GRITA, E_CAMPEAO = 13424.72, [13427.89, 13430.56, 13433.36]
ACUCAR, ACUCAR_FIM, PALMAS, QUE_JOGO, FIM = 13436.98, 13440.26, 13440.55, 13444.59, 13447.0

# the champions' stage: the stand's 3D fans, rendered once by Shorts/Partes/narracao/fas/render_fas.py (the torcedor
# kit's fotografo, the looks from the profile API's /cartoes through torcedorDe; duoiinggoo and exp0nja from the T1 codes they shared)
FAS = "Lives/2026-12-04/Shorts/Partes/narracao/fas"
CAMPEOES = ["duoiinggoo", "exp0nja", "pao_919"]  # left, centre (the golden goal's scorer, with the cup), right
VICES = [("phantonzxy", "d"), ("hartz_ws", "f"), ("m4th3uzinnn", "e")]  # turned towards the stage
PALCO_Y = 1525  # the stage's top: the champions stand on it (bands down the game's square: the plate, the cup, the
# champions, the stage with their names, the cloud and the losers)
PLACA_Y = 975
HEAD = (540, 230)  # his head's top in the camera's half (camera_recorte 290,84,740,576 at ×1.46)
EAR = (395, 470)


# ---------------------------------------------------------------------------------------------------- pictures


def _font(size, path=None):
    return ImageFont.truetype(path, size) if path else S["ctx"].grotesk(size)


def _camera_frame(second):
    ctx = S["ctx"]
    src = ctx.VIDEOS / CAMERA
    win = subprocess.run(["wslpath", "-w", str(src)], capture_output=True, text=True).stdout.strip()
    raw = subprocess.run(["ffmpeg.exe", "-v", "error", "-ss", f"{second:.3f}", "-i", win, "-frames:v", "1",
                          "-vf", "scale=1280:720", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(720, 1280, 3).copy()


def _meme_card():
    """The meme's white card (1080×840) with its two captions; the pictures go into PANELS each frame."""
    ctx = S["ctx"]
    im = Image.new("RGB", (ctx.W, ctx.CAM_H), (255, 255, 255))
    d = ImageDraw.Draw(im)
    font = _font(46)
    for (x0, x1), lines in zip(PANELS_X, (["LUAN PRA NARRAR", "UMA PARTIDA"], ["LUAN PRA DAR UM", "CHUTE NO GOL"])):
        for i, s in enumerate(lines):
            d.text(((x0 + x1) / 2, 70 + i * 56), s, font=font, fill=(12, 12, 16), anchor="mm")
    return np.array(im)


PANELS_X = [(30, 525), (555, 1050)]
PANEL_Y = (160, 800)


def _fit(img, w, h, cx=0.5, cy=0.42):
    ih, iw = img.shape[:2]
    k = max(w / iw, h / ih)
    r = cv2.resize(img, (int(math.ceil(iw * k)), int(math.ceil(ih * k))), interpolation=cv2.INTER_AREA)
    x0 = int((r.shape[1] - w) * cx)
    y0 = int((r.shape[0] - h) * cy)
    return r[y0:y0 + h, x0:x0 + w]


def _sad(frame):
    """His hands-on-head frame for "triste que só": grey, cold, darker at the edges."""
    crop = frame[110:720, 330:950]
    g = cv2.cvtColor(crop, cv2.COLOR_RGB2GRAY).astype(np.float32)
    out = np.stack([g * 0.78, g * 0.86, g * 1.05 + 10], -1)
    h, w = out.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = 1 - 0.45 * np.clip(np.sqrt(((xx - w / 2) / (w * 0.6)) ** 2 + ((yy - h / 2) / (h * 0.6)) ** 2) - 0.3, 0, 1)
    return (out * v[..., None]).clip(0, 255).astype(np.uint8)


def _trophy(h=520):
    """A gold cup drawn in the channel's flat style: bowl, handles, stem, base, a highlight and a Klein band."""
    w = int(h * 0.86)
    im = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(im)
    gold, dark, light = (246, 190, 46, 255), (196, 128, 18, 255), (255, 236, 150, 255)
    cx = w / 2
    # handles
    for s in (-1, 1):
        box = (cx + s * w * 0.30 - w * 0.17, h * 0.08, cx + s * w * 0.30 + w * 0.17, h * 0.42)
        d.ellipse(box, outline=dark, width=int(h * 0.045))
    # bowl
    d.pieslice((cx - w * 0.33, -h * 0.30, cx + w * 0.33, h * 0.56), 0, 180, fill=gold)
    d.rectangle((cx - w * 0.33, h * 0.02, cx + w * 0.33, h * 0.13), fill=gold)
    d.rectangle((cx - w * 0.36, h * 0.0, cx + w * 0.36, h * 0.045), fill=dark)
    d.ellipse((cx - w * 0.2, h * 0.08, cx - w * 0.1, h * 0.36), fill=light)
    # stem and base
    d.polygon([(cx - w * 0.05, h * 0.55), (cx + w * 0.05, h * 0.55), (cx + w * 0.09, h * 0.74),
               (cx - w * 0.09, h * 0.74)], fill=dark)
    d.rectangle((cx - w * 0.22, h * 0.74, cx + w * 0.22, h * 0.84), fill=gold)
    d.rectangle((cx - w * 0.28, h * 0.84, cx + w * 0.28, h * 0.97), fill=(0, 47, 167, 255))
    f = _font(int(h * 0.07))
    d.text((cx, h * 0.905), "MD5 · 2026", font=f, fill=(244, 245, 247, 255), anchor="mm")
    return np.array(P.shadowed(im))


def _star(size=64, color=(255, 214, 60)):
    im = Image.new("RGBA", (size, size))
    d = ImageDraw.Draw(im)
    pts = []
    for i in range(10):
        r = size * (0.48 if i % 2 == 0 else 0.2)
        a = -math.pi / 2 + i * math.pi / 5
        pts.append((size / 2 + r * math.cos(a), size / 2 + r * math.sin(a)))
    d.polygon(pts, fill=color + (255,), outline=(60, 30, 0, 255))
    return np.array(im)


def _cinema_text():
    ctx = S["ctx"]
    im, d = P.pil_rgba(ctx.W, 200)
    font = _font(84, SERIF)
    d.text((ctx.W / 2, 100), "ABSOLUTE CINEMA", font=font, fill=(255, 255, 255, 255), anchor="mm",
           stroke_width=3, stroke_fill=(0, 0, 0, 255))
    return np.array(im)


def _gauge():
    """PRESSÃO DO NARRADOR: a Noite plate with an empty bar (the fill is drawn per frame)."""
    ctx = S["ctx"]
    w, h = 560, 150
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (235,))
    d.text((32, 40), "PRESSÃO DO NARRADOR", font=_font(38), fill=ctx.cores["branco"] + (255,), anchor="lm")
    d.rectangle((32, 82, w - 32, 122), outline=ctx.cores["branco"] + (255,), width=4)
    return np.array(im)


def _bug():
    """AO VIVO + NARRAÇÃO · LUAN MARTINS, the broadcast's corner."""
    ctx = S["ctx"]
    font = _font(36)
    t1, t2 = "AO VIVO", "NARRAÇÃO · LUAN MARTINS"
    w1 = P.text_w(font, t1) + 84
    w2 = P.text_w(font, t2) + 56
    im, d = P.pil_rgba(w1 + w2 + 12, 70)
    ctx.plate(d, 0, 0, w1, 70, VERMELHO + (255,))
    d.ellipse((24, 26, 42, 44), fill=(255, 255, 255, 255))
    d.text((54, 35), t1, font=font, fill=(255, 255, 255, 255), anchor="lm")
    ctx.plate(d, w1 + 12, 0, w2, 70, ctx.cores["noite"] + (235,))
    d.text((w1 + 12 + 28, 35), t2, font=font, fill=ctx.cores["branco"] + (255,), anchor="lm")
    return np.array(P.shadowed(im))


def setup(ctx):
    C.setup(ctx)
    T = C.T
    S["t"] = t = {
        "quem": ctx.clock.starts[QUEM], "olha": T(OLHA, MEME), "meme1": T(MEME1, MEME), "confianca": T(CONFIANCA, MEME),
        "meme2": T(MEME2, MEME), "kevin": T(GOL_KEVIN, MEME), "triste": T(TRISTE, MEME), "meme_fim": T(MEME_FIM, MEME),
        "levou": T(LEVOU, MEME), "merecido": T(MERECIDO, MEME), "faltam": ctx.clock.starts[FALTAM],
        "empate": T(EMPATE, ULTIMOS), "replay1": T(REPLAY1[0], ULTIMOS), "cinema0": T(CINEMA[0], ULTIMOS),
        "cinema1": T(CINEMA[1], ULTIMOS), "pressao": T(PRESSAO, ULTIMOS), "desmaiar": T(DESMAIAR, ULTIMOS),
        "zunindo": T(ZUNINDO, ULTIMOS), "sal": T(SAL, ULTIMOS), "sal_fim": ctx.clock.starts[PRORROGACAO],
        "ot": ctx.clock.starts[PRORROGACAO], "campeao": T(CAMPEAO, PRORROGACAO), "consagra": T(CONSAGRA, PRORROGACAO),
        "grita": T(GRITA, PRORROGACAO), "e_campeao": [T(x, PRORROGACAO) for x in E_CAMPEAO],
        "acucar": T(ACUCAR, PRORROGACAO), "acucar_fim": T(ACUCAR_FIM, PRORROGACAO), "palmas": T(PALMAS, PRORROGACAO),
        "que_jogo": T(QUE_JOGO, PRORROGACAO), "fim": ctx.clock.length,
        "meu_deus": [T(x, ULTIMOS) for x in MEU_DEUS],
    }
    S["card"] = _meme_card()
    S["sad"] = _sad(_camera_frame(TRISTE_CAMERA))
    S["serie"] = P.label_plate("FINAL DA TORCIDA|JOGO 5 · SÉRIE 2 × 2", size=54)
    S["bug"] = _bug()
    S["ultimos"] = P.label_plate("ÚLTIMOS SEGUNDOS", size=60, fill=VERMELHO, ink=(255, 255, 255))
    S["prorrogacao"] = P.label_plate("PRORROGAÇÃO|GOL DE OURO", size=58, fill=OURO, ink=ctx.cores["noite"])
    S["karma"] = P.stamp_sprite(["KARMA"], color=(150, 90, 255), size=140, angle=-8)
    S["merecido"] = P.stamp_sprite(["MERECIDO"], size=120, angle=7)
    S["empate"] = P.stamp_sprite(["EMPATE NO", "ÚLTIMO SEGUNDO"], color=(255, 140, 30), size=120, angle=-6)
    S["cinema"] = _cinema_text()
    S["gauge"] = _gauge()
    S["star"] = _star()
    S["trophy"] = _trophy()
    S["campeao"] = [P.label_plate("É CAMPEÃO!", size=110, fill=c, ink=i)
                    for c, i in ((OURO, ctx.cores["noite"]), (ctx.cores["klein"], (255, 255, 255)))]
    _stage_setup(ctx)
    rng = np.random.default_rng(4)
    S["conf_empate"] = P.confetti_plan(rng, 150, t["empate"], 140, 940, ctx.H + 20, burst=True,
                                       cores=[LARANJA, (255, 190, 80), (255, 255, 255), OURO])
    S["conf_campeao"] = P.confetti_plan(rng, 230, t["campeao"], 60, 1020, ctx.H + 20, burst=True)
    S["conf_chuva"] = (P.confetti_plan(rng, 220, t["grita"], 0, ctx.W, -10, cores=[OURO, (255, 236, 150), LARANJA,
                                                                                   (255, 255, 255)])
                       + P.confetti_plan(rng, 220, t["grita"] + 2.6, 0, ctx.W, -10, cores=[OURO, LARANJA,
                                                                                         (255, 255, 255)])
                       + P.confetti_plan(rng, 220, t["grita"] + 5.2, 0, ctx.W, -10, cores=[OURO, LARANJA,
                                                                                         (255, 255, 255)])
                       + P.confetti_plan(rng, 220, t["grita"] + 7.8, 0, ctx.W, -10))
    # salt and sugar: small white grains falling over the camera
    S["sal_plan"] = _grains(rng, t["sal"], t["sal_fim"] - t["sal"], (250, 830))
    S["acucar_plan"] = _grains(rng, t["acucar"], t["acucar_fim"] - t["acucar"] + 0.6, (200, 880))
    S["vig"] = _vignette(1080, 1080)
    S["rays"] = _ray_sprite(900)
    S["grain"] = np.random.default_rng(9).integers(-40, 40, (ctx.H // 2, ctx.W // 2), dtype=np.int16)


def _grains(rng, t0, d, xs):
    n = int(d * 140)
    return [dict(t=t0 + rng.uniform(0, d), x=rng.uniform(*xs), v=rng.uniform(500, 900), r=rng.uniform(2.5, 5.5),
                 sway=rng.uniform(0, 6.3)) for _ in range(n)]


def _draw_grains(f, o, plan, y_max):
    for g in plan:
        x = o - g["t"]
        if x < 0:
            continue
        y = -10 + g["v"] * x
        if y > y_max:
            continue
        px = g["x"] + 14 * math.sin(x * 6 + g["sway"])
        cv2.circle(f, (int(px), int(y)), int(g["r"]), (250, 250, 250), -1, cv2.LINE_AA)
        cv2.circle(f, (int(px), int(y)), int(g["r"]) + 1, (120, 120, 130), 1, cv2.LINE_AA)


# ------------------------------------------------------------------------------------------- the champions' stage


def _fa(name):
    """One rendered fan, cropped to its picture (RGBA)."""
    im = Image.open(S["ctx"].VIDEOS / FAS / f"{name}.png").convert("RGBA")
    return np.array(im.crop(im.getbbox()))


def _gray_blue(spr):
    """A loser: half the colour gone, a cold tint, a little darker."""
    out = spr.copy()
    rgb = out[..., :3].astype(np.float32)
    g = rgb.mean(axis=2, keepdims=True)
    rgb = (rgb * 0.45 + g * 0.55) * np.array([0.78, 0.86, 1.08], np.float32) * 0.82
    out[..., :3] = rgb.clip(0, 255).astype(np.uint8)
    return out


def _name_tag(text, size, fill, ink):
    font = _font(size)
    w = P.text_w(font, text) + 40
    h = int(size * 1.55)
    im, d = P.pil_rgba(w, h)
    S["ctx"].plate(d, 0, 0, w, h, fill + (255,))
    d.text((w / 2, h / 2), text, font=font, fill=ink + (255,), anchor="mm")
    return np.array(im)


def _stage_back(ctx):
    """The game's square as a night stage: Noite to Klein, two spotlights on the champions, the stage in gold."""
    w, h = ctx.W, ctx.GAME_H
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    top, bottom = np.array([0, 20, 70], np.float32), np.array([0, 47, 167], np.float32)
    k = (yy / h)[..., None]
    img = top * (1 - k) + bottom * k
    for sx, sy in ((150, -80), (930, -80)):  # spotlights from the top corners onto the stage's middle
        tx, ty = w / 2, PALCO_Y - ctx.CAM_H - 140
        ang = math.atan2(ty - sy, tx - sx)
        dx, dy = xx - sx, yy - sy
        along = dx * math.cos(ang) + dy * math.sin(ang)
        across = np.abs(-dx * math.sin(ang) + dy * math.cos(ang))
        cone = np.clip(1 - across / (40 + 0.33 * np.maximum(along, 0)), 0, 1) * (along > 0)
        img += cone[..., None] ** 1.5 * np.array([90, 90, 60], np.float32)
    glow = np.exp(-(((xx - w / 2) / 420) ** 2 + ((yy - (PALCO_Y - ctx.CAM_H - 120)) / 330) ** 2))
    img += glow[..., None] * np.array([70, 55, 10], np.float32)
    im = Image.fromarray(img.clip(0, 255).astype(np.uint8)).convert("RGBA")
    d = ImageDraw.Draw(im)
    y0 = PALCO_Y - ctx.CAM_H
    d.polygon([(110, y0), (w - 110, y0), (w - 80, y0 + 18), (80, y0 + 18)], fill=(255, 214, 90, 255))
    d.rectangle((80, y0 + 18, w - 80, y0 + 66), fill=(226, 160, 30, 255))
    d.rectangle((80, y0 + 66, w - 80, y0 + 74), fill=(160, 100, 10, 255))
    return np.array(im.convert("RGB"))


def _cloud():
    im, d = P.pil_rgba(560, 200)
    for x, y, r in ((130, 120, 70), (220, 85, 90), (330, 95, 85), (420, 125, 65), (270, 135, 75), (170, 140, 55)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=(112, 118, 134, 255))
    for x, y, r in ((215, 75, 60), (325, 85, 55)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=(140, 146, 160, 255))
    return np.array(im)


def _stage_setup(ctx):
    S["palco"] = _stage_back(ctx)
    S["fa_cima"] = {l: _fa(f"{l}_cima_f") for l in CAMPEOES}
    S["fa_palmas"] = {l: _fa(f"{l}_palmas_f") for l in CAMPEOES}
    S["fa_parado"] = {l: _fa(f"{l}_parado_f") for l in CAMPEOES}
    S["vices"] = [_gray_blue(_fa(f"{l}_triste_{lado}")) for l, lado in VICES]
    S["tags"] = [_name_tag(l, 26, ctx.cores["noite"], (255, 214, 90)) for l in CAMPEOES]
    S["vice_tags"] = [_name_tag(l, 22, (70, 76, 92), (205, 210, 222)) for l, _ in VICES]
    S["vice"] = P.label_plate("VICE", size=46, fill=(120, 126, 142), ink=(235, 238, 245))
    S["nuvem"] = _cloud()
    S["campeoes"] = P.label_plate("TIME DUOIINGGOO · CAMPEÃO", size=54, fill=OURO, ink=ctx.cores["noite"])
    rng = np.random.default_rng(12)
    S["chuva"] = [(rng.uniform(0, 1), rng.uniform(-230, 230), rng.uniform(0.55, 0.8)) for _ in range(46)]


# where each champion stands: x, height in px, delay into the stage (s)
CAMPEOES_POS = [(285, 285, 0.25), (540, 305, 0.1), (795, 285, 0.4)]
VICES_POS = [(250, 250), (540, 240), (830, 250)]  # bottoms at the frame's bottom, under the stage


def _hop(o, beats, lag):
    """How high a fan is off the stage: a hop after each beat, plus a small bob."""
    y = 0.0
    for b in beats:
        x = o - b - lag
        if 0 <= x < 0.42:
            y = max(y, 70 * math.sin(math.pi * x / 0.42))
    return y


def _cup_spot(o):
    """The cup's centre and scale on the champion's raised hands (centre fan), rising on each "é campeão"."""
    t = S["t"]
    x, h, _ = CAMPEOES_POS[1]
    hop = _hop(o, t["e_campeao"], 0.0)
    lift = 0.0
    for b in t["e_campeao"]:
        u = o - b
        if 0 <= u < 0.5:
            lift = max(lift, 30 * math.sin(math.pi * u / 0.5))
    top = PALCO_Y - h - hop
    return x, top - 80 - lift, 0.38


def _stage(f, o, ctx):
    """The champions' stage over the game's square, from "grita" to the end. Returns whether it drew."""
    t = S["t"]
    g = t["grita"]
    if o < g:
        return False
    sq0 = ctx.CAM_H
    x = o - g
    game = f[sq0:sq0 + ctx.GAME_H]
    a = min(1.0, x / 0.18)
    game[:] = (game.astype(np.float32) * (1 - a) + S["palco"].astype(np.float32) * a).astype(np.uint8)
    # rays turning behind the cup once it's there
    fly0, fly1 = g + 0.55, g + 1.15
    if o >= fly1:
        cx, cy, _ = _cup_spot(o)
        _rays(f, cx, cy, o, min(1.0, (o - fly1) / 0.3) * 0.9)
    # the champions pop up on the stage and hop on every "é campeão"
    beats = t["e_campeao"]
    clapping = o >= t["palmas"]
    for i, (l, (cx, h, lag)) in enumerate(zip(CAMPEOES, CAMPEOES_POS)):
        u = x - lag
        if u < 0:
            continue
        if i == 1:
            spr = S["fa_cima"][l]  # the cup in both hands, all the way
        elif clapping:
            spr = (S["fa_palmas"] if int((o - t["palmas"]) / 0.17) % 2 == 0 else S["fa_parado"])[l]
        else:  # jumping, arms up, now and then a clap
            spr = (S["fa_cima"] if int(u / 0.32) % 3 != 2 else S["fa_palmas"])[l]
        sc = h / spr.shape[0] * P.back(min(1.0, u / 0.3))
        hop = _hop(o, beats, 0.04 * i) + 6 * math.sin(o * 7 + i * 2.1)
        if clapping:
            hop = 10 * abs(math.sin((o - t["palmas"]) * 5 + i))
        cy = PALCO_Y - hop - sc * spr.shape[0] / 2 + 6
        P.blit(f, spr, cx, cy, sc, min(1.0, u / 0.08))
        if u > 0.35:
            P.blit(f, S["tags"][i], cx, PALCO_Y + 42, 1.0, min(1.0, (u - 0.35) / 0.2))
    # the cup: from its corner into the scorer's hands, then up on each "é campeão"
    if o >= fly0:
        k = P.ease_out(min(1.0, (o - fly0) / (fly1 - fly0)))
        x0, y0, s0 = ctx.W - 150, sq0 + 230, 0.36
        x1, y1, s1 = _cup_spot(o)
        cx = x0 + (x1 - x0) * k
        cy = y0 + (y1 - y0) * k - 160 * math.sin(math.pi * k)
        sc = s0 + (s1 - s0) * k
        spin = (1 - k) * 360 if k < 1 else 4 * math.sin(o * 3)
        P.blit(f, S["trophy"], cx, cy, sc, 1.0, angle=spin)
        if k >= 1:
            u = o - fly1
            for j in range(3):
                gx = cx + 150 * math.cos(j * 2.1 + u * 0.8)
                gy = cy - 70 + 50 * math.sin(j * 1.7 + u)
                tw = max(0.0, math.sin(u * 5 + j * 2))
                P.blit(f, S["star"], gx, gy, 0.3 * tw + 0.01, tw, angle=u * 90)
    # the losers in front, grey and sad, turned to the stage, a rain cloud over them
    v0 = g + 0.9
    if o >= v0:
        u = o - v0
        rise = P.ease_out(min(1.0, u / 0.45))
        for i, ((cx, h), spr) in enumerate(zip(VICES_POS, S["vices"])):
            sc = h / spr.shape[0]
            sway = 2.5 * math.sin(o * 1.3 + i)
            cy = ctx.H - sc * spr.shape[0] / 2 + 8 + (1 - rise) * 300
            P.blit(f, spr, cx, cy, sc, 1.0, angle=sway)
            P.blit(f, S["vice_tags"][i], cx, ctx.H - 30 + (1 - rise) * 300, 1.0, rise)
        c0 = v0 + 0.5
        if o >= c0:
            u = o - c0
            ca = min(1.0, u / 0.3)
            # a small cloud over each loser's head, its rain first, falling on them
            for i, (vx, _) in enumerate(VICES_POS):
                ccx, ccy = vx, ctx.H - 288 + 4 * math.sin(o * 2 + i)
                for j, (ph, dx, sp) in enumerate(S["chuva"]):
                    if j % 3 != i:
                        continue
                    yy = ((u * sp * 2.2 + ph) % 1.0)
                    py = ccy + 20 + yy * 240
                    px = ccx + dx * 0.42 - yy * 12
                    cv2.line(f, (int(px), int(py)), (int(px - 4), int(py + 22)), (150, 185, 235), 3, cv2.LINE_AA)
                P.blit(f, S["nuvem"], ccx, ccy, 0.42, ca)
            P.blit(f, S["vice"], 100, ctx.H - 330, 0.75 * P.back(min(1.0, u / 0.25)), ca, angle=-8)
    return True


# ---------------------------------------------------------------------------------------------------- per frame


def _in(o, a, b):
    return a <= o < b


def _env(o, a, b, fade_in=0.15, fade_out=0.2):
    if not a <= o < b:
        return 0.0
    return min(1.0, (o - a) / fade_in) * min(1.0, (b - o) / fade_out)


def antes(f, o, ctx):
    t = S["t"]
    cam = f[:ctx.CAM_H]
    game = f[ctx.CAM_H:ctx.CAM_H + 1080]
    # the meme: a white card over the camera, his live face in the first panel, the grey one in the second
    if _in(o, t["meme1"] - 0.02, t["meme_fim"] + 0.25):
        live_face = cam.copy()
        card = S["card"].copy()
        (ax0, ax1), (bx0, bx1) = PANELS_X
        y0, y1 = PANEL_Y
        left = _fit(live_face[60:800, 200:880], ax1 - ax0, y1 - y0)
        if o >= t["confianca"]:  # cheio de confiança: a gold rim and a glow growing on it
            k = min(1.0, (o - t["confianca"]) / 0.25)
            glow = cv2.GaussianBlur(left, (0, 0), 18).astype(np.float32) * np.array([1.2, 1.0, 0.5], np.float32)
            left = (left.astype(np.float32) * (1 - 0.25 * k) + glow * 0.45 * k).clip(0, 255).astype(np.uint8)
            cv2.rectangle(left, (0, 0), (left.shape[1] - 1, left.shape[0] - 1), OURO, int(12 * k) + 1)
        card[y0:y1, ax0:ax1] = left
        if o >= t["meme2"]:
            x = o - t["meme2"]
            sad = _fit(S["sad"], bx1 - bx0, y1 - y0)
            if o >= t["triste"]:  # triste que só: rain on the grey picture
                sad = sad.copy()
                rng = np.random.default_rng(int(o * 30))
                for _ in range(60):
                    rx, ry = rng.integers(0, sad.shape[1]), rng.integers(0, sad.shape[0])
                    cv2.line(sad, (int(rx), int(ry)), (int(rx - 6), int(ry + 34)), (200, 210, 235), 2, cv2.LINE_AA)
            a = min(1.0, x / 0.12)
            card[y0:y1, bx0:bx1] = (card[y0:y1, bx0:bx1] * (1 - a) + sad * a).astype(np.uint8)
        else:
            cv2.rectangle(card, (bx0, y0), (bx1 - 1, y1 - 1), (225, 225, 230), -1)
            cv2.putText(card, "?", ((bx0 + bx1) // 2 - 40, (y0 + y1) // 2 + 40), cv2.FONT_HERSHEY_DUPLEX, 4,
                        (170, 170, 180), 6, cv2.LINE_AA)
        # in: a pop from 90%; out: slides up
        if o < t["meme1"] + 0.2:
            x = max(0.0, o - t["meme1"])
            sc = 0.9 + 0.1 * P.back(x / 0.2)
            cam[:] = P.mix(cam, P.warp(card, sc, ctx.W / 2, ctx.CAM_H / 2), min(1.0, x / 0.08))
        elif o > t["meme_fim"]:
            x = (o - t["meme_fim"]) / 0.25
            dy = -ctx.CAM_H * P.ease_out(min(1.0, x))
            moved = P.warp(card, 1.0, ctx.W / 2, ctx.CAM_H / 2, 0, dy)
            mask = np.zeros(cam.shape[:2], np.float32)
            top = int(ctx.CAM_H + dy)
            mask[:max(0, top)] = 1
            cam[:] = (cam * (1 - mask[..., None]) + moved * mask[..., None]).astype(np.uint8)
        else:
            cam[:] = card
    # the last seconds: a red vignette beating on the game
    for a, b in ((t["faltam"], t["empate"]), (t["ot"], t["campeao"])):
        if _in(o, a, b):
            span = b - a
            x = o - a
            rate = 1.1 + 1.4 * x / max(span, 0.1)  # beats a second
            beat = max(0.0, math.cos(2 * math.pi * x * rate)) ** 6
            k = 0.35 + 0.45 * beat
            game[:] = (game.astype(np.float32) * (1 - k * S["vig"][..., None] * 0.7)
                       + np.array([170, 10, 20], np.float32) * k * S["vig"][..., None] * 0.5).clip(0, 255).astype(np.uint8)
    # dizzy: "vou desmaiar" until the salt (and a little on "açúcar pra dentro")
    for a, b, amp in ((t["desmaiar"], t["sal_fim"], 1.0), (t["acucar"], t["acucar_fim"] + 0.3, 0.55)):
        e = _env(o, a, b, 0.4, 0.35) * amp
        if e > 0:
            x = o - a
            ang = 3.2 * e * math.sin(x * 2.6)
            dx = 26 * e * math.sin(x * 1.9 + 1)
            src = cam.copy()
            sway = P.warp(src, 1.0 + 0.04 * e, ctx.W / 2, ctx.CAM_H / 2, dx, 0, ang)
            ghost = P.warp(src, 1.0 + 0.04 * e, ctx.W / 2, ctx.CAM_H / 2, dx + 34 * e * math.sin(x * 3.3),
                           12 * e * math.cos(x * 2.7), -ang)
            cam[:] = (sway.astype(np.float32) * (1 - 0.35 * e) + ghost.astype(np.float32) * 0.35 * e).astype(np.uint8)
    # absolute cinema: black and white, grain, bars (the whole frame)
    e = _env(o, t["cinema0"], t["cinema1"], 0.08, 0.12)
    if e > 0:
        g = f.astype(np.float32).mean(axis=2, keepdims=True)
        g = (g - 128) * 1.25 + 120
        grain = cv2.resize(S["grain"], (ctx.W, ctx.H), interpolation=cv2.INTER_NEAREST).astype(np.float32)
        grain = np.roll(grain, int(o * 977) % ctx.H, axis=0)[..., None] * 0.5
        bw = np.repeat((g + grain).clip(0, 255), 3, axis=2)
        f[:] = (f.astype(np.float32) * (1 - e) + bw * e).astype(np.uint8)
        bar = int(230 * P.ease_out(min(1.0, (o - t["cinema0"]) / 0.18)) * min(1.0, (t["cinema1"] - o) / 0.12))
        f[:bar] = 0
        f[ctx.H - bar:] = 0
    return f


def _vignette(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w / 2) / (w * 0.55)) ** 2 + ((yy - h / 2) / (h * 0.55)) ** 2)
    return np.clip(r - 0.45, 0, 1) ** 0.9


def depois(f, o, ctx):
    t = S["t"]
    sq0 = ctx.CAM_H
    # the broadcast's corner and the series' plate at the start
    a = _env(o, t["quem"] + 0.1, t["meme1"] - 0.2, 0.25, 0.3)
    if a > 0:
        x = o - t["quem"] - 0.1
        P.blit(f, S["bug"], 40 + S["bug"].shape[1] / 2 - 60 * (1 - P.ease_out(x / 0.3)), 70, 1.0, a)
    s0 = ctx.clock.starts[MEME] + 0.1  # after the title, which holds the first stretch
    a = _env(o, s0, t["meme1"] - 0.3, 0.2, 0.3)
    if a > 0:
        x = o - s0
        P.blit(f, S["serie"], ctx.W / 2, sq0 + 230 - 30 * (1 - P.ease_out(x / 0.25)), 0.92 + 0.08 * P.back(x / 0.2), a)
    # the goal against the meme's maker's team
    if _in(o, t["levou"], t["merecido"] + 0.05):
        P.stamp_in(f, S["karma"], ctx.W / 2, sq0 + 330, o, t["levou"])
    if _in(o, t["merecido"], ctx.clock.starts[MEME + 1]):
        P.stamp_in(f, S["merecido"], ctx.W / 2, sq0 + 600, o, t["merecido"])
    # the last seconds
    a = _env(o, t["faltam"] + 0.1, t["empate"], 0.15, 0.1)
    if a > 0:
        x = o - t["faltam"] - 0.1
        pulse = 1 + 0.04 * max(0.0, math.sin(x * 9))
        P.blit(f, S["ultimos"], ctx.W / 2, sq0 + 200, pulse * (0.9 + 0.1 * P.back(x / 0.2)), a)
    # the equaliser
    P.draw_confetti(f, o, S["conf_empate"], y_min=0, y_max=ctx.H)
    if _in(o, t["empate"] + 0.25, t["replay1"]):
        P.stamp_in(f, S["empate"], ctx.W / 2, sq0 + 560, o, t["empate"] + 0.25)
    # absolute cinema: the words
    a = _env(o, t["cinema0"] + 0.12, t["cinema1"], 0.12, 0.12)
    if a > 0:
        x = o - t["cinema0"] - 0.12
        P.blit(f, S["cinema"], ctx.W / 2, ctx.H - 320, 1.0 + 0.03 * x, a)
    # the blood pressure falling
    a = _env(o, t["pressao"], t["desmaiar"] + 1.2, 0.15, 0.3)
    if a > 0:
        x = o - t["pressao"]
        g = S["gauge"].copy()
        level = max(0.06, 1 - x / 2.2)
        col = (int(255 * (1 - level) + 60 * level), int(200 * level + 40), 50)
        x1 = 32 + 6 + int((g.shape[1] - 64 - 12) * level)
        cv2.rectangle(g, (38, 88), (x1, 116), col + (255,), -1)
        shake = 6 * math.sin(x * 40) * (1 - level)
        P.blit(f, g, ctx.W / 2 + shake, sq0 + 220, 1.0, a)
    # dizzy: stars round his head
    for a0, b0, amp in ((t["desmaiar"], t["sal_fim"], 1.0), (t["acucar"], t["acucar_fim"] + 0.3, 0.7)):
        e = _env(o, a0 + 0.2, b0, 0.3, 0.3) * amp
        if e > 0:
            x = o - a0
            for i in range(5):
                ang = x * 3.6 + i * 2 * math.pi / 5
                px = HEAD[0] + 250 * math.cos(ang)
                py = HEAD[1] + 55 * math.sin(ang)
                front = math.sin(ang) > 0
                P.blit(f, S["star"], px, py, (0.75 + 0.3 * front) * e, e, angle=x * 200 + i * 40)
    # tinnitus: rings off his ear
    e = _env(o, t["zunindo"], t["sal"] + 0.4, 0.1, 0.3)
    if e > 0:
        for i in range(4):
            x = ((o - t["zunindo"]) * 1.3 + i / 4) % 1.0
            r = int(30 + 260 * x)
            cv2.circle(f, EAR, r, (255, 255, 255), max(1, int(6 * (1 - x))), cv2.LINE_AA)
    # salt, then sugar
    _draw_grains(f, o, S["sal_plan"], ctx.CAM_H)
    _draw_grains(f, o, S["acucar_plan"], ctx.CAM_H)
    # overtime
    a = _env(o, t["ot"] + 0.1, t["ot"] + 2.6, 0.2, 0.3)
    if a > 0:
        x = o - t["ot"] - 0.1
        P.blit(f, S["prorrogacao"], ctx.W / 2, sq0 + 230, 0.9 + 0.1 * P.back(x / 0.2), a)
    on_stage = _stage(f, o, ctx)
    P.draw_confetti(f, o, S["conf_campeao"], y_min=0, y_max=ctx.H)
    if o >= t["grita"]:
        P.draw_confetti(f, o, S["conf_chuva"], y_min=0, y_max=ctx.H)
    # the trophy: rises on "campeão", glints, then parks in the game's top right corner
    if t["consagra"] <= o < t["grita"] + 0.55:  # then it flies into the champion's hands (_stage)
        x = o - t["consagra"]
        if x < 2.6:
            sc = 0.95 * P.back(min(1.0, x / 0.35))
            cy = sq0 + 560 + 260 * (1 - P.ease_out(min(1.0, x / 0.35)))
            cx = ctx.W / 2
        else:
            k = P.ease_out(min(1.0, (x - 2.6) / 0.45))
            sc = 0.95 + (0.36 - 0.95) * k
            cx = ctx.W / 2 + (ctx.W - 150 - ctx.W / 2) * k
            cy = sq0 + 560 + (sq0 + 230 - (sq0 + 560)) * k
        if x < 2.6:  # rays behind it
            _rays(f, cx, cy - 40, o, min(1.0, x / 0.3) * min(1.0, (2.6 - x) / 0.3))
        P.blit(f, S["trophy"], cx, cy, sc, 1.0, angle=3 * math.sin(x * 2.2))
        for i in range(3):
            gx = cx + sc * 160 * math.cos(i * 2.1 + x * 0.8)
            gy = cy - sc * 120 + sc * 60 * math.sin(i * 1.7 + x)
            tw = max(0.0, math.sin(x * 5 + i * 2))
            P.blit(f, S["star"], gx, gy, 0.35 * sc * tw + 0.01, tw, angle=x * 90)
    # é campeão: a plate bouncing on each
    for i, b in enumerate(t["e_campeao"]):
        nxt = t["e_campeao"][i + 1] if i + 1 < len(t["e_campeao"]) else t["acucar"]
        if _in(o, b, nxt):
            x = o - b
            sc = 1.25 - 0.25 * P.ease_out(min(1.0, x / 0.18))
            P.blit(f, S["campeao"][i % 2], ctx.W / 2, PLACA_Y, sc * 0.66, min(1.0, x / 0.06 + 0.3))
    # the team's plate between the chant and the applause
    a = _env(o, t["acucar"], t["fim"] + 1, 0.2, 0.2)
    if on_stage and a > 0:
        x = o - t["acucar"]
        P.blit(f, S["campeoes"], ctx.W / 2, PLACA_Y + 10 - 30 * (1 - P.ease_out(x / 0.25)), 0.8 + 0.08 * P.back(x / 0.22), a)
    return f


def _rays(f, cx, cy, o, a):
    if a <= 0.01:
        return
    m = cv2.getRotationMatrix2D((450, 450), o * 25, 1.0)
    spr = cv2.warpAffine(S["rays"], m, (900, 900))
    P.blit(f, spr, cx, cy, 1.0, 0.55 * a)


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


# ---------------------------------------------------------------------------------------------------- sounds


def _heart(d, start_gap=0.85):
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
        gap = max(0.38, gap * 0.86)
    x = np.tanh(2.2 * out)
    x = x + 0.5 * np.tanh(6 * out) * (np.abs(out) > 0.05)  # harmonics a phone can play
    return P.peak1(x)


def _cinema_hit():
    """An orchestra's hit: a low brass chord, timpani, a cymbal swell, a long hall."""
    sr = C.SR
    out = np.zeros(int(2.6 * sr), np.float32)
    for f0 in (65.41, 98.0, 130.81, 155.56, 196.0):
        P.place_in(out, 0.5 * P.brass(f0, 2.2, tau=0.9), 0.0)
    t = np.arange(int(1.6 * sr)) / sr
    timp = np.sin(2 * np.pi * np.cumsum(58 + 30 * np.exp(-t / 0.05)) / sr) * C.env(t, 0.002, 0.5)
    P.place_in(out, timp.astype(np.float32), 0.0)
    rng = np.random.default_rng(3)
    cym = P.band(rng.standard_normal(len(t)).astype(np.float32), 4000, 12000) * C.env(t, 0.003, 0.6) * 0.25
    P.place_in(out, cym, 0.0)
    return P.peak1(np.tanh(1.3 * out))


def _tinnitus(d=1.8):
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    x = np.sin(2 * np.pi * 6200 * t) + 0.3 * np.sin(2 * np.pi * 6230 * t)
    env = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.5)
    return P.peak1((x * env).astype(np.float32))


def _shaker(d, seed=2):
    """A salt shaker: grains hitting its cap in bursts."""
    sr = C.SR
    rng = np.random.default_rng(seed)
    out = np.zeros(int(d * sr), np.float32)
    t = np.arange(int(0.12 * sr)) / sr
    for at in np.arange(0, d - 0.15, 0.24):
        burst = P.band(rng.standard_normal(len(t)).astype(np.float32), 3000, 11000) * C.env(t, 0.004, 0.035)
        P.place_in(out, burst * rng.uniform(0.6, 1.0), at)
    return P.peak1(out)


def _rain(d):
    """Light rain on a cloud: filtered noise with drops ticking in it."""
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
    sr = ctx.SR
    gols = sorted((ctx.VIDEOS / "Lives/2026-11-24/Shorts/Partes/final/coro").glob("gol*.mp3"))
    rng = np.random.default_rng(1)
    gooool = F.crowd_voices(sr, gols, [0.08], 1, rng, spread=0.06)
    out = [(0.0, "impact-boom", -9)]
    # the meme
    out += [(t["meme1"] - 0.02, "pop", -10), (t["meme2"] - 0.02, "pop", -10), (t["confianca"], P.ding(1568.0), -16),
            (t["kevin"] - 0.03, F.roar(sr, 2.4, 3, gooool), -13), (t["triste"], C.sad_trombone(), -10),
            (t["meme_fim"], "whoosh", -13), (t["levou"], P.ding(784.0), -14), (t["merecido"] - 0.02, C.gavel(), -6)]
    # the last seconds, the equaliser
    out += [(t["faltam"], _heart(t["empate"] - t["faltam"]), -6),
            (t["empate"] - 0.03, F.roar(sr, 4.6, 7, gooool), -2), (t["empate"], "impact-boom", -6),
            (t["empate"], P.pops(8), -14)]
    out += [(x + 0.02, "hit", -15) for x in t["meu_deus"]]
    out += [(t["cinema0"] - 0.02, _cinema_hit(), -5),
            (t["pressao"] + 0.1, "apito", -11), (t["desmaiar"] + 0.15, P.boing(0.9), -13),
            (t["zunindo"], _tinnitus(t["sal"] - t["zunindo"] + 0.5), -27),
            (t["sal"] + 0.1, _shaker(t["sal_fim"] - t["sal"] - 0.2), -15)]
    # overtime, the golden goal, the title
    out += [(t["ot"], _heart(t["campeao"] - t["ot"], 0.7), -7), (t["ot"] + 0.05, F.whistle(sr, (0.5,)), -17),
            (t["campeao"] - 0.03, F.roar(sr, 5.5, 11, gooool), -1), (t["campeao"], "impact-boom", -5),
            (t["campeao"], P.pops(10), -12), (t["consagra"], P.fanfare(), -8), (t["consagra"] + 0.1, "coro", -13)]
    beats = t["e_campeao"]
    end = t["acucar"] + 0.4 - beats[0] + 0.6
    chant = CH.coro(sr, CH_files(ctx), [b - beats[0] + 0.6 for b in beats], end)
    out.append((beats[0] - 0.6, chant, -7))
    out += [(t["grita"], F.roar(sr, 3.0, 5), -12)]
    # the champions' stage: in with a whoosh, a pop for each champion, the cup flying in, the losers' trombone, rain
    g = t["grita"]
    out += [(g - 0.05, P.whoosh(0.45), -12), (g, "impact-boom", -12)]
    out += [(g + lag, "pop", -13) for _, _, lag in CAMPEOES_POS]
    out += [(g + 0.55, P.whoosh(0.6), -14), (g + 1.15, P.ding(1318.5), -13), (g + 1.15, P.ding(1975.5), -18),
            (g + 0.95, C.sad_trombone(), -15), (g + 1.4, _rain(t["fim"] - g - 1.4), -27)]
    out += [(t["acucar"] + 0.1, _shaker(t["acucar_fim"] - t["acucar"]), -17),
            (t["palmas"], C.applause(t["fim"] - t["palmas"] + 0.2), -9), (t["que_jogo"], "ding", -15)]
    return out


def CH_files(ctx):
    return sorted((ctx.VIDEOS / "Lives/2026-11-20/Shorts/Partes/champion/coro").glob("v*.mp3"))
