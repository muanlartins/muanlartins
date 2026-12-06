"""O chute que eu treinei (2026-12-04, remade after Luan's review on 12-05: "um hookzinho melhor", no rings on moving
things, the warm-up's training shot): the shot he trained at the start of the live coming out the same in ranked.

1. The hook (no talk, the game's own sound): the whole frame split, NO TREINO on top (the warm-up's training pack,
   Jogo.mp4 ~8.6–12.0 s) and NA RANQUEADA below (match 6), the two lined up on the touch so both cars flip into
   the ball at the same instant and both balls hit the net together; "EU TREINEI ESSE CHUTE…" on the seam, then
   "…E ELE SAIU NA RANQUEADA!" slammed on as they score.
2. His reaction live: "olha que chute! … esse chute foi como a gente praticou" (O TREINO FUNCIONOU).
3. The game's replay, slowed (no label on "eu ajeitei o carro": the caption says it), and on "dei o flip" the two touches
   frozen one over the other, each crop centred on where car and ball meet (read off the frames: the training's at
   Jogo 10.05 s, ball (866, 672) and car (968, 772); ranked's at 2722.7 s, ball (927, 527) and car (950, 782)), then
   the replay again for the goal.
4. Match 13's long shot: "me diz que eu consegui um chutão" (CHUTÃO! 96 km/h, the game's own goal speed: 107 off his car), the replay
   through binoculars (a fixed lens shape over a crop that keeps the ball's whole path, nothing following it),
   "que beleza!" confetti and applause; then "onde o Duolingo se reproduz, lá no cantinho, onde ele dorme" (where
   the owl sleeps: the top corner, and Duolingo is an owl) over the replay frozen as the ball goes in, zoomed on that
   spot, an owl of our own drawing asleep there in the channel's nightcap, an owlet popping out on "reproduz",
   ONDE A CORUJA DORME on "dorme".
Every sound but the game's and his is synthesised.
"""
import importlib.util
import math
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw


def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_chute", "2026-12-03-comum.py")
P, S = C.P, C.S
C.JOGO = ("Lives", "2026-12-04", "13-05-11 Jogo.mp4")
JOGO = "Lives/2026-12-04/13-05-11 Jogo.mp4"

HOOK, CHUTE, REPLAY, CHUTAO = range(4)
OURO, LARANJA = (255, 201, 60), (255, 122, 26)
LIVE_JOGO = 270.87  # Jogo.mp4 second = Live second − this (checked by picture)
TREINO_SHIFT = 2722.70 - 10.05  # the ranked touch (Jogo 2722.70) ↔ the training touch (Jogo 10.05)

# live seconds
TOQUE, GOL6, PRATICOU = 2993.57, 2994.72, 2997.8
CARRO, FLIP, FLIP_FIM = 3003.58, 3005.03, 3007.55
SAIU, GOL13, BINOCULO, BIN_FIM, BELEZA = 7757.4, 7759.9, 7763.64, 7768.6, 7769.62
GOL_REPLAY, ONDE, DUOLINGO, REPRODUZ, CANTINHO, DORME, FIM = (7770.87, 7771.7, 7772.82, 7775.2, 7777.2, 7779.45,
                                                              7780.9)
# match 6's replay retimed (old version's map, checked by its frames): live s of stretch REPLAY → Jogo.mp4 s
REPLAY_MAPA = [(3001.1, 2730.4), (3003.7, 2732.4), (3005.4, 2733.4), (3006.6, 2733.8), (3009.2, 2735.0)]
REPLAY_CROP = (1000, 580, 1000)
# the frozen touches: Jogo second, crop centre (in 1920×1080), 960×480 around it
TOQUES = [(10.05, (915, 720), "NO TREINO"), (2722.70, (940, 655), "NA RANQUEADA")]
# the replay's ball going in (Jogo 7499.6): the ball at (940, 560) of the 1920×1080
CORUJA_JOGO, CORUJA_BOLA = 7499.6, (940, 560)


# ---------------------------------------------------------------------------------------------------- pictures


