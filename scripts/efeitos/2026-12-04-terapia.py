"""Terapia (2026-12-04): the therapist's consultório in its first live, and its second session, the Pão's tantrum
(Luan, 12-05: "cortes da terapia somente sem a parte dos bugs": the stretches where he spoke of the Freud filter
not switching on by itself and of the fans overlapping on the couch are left out).

The Terapia scene's picture is the live's own (`"camera": "consultorio"` in destaque.py): his camera's box with the
Freud filter and the patient's head under it on top, the diploma, the clock and the couch below.

- "Não sou psicólogo formado, não tenho licença" with a TV disclaimer under him; the Freud filter coming on with a
  choir; "ó: diploma" punched in on the diploma with a ring.
- The first patient: his chat message as a card while he reads it; "o que que isso sequer significa?" a push in and a
  "hm?"; "porque você é um pão!" the stamp PÃO · DIAGNÓSTICO CONFIRMADO.
- The tantrum: the Pão's threat as a card, the stinger into the consultório and MOMENTO TERAPIA; the girl wanting an
  iPhone 18 shaking the camera, the stamp BIRRA.
- The verdict: Leila's "Aí eu não concordo" as a card, CARA DE PAU, "barriguinhas de verme" a boing, "a culpa é da
  tia Leila" the gavel and CULPADA, and SESSÃO ENCERRADA to close, with applause.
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
P, S = C.P, C.S

HOOK, PACIENTE, AMEACA, PERFEITO, TERAPIA, IPHONE, VEREDITO = range(7)
FLOOR = 840 + 690  # the cards' and stamps' line on the consultório's lower half: the floor, under the couch
# (stretch, live from, live to, login, message, y)
CARDS = [(PACIENTE, 4258.5, 4264.6, "pao_919", "fala que to sentindo entao, to me sentindo meio massivo hoje, sei la "
          "parece que minha massa ta aumentando e e minha casca ta meio dura...", FLOOR),
         (AMEACA, 9387.95, 9393.5, "pao_919", "se tu nao for x1 comigo vou deita no chao e fazer birra kkkkk", 1390),
         (VEREDITO, 9614.55, 9617.6, "Leila_M_30", "Aí eu não concordo", FLOOR)]
DISCLAIMER = (HOOK, 4213.2, 4217.6)  # "…nenhuma licença para fazer terapias formais"
FREUD = 4219.5  # the Freud filter fades in on the live (sheet of the box, 4 fps)
DIPLOMA = 4226.51  # "diploma"
DIPLOMA_RING = (280, 840 + 120 * 1)  # the diploma in the lower half (CONSULTORIO_BAIXO fitted: x + 95)
STAMPS = [  # (stretch, live s, lines, colour, angle, x, y, until)
    (PACIENTE, 4275.7, ["PÃO", "DIAGNÓSTICO CONFIRMADO"], (214, 32, 40), -7, 540, 840 + 560, 4279.6),
    (IPHONE, 9549.75, ["BIRRA"], (214, 32, 40), 8, 540, 840 + 560, 9552.28),
    (VEREDITO, 9618.0, ["CARA DE PAU"], (214, 32, 40), -6, 540, 840 + 560, 9620.2),
    (VEREDITO, 9628.5, ["CULPADA"], (214, 32, 40), 7, 540, 840 + 560, 9630.3),
    (VEREDITO, 9633.9, ["SESSÃO", "ENCERRADA"], (0, 47, 167), -5, 540, 840 + 560, 9634.65),
]
WHY = (PACIENTE, 4266.31)  # "O que que isso sequer significa?"
VERME = (VEREDITO, 9626.57)  # "verme"


def setup(ctx):
    C.setup(ctx)
    S["cards"] = [(C.T(a, k), C.T(b, k), C.chat_card(login, text), y) for k, a, b, login, text, y in CARDS]
    S["stamps"] = [(C.T(t, k), C.T(until, k), _receita(lines, color, angle), x, y)
                   for k, t, lines, color, angle, x, y, until in STAMPS]
    S["disclaimer"] = (C.T(DISCLAIMER[1], DISCLAIMER[0]), C.T(DISCLAIMER[2], DISCLAIMER[0]), _disclaimer(ctx))
    S["ring"] = C.T(DIPLOMA, HOOK)
    S["hook_end"] = ctx.clock.starts[HOOK + 1]


def _receita(lines, color, angle):
    """The stamp on a slip of the doctor's prescription pad (a red stamp straight on the couch didn't read): cream
    paper with "RECEITUÁRIO · Dr. muanlartins" printed at its top, the stamp over it, the slip tilted."""
    ctx = S["ctx"]
    stamp = Image.fromarray(P.stamp_sprite(lines, color=color, size=150 if len(lines) == 1 else 140, angle=0))
    head = ctx.grotesk(30)
    w, h = stamp.width + 90, stamp.height + 120
    im, d = P.pil_rgba(w, h)
    d.rounded_rectangle((0, 0, w - 1, h - 1), 14, fill=(250, 246, 234, 255))
    d.line((40, 66, w - 40, 66), fill=(0, 47, 167, 120), width=2)
    d.text((w / 2, 38), "RECEITUÁRIO · Dr. muanlartins", font=head, fill=(0, 47, 167, 255), anchor="mm")
    im.alpha_composite(stamp, ((w - stamp.width) // 2, 80))
    if im.width > 860:  # inside the frame once tilted, with room on both sides
        im = im.resize((860, round(im.height * 860 / im.width)), Image.LANCZOS)
    im = im.rotate(angle, expand=True, resample=Image.BICUBIC)
    return np.array(P.shadowed(im))


def _disclaimer(ctx):
    """A TV's small print: "*Não é psicólogo. Não tem licença. Tem um divã." on a Noite plate."""
    font = ctx.grotesk(34)
    text = "*NÃO É PSICÓLOGO. NÃO TEM LICENÇA. TEM UM DIVÃ."
    w = P.text_w(font, text) + 56
    im, d = P.pil_rgba(w, 64)
    ctx.plate(d, 0, 0, w, 64, ctx.cores["noite"] + (215,))
    d.text((28, 32), text, font=font, fill=ctx.cores["branco"] + (255,), anchor="lm")
    return np.array(im)


