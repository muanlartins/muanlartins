"""Bot na partida da torcida (2026-12-03): Luísa's car carried the ball in the air with tiny adjustments of its nose,
the viewers' match put her on trial, and she owned up (Luan, 12-04: "só mostrar a jogada do bot, a reação ao bot",
his own track, "e depois mostrar a conversa com a Luísa"; nobody's name blurred, the Discord left out by the
roteiro's "som": "eu").

- The play (2060.2-2073.7) as it went, then "olha isso… microajustes no nariz" over the replay itself, slowed to half
  and zoomed on her red car, followed as it moves (Jogo.mp4's replay, `C.game_clip`), REPLAY · CÂMERA LENTA on it.
- The trial: "eu queria ver aquele wall drag de novo… o narizinho balançando" over the same replay, a little slowed;
  "caso encerrado" a gavel and the stamp CASO ENCERRADO.
- The confession: her chat messages as cards in the channel's look when he reads them ("ss, eu sai pr n atrapalha",
  "ss :(", "paguei 24 euros…"), ERA BOT. with a dun dun duuun, and the nose in slow motion once more at the end.
"""
import importlib.util
from pathlib import Path

import numpy as np


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203", "2026-12-03-comum.py")
P, S = C.P, C.S

JOGADA, NARIZ, WALL, CASO, SAIU, CONFISSAO, FIM = range(7)
# each stretch whose game half is a replay of the play: (Jogo.mp4 seconds it starts and ends at, the crop's side, label)
REPLAYS = {NARIZ: ((1796.55, 1802.55), 600, "REPLAY", True),
           WALL: ((1796.0, 1803.0), 760, "O WALL DRAG", True),
           FIM: ((1797.0, 1800.3), 560, "O NARIZINHO", True)}
ENCERRADO = 3150.31  # "encerrado"
# (stretch, from, to, message, y: the conversation's camera is framed alone, so its card goes above it)
CARDS = [(SAIU, 3444.0, 3446.4, "ss, eu sai pr n atrapalha", 300),
         (CONFISSAO, 3461.6, 3466.4, "ss :(", 1600),
         (CONFISSAO, 3478.2, 3484.2, "paguei 24 euros, existe um monte de pessoa q usa isso", 1600)]
ERA_BOT = 3462.64  # "Era bot."


def setup(ctx):
    C.setup(ctx)
    S["clips"] = {}
    for k, ((a, b), side, label, slow) in REPLAYS.items():
        o0, o1 = ctx.clock.starts[k], ctx.clock.starts[k + 1]
        n = int(round((o1 - o0) * ctx.FPS))
        path = C.game_clip(f"bot-{k}", [(0.0, a), (n / ctx.FPS, b)], n, side, track="vermelho", offset=(0, -40))
        S["clips"][k] = (o0, o1, C.Reader(path), label, slow)
    S["cards"] = [(C.T(t0, k), C.T(t1, k), C.chat_card("luizars00", text), y) for k, t0, t1, text, y in CARDS]
    S["caso"] = P.stamp_sprite(["CASO", "ENCERRADO"], size=110, angle=-7)
    S["era_bot"] = P.stamp_sprite(["ERA BOT."], size=130, angle=6)
    S["t"] = {"caso": C.T(ENCERRADO, CASO), "bot": C.T(ERA_BOT, CONFISSAO)}


def antes(f, o, ctx):
    for k, (o0, o1, reader, label, slow) in S["clips"].items():
        if o0 <= o < o1:
            f[ctx.CAM_H:] = reader.frame(int(round((o - o0) * ctx.FPS)))
            C.replay_chrome(f, ctx.CAM_H, o, o0, label, slow)
    return f


def depois(f, o, ctx):
    t = S["t"]
    if t["caso"] <= o < t["caso"] + 3.0:
        P.stamp_in(f, S["caso"], ctx.W / 2, ctx.CAM_H + 540, o, t["caso"])
    if t["bot"] <= o < t["bot"] + 3.2:
        P.stamp_in(f, S["era_bot"], ctx.W / 2, ctx.CAM_H + 330, o, t["bot"])
    for t0, t1, spr, y in S["cards"]:
        C.card_in(f, spr, ctx.W / 2, y, o, t0, t1)
    return f


def sons(ctx):
    t = S["t"]
    out = [(t["caso"] - 0.02, C.gavel(), -3), (t["bot"], _dun(), -4)]
    for k, (o0, *_rest) in S["clips"].items():
        out.append((max(0.0, o0 - 0.25), C.slow_down(), -9))
    for t0, _t1, _spr, _y in S["cards"]:
        out.append((t0, P.ping(), -12))
    return out


def _dun():
    out = np.zeros(int(2.0 * C.SR), np.float32)
    for at, f0, d in ((0.0, 311.13, 0.22), (0.27, 311.13, 0.22), (0.54, 246.94, 1.2)):
        P.place_in(out, P.brass(f0, d), at)
        P.place_in(out, 0.6 * P.brass(f0 / 2, d), at)
    return P.peak1(out)
