"""Palhaçadas da live (2026-12-03): the own goal he called a golaço, the goal he scored parked with his lights on, and
the cats and the fishing rod (Luan, 12-04: "cadê a edição sinistra… com as palhaçadas"; nobody's name blurred, his
own track, the cats' camera never doubled).

- **O golaço** (10075.5-10104.2): "golaço!" a burst of confetti, a crowd and a fanfare; "foi proposital… ajustei o
  nariz e tudo" over his touch again, slowed, REPLAY · CÂMERA LENTA; "que orgulhoso, obrigado, mãe" the ball held in
  the net under a gold spotlight, GOL DO ANO and applause; "o único problema" a record's scratch, the picture goes
  grey on the opponent's MARCOU, the stamp GOL CONTRA and a sad trombone.
- **Piscando o farol** (5628-5635.6, 5636.4-5653.7, 5658.1-5664.4): first the play itself, the game's sound alone
  (Luan, 12-04: "o meu olhar concentrado esperando o passe"; a checklist was "manjado"): his face pushed in with
  tunnel vision and a heartbeat, his parked car followed close, ESPERANDO O PASSE…, the pass, GOL! at the net; then
  the replay of his goal held on his parked car, its headlights flashing on each "farol", BI-BI! and a horn on
  "buzinando", the indicator blinking with its tick; "zero por cento de trabalho" its stamp.
- **O peixinho** (10443.5-10497.3, the camera alone, framed): "pegou" GATA VOADORA with a boing, "carniça sangrenta"
  the picture goes red with a dun dun duuun, "muito violenta" its stamp.
"""
import importlib.util
import math
from pathlib import Path

import cv2
import numpy as np


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203", "2026-12-03-comum.py")
P, S = C.P, C.S

GOL, JOGADA, FAROL, ZERO, GATAS1, GATAS2, GATAS3 = range(7)
OURO = (255, 201, 60)
VERMELHO = (214, 32, 40)

# the own goal: live seconds → Jogo.mp4's (his touch at 9800.4, the ball in his net at 9804.75)
GOL_REPLAY = (10083.9, 10095.22)
GOL_MAPA = [(10083.9, 9800.4), (10092.5, 9803.6), (10095.22, 9804.75)]
GOL_CROP = (1000, 560, 1000)
GOLACO, ORGULHO, PROBLEMA, CONTRA, ENTAO = 10079.57, 10095.22, 10099.55, 10102.37, 10101.6

# the lights: the replay of his goal (Jogo.mp4 5361.5 on), held on his parked car from 5366.5
FAROL_A, FAROL_HOLD = 5636.4, 5366.5
FAROL_CROP = (900, 700, 760)  # Jogo.mp4's x 520-1280, y 320-1080
FAROIS = [(5639.51, (398, 654)), (5641.46, (338, 678)), (5643.28, (338, 678))]  # "farol": where its front is
BUZINA, SETA = 5643.66, 5646.97
# the play itself (Luan, 12-04: "a jogada que era o mais importante… o meu olhar concentrado esperando o passe"):
# parked from Jogo.mp4 5354, the pass at 5358.5, his shot at 5359.1, the net at 5359.8 (live = Jogo.mp4 + 274.914)
# the wait a little faster, the pass and the shot slowed (his face waits still above, so nothing shows the drift):
# Jogo.mp4 5353.09 at the stretch's start, the pass (5358.3) 4.3 s in, the net (5359.9) 6.9 s in, then real time
JOGADA_DE, PASSE, CHUTE, REDE = 5628.0, 5632.3, 5633.6, 5634.9
JOGADA_MAPA = [(0.0, 5353.09), (4.3, 5358.3), (6.9, 5359.9), (7.6, 5360.6)]
TRABALHO = 5662.69

PEGOU, CARNICA, CARNICA_FIM, VIOLENTA, PEGOU2 = 10468.70, 10480.29, 10482.2, 10495.87, 10492.29


