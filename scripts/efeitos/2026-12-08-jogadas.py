"""Jogadas da ranked (2026-12-08): destaque.py's "extra" for the reel of his first two ranked matches of the 12-08 live
(Luan's picks 1, 2 and 3, "um vídeo de jogadas da ranked"). One story, in order:
- match 1, 2 × 3 down with a minute left: his shot saved ("puta que pariu, não foi muito o melhor dos chutes"), then he
  demolishes one and bumps the other, and his teammate ties it into the empty net: "jogando sujo, jogando sujo… explodi
  um, bampei o outro";
- overtime: the ball bouncing in front of the open goal, the jump missed, the flip that scores it: "fiquei nervoso…
  errei o pulo, mas consegui acertar com o flip… primeira vitória, primeira partida";
- match 2: "até agora, 2 a 0 pro Luan Martins", the fake at midfield (he meets the ball with a soft touch and a jump,
  the opponent charging it drives under it and past him: "o cara passou voado") and the goal, the fake again slowed
  while he reads lufe_0407's tip from the chat ("se tirasse o carro, ele caía no fake"), and they give up.

Effects, one per beat:
- the hook: the title over the first beat (the scorebug says 2 × 3, 1:13);
- the tie: the demo and the bump punched, EMPATOU! 3 × 3 stamped with the team's colours flying; a referee's yellow
  card on "jogando sujo" and a red one on the second, with his whistle; the replay slowed from Jogo.mp4 under
  "explodi um, bampei o outro", EXPLODI UM and BAMPEI O OUTRO stamped as each happens;
- overtime: PRORROGAÇÃO on the kickoff; GOL DE OURO with gold confetti and the crowd; a heartbeat and a red pulse round
  his camera on "fiquei nervoso", his camera shaking on "dei até uma tremida"; the game's replay slowed again under his
  explanation, frozen on ERREI O PULO (a buzzer) and ACERTEI COM O FLIP stamped on the flip; VITÓRIA · 4 × 3 with a
  fanfare;
- match 2: a scorebug LUAN MARTINS 2 × 0 RANKED on "2 a 0"; a FAKE! badge with a whoosh on each "ó o fake"; the goal;
  the fake replayed slowed from his own ball cam, frozen and zoomed as the opponent flies past him with CAIU NO FAKE
  stamped beside that car on "passou voado", then the ball on to the goal under lufe_0407's message as a chat card;
  ELES DESISTIRAM over the game's "vencedor por desistência" and 2 PARTIDAS · 2 VITÓRIAS in gold.
Every sound but his voice and the game is synthesised.
"""
import importlib.util
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_jogadas", "2026-12-03-comum.py")
P, S = C.P, C.S
C.JOGO = ("Lives", "2026-12-08", "14-38-08 Jogo.mp4")
J = 478.15  # Jogo.mp4 second = Live.mp4 second - J (matched by picture at 1062, 1166 and 1648)

EMPATE, PRORROGACAO, PARTIDA2, DESISTENCIA = range(4)
OURO, VERMELHO, LARANJA, AZUL = (255, 201, 60), (214, 32, 40), (255, 122, 26), (40, 120, 255)
AMARELO = (255, 214, 0)

# ------------------------------------------------------------------------------------------- the beats (live s)
SAVE, DEMO, BUMP, GOL_A = 1060.08, 1064.35, 1064.92, 1068.2
SUJO1, SUJO2 = 1069.33, 1070.87
REPLAY_A, EXPLODI, BAMPEI = 1072.4, 1075.92, 1076.94
GOL_B, NERVOSO, TREMIDA, TREMIDA_FIM = 1169.55, 1171.41, 1173.7, 1174.8
REPLAY_B, ERREI, MAS, FLIP, REPLAY_B_FIM, VITORIA = 1175.2, 1179.75, 1180.64, 1181.92, 1183.0, 1184.0
DOIS_A_ZERO, GOL_C, MEU_DEUS = 1645.61, 1650.5, 1653.52
FAKES = (1648.23, 1650.05, 1651.53, 1652.46)
# the fake, Jogo.mp4 by picture (12-10): his soft touch and jump 1170.65, the opponent under the ball and beside him
# 1170.75–1170.9, gone right by 1171.0; the keeper's touch 1173.3, the goal 1173.44 (event clock: Jogo = t + 859.7)
REPLAY_C, CAIU, CONGELA_FIM, BELEZA, SE_TIRASSE = 1655.5, 1658.05, 1658.9, 1660.0, 1661.25
JOGACO0, JOGACO = 1667.2, 1668.1

