"""Boquinha gamer (2026-12-04): two overtimes decided with his mouth half open (Luan's picks 3 and 13, merged on
his review of 12-05). His own track; nobody's name blurred; nothing written over a play while it's played.

A. Match 13, ten seconds to tie: "Vai, amigo, por favor. Não, não…" while he stares, mouth open ("boquinha gamer"):
   a slow push onto his face, the BOQUINHA GAMER plate pointing at his mouth and a drop of drool growing on his lip,
   which falls the moment the mate scores after the buzzer ("Meu Deus, que calma! É craque!… Conseguiu o empate!",
   over the game's own replay, left clean). EMPATOU and CRAQUE stamped off the play.
B. Match 4, overtime, "quem fizer ganha": "tô nervoso… deixa eu pensar de maneira mais clara" (the boquinha again,
   NÍVEL PRORROGAÇÃO, the drool slurped back up as he goes for the ball), his golden goal live, then the replay:
   "aproveitei o aéreo e consegui completar um toque que ninguém esperava" with the play slowed from Jogo.mp4 and
   frozen on that clumsy aerial touch (the car sideways in the air under the ball), zoomed onto it, the judges'
   cards (ESTILO 2 · ELEGÂNCIA 1 · EFICÁCIA 10), then let go into the net on his "Meu Deus!" and VITÓRIA · 5 × 4.

The mouth is found on the short itself: a first render with PROR_PASS1=1 draws nothing, then mediapipe's face mesh
(its own venv, ~/.cache/muanlartins/venv-mediapipe) reads that render's camera half and writes boca.json in the
reel's Partes folder, {short frame: [lip x, lip y, mouth width]}; the second render draws on it.
"""
import importlib.util
import json
import math
import os
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_pror", "2026-12-03-comum.py")
P, S = C.P, C.S
C.JOGO = ("Lives", "2026-12-04", "13-05-11 Jogo.mp4")
PASS1 = os.environ.get("PROR_PASS1") == "1"

EMPATE, OT_ESPERA, OT_REPLAY, OT_GRITO = range(4)
OURO, VERMELHO = (255, 201, 60), (214, 32, 40)

# A (match 13): his stare, the equaliser after the buzzer (event log 449.84 → live 8089.95), his lines
BOQ_A = (8081.2, 8089.9)
GOL_A, VAMOS, CALMA, CRAQUE, EMPATOU = 8089.95, 8090.4, 8093.98, 8095.64, 8102.35
REPLAY_A = 8092.4  # the game's own replay starts (Jogo 7821.5)
# B (match 4): the wait, the aerial (event 513.28 → live 2143.04), the golden goal (515.19 → 2144.95)
BOQ_B, SLURP = (2136.3, 2142.75), 2142.75
GOL_B, NOSSA = 2144.95, 2145.35
R0 = 2147.6  # our replay takes the game's half from here (the game's own one starts at 2148.5)
APROVEITEI, TOQUE, ESPERAVA_FIM = 2153.1, 2155.25, 2156.8
MEU = 2150.58
# Jogo.mp4 = live − 270.88: the car up the wall, the touch frozen (Jogo 1872.12), the goal (1874.05)
J_R0, J_APROV, J_TOQUE, J_GOL = 1869.30, 1870.55, 1872.12, 1874.05
CROP = (900, 620, 1000)  # in Jogo.mp4's 1920×1080: x 400-1400, y 80-1080
ALVO = (614, 657)  # the car and the ball on its roof at the touch, in the replay's square (measured on a render)
ALVO_Y = 430  # where the zoom puts it in the square (above the judges' cards)


def _o(live, k):
    return C.T(live, k)


# ---------------------------------------------------------------------------------------------------- setup


