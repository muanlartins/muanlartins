"""Dica de bronze (2026-12-08): destaque.py's "extra" for the reel of Luan's bronze tip, given while narrating the
farra's MD5 (Time duoiinggoo × Time hartz_ws, game 4) in the Campeonato scene, when kaka22kaka22ofc asked for one.

The story, in the order it was said (Luan's pick 20; the fourth beat split where a reward's Octane leaves his face, which
Câmera.mkv alone covers before):
- kaka22kaka22ofc's "Me da umas dicas de Bronze?" in the chat, read out: "no bronze a dica é uma só: sair de perto da bola", defend, touch it only when
  you'll be alone on it;
- why: "o bronze fica muito em cima da bola"; the example on screen: hartz_ws (aerodynamicc.) far from the ball,
  grabbing boost, then going in at the right moment;
- "ficando longe da bola você vai ver melhor o jogo; embaixo da bola você nunca vai enxergar bem";
- "fica uma partida toda sem tocar na bola, só olhando dentro do gol", then lufe_0407's "é mais ou menos assim ate o
  GC" read out ("…e você chega no Grand Champion. É exatamente isso.");
- the turn: kaka22kaka22ofc's "EU SÓ FICO NO GOL MESMO!" read out. "Mentira! Todo bronze vai." "Se você só fica dentro do gol, aí a dica é a outra:
  você precisa ir na bola."

No 3D fans (Luan, 2026-12-08). Effects, one per beat:
- the bronze emblem by "no bronze", the tip on a plate (DICA ÚNICA · SAIR DE PERTO DA BOLA) with a ding;
- "em cima da bola": ENXAME NA BOLA stamped with a swarm's buzz and the game shaking;
- "olha o hartz_ws": the game frozen and pushed in on his car, HARTZ_WS · LONGE DA BOLA pointing at it; "pega
  boost": a boost ring filling to 100 with a rising tone; "momentos oportunos": NA HORA CERTA;
- "embaixo da bola… nunca vai enxergar": the game half blurring out, VISÃO DE BRONZE;
- "sem tocar na bola": TOQUES NA BOLA · 0 counter; "tenta desviar": the game swaying aside with a whoosh;
  "Grand Champion": the GC emblem slamming in on gold rays, a choir and gold confetti;
- each chat message he reads (the Twitch VOD's chat replay, 2953024721: kaka22kaka22ofc at 9666 and 9736, lufe_0407
  at 9723, read out 12-16 s later) as the chat's own card, with its author, while he reads it; "Mentira!" stamped red with a buzzer; "Todo bronze vai": the emblem again
  with a boing; "a dica é a outra": the first plate comes back and gets crossed out with a record scratch, then VAI
  NA BOLA! stamped green with a ding.
Every sound but his voice is synthesised.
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


C = _load("comum_1203_b1208", "2026-12-03-comum.py")
P, S = C.P, C.S
RANKS = Path(__file__).resolve().parents[2] / "public" / "ranks"

# the stretches (destaque's trechos, in order)
DICA, HARTZ, VER, PARTIDA, GC, VIRADA = range(6)  # PARTIDA: the Octane on his face (a reward) ends
BRONZE_C, VERMELHO, VERDE, OURO_C, LARANJA = (205, 127, 50), (214, 32, 40), (60, 200, 90), (255, 201, 60), (255, 140, 20)

# the beats (live s)
NO_BRONZE, UMA_SO, DICA_FIM = 9684.47, 9686.53, 9690.6
EM_CIMA = 9699.75  # "fica muito em cima da bola"
OLHA = 9703.42  # "olha o hartz_ws": freeze from here
SOLTA = 9706.5  # the game runs again
PEGA = 9709.73  # "pega boost"
OPORTUNOS = 9713.32
EMBAIXO, NUNCA, VER_FIM = 9722.59, 9723.92, 9725.3
SEM_TOCAR, TOCAR_FIM = 9728.46, 9731.9
DESVIAR = 9733.91
GRAND = 9738.54
ASSIM = 9736.69  # "É mais ou menos assim…": lufe_0407's message
DICAS = 9682.5  # "Me dá umas dicas de bronze": kaka22kaka22ofc's
FICO, MENTIRA, TODO = 9748.0, 9749.0, 9751.62
OUTRA, NA_BOLA = 9757.29, 9758.47

CONGELA = 9702.6  # the frame held: his red Octane low in the middle, far from the ball (a beat later a big boost
# pad's glow covers it)
CAR = (530, 1690)  # his car in that frame, in the short
JOGO = "Lives/2026-12-08/14-38-08 Jogo.mp4"
LIVE_A_JOGO = -478.143  # Jogo.mp4's second = Live.mp4's + this (destaque's sync: shift −479.793, picture lag −1.650)


GC_Y = 1440  # the Grand Champion emblem's centre, under lufe_0407's card


def T(live, k):
    return C.T(live, k)


def _emblem(slug, side):
    im = Image.open(RANKS / f"{slug}.webp").convert("RGBA")
    im = im.crop(im.getbbox())
    im = im.resize((side, round(im.height * side / im.width)), Image.LANCZOS)
    return np.array(P.shadowed(im))


def _rays(size=1000, n=18):
    im, d = P.pil_rgba(size, size)
    c = size / 2
    for i in range(n):
        a0 = 2 * math.pi * i / n
        a1 = a0 + math.pi / n
        d.polygon([(c, c), (c + c * math.cos(a0), c + c * math.sin(a0)), (c + c * math.cos(a1), c + c * math.sin(a1))],
                  fill=OURO_C + (110,))
    arr = np.array(im).astype(np.float32)
    yy, xx = np.mgrid[0:size, 0:size]
    fade = np.clip(1 - np.hypot(xx - c, yy - c) / c, 0, 1)
    arr[..., 3] *= fade
    return arr.astype(np.uint8)


def _jogo_square(live_s):
    """Jogo.mp4's middle square at a Live.mp4 second, as destaque lays the game half."""
    ctx = S["ctx"]
    win = subprocess.run(["wslpath", "-w", str(ctx.VIDEOS / JOGO)], capture_output=True, text=True).stdout.strip()
    raw = subprocess.run(["ffmpeg.exe", "-v", "error", "-ss", f"{live_s + LIVE_A_JOGO:.3f}", "-i", win, "-frames:v",
                          "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3)
    return fr[:, 420:1500].copy()


def _strike(spr):
    """The plate crossed out: a red marker stroke across it."""
    out = spr.copy()
    h, w = out.shape[:2]
    cv2.line(out, (int(w * 0.04), int(h * 0.62)), (int(w * 0.96), int(h * 0.38)), (214, 32, 40, 255), 18, cv2.LINE_AA)
    return out


def _quote(text):
    return P.label_plate(text, size=60, fill=S["ctx"].cores["noite"], ink=S["ctx"].cores["branco"])


def setup(ctx):
    C.setup(ctx)
    st = ctx.clock.starts
    S["t"] = t = {
        "no_bronze": T(NO_BRONZE, DICA), "uma_so": T(UMA_SO, DICA), "dica_fim": T(DICA_FIM, DICA),
        "em_cima": T(EM_CIMA, HARTZ), "olha": T(OLHA, HARTZ), "solta": T(SOLTA, HARTZ), "pega": T(PEGA, HARTZ),
        "oportunos": T(OPORTUNOS, HARTZ), "embaixo": T(EMBAIXO, VER), "nunca": T(NUNCA, VER),
        "sem_tocar": T(SEM_TOCAR, GC), "tocar_fim": T(TOCAR_FIM, GC), "desviar": T(DESVIAR, GC),
        "grand": T(GRAND, GC), "assim": T(ASSIM, GC), "dicas": T(DICAS, DICA), "fico": T(FICO, VIRADA), "mentira": T(MENTIRA, VIRADA), "todo": T(TODO, VIRADA),
        "outra": T(OUTRA, VIRADA), "na_bola": T(NA_BOLA, VIRADA), "fim": ctx.clock.length, "starts": list(st),
    }
    t["ends"] = list(st[1:]) + [ctx.clock.length]
    S["bronze"] = _emblem("bronze-1", 170)
    S["bronze_big"] = _emblem("bronze-1", 300)
    S["gc"] = _emblem("grand-champion-3", 420)
    S["rays"] = _rays()
    S["dica"] = P.label_plate("DICA ÚNICA:|SAIR DE PERTO DA BOLA", size=58)
    S["dica_x"] = _strike(S["dica"])
    S["enxame"] = P.stamp_sprite(["ENXAME", "NA BOLA"], color=BRONZE_C, size=120, angle=-7)
    S["hartz"] = P.label_plate("HARTZ_WS|LONGE DA BOLA", size=54, fill=ctx.cores["noite"], ink=ctx.cores["branco"])
    S["hora"] = P.label_plate("NA HORA CERTA", size=60, fill=VERDE, ink=(10, 30, 10))
    S["visao"] = P.stamp_sprite(["VISÃO DE BRONZE"], color=BRONZE_C, size=96, angle=6)
    S["toques"] = P.label_plate("TOQUES NA BOLA: 0", size=58, fill=ctx.cores["noite"], ink=ctx.cores["branco"])
    S["gc_plate"] = P.label_plate("BRONZE → GRAND CHAMPION", size=54, fill=OURO_C, ink=ctx.cores["noite"])
    # the chat's messages as written (the VOD's chat replay)
    S["chat_dicas"] = C.chat_card("kaka22kaka22ofc", "Me da umas dicas de Bronze?", width=900)
    S["chat_gc"] = C.chat_card("lufe_0407", "é mais ou menos assim ate o GC", width=900)
    S["chat_fico"] = C.chat_card("kaka22kaka22ofc", "EU SÓ FICO NO GOL MESMO!", width=900)
    S["mentira"] = P.stamp_sprite(["MENTIRA!"], color=VERMELHO, size=150, angle=-8)
    S["vai"] = P.stamp_sprite(["VAI NA BOLA!"], color=VERDE, size=130, angle=-6)
    rng = np.random.default_rng(8)
    S["conf_gc"] = (P.confetti_plan(rng, 200, t["grand"], 60, 1020, ctx.H + 20, burst=True,
                                    cores=[OURO_C, (255, 236, 150), (255, 255, 255)])
                    + P.confetti_plan(rng, 140, t["grand"] + 0.2, 0, ctx.W, ctx.CAM_H - 20,
                                      cores=[OURO_C, (255, 255, 255)]))
    S["frz"] = _jogo_square(CONGELA)


def _in(o, a, b):
    return a <= o < b


def _game(f, ctx):
    return f[ctx.CAM_H:]


def _pop(x, d=0.18):
    """0→1 with an overshoot over d s."""
    return P.back(x / d) if x < d else 1.0


def _fade(o, a, b, d=0.15):
    return max(0.0, min(1.0, (o - a) / d, (b - o) / d))


def _boost_ring(f, cx, cy, value, r=92):
    cv2.circle(f, (cx, cy), r + 14, (8, 18, 52), -1, cv2.LINE_AA)
    cv2.ellipse(f, (cx, cy), (r, r), 0, 135, 135 + 270, (60, 60, 80), 16, cv2.LINE_AA)
    cv2.ellipse(f, (cx, cy), (r, r), 0, 135, 135 + 270 * value / 100, LARANJA, 16, cv2.LINE_AA)
    font = S["ctx"].grotesk(78)
    im = Image.fromarray(f[cy - 60:cy + 60, cx - 90:cx + 90])
    ImageDraw.Draw(im).text((90, 62), str(int(round(value))), font=font, fill=(255, 255, 255), anchor="mm")
    f[cy - 60:cy + 60, cx - 90:cx + 90] = np.array(im)


def antes(f, o, ctx):
    t = S["t"]
    g = _game(f, ctx)
    # the swarm: the game shakes under the stamp
    x = o - t["em_cima"]
    if 0 <= x < 1.4:
        a = 9 * math.exp(-x * 1.6)
        g[:] = P.warp(g, 1.0, 540, 540, dx=a * math.sin(x * 70), dy=a * math.cos(x * 55))
    # hartz_ws: the game frozen and pushed in on his car
    if _in(o, t["olha"], t["solta"]):
        x = (o - t["olha"]) / (t["solta"] - t["olha"])
        z = 1 + 0.32 * P.ease_out(min(1.0, x * 2.2))
        cx, cy = CAR[0], CAR[1] - ctx.CAM_H
        frz = P.warp(S["frz"], z, cx, cy)
        # a cold, still look while frozen
        g[:] = (frz.astype(np.float32) * 0.9 + np.array([10, 18, 40], np.float32) * 0.1).astype(np.uint8)
    # under the ball you never see the game
    if _in(o, t["embaixo"], t["ends"][VER]):
        x = min(1.0, (o - t["embaixo"]) / 0.9)
        k = int(1 + 60 * P.ease_out(x)) | 1
        if k > 1:
            g[:] = cv2.GaussianBlur(g, (0, 0), k / 3)
    # dodging: the game sways aside
    x = o - t["desviar"]
    if 0 <= x < 0.9:
        g[:] = P.warp(g, 1.0, 540, 540, dx=-160 * math.sin(math.pi * min(1.0, x / 0.9)) * math.exp(-x * 0.8))
    # the Grand Champion's light
    x = o - t["grand"]
    if 0 <= x < t["ends"][GC] - t["grand"]:
        P.blit(f, S["rays"], 540, GC_Y, 1.0 + 0.1 * math.sin(x * 2), min(1.0, x / 0.2), angle=x * 25)


def depois(f, o, ctx):
    t = S["t"]
    # kaka22kaka22ofc asks, under the hook's title
    C.card_in(f, S["chat_dicas"], 540, 1520, o, t["dicas"], t["uma_so"] - 0.3)
    # the tip
    x = o - t["no_bronze"]
    if 0 <= x and o < t["dica_fim"]:
        P.blit(f, S["bronze"], 900, 1060, _pop(x), _fade(o, t["no_bronze"], t["dica_fim"]))
    x = o - t["uma_so"]
    if 0 <= x and o < t["dica_fim"]:
        P.blit(f, S["dica"], 540, 1250, _pop(x, 0.22), _fade(o, t["uma_so"], t["dica_fim"]))
    # the swarm
    x = o - t["em_cima"]
    if 0 <= x < 1.5:
        P.stamp_in(f, S["enxame"], 540, 1380, o, t["em_cima"])
    # hartz_ws
    if _in(o, t["olha"] + 0.15, t["solta"]):
        x = o - t["olha"] - 0.15
        P.blit(f, S["hartz"], 540, 1110, _pop(x, 0.22), _fade(o, t["olha"] + 0.15, t["solta"]))
        a = min(1.0, x / 0.25)
        tip = (CAR[0], int(CAR[1] - 90))
        start = (540, 1200)
        end = (int(start[0] + (tip[0] - start[0]) * a), int(start[1] + (tip[1] - start[1]) * a))
        if a > 0.05:
            cv2.arrowedLine(f, start, end, (10, 20, 50), 16, cv2.LINE_AA, tipLength=0.18)
            cv2.arrowedLine(f, start, end, (255, 214, 90), 9, cv2.LINE_AA, tipLength=0.18)
    x = o - t["pega"]
    if 0 <= x < t["oportunos"] - t["pega"]:
        _boost_ring(f, 900, 1120, 100 * P.ease_out(min(1.0, x / 0.9)))
    x = o - t["oportunos"]
    if 0 <= x and o < t["ends"][HARTZ]:
        P.blit(f, S["hora"], 540, 1250, _pop(x), _fade(o, t["oportunos"], t["ends"][HARTZ]))
    # bronze vision
    x = o - t["nunca"]
    if 0 <= x and o < t["ends"][VER]:
        P.stamp_in(f, S["visao"], 540, 1380, o, t["nunca"])
    # no touches
    x = o - t["sem_tocar"]
    if 0 <= x and o < t["tocar_fim"]:
        P.blit(f, S["toques"], 540, 1100, _pop(x), _fade(o, t["sem_tocar"], t["tocar_fim"]))
    # lufe_0407's message, over the Grand Champion
    C.card_in(f, S["chat_gc"], 540, 1100, o, t["assim"] - 0.1, t["ends"][GC] - 0.3)
    # Grand Champion
    x = o - t["grand"]
    if 0 <= x < t["ends"][GC] - t["grand"]:
        sc = 2.4 - 1.4 * P.ease_out(x / 0.14) if x < 0.14 else 1 + 0.05 * math.exp(-(x - 0.14) * 10) * math.cos(
            (x - 0.14) * 40)
        P.blit(f, S["gc"], 540, GC_Y, sc, min(1.0, x / 0.06 + 0.3))
        if x > 0.35:
            P.blit(f, S["gc_plate"], 540, GC_Y + 300, _pop(x - 0.35))
        P.draw_confetti(f, o, S["conf_gc"])
    # the turn
    C.card_in(f, S["chat_fico"], 540, 1100, o, t["fico"] - 0.05, t["todo"] - 0.15)
    x = o - t["mentira"]
    if 0 <= x < 2.3:
        P.stamp_in(f, S["mentira"], 540, 1350, o, t["mentira"], size=1.0 if x < 2.0 else 1.0)
    x = o - t["todo"]
    if 0 <= x < 1.4:
        P.blit(f, S["bronze_big"], 540, 1400, _pop(x), _fade(o, t["todo"], t["todo"] + 1.4))
    x = o - t["outra"]
    if 0 <= x:
        cross = o >= t["outra"] + 0.55
        P.blit(f, S["dica_x"] if cross else S["dica"], 540, 1150, _pop(x, 0.22))
    x = o - t["na_bola"]
    if 0 <= x:
        P.stamp_in(f, S["vai"], 540, 1450, o, t["na_bola"])


# ---------------------------------------------------------------------------------------------------- sounds


def _buzz(d=1.3, seed=3):
    """A swarm: a few detuned saws around 200 Hz, wobbling, through a band."""
    sr = S["ctx"].SR
    t = np.arange(int(d * sr)) / sr
    rng = np.random.default_rng(seed)
    x = np.zeros_like(t)
    for _ in range(7):
        f0 = rng.uniform(170, 260)
        f = f0 * (1 + 0.04 * np.sin(2 * np.pi * rng.uniform(5, 11) * t + rng.uniform(0, 6)))
        ph = np.cumsum(f) / sr
        x += 2 * (ph % 1) - 1
    x = P.band(x.astype(np.float32), 200, 3500)
    return P.peak1(x * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.25))


def _rise(d=0.9):
    """A tone gliding up as the ring fills."""
    sr = S["ctx"].SR
    t = np.arange(int(d * sr)) / sr
    f = 300 + 900 * (t / d) ** 1.5
    x = np.sin(2 * np.pi * np.cumsum(f) / sr) * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.08)
    return P.peak1(x.astype(np.float32))


