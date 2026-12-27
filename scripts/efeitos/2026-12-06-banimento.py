"""O banimento (2026-12-06): destaque.py's "extra" for the reel of the ranked match where an opponent (STYDS-99) attacked
his own teammate, a player (BIA SS), in the chat, Luan took her side, and was banned from the game's chat for it
(Luan's picks 6-12). In the live's order: he reads the attack ("sua unc qld e…"), "no mínimo machista, misógina";
Pão decoding it, "coitada, isso é ser mulher em jogos online"; "agora a gente precisa ganhar essa partida pelas
mulheres"; "talvez a gente queira entregar a partida pra Bia ganhar… 3x1" over his own goal; "vai se f… machista",
which the game itself turned into asterisks ("asterisco, asterisco, asterisco"); "recua, machista, recua"; "relaxa,
Bia, estamos com você, eu e meus 12 viewers da live"; "Golaço!" on her goal against him; the report and "será que eu
vou me banir?"; 12 minutes later "você foi banido das funcionalidades sociais por Psyonix"; "o chat está restrito por
167 horas"; "eu mesmo me bani, primeiro caso do auto-banimento do Rocket League"; and "ele que se f…, recua, machista,
recua".

Effects, one per beat: the game's chat taken from Jogo.mp4 (the real lines, scaled up on a plate, the line he reacts
to outlined), the swear covered in the typing box and bleeped on the sound, asterisks popping on "asterisco", the
live's viewer count on "12 viewers", the game's ban dialog with a stamp, the restriction's line with "= 7 DIAS", the
rule that banned him, a trophy plate for the first self-ban in history, and the title slammed in at the end. No fans
or other characters (Luan, 2026-12-08: he's remaking them).
Every sound but his voice and the game is synthesised.
"""
import importlib.util
import math
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_banimento", "2026-12-03-comum.py")
P, S = C.P, C.S
C.JOGO = ("Lives", "2026-12-06", "10-04-32 Jogo.mp4")
LIVE = ("Lives", "2026-12-06", "10-01-07 Live.mp4")
JOGO_ATRASO = 205.8  # Jogo.mp4's second = Live.mp4's - this (the game's sound, cortes.offset, 4250-5330)

(HOOK, MACHISTA, COITADA, MULHERES, TRES, VAI, BIP1, ASTERISCO, RECUA, RELAXA, GOLACO, DENUNCIA, BANIDO, RESTRITO,
 AUTO, FIM0, BIP2, FIM1, BIP3, FIM2) = range(20)
OURO, VERMELHO, VERDE = (255, 201, 60), (214, 32, 40), (40, 170, 90)
AMARELO_RL = (255, 214, 92)  # the game's system lines

# the beats (live s)
O_QUE, MACHISTA_W = 4200.25, 4209.2
COITADA_W = 4242.38
PELAS = 4279.93
GOL3, TRES_X1 = 4300.75, 4301.7
ENVIOU = 4331.9  # the line reaches the chat, already as asterisks (Jogo.mp4 at 4332.0 has it)
ASTS = (4334.03, 4334.47, 4334.92)
RECUA_TROCA = 4352.0  # the chat with "ela tá jogando MUITO melhor quee você" typed
RELAXA_TROCA, VIEWERS = 4432.4, 4435.34
GOL_BIA, GOLACO_W = 4445.0, 4444.61
ENVIAR, BANIR, SEI_LA = 4482.37, 4486.5, 4487.8
BANIDO_W = 5245.15
CENTO, HORAS = 5329.43, 5330.0
DENUNCIAR = 5400.32
BANI, PRIMEIRO, HISTORIA = 5405.36, 5405.66, 5410.06
RECUA_FIM = 5633.64

# where things sit in the short (1080×1920)
PAINEL_Y = 1085  # the chat plates, on the game's half (under the captions at the seam)
TOPO_Y = 175
DIALOGO_Y = 840 + (418 + 650) / 2  # the ban dialog where the game half shows it (Jogo.mp4 y 418-650)  # labels in the Klein above his camera in the "quadro": "camera" stretches


