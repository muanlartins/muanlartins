"""O narrador entrou em campo (2026-12-05): destaque.py's "extra" for the reel of the farra's MD3 2v2, Aura Vermelha
(paulinhogc8 + duoiinggoo) against Rolo Compressor (pao_919 + mukkinhas), narrated by Luan in the Campeonato scene
with the Narrador filter, until mukkinhas lost power mid-game 1 and the narrator had to play for Rolo Compressor.

The story, in fifteen stretches, in the order it happened (Luan, 2026-12-06): "tem alguma coisa errada com o
mukkinhas, será que ele desconectou?" under the hook title; "eu vou ter que entrar"; the premise ("senhoras e
senhores, o narrador entra na equipe do rolo compressor"); the
kickoff goal that turns game 1 ("2 a 2… mais um golzinho de kickoff"), "o narrador é sensacional, ele já entra para
uma virada de 3 a 2"; the narrator's own goal; pao_919's team chat ("slk luan se melhorou demais, é tu nao deve ser
bot") read on air, "é um elogio, os bots do Rocket League são muito bons"; game 2: "jamais bumparia ninguém, como deu
pra perceber pela minha demolição", Paulinho's goal off the post; "é extremamente difícil narrar e jogar ao mesmo
tempo"; game 3: duoiinggoo's equaliser three seconds from the end ("não, me enrolei"), "tu não me faz isso não";
overtime: "respira, narrador", the golden goal, "a vitória é do time da Aura Vermelha".

Effects, one per beat:
- the broadcast's corner (AO VIVO · NARRAÇÃO) and the narrator's role on a plate over his camera that changes with the
  story: NARRADOR, NARRADOR E JOGADOR, BOT, NARRADOR E JOGADOR again, NARRADOR TONTO;
- the premise as a football substitution board (the fourth official's LED board): SAI mukkinhas, ENTRA o narrador,
  each with their own 3D fan;
- the disconnection: mukkinhas' fan on a card, the connection bars dropping, then the lights going out (his power had
  gone, as he told the chat later);
- the turn: a flash, the stadium's roar and VIROU 3 × 2; "sensacional": five stars lighting one by one;
- the narrator's goal: GOL DO NARRADOR, confetti, punch-ins;
- the chat message as the team chat showed it, then the camera turned robot (steel tint, scanlines, a visor's glow)
  with beeps, BOT on the role plate; ELOGIO stamped on "elogio";
- the halo for "jamais bumparia ninguém", knocked off as the game half freezes on his own demolition, zoomed in;
- the replay of Paulinho's goal: REPLAY chrome, BOING on the post, a horseshoe for "cagado";
- the narrator's brain: a CÉREBRO meter with NARRAR and JOGAR filling into the red, smoke off his head, an alarm;
- game 3's last seconds: a red vignette beating with a heartbeat, the equaliser's flash, EMPATE A 3 SEGUNDOS DO FIM;
  PRORROGAÇÃO · GOL DE OURO;
- "respira, narrador": the Respiração scene's own breathing circle on his camera, then dizzy stars;
- the golden goal: flash, roar, GOL DE OURO; then the champions' stage: duoiinggoo with the cup and paulinhogc8
  jumping on each beat, the losers in front, grey and sad under rain clouds (pao_919, mukkinhas and the narrator who
  played for them), AURA VERMELHA · CAMPEÃ, MVP on duoiinggoo.
Every sound but the voices is synthesised (the stadium's voices are 11-24's and 11-20's edge-tts takes).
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


C = _load("comum_1203_camp", "2026-12-03-comum.py")
F = _load("final_1124_camp", "2026-11-24-final.py")  # roar(), crowd_voices(), whistle()
N = _load("narracao_1204_camp", "2026-12-04-narracao.py")  # the cup, the stars, the cloud, the heart, the rays
P, S = C.P, C.S

# the stretches (destaque's trechos, in order)
(CAIU, ENTRAR, PREMISSA, KICKOFF, SENSACIONAL, GOL_NARRADOR, BOT, ELOGIO, BUMP, TRAVE, CEREBRO, EMPATE, NAO_FAZ,
 RESPIRA, CAMPEA) = range(15)
OURO, VERMELHO, VERDE = (255, 201, 60), (214, 32, 40), (60, 200, 90)
JOGO = "Lives/2026-12-05/15-29-15 Jogo.mp4"
LIVE_A_JOGO = -31.638  # Jogo.mp4's second = Live.mp4's + this (destaque's sync for these stretches)
FAS = "Lives/2026-12-05/Shorts/Partes/campeonato/fas"  # rendered by render_fas.py beside them

# ------------------------------------------------------------------------------------------- the beats (live s)
ENTRA = 8366.02  # "o narrador entra"
DESCONECTOU, LUZ = 8321.99, 8322.55
CARD = 8320.3  # mukkinhas' card pops once the hook title is off
ENTRAR_W = 8360.16  # "entrar"
GOL_KICKOFF = 8397.2  # BlacklistOficial's kickoff goal: 3-2 (BLACKLISTOFICIAL MARCOU!)
SENS = 8413.27  # "sensacional"
GOL_LUAN = 8545.7  # MUANLARTINS MARCOU! (game 1's last goal, 5-3)
REPLAY_LUAN = 8549.5
CHAT, DEVE_BOT, ELOGIO_W = 8558.98, 8562.02, 8576.21
JAMAIS, DEMOLICAO, DEMO_JOGO = 8706.49, 8709.72, 8704.08  # the demolition itself (the blast's first frame), live s
REPLAY_TRAVE, REPLAY_TRAVE_FIM, TRAVE_W, CAGADO = 8730.0, 8737.0, 8736.70, 8737.84
CEREBRO_W, DIFICIL = 8864.67, 8860.23
GOL_EMPATE, ENROLEI = 9482.5, 9483.08
NAO_FAZ_W = 9493.50
RESPIRA_A, RESPIRA_B, TONTO, MEU_DEUS, GOL_OURO = 9581.12, 9582.32, 9583.26, 9585.54, 9590.2
VITORIA, MERECIDA, DUOLINGO = 9605.60, 9608.60, 9614.41

HEAD = (540, 190)
EYES_Y = 525  # his glasses' band in the camera's half  # his head's top in the camera's half (camera_recorte 290,84,740,576 at ×1.46)
PALCO_Y = 1560
PLACA_Y = 975
CAMPEOES = ["paulinhogc8", "duoiinggoo"]  # left, right (the golden goal's scorer, with the cup)
CAMPEOES_POS = [(320, 380, 0.25), (760, 400, 0.1)]
VICES = [("pao_919", "d"), ("muanlartins", "f"), ("mukkinhas", "e")]
VICES_POS = [(230, 245), (540, 250), (850, 245)]

ROLES = [  # the role plate over his camera: (from live s in stretch k, text, fill, ink)
    (CAIU, None, "NARRADOR", None, None),
    (ENTRAR, ENTRAR_W, "NARRADOR E JOGADOR", VERDE, (8, 30, 12)),
    (BOT, DEVE_BOT, "BOT · NÍVEL MÁXIMO", (150, 160, 178), (12, 14, 22)),
    (BUMP, None, "NARRADOR E JOGADOR", VERDE, (8, 30, 12)),
    (RESPIRA, TONTO, "NARRADOR TONTO", (255, 140, 30), (20, 10, 0)),
    (CAMPEA, VITORIA, "NARRADOR", None, None),
]


def _font(size):
    return S["ctx"].grotesk(size)


def T(live, k):
    return C.T(live, k)


# ---------------------------------------------------------------------------------------------------- pictures


def _jogo_frame(live_s):
    """Jogo.mp4's 1920×1080 frame at a Live.mp4 second (the game alone, no overlay)."""
    ctx = S["ctx"]
    win = subprocess.run(["wslpath", "-w", str(ctx.VIDEOS / JOGO)], capture_output=True, text=True).stdout.strip()
    raw = subprocess.run(["ffmpeg.exe", "-v", "error", "-ss", f"{live_s + LIVE_A_JOGO:.3f}", "-i", win, "-frames:v",
                          "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3).copy()


def _fa(name):
    im = Image.open(S["ctx"].VIDEOS / FAS / f"{name}.png").convert("RGBA")
    return np.array(im.crop(im.getbbox()))


def _head(spr, frac=0.62):
    """The top of a fan (head and shoulders) for the cards."""
    return spr[:int(spr.shape[0] * frac)]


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
    t1, t2 = "AO VIVO", "FARRA DA TORCIDA · MD3 2V2"
    w1 = P.text_w(font, t1) + 80
    w2 = P.text_w(font, t2) + 52
    im, d = P.pil_rgba(w1 + w2 + 12, 66)
    ctx.plate(d, 0, 0, w1, 66, VERMELHO + (255,))
    d.ellipse((22, 24, 40, 42), fill=(255, 255, 255, 255))
    d.text((52, 33), t1, font=font, fill=(255, 255, 255, 255), anchor="lm")
    ctx.plate(d, w1 + 12, 0, w2, 66, ctx.cores["noite"] + (235,))
    d.text((w1 + 12 + 26, 33), t2, font=font, fill=ctx.cores["branco"] + (255,), anchor="lm")
    return np.array(P.shadowed(im))


def _sub_board():
    """The fourth official's board: black, LED dots, SAI in red over ENTRA in green, each with a fan's head."""
    w, h = 900, 520
    im, d = P.pil_rgba(w, h)
    d.rounded_rectangle((0, 0, w, h), 30, fill=(14, 14, 18, 255), outline=(70, 70, 80, 255), width=6)
    # the LED grid
    for y in range(18, h - 10, 14):
        for x in range(18, w - 10, 14):
            d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(30, 30, 36, 255))
    big = _font(76)
    small = _font(44)
    rows = [("SAI", "mukkinhas", (255, 60, 60), 1, 140), ("ENTRA", "o narrador", (70, 255, 110), -1, 380)]
    for word, who, col, arrow, cy in rows:
        d.polygon([(60, cy - 30 * arrow), (120, cy - 30 * arrow), (90, cy + 30 * arrow)], fill=col + (255,))
        d.text((150, cy - 34), word, font=big, fill=col + (255,), anchor="lm")
        d.text((150, cy + 40), who, font=small, fill=(235, 235, 240, 255), anchor="lm")
    d.line((40, h / 2, w - 40, h / 2), fill=(60, 60, 70, 255), width=4)
    return np.array(P.shadowed(im))


def _conexao_card():
    """mukkinhas' card: his fan on Noite under his login; the connection's bars are drawn per frame."""
    ctx = S["ctx"]
    w, h = 620, 560
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (240,))
    d.text((40, 52), "mukkinhas", font=_font(48), fill=ctx.cores["klein_claro"] + (255,), anchor="lm")
    fa = Image.fromarray(_head(_fa("mukkinhas_parado_f")))
    fa = fa.resize((int(fa.width * 420 / fa.height), 420), Image.LANCZOS)
    im.alpha_composite(fa, ((w - fa.width) // 2, h - fa.height - 20))
    return np.array(P.shadowed(im))


def _bars(level, color):
    """Four connection bars, `level` of them lit."""
    im, d = P.pil_rgba(150, 120)
    for i in range(4):
        x0 = 10 + i * 36
        top = 100 - (i + 1) * 22
        lit = i < level
        d.rectangle((x0, top, x0 + 24, 104), fill=(color if lit else (90, 96, 110)) + (255,))
    return np.array(im)


def _stars_row(n_lit):
    im, d = P.pil_rgba(620, 130)
    for i in range(5):
        cx, cy, r = 62 + i * 124, 65, 52
        pts = []
        for j in range(10):
            rr = r if j % 2 == 0 else r * 0.42
            a = -math.pi / 2 + j * math.pi / 5
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
        lit = i < n_lit
        d.polygon(pts, fill=((255, 205, 50) if lit else (60, 66, 84)) + (255,), outline=(30, 20, 0, 255))
    return np.array(P.shadowed(im))


def _trophy():
    """The narração's gold cup, its band saying this series."""
    import inspect
    src = inspect.getsource(N._trophy).replace('"MD5 · 2026"', '"MD3 · 2026"')
    space = dict(vars(N))
    exec(src, space)
    return space["_trophy"]()


def _halo():
    im, d = P.pil_rgba(360, 120)
    d.ellipse((10, 20, 350, 100), outline=(255, 226, 120, 255), width=18)
    arr = np.array(im)
    glow = cv2.GaussianBlur(arr, (0, 0), 10)
    out = np.maximum(arr, (glow.astype(np.float32) * 1.4).clip(0, 255).astype(np.uint8))
    return out


def _horseshoe():
    """A lucky horseshoe, open side up: an arc of steel with its nail holes."""
    im, d = P.pil_rgba(240, 240)
    d.arc((20, 20, 220, 220), -30, 210, fill=(205, 208, 218, 255), width=44)
    for a in (-10, 30, 70, 110, 150, 190):
        x = 120 + 78 * math.cos(math.radians(a))
        y = 120 + 78 * math.sin(math.radians(a))
        d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=(80, 84, 96, 255))
    return np.array(P.shadowed(im))


def _brain_meter():
    ctx = S["ctx"]
    w, h = 640, 250
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (238,))
    d.text((30, 44), "CÉREBRO DO NARRADOR", font=_font(40), fill=ctx.cores["branco"] + (255,), anchor="lm")
    for i, s in enumerate(("NARRAR", "JOGAR")):
        y = 110 + i * 70
        d.text((30, y), s, font=_font(32), fill=ctx.cores["branco"] + (255,), anchor="lm")
        d.rectangle((190, y - 20, w - 30, y + 20), outline=ctx.cores["branco"] + (255,), width=3)
    return np.array(im)