# the replays slowed: [(seconds from the replay's start, Jogo.mp4 second)], linear between (a repeat holds a frame)
MAPA_A = [(0.0, 585.0), (EXPLODI - REPLAY_A - 0.4, 586.08), (EXPLODI - REPLAY_A, 586.2),
          (BAMPEI - REPLAY_A, 586.75), (6.2, 587.6)]
CROP_A = (800, 540, 1080)
# the game's own replay of the overtime goal (shown in Jogo.mp4 from 695.4)
MAPA_B = [(0.0, 699.0), (2.3, 700.0), (3.45, 700.22), (ERREI - REPLAY_B, 700.27), (MAS - REPLAY_B, 700.29),
          (FLIP - REPLAY_B, 700.95), (7.3, 701.33), (8.0, 701.8)]
CROP_B = (1000, 520, 900)
# the game's own replay of match 2's goal (from 1177.75): the keeper touches it in at 1184.55
MAPA_C = [(0.0, 1170.05), (1.6, 1170.6), (CAIU - REPLAY_C - 0.05, 1170.9), (CONGELA_FIM - REPLAY_C, 1170.9),
          (4.0, 1171.2), (8.4, 1173.71)]
CROP_C = (1000, 540, 1080)
# the freeze's zoom: the two cars in the clip's square (him upside down at ~(470, 780), the opponent at ~(710, 800))
ZOOM_C = (600, 760, 1.4)

CAM_CENTRE = (540, 420)  # his face in the camera half (the game scenes' box, PALCO_RECORTE)


def _o(live, k):
    return C.T(live, k)


# ---------------------------------------------------------------------------------------------------- pictures


def _card(color, label):
    """A referee's card held up: a rounded card with a little shine, a word under it (the canvas as wide as the word)."""
    w, h = 190, 270
    font = S["ctx"].grotesk(40)
    tw = P.text_w(font, label)
    cw = max(w + 40, tw + 80)
    x0 = (cw - w) / 2
    im, d = P.pil_rgba(cw, h + 110)
    d.rounded_rectangle((x0, 10, x0 + w, 10 + h), 18, fill=color + (255,), outline=(255, 255, 255, 255), width=6)
    d.polygon([(x0 + 20, 30), (x0 + 90, 30), (x0 + 40, 120), (x0 + 20, 120)], fill=(255, 255, 255, 70))
    S["ctx"].plate(d, (cw - tw - 40) / 2, h + 30, tw + 40, 60, S["ctx"].cores["noite"] + (235,))
    d.text((cw / 2, h + 60), label, font=font, fill=(255, 255, 255, 255), anchor="mm")
    return np.array(P.shadowed(im))


def _scorebug():
    """LUAN MARTINS 2 × 0 RANKED as a broadcast scorebug in the channel's look."""
    ctx = S["ctx"]
    big, small = ctx.grotesk(84), ctx.grotesk(46)
    left, mid, right = "LUAN MARTINS", "2 × 0", "RANKED"
    wl, wm, wr = P.text_w(small, left), P.text_w(big, mid), P.text_w(small, right)
    w = wl + wm + wr + 2 * 40 + 2 * 60
    h = 130
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (240,))
    x = 40
    d.text((x, h / 2), left, font=small, fill=ctx.cores["branco"] + (255,), anchor="lm")
    x += wl + 30
    d.rectangle((x, 12, x + wm + 60, h - 12), fill=ctx.cores["klein"] + (255,))
    d.text((x + 30, h / 2), mid, font=big, fill=(255, 255, 255, 255), anchor="lm")
    x += wm + 60 + 30
    d.text((x, h / 2), right, font=small, fill=ctx.cores["klein_claro"] + (255,), anchor="lm")
    return np.array(P.shadowed(im))


