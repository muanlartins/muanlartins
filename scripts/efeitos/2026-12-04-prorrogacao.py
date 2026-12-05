"""Gol na prorrogação (2026-12-04, match 4, 5 × 4): nervous in overtime, he says he'll make room and let the game
come so he can think clearly, and then scores the winner himself; "pensei de maneira mais clara! Meu Deus!", hands on
his head (Luan's pick 3; his own track, nobody's name blurred).

- The wait: a heartbeat getting faster under "tô nervoso… pensar de maneira mais clara", his face in tunnel vision,
  released at the net.
- The goal: a warm flash and a shake (the roteiro's impact), confetti from the net, a crowd and a fanfare, the gold
  stamp GOL DE OURO (overtime's golden goal).
- "Meu Deus! Aproveitei o aéreo e consegui completar um toque que ninguém esperava": the play again from Jogo.mp4,
  slowed, held a moment on his touch (a ring round the ball and a ding on "toque"), REPLAY · CÂMERA LENTA on it; the
  game's own replay is left out (its banner names the goal wrong), and VITÓRIA at the end.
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

ESPERA, REPLAY = range(2)
OURO = (255, 201, 60)
NERVOSO, REDE, GRITO = 2134.56, 2144.95, 2146.68  # "Tô", the ball in the net (Jogo.mp4 1874.05), his shout
TOQUE, ESPERAVA = 2155.3, 2156.34  # "toque" (his touch put there), "esperava!"
# the replay: live seconds of stretch REPLAY → Jogo.mp4's (Live = Jogo + 270.88, by the game's sound and picture):
# from his car on the wall, his touch (1873.8) on "toque", held 0.35 s, then the ball into the net
REPLAY_MAPA = [(2150.2, 1870.3), (2155.3, 1873.8), (2155.65, 1873.8), (2157.2, 1874.55)]
CROP = (960, 620, 900)
BOLA = (540, 490)  # the ball at his touch, in the replay's square


def setup(ctx):
    C.setup(ctx)
    fps = ctx.FPS
    o0, o1 = ctx.clock.starts[REPLAY], ctx.clock.length
    n = int(round((o1 - o0) * fps))
    mapa = [(max(0.0, C.T(a, REPLAY) - o0), j) for a, j in REPLAY_MAPA]
    S["replay"] = (o0, o1, C.Reader(C.game_clip("prorrogacao-replay", mapa, n, CROP)))
    S["ouro"] = P.stamp_sprite(["GOL DE OURO", "NA PRORROGAÇÃO"], color=OURO, size=120, angle=-6)
    S["vitoria"] = P.label_plate("VITÓRIA · 5 × 4", size=80, fill=OURO, ink=ctx.cores["noite"])
    rng = np.random.default_rng(4)
    S["t"] = {"nervoso": C.T(NERVOSO, ESPERA), "rede": C.T(REDE, ESPERA), "grito": C.T(GRITO, ESPERA),
              "toque": C.T(TOQUE, REPLAY), "esperava": C.T(ESPERAVA, REPLAY)}
    S["confete"] = P.confetti_plan(rng, 180, S["t"]["rede"], 140, 940, ctx.H + 20, burst=True)
    yy, xx = np.mgrid[0:ctx.CAM_H, 0:ctx.W].astype(np.float32)
    r = np.sqrt(((xx - 540) / 420) ** 2 + ((yy - 400) / 380) ** 2)
    S["tunel"] = np.clip(r - 0.55, 0, 1)[..., None] ** 0.8


def antes(f, o, ctx):
    t = S["t"]
    # tunnel vision while he waits, released at the net
    if t["nervoso"] <= o < t["rede"] + 0.15:
        k = min(1.0, (o - t["nervoso"]) / (t["rede"] - t["nervoso"])) if o < t["rede"] else \
            max(0.0, 1 - (o - t["rede"]) / 0.15)
        cam = f[:ctx.CAM_H]
        cam[:] = (cam.astype(np.float32) * (1 - 0.7 * k * S["tunel"])).clip(0, 255).astype(np.uint8)
    o0, o1, reader = S["replay"]
    if o0 <= o < o1:
        sq = reader.frame(int(round((o - o0) * ctx.FPS)))
        x = o - t["toque"]
        if -0.05 <= x < 0.9:  # the touch: a white pop and a slow push on the ball
            sq = P.warp(sq, 1 + 0.10 * P.ease_out(min(1.0, (x + 0.05) / 0.3)), *BOLA)
            if x < 0.25:
                P.flash(sq, 0.45 * math.exp(-max(0.0, x) / 0.08))
        f[ctx.CAM_H:ctx.CAM_H + 1080] = sq
        if -0.05 <= x < 1.2:
            C.silhouette_ring(f, BOLA[0], ctx.CAM_H + BOLA[1], 175, o, t["toque"] - 0.05, color=OURO)
        C.replay_chrome(f, ctx.CAM_H, o, o0, "REPLAY")
    return f


def depois(f, o, ctx):
    t = S["t"]
    P.draw_confetti(f, o, S["confete"], y_min=0, y_max=ctx.H)
    if t["rede"] + 0.25 <= o < S["replay"][0]:
        P.stamp_in(f, S["ouro"], ctx.W / 2, ctx.CAM_H + 560, o, t["rede"] + 0.25)
    if t["esperava"] <= o:
        x = o - t["esperava"]
        P.blit(f, S["vitoria"], ctx.W / 2, ctx.CAM_H + 560 - 30 * (1 - P.ease_out(x / 0.25)),
               0.9 + 0.1 * P.back(x / 0.2), min(1.0, x / 0.12))
    return f


def sons(ctx):
    t = S["t"]
    return [(t["nervoso"], _heart(t["rede"] - t["nervoso"]), -8),
            (t["rede"] - 0.04, P.crowd(3.2), -7), (t["rede"], P.fanfare(), -9), (t["rede"], P.pops(8), -12),
            (S["replay"][0] - 0.25, C.slow_down(), -9),
            (t["toque"] - 0.03, P.ding(1568.0), -11), (t["toque"] - 0.2, P.whoosh(0.4), -13),
            (t["esperava"], C.applause(2.0), -11)]


def _heart(d):
    """A heartbeat (lub-dub) getting faster and louder until the ball goes in, cut at the net."""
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
        gap = max(0.4, gap * 0.92)
    return P.peak1(np.tanh(2.0 * out))