def T(live, k):
    return C.T(live, k)


# ---------------------------------------------------------------------------------------------------- stills


def _still(kind, live_s, name):
    """A frame of Jogo.mp4 ("jogo", at the live second's game time) or Live.mp4 ("live"), kept in the reel's Partes
    folder. Read by Windows' ffmpeg: WSL's reads of these 50 GB files over 9P drop out under memory pressure."""
    ctx = S["ctx"]
    out = ctx.partes / f"{name}.png"
    if out.exists():
        return Image.open(out).convert("RGBA")
    out.parent.mkdir(parents=True, exist_ok=True)
    src = ctx.VIDEOS.joinpath(*(C.JOGO if kind == "jogo" else LIVE))
    at = live_s - JOGO_ATRASO if kind == "jogo" else live_s
    win = lambda p: subprocess.run(["wslpath", "-w", str(p)], capture_output=True, text=True).stdout.strip()
    for _ in range(3):
        subprocess.run(["ffmpeg.exe", "-nostdin", "-v", "error", "-y", "-ss", f"{at:.3f}", "-i", win(src),
                        "-frames:v", "1", win(out)], check=False)
        if out.exists():
            break
    return Image.open(out).convert("RGBA")


def _panel(still, bands, hl=(), masks=(), scale=2.2, header="CHAT DA PARTIDA"):
    """The game's chat lines (bands of the still, [x0, y0, x1, y1] in Jogo.mp4's pixels, stacked) scaled up on the
    channel's Noite plate, under a small header; `hl` rows [y0, y1] outlined in gold (the line he reacts to);
    `masks` boxes covered with asterisks (the swear in his typing box)."""
    ctx = S["ctx"]
    src = still.copy()
    d = ImageDraw.Draw(src)
    for x0, y0, x1, y1 in masks:
        d.rounded_rectangle((x0, y0, x1, y1), 4, fill=(12, 12, 16, 255))
        d.text(((x0 + x1) / 2, (y0 + y1) / 2 + 2), "*****", font=ctx.grotesk(18), fill=(255, 255, 255, 255),
               anchor="mm")
    crops, places, y = [], [], 0
    for x0, y0, x1, y1 in bands:
        c = src.crop((x0, y0, x1, y1))
        c = c.resize((int(c.width * scale), int(c.height * scale)), Image.LANCZOS)
        crops.append(c)
        places.append((y, (x0, y0, x1, y1)))
        y += c.height + 12
    pad, top = 26, 58
    w = max(c.width for c in crops) + 2 * pad
    h = y - 12 + top + pad
    im = Image.new("RGBA", (w, h))
    dd = ImageDraw.Draw(im)
    ctx.plate(dd, 0, 0, w, h, ctx.cores["noite"] + (238,), cut=34)
    dd.ellipse((pad, 20, pad + 16, 36), fill=(230, 40, 50, 255))
    dd.text((pad + 28, 28), header, font=ctx.grotesk(28), fill=ctx.cores["klein_claro"] + (255,), anchor="lm")
    for c, (oy, _) in zip(crops, places):
        im.alpha_composite(c, (pad, top + oy))
    for a, b in hl:  # the rows in the still's pixels, wherever their band landed
        for oy, (x0, y0, x1, y1) in places:
            if y0 <= a < y1:
                ya, yb = top + oy + (a - y0) * scale, top + oy + (min(b, y1) - y0) * scale
                dd.rounded_rectangle((pad - 10, ya - 4, w - pad + 10, yb + 4), 10, outline=OURO + (255,), width=5)
                dd.rectangle((pad - 22, ya - 4, pad - 14, yb + 4), fill=OURO + (255,))
    return np.array(P.shadowed(im))