def _badge(text, color):
    ctx = S["ctx"]
    font = ctx.grotesk(70)
    tw = P.text_w(font, text)
    im, d = P.pil_rgba(tw + 80, 120)
    ctx.plate(d, 0, 0, tw + 80, 120, color + (255,))
    d.text((40, 60), text, font=font, fill=ctx.cores["noite"] + (255,), anchor="lm")
    return np.array(P.shadowed(im))


def _vignette(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    return np.clip((d - 0.55) / 0.6, 0, 1) ** 1.5


def setup(ctx):
    C.setup(ctx)
    st = ctx.clock.starts
    t = S["t"] = {
        "save": _o(SAVE, EMPATE), "demo": _o(DEMO, EMPATE), "bump": _o(BUMP, EMPATE), "gol_a": _o(GOL_A, EMPATE),
        "sujo1": _o(SUJO1, EMPATE), "sujo2": _o(SUJO2, EMPATE), "replay_a": _o(REPLAY_A, EMPATE),
        "explodi": _o(EXPLODI, EMPATE), "bampei": _o(BAMPEI, EMPATE),
        "b0": st[PRORROGACAO], "gol_b": _o(GOL_B, PRORROGACAO), "nervoso": _o(NERVOSO, PRORROGACAO),
        "tremida": _o(TREMIDA, PRORROGACAO), "tremida_fim": _o(TREMIDA_FIM, PRORROGACAO),
        "replay_b": _o(REPLAY_B, PRORROGACAO), "errei": _o(ERREI, PRORROGACAO), "mas": _o(MAS, PRORROGACAO),
        "flip": _o(FLIP, PRORROGACAO), "rep_b_fim": _o(REPLAY_B_FIM, PRORROGACAO), "vitoria": _o(VITORIA, PRORROGACAO),
        "c0": st[PARTIDA2], "dois": _o(DOIS_A_ZERO, PARTIDA2), "gol_c": _o(GOL_C, PARTIDA2),
        "fakes": [_o(x, PARTIDA2) for x in FAKES], "deus": _o(MEU_DEUS, PARTIDA2),
        "replay_c": _o(REPLAY_C, PARTIDA2), "se_tirasse": _o(SE_TIRASSE, PARTIDA2), "caiu": _o(CAIU, PARTIDA2),
        "congela_fim": _o(CONGELA_FIM, PARTIDA2), "beleza": _o(BELEZA, PARTIDA2),
        "d0": st[DESISTENCIA], "jogaco0": _o(JOGACO0, DESISTENCIA), "jogaco": _o(JOGACO, DESISTENCIA),
        "fim": ctx.clock.length,
    }
    t["a_fim"] = st[PRORROGACAO]
    t["b_fim"] = st[PARTIDA2]
    t["c_fim"] = st[DESISTENCIA]
    fps = ctx.FPS
    S["rep_a"] = C.Reader(C.game_clip("replay-a", MAPA_A, int(round((t["a_fim"] - t["replay_a"]) * fps)) + 4, CROP_A))
    S["rep_b"] = C.Reader(C.game_clip("replay-b", MAPA_B, int(round((t["rep_b_fim"] - t["replay_b"]) * fps)) + 4, CROP_B))
    S["rep_c"] = C.Reader(C.game_clip("replay-c", MAPA_C, int(round((t["c_fim"] - t["replay_c"]) * fps)) + 4, CROP_C))
    S["empatou"] = P.stamp_sprite(["EMPATOU!", "3 × 3"], color=OURO, size=120, angle=-6)
    S["amarelo"] = _card(AMARELO, "JOGANDO SUJO")
    S["vermelho"] = _card(VERMELHO, "JOGANDO SUJO")
    S["explodi"] = P.stamp_sprite(["EXPLODI UM"], color=VERMELHO, size=104, angle=-7)
    S["bampei"] = P.stamp_sprite(["BAMPEI O OUTRO"], color=OURO, size=96, angle=5)
    S["prorrogacao"] = P.label_plate("PRORROGAÇÃO · 3 × 3", size=60, fill=VERMELHO, ink=(255, 255, 255))
    S["ouro"] = P.stamp_sprite(["GOL DE OURO", "4 × 3"], color=OURO, size=120, angle=-6)
    S["errei"] = P.stamp_sprite(["ERREI O PULO"], color=VERMELHO, size=96, angle=-6)
    S["acertei"] = P.stamp_sprite(["ACERTEI COM O FLIP"], color=OURO, size=84, angle=4)
    S["vitoria"] = P.label_plate("VITÓRIA · 4 × 3|NA PRORROGAÇÃO", size=72, fill=OURO, ink=ctx.cores["noite"])
    S["partida2"] = P.label_plate("PARTIDA SEGUINTE", size=56)
    S["placar"] = _scorebug()
    S["fake"] = _badge("FAKE!", OURO)
    S["chat"] = C.chat_card("lufe_0407", "se tirasse o carro ele caia no fake", width=900)
    S["caiu"] = P.stamp_sprite(["CAIU NO FAKE"], color=VERMELHO, size=104, angle=-6)
    S["desistiram"] = P.stamp_sprite(["ELES DESISTIRAM"], color=VERMELHO, size=96, angle=-5)
    S["final"] = P.label_plate("2 PARTIDAS · 2 VITÓRIAS", size=70, fill=OURO, ink=ctx.cores["noite"])
    S["vig"] = _vignette(ctx.W, ctx.CAM_H)
    rng = np.random.default_rng(1208)
    g0 = ctx.CAM_H
    S["conf_a"] = P.confetti_plan(rng, 150, t["gol_a"], 100, 980, g0 + 1080, burst=True,
                                  cores=[LARANJA, (255, 190, 80), (255, 255, 255)])
    S["conf_b"] = (P.confetti_plan(rng, 180, t["gol_b"], 80, 1000, ctx.H + 20, burst=True,
                                   cores=[OURO, (255, 236, 150), (255, 255, 255), LARANJA])
                   + P.confetti_plan(rng, 160, t["vitoria"], 0, ctx.W, -10, cores=[OURO, LARANJA, (255, 255, 255)]))
    S["conf_c"] = P.confetti_plan(rng, 150, t["gol_c"], 100, 980, ctx.H + 20, burst=True,
                                  cores=[AZUL, (120, 180, 255), (255, 255, 255)])
    S["conf_d"] = (P.confetti_plan(rng, 200, t["jogaco"], 60, 1020, ctx.H + 20, burst=True,
                                   cores=[OURO, (255, 236, 150), (255, 255, 255), AZUL])
                   + P.confetti_plan(rng, 160, t["jogaco"] + 0.3, 0, ctx.W, -10, cores=[OURO, AZUL, (255, 255, 255)]))


# ---------------------------------------------------------------------------------------------------- per frame


def _env(o, a, b, fade_in=0.15, fade_out=0.2):
    if o < a or o > b:
        return 0.0
    return min(1.0, (o - a) / max(fade_in, 1e-3), (b - o) / max(fade_out, 1e-3))


def _zoom_c(o):
    """The fake's freeze: in to ZOOM_C's z as it stops, held, back out as it lets go."""
    t = S["t"]
    zmax = ZOOM_C[2]
    a, b = t["caiu"] - 0.05, t["congela_fim"]
    if o < a or o > b + 0.35:
        return 1.0
    k = min(1.0, (o - a) / 0.2) if o <= b else 1 - (o - b) / 0.35
    return 1 + (zmax - 1) * P.ease_out(max(0.0, min(1.0, k)))


def _replay(f, o, ctx, key, t0, t1, mapa):
    if not t0 <= o < t1:
        return False
    sq = S[key].frame(int(round((o - t0) * ctx.FPS)))
    z = _zoom_c(o) if key == "rep_c" else 1.0
    if z > 1.001:
        cx, cy, _ = ZOOM_C
        half = 540 / z
        x0 = min(max(cx - half, 0), 1080 - 2 * half)
        y0 = min(max(cy - half, 0), 1080 - 2 * half)
        sq = cv2.resize(np.ascontiguousarray(sq[int(y0):int(y0 + 2 * half), int(x0):int(x0 + 2 * half)]), (1080, 1080),
                        interpolation=cv2.INTER_LINEAR)
    f[ctx.CAM_H:ctx.CAM_H + 1080] = sq
    u = o - t0
    # slowed wherever the map runs slower than the game
    lento = True
    for (u0, j0), (u1, j1) in zip(mapa, mapa[1:]):
        if u0 <= u < u1:
            lento = (j1 - j0) / max(u1 - u0, 1e-3) < 0.9
    C.replay_chrome(f, ctx.CAM_H, o, t0, "REPLAY", lento=lento)
    return True


def antes(f, o, ctx):
    t = S["t"]
    _replay(f, o, ctx, "rep_a", t["replay_a"], t["a_fim"], MAPA_A)
    _replay(f, o, ctx, "rep_b", t["replay_b"], t["rep_b_fim"], MAPA_B)
    _replay(f, o, ctx, "rep_c", t["replay_c"], t["c_fim"], MAPA_C)
    # the replays' own moments: the demo's blast, the bump, the overtime goal, the fake's freeze
    for at, a in ((t["explodi"], 0.65), (t["bampei"], 0.35), (t["replay_b"] + 7.3, 0.6), (t["caiu"] - 0.05, 0.6)):
        x = o - at
        if 0 <= x < 0.35:
            P.flash(f[ctx.CAM_H:], a * math.exp(-x / 0.1))
    # "fiquei nervoso": a red pulse round his camera with the heartbeat, until the replay starts
    e = _env(o, t["nervoso"] - 0.05, t["replay_b"], 0.15, 0.3)
    if e > 0:
        x = o - t["nervoso"]
        beat = max(0.0, math.cos(2 * math.pi * x * 1.6)) ** 6
        k = e * (0.3 + 0.5 * beat)
        cam = f[:ctx.CAM_H]
        v = S["vig"][..., None]
        cam[:] = (cam.astype(np.float32) * (1 - k * v * 0.6) + np.array([190, 20, 30], np.float32) * k * v * 0.6
                  ).clip(0, 255).astype(np.uint8)
    # "dei até uma tremida": his camera shaking
    if t["tremida"] <= o < t["tremida_fim"]:
        x = o - t["tremida"]
        amp = 14 * min(1.0, x / 0.1) * min(1.0, (t["tremida_fim"] - o) / 0.2)
        dx = int(amp * math.sin(x * 83))
        dy = int(amp * 0.6 * math.sin(x * 61 + 1))
        cam = f[:ctx.CAM_H].copy()
        f[:ctx.CAM_H] = np.roll(np.roll(cam, dx, axis=1), dy, axis=0)
    return f


def depois(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    W = ctx.W
    # --- the tie
    P.draw_confetti(f, o, S["conf_a"], y_min=0, y_max=ctx.H)
    if t["gol_a"] + 0.15 <= o < t["sujo1"] - 0.05:
        P.stamp_in(f, S["empatou"], W / 2, g0 + 300, o, t["gol_a"] + 0.15)
    for key, at, end, ang in (("amarelo", t["sujo1"], t["sujo2"], -8), ("vermelho", t["sujo2"], t["replay_a"], 6)):
        a = _env(o, at - 0.05, end, 0.08, 0.15)
        if a > 0:
            x = o - at
            rise = P.ease_out(min(1.0, x / 0.18))
            P.blit(f, S[key], W - 30 - S[key].shape[1] / 2, ctx.CAM_H - 40 - 320 * rise, 0.9 + 0.1 * P.back(x / 0.2), a,
                   angle=ang + 3 * math.sin(x * 4))
    if t["explodi"] <= o < t["a_fim"]:
        P.stamp_in(f, S["explodi"], W / 2 - 60, g0 + 260, o, t["explodi"])
    if t["bampei"] <= o < t["a_fim"]:
        P.stamp_in(f, S["bampei"], W / 2 + 40, g0 + 470, o, t["bampei"])
    # --- overtime
    a = _env(o, t["b0"] + 0.1, t["b0"] + 2.6, 0.15, 0.25)
    if a > 0:
        x = o - t["b0"] - 0.1
        P.blit(f, S["prorrogacao"], W / 2, g0 + 120 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2), a)
    P.draw_confetti(f, o, S["conf_b"], y_min=0, y_max=ctx.H)
    if t["gol_b"] + 0.2 <= o < t["nervoso"] + 0.6:
        P.stamp_in(f, S["ouro"], W / 2, g0 + 320, o, t["gol_b"] + 0.2)
    if t["errei"] <= o < t["mas"] + 0.15:
        P.stamp_in(f, S["errei"], W / 2, g0 + 260, o, t["errei"])
    if t["flip"] <= o < t["vitoria"] - 0.05:
        P.stamp_in(f, S["acertei"], W / 2, g0 + 820, o, t["flip"])
    a = _env(o, t["vitoria"], t["b_fim"], 0.12, 0.15)
    if a > 0:
        x = o - t["vitoria"]
        P.blit(f, S["vitoria"], W / 2, g0 + 230 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.08 * P.back(x / 0.2), a)
    # --- match 2
    a = _env(o, t["c0"] + 0.1, t["dois"] - 0.1, 0.15, 0.2)
    if a > 0:
        x = o - t["c0"] - 0.1
        P.blit(f, S["partida2"], W / 2, g0 + 120 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2), a)
    a = _env(o, t["dois"] - 0.05, t["fakes"][0] - 0.1, 0.1, 0.2)
    if a > 0:
        x = o - t["dois"] + 0.05
        P.blit(f, S["placar"], W / 2, g0 + 120 + 20 * (1 - P.ease_out(x / 0.25)), 0.85 + 0.08 * P.back(x / 0.2), a)
    for i, at in enumerate(t["fakes"]):
        a = _env(o, at, at + 0.9, 0.06, 0.2)
        if a > 0:
            x = o - at
            cx, cy = ((200, 300), (880, 520), (210, 600), (870, 250))[i]
            sc = (0.8 + 0.1 * i) * (0.9 + 0.1 * P.back(x / 0.18))
            P.blit(f, S["fake"], cx, cy, sc, a, angle=(-10, 9, -6, 12)[i])
    P.draw_confetti(f, o, S["conf_c"], y_min=0, y_max=ctx.H)
    a = _env(o, t["se_tirasse"] - 0.1, t["c_fim"], 0.1, 0.12)
    if a > 0:
        x = o - t["se_tirasse"] + 0.1
        C.card_in(f, S["chat"], W / 2, ctx.CAM_H + 740, o, t["se_tirasse"] - 0.1, t["c_fim"] - 0.12)
    # beside the car that flew past (the zoomed freeze puts it at ~(690, 690) of the square), under it
    if t["caiu"] <= o < t["beleza"]:
        P.stamp_in(f, S["caiu"], W / 2 + 40, g0 + 930, o, t["caiu"])
    # --- they gave up
    if t["jogaco0"] <= o:
        P.stamp_in(f, S["desistiram"], W / 2, g0 + 200, o, t["jogaco0"], size=0.9)
    P.draw_confetti(f, o, S["conf_d"], y_min=0, y_max=ctx.H)
    a = _env(o, t["jogaco"], t["fim"] + 1, 0.12, 0.2)
    if a > 0:
        x = o - t["jogaco"]
        P.blit(f, S["final"], W / 2, g0 + 820 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2), a)
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def _whistle(d=0.7, trill=True):
    """A referee's whistle: a pea whistle's ~3 kHz tone, trilled by the pea, breathy."""
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    f0 = 3100 + 60 * np.sin(2 * np.pi * 5 * t)
    am = (0.65 + 0.35 * np.sin(2 * np.pi * 34 * t)) if trill else 1.0
    x = np.sin(2 * np.pi * np.cumsum(f0) / sr) + 0.25 * np.sin(2 * np.pi * np.cumsum(2 * f0) / sr)
    rng = np.random.default_rng(12)
    breath = P.band(rng.standard_normal(len(t)).astype(np.float32), 2500, 7000) * 0.25
    e = np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.06)
    return P.peak1(((x * am + breath) * e).astype(np.float32))


