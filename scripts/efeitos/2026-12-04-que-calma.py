"""Que calma! (2026-12-04, match 13): down 4-5 with ten seconds left, his mate takes the ball with all the calm in the
world and scores after the clock hits zero, the ball still alive ("Meu Deus, que calma! É craque!… Conseguiu o
empate!"); a minute and nineteen into overtime the other team scores ("NÃÃÃO!"), and in Conversa he reckons it
both ways ("se o Vini tivesse jogado um pouquinho melhor a gente tinha ganhado… mas se eu tivesse jogado um
pouquinho melhor, a gente tinha ganhado também").

- The last seconds: the game's clock counted on the game's half, big, from 5 down (a tick each second and a
  heartbeat under it), 0:00 in red with "A BOLA AINDA TÁ VIVA" while the ball hasn't touched the ground, then the
  goal: confetti thrown up and EMPATOU! stamped.
- The replay: É CRAQUE! in gold on "é craque", and "VAMOS PRA PRORROGAÇÃO" on "conseguiu o empate".
- The twist: "1 MINUTO E 19 DE PRORROGAÇÃO DEPOIS…" over the overtime, the goal against stamped GOL DE OURO · DELES,
  the game going grey, a sad trombone into Conversa, where "DERROTA NA PRORROGAÇÃO · 5 x 6" sits over his camera.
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
C.JOGO = ("Lives", "2026-12-04", "13-05-11 Jogo.mp4")
P, S = C.P, C.S

REGULAR, PRORROGACAO, CONVERSA = range(3)
ZERO = 8088.2  # the game's clock shows 0:00 (each second v from ZERO - v, read off Live.mp4's frames)
GOL = 8089.95  # the equalizer, after the clock ran out
CRAQUE = 8095.64  # "é craque"
EMPATE = 8102.35  # "conseguiu o empate"
OT_GOL = 8188.75  # the golden goal against
NAO = 8189.0  # "NÃÃÃO!"
PODRE = 8209.9
ENTENDEU = 8222.62


def setup(ctx):
    C.setup(ctx)
    t = {k: C.T(v, kk) for k, (v, kk) in dict(
        zero=(ZERO, REGULAR), gol=(GOL, REGULAR), craque=(CRAQUE, REGULAR), empate=(EMPATE, REGULAR),
        ot_gol=(OT_GOL, PRORROGACAO), nao=(NAO, PRORROGACAO), podre=(PODRE, CONVERSA),
        entendeu=(ENTENDEU, CONVERSA)).items()}
    t["s"] = {v: C.T(ZERO - v, REGULAR) for v in range(5, 0, -1)}
    t["ot0"], t["ot1"] = ctx.clock.starts[PRORROGACAO], ctx.clock.starts[CONVERSA]
    t["fim"] = ctx.clock.starts[CONVERSA + 1] if len(ctx.clock.starts) > CONVERSA + 1 else t["ot1"] + 30
    S["t"] = t
    S["digitos"] = {v: _digit(ctx, f"0:0{v}", ctx.cores["branco"]) for v in range(1, 6)}
    S["zero"] = _digit(ctx, "0:00", (235, 50, 50))
    S["viva"] = P.label_plate("A BOLA AINDA|TÁ VIVA", 58)
    S["empatou"] = P.stamp_sprite(["EMPATOU!", "5 x 5"], color=(255, 201, 60), size=120, angle=-7)
    S["craque"] = P.stamp_sprite(["É CRAQUE!"], color=(255, 201, 60), size=120, angle=6)
    S["vamos"] = P.label_plate("VAMOS PRA|PRORROGAÇÃO", 64)
    S["depois"] = P.label_plate("1 MINUTO E 19 DE|PRORROGAÇÃO DEPOIS…", 60)
    S["ouro"] = P.stamp_sprite(["GOL DE OURO", "DELES"], size=112, angle=-8)
    S["derrota"] = P.label_plate("DERROTA NA|PRORROGAÇÃO · 5 x 6", 66)
    rng = np.random.default_rng(1213)
    S["confete"] = P.confetti_plan(rng, 190, t["gol"], 140, 940, ctx.H + 40, burst=True)


def _digit(ctx, text, color):
    """The clock as the hook's titles have it: Space Grotesk Bold, a dark Klein edge and a soft shadow."""
    font = ctx.grotesk(230)
    b = font.getbbox(text)
    w, h = b[2] - b[0] + 60, b[3] - b[1] + 60
    im, d = P.pil_rgba(w, h)
    d.text((30 - b[0], 30 - b[1]), text, font=font, fill=color + (255,), stroke_width=12,
           stroke_fill=ctx.cores["klein_escuro"] + (255,))
    return np.array(P.shadowed(im))