def _breath_circle(r, a):
    """The Respiração scene's circle: a soft Klein claro disc with a white ring."""
    s = int(r * 2 + 40)
    im, d = P.pil_rgba(s, s)
    c = s / 2
    d.ellipse((c - r, c - r, c + r, c + r), fill=(120, 170, 255, int(70 * a)), outline=(255, 255, 255, int(220 * a)),
              width=8)
    return np.array(im)


def setup(ctx):
    C.setup(ctx)
    N.C.setup(ctx)  # the narração's helpers read their own copy of the shared state
    k = ctx.clock.starts
    S["t"] = t = {
        "entra": T(ENTRA, PREMISSA), "desconectou": T(DESCONECTOU, CAIU), "luz": T(LUZ, CAIU), "card": T(CARD, CAIU),
        "entrar": T(ENTRAR_W, ENTRAR), "gol_kickoff": T(GOL_KICKOFF, KICKOFF), "sens": T(SENS, SENSACIONAL),
        "gol_luan": T(GOL_LUAN, GOL_NARRADOR), "replay_luan": T(REPLAY_LUAN, GOL_NARRADOR),
        "chat": T(CHAT, BOT), "deve_bot": T(DEVE_BOT, BOT), "elogio": T(ELOGIO_W, ELOGIO),
        "jamais": T(JAMAIS, BUMP), "demolicao": T(DEMOLICAO, BUMP),
        "replay_trave": T(REPLAY_TRAVE, TRAVE), "replay_trave_fim": T(REPLAY_TRAVE_FIM, TRAVE), "trave": T(TRAVE_W, TRAVE), "cagado": T(CAGADO, TRAVE),
        "dificil": T(DIFICIL, CEREBRO), "cerebro": T(CEREBRO_W, CEREBRO),
        "gol_empate": T(GOL_EMPATE, EMPATE), "enrolei": T(ENROLEI, EMPATE), "nao_faz": T(NAO_FAZ_W, NAO_FAZ),
        "respira_a": T(RESPIRA_A, RESPIRA), "respira_b": T(RESPIRA_B, RESPIRA), "tonto": T(TONTO, RESPIRA),
        "meu_deus": T(MEU_DEUS, RESPIRA), "gol_ouro": T(GOL_OURO, RESPIRA),
        "vitoria": T(VITORIA, CAMPEA), "merecida": T(MERECIDA, CAMPEA), "duolingo": T(DUOLINGO, CAMPEA),
        "fim": ctx.clock.length, "starts": list(k),
    }
    t["roles"] = [(T(at, kk) if at else k[kk], txt, fill, ink) for kk, at, txt, fill, ink in ROLES]
    S["role_sprites"] = {txt: _plate(txt, 34, fill or ctx.cores["noite"], ink or ctx.cores["branco"])
                         for _, _, txt, fill, ink in ROLES}
    S["bug"] = _bug()
    S["board"] = _sub_board()
    S["fa_sai"] = _head(_fa("mukkinhas_parado_f"))
    S["fa_entra"] = _head(_fa("muanlartins_cima_f"), 0.7)
    S["conexao"] = _conexao_card()
    S["fa_muk"] = _head(_fa("mukkinhas_parado_f"))
    S["sem_luz"] = _plate("ACABOU A LUZ DELE", 38, (30, 30, 36), (255, 214, 90))
    S["virou"] = P.stamp_sprite(["VIROU!", "3 × 2"], color=(255, 84, 50), size=130, angle=-7)
    S["gol_narrador"] = P.stamp_sprite(["GOL DO", "NARRADOR"], color=OURO, size=120, angle=6)
    S["chat"] = C.chat_card("[EQUIPE] BlacklistOficial (pao_919)", "slk luan se melhorou demais, é tu nao deve ser bot",
                            width=900)
    S["elogio"] = P.stamp_sprite(["É ELOGIO"], color=OURO, size=120, angle=-6)
    S["halo"] = _halo()
    S["demolicao"] = P.stamp_sprite(["DEMOLIÇÃO"], color=(255, 120, 20), size=120, angle=-5)
    S["na_trave"] = P.stamp_sprite(["NA TRAVE…", "E ENTROU"], color=(255, 140, 30), size=110, angle=5)
    S["ferradura"] = _horseshoe()
    S["sorte"] = _plate("SORTE", 54, OURO, ctx.cores["noite"])
    S["meter"] = _brain_meter()
    S["empate"] = P.stamp_sprite(["EMPATE A 3", "SEGUNDOS DO FIM"], color=(255, 70, 60), size=110, angle=-6)
    S["prorrogacao"] = P.label_plate("PRORROGAÇÃO|GOL DE OURO", size=58, fill=OURO, ink=ctx.cores["noite"])
    S["ultimos"] = P.label_plate("JOGO 3 · ÚLTIMOS SEGUNDOS", size=50, fill=VERMELHO, ink=(255, 255, 255))
    S["gol_ouro"] = P.stamp_sprite(["GOL DE OURO"], color=OURO, size=130, angle=-6)
    S["inspira"] = _plate("INSPIRA", 40, (120, 170, 255), ctx.cores["noite"])
    S["expira"] = _plate("EXPIRA", 40, (120, 170, 255), ctx.cores["noite"])
    S["serie"] = {
        BOT: P.label_plate("JOGO 1 · ROLO COMPRESSOR 5 × 3", size=46),
        BUMP: P.label_plate("JOGO 2 · ROLO COMPRESSOR 1 × 0 NA SÉRIE", size=46),
        CEREBRO: P.label_plate("JOGO 2 · AURA VERMELHA 4 × 0", size=46),
    }
    S["star"] = N._star()
    S["trophy"] = _trophy()
    S["rays"] = N.S["rays"] = N._ray_sprite(900)
    S["vig"] = N._vignette(1080, 1080)
    _stage_setup(ctx)
    rng = np.random.default_rng(5)
    S["conf_luan"] = P.confetti_plan(rng, 160, t["gol_luan"], 140, 940, ctx.H + 20, burst=True,
                                     cores=[OURO, (255, 236, 150), VERDE, (255, 255, 255)])
    S["conf_empate"] = P.confetti_plan(rng, 140, t["gol_empate"], 140, 940, ctx.H + 20, burst=True,
                                       cores=[VERMELHO, (255, 120, 120), (255, 255, 255)])
    S["conf_ouro"] = P.confetti_plan(rng, 200, t["gol_ouro"], 60, 1020, ctx.H + 20, burst=True)
    S["conf_chuva"] = (P.confetti_plan(rng, 220, t["vitoria"], 0, ctx.W, -10, cores=[OURO, VERMELHO, (255, 255, 255)])
                       + P.confetti_plan(rng, 220, t["vitoria"] + 2.6, 0, ctx.W, -10,
                                         cores=[OURO, VERMELHO, (255, 236, 150)])
                       + P.confetti_plan(rng, 220, t["vitoria"] + 5.2, 0, ctx.W, -10))
    # the demolition, frozen from the game alone, zoomed on the explosion
    S["demo_freeze"] = _jogo_frame(DEMO_JOGO)
    S["smoke"] = [dict(t=t["dificil"] + rng.uniform(0, 5.5), dx=rng.uniform(-90, 90), r=rng.uniform(26, 50),
                       v=rng.uniform(140, 260)) for _ in range(46)]
    S["scan"] = np.tile(((np.arange(ctx.CAM_H) % 6) < 2).astype(np.float32)[:, None], (1, ctx.W))