def _system_line():
    """The game's own system line (restriction), set again in its yellow on the plate: over the sky it can't be read."""
    ctx = S["ctx"]
    font = ctx.grotesk(46, 500)
    lines = ["O chat está restrito por", "167 hora(s) e 47 minuto(s)."]
    w = max(P.text_w(font, s) for s in lines) + 80
    h = 58 + 64 * len(lines) + 30
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (238,), cut=34)
    d.ellipse((26, 20, 42, 36), fill=(230, 40, 50, 255))
    d.text((54, 28), "CHAT DA PARTIDA", font=ctx.grotesk(28), fill=ctx.cores["klein_claro"] + (255,), anchor="lm")
    for i, s in enumerate(lines):
        d.text((40, 70 + 64 * i), s, font=font, fill=AMARELO_RL + (255,))
    return np.array(P.shadowed(im))


def _dialog():
    """The game's "CONVITE DE GRUPO" dialog with the ban, cut from Jogo.mp4 and scaled up."""
    im = _still("jogo", 5245.6, "dialogo").crop((688, 418, 1258, 650))
    im = im.resize((int(im.width * 1.75), int(im.height * 1.75)), Image.LANCZOS)
    a = np.array(im)
    a[..., 3] = 255
    return np.array(P.shadowed(Image.fromarray(a)))


def _viewers(n=12, k=1.4):
    """The live's viewer count as Twitch shows it under a stream: the red AO VIVO chip, a person, the number (drawn
    k times the first size: it's the beat's gag)."""
    ctx = S["ctx"]
    font = ctx.grotesk(42 * k)
    label = f"{n} espectadores"
    w, h = int(344 * k + P.text_w(font, label) + 34 * k), int(130 * k)
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (240,), cut=30 * k)
    d.rounded_rectangle((26 * k, 32 * k, 236 * k, 98 * k), 12 * k, fill=(235, 4, 0, 255))
    d.text((131 * k, 66 * k), "AO VIVO", font=ctx.grotesk(40 * k), fill=(255, 255, 255, 255), anchor="mm")
    red = (255, 80, 80, 255)
    d.ellipse((282 * k, 34 * k, 310 * k, 62 * k), fill=red)  # the person: head and shoulders
    d.pieslice((268 * k, 62 * k, 324 * k, 118 * k), 180, 360, fill=red)
    d.text((344 * k, 68 * k), label, font=font, fill=red, anchor="lm")
    return np.array(P.shadowed(im))


def _asterisk(size=230):
    ctx = S["ctx"]
    im, d = P.pil_rgba(size, size)
    d.text((size / 2, size * 0.62), "*", font=ctx.grotesk(int(size * 1.1)), fill=OURO + (255,), anchor="mm",
           stroke_width=10, stroke_fill=ctx.cores["noite"] + (255,))
    return np.array(im)


def _trophy(size=150):
    """A small gold cup."""
    im, d = P.pil_rgba(size, size)
    g, dk = OURO + (255,), (150, 100, 10, 255)
    d.pieslice((size * 0.2, size * 0.02, size * 0.8, size * 0.62), 0, 180, fill=g, outline=dk, width=4)
    d.rectangle((size * 0.2, size * 0.02, size * 0.8, size * 0.32), fill=g, outline=dk, width=4)
    for x0 in (size * 0.04, size * 0.68):
        d.arc((x0, size * 0.08, x0 + size * 0.28, size * 0.4), 90, 270 if x0 < size / 2 else 450, fill=dk, width=8)
    d.rectangle((size * 0.44, size * 0.6, size * 0.56, size * 0.78), fill=g, outline=dk, width=3)
    d.rectangle((size * 0.28, size * 0.78, size * 0.72, size * 0.9), fill=g, outline=dk, width=4)
    return np.array(im)