def sons(ctx):
    t = S["t"]
    return [
        (t["no_bronze"], "pop", -12), (t["uma_so"], P.ding(1568.0), -12),
        (t["em_cima"], _buzz(), -12), (t["em_cima"], "impact-boom", -14),
        (t["olha"], P.whoosh(0.35), -15), (t["olha"] + 0.05, "hit", -14), (t["solta"] - 0.1, P.whoosh(0.3), -18),
        (t["pega"], _rise(), -17), (t["pega"] + 0.9, P.ding(2093.0), -15),
        (t["oportunos"], P.ding(1318.5), -14),
        (t["embaixo"], P.whoosh(0.8), -18), (t["nunca"], "impact-boom", -14),
        (t["sem_tocar"], "pop", -12), (t["desviar"], P.whoosh(0.5), -12),
        (t["grand"] - 0.05, "impact-boom", -8), (t["grand"], "coro", -12), (t["grand"] + 0.05, P.pops(10), -14),
        (t["fico"], "pop", -12), (t["mentira"] + 0.02, P.buzzer(), -11),
        (t["todo"], P.boing(0.8), -13),
        (t["outra"] + 0.5, P.scratch(), -10), (t["na_bola"] + 0.02, P.ding(1568.0), -11),
        (t["na_bola"] + 0.12, P.ding(2093.0), -14), (t["na_bola"], "impact-boom", -12),
    ]
