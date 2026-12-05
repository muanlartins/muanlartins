"""Sem defensor, não tem defesa (2026-12-04, match 9): a counter-attack goes in because he went for a demolition
instead of going back ("eu tinha que ter voltado… será que o errado sou eu de não voltar pra defender?"); at the very
next kickoff he goes for the demolitions again, takes out both defenders (and blows up with the second), his mate
scores into the empty net, and he recites the channel's motto over the game's replay of that empty net.

- The kickoff: "E LÁ VAI ELE PRA DEMOLIÇÃO DE NOVO", and a counter of the other team's defenders on the game's half
  that drops 2 → 1 → 0 with each demolition (a stamp slammed on each, "E EU JUNTO" on the second: he went too).
- The goal: confetti thrown up over the game, the counter's 0 in red.
- The motto: "O LEMA DO CANAL" on a plate with a ding, SEM DEFENSOR, NÃO TEM DEFESA slammed in on the words, the
  stamp NÃO TEM DEFESA when the replay's ball goes into the empty net on "não tem defesa", a question's boing on
  "concorda?" and a gavel on "simples assim".
"""
import importlib.util
import math
from pathlib import Path

import numpy as np
from PIL import Image

def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203", "2026-12-03-comum.py")
C.JOGO = ("Lives", "2026-12-04", "13-05-11 Jogo.mp4")
P, S = C.P, C.S

# live seconds (the frames of Live.mp4: the explosions, MARCOU, the replay's ball in the net)
KICKOFF = 5284.2
DEMO1 = 5292.6
DEMO2 = 5295.2  # his demolition of the second defender, and his own
GOL = 5297.6
LEMA = 5300.6  # "o lema do canal"
SEM_DEFENSOR = 5301.9
REDE = 5308.4  # "não tem defesa" as the replay's ball goes into the empty net
CONCORDA = 5309.1
SIMPLES = 5313.55


def setup(ctx):
    C.setup(ctx)
    t = {k: C.T(v) for k, v in dict(kick=KICKOFF, d1=DEMO1, d2=DEMO2, gol=GOL, lema=LEMA, sem=SEM_DEFENSOR,
                                    rede=REDE, concorda=CONCORDA, simples=SIMPLES).items()}
    S["t"] = t
    S["de_novo"] = P.label_plate("E LÁ VAI ELE PRA|DEMOLIÇÃO DE NOVO", 64)
    S["menos1"] = P.stamp_sprite(["-1 DEFENSOR"], size=104, angle=-8)
    S["menos2"] = P.stamp_sprite(["-1 DEFENSOR"], size=104, angle=7)
    S["junto"] = P.label_plate("(E EU JUNTO)", 54)
    S["lema"] = P.label_plate("O LEMA DO CANAL", 60)
    S["motto"] = ctx.title_sprite(["SEM DEFENSOR,", "NÃO TEM DEFESA"], 112)
    S["rede"] = P.stamp_sprite(["NÃO TEM", "DEFESA"], size=120, angle=-6)
    S["counter"] = {n: _counter(ctx, n) for n in (2, 1, 0)}
    rng = np.random.default_rng(1204)
    S["confete"] = P.confetti_plan(rng, 180, t["gol"], 140, 940, ctx.H + 40, burst=True)


def _counter(ctx, n):
    """DEFENSORES DELES: n, on a Noite plate cut at 45°, the number Branco (red at 0)."""
    small, big = ctx.grotesk(40), ctx.grotesk(96)
    w, h = 470, 150
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (235,))
    d.text((34, 46), "DEFENSORES", font=small, fill=ctx.cores["klein_claro"] + (255,), anchor="lm")
    d.text((34, 100), "DO OUTRO TIME", font=small, fill=ctx.cores["klein_claro"] + (255,), anchor="lm")
    col = (235, 50, 50, 255) if n == 0 else ctx.cores["branco"] + (255,)
    d.text((w - 40, h / 2), str(n), font=big, fill=col, anchor="rm")
    return np.array(P.shadowed(im))


def depois(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    # the kickoff's line, over the game until the first demolition
    if t["kick"] + 0.6 <= o < t["d1"] - 0.1:
        a = min(1.0, (o - t["kick"] - 0.6) / 0.15) * min(1.0, (t["d1"] - 0.1 - o) / 0.15)
        sc = 0.9 + 0.1 * P.back(min(1.0, (o - t["kick"] - 0.6) / 0.2))
        P.blit(f, S["de_novo"], ctx.W / 2, g0 + 330, sc, a)
    # the counter: 2, then 1, then 0, from the kickoff to a little after the goal
    if t["kick"] + 0.6 <= o < t["gol"] + 2.5:
        n = 2 if o < t["d1"] else 1 if o < t["d2"] else 0
        since = o - (t["d1"] if n == 1 else t["d2"] if n == 0 else t["kick"] + 0.6)
        sc = 1 + 0.25 * math.exp(-since * 9) * (n < 2)
        a = min(1.0, (o - t["kick"] - 0.6) / 0.15) * min(1.0, (t["gol"] + 2.5 - o) / 0.2)
        P.blit(f, S["counter"][n], 300, g0 + 150, sc, a)
    if t["d1"] <= o < t["d2"] - 0.05:
        P.stamp_in(f, S["menos1"], ctx.W / 2 + 120, g0 + 330, o, t["d1"])
    if t["d2"] <= o < t["gol"] - 0.1:
        P.stamp_in(f, S["menos2"], ctx.W / 2 + 120, g0 + 330, o, t["d2"])
        if o >= t["d2"] + 0.45:
            P.blit(f, S["junto"], ctx.W / 2 + 120, g0 + 470, 0.9 + 0.1 * P.back(min(1, (o - t["d2"] - 0.45) / 0.2)))
    P.draw_confetti(f, o, S["confete"], y_min=g0)
    # the motto
    if t["lema"] <= o < t["sem"] - 0.05:
        P.blit(f, S["lema"], ctx.W / 2, g0 + 200, 0.9 + 0.1 * P.back(min(1, (o - t["lema"]) / 0.2)))
    if t["sem"] <= o < t["sem"] + 3.4:
        x = o - t["sem"]
        sc = 1.35 - 0.35 * P.ease_out(x / 0.12) if x < 0.12 else 1.0
        P.blit(f, S["motto"], ctx.W / 2, g0 + 330, sc, min(1.0, x / 0.06) * min(1.0, (3.4 - x) / 0.2))
    if t["rede"] <= o < t["rede"] + 2.6:
        P.stamp_in(f, S["rede"], ctx.W / 2, g0 + 330, o, t["rede"])
    return f


def sons(ctx):
    t = S["t"]
    return [(t["kick"] + 0.6, P.whoosh(0.45), -14),
            (t["d1"], P.crunch(3, 0.25), -10), (t["d2"], P.crunch(4, 0.3), -9),
            (t["d2"] + 0.45, P.boing(0.5), -14),
            (t["lema"], P.ding(), -14),
            (t["concorda"], P.question(), -15),
            (t["simples"], C.gavel(), -6)]