# ------------------------------------------------------------------------------------------- the champions' stage


def _name_tag(text, size, fill, ink):
    return N._name_tag(text, size, fill, ink)


def _stage_setup(ctx):
    S["palco"] = _stage_back(ctx)
    S["fa_cima"] = {l: _fa(f"{l}_cima_f") for l in CAMPEOES}
    S["fa_palmas"] = {l: _fa(f"{l}_palmas_f") for l in CAMPEOES}
    S["vices"] = [N._gray_blue(_fa(f"{l}_triste_{lado}")) for l, lado in VICES]
    S["tags"] = [_name_tag(l, 26, ctx.cores["noite"], (255, 214, 90)) for l in CAMPEOES]
    S["vice_tags"] = [_name_tag(l, 22, (70, 76, 92), (205, 210, 222)) for l, _ in VICES]
    S["vice"] = P.label_plate("VICE", size=46, fill=(120, 126, 142), ink=(235, 238, 245))
    S["nuvem"] = N._cloud()
    S["campeas"] = P.label_plate("AURA VERMELHA · CAMPEÃ|MD3 · 2 × 1", size=52, fill=OURO, ink=ctx.cores["noite"])
    S["mvp"] = _plate("MVP", 34, VERMELHO, (255, 255, 255))
    rng = np.random.default_rng(12)
    S["chuva"] = [(rng.uniform(0, 1), rng.uniform(-230, 230), rng.uniform(0.55, 0.8)) for _ in range(46)]