def setup(ctx):
    C.setup(ctx)
    st = ctx.clock.starts
    t = S["t"] = {
        "boq_a": (_o(BOQ_A[0], EMPATE), _o(BOQ_A[1], EMPATE)), "gol_a": _o(GOL_A, EMPATE),
        "vamos": _o(VAMOS, EMPATE), "calma": _o(CALMA, EMPATE), "craque": _o(CRAQUE, EMPATE),
        "empatou": _o(EMPATOU, EMPATE), "replay_a": _o(REPLAY_A, EMPATE),
        "b0": st[OT_ESPERA], "boq_b": (_o(BOQ_B[0], OT_ESPERA), _o(BOQ_B[1], OT_ESPERA)),
        "slurp": _o(SLURP, OT_ESPERA), "gol_b": _o(GOL_B, OT_ESPERA), "nossa": _o(NOSSA, OT_ESPERA),
        "r0": _o(R0, OT_ESPERA), "aprov": _o(APROVEITEI, OT_REPLAY), "toque": _o(TOQUE, OT_REPLAY),
        "solta": _o(ESPERAVA_FIM, OT_REPLAY), "b3": st[OT_GRITO], "meu": _o(MEU, OT_GRITO), "fim": ctx.clock.length,
    }
    # the replay's clock: short seconds → Jogo.mp4 seconds (slow, frozen on the touch, let go a little fast)
    t["gol_r"] = t["b3"] + (J_GOL - J_TOQUE) / 1.9
    S["mapa"] = [(t["r0"], J_R0), (t["aprov"], J_APROV), (t["toque"], J_TOQUE), (t["b3"], J_TOQUE + 0.02),
                 (t["gol_r"], J_GOL), (t["fim"] + 0.1, J_GOL + 0.9)]
    if PASS1:
        return
    n = int(round((t["fim"] - t["r0"]) * ctx.FPS)) + 2
    mapa = [(o - t["r0"], j) for o, j in S["mapa"]]
    S["replay"] = C.Reader(C.game_clip("boquinha-replay", mapa, n, CROP))
    boca = ctx.partes / "boca.json"
    S["boca"] = {int(k): v for k, v in json.loads(boca.read_text()).items()} if boca.exists() else {}
    S["plate_a"] = P.label_plate("BOQUINHA GAMER", size=62)
    S["plate_b"] = P.label_plate("BOQUINHA GAMER|NÍVEL PRORROGAÇÃO", size=56, fill=OURO, ink=ctx.cores["noite"])
    S["empatou"] = P.stamp_sprite(["EMPATOU!", "5 × 5"], color=OURO, size=120, angle=-7)
    S["craque"] = P.stamp_sprite(["É CRAQUE!"], color=OURO, size=100, angle=6)
    S["outra"] = P.label_plate("OUTRA PARTIDA,|OUTRA PRORROGAÇÃO", size=62)
    S["quem"] = P.label_plate("QUEM FIZER, GANHA", size=52, fill=OURO, ink=ctx.cores["noite"])
    S["ouro"] = P.stamp_sprite(["GOL DE OURO"], color=OURO, size=120, angle=-6)
    S["vitoria"] = P.label_plate("VITÓRIA · 5 × 4", size=84, fill=OURO, ink=ctx.cores["noite"])
    S["notas"] = [_card("ESTILO", "2", (244, 245, 247)), _card("ELEGÂNCIA", "1", (244, 245, 247)),
                  _card("EFICÁCIA", "10", OURO)]
    S["jurados"] = P.label_plate("NOTA DOS JURADOS", size=40, fill=ctx.cores["noite"], ink=(255, 255, 255))
    S["pausa"] = _pause_icon()
    rng = np.random.default_rng(1204)
    S["conf_a"] = P.confetti_plan(rng, 150, t["gol_a"], 100, 980, ctx.CAM_H, burst=True)
    S["conf_b"] = P.confetti_plan(rng, 170, t["gol_b"], 100, 980, ctx.CAM_H, burst=True)
    S["conf_fim"] = P.confetti_plan(rng, 220, t["gol_r"], 60, 1020, ctx.H + 20, burst=True,
                                    cores=[OURO, (255, 236, 150), (255, 255, 255), (255, 122, 26)])


def _card(what, score, color):
    """A judge's scorecard: a white card, the score big, what it judges small under it."""
    ctx = S["ctx"]
    w, h = 250, 230
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, color + (255,))
    f_big, f_small = ctx.grotesk(130), ctx.grotesk(34)
    d.text((w / 2, 100), score, font=f_big, fill=ctx.cores["noite"] + (255,), anchor="mm")
    d.text((w / 2, 196), what, font=f_small, fill=ctx.cores["klein"] + (255,), anchor="mm")
    return np.array(P.shadowed(im))