def _frame(second, w=1920, h=1080):
    ctx = S["ctx"]
    win = subprocess.run(["wslpath", "-w", str(ctx.VIDEOS / JOGO)], capture_output=True, text=True).stdout.strip()
    raw = subprocess.run(["ffmpeg.exe", "-v", "error", "-ss", f"{second:.3f}", "-i", win, "-frames:v", "1",
                          "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(h, w, 3).copy()


def _plate(text, size, fill, ink):
    return P.label_plate(text, size=size, fill=fill, ink=ink)


def _owl(h=260, awake=False):
    """An owl of our own: a round brown body, a pale face disc, eyes closed as arcs, tufts, a small orange beak,
    the channel's Klein nightcap with a Branco pompom."""
    w = int(h * 0.9)
    im = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(im)
    brown, dark, face, beak = (139, 94, 60, 255), (92, 60, 38, 255), (226, 204, 170, 255), (245, 150, 40, 255)
    cx = w / 2
    top = h * 0.22
    d.ellipse((cx - w * 0.42, top, cx + w * 0.42, h * 0.98), fill=brown, outline=dark, width=4)
    for s in (-1, 1):  # tufts
        d.polygon([(cx + s * w * 0.18, top + h * 0.08), (cx + s * w * 0.40, top - h * 0.08),
                   (cx + s * w * 0.36, top + h * 0.16)], fill=brown, outline=dark)
    for s in (-1, 1):  # face discs and eyes
        ex = cx + s * w * 0.17
        ey = top + h * 0.24
        d.ellipse((ex - w * 0.17, ey - h * 0.13, ex + w * 0.17, ey + h * 0.13), fill=face)
        if awake:
            d.ellipse((ex - w * 0.08, ey - h * 0.07, ex + w * 0.08, ey + h * 0.07), fill=(255, 214, 60, 255))
            d.ellipse((ex - w * 0.035, ey - h * 0.035, ex + w * 0.035, ey + h * 0.035), fill=(20, 20, 24, 255))
        else:
            d.arc((ex - w * 0.09, ey - h * 0.05, ex + w * 0.09, ey + h * 0.06), 20, 160, fill=dark, width=5)
    d.polygon([(cx - w * 0.05, top + h * 0.32), (cx + w * 0.05, top + h * 0.32), (cx, top + h * 0.42)], fill=beak)
    d.ellipse((cx - w * 0.22, h * 0.6, cx + w * 0.22, h * 0.92), fill=face)  # belly
    for s in (-1, 1):  # wings
        d.chord((cx + s * w * 0.42 - w * 0.14, h * 0.45, cx + s * w * 0.42 + w * 0.14, h * 0.9),
                90 if s > 0 else -90, 270 if s > 0 else 90, fill=dark)
    # the nightcap, flopping to the right
    k = (0, 47, 167, 255)
    d.polygon([(cx - w * 0.3, top + h * 0.02), (cx + w * 0.3, top + h * 0.02), (cx + w * 0.46, top - h * 0.2)], fill=k)
    d.rectangle((cx - w * 0.32, top - h * 0.0, cx + w * 0.32, top + h * 0.06), fill=(244, 245, 247, 255))
    d.ellipse((cx + w * 0.40, top - h * 0.27, cx + w * 0.52, top - h * 0.15), fill=(244, 245, 247, 255))
    return np.array(P.shadowed(im))


def _zzz():
    ctx = S["ctx"]
    im, d = P.pil_rgba(220, 200)
    for i, (x, y, s) in enumerate(((30, 150, 50), (90, 95, 64), (150, 40, 80))):
        d.text((x, y), "Z", font=ctx.grotesk(s), fill=(244, 245, 247, 255), anchor="mm", stroke_width=4,
               stroke_fill=(0, 22, 84, 255))
    return np.array(im)


def _hook_clip(nome, shift, n, o0):
    """The hook's half: n frames of Jogo.mp4 in real time, from the hook's live start (minus `shift`)."""
    a = C.S["ctx"].clock.spans[HOOK][0] - LIVE_JOGO - shift
    return C.Reader(C.game_clip(nome, [(0.0, a), (n / C.FPS, a + n / C.FPS)], n, (960, 540, 1080)))


def setup(ctx):
    C.setup(ctx)
    T = C.T
    fps = ctx.FPS
    # 1. the hook's two halves
    o0, o1 = ctx.clock.starts[HOOK], ctx.clock.starts[HOOK + 1]
    n = int(round((o1 - o0) * fps)) + 2
    S["hook"] = (o0, o1, _hook_clip("hook-treino", TREINO_SHIFT, n, o0), _hook_clip("hook-ranked", 0.0, n, o0))
    t = {"toque": T(TOQUE, HOOK), "gol_hook": T(GOL6, HOOK), "gol6": T(GOL6, CHUTE), "praticou": T(PRATICOU, CHUTE),
         "carro": T(CARRO, REPLAY), "flip": T(FLIP, REPLAY), "flip_fim": T(FLIP_FIM, REPLAY),
         "saiu": T(SAIU, CHUTAO), "gol13": T(GOL13, CHUTAO), "bin": T(BINOCULO, CHUTAO), "bin_fim": T(BIN_FIM, CHUTAO),
         "beleza": T(BELEZA, CHUTAO), "gol_replay": T(GOL_REPLAY, CHUTAO), "onde": T(ONDE, CHUTAO),
         "duolingo": T(DUOLINGO, CHUTAO), "reproduz": T(REPRODUZ, CHUTAO), "cantinho": T(CANTINHO, CHUTAO),
         "dorme": T(DORME, CHUTAO), "fim": ctx.clock.length}
    S["t"] = t
    S["seam1"] = _plate("EU TREINEI ESSE CHUTE…", 64, ctx.cores["noite"], ctx.cores["branco"])
    S["seam2"] = _plate("…E ELE SAIU NA RANQUEADA!", 64, OURO, ctx.cores["noite"])
    S["lab_treino"] = _plate("NO TREINO", 56, ctx.cores["klein"], (255, 255, 255))
    S["lab_ranked"] = _plate("NA RANQUEADA", 56, LARANJA, ctx.cores["noite"])
    # 2.
    S["treino"] = _plate("O TREINO FUNCIONOU", 74, OURO, ctx.cores["noite"])
    # 3. the replay, and the two touches frozen
    r0, r1 = ctx.clock.starts[REPLAY], ctx.clock.starts[REPLAY + 1]
    nr = int(round((r1 - r0) * fps))
    mapa = [(max(0.0, T(a, REPLAY) - r0), j) for a, j in REPLAY_MAPA]
    S["replay"] = (r0, r1, C.Reader(C.game_clip("chute-replay", mapa, nr, REPLAY_CROP)))
    S["ajeitei"] = _plate("AJEITEI O CARRO…", 64, ctx.cores["noite"], ctx.cores["branco"])
    toques = []
    for jogo, (cx, cy), _ in TOQUES:
        f = _frame(jogo)
        crop = f[cy - 240:cy + 240, cx - 480:cx + 480]
        toques.append(cv2.resize(crop, (ctx.W, 540), interpolation=cv2.INTER_CUBIC))
    S["toques"] = toques
    S["toque_labs"] = [_plate("NO TREINO", 48, ctx.cores["klein"], (255, 255, 255)),
                       _plate("NA RANQUEADA", 48, LARANJA, ctx.cores["noite"])]
    S["mesmo"] = P.stamp_sprite(["MESMO", "FLIP"], color=OURO, size=64, angle=-7)
    # 4. the long shot
    S["chutao"] = P.stamp_sprite(["CHUTÃO!", "96 km/h"], color=OURO, size=140, angle=-6)
    b0, b1 = t["bin"], t["bin_fim"]
    nb = int(round((b1 - b0) * fps)) + 2
    jb = BINOCULO - LIVE_JOGO
    S["bin_clip"] = C.Reader(C.game_clip("binoculo", [(0.0, jb), (nb / fps, jb + nb / fps)], nb, (1135, 540, 1080)))
    yy, xx = np.mgrid[0:1080, 0:ctx.W].astype(np.float32)
    dist = np.minimum(np.hypot(xx - 330, yy - 540), np.hypot(xx - 750, yy - 540))
    S["bin_mask"] = np.clip((430 - dist) / 26, 0, 1)[..., None]
    # the ball going in, frozen, as a square around it (the ball at the square's (540, 560))
    f = _frame(CORUJA_JOGO)
    bx = CORUJA_BOLA[0]
    S["coruja_sq"] = f[:, bx - 540:bx + 540].copy()
    S["owl"] = _owl(300)
    S["owlet"] = _owl(150, awake=True)
    S["zzz"] = _zzz()
    S["coruja_plate"] = _plate("ONDE A CORUJA DORME", 70, OURO, ctx.cores["noite"])
    rng = np.random.default_rng(12)
    S["conf_hook"] = P.confetti_plan(rng, 160, t["gol_hook"], 60, 1020, ctx.H + 20, burst=True)
    S["conf_gol13"] = P.confetti_plan(rng, 120, t["gol13"], 140, 940, ctx.H + 20, burst=True)
    S["conf_beleza"] = P.confetti_plan(rng, 170, t["beleza"], 0, ctx.W, -20)


# ---------------------------------------------------------------------------------------------------- per frame


def _env(o, a, b, fade_in=0.15, fade_out=0.2):
    if not a <= o < b:
        return 0.0
    return min(1.0, (o - a) / fade_in) * min(1.0, (b - o) / fade_out)


def antes(f, o, ctx):
    t = S["t"]
    sq0 = ctx.CAM_H
    # 1. the hook: training on top, ranked below, the whole frame
    h0, h1, rt, rr = S["hook"]
    if h0 <= o < h1:
        k = int(round((o - h0) * ctx.FPS))
        top = rt.frame(k)[60:1020].copy()
        bot = rr.frame(k)[60:1020].copy()
        x = o - t["toque"]
        if -0.04 <= x < 0.35:  # the touch: a white pop and a small kick on both
            z = 1 + 0.06 * math.exp(-max(0.0, x) / 0.12)
            top = P.warp(top, z, 540, 480)
            bot = P.warp(bot, z, 540, 480)
            P.flash(top, 0.45 * math.exp(-max(0.0, x) / 0.09))
            P.flash(bot, 0.45 * math.exp(-max(0.0, x) / 0.09))
        f[:960] = top
        f[960:] = bot
        f[954:966] = np.array(ctx.cores["branco"], np.uint8)
    # 3. the replay, and the two touches frozen on "dei o flip"
    r0, r1, reader = S["replay"]
    if r0 <= o < r1:
        if t["flip"] <= o < t["flip_fim"]:
            x = o - t["flip"]
            for i, (pic, y) in enumerate(zip(S["toques"], (sq0, sq0 + 540))):
                z = 1 + 0.05 * min(1.0, x / (t["flip_fim"] - t["flip"]))
                panel = P.warp(pic, z, ctx.W / 2, 270).copy()  # the crop's centre is the touch: the push stays on it
                d = x - 0.12 * i  # the second comes a beat later
                if d < 0:
                    panel = reader.frame(int(round((o - r0) * ctx.FPS)))[i * 540:(i + 1) * 540]
                elif d < 0.15:
                    P.flash(panel, 0.6 * (1 - d / 0.15))
                f[y:y + 540] = panel
            f[sq0 + 534:sq0 + 546] = np.array(ctx.cores["branco"], np.uint8)
        else:
            f[sq0:sq0 + 1080] = reader.frame(int(round((o - r0) * ctx.FPS)))
            C.replay_chrome(f, sq0, o, r0, "REPLAY")
    # 4. binoculars over the long shot's replay
    if t["bin"] <= o < t["bin_fim"]:
        x = o - t["bin"]
        k = min(1.0, x / 0.25) * min(1.0, (t["bin_fim"] - o) / 0.25)
        seen = S["bin_clip"].frame(int(round(x * ctx.FPS))).astype(np.float32) * np.array([0.92, 1.0, 0.95])
        inside = seen * S["bin_mask"]
        game = f[sq0:sq0 + 1080]
        game[:] = (game.astype(np.float32) * (1 - k) + inside * k).clip(0, 255).astype(np.uint8)
    # the ball going in, frozen, zoomed on it
    if o >= t["onde"]:
        x = o - t["onde"]
        z1 = 1.25 if o < t["cantinho"] else 1.25 + 0.35 * P.ease_out(min(1.0, (o - t["cantinho"]) / 0.4))
        z = 1 + (z1 - 1) * P.ease_out(min(1.0, x / 0.35)) if o < t["cantinho"] else z1
        # zoom about the ball: it stays where it is, the square closes in round it
        sq = P.warp(S["coruja_sq"], z, 540, 560).copy()
        if x < 0.12:
            P.flash(sq, 0.6 * (1 - x / 0.12))
        f[sq0:sq0 + 1080] = sq
    return f


def depois(f, o, ctx):
    t = S["t"]
    sq0 = ctx.CAM_H
    # 1. the hook's words
    h0, h1 = S["hook"][:2]
    if h0 <= o < h1:
        x = o - h0
        a = min(1.0, x / 0.12)
        P.blit(f, S["lab_treino"], 110 + S["lab_treino"].shape[1] / 2, 330, 1.0, a)
        P.blit(f, S["lab_ranked"], 110 + S["lab_ranked"].shape[1] / 2, 960 + 110, 1.0, a)
        if o < t["gol_hook"]:
            P.blit(f, S["seam1"], ctx.W / 2, 960, 0.92 + 0.08 * P.back(min(1.0, x / 0.2)), a)
        else:
            y = o - t["gol_hook"]
            P.blit(f, S["seam2"], ctx.W / 2, 960, 1.25 - 0.25 * P.ease_out(min(1.0, y / 0.18)),
                   min(1.0, y / 0.06 + 0.3))
        P.draw_confetti(f, o, S["conf_hook"], y_min=0, y_max=ctx.H)
    # 2.
    if t["praticou"] <= o < S["replay"][0]:
        x = o - t["praticou"]
        P.blit(f, S["treino"], ctx.W / 2, sq0 + 560 - 30 * (1 - P.ease_out(x / 0.25)), 0.9 + 0.1 * P.back(x / 0.2),
               min(1.0, x / 0.12))
    # 3.
    if t["flip"] <= o < t["flip_fim"]:
        for i, (lab, y) in enumerate(zip(S["toque_labs"], (sq0 + 110, sq0 + 540 + 70))):
            a = min(1.0, max(0.0, o - t["flip"] - 0.12 * i) / 0.1)
            P.blit(f, lab, 110 + lab.shape[1] / 2, y, 1.0, a)
        if o >= t["flip"] + 0.45:
            P.stamp_in(f, S["mesmo"], 888 - S["mesmo"].shape[1] / 2, sq0 + 540, o, t["flip"] + 0.45)
    # 4.
    P.draw_confetti(f, o, S["conf_gol13"], y_min=0, y_max=ctx.H)
    P.draw_confetti(f, o, S["conf_beleza"], y_min=0, y_max=ctx.H)
    if t["gol13"] + 0.2 <= o < t["bin"]:
        P.stamp_in(f, S["chutao"], ctx.W / 2, sq0 + 520, o, t["gol13"] + 0.2)
    if o >= t["duolingo"]:  # the owl asleep by the ball, breathing; the owlet pops out on "reproduz"
        x = o - t["duolingo"]
        z = 1.25 if o < t["cantinho"] else 1.25 + 0.35 * P.ease_out(min(1.0, (o - t["cantinho"]) / 0.4))
        # the owl sits just left of and above the ball, scaled with the zoom so it stays on the same spot
        ox, oy = 540 - 175 * z, sq0 + 560 - 60 * z
        sc = (0.9 + 0.1 * P.back(min(1.0, x / 0.3))) * (1 + 0.02 * math.sin(x * 2.4)) * z / 1.25
        P.blit(f, S["owl"], ox, oy, sc, min(1.0, x / 0.12))
        if o >= t["reproduz"]:
            y = o - t["reproduz"]
            P.blit(f, S["owlet"], ox + 150 * sc, oy + 90 * sc - 40 * P.back(min(1.0, y / 0.25)),
                   sc * P.back(min(1.0, y / 0.25)) + 0.01, min(1.0, y / 0.08))
        zz = (x * 0.8) % 1.0
        P.blit(f, S["zzz"], ox + 110 * sc, oy - 210 * sc - 40 * zz, 0.6 * sc, 0.9 * (1 - zz))
    if o >= t["dorme"]:
        x = o - t["dorme"]
        P.blit(f, S["coruja_plate"], ctx.W / 2, sq0 + 930 - 30 * (1 - P.ease_out(min(1.0, x / 0.25))),
               0.9 + 0.1 * P.back(min(1.0, x / 0.22)), min(1.0, x / 0.1))
    return f


# ---------------------------------------------------------------------------------------------------- sounds


def _hoot():
    """An owl's "hu-huu": two soft low notes with a breathy edge."""
    sr = C.SR
    out = np.zeros(int(1.1 * sr), np.float32)
    rng = np.random.default_rng(5)
    for at, d, f0 in ((0.0, 0.22, 420), (0.32, 0.5, 400)):
        t = np.arange(int(d * sr)) / sr
        f = f0 * (1 - 0.06 * t / d)
        tone = np.sin(2 * np.pi * np.cumsum(f) / sr) * np.sin(np.pi * t / d) ** 1.5
        breath = P.band(rng.standard_normal(len(t)).astype(np.float32), 300, 900) * 0.12 * np.sin(np.pi * t / d)
        P.place_in(out, (tone + breath).astype(np.float32), at)
    return P.peak1(out)


def _snore(d=2.4):
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    rng = np.random.default_rng(8)
    noise = P.band(rng.standard_normal(len(t)).astype(np.float32), 120, 600)
    env = np.maximum(0, np.sin(2 * np.pi * t / 1.2)) ** 2
    return P.peak1((noise * env).astype(np.float32))


def sons(ctx):
    t = S["t"]
    return [(t["toque"] - 0.2, P.whoosh(0.35), -10), (t["toque"], "hit", -12),
            (t["gol_hook"] - 0.03, P.crowd(2.0), -8), (t["gol_hook"], "impact-boom", -8), (t["gol_hook"], P.pops(6), -13),
            (t["gol6"] - 0.04, P.crowd(2.4), -9),
            (t["praticou"] + 0.05, P.ding(1318.5), -13),
            (S["replay"][0] - 0.25, C.slow_down(), -10),
            (t["flip"], "hit", -10), (t["flip"] + 0.12, "hit", -12), (t["flip"] + 0.45, C.gavel(), -12),
            (t["saiu"] - 0.05, P.whoosh(0.7), -10),
            (t["gol13"] - 0.04, P.crowd(3.0), -7), (t["gol13"], P.fanfare(), -9), (t["gol13"], P.pops(8), -12),
            (t["bin"] - 0.1, P.whoosh(0.35, up=False), -14),
            (t["beleza"], C.applause(2.0), -11), (t["beleza"], P.pops(5), -14),
            (t["onde"], P.whoosh(0.3), -13),
            (t["duolingo"] + 0.1, _hoot(), -12), (t["duolingo"] + 0.8, _snore(t["reproduz"] - t["duolingo"]), -24),
            (t["reproduz"], "pop", -10), (t["reproduz"] + 0.1, _hoot(), -16),
            (t["cantinho"], "zhhh", -16), (t["dorme"], P.ding(1046.5), -13), (t["dorme"] + 0.4, _snore(1.4), -22)]