def _stage_back(ctx):
    """The game's square as a night stage in the champions' red: Noite to a dark red, two spotlights, a gold stage."""
    w, h = ctx.W, ctx.GAME_H
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    top, bottom = np.array([10, 12, 40], np.float32), np.array([110, 14, 30], np.float32)
    k = (yy / h)[..., None]
    img = top * (1 - k) + bottom * k
    for sx, sy in ((150, -80), (930, -80)):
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


def _beats():
    t = S["t"]
    return [t["vitoria"], t["merecida"], t["duolingo"]]


def _cup_spot(o):
    x, h, _ = CAMPEOES_POS[1]
    hop = N._hop(o, _beats(), 0.0)
    return x, PALCO_Y - h - hop - 40, 0.36


def _stage(f, o, ctx):
    t = S["t"]
    g = t["vitoria"]
    if o < g:
        return False
    sq0 = ctx.CAM_H
    x = o - g
    game = f[sq0:sq0 + ctx.GAME_H]
    a = min(1.0, x / 0.18)
    game[:] = (game.astype(np.float32) * (1 - a) + S["palco"].astype(np.float32) * a).astype(np.uint8)
    fly0, fly1 = g + 0.55, g + 1.15
    if o >= fly1:
        cx, cy, _ = _cup_spot(o)
        N._rays(f, cx, cy, o, min(1.0, (o - fly1) / 0.3) * 0.9)
    for i, (l, (cx, h, lag)) in enumerate(zip(CAMPEOES, CAMPEOES_POS)):
        u = x - lag
        if u < 0:
            continue
        spr = S["fa_cima"][l] if (i == 1 or int(u / 0.32) % 3 != 2) else S["fa_palmas"][l]
        sc = h / spr.shape[0] * P.back(min(1.0, u / 0.3))
        hop = N._hop(o, _beats(), 0.05 * i) + 6 * math.sin(o * 7 + i * 2.1) + 18 * abs(math.sin(o * 4.2 + i))
        cy = PALCO_Y - hop - sc * spr.shape[0] / 2 + 6
        P.blit(f, spr, cx, cy, sc, min(1.0, u / 0.08))
        if u > 0.35:
            P.blit(f, S["tags"][i], cx, PALCO_Y + 42, 1.0, min(1.0, (u - 0.35) / 0.2))
    # the cup flies in from the top right corner into duoiinggoo's raised hands
    if o >= fly0:
        k = P.ease_out(min(1.0, (o - fly0) / (fly1 - fly0)))
        x0, y0, s0 = ctx.W - 150, sq0 + 120, 0.2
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
    # MVP on duoiinggoo when the narrator names him
    if o >= t["duolingo"]:
        u = o - t["duolingo"]
        cx, h, _ = CAMPEOES_POS[1]
        P.blit(f, S["mvp"], cx + 120, PALCO_Y - h - 10, 1.1 * P.back(min(1.0, u / 0.25)), min(1.0, u / 0.08), angle=8)
    # the losers in front, grey, under rain clouds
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
            P.blit(f, S["vice"], 90, ctx.H - 110, 0.6 * P.back(min(1.0, u / 0.25)), ca, angle=-8)
    return True