def _pause_icon():
    im, d = P.pil_rgba(120, 120)
    d.ellipse((0, 0, 119, 119), fill=(10, 20, 70, 200))
    d.rectangle((38, 30, 54, 90), fill=(255, 255, 255, 255))
    d.rectangle((66, 30, 82, 90), fill=(255, 255, 255, 255))
    return np.array(im)


# ---------------------------------------------------------------------------------------------------- the mouth


def _boca(o, ctx):
    """His mouth in the short's frame at second o: (lip centre x, y, mouth width) or None, from boca.json."""
    k = int(round(o * ctx.FPS))
    for d in (0, 1, -1, 2, -2, 3, -3):
        v = S["boca"].get(k + d)
        if v:
            return v
    return None


def _env(o, a, b, fi=0.3, fo=0.3):
    if not a <= o < b:
        return 0.0
    return min(1.0, (o - a) / fi) * min(1.0, (b - o) / fo)


def _push(cam, o, a, b, release, z_max, mouth):
    """A slow push onto his face (the mouth a little under the middle), back out fast at `release`.
    Returns the zoom and centre used, to place things on the mouth afterwards."""
    if o < a or o >= release + 0.25 or mouth is None:
        return None
    if o < release:
        k = P.ease_out((o - a) / 1.6) if o < a + 1.6 else 1.0
    else:
        k = 1 - P.ease_out((o - release) / 0.25)
    z = 1 + (z_max - 1) * k
    h, w = cam.shape[:2]
    tx, ty = mouth[0], mouth[1] - 90  # the face's middle
    cx = w / 2 + (tx - w / 2) * k
    cy = h / 2 + (ty - h / 2) * k
    sw, sh = w / z, h / z
    cx = min(max(cx, sw / 2), w - sw / 2)
    cy = min(max(cy, sh / 2), h - sh / 2)
    m = np.float32([[z, 0, w / 2 - z * cx], [0, z, h / 2 - z * cy]])
    cam[:] = cv2.warpAffine(cam, m, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT101)
    return m


def _map(m, x, y):
    return (m[0, 0] * x + m[0, 2], m[1, 1] * y + m[1, 2]) if m is not None else (x, y)


def _drool(f, lip, scale, length, drop_y=0.0, alpha=1.0):
    """A drop of drool hanging from the lip: a thin strand and a round drop, wet and see-through."""
    if length < 2 or alpha <= 0.01:
        return
    x0, y0 = lip
    over = f.copy()
    r = 10 * scale + 0.06 * length
    strand_end = y0 + length
    pts = [(x0 - 5 * scale, y0), (x0 + 5 * scale, y0), (x0 + 2.4 * scale, strand_end - r * 0.6),
           (x0 - 2.4 * scale, strand_end - r * 0.6)]
    col = (205, 225, 245)
    if drop_y <= 0:
        cv2.fillConvexPoly(over, np.int32(pts), col, cv2.LINE_AA)
        cy = strand_end
    else:  # fallen: only the drop, below
        cy = strand_end + drop_y
    cv2.circle(over, (int(x0), int(cy)), int(r), col, -1, cv2.LINE_AA)
    a = 0.72 * alpha
    f[:] = (f.astype(np.float32) * (1 - a) + over.astype(np.float32) * a).astype(np.uint8)
    cv2.circle(f, (int(x0), int(cy)), int(r), (120, 150, 190), max(1, int(scale)), cv2.LINE_AA)
    cv2.circle(f, (int(x0 - r * 0.35), int(cy - r * 0.35)), max(2, int(r * 0.28)), (255, 255, 255), -1, cv2.LINE_AA)