def setup(ctx):
    C.setup(ctx)
    fps = ctx.FPS
    # the own goal again, slowed
    o0, o1 = C.T(GOL_REPLAY[0], GOL), C.T(GOL_REPLAY[1], GOL)
    n = int(round((o1 - o0) * fps))
    mapa = [(C.T(a, GOL) - o0, j) for a, j in GOL_MAPA]
    S["gol"] = (o0, o1, C.Reader(C.game_clip("gol-replay", mapa, n, GOL_CROP)))
    last = C.Reader(C.game_clip("gol-replay", mapa, n, GOL_CROP)).frame(n - 1)
    marcou = C.Reader(C.game_clip("gol-marcou", [(0.0, 9805.45), (0.5, 9805.45)], 2, GOL_CROP)).frame(0)
    S["ouro"] = _spotlight(last)
    g = cv2.cvtColor(marcou, cv2.COLOR_RGB2GRAY)
    S["cinza"] = np.repeat(((g.astype(np.float32) * 0.85) + 18).clip(0, 255).astype(np.uint8)[..., None], 3, 2)
    S["gol_do_ano"] = P.label_plate("GOL DO ANO", size=86, fill=OURO, ink=ctx.cores["noite"])
    S["gol_contra"] = P.stamp_sprite(["GOL CONTRA"], size=130, angle=-9)
    rng = np.random.default_rng(12)
    S["confete"] = P.confetti_plan(rng, 170, C.T(GOLACO, GOL), 140, 940, ctx.H + 20, burst=True)
    S["confete_ouro"] = P.confetti_plan(rng, 90, C.T(ORGULHO, GOL), 0, ctx.W, ctx.CAM_H,
                                        cores=[OURO, (255, 230, 140), (255, 255, 255)])
    # the lights: his goal's replay until 5366.5, then held there
    fa = C.T(FAROL_A, FAROL)
    fb = ctx.clock.starts[FAROL + 1]
    n = int(round((fb - fa) * fps))
    hold = FAROL_HOLD - 5361.5
    S["farol"] = (fa, fb, C.Reader(C.game_clip("farol", [(0.0, 5361.5), (hold, FAROL_HOLD), (n / fps, FAROL_HOLD)],
                                               n, FAROL_CROP)), fa + hold)
    S["farois"] = [(C.T(t, FAROL), p) for t, p in FAROIS]
    # the play: his car followed close while he waits, his face pushed in (the roteiro's "zoom"), the stand's heart
    ja = C.T(JOGADA_DE, JOGADA)
    jb = ctx.clock.starts[JOGADA + 1]
    n = int(round((jb - ja) * fps))
    S["jogada"] = (ja, jb, C.Reader(C.game_clip("jogada", JOGADA_MAPA, n, 860,
                                                track="vermelho", offset=(40, -170))))
    S["esperando"] = P.label_plate("ESPERANDO O PASSE…", size=64)
    yy, xx = np.mgrid[0:ctx.CAM_H, 0:ctx.W].astype(np.float32)
    r = np.sqrt(((xx - 540) / 420) ** 2 + ((yy - 400) / 380) ** 2)
    S["tunel"] = np.clip(r - 0.55, 0, 1)[..., None] ** 0.8
    S["gol_farol"] = P.stamp_sprite(["GOL!"], color=(255, 200, 30), size=150, angle=-6)
    S["bibi"] = P.stamp_sprite(["BI-BI!"], color=(255, 200, 30), size=120, angle=10)
    S["zero"] = P.stamp_sprite(["0% DE", "TRABALHO"], size=120, angle=-7)
    # the cats
    S["voadora"] = P.label_plate("GATA VOADORA", size=84)
    S["violenta"] = P.stamp_sprite(["MUITO", "VIOLENTA"], size=120, angle=7)
    S["t"] = {"golaco": C.T(GOLACO, GOL), "orgulho": C.T(ORGULHO, GOL), "problema": C.T(PROBLEMA, GOL),
              "contra": C.T(CONTRA, GOL), "entao": C.T(ENTAO, GOL), "buzina": C.T(BUZINA, FAROL),
              "passe": C.T(PASSE, JOGADA), "chute": C.T(CHUTE, JOGADA), "rede": C.T(REDE, JOGADA), "jogada0": C.T(JOGADA_DE, JOGADA),
              "seta": C.T(SETA, FAROL), "trabalho": C.T(TRABALHO, ZERO), "pegou": C.T(PEGOU, GATAS2),
              "carnica": C.T(CARNICA, GATAS2), "carnica_fim": C.T(CARNICA_FIM, GATAS2),
              "pegou2": C.T(PEGOU2, GATAS3), "violenta": C.T(VIOLENTA, GATAS3)}