# ---------------------------------------------------------------------------------------------------- per frame


def _in(o, a, b):
    return a <= o < b


def _env(o, a, b, fade_in=0.15, fade_out=0.2):
    if not a <= o < b:
        return 0.0
    return min(1.0, (o - a) / fade_in) * min(1.0, (b - o) / fade_out)


def _end(k):
    t = S["t"]
    return t["starts"][k + 1] if k + 1 < len(t["starts"]) else t["fim"]


def antes(f, o, ctx):
    t = S["t"]
    cam = f[:ctx.CAM_H]
    game = f[ctx.CAM_H:ctx.CAM_H + ctx.GAME_H]
    # the bot: steel tint, scanlines and a visor's red glow over his eyes' band, from "deve ser bot" to the end of
    # "elogio"
    e = _env(o, t["deve_bot"] - 0.05, _end(ELOGIO), 0.12, 0.3)
    if e > 0:
        g = cam.astype(np.float32).mean(axis=2, keepdims=True)
        steel = np.concatenate([g * 0.82, g * 0.92, g * 1.08 + 12], axis=2)
        flick = 0.85 + 0.15 * math.sin(o * 40)
        steel *= (1 - 0.28 * S["scan"][..., None]) * flick
        cam[:] = (cam.astype(np.float32) * (1 - e) + steel.clip(0, 255) * e).astype(np.uint8)
    # "acabou a luz": the game's half goes dark with a flicker, back on with the next stretch
    if _in(o, t["luz"], t["starts"][ENTRAR]):
        x = o - t["luz"]
        k = 0.75 if x > 0.25 else (0.75 if int(x * 24) % 2 == 0 else 0.2)
        game[:] = (game.astype(np.float32) * (1 - k)).astype(np.uint8)
    # the demolition: the game's half frozen on it, zoomed in, from "minha demolição"
    if _in(o, t["demolicao"] - 0.05, _end(BUMP)):
        x = o - t["demolicao"] + 0.05
        fr = S["demo_freeze"]
        side = 1080 / (1.0 + 0.35 * P.ease_out(min(1.0, x / 0.3)))
        cx, cy = 960, 540
        x0, y0 = int(cx - side / 2), int(max(0, min(1080 - side, cy - side / 2)))
        sq = cv2.resize(fr[y0:y0 + int(side), x0:x0 + int(side)], (1080, 1080), interpolation=cv2.INTER_CUBIC)
        g = sq.astype(np.float32)
        game[:] = (g * 0.85 + np.array([40, 18, 0], np.float32)).clip(0, 255).astype(np.uint8)
    # game 3's last seconds: a red vignette beating on the game until the equaliser
    if _in(o, t["starts"][EMPATE], t["gol_empate"]):
        x = o - t["starts"][EMPATE]
        span = t["gol_empate"] - t["starts"][EMPATE]
        rate = 1.3 + 1.6 * x / max(span, 0.1)
        beat = max(0.0, math.cos(2 * math.pi * x * rate)) ** 6
        k = 0.4 + 0.45 * beat
        game[:] = (game.astype(np.float32) * (1 - k * S["vig"][..., None] * 0.7)
                   + np.array([170, 10, 20], np.float32) * k * S["vig"][..., None] * 0.5).clip(0, 255).astype(np.uint8)
    # overtime, until the golden goal: the same, slower
    if _in(o, t["meu_deus"], t["gol_ouro"]):
        x = o - t["meu_deus"]
        beat = max(0.0, math.cos(2 * math.pi * x * 2.0)) ** 6
        k = 0.35 + 0.45 * beat
        game[:] = (game.astype(np.float32) * (1 - k * S["vig"][..., None] * 0.7)
                   + np.array([200, 150, 20], np.float32) * k * S["vig"][..., None] * 0.4).clip(0, 255).astype(np.uint8)
    # dizzy: "você está ficando tonto"
    e = _env(o, t["tonto"], t["meu_deus"] + 0.6, 0.3, 0.3)
    if e > 0:
        x = o - t["tonto"]
        ang = 3.0 * e * math.sin(x * 2.6)
        dx = 24 * e * math.sin(x * 1.9 + 1)
        src = cam.copy()
        sway = P.warp(src, 1.0 + 0.04 * e, ctx.W / 2, ctx.CAM_H / 2, dx, 0, ang)
        ghost = P.warp(src, 1.0 + 0.04 * e, ctx.W / 2, ctx.CAM_H / 2, dx + 30 * e * math.sin(x * 3.3),
                       10 * e * math.cos(x * 2.7), -ang)
        cam[:] = (sway.astype(np.float32) * (1 - 0.35 * e) + ghost.astype(np.float32) * 0.35 * e).astype(np.uint8)
    return f