def _gag(f, o, ctx, a, b, release, z_max, plate, drool):
    """The push, the plate pointing at the mouth and the drool, on the camera's half (rows 0..CAM_H)."""
    cam = f[:ctx.CAM_H]
    mouth = _boca(o, ctx)
    m = _push(cam, o, a, b, release, z_max, mouth)
    if mouth is None or not a <= o < release + 0.9:
        return
    z = m[0, 0] if m is not None else 1.0
    mx, my = _map(m, mouth[0], mouth[1])
    mw = mouth[2] * z
    # the drool: from the lower lip, a little off the middle; grows while he stares, then `drool(o)` decides
    lip = (mx + 0.18 * mw, my + 0.12 * mw)
    length, drop_y, alpha = drool(o)
    _drool(cam, lip, max(1.0, mw / 60), length * z, drop_y * z, alpha)
    # the plate: at the camera's foot, left of his chin, an arrow up to the mouth's corner; both leave together
    e = _env(o, a + 1.0, release, 0.2, 0.15)
    if e > 0:
        x = o - a - 1.0
        px, py = 300, ctx.CAM_H - plate.shape[0] / 2 - 14
        wob = 2.5 * math.sin(x * 5)
        corner = (mx - 0.42 * mw, my + 0.05 * mw)
        tip = (corner[0] - 14, corner[1] + 12)
        start = (px + 60, py - plate.shape[0] / 2 - 4)
        over = cam.copy()
        cv2.line(over, (int(start[0]), int(start[1])), (int(tip[0]), int(tip[1])), (255, 255, 255), 7, cv2.LINE_AA)
        ang = math.atan2(tip[1] - start[1], tip[0] - start[0])
        for s in (-1, 1):
            cv2.line(over, (int(tip[0]), int(tip[1])), (int(tip[0] - 30 * math.cos(ang + s * 0.5)),
                     int(tip[1] - 30 * math.sin(ang + s * 0.5))), (255, 255, 255), 7, cv2.LINE_AA)
        cam[:] = (cam.astype(np.float32) * (1 - e) + over.astype(np.float32) * e).astype(np.uint8)
        P.blit(cam, plate, px, py, (0.85 + 0.15 * P.back(x / 0.25)), e, angle=wob)


def _drool_a(o):
    t = S["t"]
    g0, g1 = t["boq_a"][0] + 1.6, t["gol_a"] - 0.15
    if o < g0:
        return 0, 0, 0
    if o < g1:
        x = (o - g0) / (g1 - g0)
        return 120 * x ** 1.4, 0, 1
    x = o - g1  # it lets go and falls
    return 120, 0.5 * 2600 * x * x, max(0.0, 1 - x / 0.5)


def _drool_b(o):
    t = S["t"]
    g0, g1 = t["boq_b"][0] + 1.6, t["slurp"]
    if o < g0:
        return 0, 0, 0
    if o < g1:
        return 100 * min(1.0, (o - g0) / (g1 - g0)) ** 1.3, 0, 1
    x = (o - g1) / 0.25  # slurped back up
    return 100 * max(0.0, 1 - x), 0, 1.0 if x < 1 else 0.0


# ---------------------------------------------------------------------------------------------------- per frame


def _replay(f, o, ctx):
    t = S["t"]
    if not t["r0"] <= o < t["fim"] + 0.05:
        return
    sq = S["replay"].frame(int(round((o - t["r0"]) * ctx.FPS)))
    # frozen on the touch: zoom onto it, centred exactly, a little colder; let go at the cut
    if t["toque"] - 0.02 <= o < t["b3"] + 0.3:
        x = o - t["toque"]
        k = P.ease_out(x / 0.3) if o < t["b3"] else 1 - P.ease_out((o - t["b3"]) / 0.3)
        z = 1 + 0.8 * k
        s = 1080 / z
        cx = 540 + (ALVO[0] - 540) * k
        cy = 540 + (ALVO[1] - 540) * k
        # the target ends at (540, ALVO_Y) of the square
        ox = 540 - z * cx
        oy = 540 - z * cy + (ALVO_Y - 540) * k
        m = np.float32([[z, 0, ox], [0, z, oy]])
        sq = cv2.warpAffine(sq, m, (1080, 1080), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT101)
        if o < t["b3"]:
            g = sq.astype(np.float32)
            grey = g.mean(axis=2, keepdims=True)
            sq = (g * 0.55 + grey * 0.45 + np.array([0, 6, 22], np.float32) * k).clip(0, 255).astype(np.uint8)
            if x < 0.2:
                P.flash(sq, 0.55 * math.exp(-max(0.0, x) / 0.07))
    f[ctx.CAM_H:ctx.CAM_H + 1080] = sq
    lento = o < t["b3"]
    C.replay_chrome(f, ctx.CAM_H, o, t["r0"], "REPLAY", lento=lento)


