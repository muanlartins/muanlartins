"""Qualidade (2026-12-11): destaque.py's "extra" for the reel of two of his own goals in the 12-11 ranked (Luan's picks
8 and 9, "um reels das minhas jogadas"). One story, in order:
- match 5, 2 × 1 with 0:22 left: his long ground shot from midfield, the nose tilted into it, MUANLARTINS MARCOU!
  (3 × 1); "Ó que orgulho. Cadê o pessoal pra ficar orgulhoso desse chute?"; then the game's own replay of it under
  his explanation: "deu aquela ajeitadinha, aquela antecipada na bola, a entortadinha do nariz do carro. Que isso,
  que qualidade"; a minute later leila_m_30 answers in the chat, "Tô orgulhosa!", and he reads it: "aí, ó, tá
  orgulhosa, ela tá orgulhosa" (the chat had been silent when he asked: the VOD's chat replay, 2955768445);
- match 6, 2 × 1: "Agora eu tô com aquela garra de jogador de Rocket League. Não tô soltando a bola. Ó…" the dribble,
  the pop and the follow-up into the goal (3 × 1), "sai fora, sai fora"; then the game's replay: "ó esse chute.
  Qualidade. Garra de jogador de Rocket League."

No Jogo.mp4 or Câmera.mkv that day before 16:08 (the fake OBS on 4455): the game is the live's own picture (palco.html
frames it at (320, 0), 1600×900), the replays retimed from Live.mp4 (C.JOGO points at it, so C.game_clip's seconds
are live seconds), and the camera on top is the live's camera box (see the roteiro's "arquivos").

Effects, one per beat:
- the hook: the title over the first beat (the shot), then the goal punched with a white flash, a crowd and blue
  confetti; crickets and CRI, CRI… on "cadê o pessoal pra ficar orgulhoso?";
- the replay slowed into the touch, frozen and zoomed on his nose tilting under the ball on "a entortadinha do nariz do
  carro" (A ENTORTADINHA DO NARIZ on a gold plate), let go, and the ball's explosion on "qualidade" with QUE QUALIDADE! popping up on a gold plate;
- UM MINUTO DEPOIS…, then leila_m_30's message as a big chat card with pink confetti falling, a ping;
- PARTIDA SEGUINTE; claw gashes tearing across the game on "garra" with a slash; the goal punched, crowd, confetti;
- the replay slowed and frozen on the pop on "ó esse chute", sped into the explosion on "garra de jogador de Rocket
  League", the gashes again and GARRA DE JOGADOR DE ROCKET LEAGUE slammed in on a red plate, a fanfare.
Every sound but his voice and the game is synthesised.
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


C = _load("comum_1203_qualidade", "2026-12-03-comum.py")
P, S = C.P, C.S
C.JOGO = ("Lives", "2026-12-11", "14-30-02 Live.mp4")  # live seconds: the replays are cut from the live's picture

GOL1, REPLAY1, ORGULHO, GOL2, REPLAY2 = range(5)
OURO, AZUL, VERMELHO = (255, 201, 60), (40, 120, 255), (214, 32, 40)

# ------------------------------------------------------------------------------------------- the beats (live s)
CHUTE_A, GOL_A, CADE, CADE_FIM = 3350.75, 3352.25, 3354.45, 3356.66
ENTORT, ENTORT_FIM, QUALID_A = 3368.42, 3370.14, 3371.64
AI_O = 3424.06
GARRA_B, GOL_B = 3692.76, 3700.25
CHUTE_B, CHUTE_B_FIM, GARRA_FINAL = 3707.12, 3708.5, 3711.1

# the replays retimed: [(seconds from the stretch's start, live second of the game's own replay)], linear between
MAPA_1 = []  # filled in setup from the stretch's start (see _mapas)
MAPA_2 = []
# crops in the live's 1920×1080 (cx, cy, side): the game's ball cam behind his car
CROP_1 = (1120, 450, 860)  # y 20-880: the stand under the game (y 900+) stays out
CROP_2 = (1100, 450, 860)
# the freezes' zoom in the clip's square: about his car's nose under the ball
ZOOM_1 = (540, 760, 1.45)
ZOOM_2 = (520, 760, 1.35)


def _o(live, k):
    return C.T(live, k)


def _mapas(t):
    """The replays' timings against his words (live seconds of the replays from the frame sheets, 0.25 s apart):
    match 5's replay: the ball dropping to him 3359.5, his touch 3361.0-3361.3 (the nose tilting), the ball off 3361.75,
    the goal 3363.5; match 6's: the ball bouncing on his car 3705.5-3706.8, the pop 3707.0, the push into the goal
    3709.5-3710.5, the explosion 3710.9, BOOM 3711.75."""
    m1 = [(0.0, 3357.6), (t["entort"] - t["r1"], 3360.95), (t["entort_fim"] - t["r1"], 3361.3),
          (t["qualid_a"] - t["r1"], 3363.5), (t["r1_fim"] - t["r1"] + 0.1, 3364.4)]
    m2 = [(0.0, 3706.9 - (t["chute_b"] - t["r2"])), (t["chute_b"] - t["r2"], 3706.9), (t["chute_b_fim"] - t["r2"], 3707.15),
          (t["garra_final"] - t["r2"], 3710.9), (t["fim"] - t["r2"] + 0.1, 3710.9 + (t["fim"] - t["garra_final"]) + 0.1)]
    return m1, m2


def setup(ctx):
    C.setup(ctx)
    st = ctx.clock.starts
    t = S["t"] = {
        "chute_a": _o(CHUTE_A, GOL1), "gol_a": _o(GOL_A, GOL1), "cade": _o(CADE, GOL1), "cade_fim": _o(CADE_FIM, GOL1),
        "r1": st[REPLAY1], "entort": _o(ENTORT, REPLAY1), "entort_fim": _o(ENTORT_FIM, REPLAY1),
        "qualid_a": _o(QUALID_A, REPLAY1), "r1_fim": st[ORGULHO],
        "c0": st[ORGULHO], "ai_o": _o(AI_O, ORGULHO), "c_fim": st[GOL2],
        "b0": st[GOL2], "garra_b": _o(GARRA_B, GOL2), "gol_b": _o(GOL_B, GOL2),
        "r2": st[REPLAY2], "chute_b": _o(CHUTE_B, REPLAY2), "chute_b_fim": _o(CHUTE_B_FIM, REPLAY2),
        "garra_final": _o(GARRA_FINAL, REPLAY2), "fim": ctx.clock.length,
    }
    m1, m2 = _mapas(t)
    S["m1"], S["m2"] = m1, m2
    fps = ctx.FPS
    S["rep_1"] = C.Reader(C.game_clip("replay-1", m1, int(round((t["r1_fim"] - t["r1"]) * fps)) + 4, CROP_1))
    S["rep_2"] = C.Reader(C.game_clip("replay-2", m2, int(round((t["fim"] - t["r2"]) * fps)) + 4, CROP_2))
    S["entort"] = P.label_plate("A ENTORTADINHA|DO NARIZ", size=74, fill=OURO, ink=ctx.cores["noite"])
    S["qualidade"] = P.label_plate("QUE QUALIDADE!", size=84, fill=OURO, ink=ctx.cores["noite"])
    S["placar_a"] = P.label_plate("3 × 1", size=70, fill=AZUL, ink=(255, 255, 255))
    S["partida"] = P.label_plate("PARTIDA SEGUINTE", size=56)
    S["chute"] = P.label_plate("OLHA ESSE CHUTE", size=74, fill=OURO, ink=ctx.cores["noite"])
    S["garra"] = P.label_plate("GARRA DE JOGADOR|DE ROCKET LEAGUE", size=72, fill=VERMELHO, ink=(255, 255, 255))
    S["cri"] = P.label_plate("CRI, CRI…", size=60)
    S["leila"] = C.chat_card("leila_m_30", "Tô orgulhosa!", width=760)
    S["depois"] = P.label_plate("UM MINUTO DEPOIS…", size=58)
    S["claws"] = P.claws(ctx.W, 900)
    rng = np.random.default_rng(1211)
    g0 = ctx.CAM_H
    azuis = [AZUL, (120, 180, 255), (255, 255, 255)]
    S["conf_a"] = P.confetti_plan(rng, 150, t["gol_a"], 100, 980, g0 + 1080, burst=True, cores=azuis)
    S["conf_a2"] = P.confetti_plan(rng, 150, t["qualid_a"], 100, 980, ctx.H + 20, burst=True,
                                   cores=[OURO, (255, 236, 150), (255, 255, 255)])
    S["coracoes"] = P.confetti_plan(rng, 90, t["c0"] + 0.1, 0, ctx.W, g0 - 10,
                                    cores=[(255, 110, 160), (255, 170, 200), (255, 255, 255)])
    S["conf_b"] = P.confetti_plan(rng, 150, t["gol_b"], 100, 980, g0 + 1080, burst=True, cores=azuis)
    S["conf_b2"] = (P.confetti_plan(rng, 200, t["garra_final"], 60, 1020, ctx.H + 20, burst=True,
                                    cores=[OURO, (255, 236, 150), (255, 255, 255), AZUL])
                    + P.confetti_plan(rng, 140, t["garra_final"] + 0.3, 0, ctx.W, -10, cores=[OURO, AZUL, (255, 255, 255)]))


# ---------------------------------------------------------------------------------------------------- per frame


def _env(o, a, b, fade_in=0.15, fade_out=0.2):
    if o < a or o > b:
        return 0.0
    return min(1.0, (o - a) / max(fade_in, 1e-3), (b - o) / max(fade_out, 1e-3))


def _zoom(o, a, b, zmax):
    if o < a or o > b + 0.35:
        return 1.0
    k = min(1.0, (o - a) / 0.2) if o <= b else 1 - (o - b) / 0.35
    return 1 + (zmax - 1) * P.ease_out(max(0.0, min(1.0, k)))


def _replay(f, o, ctx, key, t0, t1, mapa, zoom):
    if not t0 <= o < t1:
        return False
    sq = S[key].frame(int(round((o - t0) * ctx.FPS)))
    cx, cy, z = zoom
    if z > 1.001:
        half = 540 / z
        x0 = min(max(cx - half, 0), 1080 - 2 * half)
        y0 = min(max(cy - half, 0), 1080 - 2 * half)
        sq = cv2.resize(np.ascontiguousarray(sq[int(y0):int(y0 + 2 * half), int(x0):int(x0 + 2 * half)]), (1080, 1080),
                        interpolation=cv2.INTER_LINEAR)
    f[ctx.CAM_H:ctx.CAM_H + 1080] = sq
    u = o - t0
    lento = False
    for (u0, j0), (u1, j1) in zip(mapa, mapa[1:]):
        if u0 <= u < u1:
            lento = (j1 - j0) / max(u1 - u0, 1e-3) < 0.9
    C.replay_chrome(f, ctx.CAM_H, o, t0, "REPLAY", lento=lento)
    return True


def _claws(f, o, at, ctx, life=1.1):
    """The gashes tearing in from the top left over the game's half, then fading."""
    x = o - at
    if not 0 <= x < life:
        return
    g0 = ctx.CAM_H + 90
    arr = S["claws"]
    h = arr.shape[0]
    reveal = P.ease_out(min(1.0, x / 0.14))
    cut = int(h * reveal)
    if cut < 4:
        return
    part = arr[:cut]
    a = (part[..., 3:4].astype(np.float32) / 255) * min(1.0, (life - x) / 0.3)
    region = f[g0:g0 + cut]
    region[:] = (region.astype(np.float32) * (1 - a) + part[..., :3].astype(np.float32) * a).astype(np.uint8)