def depois(f, o, ctx):
    t = S["t"]
    sq0 = ctx.CAM_H
    st = t["starts"]
    # the broadcast's corner on the premise, the role plate over his camera all along
    a = _env(o, 0.05, st[ENTRAR] - 0.1, 0.25, 0.25)
    if a > 0:
        P.blit(f, S["bug"], 40 + S["bug"].shape[1] / 2, 64, 1.0, a)
    role, since = None, 0.0
    for at, txt, _, _ in t["roles"]:
        if o >= at:
            role, since = txt, at
    if role and not o >= t["vitoria"] + 0.4:
        spr = S["role_sprites"][role]
        x = o - since
        sc = 1.0 + 0.25 * math.exp(-x * 10) * math.cos(x * 30) if since > 0 else 1.0
        y = ctx.CAM_H - 70 if not _in(o, 0.0, st[ENTRAR]) else 150
        P.blit(f, spr, 40 + spr.shape[1] / 2, y, sc, 1.0)
    # the premise: the substitution board
    if _in(o, t["entra"] - 0.25, st[KICKOFF]):
        x = o - t["entra"] + 0.25
        sc = 0.9 + 0.1 * P.back(min(1.0, x / 0.25))
        cy = sq0 + 720 - 220 * (1 - P.ease_out(min(1.0, x / 0.3)))
        P.blit(f, S["board"], ctx.W / 2, cy, sc, min(1.0, x / 0.1))
        # the fans on the board's right: mukkinhas on SAI, the narrator on ENTRA (popping in on "entra")
        bx = ctx.W / 2 + 300 * sc
        P.blit(f, S["fa_sai"], bx, cy - 120 * sc, 0.32 * sc, 1.0)
        if x > 0.25:
            u = x - 0.25
            P.blit(f, S["fa_entra"], bx, cy + 120 * sc - 10 * abs(math.sin(u * 9)), 0.28 * sc * P.back(min(1, u / 0.2)),
                   1.0)
    # the disconnection: mukkinhas' card with his connection dropping, then the lights out
    if _in(o, t["card"], st[ENTRAR] + 2.6):
        x = o - t["card"]
        lvl = 4 if o < t["desconectou"] - 1.2 else max(0, 4 - int((o - t["desconectou"] + 1.2) / 0.3))
        col = (70, 220, 110) if lvl >= 3 else ((255, 190, 40) if lvl >= 1 else (230, 50, 50))
        card = Image.fromarray(S["conexao"])
        if lvl > 0 or int(o * 4) % 2:
            card.alpha_composite(Image.fromarray(_bars(lvl, col)), (card.width - 190, 50))
        card = np.array(card)
        if o >= t["luz"]:  # lights out: the card goes dark, two eyes' glints left
            k = min(1.0, (o - t["luz"]) / 0.08)
            card[..., :3] = (card[..., :3].astype(np.float32) * (1 - 0.82 * k)).astype(np.uint8)
        sc = 0.9 + 0.1 * P.back(min(1.0, x / 0.2))
        P.blit(f, card, ctx.W / 2, sq0 + 470, sc, min(1.0, x / 0.1) * min(1.0, (st[ENTRAR] + 2.6 - o) / 0.2))
        if o >= t["luz"]:
            P.blit(f, S["sem_luz"], ctx.W / 2, sq0 + 800, P.back(min(1.0, (o - t["luz"]) / 0.2)),
                   min(1.0, (st[ENTRAR] + 2.6 - o) / 0.2))
    # the turn: VIROU 3 × 2
    if _in(o, t["gol_kickoff"] + 0.15, st[SENSACIONAL]):
        P.stamp_in(f, S["virou"], ctx.W / 2, sq0 + 560, o, t["gol_kickoff"] + 0.15)
    # "sensacional": five stars lighting one by one
    if _in(o, t["sens"], st[GOL_NARRADOR]):
        x = o - t["sens"]
        n = min(5, 1 + int(x / 0.22))
        P.blit(f, _stars_row(n), ctx.W / 2, sq0 + 250, 0.95 + 0.05 * math.sin(x * 8), min(1.0, x / 0.1))
    # the narrator's goal
    P.draw_confetti(f, o, S["conf_luan"], y_min=0, y_max=ctx.H)
    if _in(o, t["gol_luan"] + 0.1, t["replay_luan"] + 0.4):
        P.stamp_in(f, S["gol_narrador"], ctx.W / 2, sq0 + 560, o, t["gol_luan"] + 0.1)
    if _in(o, t["replay_luan"], st[BOT]):
        C.replay_chrome(f, sq0, o, t["replay_luan"], lento=False)
    # the series plates at the start of the stretches after a game
    for k_, spr in S["serie"].items():
        a = _env(o, st[k_] + 0.05, st[k_] + 1.8, 0.2, 0.3)
        if a > 0:
            x = o - st[k_]
            P.blit(f, spr, ctx.W / 2, sq0 + 140 - 24 * (1 - P.ease_out(min(1, x / 0.25))), 1.0, a)
    # the chat message, read on air
    C.card_in(f, S["chat"], ctx.W / 2, sq0 + 420, o, t["chat"] - 0.15, st[ELOGIO] - 0.1)
    if _in(o, t["elogio"], _end(ELOGIO)):
        P.stamp_in(f, S["elogio"], ctx.W / 2, sq0 + 560, o, t["elogio"])
    # robot's visor glow across his eyes' band and beeps' rings
    e = _env(o, t["deve_bot"], _end(ELOGIO), 0.1, 0.3)
    if e > 0:
        y = EYES_Y
        band_ = f[y - 30:y + 30, 360:740].astype(np.float32)
        glow = 0.5 + 0.5 * math.sin(o * 12)
        band_ = band_ * (1 - 0.45 * e) + np.array([255, 40, 40], np.float32) * (0.3 + 0.2 * glow) * e
        f[y - 30:y + 30, 360:740] = band_.clip(0, 255).astype(np.uint8)
    # the halo: "jamais", until the demolition knocks it off
    if _in(o, t["jamais"] - 0.1, _end(BUMP)):
        x = o - t["jamais"] + 0.1
        hx, hy = HEAD[0], HEAD[1] - 20 + 6 * math.sin(o * 3)
        ang = 0.0
        if o >= t["demolicao"]:
            u = o - t["demolicao"]
            hx += 420 * u
            hy += -300 * u + 1600 * u * u
            ang = 400 * u
        P.blit(f, S["halo"], hx, hy, 1.0 * P.back(min(1.0, x / 0.25)), min(1.0, x / 0.1), angle=ang)
    if _in(o, t["demolicao"] + 0.05, _end(BUMP)):
        P.stamp_in(f, S["demolicao"], ctx.W / 2, sq0 + 860, o, t["demolicao"] + 0.05)
    # Paulinho's goal, in the replay: chrome, NA TRAVE, the horseshoe
    if _in(o, t["replay_trave"], t["replay_trave_fim"]):
        C.replay_chrome(f, sq0, o, t["replay_trave"], lento=False)
    if _in(o, t["trave"], _end(TRAVE)):
        P.stamp_in(f, S["na_trave"], ctx.W / 2, sq0 + 420, o, t["trave"])
    if _in(o, t["cagado"], _end(TRAVE)):
        x = o - t["cagado"]
        P.blit(f, S["ferradura"], ctx.W / 2, sq0 + 760, 1.2 * P.back(min(1.0, x / 0.2)), 1.0, angle=10 * math.sin(x * 9))
        P.blit(f, S["sorte"], ctx.W / 2, sq0 + 920, P.back(min(1.0, x / 0.25)), 1.0)
    # the narrator's brain: the meter filling into the red, smoke off his head
    if _in(o, st[CEREBRO] + 0.1, _end(CEREBRO)):
        x = o - st[CEREBRO] - 0.1
        m = S["meter"].copy()
        span = max(0.1, t["cerebro"] - st[CEREBRO])
        for i in range(2):
            lvl = min(1.0, 0.45 + 0.6 * x / span + 0.04 * math.sin(x * 23 + i * 2))
            y = 110 + i * 70
            col = (int(80 + 175 * lvl), int(220 * (1 - lvl) + 30), 50)
            cv2.rectangle(m, (194, y - 16), (int(194 + (640 - 30 - 194 - 4) * lvl), y + 16), col + (255,), -1)
        shake = 5 * math.sin(x * 50) * max(0.0, x / span - 0.7)
        P.blit(f, m, ctx.W / 2 + shake, sq0 + 230, 0.95 + 0.05 * P.back(min(1, x / 0.2)), min(1.0, x / 0.12))
        for p in S["smoke"]:
            u = o - p["t"]
            if u < 0 or u > 1.6:
                continue
            px = HEAD[0] + p["dx"] + 20 * math.sin(u * 3 + p["dx"])
            py = HEAD[1] + 90 - 0.5 * p["v"] * u
            r = int(p["r"] * (1 + u))
            a_ = max(0.0, 0.55 * (1 - u / 1.6))
            ov = f[max(0, int(py - r)):int(py + r), max(0, int(px - r)):int(px + r)]
            if ov.size:
                hh, ww = ov.shape[:2]
                yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
                cy_, cx_ = py - max(0, int(py - r)), px - max(0, int(px - r))
                m_ = np.clip(1 - np.sqrt((xx - cx_) ** 2 + (yy - cy_) ** 2) / max(r, 1), 0, 1) * a_
                ov[:] = (ov * (1 - m_[..., None]) + np.array([200, 200, 205]) * m_[..., None]).astype(np.uint8)
    # game 3
    a = _env(o, st[EMPATE] + 0.05, t["gol_empate"], 0.15, 0.1)
    if a > 0:
        x = o - st[EMPATE]
        P.blit(f, S["ultimos"], ctx.W / 2, sq0 + 200, (1 + 0.04 * max(0.0, math.sin(x * 9))), a)
    P.draw_confetti(f, o, S["conf_empate"], y_min=0, y_max=ctx.H)
    if _in(o, t["gol_empate"] + 0.2, _end(EMPATE)):
        P.stamp_in(f, S["empate"], ctx.W / 2, sq0 + 560, o, t["gol_empate"] + 0.2)
    a = _env(o, st[NAO_FAZ] + 1.2, _end(NAO_FAZ) + 0.1, 0.2, 0.1)
    if a > 0:
        x = o - st[NAO_FAZ] - 1.2
        P.blit(f, S["prorrogacao"], ctx.W / 2, sq0 + 300, 0.9 + 0.1 * P.back(min(1, x / 0.2)), a)
    # respira: the Respiração scene's circle on his camera, in and out
    e = _env(o, t["respira_a"] - 0.1, t["tonto"] + 0.4, 0.2, 0.3)
    if e > 0:
        x = o - t["respira_a"]
        ph = 0.5 - 0.5 * math.cos(2 * math.pi * x / 2.2)
        r = 60 + 70 * ph
        P.blit(f, _breath_circle(r, e), 170, 420, 1.0, 1.0)
        P.blit(f, S["inspira"] if math.sin(2 * math.pi * x / 2.2) >= 0 else S["expira"], 170, 600, 1.0, e)
    # dizzy stars
    e = _env(o, t["tonto"] + 0.1, t["meu_deus"] + 0.6, 0.3, 0.3)
    if e > 0:
        x = o - t["tonto"]
        for i in range(5):
            ang = x * 3.6 + i * 2 * math.pi / 5
            px = HEAD[0] + 250 * math.cos(ang)
            py = HEAD[1] + 30 + 55 * math.sin(ang)
            front = math.sin(ang) > 0
            P.blit(f, S["star"], px, py, (0.75 + 0.3 * front) * e, e, angle=x * 200 + i * 40)
    # the golden goal
    P.draw_confetti(f, o, S["conf_ouro"], y_min=0, y_max=ctx.H)
    if _in(o, t["gol_ouro"] + 0.1, st[CAMPEA]):
        P.stamp_in(f, S["gol_ouro"], ctx.W / 2, sq0 + 560, o, t["gol_ouro"] + 0.1)
    # the champions
    on_stage = _stage(f, o, ctx)
    if o >= t["vitoria"]:
        P.draw_confetti(f, o, S["conf_chuva"], y_min=0, y_max=ctx.H)
    a = _env(o, t["vitoria"] + 0.3, t["fim"] + 1, 0.2, 0.2)
    if on_stage and a > 0:
        x = o - t["vitoria"] - 0.3
        P.blit(f, S["campeas"], ctx.W / 2, PLACA_Y + 10 - 30 * (1 - P.ease_out(min(1, x / 0.25))),
               0.8 + 0.08 * P.back(min(1, x / 0.22)), a)
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def _beeps(n=5, seed=3):
    """A robot's beeps: square waves hopping between pitches."""
    sr = C.SR
    rng = np.random.default_rng(seed)
    out = np.zeros(int((0.11 * n + 0.1) * sr), np.float32)
    t = np.arange(int(0.09 * sr)) / sr
    for i in range(n):
        f0 = rng.choice([880, 1175, 1568, 1319, 988])
        x = np.sign(np.sin(2 * np.pi * f0 * t)) * C.env(t, 0.003, 0.05) * 0.6
        P.place_in(out, x.astype(np.float32), i * 0.11)
    return P.peak1(out)


