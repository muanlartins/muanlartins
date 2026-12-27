"""Narrando a farra (2026-12-06): destaque.py's "extra" for the reel of Luan narrating the farra's private series in
the Campeonato scene with the Narrador filter, ending in the 2v2 he played while narrating, which the Ouro 1 won.

No 3D fans anywhere (Luan, 2026-12-08: he's remaking them): the gags are the game's own frames, the live's real
series screens (cropped clear of the fans' heads, the few left covered), stamps, plates and objects.

The story, in eleven stretches, in the order it happened (Luan's picks 18, 21, 19 and 26):
- Time ErikMD01 × Time duoiinggoo, game 1: JK (EmersonRodri422) carries the ball on his hood and scores (assist
  LUF3_BR), "cuidou com tanto carinho dessa bola que ela já tá chamando JK de pai", on the replay;
- Time ErikMD01 × Time o_jkxss, game 2, overtime at 3 × 3: reriboss' golden goal at 141 km/h (assist Duolinggo),
  "Conseguiu! Que defesa! Quer dizer, que ataque! O narrador tá todo enrolado!", then "é vitória do time azul";
- game 3, decisive: pao_919's message in the game's chat ("JP so de cintura cobre o caixao"), his laugh, "me dá suas
  medidas pra eu comprar um caixão, pede o JP", "nem todo mundo aqui tá pronto pra jogar sujo no verbal, vamos nos
  ater à jogabilidade" right into Duolinggo's goal, assisted by jptrismegistus: "JP finalmente conseguiu alguma
  participação no jogo";
- the MD3 2v2, game 3: Time mukkinhas (mukkinhas, Ouro 1, + o_jkxss, Grande Campeão 2) beats Time duoiinggoo
  (duoiinggoo, Grande Campeão 2, + Luan, Diamante 3) 6 × 4, series 2 × 1, MVP mukkinhas (the ranks as the series'
  intro screen showed them): "E o MVP, mukkinhas, é campeão! É campeão! É campeão! O que é que é isso?"; "um gosto
  amargo na boca do time laranja (his own), que tinha a faca e o queijo na mão"; "merece um documentário".
  Its stretch is cut round the live's stinger (14762.98–14764.56: the camera there is Câmera.mkv alone, the game's
  square the live's Klein with the winners' card) and round the wipe after the table (from 14785.93, "senhora!":
  Câmera.mkv alone again, the table's last clean frame held); the bitter taste is Câmera.mkv alone too.

Effects, one per beat:
- each series' plate as it starts; the broadcast's corner while the hook is on;
- the goal's flash; the replay's chrome; on "pai" the game freezes on the replay's frame of the ball over JK's car,
  pushed in, a pink glow, the ball saying PAPAI! in a balloon, JK · O PAI pointing at his car, hearts rising, the
  stand's "uuuh" on "que intimidade";
- overtime: the game's half beating red with a heartbeat until the golden goal, GOL DE OURO · 141 KM/H, confetti;
  "que defesa!" stamped DEFESA? with a red cross and a buzzer, "que ataque!" ATAQUE! with a green tick and a ding;
  "todo enrolado": yarn winding round his head, NARRADOR ENROLADO on a plate;
- "vitória do time azul": TIME ERIKMD01 VENCE · 1 × 1 NA SÉRIE, blue confetti;
- the coffin: pao_919's chat message as a card, his camera bouncing with his laugh, a tape measure unrolling across
  the game (TIRANDO AS MEDIDAS…), a coffin dropping beside it; "jogar sujo": the referee's yellow card with a
  whistle, the tape and the coffin out; ASSISTÊNCIA DO JP on "JP finalmente";
- the 2v2: on the stinger, the winners' card (VENCEDOR · TIME MUKKINHAS · 6 × 4 · SÉRIE 2 × 1) with the cup flying
  in; then the live's own post-game table: on "o MVP, mukkinhas" his column glows with MVP on it, a push in on each
  "é campeão" with the stadium's chant under his, "o que é isso?": the players' heads turn into their ranks' emblems
  with the ranks over the columns and UM OURO 1 CAMPEÃO?! stamped; "gosto amargo… do time laranja": a rain cloud over
  him, TIME LARANJA · EU E DUOLINGO, a knife and a wedge of cheese over the replay that slip and fall on "na mão";
  "merece um documentário": the poster, MUKKINHAS · DO OURO 1 AO TÍTULO, the Ouro 1 emblem in the spotlight.
Every sound but the voices is synthesised (the stadium's voices are 11-24's and 11-20's edge-tts takes).
"""
import importlib.util
import inspect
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


C = _load("comum_1203_n1206", "2026-12-03-comum.py")
F = _load("final_1124_n1206", "2026-11-24-final.py")  # roar(), crowd_voices(), whistle()
N = _load("narracao_1204_n1206", "2026-12-04-narracao.py")  # the cup, the stars, the cloud, the rays, the heart, rain
CH = _load("champion_1120_n1206", "2026-11-20-champion.py")  # coro(): the stadium's "É campeão!"
P, S = C.P, C.S



# the stretches (destaque's trechos, in order)
PAI, OURO, AZUL, CAIXAO, SUJO, FINAL, STINGER, FINAL_C, FINAL_D, AMARGO, DOC = range(11)
# FINAL_D ("senhora!") and AMARGO run over the live's wipes, which cross his camera box: Câmera.mkv alone in both
OURO_C, VERMELHO, VERDE, ROSA = (255, 201, 60), (214, 32, 40), (60, 200, 90), (255, 110, 170)
AZUL_RL, LARANJA_RL = (40, 110, 255), (255, 140, 20)
JOGO = "Lives/2026-12-06/10-04-32 Jogo.mp4"
LIVE_A_JOGO = -205.48  # Jogo.mp4's second = Live.mp4's + this (sincronia.json: shift −206.85, picture lag −1.37)
RANKS = Path(__file__).resolve().parents[2] / "public" / "ranks"

# ------------------------------------------------------------------------------------------- the beats (live s)
GOL_JK = 10278.85  # EMERSONRODRI422 MARCOU! (2 × 0)
REPLAY_JK = 10283.05
CHAMANDO, PAI_W, INTIMIDADE = 10287.80, 10288.64, 10289.83
FREEZE_PAI = 10288.30  # the replay's frame of the ball over JK's car
BALL = (682, 430)  # the ball in that frame, in the game's middle square (px of 1080)
BALL_R = 140  # its radius there
BALL_TO = (540, 560)  # where the push brings it
CARRO = (600, 640)  # JK's car under it, its name tag EMERSONRODRI422 over it
OT_GOL, CONSEGUIU = 12301.75, 12302.75  # RERIBOSS MARCOU! (4 × 3, 141 km/h)
DEFESA_W, ATAQUE_W, ENROLADO = 12304.88, 12306.48, 12308.16
AZUL_W = 12316.25
CHAT, RISO, RISO_FIM = 12490.45, 12491.40, 12494.60
MEDIDAS, CAIXAO_W, JP_W = 12495.30, 12496.67, 12497.57
SUJO_W, ATER, GOL_DUO = 12507.55, 12509.55, 12510.90
JP2, PARTICIPACAO = 12516.08, 12517.90  # mic pauses and short whisper passes (12-08)
VENCEU = 14762.98  # "o time mukkinhas…": the live's stinger; the winners' card covers it
MVP_W = 14768.90  # "E o MVP, mukkinhas, é campeão!" (mic pauses: MVP 14768.9, mukkinhas till 14771.0)
CAMPEAO = [14771.65, 14774.35, 14777.65]  # each "é campeão!" (after the mic's pauses)
OQUE = 14779.78  # "O que é que é isso?" ×2
NOSSA = 14785.48  # "Nossa senhora!"
FACA, QUEIJO, MAO = 14797.92, 14798.45, 14798.95
DOC_W = 14839.05