def setup(ctx):
    C.setup(ctx)
    st = ctx.clock.starts
    S["t"] = {
        "o_que": T(O_QUE, HOOK), "machista": T(MACHISTA_W, MACHISTA), "coitada0": st[COITADA],
        "coitada": T(COITADA_W, COITADA), "mulheres0": st[MULHERES], "pelas": T(PELAS, MULHERES),
        "tres0": st[TRES], "gol3": T(GOL3, TRES), "tres_x1": T(TRES_X1, TRES),
        "vai0": st[VAI], "bip1": (st[BIP1], st[BIP1 + 1]), "enviou": T(ENVIOU, ASTERISCO),
        "asts": [T(a, ASTERISCO) for a in ASTS], "ast1": st[ASTERISCO + 1],
        "recua0": st[RECUA], "recua_troca": T(RECUA_TROCA, RECUA), "relaxa0": st[RELAXA],
        "relaxa_troca": T(RELAXA_TROCA, RELAXA), "viewers": T(VIEWERS, RELAXA), "golaco0": st[GOLACO],
        "gol_bia": T(GOL_BIA, GOLACO), "golaco": T(GOLACO_W, GOLACO), "denuncia0": st[DENUNCIA],
        "enviar": T(ENVIAR, DENUNCIA), "banir": T(BANIR, DENUNCIA), "sei_la": T(SEI_LA, DENUNCIA),
        "banido0": st[BANIDO], "banido": T(BANIDO_W, BANIDO), "restrito0": st[RESTRITO],
        "cento": T(CENTO, RESTRITO), "horas": T(HORAS, RESTRITO), "auto0": st[AUTO], "bani": T(BANI, AUTO),
        "denunciar": T(DENUNCIAR, AUTO),
        "primeiro": T(PRIMEIRO, AUTO), "historia": T(HISTORIA, AUTO), "fim0": st[FIM0],
        "bip2": (st[BIP2], st[BIP2 + 1]), "bip3": (st[BIP3], st[BIP3 + 1]), "recua_fim": T(RECUA_FIM, FIM2),
        "fim": ctx.clock.length,
    }
    # the chat as it was at each beat (Jogo.mp4's top left corner)
    j = lambda s, n: _still("jogo", s, n)
    S["p_hook"] = _panel(j(4198.5, "chat-ataque"), [(30, 134, 420, 233)], hl=[(206, 232)])
    S["p_hook0"] = _panel(j(4198.5, "chat-ataque"), [(30, 134, 420, 233)])
    S["p_pao"] = _panel(j(4241.0, "chat-pao"), [(30, 85, 420, 208)], hl=[(158, 207)])
    S["p_digita"] = _panel(j(4330.5, "chat-digitando"), [(28, 207, 440, 232), (28, 243, 440, 274)],
                           masks=[(83, 247, 129, 269)])
    S["p_asteriscos"] = _panel(j(4332.0, "chat-asteriscos"), [(28, 183, 440, 233)], hl=[(206, 232)])
    S["p_recua1"] = _panel(j(4349.0, "chat-recua1"), [(28, 85, 440, 232)], hl=[(85, 110), (182, 207)])
    S["p_recua2"] = _panel(j(4355.5, "chat-recua2"), [(28, 158, 440, 232), (28, 243, 440, 274)],
                           hl=[(207, 232), (243, 274)])
    S["p_relaxa1"] = _panel(j(4433.0, "chat-relaxa1"), [(28, 206, 440, 231), (28, 243, 440, 274)], hl=[(206, 231)])
    S["p_relaxa2"] = _panel(j(4436.5, "chat-relaxa2"), [(28, 182, 440, 207), (28, 243, 440, 274)],
                            hl=[(182, 207), (243, 274)])
    S["p_restrito"] = _system_line()
    S["dialogo"] = _dialog()
    S["espectadores"] = _viewers()
    # the bleeped words as captions: destaque.py leaves a "mudo" stretch uncaptioned, so its own caption drawer
    # writes them here, in the same look ("Vai se *****, machista", "pra esse *****, então ele que se *****.")
    legendas = getattr(sys.modules.get("__main__"), "Legendas", None)
    if legendas:
        ys = [1600 if k >= AUTO + 1 else None for k in range(len(st) - 1)]
        S["bips"] = legendas([(st[BIP1], st[BIP1 + 1], "*****,"), (st[BIP2], st[BIP2 + 1], "*****,"),
                              (st[BIP3], st[BIP3 + 1], "*****.")], set(), ctx.clock, ys)
    # stamps and labels
    S["s_machista"] = P.stamp_sprite(["MACHISTA"], color=VERMELHO, size=110, angle=-8)
    S["missao"] = P.label_plate("MISSÃO:|GANHAR PELAS MULHERES", size=58, fill=OURO, ink=ctx.cores["noite"])
    S["s_tres"] = P.stamp_sprite(["3 A 1", "GOL MEU"], color=OURO, size=120, angle=-6)
    S["ast"] = _asterisk()
    S["gol_bia"] = P.label_plate("GOL DA BIA|(CONTRA A GENTE)", size=60, fill=OURO, ink=ctx.cores["noite"])
    S["enviada"] = P.label_plate("DENÚNCIA ENVIADA", size=56, fill=VERDE, ink=(255, 255, 255))
    S["spoiler"] = P.label_plate("SPOILER: BANIU", size=54, fill=VERMELHO, ink=(255, 255, 255))
    S["depois"] = P.label_plate("12 MINUTOS DEPOIS", size=56)
    S["s_banido"] = P.stamp_sprite(["BANIDO"], color=VERMELHO, size=150, angle=-9)
    S["s_dias"] = P.stamp_sprite(["= 7 DIAS"], color=VERMELHO, size=110, angle=-7)
    S["s_auto"] = P.stamp_sprite(["AUTO-BANIDO"], color=VERMELHO, size=104, angle=-8)
    S["recorde"] = P.label_plate("1º AUTO-BANIMENTO|DA HISTÓRIA DO|ROCKET LEAGUE", size=56, fill=OURO,
                                 ink=ctx.cores["noite"])
    S["taca"] = _trophy()
    S["recua"] = ctx.title_sprite(["RECUA, MACHISTA,", "RECUA"], 104)
    S["regra"] = P.label_plate("DENUNCIOU O TEXTO?|O SEU VAI JUNTO", size=56, fill=VERMELHO, ink=(255, 255, 255))
    S["no_grito"] = P.label_plate("SEM CHAT: É NO GRITO", size=52, fill=OURO, ink=ctx.cores["noite"])
    rng = np.random.default_rng(1206)
    t = S["t"]
    S["conf_bia"] = P.confetti_plan(rng, 140, t["gol_bia"], 120, 960, ctx.H - 300, burst=True)
    S["conf_recorde"] = P.confetti_plan(rng, 160, t["primeiro"] + 0.1, 0, ctx.W, -10, cores=[OURO, (255, 236, 150),
                                                                                              (255, 255, 255)])
    S["conf_fim"] = P.confetti_plan(rng, 200, t["recua_fim"], 60, 1020, ctx.H + 20, burst=True)


