"""O chute que eu treinei (2026-12-04): the shot he practised (RLR's shot power) working in ranked, twice (Luan's
picks 4 and 12; his own track, nobody's name blurred).

- Match 6: talking about the site, he stops mid-sentence, "olha que chute!": the game pushed in on the shot, a warm
  flash at the net, a crowd; "esse chute foi como a gente praticou" the gold plate O TREINO FUNCIONOU.
- "Olha só, eu ajeitei o carro e dei o flip": the game's own replay from Jogo.mp4, slowed around the touch, a ring on
  the car on "carro" and a white pop with a whoosh on "flip", REPLAY · CÂMERA LENTA.
- Match 13: "meu novo super fast aéreo… super, hiper, duper" its stamp with a boing; "me diz que eu consegui um
  chutão" over the long shot (a whoosh as it leaves), at the net the stamp CHUTÃO! and the ball's 96 km/h, a crowd
  and a fanfare; "peguei o binóculos pra dar uma olhada… tá longe!" the game's replay seen through binoculars;
  "que beleza!" confetti and applause.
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
C.JOGO = ("Lives", "2026-12-04", "13-05-11 Jogo.mp4")

CHUTE, REPLAY, CHUTAO = range(3)
OURO = (255, 201, 60)
GOL6, PRATICOU = 2995.2, 2997.8
# the game's replay of match 6's goal: live seconds of stretch REPLAY → Jogo.mp4's (Live = Jogo + 270.88); the car
# set under the ball on "ajeitei o carro", the flip (Jogo.mp4 2733.4) on "flip", slowed most around it
REPLAY_MAPA = [(3001.1, 2730.4), (3003.7, 2732.4), (3005.4, 2733.4), (3006.6, 2733.8), (3009.2, 2735.0)]
CROP = (1000, 580, 1000)
CARRO, FLIP = 3004.25, 3005.4
DUPER, SAIU, GOL13, BINOCULO, BIN_FIM, BELEZA = 7755.1, 7757.4, 7760.45, 7763.64, 7768.6, 7769.62


def setup(ctx):
    C.setup(ctx)
    fps = ctx.FPS
    o0, o1 = ctx.clock.starts[REPLAY], ctx.clock.starts[REPLAY + 1]
    n = int(round((o1 - o0) * fps))
    mapa = [(max(0.0, C.T(a, REPLAY) - o0), j) for a, j in REPLAY_MAPA]
    S["replay"] = (o0, o1, C.Reader(C.game_clip("chute-replay", mapa, n, CROP)))
    S["treino"] = P.label_plate("O TREINO FUNCIONOU", size=74, fill=OURO, ink=ctx.cores["noite"])
    S["duper"] = P.stamp_sprite(["SUPER HIPER", "DUPER"], color=(255, 255, 255), size=104, angle=7)
    S["chutao"] = P.stamp_sprite(["CHUTÃO!", "96 km/h"], color=OURO, size=140, angle=-6)
    t = {"gol6": C.T(GOL6, CHUTE), "praticou": C.T(PRATICOU, CHUTE), "carro": C.T(CARRO, REPLAY),
         "flip": C.T(FLIP, REPLAY), "duper": C.T(DUPER, CHUTAO), "saiu": C.T(SAIU, CHUTAO),
         "gol13": C.T(GOL13, CHUTAO), "bin": C.T(BINOCULO, CHUTAO), "bin_fim": C.T(BIN_FIM, CHUTAO),
         "beleza": C.T(BELEZA, CHUTAO)}
    S["t"] = t
    # read off the replay clip's frames: the car under the ball on "carro", ball and car on "flip"
    S["carro_xy"] = (480, ctx.CAM_H + 530)
    S["flip_xy"] = (510, ctx.CAM_H + 540)
    rng = np.random.default_rng(9)
    S["confete"] = P.confetti_plan(rng, 170, t["beleza"], 0, ctx.W, -20)
    S["confete_gol"] = P.confetti_plan(rng, 120, t["gol13"], 140, 940, ctx.H + 20, burst=True)
    # binoculars: two overlapping circles, the rest black, a soft edge and a little lens tint
    yy, xx = np.mgrid[0:1080, 0:ctx.W].astype(np.float32)
    d = np.minimum(np.hypot(xx - 340, yy - 540), np.hypot(xx - 740, yy - 540))
    S["bin"] = np.clip((420 - d) / 24, 0, 1)[..., None]


def antes(f, o, ctx):
    t = S["t"]
    o0, o1, reader = S["replay"]
    if o0 <= o < o1:
        sq = reader.frame(int(round((o - o0) * ctx.FPS)))
        x = o - t["flip"]
        if -0.05 <= x < 0.3:
            P.flash(sq, 0.5 * math.exp(-max(0.0, x) / 0.08))
        f[ctx.CAM_H:ctx.CAM_H + 1080] = sq
        C.replay_chrome(f, ctx.CAM_H, o, o0, "REPLAY")
    if t["bin"] <= o < t["bin_fim"]:
        x = o - t["bin"]
        k = min(1.0, x / 0.25) * min(1.0, (t["bin_fim"] - o) / 0.25)
        game = f[ctx.CAM_H:ctx.CAM_H + 1080]
        z = 1 + 0.35 * P.ease_out(min(1.0, x / 0.4))
        seen = P.warp(game.copy(), z, 540 + 25 * math.sin(x * 1.3), 520 + 12 * math.sin(x * 2.1))
        seen = (seen.astype(np.float32) * np.array([0.92, 1.0, 0.95], np.float32))
        inside = seen * S["bin"]
        game[:] = (game.astype(np.float32) * (1 - k) + inside * k).clip(0, 255).astype(np.uint8)
    return f


def depois(f, o, ctx):
    t = S["t"]
    sq0 = ctx.CAM_H
    P.draw_confetti(f, o, S["confete_gol"], y_min=0, y_max=ctx.H)
    P.draw_confetti(f, o, S["confete"], y_min=0, y_max=ctx.H)
    if t["praticou"] <= o < S["replay"][0]:
        x = o - t["praticou"]
        P.blit(f, S["treino"], ctx.W / 2, sq0 + 560 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2),
               min(1.0, x / 0.12))
    o0, o1, _r = S["replay"]
    if o0 <= o < o1:  # the car on "carro", then the ball's spot on "flip" (the replay's camera, read off its frames)
        if t["carro"] - 0.05 <= o < t["flip"] - 0.1:
            C.silhouette_ring(f, *S["carro_xy"], 110, o, t["carro"] - 0.05, color=OURO)
        if t["flip"] - 0.05 <= o < t["flip"] + 1.0:
            C.silhouette_ring(f, *S["flip_xy"], 200, o, t["flip"] - 0.05)
    if t["duper"] <= o < t["duper"] + 1.9:
        P.stamp_in(f, S["duper"], ctx.W / 2, sq0 + 330, o, t["duper"])
    if t["gol13"] + 0.2 <= o < t["bin"]:
        P.stamp_in(f, S["chutao"], ctx.W / 2, sq0 + 520, o, t["gol13"] + 0.2)
    return f


def sons(ctx):
    t = S["t"]
    return [(t["gol6"] - 0.04, P.crowd(2.4), -8), (t["gol6"], P.pops(6), -13),
            (t["praticou"] + 0.05, P.ding(1318.5), -13),
            (S["replay"][0] - 0.25, C.slow_down(), -9),
            (t["carro"], P.ping(), -13), (t["flip"] - 0.25, P.whoosh(0.45), -9),
            (t["duper"], P.boing(), -10),
            (t["saiu"] - 0.05, P.whoosh(0.7), -10),
            (t["gol13"] - 0.04, P.crowd(3.0), -7), (t["gol13"], P.fanfare(), -9), (t["gol13"], P.pops(8), -12),
            (t["bin"] - 0.1, P.whoosh(0.35, up=False), -14),
            (t["beleza"], C.applause(2.6), -10), (t["beleza"], P.pops(5), -14)]