HEAD = (540, 450)  # his head's middle in the camera's half (camera_recorte 330,144,740,576 at ×1.46)

# the post-game table (the live's screen 14764.6–14787.2), its stretch's "baixo" [590, 20, 1280, 1025] at ×0.84375
# into the game's square, 108 px down: the players' heads in it are covered, then turned into their ranks
TABELA = (590, 20, 0.84375, 108)
CABECAS = [("mukkinhas", 729, AZUL_RL, "M"), ("o_jkxss", 997, AZUL_RL, "JK"), ("duoiinggoo", 1462, LARANJA_RL, "D"),
           ("muanlartins", 1731, LARANJA_RL, "L")]  # each column's head at y 372, r 47 (px of 1920×1080)
CABECAS_Y, CABECAS_R = 372, 47
TOPO = [(1578, 140), (1662, 140)]  # Time duoiinggoo's two heads by its name, r 42
COLUNA_MVP = (600, 300, 858, 1040)
# the live's screen before the stinger (stretch FINAL, "baixo" [430, 0, 1080, 700] at ×1, 190 px down): the
# scorebug's heads in it covered
PLACAR = (430, 0, 1.0, 190)
PLACAR_CABECAS = [(472, AZUL_RL, "M"), (511, AZUL_RL, "JK"), (1408, LARANJA_RL, "D"), (1447, LARANJA_RL, "L")]
PLACAR_Y, PLACAR_R = 63, 24
LIVE = "Lives/2026-12-06/10-01-07 Live.mp4"
SEGURA = 14786.0  # the table's last frame before the live's wipe into the best plays (14786.1), held to the end
AMARGO_FR = 14795.85  # the best plays' replay of Duolinggo's goal, clean: K8's live screen has the tab scoreboard
# (cut by the crop) flickering in, an alert from 14796.1 and a wipe at 14797.0, so this frame is held, greying
ESCURO = (0, 20, 71)  # destaque's padding behind a part of the live's screen
RANK = {"mukkinhas": ("gold-1", "OURO 1"), "o_jkxss": ("grand-champion-2", "GC 2"),
        "duoiinggoo": ("grand-champion-2", "GC 2"), "muanlartins": ("diamond-3", "DIAMANTE 3")}


def _font(size):
    return S["ctx"].grotesk(size)


def T(live, k):
    return C.T(live, k)


def _tb(x, y, crop=TABELA):
    """A point of the live's 1920×1080 screen (the post-game table, or another crop) in the short's frame."""
    x0, y0, k, pad = crop
    return (x - x0) * k, S["ctx"].CAM_H + pad + (y - y0) * k