# ---------------------------------------------------------------------------------------------------- per frame


def antes(f, o, ctx):
    """Under the viewer count, the game's fade to black before the kickoff (the end of "12 viewers da live") is held
    on its last lit frame, so the gag never sits on a black half."""
    st = ctx.clock.starts
    if not st[RELAXA] <= o < st[RELAXA + 1]:
        S.pop("ultimo_jogo", None)
        return None
    jogo = f[ctx.CAM_H:]
    if jogo[::8, ::8].mean() > 40:
        S["ultimo_jogo"] = jogo.copy()
    elif "ultimo_jogo" in S:
        f[ctx.CAM_H:] = S["ultimo_jogo"]
    return None


def _env(o, a, b, fade_in=0.12, fade_out=0.15):
    if not a <= o < b:
        return 0.0
    return min(1.0, (o - a) / fade_in) * min(1.0, (b - o) / fade_out)


def _pop(f, spr, cx, cy, o, a, b, scale=1.0):
    """A plate popping in at a (90% → 100% with an overshoot), fading out at b."""
    if not a - 0.01 <= o < b:
        return
    x = o - a
    sc = scale * (0.9 + 0.1 * P.back(min(1.0, x / 0.18)))
    al = min(1.0, x / 0.08) * min(1.0, (b - o) / 0.15)
    P.blit(f, spr, cx, cy - 18 * (1 - P.ease_out(min(1.0, x / 0.2))), sc, al)