def depois(f, o, ctx):
    t0, t1, spr = S["disclaimer"]
    if t0 <= o < t1 + 0.2:
        a = min(1.0, (o - t0) / 0.12) * (1 - max(0.0, (o - t1) / 0.2))
        P.blit(f, spr, ctx.W / 2, 760, 1.0, a)
    r0 = S["ring"]
    if r0 <= o < S["hook_end"]:
        C.silhouette_ring(f, 540, 840 + 300, 300, o, r0)  # around the diploma as the punch-in holds it
    for t0, t1, spr, y in S["cards"]:
        C.card_in(f, spr, ctx.W / 2, y, o, t0, t1)
    for t0, t1, spr, x, y in S["stamps"]:
        if t0 <= o < t1 + 0.02:
            P.stamp_in(f, spr, x, y, o, t0)
    return f


def sons(ctx):
    out = [(C.T(FREUD, HOOK) - 0.1, _choir(), -12),
           (S["ring"] - 0.02, P.ding(), -10),
           (C.T(WHY[1], WHY[0]), P.question(), -12),
           (C.T(VERME[1], VERME[0]), P.boing(), -11),
           (S["disclaimer"][0], P.ping(), -16)]
    for t0, _t1, _spr, _y in S["cards"]:
        out.append((t0, P.ping(), -12))
    for (t0, _t1, _spr, _x, _y), (k, t, lines, *_rest) in zip(S["stamps"], STAMPS):
        if lines[0] == "CULPADA":
            out.append((t0 - 0.02, C.gavel(), -4))
        elif lines[0] == "SESSÃO":
            out.append((t0 - 0.02, C.gavel(), -5))
            out.append((t0 + 0.1, C.applause(2.2), -12))
        else:
            out.append((t0, P.ding(1046.5, 0.8), -9))
    return out


def _choir(d=1.6):
    """A soft choir's "aaah" as the doctor's beard comes on: a major chord of breathy voices, swelling and fading."""
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    rng = np.random.default_rng(12)
    x = np.zeros(len(t), np.float32)
    for f0 in (261.63, 329.63, 392.0, 523.25):
        for det in (-0.004, 0.0, 0.005):
            ph = 2 * np.pi * np.cumsum(f0 * (1 + det + 0.004 * np.sin(2 * np.pi * 5.2 * t + rng.uniform(0, 6)))) / sr
            x += sum(np.sin(k * ph) / k ** 1.6 for k in range(1, 7)).astype(np.float32)
    breath = P.band(rng.standard_normal(len(t)).astype(np.float32), 600, 3000) * 0.15
    swell = np.sin(np.pi * np.minimum(1, t / d)) ** 1.5
    x = P.band(x, 200, 3500) + breath
    return P.peak1(x * swell)