def antes(f, o, ctx):
    if PASS1:
        return f
    t = S["t"]
    _gag(f, o, ctx, *t["boq_a"], t["gol_a"] - 0.1, 1.5, S["plate_a"], _drool_a)
    _gag(f, o, ctx, *t["boq_b"], t["slurp"] + 0.05, 1.42, S["plate_b"], _drool_b)
    _replay(f, o, ctx)
    return f


def depois(f, o, ctx):
    if PASS1:
        return f
    t = S["t"]
    g0 = ctx.CAM_H
    # A: the equaliser
    P.draw_confetti(f, o, S["conf_a"], y_min=0, y_max=g0)
    if t["gol_a"] + 0.12 <= o < t["replay_a"] - 0.05:  # the game's goal screen, before its replay
        P.stamp_in(f, S["empatou"], ctx.W / 2, g0 + 860, o, t["gol_a"] + 0.12)
    if t["craque"] <= o < t["craque"] + 2.2:
        P.stamp_in(f, S["craque"], 300, 330, o, t["craque"], size=0.9)
    # B: the card into the other match
    e = _env(o, t["b0"] + 0.15, t["b0"] + 2.6, 0.15, 0.25)
    if e > 0:
        x = o - t["b0"] - 0.15
        P.blit(f, S["outra"], ctx.W / 2, 380 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.22), e)
        if x > 0.35:
            P.blit(f, S["quem"], ctx.W / 2, 545, 0.9 + 0.1 * P.back((x - 0.35) / 0.2), e)
    P.draw_confetti(f, o, S["conf_b"], y_min=0, y_max=g0)
    if t["gol_b"] + 0.25 <= o < t["r0"] - 0.05:
        P.stamp_in(f, S["ouro"], ctx.W / 2, g0 + 860, o, t["gol_b"] + 0.25)
    # the freeze: the pause sign and the judges' cards under the touch
    if t["toque"] <= o < t["b3"]:
        x = o - t["toque"]
        P.blit(f, S["pausa"], ctx.W - 250, g0 + 150, 0.8 + 0.2 * P.back(x / 0.15), min(1.0, x / 0.08))
        P.blit(f, S["jurados"], ctx.W / 2, g0 + 715, 0.9 + 0.1 * P.back((x - 0.15) / 0.2), min(1.0, max(0.0, x - 0.15) / 0.1))
        for i, card in enumerate(S["notas"]):
            ti = 0.3 + 0.33 * i
            if x >= ti:
                y = x - ti
                cy = g0 + 880 + 160 * (1 - P.back(y / 0.22))
                P.blit(f, card, ctx.W / 2 + (i - 1) * 285, cy, 1.15 if i == 2 and y < 0.12 else 1.0, 1.0,
                       angle=(-4, 2, -3)[i])
    # the goal again and the win
    P.draw_confetti(f, o, S["conf_fim"], y_min=0, y_max=ctx.H)
    if o >= t["gol_r"] + 0.15:
        x = o - t["gol_r"] - 0.15
        P.blit(f, S["vitoria"], ctx.W / 2, g0 + 880 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2),
               min(1.0, x / 0.1))
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def _plink():
    """A water drop: a sine sweeping up fast, a short ring."""
    sr = C.SR
    d = 0.22
    k = np.arange(int(d * sr)) / sr
    f0 = 700 + 1500 * (1 - np.exp(-k / 0.035))
    x = np.sin(2 * np.pi * np.cumsum(f0) / sr) * C.env(k, 0.002, 0.06)
    return P.peak1(x.astype(np.float32))