def _stamp(f, spr, cx, cy, o, a, b, size=1.0):
    if a <= o < b:
        P.stamp_in(f, spr, cx, cy, o, a, size)


def depois(f, o, ctx):
    t, st = S["t"], ctx.clock.starts
    # the hook: the attack in the chat, his line outlined as he reads it; MACHISTA stamped
    _pop(f, S["p_hook0"] if o < 0.5 else S["p_hook"], 540, PAINEL_Y, o, -0.3, st[MACHISTA + 1] - 0.05)
    _stamp(f, S["s_machista"], 700, PAINEL_Y + 40, o, t["machista"], st[MACHISTA + 1])
    # Pão decoding it
    _pop(f, S["p_pao"], 540, PAINEL_Y, o, t["coitada0"] + 0.1, t["coitada"] + 1.6)
    # the mission
    _pop(f, S["missao"], 540, PAINEL_Y + 40, o, t["pelas"] - 0.1, st[TRES] - 0.05)
    # his goal for 3 × 1
    _stamp(f, S["s_tres"], 540, PAINEL_Y + 60, o, t["gol3"] + 0.15, st[TRES + 1])
    # the swear: typed (covered), sent as the game's asterisks, the asterisks
    _pop(f, S["p_digita"], 540, PAINEL_Y, o, t["vai0"] + 0.05, t["enviou"])
    if t["enviou"] <= o < st[RECUA]:
        P.blit(f, S["p_asteriscos"], 540, PAINEL_Y, 1.0, min(1.0, (st[RECUA] - o) / 0.15))
        if o < t["enviou"] + 0.2:  # the line arriving: a gold flash on the plate
            P.blit(f, S["p_asteriscos"], 540, PAINEL_Y, 1.0 + 0.05 * (1 - (o - t["enviou"]) / 0.2), 1.0)
    for i, a in enumerate(t["asts"]):
        if a <= o < st[RECUA]:
            x = o - a
            sc = (0.4 + 0.6 * P.back(min(1.0, x / 0.16))) * (1 + 0.05 * math.sin(x * 8))
            P.blit(f, S["ast"], 250 + 290 * i, PAINEL_Y + 260 + (40 if i == 1 else 0), sc,
                   min(1.0, (st[RECUA] - o) / 0.12), angle=15 * math.sin(x * 3 + i))
    if S.get("bips"):
        S["bips"].draw(f, o)
    # recua, machista, recua: his lines in the chat
    _pop(f, S["p_recua1"], 540, PAINEL_Y + 10, o, t["recua0"] + 0.05, t["recua_troca"])
    if t["recua_troca"] <= o < st[RECUA + 1]:
        P.blit(f, S["p_recua2"], 540, PAINEL_Y, 1.0, min(1.0, (st[RECUA + 1] - o) / 0.12))
    # relaxa, Bia: his lines; the live's viewer count on "12 viewers"
    _pop(f, S["p_relaxa1"], 540, PAINEL_Y - 60, o, t["relaxa0"] + 0.05, t["relaxa_troca"])
    if t["relaxa_troca"] <= o < st[RELAXA + 1]:
        P.blit(f, S["p_relaxa2"], 540, PAINEL_Y - 60, 1.0, min(1.0, (st[RELAXA + 1] - o) / 0.12))
    a = _env(o, t["viewers"] - 0.1, st[RELAXA + 1], 0.2, 0.12)
    if a > 0:
        x = o - t["viewers"] + 0.1
        slide = 1 - P.ease_out(min(1.0, x / 0.3))
        bump = 1 + 0.08 * math.exp(-max(0.0, o - t["viewers"]) * 9)
        P.blit(f, S["espectadores"], 540 + 1100 * slide, PAINEL_Y + 230, bump, a)
    # her goal against us
    _pop(f, S["gol_bia"], 540, 1480, o, t["gol_bia"] + 0.05, st[GOLACO + 1])
    if t["gol_bia"] <= o < st[GOLACO + 1]:
        P.draw_confetti(f, o, S["conf_bia"], y_min=ctx.CAM_H)
    # the report: sent; "será que eu vou me banir?"; the spoiler
    _pop(f, S["enviada"], 540, TOPO_Y, o, t["enviar"] + 0.15, t["banir"] - 0.2)
    if t["banir"] - 0.05 <= o < st[DENUNCIA + 1]:  # a red vignette closing in
        k = min(1.0, (o - t["banir"] + 0.05) / 0.4)
        vig = S.setdefault("vig", _vignette(ctx.W, ctx.H))
        f[:] = (f.astype(np.float32) * (1 - 0.55 * k * vig[..., None])
                + np.array((120, 0, 0), np.float32) * 0.35 * k * vig[..., None]).astype(np.uint8)
    _pop(f, S["spoiler"], 540, TOPO_Y, o, t["sei_la"], st[DENUNCIA + 1])
    # 12 minutes later: the dialog, BANIDO
    _pop(f, S["depois"], 540, 150, o, t["banido0"] + 0.05, t["banido0"] + 1.1)
    if t["banido0"] + 0.1 <= o < st[BANIDO + 1]:  # the game's own dialog, zoomed up from where it is
        k = P.ease_out(min(1.0, (o - t["banido0"] - 0.1) / 0.35))
        sc = 1 / 1.75 + (1 - 1 / 1.75) * k
        P.blit(f, S["dialogo"], 553 - 13 * k, DIALOGO_Y, sc, min(1.0, (st[BANIDO + 1] - o) / 0.12))
    _stamp(f, S["s_banido"], 560, 1700, o, t["banido"], st[BANIDO + 1], 1.0)
    # 167 hours
    _pop(f, S["p_restrito"], 540, PAINEL_Y - 20, o, t["restrito0"] + 0.1, st[RESTRITO + 1])
    _stamp(f, S["s_dias"], 640, PAINEL_Y + 170, o, t["horas"] + 0.2, st[RESTRITO + 1])
    # the self-ban: the rule that did it, AUTO-BANIDO; the record
    _pop(f, S["regra"], 540, TOPO_Y + 30, o, t["denunciar"], t["bani"] - 0.05)
    _stamp(f, S["s_auto"], 540, TOPO_Y + 10, o, t["bani"], t["primeiro"] + 0.5)
    if t["primeiro"] + 0.5 <= o < st[AUTO + 1]:
        x = o - t["primeiro"] - 0.5
        a = min(1.0, (st[AUTO + 1] - o) / 0.15)
        sc = 0.9 + 0.1 * P.back(min(1.0, x / 0.2))
        P.blit(f, S["recorde"], 540, TOPO_Y + 10, sc, a)
        for side in (-1, 1):
            P.blit(f, S["taca"], 540 + side * 460, TOPO_Y + 10 + 6 * math.sin(x * 5 + side), 0.75 * sc, a)
        P.draw_confetti(f, o, S["conf_recorde"], alpha=a)
    # the end: RECUA, MACHISTA, RECUA; with the chat restricted, out loud
    if t["recua_fim"] <= o:
        x = o - t["recua_fim"]
        sc = 1.0 + 0.6 * (1 - P.ease_out(min(1.0, x / 0.14)))
        P.blit(f, S["recua"], 540, TOPO_Y + 20, sc, min(1.0, x / 0.06 + 0.3))
        _pop(f, S["no_grito"], 540, 410, o, t["recua_fim"] + 0.45, t["fim"] + 1)
        P.draw_confetti(f, o, S["conf_fim"])