def _spotlight(img):
    """A frame held under a gold spotlight: warm, the edges in the dark, a beam from above."""
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = w * 0.55, h * 0.45
    r = np.sqrt(((xx - cx) / (w * 0.42)) ** 2 + ((yy - cy) / (h * 0.5)) ** 2)
    light = np.clip(1.25 - 0.85 * r, 0.18, 1.2)[..., None]
    warm = img.astype(np.float32) * np.array([1.12, 1.0, 0.72], np.float32)
    beam = np.clip(1 - np.abs(xx - cx - (yy - cy) * 0.25) / (w * 0.22), 0, 1) * np.clip(1 - yy / h, 0, 1)
    out = warm * light + (beam[..., None] * np.array(OURO, np.float32) * 0.28)
    return out.clip(0, 255).astype(np.uint8)


def _sq(f, ctx):
    return f[ctx.CAM_H:ctx.CAM_H + 1080]


def antes(f, o, ctx):
    t = S["t"]
    game = _sq(f, ctx)
    # the own goal
    o0, o1, reader = S["gol"]
    if o0 <= o < o1:
        game[:] = reader.frame(int(round((o - o0) * ctx.FPS)))
        C.replay_chrome(f, ctx.CAM_H, o, o0, "O LANCE")
    elif t["orgulho"] <= o < t["problema"]:
        x = o - t["orgulho"]
        z = 1 + 0.05 * min(1.0, x / 4)
        game[:] = P.warp(S["ouro"], z, 540, 500)
        P.draw_confetti(f, o, S["confete_ouro"], y_min=ctx.CAM_H, y_max=ctx.CAM_H + 1080)
    elif t["problema"] <= o < ctx.clock.starts[GOL + 1]:
        x = o - t["problema"]
        z = 1.0 + 0.08 * P.ease_out(min(1.0, x / 0.25))
        game[:] = P.warp(S["cinza"], z, 540, 420)
    # the play: tunnel vision on his face while he waits, released at the net
    ja, jb, reader = S["jogada"]
    if ja <= o < jb:
        game[:] = reader.frame(int(round((o - ja) * ctx.FPS)))
        k = min(1.0, (o - ja) / (t["rede"] - ja)) if o < t["rede"] else max(0.0, 1 - (o - t["rede"]) / 0.12)
        if k > 0:
            cam = f[:ctx.CAM_H]
            cam[:] = (cam.astype(np.float32) * (1 - 0.72 * k * S["tunel"]) ).clip(0, 255).astype(np.uint8)
    # the lights
    fa, fb, reader, held = S["farol"]
    if fa <= o < fb:
        k = int(round((o - fa) * ctx.FPS))
        sq = reader.frame(k)
        if o >= held:  # held: a slow push towards the car
            z = 1 + 0.12 * min(1.0, (o - held) / 10)
            sq = P.warp(sq, z, 360, 660)
        game[:] = sq
        for at, (x, y) in S["farois"]:
            _headlights(game, o, at, x, y)
        if t["seta"] <= o < fb:
            _indicator(game, o, t["seta"])
    # the cats' frame is one picture: a punch-in on the whole frame (destaque's own "soco" zooms each half about its
    # own centre, which tears the framed camera at y 840)
    for at, size, (cx, cy) in ((t["pegou"], 0.2, (380, 1000)), (t["pegou2"], 0.12, (700, 1050))):
        x = o - at
        if 0 <= x < 1.2:
            z = 1 + size * (P.ease_out(x / 0.06) if x < 0.06 else math.exp(-(x - 0.5) / 0.18) if x > 0.5 else 1)
            sh = 14 * math.exp(-x / 0.15) * math.sin(x * 70)
            f[:] = P.warp(f, z, cx, cy, sh, -sh * 0.6)
    # the horn shakes the game
    x = o - t["buzina"]
    if 0 <= x < 0.5:
        sh = 12 * math.exp(-x / 0.12) * math.sin(x * 80)
        game[:] = P.warp(game.copy(), 1.03, 540, 540, sh, sh * 0.5)
    # the cats: red on "carniça sangrenta"
    if t["carnica"] <= o < t["carnica_fim"] + 0.4:
        a = min(1.0, (o - t["carnica"]) / 0.15) * (1 - max(0.0, (o - t["carnica_fim"]) / 0.4))
        red = f.astype(np.float32)
        g = red.mean(axis=2, keepdims=True)
        red = g * np.array([1.5, 0.25, 0.22], np.float32) + 30 * np.array([1, 0, 0], np.float32)
        f[:] = P.mix(f, red.clip(0, 255).astype(np.uint8), 0.8 * a)
    return f