def antes(f, o, ctx):
    t = S["t"]
    if t["ot_gol"] + 0.15 <= o < t["ot1"]:  # the game going grey after the golden goal
        k = min(1.0, (o - t["ot_gol"] - 0.15) / 0.5) * 0.85
        g = f[ctx.CAM_H:].astype(np.float32)
        grey = g.mean(axis=2, keepdims=True) * 0.8
        f[ctx.CAM_H:] = np.clip(g * (1 - k) + grey * k, 0, 255).astype(np.uint8)
    return f


def depois(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    cy = g0 + 210
    for v, s in t["s"].items():  # 0:05 … 0:01: each second slams in and shrinks a little
        if s <= o < s + 1.0:
            x = o - s
            sc = 1.3 - 0.3 * P.ease_out(x / 0.12) if x < 0.12 else 1.0 - 0.06 * (x - 0.12)
            P.blit(f, S["digitos"][v], ctx.W / 2, cy, sc, min(1.0, x / 0.05))
    if t["zero"] <= o < t["gol"]:
        x = o - t["zero"]
        P.blit(f, S["zero"], ctx.W / 2, cy, 1.0 + 0.06 * math.sin(x * 14), 1.0)
        if x >= 0.35:
            P.blit(f, S["viva"], ctx.W / 2, cy + 230, 0.9 + 0.1 * P.back(min(1.0, (x - 0.35) / 0.2)))
    P.draw_confetti(f, o, S["confete"], y_min=g0)
    if t["gol"] + 0.1 <= o < t["gol"] + 2.6:
        P.stamp_in(f, S["empatou"], ctx.W / 2, g0 + 300, o, t["gol"] + 0.1)
    if t["craque"] <= o < t["craque"] + 2.4:
        P.stamp_in(f, S["craque"], ctx.W / 2, g0 + 300, o, t["craque"])
    if t["empate"] + 0.3 <= o < t["ot0"]:
        P.blit(f, S["vamos"], ctx.W / 2, g0 + 300, 0.9 + 0.1 * P.back(min(1.0, (o - t["empate"] - 0.3) / 0.2)))
    if t["ot0"] + 0.15 <= o < t["ot_gol"] - 0.1:
        a = min(1.0, (t["ot_gol"] - 0.1 - o) / 0.15)
        P.blit(f, S["depois"], ctx.W / 2, g0 + 200, 0.9 + 0.1 * P.back(min(1.0, (o - t["ot0"] - 0.15) / 0.2)), a)
    if t["nao"] <= o < t["ot1"]:
        P.stamp_in(f, S["ouro"], ctx.W / 2, g0 + 300, o, t["nao"])
    if t["ot1"] + 0.2 <= o:
        P.blit(f, S["derrota"], ctx.W / 2, 170, 0.9 + 0.1 * P.back(min(1.0, (o - t["ot1"] - 0.2) / 0.2)))
    return f


def sons(ctx):
    t = S["t"]
    out = []
    for v, s in t["s"].items():
        out.append((s, _tick(v == 1), -12))
    out.append((t["s"][5], _heartbeat(t["gol"] - t["s"][5]), -10))
    out += [(t["zero"], _tick(True), -10),
            (t["ot0"], P.whoosh(0.5), -14),
            (t["nao"] + 3.4, C.sad_trombone(), -9),
            (t["podre"], P.boing(0.5), -16)]
    return out


def _tick(high=False):
    """A stopwatch's tick."""
    d = 0.08
    k = np.arange(int(d * C.SR)) / C.SR
    f0 = 2600 if high else 1900
    x = np.sin(2 * np.pi * f0 * k) * C.env(k, 0.0003, 0.012)
    return P.peak1(x.astype(np.float32))


def _heartbeat(d):
    """Lub-dub, faster as the clock runs out: two low thumps, 0.2 s apart."""
    out = np.zeros(int((d + 0.6) * C.SR), np.float32)
    k = np.arange(int(0.25 * C.SR)) / C.SR
    thump = np.sin(2 * np.pi * np.cumsum(55 + 40 * np.exp(-k / 0.03)) / C.SR) * C.env(k, 0.004, 0.07)
    at, gap = 0.0, 0.9
    while at < d:
        P.place_in(out, thump.astype(np.float32), at)
        P.place_in(out, (0.7 * thump).astype(np.float32), at + 0.2)
        at += gap
        gap = max(0.5, gap * 0.9)
    return P.peak1(out)