def _vignette(w, h):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    return np.clip((r - 0.55) / 0.6, 0, 1).astype(np.float32)


# ---------------------------------------------------------------------------------------------------- sounds


SR = 48000


def _bip(d):
    t = np.arange(int(d * SR)) / SR
    e = np.minimum(1, t / 0.006) * np.minimum(1, (d - t) / 0.006)
    return (0.8 * np.sin(2 * np.pi * 1000 * t) * e).astype(np.float32)


def _chime(notes=(1046.5, 1318.5, 1568.0)):
    out = np.zeros(int((0.12 * len(notes) + 0.7) * SR), np.float32)
    for i, f0 in enumerate(notes):
        P.place_in(out, P.ding(f0, 0.6) * 0.8, 0.12 * i)
    return P.peak1(out)


def _dun():
    """Dun, dun, duuun: three brass hits, the last held."""
    out = np.zeros(int(1.9 * SR), np.float32)
    for at, f0, d in ((0.0, 196.0, 0.24), (0.3, 207.65, 0.24), (0.6, 185.0, 1.2)):
        x = P.brass(f0, d) + 0.6 * P.brass(f0 / 2, d)
        x *= np.minimum(1, (d - np.arange(len(x)) / SR) / 0.08)
        P.place_in(out, x.astype(np.float32), at)
    return P.peak1(np.tanh(1.3 * out))