def _headlights(sq, o, at, x, y):
    """Both headlights flashing twice: a white glare with a soft halo and a lens streak."""
    d = o - at
    if not 0 <= d < 0.7:
        return
    a = max(math.exp(-((d - 0.05) / 0.09) ** 2), math.exp(-((d - 0.35) / 0.09) ** 2))
    if a < 0.02:
        return
    layer = np.zeros(sq.shape, np.float32)
    for dx in (-38, 38):
        cv2.circle(layer, (int(x + dx), int(y)), 34, (255, 255, 240), -1, cv2.LINE_AA)
    cv2.line(layer, (int(x - 330), int(y)), (int(x + 330), int(y)), (255, 250, 220), 5, cv2.LINE_AA)
    layer = cv2.GaussianBlur(layer, (0, 0), 12) * 2.2 + cv2.GaussianBlur(layer, (0, 0), 70) * 3.0
    sq[:] = (sq.astype(np.float32) + layer * a).clip(0, 255).astype(np.uint8)


def _indicator(sq, o, t0):
    """An orange arrow by the car blinking with the indicator (0.38 s each)."""
    if int((o - t0) / 0.38) % 2:
        return
    x, y = 210, 650
    pts = np.array([[x, y], [x + 70, y - 55], [x + 70, y - 22], [x + 150, y - 22], [x + 150, y + 22],
                    [x + 70, y + 22], [x + 70, y + 55]], np.int32)
    glow = np.zeros(sq.shape, np.float32)
    cv2.fillPoly(glow, [pts], (255, 150, 20), cv2.LINE_AA)
    glow = cv2.GaussianBlur(glow, (0, 0), 16) * 1.6
    sq[:] = (sq.astype(np.float32) + glow).clip(0, 255).astype(np.uint8)
    cv2.fillPoly(sq, [pts], (255, 170, 40), cv2.LINE_AA)
    cv2.polylines(sq, [pts], True, (40, 20, 0), 5, cv2.LINE_AA)


def depois(f, o, ctx):
    t = S["t"]
    sq0 = ctx.CAM_H
    P.draw_confetti(f, o, S["confete"], y_min=0, y_max=ctx.H)
    if t["orgulho"] + 0.3 <= o < t["problema"]:
        x = o - t["orgulho"] - 0.3
        P.blit(f, S["gol_do_ano"], ctx.W / 2, sq0 + 150 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2),
               min(1.0, x / 0.12))
    if t["contra"] <= o < ctx.clock.starts[GOL + 1]:
        P.stamp_in(f, S["gol_contra"], ctx.W / 2, sq0 + 560, o, t["contra"])
    if t["jogada0"] + 0.3 <= o < t["passe"] + 0.3:
        x = o - t["jogada0"] - 0.3
        a = min(1.0, x / 0.2) * (1 - max(0.0, (o - t["passe"]) / 0.3))
        P.blit(f, S["esperando"], ctx.W / 2, sq0 + 110, 0.92 + 0.08 * P.back(x / 0.25), a)
    if t["rede"] <= o < t["rede"] + 1.2:
        P.stamp_in(f, S["gol_farol"], ctx.W / 2, sq0 + 330, o, t["rede"])
    if t["buzina"] <= o < t["buzina"] + 1.4:
        P.stamp_in(f, S["bibi"], 330, sq0 + 420, o, t["buzina"])
    if t["trabalho"] <= o < ctx.clock.starts[ZERO + 1]:
        P.stamp_in(f, S["zero"], ctx.W / 2, sq0 + 560, o, t["trabalho"])
    if t["pegou"] <= o < t["pegou"] + 2.6:
        x = o - t["pegou"]
        P.blit(f, S["voadora"], ctx.W / 2, 300 - 40 * (1 - P.ease_out(x / 0.25)), 0.85 + 0.15 * P.back(x / 0.22),
               min(1.0, x / 0.1) * (1 - max(0.0, (x - 2.3) / 0.3)))
    if t["violenta"] <= o < ctx.clock.length:
        P.stamp_in(f, S["violenta"], ctx.W / 2, 300, o, t["violenta"])
    return f