def antes(f, o, ctx):
    t = S["t"]
    _replay(f, o, ctx, "rep_1", t["r1"], t["r1_fim"], S["m1"],
            (*ZOOM_1[:2], _zoom(o, t["entort"], t["entort_fim"], ZOOM_1[2])))
    _replay(f, o, ctx, "rep_2", t["r2"], t["fim"] + 1, S["m2"],
            (*ZOOM_2[:2], _zoom(o, t["chute_b"], t["chute_b_fim"], ZOOM_2[2])))
    for at, a in ((t["entort"], 0.5), (t["qualid_a"], 0.7), (t["chute_b"], 0.5), (t["garra_final"], 0.7)):
        x = o - at
        if 0 <= x < 0.35:
            P.flash(f[ctx.CAM_H:], a * math.exp(-x / 0.1))
    return f


def depois(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    W = ctx.W
    # --- match 5's goal
    P.draw_confetti(f, o, S["conf_a"], y_min=0, y_max=ctx.H)
    a = _env(o, t["gol_a"] + 0.1, t["cade"] - 0.1, 0.1, 0.2)
    if a > 0:
        x = o - t["gol_a"] - 0.1
        P.blit(f, S["placar_a"], W / 2, g0 + 330 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2), a)
    # "cadê o pessoal?": nobody in the chat (checked on the VOD's chat replay), crickets
    a = _env(o, t["cade"], t["cade_fim"], 0.12, 0.1)
    if a > 0:
        x = o - t["cade"]
        P.blit(f, S["cri"], W / 2 + 18 * math.sin(x * 9), g0 + 640, 0.9 + 0.1 * P.back(x / 0.2), a)
    # an hour… a minute later: leila_m_30 in the chat, "Tô orgulhosa!", and him reading it
    if t["c0"] <= o < t["c_fim"]:
        x = o - t["c0"]
        P.blit(f, S["depois"], W / 2, g0 + 230 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2),
               min(1.0, x / 0.1))
        if x >= 0.25:  # the message pops in after the title card, big
            y = x - 0.25
            P.blit(f, S["leila"], W / 2, g0 + 560 - 20 * (1 - P.ease_out(y / 0.2)), 1.55 * (0.9 + 0.1 * P.back(y / 0.18)),
                   min(1.0, y / 0.1))
    P.draw_confetti(f, o, S["coracoes"], y_min=0, y_max=ctx.H)
    # --- the replay
    if t["entort"] <= o < t["qualid_a"] - 0.05:
        P.stamp_in(f, S["entort"], W / 2, g0 + 880, o, t["entort"])  # under the car, on a plate over the replay's band
    P.draw_confetti(f, o, S["conf_a2"], y_min=0, y_max=ctx.H)
    if t["qualid_a"] <= o < t["r1_fim"]:
        x = o - t["qualid_a"]  # the channel's plate popping up into place (Luan, 12-13: no rubber stamps)
        P.blit(f, S["qualidade"], W / 2, g0 + 300 + 40 * (1 - P.ease_out(x / 0.22)), 0.85 + 0.15 * P.back(x / 0.2),
               min(1.0, x / 0.08))
    # --- match 6
    a = _env(o, t["b0"] + 0.1, t["garra_b"] - 0.1, 0.15, 0.2)
    if a > 0:
        x = o - t["b0"] - 0.1
        P.blit(f, S["partida"], W / 2, g0 + 120 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2), a)
    _claws(f, o, t["garra_b"], ctx)
    P.draw_confetti(f, o, S["conf_b"], y_min=0, y_max=ctx.H)
    if t["chute_b"] <= o < t["garra_final"] - 0.05:
        P.stamp_in(f, S["chute"], W / 2, g0 + 900, o, t["chute_b"])
    _claws(f, o, t["garra_final"], ctx, life=1.4)
    P.draw_confetti(f, o, S["conf_b2"], y_min=0, y_max=ctx.H)
    if t["garra_final"] + 0.1 <= o:
        x = o - t["garra_final"] - 0.1
        P.blit(f, S["garra"], W / 2, g0 + 330, 1.0 + 0.6 * math.exp(-x / 0.06) * (x < 0.3), min(1.0, x / 0.05 + 0.3))
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def _crickets(d=2.4, seed=11):
    """Crickets in an empty room: short chirps of a ~4.6 kHz tone, three pulses each, now and then."""
    sr = C.SR
    rng = np.random.default_rng(seed)
    out = np.zeros(int(d * sr), np.float32)
    at = 0.05
    while at < d - 0.3:
        f0 = rng.uniform(4400, 4800)
        for k in range(3):
            t = np.arange(int(0.035 * sr)) / sr
            chirp = np.sin(2 * np.pi * f0 * t) * np.sin(np.pi * t / 0.035) ** 2
            P.place_in(out, chirp.astype(np.float32), at + k * 0.05)
        at += rng.uniform(0.45, 0.7)
    return P.peak1(out)