def _harp():
    """A glissando up, for the halo."""
    sr = C.SR
    out = np.zeros(int(1.4 * sr), np.float32)
    notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5]
    for i, f0 in enumerate(notes):
        P.place_in(out, 0.5 * P.tone(f0, 0.9, harm=((1, 1.0), (2, 0.3), (3, 0.12)), attack=0.004, tau=0.35), i * 0.06)
    return P.peak1(out)


def _alarm(d=1.6):
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    f0 = np.where((t * 4).astype(int) % 2 == 0, 960, 720)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f0) / sr)) * 0.35
    return P.peak1((x * np.minimum(1, (d - t) / 0.2)).astype(np.float32))


def _hiss(d=2.0):
    sr = C.SR
    rng = np.random.default_rng(8)
    n = int(d * sr)
    x = P.band(rng.standard_normal(n).astype(np.float32), 3000, 9000)
    k = np.arange(n) / sr
    return P.peak1(x * np.minimum(1, k / 0.3) * np.minimum(1, (d - k) / 0.5))


def _click():
    sr = C.SR
    t = np.arange(int(0.05 * sr)) / sr
    rng = np.random.default_rng(2)
    x = P.band(rng.standard_normal(len(t)).astype(np.float32), 1500, 6000) * C.env(t, 0.0005, 0.008)
    return P.peak1(x)