def _ticks(d, every=0.5):
    out = np.zeros(int(d * SR), np.float32)
    t = np.arange(int(0.025 * SR)) / SR
    for i, at in enumerate(np.arange(0, d - 0.05, every)):
        f0 = 2600 if i % 2 == 0 else 2100
        P.place_in(out, (np.sin(2 * np.pi * f0 * t) * np.exp(-t / 0.004)).astype(np.float32), at)
    return P.peak1(out)


def sons(ctx):
    t, st = S["t"], ctx.clock.starts
    out = [(0.0, "impact-boom", -10), (0.15, "pop", -16), (t["o_que"], P.question(), -14),
           (t["machista"] + 0.02, C.gavel(), -12)]
    out += [(t["coitada0"] + 0.1, "pop", -16), (t["pelas"] - 0.1, _chime(), -12),
            (t["gol3"] - 0.03, P.crowd(2.2), -11), (t["gol3"], "impact-boom", -9), (t["gol3"] + 0.15, "pop", -12)]
    a, b = t["bip1"]
    out += [(t["vai0"] + 0.05, "pop", -18), (a, _bip(b - a), -9), (t["enviou"], P.ping(), -12)]
    out += [(x, P.ding(f0, 0.5), -13) for x, f0 in zip(t["asts"], (1568.0, 1760.0, 2093.0))]
    out += [(t["recua0"] + 0.05, "pop", -18), (t["relaxa0"] + 0.05, "pop", -18),
            (t["viewers"] - 0.1, P.whoosh(0.35), -15), (t["viewers"] + 0.2, C.applause(1.6), -17)]
    out += [(t["gol_bia"] - 0.05, P.crowd(2.4, seed=8), -9), (t["gol_bia"], P.pops(8), -14)]
    out += [(t["enviar"] + 0.15, P.ding(1318.5, 0.6), -15), (t["banir"] - 0.05, _dun(), -9),
            (t["sei_la"], "pop", -15)]
    out += [(t["banido0"] + 0.05, P.whoosh(0.4), -15), (t["banido0"] + 0.1, "pop", -17),
            (t["banido"], C.gavel(), -8), (t["banido"], "impact-boom", -9)]
    out += [(t["restrito0"] + 0.1, "pop", -17), (t["restrito0"] + 0.2, _ticks(st[RESTRITO + 1] - st[RESTRITO] - 0.3),
                                                 -20), (t["horas"] + 0.2, C.gavel(), -12)]
    out += [(t["bani"], P.boing(0.6), -11), (t["bani"] + 0.05, "hit", -13),
            (t["primeiro"] + 0.5, P.fanfare(), -11), (t["historia"], C.applause(1.0), -16)]
    for a, b in (t["bip2"], t["bip3"]):
        out.append((a, _bip(b - a), -9))
    out += [(t["recua_fim"], "impact-boom", -8), (t["recua_fim"], P.crowd(t["fim"] - t["recua_fim"] + 0.3), -10),
            (t["recua_fim"] + 0.05, P.pops(10), -14)]
    return out