def sons(ctx):
    t = S["t"]
    out = [(t["golaco"] - 0.05, P.crowd(3.0), -8), (t["golaco"], P.fanfare(), -9), (t["golaco"], P.pops(8), -12),
           (S["gol"][0] - 0.3, C.slow_down(), -9),
           (t["orgulho"] + 0.1, C.applause(4.2), -11), (t["orgulho"] + 0.3, P.ding(1046.5), -14),
           (t["problema"] - 0.05, P.scratch(), -6), (t["contra"] - 0.03, P.buzzer(), -14),
           (t["entao"], C.sad_trombone(), -9),
           (t["buzina"], C.horn(), -7), (t["seta"], C.indicator(10), -12),
           (t["trabalho"], P.buzzer(), -13),
           (t["pegou"] - 0.1, P.whoosh(0.45), -9), (t["pegou"] + 0.15, P.boing(), -9),
           (t["carnica"], _dun(), -6), (t["pegou2"], P.boing(), -11), (t["violenta"], P.pops(4), -14)]
    for at, _p in S["farois"]:
        out.append((at, _click(), -12))
    out += [(t["jogada0"], _heart(t["rede"] - t["jogada0"]), -8), (t["passe"] - 0.2, P.whoosh(0.6), -12),
            (t["rede"] - 0.04, P.crowd(2.2), -7), (t["rede"], P.pops(6), -12)]
    return out


def _heart(d):
    """A heartbeat (lub-dub) getting faster and louder until the ball comes, cut at the net."""
    out = np.zeros(int(d * C.SR), np.float32)
    t = np.arange(int(0.25 * C.SR)) / C.SR

    def beat(f0, g):
        return g * np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-t / 0.03))) / C.SR) * C.env(t, 0.004, 0.06)

    at, gap = 0.1, 0.95
    while at < d - 0.15:
        g = 0.5 + 0.5 * at / d
        P.place_in(out, beat(55, g).astype(np.float32), at)
        P.place_in(out, beat(48, 0.7 * g).astype(np.float32), at + 0.22)
        at += gap
        gap = max(0.42, gap * 0.9)
    return P.peak1(np.tanh(2.0 * out))


def _click():
    """A headlight switch: two clicks."""
    out = np.zeros(int(0.5 * C.SR), np.float32)
    t = np.arange(int(0.02 * C.SR)) / C.SR
    rng = np.random.default_rng(2)
    for at in (0.0, 0.3):
        x = P.band(rng.standard_normal(len(t)).astype(np.float32), 1500, 7000) * C.env(t, 0.0002, 0.003)
        P.place_in(out, x.astype(np.float32), at)
    return P.peak1(out)


def _dun():
    out = np.zeros(int(2.0 * C.SR), np.float32)
    for at, f0, d in ((0.0, 311.13, 0.22), (0.27, 311.13, 0.22), (0.54, 246.94, 1.2)):
        P.place_in(out, P.brass(f0, d), at)
        P.place_in(out, 0.6 * P.brass(f0 / 2, d), at)
    return P.peak1(out)