def _slurp(d=0.42):
    """Sucked back up: noise through a band sweeping up, wobbling."""
    sr = C.SR
    rng = np.random.default_rng(8)
    n = int(d * sr)
    k = np.arange(n) / sr
    noise = rng.standard_normal(n).astype(np.float32)
    out = np.zeros(n, np.float32)
    seg = int(0.03 * sr)
    for i in range(0, n, seg):
        c = 350 + 2200 * (i / n) ** 1.5
        out[i:i + seg] = P.band(noise[i:i + seg * 2], c * 0.7, c * 1.4)[:len(out[i:i + seg])]
    trem = 0.55 + 0.45 * np.sin(2 * np.pi * 23 * k)
    env = np.minimum(1, k / 0.05) * np.minimum(1, (d - k) / 0.08)
    return P.peak1((out * trem * env).astype(np.float32))


def _drone(d):
    """A low hum of concentration under the stare."""
    sr = C.SR
    k = np.arange(int(d * sr)) / sr
    x = 0.6 * np.sin(2 * np.pi * 110 * k) + 0.3 * np.sin(2 * np.pi * 165 * k + 0.4 * np.sin(2 * np.pi * 0.7 * k))
    env = np.minimum(1, k / 0.6) * np.minimum(1, (d - k) / 0.15)
    return P.peak1((x * env).astype(np.float32))


def _tick(high=False):
    d = 0.08
    k = np.arange(int(d * C.SR)) / C.SR
    x = np.sin(2 * np.pi * (2600 if high else 1900) * k) * C.env(k, 0.0003, 0.012)
    return P.peak1(x.astype(np.float32))


def _heart(d):
    out = np.zeros(int(d * C.SR), np.float32)
    k = np.arange(int(0.25 * C.SR)) / C.SR

    def beat(f0, g):
        return g * np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-k / 0.03))) / C.SR) * C.env(k, 0.004, 0.06)

    at, gap = 0.1, 0.95
    while at < d - 0.15:
        g = 0.5 + 0.5 * at / d
        P.place_in(out, beat(55, g).astype(np.float32), at)
        P.place_in(out, beat(48, 0.7 * g).astype(np.float32), at + 0.22)
        at += gap
        gap = max(0.4, gap * 0.92)
    x = np.tanh(2.0 * out)
    return P.peak1(x + 0.4 * np.tanh(6 * out) * (np.abs(out) > 0.05))


def sons(ctx):
    if PASS1:
        return []
    t = S["t"]
    out = [(0.0, "impact-boom", -10)]
    # A: the clock's last seconds (the game's clock reads 0:10 at live 8078.9), the stare, the drop, the goal
    zero = _o(8088.2, EMPATE)
    out += [(zero - v, _tick(v == 1), -15) for v in range(9, 0, -1) if zero - v > 0.2]
    out += [(t["boq_a"][0], _drone(t["gol_a"] - t["boq_a"][0]), -24), (t["boq_a"][0] + 1.0, "pop", -12),
            (t["gol_a"] - 0.15, _plink(), -9),
            (t["gol_a"] - 0.02, P.crowd(3.0), -8), (t["gol_a"] + 0.12, C.gavel(), -12), (t["gol_a"], P.pops(8), -14),
            (t["craque"], P.ding(1568.0), -13), (t["empatou"], P.ding(1175.0), -16)]
    # B: the card, the wait, the slurp, the goal, the replay, the freeze, the cards, the win
    out += [(t["b0"] + 0.1, "whoosh", -14), (t["b0"] + 0.15, _heart(t["gol_b"] - t["b0"] - 0.15), -9),
            (t["boq_b"][0] + 1.0, "pop", -13), (t["slurp"], _slurp(), -8),
            (t["gol_b"] - 0.03, P.crowd(3.0), -7), (t["gol_b"], P.fanfare(), -10), (t["gol_b"], P.pops(8), -13),
            (t["gol_b"] + 0.25, C.gavel(), -13), (t["r0"] - 0.2, C.slow_down(), -11),
            (t["toque"] - 0.02, P.scratch(), -8)]
    out += [(t["toque"] + 0.3 + 0.33 * i, P.ding((880.0, 988.0, 1568.0)[i]), -12 if i == 2 else -15)
            for i in range(3)]
    out += [(t["b3"] - 0.05, P.whoosh(0.35), -12), (t["gol_r"] - 0.03, P.crowd(2.6, seed=9), -6),
            (t["gol_r"], "impact-boom", -8), (t["gol_r"] + 0.1, C.applause(max(0.6, t["fim"] - t["gol_r"])), -11)]
    return out