def _live_frame(live_s):
    ctx = S["ctx"]
    win = subprocess.run(["wslpath", "-w", str(ctx.VIDEOS / LIVE)], capture_output=True, text=True).stdout.strip()
    raw = subprocess.run(["ffmpeg.exe", "-v", "error", "-ss", f"{live_s:.3f}", "-i", win, "-frames:v", "1", "-f",
                          "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3).copy()


def _mesa():
    """The table's last clean frame as destaque lays it in the game's square (crop, ×0.84375, 108 px down)."""
    x0, y0, k, pad = TABELA
    fr = _live_frame(SEGURA)[y0:y0 + 1025, x0:x0 + 1280]
    sq = np.zeros((1080, 1080, 3), np.uint8) + np.array(ESCURO, np.uint8)
    sq[pad:pad + 864] = np.array(Image.fromarray(fr).resize((1080, 864), Image.LANCZOS))
    return sq


def _amargo():
    """K8's held frame as destaque lays it ("baixo" [540, 0, 960, 860] at ×1.125, 57 px down)."""
    fr = _live_frame(AMARGO_FR)[0:860, 540:1500]
    sq = np.zeros((1080, 1080, 3), np.uint8) + np.array(ESCURO, np.uint8)
    sq[57:57 + 966] = np.array(Image.fromarray(fr).resize((1080, 966), Image.LANCZOS))
    return sq


def _nome(mesa):
    """mukkinhas' team name, cut by the crop's left edge, written whole over it in the live's look."""
    w, h = 176, 58
    bg = tuple(int(v) for v in mesa[262:272, 0:170].reshape(-1, 3).mean(0))
    im, d = P.pil_rgba(w, h)
    d.rectangle((0, 0, w, h), fill=bg + (255,))
    font = _font(36)
    while P.text_w(font, "mukkinhas") > 158:
        font = _font(font.size - 1)
    d.text((8, 22), "mukkinhas", font=font, fill=(244, 245, 247, 255), anchor="lm")
    d.rectangle((0, 46, 166, 51), fill=AZUL_RL + (255,))
    return np.array(im)



# ---------------------------------------------------------------------------------------------------- pictures


def _jogo_frame(live_s):
    """Jogo.mp4's 1920×1080 frame at a Live.mp4 second (the game alone, no overlay)."""
    ctx = S["ctx"]
    win = subprocess.run(["wslpath", "-w", str(ctx.VIDEOS / JOGO)], capture_output=True, text=True).stdout.strip()
    raw = subprocess.run(["ffmpeg.exe", "-v", "error", "-ss", f"{live_s + LIVE_A_JOGO:.3f}", "-i", win, "-frames:v",
                          "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3).copy()


def _plate(text, size, fill, ink, pad=28):
    font = _font(size)
    w = P.text_w(font, text) + 2 * pad
    h = int(size * 1.6)
    im, d = P.pil_rgba(w, h)
    S["ctx"].plate(d, 0, 0, w, h, fill + (255,))
    d.text((w / 2, h / 2), text, font=font, fill=ink + (255,), anchor="mm")
    return np.array(P.shadowed(im))


def _bug():
    ctx = S["ctx"]
    font = _font(34)
    t1, t2 = "AO VIVO", "FARRA DA TORCIDA · NARRAÇÃO"
    w1 = P.text_w(font, t1) + 80
    w2 = P.text_w(font, t2) + 52
    im, d = P.pil_rgba(w1 + w2 + 12, 66)
    ctx.plate(d, 0, 0, w1, 66, VERMELHO + (255,))
    d.ellipse((22, 24, 40, 42), fill=(255, 255, 255, 255))
    d.text((52, 33), t1, font=font, fill=(255, 255, 255, 255), anchor="lm")
    ctx.plate(d, w1 + 12, 0, w2, 66, ctx.cores["noite"] + (235,))
    d.text((w1 + 12 + 26, 33), t2, font=font, fill=ctx.cores["branco"] + (255,), anchor="lm")
    return np.array(P.shadowed(im))


def _balloon(text):
    """A speech balloon, white, its tail down-left, the text in pink capitals."""
    font = _font(92)
    tw = P.text_w(font, text)
    w, h = tw + 110, 170
    im, d = P.pil_rgba(w, h + 70)
    d.rounded_rectangle((6, 6, w - 6, h), 60, fill=(255, 255, 255, 255), outline=(30, 20, 40, 255), width=6)
    d.polygon([(70, h - 8), (150, h - 8), (40, h + 62)], fill=(255, 255, 255, 255))
    d.line([(70, h - 2), (40, h + 62), (150, h - 4)], fill=(30, 20, 40, 255), width=6)
    d.text((w / 2, h / 2 + 3), text, font=font, fill=ROSA + (255,), anchor="mm")
    return np.array(P.shadowed(im))


def _heart_sprite(size=90, color=(255, 70, 130)):
    im, d = P.pil_rgba(size, size)
    r = size * 0.27
    d.ellipse((size * 0.5 - 2 * r, size * 0.12, size * 0.5, size * 0.12 + 2 * r), fill=color + (255,))
    d.ellipse((size * 0.5, size * 0.12, size * 0.5 + 2 * r, size * 0.12 + 2 * r), fill=color + (255,))
    d.polygon([(size * 0.5 - 2 * r + 2, size * 0.12 + r * 1.25), (size * 0.5 + 2 * r - 2, size * 0.12 + r * 1.25),
               (size * 0.5, size * 0.92)], fill=color + (255,))
    d.ellipse((size * 0.3, size * 0.22, size * 0.42, size * 0.34), fill=(255, 200, 220, 255))
    return np.array(im)


def _mark(ok):
    """A big tick (green) or cross (red) in a ring."""
    im, d = P.pil_rgba(260, 260)
    col = (VERDE if ok else VERMELHO) + (255,)
    d.ellipse((10, 10, 250, 250), outline=col, width=18)
    if ok:
        d.line([(70, 135), (115, 185), (195, 80)], fill=col, width=30, joint="curve")
    else:
        d.line([(80, 80), (180, 180)], fill=col, width=30)
        d.line([(180, 80), (80, 180)], fill=col, width=30)
    return np.array(P.shadowed(im))


def _yarn_path(rng, n=11):
    """Yarn winding round his head: loops a little wider than it at small tilts, each its own polyline (joined, the
    jumps between loops crossed his face), so the face inside stays clear (a first try with loops across it hid him
    whole). Returns the loops."""
    loops = []
    for i in range(n):
        tilt = rng.uniform(-0.45, 0.45)
        rx, ry = rng.uniform(265, 315), rng.uniform(285, 335)
        ox, oy = rng.uniform(-22, 22), rng.uniform(-22, 22)
        a0 = rng.uniform(0, 2 * math.pi)
        pts = []
        loops.append(pts)
        for j in range(60):
            a = a0 + j * (2 * math.pi * 0.95) / 59
            x, y = rx * math.cos(a), ry * math.sin(a)
            pts.append((HEAD[0] + ox + x * math.cos(tilt) - y * math.sin(tilt),
                        HEAD[1] + oy + x * math.sin(tilt) + y * math.cos(tilt)))
    return [np.array(p, np.float32) for p in loops]


def _tape(length):
    """A measuring tape: yellow, ticks every 20 px, a number every 100."""
    h = 70
    im, d = P.pil_rgba(max(2, int(length)), h)
    d.rectangle((0, 8, length, h - 8), fill=(255, 214, 40, 255), outline=(120, 90, 0, 255), width=3)
    f = _font(24)
    for x in range(10, int(length), 20):
        big = (x - 10) % 100 == 0
        d.line([(x, 8), (x, 8 + (26 if big else 14))], fill=(30, 30, 30, 255), width=3 if big else 2)
        if big and x > 10:
            d.text((x, h - 20), str((x - 10) // 10), font=f, fill=(30, 30, 30, 255), anchor="mm")
    return np.array(im)


def _tape_case():
    im, d = P.pil_rgba(120, 120)
    d.rounded_rectangle((6, 6, 114, 114), 24, fill=(230, 60, 40, 255), outline=(90, 20, 10, 255), width=5)
    d.ellipse((34, 34, 86, 86), fill=(250, 250, 250, 255), outline=(90, 20, 10, 255), width=4)
    return np.array(P.shadowed(im))


def _coffin():
    """A wooden coffin standing up: the long hexagon, a lid's bevel, gold handles."""
    w, h = 300, 620
    im, d = P.pil_rgba(w, h)
    outer = [(w * 0.30, 0), (w * 0.70, 0), (w, h * 0.25), (w * 0.78, h), (w * 0.22, h), (0, h * 0.25)]
    inner = [(w * 0.33, h * 0.04), (w * 0.67, h * 0.04), (w * 0.93, h * 0.26), (w * 0.74, h * 0.96),
             (w * 0.26, h * 0.96), (w * 0.07, h * 0.26)]
    d.polygon(outer, fill=(96, 56, 30, 255), outline=(40, 20, 8, 255), width=8)
    d.polygon(inner, fill=(128, 78, 42, 255), outline=(70, 40, 18, 255), width=4)
    for y in (0.42, 0.62, 0.82):
        d.rounded_rectangle((w * 0.04, h * y - 10, w * 0.12, h * y + 10), 5, fill=OURO_C + (255,))
        d.rounded_rectangle((w * 0.88, h * y - 10, w * 0.96, h * y + 10), 5, fill=OURO_C + (255,))
    for i in range(7):  # the wood's grain
        y = h * (0.1 + i * 0.12)
        d.arc((w * 0.2, y, w * 0.8, y + 40), 200, 340, fill=(90, 52, 26, 255), width=3)
    return np.array(P.shadowed(im))


def _yellow_card():
    """The referee's yellow card, held up in a hand."""
    im, d = P.pil_rgba(300, 420)
    d.rounded_rectangle((50, 10, 250, 290), 16, fill=(255, 214, 20, 255), outline=(150, 110, 0, 255), width=5)
    d.rounded_rectangle((90, 250, 210, 340), 40, fill=(230, 180, 140, 255), outline=(120, 80, 50, 255), width=5)
    for i in range(4):
        d.rounded_rectangle((82 + i * 32, 220, 110 + i * 32, 280), 12, fill=(230, 180, 140, 255),
                            outline=(120, 80, 50, 255), width=4)
    d.rectangle((110, 330, 190, 420), fill=(20, 20, 30, 255))
    return np.array(P.shadowed(im))


def _knife():
    im, d = P.pil_rgba(260, 80)
    d.polygon([(10, 40), (170, 18), (180, 62), (40, 60)], fill=(214, 220, 230, 255), outline=(90, 96, 110, 255))
    d.rounded_rectangle((176, 22, 254, 58), 12, fill=(60, 36, 20, 255))
    for x in (196, 216, 236):
        d.ellipse((x - 4, 36, x + 4, 44), fill=(200, 200, 200, 255))
    return np.array(P.shadowed(im))


def _cheese():
    im, d = P.pil_rgba(200, 160)
    d.polygon([(10, 140), (190, 140), (190, 40), (40, 20)], fill=(255, 205, 60, 255), outline=(170, 120, 10, 255),
              width=4)
    d.polygon([(40, 20), (190, 40), (175, 10)], fill=(255, 226, 120, 255), outline=(170, 120, 10, 255))
    for x, y, r in ((70, 90, 14), (120, 110, 10), (150, 70, 12), (100, 60, 8), (165, 115, 7)):
        d.ellipse((x - r, y - r, x + r, y + r), fill=(220, 160, 30, 255))
    return np.array(P.shadowed(im))


def _emblem(slug, side=72):
    im = Image.open(RANKS / f"{slug}.webp").convert("RGBA")
    im = im.crop(im.getbbox())
    im = im.resize((side, round(im.height * side / im.width)), Image.LANCZOS)
    return np.array(im)


def _trophy():
    """The narração's gold cup, its band saying this series."""
    src = inspect.getsource(N._trophy).replace('"MD5 · 2026"', '"MD3 2V2"')
    space = dict(vars(N))
    exec(src, space)
    return space["_trophy"]()




def _rank_tag(login):
    """A rank's name on a plate over its column (gold for the Ouro 1)."""
    ctx = S["ctx"]
    _, name = RANK[login]
    gold = login == "mukkinhas"
    return _plate(name, 34 if gold else 28, (255, 214, 90) if gold else ctx.cores["noite"],
                  ctx.cores["noite"] if gold else ctx.cores["branco"], pad=20)


def _disc(r, ring, text=None, emblem=None):
    """A navy disc in its team's ring: initials over a head, or a rank's emblem."""
    s = 2 * r + 8
    im, d = P.pil_rgba(s, s)
    d.ellipse((4, 4, s - 4, s - 4), fill=(10, 22, 60, 255), outline=ring + (255,), width=max(3, r // 9))
    if text:
        d.text((s / 2, s / 2 + 1), text, font=_font(int(r * (0.95 if len(text) == 1 else 0.75))),
               fill=(244, 245, 247, 255), anchor="mm")
    if emblem is not None:
        em = Image.fromarray(emblem)
        im.alpha_composite(em, ((s - em.width) // 2, (s - em.height) // 2))
    return np.array(im)


def _arrow(f, a, b, color=(255, 214, 90)):
    """An arrow from a to b, a dark edge under it."""
    p, q = tuple(int(v) for v in a), tuple(int(v) for v in b)
    cv2.arrowedLine(f, p, q, (10, 20, 50), 16, cv2.LINE_AA, tipLength=0.28)
    cv2.arrowedLine(f, p, q, color, 9, cv2.LINE_AA, tipLength=0.28)


def _poster(ctx):
    """The documentary's poster on the game's square: a dark Klein night, a spotlight from above on the Ouro 1
    emblem, UM DOCUMENTÁRIO over MUKKINHAS, DO OURO 1 AO TÍTULO, EM BREVE."""
    w, h = ctx.W, ctx.GAME_H
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    img = np.zeros((h, w, 3), np.float32) + np.array([4, 8, 24], np.float32)
    cone = np.clip(1 - np.abs(xx - w / 2) / (90 + 0.42 * yy), 0, 1) ** 1.6
    img += cone[..., None] * np.array([60, 66, 110], np.float32)
    glow = np.exp(-(((xx - w / 2) / 330) ** 2 + ((yy - 720) / 230) ** 2))
    img += glow[..., None] * np.array([60, 48, 10], np.float32)
    im = Image.fromarray(img.clip(0, 255).astype(np.uint8)).convert("RGBA")
    em = Image.fromarray(_emblem("gold-1", 330))
    halo = Image.new("RGBA", em.size)
    halo.paste((255, 214, 90, 255), mask=em.getchannel("A"))
    halo = halo.filter(ImageFilter.GaussianBlur(24))
    for _ in range(2):
        im.alpha_composite(halo, ((w - em.width) // 2, 720 - em.height // 2))
    im.alpha_composite(em, ((w - em.width) // 2, 720 - em.height // 2))
    d = ImageDraw.Draw(im)
    d.ellipse((w / 2 - 230, 930, w / 2 + 230, 975), fill=(0, 0, 0, 90))
    d.text((w / 2, 166), "UM DOCUMENTÁRIO", font=_font(40), fill=(200, 210, 235, 255), anchor="mm")
    d.text((w / 2, 262), "MUKKINHAS", font=_font(150), fill=(255, 255, 255, 255), anchor="mm",
           stroke_width=3, stroke_fill=(0, 0, 0, 255))
    d.text((w / 2, 362), "DO OURO 1 AO TÍTULO", font=_font(50), fill=(255, 214, 90, 255), anchor="mm")
    d.text((w / 2, h - 60), "EM BREVE", font=_font(46), fill=(235, 238, 245, 255), anchor="mm")
    d.line([(w / 2 - 260, h - 60), (w / 2 - 150, h - 60)], fill=(235, 238, 245, 160), width=3)
    d.line([(w / 2 + 150, h - 60), (w / 2 + 260, h - 60)], fill=(235, 238, 245, 160), width=3)
    return np.array(im.convert("RGB"))


def setup(ctx):
    C.setup(ctx)
    N.C.setup(ctx)  # the narração's helpers read their own copy of the shared state
    st = ctx.clock.starts
    S["t"] = t = {
        "gol_jk": T(GOL_JK, PAI), "replay_jk": T(REPLAY_JK, PAI), "chamando": T(CHAMANDO, PAI), "pai": T(PAI_W, PAI),
        "intimidade": T(INTIMIDADE, PAI), "freeze": T(FREEZE_PAI, PAI),
        "ot_gol": T(OT_GOL, OURO), "conseguiu": T(CONSEGUIU, OURO), "defesa": T(DEFESA_W, OURO),
        "ataque": T(ATAQUE_W, OURO), "enrolado": T(ENROLADO, OURO), "azul": T(AZUL_W, AZUL),
        "chat": T(CHAT, CAIXAO), "riso": T(RISO, CAIXAO), "riso_fim": T(RISO_FIM, CAIXAO),
        "medidas": T(MEDIDAS, CAIXAO), "caixao": T(CAIXAO_W, CAIXAO), "jp": T(JP_W, CAIXAO),
        "sujo": T(SUJO_W, SUJO), "ater": T(ATER, SUJO), "gol_duo": T(GOL_DUO, SUJO), "jp2": T(JP2, SUJO),
        "participacao": T(PARTICIPACAO, SUJO),
        "venceu": T(VENCEU, STINGER), "mvp": T(MVP_W, FINAL_C), "campeao": [T(x, FINAL_C) for x in CAMPEAO],
        "oque": T(OQUE, FINAL_C), "nossa": T(NOSSA, FINAL_C),
        "faca": T(FACA, AMARGO), "queijo": T(QUEIJO, AMARGO), "mao": T(MAO, AMARGO), "doc": T(DOC_W, DOC),
        "fim": ctx.clock.length, "starts": list(st),
    }
    S["bug"] = _bug()
    S["serie"] = {
        PAI: (t["gol_jk"] - 3.4, t["gol_jk"] - 0.2,
              P.label_plate("TIME ERIKMD01 × TIME DUOIINGGOO|JOGO 1 · MD3", size=46)),
        OURO: (st[OURO] + 0.05, t["ot_gol"] - 0.1,
               P.label_plate("ERIKMD01 × O_JKXSS · JOGO 2|PRORROGAÇÃO · 3 × 3", size=46, fill=OURO_C,
                             ink=ctx.cores["noite"])),
        CAIXAO: (st[CAIXAO] + 0.05, t["medidas"] - 0.3,
                 P.label_plate("JOGO 3 · MD3 · DECISIVO", size=50, fill=VERMELHO, ink=(255, 255, 255))),
        FINAL: (st[FINAL] + 0.05, t["venceu"] - 0.05,
                P.label_plate("MD3 2V2 · JOGO 3|EU E DUOLINGO × MUKKINHAS E JK", size=46)),
    }
    # the ball's dad
    S["pai_freeze"] = _jogo_frame(FREEZE_PAI)
    S["papai"] = _balloon("PAPAI!")
    S["coracao"] = _heart_sprite()
    S["tag_jk"] = _plate("JK · O PAI", 44, ctx.cores["noite"], (255, 214, 90))
    rng = np.random.default_rng(4)
    S["hearts"] = [dict(t=t["pai"] + rng.uniform(0, 2.8), x=rng.uniform(140, 940), s=rng.uniform(0.5, 1.15),
                        v=rng.uniform(260, 420), w=rng.uniform(0, 6.3)) for _ in range(26)]
    # the golden goal
    S["gol_ouro"] = P.stamp_sprite(["GOL DE OURO", "141 KM/H"], color=OURO_C, size=124, angle=-6)
    S["defesa"] = P.stamp_sprite(["DEFESA?"], color=VERMELHO, size=120, angle=6)
    S["ataque"] = P.stamp_sprite(["ATAQUE!"], color=VERDE, size=130, angle=-5)
    S["x"], S["ok"] = _mark(False), _mark(True)
    S["enrolado"] = _plate("NARRADOR ENROLADO", 40, (255, 140, 30), (20, 10, 0))
    S["yarn"] = _yarn_path(np.random.default_rng(9))
    S["vig"] = N._vignette(1080, 1080)
    S["conf_ouro"] = P.confetti_plan(rng, 200, t["ot_gol"], 60, 1020, ctx.H + 20, burst=True)
    S["azul"] = P.label_plate("TIME ERIKMD01 VENCE|1 × 1 NA SÉRIE · VAI PRO JOGO 3", size=56)
    S["conf_azul"] = P.confetti_plan(rng, 180, t["azul"] - 0.1, 0, ctx.W, -10,
                                     cores=[(0, 47, 167), (120, 170, 255), (255, 255, 255)])
    # the coffin
    S["chat"] = C.chat_card("BlacklistOficial (pao_919)", "JP so de cintura cobre o caixao", width=900)
    S["tape"] = _tape(720)
    S["tape_case"] = _tape_case()
    S["medindo"] = _plate("TIRANDO AS MEDIDAS…", 40, (255, 214, 40), (30, 30, 30))
    S["caixao_spr"] = _coffin()
    S["amarelo"] = _yellow_card()
    S["assist"] = P.stamp_sprite(["ASSISTÊNCIA", "DO JP"], color=VERDE, size=120, angle=-6)
    S["conf_jp"] = P.confetti_plan(rng, 140, t["jp2"], 200, 880, ctx.H + 20, burst=True,
                                   cores=[VERDE, (180, 255, 120), (255, 255, 255)])
    # the 2v2: the winners' card on the stinger, then the post-game table
    S["star"] = N._star()
    S["trophy"] = _trophy()
    S["rays"] = N.S["rays"] = N._ray_sprite(900)
    S["vencedor"] = P.label_plate("VENCEDOR|TIME MUKKINHAS", size=84, fill=OURO_C, ink=ctx.cores["noite"])
    S["placar"] = P.label_plate("6 × 4 · SÉRIE 2 × 1", size=60)
    S["conf_chuva"] = (P.confetti_plan(rng, 220, t["venceu"], 0, ctx.W, -10, cores=[OURO_C, (0, 47, 167), (255, 255, 255)])
                       + sum((P.confetti_plan(rng, 160, c, 0, ctx.W, -10, cores=[OURO_C, (255, 236, 150), (255, 255, 255)])
                              for c in t["campeao"]), []))
    _, _, k, _ = TABELA
    r = round(CABECAS_R * k) + 4
    S["cabecas"] = {l: _disc(r, ring, text) for l, _, ring, text in CABECAS}
    S["emblemas"] = {l: _disc(r + 8, ring, emblem=_emblem(RANK[l][0], int(1.5 * r))) for l, _, ring, _ in CABECAS}
    S["topo"] = [_disc(round(42 * k) + 4, LARANJA_RL, x) for x in ("D", "L")]
    S["placar_cab"] = [_disc(PLACAR_R + 3, ring, text) for _, ring, text in PLACAR_CABECAS]
    S["mesa"] = _mesa()
    S["amargo_fr"] = _amargo()
    S["nome"] = _nome(S["mesa"])
    t["segura"] = st[FINAL_D]
    S["ranks"] = {l: _rank_tag(l) for l in RANK}
    S["mvp"] = _plate("MVP", 40, VERMELHO, (255, 255, 255))
    S["ouro1"] = P.stamp_sprite(["UM OURO 1", "CAMPEÃO?!"], color=OURO_C, size=130, angle=-6)
    # the bitter taste
    S["nuvem"] = N._cloud()
    S["laranja"] = P.label_plate("TIME LARANJA|EU E DUOLINGO", size=50, fill=LARANJA_RL, ink=(20, 10, 0))
    S["chuva"] = [(rng.uniform(0, 1), rng.uniform(-150, 150), rng.uniform(0.8, 1.2)) for _ in range(34)]
    S["faca"], S["queijo"] = _knife(), _cheese()
    S["poster"] = _poster(ctx)
    S["grain"] = np.random.default_rng(3).integers(-8, 8, (40, ctx.GAME_H // 4, ctx.W // 4, 1)).astype(np.int16)


# ---------------------------------------------------------------------------------------------------- the final


def _winners(f, o, ctx):
    """The stinger's 1.6 s on the live's Klein: VENCEDOR · TIME MUKKINHAS, the cup flying in, the score."""
    t = S["t"]
    g = t["venceu"]
    if not _in(o, g, t["starts"][FINAL_C]):
        return
    sq0 = ctx.CAM_H
    x = o - g
    P.blit(f, S["vencedor"], ctx.W / 2, sq0 + 190 - 40 * (1 - P.ease_out(min(1, x / 0.25))),
           0.85 + 0.15 * P.back(min(1, x / 0.25)), min(1.0, x / 0.1))
    fly0, fly1 = g + 0.2, g + 0.75
    cx, cy = ctx.W / 2, sq0 + 600
    if o >= fly1:
        N._rays(f, cx, cy, o, min(1.0, (o - fly1) / 0.3))
    if o >= fly0:
        k = P.ease_out(min(1.0, (o - fly0) / (fly1 - fly0)))
        x0, y0 = ctx.W - 100, sq0 + 1000  # from the bottom right, under the card's plate
        px = x0 + (cx - x0) * k
        py = y0 + (cy - y0) * k + 80 * math.sin(math.pi * k)
        spin = (1 - k) * 360 if k < 1 else 4 * math.sin(o * 3)
        P.blit(f, S["trophy"], px, py, 0.2 + 0.55 * k, 1.0, angle=spin)
        if k >= 1:
            u = o - fly1
            for j in range(4):
                gx = px + 230 * math.cos(j * 1.6 + u * 0.8)
                gy = py - 60 + 90 * math.sin(j * 1.3 + u)
                tw = max(0.0, math.sin(u * 5 + j * 2))
                P.blit(f, S["star"], gx, gy, 0.45 * tw + 0.01, tw, angle=u * 90)
    if x > 0.6:
        P.blit(f, S["placar"], ctx.W / 2, sq0 + 950, P.back(min(1.0, (x - 0.6) / 0.25)), min(1.0, (x - 0.6) / 0.1))


def _table(f, o, ctx):
    """Over the live's post-game table: the heads covered, MVP, then the ranks on "o que é isso?"."""
    t = S["t"]
    st = t["starts"]
    if not _in(o, st[FINAL_C], st[AMARGO]):
        return
    # MVP: mukkinhas' column glowing gold, MVP on it
    if o >= t["mvp"]:
        u = o - t["mvp"]
        a = min(1.0, u / 0.2) * (0.65 + 0.35 * math.sin(u * 6) ** 2)
        x0, y0 = _tb(*COLUNA_MVP[:2])
        x1, y1 = _tb(*COLUNA_MVP[2:])
        glow = np.zeros((int(y1 - y0) + 80, int(x1 - x0) + 80, 4), np.uint8)
        cv2.rectangle(glow, (40, 40), (glow.shape[1] - 40, glow.shape[0] - 40), (255, 214, 90, 255), 14)
        glow = cv2.GaussianBlur(glow, (0, 0), 9)
        cv2.rectangle(glow, (40, 40), (glow.shape[1] - 40, glow.shape[0] - 40), (255, 226, 120, 255), 5)
        P.blit(f, glow, (x0 + x1) / 2, (y0 + y1) / 2, 1.0, a)
        P.blit(f, S["mvp"], (x0 + x1) / 2, y1 + 42, 1.1 * P.back(min(1.0, u / 0.25)), min(1.0, u / 0.08), angle=-4)
    # the heads: initials until "o que é isso?", then each turns (a flip) into its rank's emblem
    for i, (l, x, _, _) in enumerate(CABECAS):
        cx, cy = _tb(x, CABECAS_Y)
        u = o - t["oque"] - 0.1 * i
        if u < 0.12:
            sx = 1.0 if u < 0 else max(0.02, 1 - u / 0.12)
            spr = S["cabecas"][l]
        else:
            sx = min(1.0, (u - 0.12) / 0.12)
            spr = S["emblemas"][l]
        if sx < 1:
            spr = cv2.resize(spr, (max(2, int(spr.shape[1] * sx)), spr.shape[0]), interpolation=cv2.INTER_AREA)
        pulse = 1 + (0.08 * math.sin(u * 8) if l == "mukkinhas" and u > 0.3 else 0)
        P.blit(f, spr, cx, cy, pulse, 1.0)
        if u > 0.24:
            k = min(1.0, (u - 0.24) / 0.2)
            P.blit(f, S["ranks"][l], cx, _tb(x, 300)[1], P.back(k) * pulse, k)
    for (x, y), spr in zip(TOPO, S["topo"]):
        P.blit(f, spr, *_tb(x, y), 1.0, 1.0)
    if _in(o, t["oque"] + 0.35, st[AMARGO]):
        P.stamp_in(f, S["ouro1"], ctx.W / 2, ctx.CAM_H + 700, o, t["oque"] + 0.35)


def _bitter(f, o, ctx):
    """The bitter taste: a rain cloud over him, TIME LARANJA, the knife and the cheese slipping."""
    t = S["t"]
    st = t["starts"]
    if not _in(o, st[AMARGO], st[DOC]):
        return
    x = o - st[AMARGO]
    ca = min(1.0, x / 0.3)
    ccx, ccy = HEAD[0], 95 + 5 * math.sin(o * 2)
    for ph, dx, sp in S["chuva"]:
        yy = (x * sp * 1.6 + ph) % 1.0
        py = ccy + 50 + yy * 230
        px = ccx + dx - yy * 16
        cv2.line(f, (int(px), int(py)), (int(px - 4), int(py + 26)), (150, 185, 235), 4, cv2.LINE_AA)
    P.blit(f, S["nuvem"], ccx, ccy, 0.75, ca)
    P.blit(f, S["laranja"], ctx.W / 2, ctx.CAM_H + 990, 0.9 * P.back(min(1.0, x / 0.25)), ca)
    for spr, at, cx, spin in ((S["faca"], t["faca"], 330, -1), (S["queijo"], t["queijo"], 750, 1)):
        if o < at:
            continue
        u = o - at
        y = ctx.CAM_H + 560 + 10 * math.sin(u * 4)
        ang = 6 * math.sin(u * 3)
        if o >= t["mao"]:
            v = o - t["mao"]
            y += 1600 * v * v + 100 * v
            ang += 220 * v * spin
        P.blit(f, spr, cx, y, 1.7 * P.back(min(1.0, u / 0.2)), 1.0, angle=ang)


def _in(o, a, b):
    return a <= o < b


def _env(o, a, b, fade_in=0.15, fade_out=0.2):
    if not a <= o < b:
        return 0.0
    return min(1.0, (o - a) / fade_in) * min(1.0, (b - o) / fade_out)


def _end(k):
    t = S["t"]
    return t["starts"][k + 1] if k + 1 < len(t["starts"]) else t["fim"]


def _pai_view(o):
    """The frozen replay's push: its zoom and where the ball's centre is in the game's square."""
    x = max(0.0, o - S["t"]["freeze"])
    k = P.ease_out(min(1.0, x / 0.35))
    z = 1.0 + 0.3 * k + 0.03 * x
    return z, BALL[0] + (BALL_TO[0] - BALL[0]) * k, BALL[1] + (BALL_TO[1] - BALL[1]) * k


def _push(img, z, cx, cy):
    """img pushed in by z about (cx, cy), the same size."""
    h, w = img.shape[:2]
    m = np.float32([[z, 0, cx - z * cx], [0, z, cy - z * cy]])
    return cv2.warpAffine(img, m, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)




def antes(f, o, ctx):
    t = S["t"]
    st = t["starts"]
    cam = f[:ctx.CAM_H]
    game = f[ctx.CAM_H:ctx.CAM_H + ctx.GAME_H]
    # "pai": the replay frozen on the ball over JK's car, pushed in, a pink glow
    if _in(o, t["freeze"], _end(PAI)):
        x = o - t["freeze"]
        fr = S["pai_freeze"][:, 420:1500]
        z, px, py = _pai_view(o)
        m = np.float32([[z, 0, px - z * BALL[0]], [0, z, py - z * BALL[1]]])
        sq = cv2.warpAffine(fr, m, (1080, 1080), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        k = min(1.0, x / 0.3)
        pink = sq.astype(np.float32) * (1 - 0.18 * k) + np.array(ROSA, np.float32) * 0.18 * k
        game[:] = (pink * (1 - 0.35 * k * S["vig"][..., None]) + np.array([120, 20, 70], np.float32) * 0.35 * k
                   * S["vig"][..., None]).clip(0, 255).astype(np.uint8)
    # overtime until the golden goal: the game's half beating red with a heart
    if _in(o, st[OURO], t["ot_gol"]):
        x = o - st[OURO]
        span = t["ot_gol"] - st[OURO]
        rate = 1.3 + 1.6 * x / max(span, 0.1)
        beat = max(0.0, math.cos(2 * math.pi * x * rate)) ** 6
        k = 0.55 + 0.45 * beat
        game[:] = (game.astype(np.float32) * (1 - k * S["vig"][..., None] * 0.7)
                   + np.array([190, 10, 20], np.float32) * k * S["vig"][..., None] * 0.75).clip(0, 255).astype(np.uint8)
    # his laugh: the camera bouncing
    e = _env(o, t["riso"], t["riso_fim"], 0.1, 0.3)
    if e > 0:
        x = o - t["riso"]
        dy = 14 * e * abs(math.sin(x * 2 * math.pi * 3.2))
        cam[:] = P.warp(cam.copy(), 1.0 + 0.04 * e, ctx.W / 2, ctx.CAM_H / 2, 0, -dy, 1.5 * e * math.sin(x * 9))
    # "o narrador tá todo enrolado": the camera wobbles inside the yarn
    e = _env(o, t["enrolado"], _end(OURO) + 0.05, 0.2, 0.15)
    if e > 0:
        x = o - t["enrolado"]
        cam[:] = P.warp(cam.copy(), 1.0 + 0.03 * e, ctx.W / 2, ctx.CAM_H / 2, 0, 0, 3.5 * e * math.sin(x * 7))
    # the final: the scorebug's heads covered; the table's cut name written whole, its last clean frame held
    if _in(o, st[FINAL], t["venceu"]):
        for (x, _, _), spr in zip(PLACAR_CABECAS, S["placar_cab"]):
            P.blit(f, spr, *_tb(x, PLACAR_Y, PLACAR), 1.0, 1.0)
    if _in(o, t["segura"], st[AMARGO]):
        game[:] = S["mesa"]
    if _in(o, st[FINAL_C], st[AMARGO]):
        P.blit(f, S["nome"], S["nome"].shape[1] / 2, ctx.CAM_H + 198 + S["nome"].shape[0] / 2, 1.0, 1.0)
    # the bitter taste: the replay held, pushing in slowly, its colour draining
    if _in(o, st[AMARGO], st[DOC]):
        x = o - st[AMARGO]
        sq = _push(S["amargo_fr"], 1.0 + 0.025 * x, ctx.W / 2, 540).astype(np.float32)
        gray = sq.mean(axis=2, keepdims=True) * np.array([0.92, 0.97, 1.08], np.float32)
        k = min(0.65, 0.12 * x)
        game[:] = (sq * (1 - k) + gray * k * 0.85).clip(0, 255).astype(np.uint8)
    # each "é campeão!": the table punched in towards the MVP's column
    if _in(o, t["campeao"][0], st[AMARGO]):
        z = 1.0
        for b in t["campeao"]:
            u = o - b
            if 0 <= u < 1.6:
                z = max(z, 1.0 + 0.07 * math.exp(-u * 3.5) * min(1.0, u / 0.06))
        if z > 1.001:
            game[:] = _push(game.copy(), z, _tb(*COLUNA_MVP[:2])[0] + 110, 560)
    # the documentary's poster on the game's square, film grain and a flicker
    if o >= st[DOC]:
        x = o - st[DOC]
        z = 1.0 + 0.03 * x
        sq = _push(S["poster"], z, ctx.W / 2, 420)
        gr = cv2.resize(S["grain"][int(o * 24) % len(S["grain"])].astype(np.float32), (ctx.W, ctx.GAME_H),
                        interpolation=cv2.INTER_NEAREST)[..., None]
        flick = 0.94 + 0.06 * math.sin(o * 37) * math.sin(o * 11)
        game[:] = (sq.astype(np.float32) * flick + gr).clip(0, 255).astype(np.uint8)
    return f


def depois(f, o, ctx):
    t = S["t"]
    sq0 = ctx.CAM_H
    st = t["starts"]
    # the broadcast's corner while the hook is on
    a = _env(o, 0.05, t["gol_jk"] - 0.4, 0.25, 0.25)
    if a > 0:
        P.blit(f, S["bug"], 40 + S["bug"].shape[1] / 2, 64, 1.0, a)
    # the series' plates
    for k, (a0, a1, spr) in S["serie"].items():
        a = _env(o, a0, a1, 0.2, 0.25)
        if a > 0:
            x = o - a0
            y = sq0 + (95 if k == FINAL else 150)  # FINAL's screen has the live's scorebug from 190 down
            P.blit(f, spr, ctx.W / 2, y - 24 * (1 - P.ease_out(min(1, x / 0.25))), 1.0, a)
    # JK's goal, its replay
    if _in(o, t["replay_jk"], t["freeze"]):
        C.replay_chrome(f, sq0, o, t["replay_jk"], lento=False)
    # "pai": the ball's balloon, JK · O PAI pointing at his car, hearts
    if _in(o, t["pai"] - 0.05, _end(PAI) + 0.1):
        x = o - t["pai"] + 0.05
        z, bx, by = _pai_view(o)
        by += sq0
        spr = S["papai"]
        h, w = spr.shape[:2]
        tip_dx, tip_dy = 40 - w / 2, h - 8 - h / 2  # the tail's tip from the balloon's centre
        P.blit(f, spr, bx - tip_dx + 20, by - BALL_R * z - tip_dy, P.back(min(1.0, x / 0.22)), min(1.0, x / 0.08),
               angle=3 * math.sin(x * 6))
    if _in(o, t["freeze"] + 0.15, _end(PAI) + 0.1):
        x = o - t["freeze"] - 0.15
        z, px, py = _pai_view(o)
        cx, cy = px + z * (CARRO[0] - BALL[0]), sq0 + py + z * (CARRO[1] - BALL[1])
        k = P.ease_out(min(1.0, x / 0.3))
        tx, ty = 290, sq0 + 1000
        if k > 0.3:
            _arrow(f, (tx + 40, ty - 40), (tx + 40 + (cx - 60 - tx - 40) * k, ty - 40 + (cy + 50 - ty + 40) * k))
        P.blit(f, S["tag_jk"], tx, ty, P.back(min(1.0, x / 0.25)), min(1.0, x / 0.1))
    for p in S["hearts"]:
        u = o - p["t"]
        if u < 0 or u > 2.2 or o >= _end(PAI) + 0.1:
            continue
        P.blit(f, S["coracao"], p["x"] + 30 * math.sin(u * 3 + p["w"]), ctx.H - 120 - p["v"] * u,
               p["s"] * min(1.0, u / 0.15), min(1.0, (2.2 - u) / 0.5), angle=12 * math.sin(u * 4 + p["w"]))
    # the golden goal
    P.draw_confetti(f, o, S["conf_ouro"], y_min=0, y_max=ctx.H)
    if _in(o, t["ot_gol"] + 0.1, t["defesa"] - 0.05):
        P.stamp_in(f, S["gol_ouro"], ctx.W / 2, sq0 + 690, o, t["ot_gol"] + 0.1)
    if _in(o, t["defesa"], t["ataque"]):
        P.stamp_in(f, S["defesa"], ctx.W / 2, sq0 + 660, o, t["defesa"])
        x = o - t["defesa"] - 0.25
        if x > 0:
            P.blit(f, S["x"], ctx.W / 2 + 290, sq0 + 500, P.back(min(1.0, x / 0.2)), 1.0)
    if _in(o, t["ataque"] + 0.25, t["enrolado"]):
        P.stamp_in(f, S["ataque"], ctx.W / 2, sq0 + 660, o, t["ataque"] + 0.25)
        x = o - t["ataque"] - 0.45
        if x > 0:
            P.blit(f, S["ok"], ctx.W / 2 + 300, sq0 + 500, P.back(min(1.0, x / 0.2)), 1.0)
    # the yarn winding round his head
    if _in(o, t["enrolado"], _end(OURO) + 0.05):
        x = o - t["enrolado"]
        loops = S["yarn"]
        drawn = min(1.0, x / 1.2) * len(loops)  # one loop after another, each wound from its start
        for i, pts in enumerate(loops):
            n = int(min(1.0, max(0.0, drawn - i)) * len(pts))
            if n < 2:
                break
            p = pts[:n].copy()
            p[:, 0] += 6 * math.sin(o * 5)
            cv2.polylines(f, [p.astype(np.int32)], False, (150, 60, 40), 13, cv2.LINE_AA)
            cv2.polylines(f, [p.astype(np.int32)], False, (255, 120, 80), 7, cv2.LINE_AA)
        P.blit(f, S["enrolado"], ctx.W / 2, 56, P.back(min(1.0, x / 0.25)), min(1.0, x / 0.1))
    # "vitória do time azul"
    if o >= st[AZUL] - 0.1 and o < st[CAIXAO]:
        P.draw_confetti(f, o, S["conf_azul"], y_min=0, y_max=ctx.H)
    a = _env(o, t["azul"], _end(AZUL) + 0.05, 0.15, 0.15)
    if a > 0:
        x = o - t["azul"]
        P.blit(f, S["azul"], ctx.W / 2, sq0 + 520, 0.85 + 0.15 * P.back(min(1, x / 0.22)), a)
    # the coffin: pao_919's message, the tape measure unrolling, the coffin dropping in
    C.card_in(f, S["chat"], ctx.W / 2, sq0 + 360, o, t["chat"], t["medidas"] - 0.1)
    if _in(o, t["medidas"] - 0.1, t["sujo"] + 0.4):
        out = P.ease_out(min(1.0, max(0.0, (o - t["sujo"] + 0.1) / 0.4)))
        u = o - t["medidas"]
        ty = sq0 + 760 + out * 700
        if u > 0:
            ln = int(min(1.0, u / 0.8) * 680)
            if ln > 4:
                P.blit(f, S["tape"][:, :ln], 110 + ln / 2, ty, 1.0, 1.0)
            if u < t["caixao"] - t["medidas"] + 0.2:
                P.blit(f, S["medindo"], 420, ty - 100, P.back(min(1.0, u / 0.2)), min(1.0, u / 0.1))
        P.blit(f, S["tape_case"], 90, ty, 1.0, min(1.0, (u + 0.1) / 0.1), angle=-u * 300 if 0 < u < 0.8 else 0)
        if o >= t["caixao"]:
            v = o - t["caixao"]
            drop = min(1.0, v / 0.22)
            cy = ctx.H - 340 - (1 - drop ** 2) * 900 + (8 * math.exp(-max(0.0, v - 0.22) * 12)
                                                      * math.sin(max(0.0, v - 0.22) * 40))
            P.blit(f, S["caixao_spr"], 880 + out * 500, cy, 1.0, 1.0, angle=-3)
    # "jogar sujo": the referee's yellow card
    a = _env(o, t["sujo"] - 0.05, t["ater"] + 0.6, 0.1, 0.2)
    if a > 0:
        x = o - t["sujo"] + 0.05
        P.blit(f, S["amarelo"], ctx.W - 200, sq0 + 330 + (1 - P.ease_out(min(1, x / 0.2))) * 300, 1.0, a,
               angle=-8 + 4 * math.sin(x * 10))
    # JP's assist
    P.draw_confetti(f, o, S["conf_jp"], y_min=0, y_max=ctx.H)
    if _in(o, t["jp2"] + 0.1, _end(SUJO) + 0.1):
        P.stamp_in(f, S["assist"], ctx.W / 2, sq0 + 620, o, t["jp2"] + 0.1)
    # the 2v2: the winners' card on the stinger, the table, the bitter taste
    _winners(f, o, ctx)
    if t["venceu"] <= o < st[AMARGO]:
        P.draw_confetti(f, o, S["conf_chuva"], y_min=0, y_max=ctx.H)
    _table(f, o, ctx)
    _bitter(f, o, ctx)
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def _music_box():
    """A music box's little rising tune, for the ball's dad."""
    sr = C.SR
    out = np.zeros(int(1.8 * sr), np.float32)
    for i, f0 in enumerate([1046.5, 1318.5, 1568.0, 2093.0, 1568.0, 2637.0]):
        P.place_in(out, 0.45 * P.tone(f0, 0.8, harm=((1, 1.0), (3, 0.18), (5, 0.06)), attack=0.002, tau=0.25),
                   i * 0.14)
    return P.peak1(out)


def _zip(d=0.7):
    """A tape measure pulled out: a ratchet's clicks speeding up."""
    sr = C.SR
    out = np.zeros(int(d * sr), np.float32)
    t = np.arange(int(0.012 * sr)) / sr
    rng = np.random.default_rng(5)
    at = 0.0
    gap = 0.045
    while at < d - 0.02:
        click = P.band(rng.standard_normal(len(t)).astype(np.float32), 2000, 8000) * C.env(t, 0.0005, 0.003)
        P.place_in(out, click, at)
        at += gap
        gap = max(0.012, gap * 0.9)
    return P.peak1(out)


def _thud():
    """A heavy wooden box landing: a low knock and a rattle."""
    sr = C.SR
    t = np.arange(int(0.6 * sr)) / sr
    knock = np.sin(2 * np.pi * np.cumsum(90 + 60 * np.exp(-t / 0.02)) / sr) * C.env(t, 0.001, 0.12)
    rng = np.random.default_rng(8)
    wood = P.band(rng.standard_normal(len(t)).astype(np.float32), 300, 1800) * C.env(t, 0.001, 0.05) * 0.6
    return P.peak1(np.tanh(1.5 * (knock + wood)).astype(np.float32))


def _projector(d):
    """A film projector's rattle: soft clicks at 24 a second over a hum."""
    sr = C.SR
    n = int(d * sr)
    out = 0.08 * np.sin(2 * np.pi * 100 * np.arange(n) / sr).astype(np.float32)
    t = np.arange(int(0.01 * sr)) / sr
    rng = np.random.default_rng(6)
    for at in np.arange(0, d - 0.02, 1 / 24):
        click = P.band(rng.standard_normal(len(t)).astype(np.float32), 1500, 6000) * C.env(t, 0.0005, 0.003)
        P.place_in(out, 0.5 * click, at)
    k = np.arange(n) / sr
    return P.peak1(out * np.minimum(1, k / 0.1) * np.minimum(1, (d - k) / 0.3))


def sons(ctx):
    t = S["t"]
    st = t["starts"]
    sr = ctx.SR
    gols = sorted((ctx.VIDEOS / "Lives/2026-11-24/Shorts/Partes/final/coro").glob("gol*.mp3"))
    rng = np.random.default_rng(1)
    gooool = F.crowd_voices(sr, gols, [0.08], 1, rng, spread=0.06)
    out = [(0.0, "impact-boom", -9)]
    # JK's goal, the ball's dad
    out += [(t["gol_jk"] - 0.03, F.roar(sr, 2.6, 3, gooool), -13), (t["gol_jk"], "impact-boom", -10),
            (t["replay_jk"], P.whoosh(0.4), -16),
            (t["pai"] - 0.05, "pop", -10), (t["pai"], _music_box(), -15), (t["intimidade"], "uuuh", -11),
            (t["freeze"] + 0.15, P.whoosh(0.35), -18)]
    # the golden goal
    out += [(st[OURO], N._heart(t["ot_gol"] - st[OURO], 0.6), -8),
            (t["ot_gol"] - 0.03, F.roar(sr, 4.5, 11, gooool), -3), (t["ot_gol"], "impact-boom", -5),
            (t["ot_gol"], P.pops(10), -12), (t["defesa"] + 0.02, P.buzzer(), -11),
            (t["ataque"] + 0.25, P.ding(1568.0), -11), (t["ataque"] + 0.35, P.ding(2093.0), -15),
            (t["enrolado"] + 0.05, P.boing(0.9), -13), (t["enrolado"] + 0.6, "apito", -17)]
    out += [(t["azul"] - 0.05, P.fanfare(), -11), (t["azul"], C.applause(_end(AZUL) - t["azul"] + 0.3), -14)]
    # the coffin
    out += [(t["chat"], "pop", -11), (t["medidas"] - 0.1, P.whoosh(0.4), -16), (t["medidas"], _zip(0.8), -12),
            (t["caixao"] + 0.2, _thud(), -6), (t["caixao"] + 0.22, "bonk", -16)]
    out += [(t["sujo"] - 0.05, F.whistle(sr, (0.45,)), -12), (t["sujo"] - 0.1, P.whoosh(0.45), -17),
            (t["gol_duo"] - 0.03, F.roar(sr, 3.0, 5, gooool), -10), (t["gol_duo"], "impact-boom", -9),
            (t["jp2"], P.ding(1318.5), -12), (t["jp2"] + 0.15, P.pops(6), -15),
            (t["participacao"], C.applause(_end(SUJO) - t["participacao"] + 0.3), -16)]
    # the 2v2: the winners' card and the cup, MVP, the stadium's chant on his "é campeão"
    g = t["venceu"]
    out += [(st[FINAL] + 0.05, P.whoosh(0.4), -16),
            (g - 0.05, P.whoosh(0.45), -12), (g, P.fanfare(), -8), (g + 0.1, "coro", -16),
            (g + 0.2, P.whoosh(0.6), -14), (g + 0.75, P.ding(1318.5), -13), (g + 0.75, P.ding(1975.5), -18),
            (t["mvp"], P.ding(1568.0), -13)]
    beats = t["campeao"]
    end = t["oque"] - beats[0] + 0.6 + 0.4
    chant = CH.coro(sr, CH_files(ctx), [b - beats[0] + 0.6 for b in beats], end)
    out.append((beats[0] - 0.6, chant, -8))
    out += [(t["oque"] - 0.03, P.scratch(), -10), (t["oque"] + 0.35, "impact-boom", -6)]
    out += [(t["oque"] + 0.1 * i + 0.1, "pop", -15) for i in range(4)]
    out += [(t["nossa"], F.roar(sr, 2.4, 5), -16)]
    # the bitter taste: rain, the knife and the cheese, the slide whistle, the trombone
    out += [(st[AMARGO], N._rain(st[DOC] - st[AMARGO]), -24), (t["faca"], "pop", -13), (t["queijo"], "pop", -13),
            (t["mao"], "apito", -12), (t["mao"] + 0.05, C.sad_trombone(), -14)]
    # the documentary
    out += [(st[DOC], "impact-boom", -7), (st[DOC], _projector(t["fim"] - st[DOC]), -20)]
    return out


def CH_files(ctx):
    return sorted((ctx.VIDEOS / "Lives/2026-11-20/Shorts/Partes/champion/coro").glob("v*.mp3"))