def sons(ctx):
    t = S["t"]
    out = [(0.0, "impact-boom", -13)]
    out += [(t["chute_a"], "hit", -12), (t["gol_a"] - 0.03, P.crowd(2.6), -9), (t["gol_a"], "impact-boom", -9),
            (t["gol_a"], P.pops(8), -13), (t["gol_a"] + 0.1, "pop", -13),
            (t["cade"], _crickets(t["cade_fim"] - t["cade"] + 0.2), -15)]
    out += [(t["r1"], C.slow_down(), -13), (t["entort"], "impact-boom", -11), (t["entort"] + 0.05, "pop", -13),
            (t["qualid_a"] - 0.03, P.crowd(2.4, seed=9), -9), (t["qualid_a"], "impact-boom", -8),
            (t["qualid_a"], P.ding(1568.0), -13), (t["qualid_a"], P.pops(10), -13)]
    out += [(t["c0"] + 0.05, P.ping(), -12), (t["ai_o"], P.ding(1318.5), -15)]
    out += [(t["b0"] + 0.1, P.whoosh(0.4), -15), (t["garra_b"], P.slash(), -10),
            (t["gol_b"] - 0.03, P.crowd(2.6, seed=13), -9), (t["gol_b"], "impact-boom", -9),
            (t["gol_b"], P.pops(8), -13)]
    out += [(t["r2"], C.slow_down(), -13), (t["chute_b"], "hit", -10), (t["chute_b"] + 0.05, "pop", -13),
            (t["garra_final"], P.slash(seed=9), -10), (t["garra_final"], "impact-boom", -8),
            (t["garra_final"] - 0.03, P.fanfare(), -9), (t["garra_final"], P.pops(10), -13)]
    return out