def _heart(d):
    sr = C.SR
    out = np.zeros(int(d * sr), np.float32)
    t = np.arange(int(0.25 * sr)) / sr

    def beat(f0, g):
        return g * np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-t / 0.03))) / sr) * C.env(t, 0.004, 0.06)

    at = 0.0
    while at < d - 0.25:
        P.place_in(out, beat(58, 1.0).astype(np.float32), at)
        P.place_in(out, beat(50, 0.7).astype(np.float32), at + 0.2)
        at += 1 / 1.6
    return P.peak1(np.tanh(2.2 * out))


def sons(ctx):
    t = S["t"]
    out = [(0.0, "impact-boom", -12)]
    # the tie
    out += [(t["demo"], "impact-boom", -12), (t["bump"], "hit", -12),
            (t["gol_a"] - 0.03, P.crowd(2.6), -10), (t["gol_a"] + 0.15, "pop", -12), (t["gol_a"], P.pops(8), -14),
            (t["sujo1"], _whistle(0.45, trill=False), -14), (t["sujo2"], _whistle(0.9), -13),
            (t["replay_a"], C.slow_down(), -13), (t["explodi"], "impact-boom", -9), (t["explodi"] + 0.05, "pop", -14),
            (t["bampei"], "hit", -10), (t["bampei"] + 0.05, "pop", -14)]
    # overtime
    out += [(t["b0"] + 0.1, P.whoosh(0.4), -15), (t["b0"] + 0.15, _whistle(0.35, trill=False), -16),
            (t["gol_b"] - 0.03, P.crowd(3.0, seed=9), -7), (t["gol_b"], "impact-boom", -8), (t["gol_b"], P.pops(10), -12),
            (t["gol_b"] + 0.2, "pop", -12),
            (t["nervoso"], _heart(t["replay_b"] - t["nervoso"]), -9),
            (t["replay_b"], C.slow_down(), -13), (t["errei"], P.buzzer(), -15), (t["flip"], P.ding(1568.0), -14),
            (t["flip"] + 0.05, "pop", -14), (t["replay_b"] + 7.3, "impact-boom", -11),
            (t["vitoria"] - 0.03, P.fanfare(), -9), (t["vitoria"], P.pops(10), -13)]
    # match 2
    out += [(t["c0"] + 0.1, P.whoosh(0.4), -15), (t["dois"] - 0.03, P.ding(1318.5), -14), (t["dois"], "pop", -15)]
    out += [(x, P.whoosh(0.3), -15) for x in t["fakes"]]
    out += [(t["gol_c"] - 0.03, P.crowd(2.8, seed=11), -8), (t["gol_c"], "impact-boom", -9),
            (t["gol_c"], P.pops(8), -13), (t["deus"], "hit", -14),
            (t["replay_c"], C.slow_down(), -13), (t["se_tirasse"] - 0.1, P.ping(), -12),
            (t["caiu"], "impact-boom", -10), (t["caiu"] + 0.05, "pop", -13)]
    # they gave up
    out += [(t["jogaco0"], C.gavel(), -13), (t["jogaco"] - 0.03, P.fanfare(), -8), (t["jogaco"], P.pops(10), -13),
            (t["jogaco"] + 0.2, C.applause(t["fim"] - t["jogaco"] + 0.3), -13)]
    return out