def _breath(d):
    """Air in and out, slow: filtered noise swelling with the circle."""
    sr = C.SR
    rng = np.random.default_rng(14)
    n = int(d * sr)
    x = P.band(rng.standard_normal(n).astype(np.float32), 300, 2500)
    k = np.arange(n) / sr
    return P.peak1(x * (0.5 - 0.5 * np.cos(2 * np.pi * k / 2.2)) * np.minimum(1, (d - k) / 0.3))


def sons(ctx):
    t = S["t"]
    st = t["starts"]
    sr = ctx.SR
    gols = sorted((ctx.VIDEOS / "Lives/2026-11-24/Shorts/Partes/final/coro").glob("gol*.mp3"))
    rng = np.random.default_rng(1)
    gooool = F.crowd_voices(sr, gols, [0.08], 1, rng, spread=0.06)
    out = [(0.0, "impact-boom", -9)]
    # the premise and the disconnection
    out += [(t["entra"] - 0.25, P.ding(1318.5), -13), (t["entra"] - 0.1, P.ding(1568.0), -13),
            (t["entra"], F.roar(sr, 2.0, 3), -15)]
    out += [(t["card"], "pop", -12), (t["desconectou"] - 1.2, "zhhh", -20), (t["luz"], _click(), -8),
            (t["luz"] + 0.05, C.sad_trombone(), -16)]
    # the role plate's changes
    out += [(at, "pop", -12) for at, _, _, _ in t["roles"][1:]]
    out += [(t["entrar"], F.whistle(sr, (0.45,)), -14)]
    # the turn, sensacional
    out += [(t["gol_kickoff"] - 0.03, F.roar(sr, 3.0, 5, gooool), -11), (t["gol_kickoff"], "impact-boom", -8),
            (t["gol_kickoff"] + 0.15, P.pops(6), -15)]
    out += [(t["sens"] + i * 0.22, P.ding(1046.5 * 2 ** (i / 12 * 2)), -16) for i in range(5)]
    # the narrator's goal
    out += [(t["gol_luan"] - 0.03, F.roar(sr, 3.0, 7, gooool), -9), (t["gol_luan"], "impact-boom", -6),
            (t["gol_luan"], P.pops(8), -13), (t["replay_luan"], P.whoosh(0.4), -16)]
    # the bot
    out += [(t["chat"] - 0.15, "pop", -11), (t["deve_bot"], _beeps(6), -14), (t["deve_bot"] + 0.05, "zap", -22),
            (t["elogio"], P.ding(1568.0), -12), (t["elogio"] + 0.05, _beeps(3, 9), -18)]
    # the halo and the demolition
    out += [(t["jamais"] - 0.1, _harp(), -14), (t["jamais"], "coro", -20),
            (t["demolicao"] - 0.02, P.scratch(), -10), (t["demolicao"] + 0.05, "impact-boom", -8),
            (t["demolicao"] + 0.05, P.crunch(), -12)]
    # Paulinho's post
    out += [(st[TRAVE], P.whoosh(0.4), -16), (t["trave"], P.boing(0.7), -10), (t["cagado"], P.ding(784.0), -14)]
    # the brain
    out += [(st[CEREBRO] + 0.1, "riser", -18), (t["dificil"], _hiss(_end(CEREBRO) - t["dificil"]), -22),
            (t["cerebro"] - 0.4, _alarm(_end(CEREBRO) - t["cerebro"] + 0.4), -20)]
    # game 3's end
    out += [(st[EMPATE], N._heart(t["gol_empate"] - st[EMPATE], 0.6), -8),
            (t["gol_empate"] - 0.03, F.roar(sr, 4.0, 7, gooool), -7), (t["gol_empate"], "impact-boom", -6),
            (t["gol_empate"] + 0.2, P.pops(6), -15), (t["enrolei"] + 0.6, C.sad_trombone(), -14)]
    out += [(x, "hit", -16) for x in (t["nao_faz"], t["nao_faz"] + 0.6)]
    out += [(st[NAO_FAZ] + 1.2, F.whistle(sr, (0.5,)), -16)]
    # respira, the golden goal
    out += [(t["respira_a"] - 0.1, _breath(t["tonto"] + 0.4 - t["respira_a"]), -20),
            (t["tonto"] + 0.15, P.boing(0.9), -15), (t["meu_deus"], N._heart(t["gol_ouro"] - t["meu_deus"], 0.6), -8),
            (t["gol_ouro"] - 0.03, F.roar(sr, 5.0, 11, gooool), -2), (t["gol_ouro"], "impact-boom", -5),
            (t["gol_ouro"], P.pops(10), -12)]
    # the champions' stage
    g = t["vitoria"]
    out += [(g - 0.05, P.whoosh(0.45), -12), (g, P.fanfare(), -8), (g + 0.1, "coro", -15),
            (g + 0.55, P.whoosh(0.6), -14), (g + 1.15, P.ding(1318.5), -13), (g + 0.95, C.sad_trombone(), -16),
            (g + 1.4, N._rain(t["fim"] - g - 1.4), -28), (t["merecida"], C.applause(t["fim"] - t["merecida"]), -12),
            (t["duolingo"], P.ding(1568.0), -14)]
    return out
