"""Sem defensor, não tem defesa (2026-12-04, match 9), redone after Luan's review of 12-05 ("sem hook, uma longa
jogada não relacionada, sem edição").

The story, in eleven stretches:
0. The hook: SEM DEFENSOR, NÃO TEM DEFESA? slammed in the first frame, then the claim with its proof under it: "Ele
   deu um chute, eu tirei os dois defensores. Não tem defesa, concorda?" over the game's own replay of the ball
   rolling into the empty net (it lands as he says it).
1. A VHS rewind: the game running backwards 30 s, the whole frame jittering, ◀◀ REBOBINANDO.
2–3. They had just conceded: "Será que o errado sou eu de não voltar pra defender?"
4. E AÍ… VOLTOU PRA DEFENDER? NÃO. FOI PRA DEMOLIÇÃO: he drives at their defender.
5. Freeze on the first hit (the defender up on his nose), zoomed onto it and moved up: -1 DEFENSOR, the counter's
   first car crossed out.
6–7. The second defender, frozen a frame before the explosion, then let go: both blow up, (E EU JUNTO).
8. The mate's goal into the empty net, the camera pushing onto the far goal.
9. The game washed white after the goal, dimmed under the loot gag (his Grinch filter steals things): a sack of
   DEFENSORES, both cars thrown in, ROUBEI OS DOIS DEFENSORES; "é o lema do canal": LEI Nº 1 DO CANAL, then the
   motto slammed in line by line.
10. "Não tem como ter… acabou, acabou… simples assim" over the empty net frozen: DEFENSORES: 0, a gavel and
   CASO ENCERRADO.

No tracking rings: every highlight is a freeze-frame zoomed about the exact spot measured on Jogo.mp4's frame, moved
into the visible band of the game's half. Every sound but the live's is synthesised.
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


C = _load("comum_1203_semdef", "2026-12-03-comum.py")
C.JOGO = ("Lives", "2026-12-04", "13-05-11 Jogo.mp4")
P, S = C.P, C.S

HOOK, REW, SETUP_A, SETUP_B, PLAY_A, FREEZE1, PLAY_B, FREEZE2, GOAL, LEMA_K, END = range(11)
JOGO_OFF = 270.867  # Jogo.mp4 second = live second - this (destaque.py's own sync, checked by picture)
SQ = 1080
VERMELHO = (214, 32, 40)

# frames frozen (live s) and the spot on the game's square (x, y) each zooms about
F1, F1_AT = 5292.55, (530, 640)   # their first defender up on his car's nose, sparks flying
F2, F2_AT = 5295.15, (430, 660)   # the second defender hitting his side, a frame before both blow up
GOAL_AT = (690, 516)              # the far goal's burst at 5297.65, from the respawn camera
NET, NET_AT = 5307.6, (560, 510)  # the replay: the ball inside the empty goal

# beats (live s)
CHUTE, TIREI, DOIS, NAO_TEM, CONCORDA = 5305.27, 5306.54, 5307.22, 5308.42, 5309.1
DEFENDER = 5281.93
GOL, LEMA, SEM, NAO_TEM2 = 5297.62, 5300.45, 5301.91, 5303.0
ACABOU, SIMPLES = 5311.91, 5313.54

F2_HOLD = 0.5  # the second freeze holds this long, then the explosion plays at its own speed
TOP = 300  # where a zoomed spot is moved to on the game's square: frame y 1140, above the Shorts' UI


# ------------------------------------------------------------------------------------------------- pictures


def _jogo_square(live_s):
    ctx = S["ctx"]
    src = ctx.VIDEOS.joinpath(*C.JOGO)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{live_s - JOGO_OFF:.3f}", "-i", str(src), "-frames:v",
                          "1", "-vf", "crop=1080:1080:420:0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(SQ, SQ, 3).copy()


def _rewind_frames(a, b, n):
    """n squares of Jogo.mp4 from live a down to live b (a > b), evenly spaced, cached in the reel's Partes."""
    ctx = S["ctx"]
    cache = ctx.partes / f"rebobina-{a:.2f}-{b:.2f}-{n}.npy"
    if cache.exists():
        return np.load(cache)
    src = ctx.VIDEOS.joinpath(*C.JOGO)
    span = a - b
    rate = (n - 1) / span
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{b - JOGO_OFF:.3f}", "-t", f"{span + 0.2:.3f}", "-i",
                          str(src), "-vf", f"fps={rate:.5f},crop=1080:1080:420:0,scale=540:540", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    frames = np.frombuffer(raw, np.uint8).reshape(-1, 540, 540, 3)[:n][::-1].copy()
    ctx.partes.mkdir(parents=True, exist_ok=True)
    np.save(cache, frames)
    return frames


def _car_icon(w=120, crossed=False):
    """A car seen from the side, in Branco, the counter's unit; crossed out in red when that defender is gone."""
    h = int(w * 0.56)
    im, d = P.pil_rgba(w, h)
    white = (244, 245, 247, 255)
    d.rounded_rectangle((4, h * 0.38, w - 4, h * 0.78), radius=int(h * 0.14), fill=white)
    d.polygon([(w * 0.24, h * 0.40), (w * 0.36, h * 0.12), (w * 0.70, h * 0.12), (w * 0.82, h * 0.40)], fill=white)
    for cx in (w * 0.26, w * 0.74):
        d.ellipse((cx - h * 0.17, h * 0.62, cx + h * 0.17, h * 0.96), fill=(20, 24, 40, 255))
        d.ellipse((cx - h * 0.07, h * 0.72, cx + h * 0.07, h * 0.86), fill=white)
    if crossed:
        r = VERMELHO + (255,)
        d.line((6, 4, w - 6, h - 4), fill=r, width=int(w * 0.09))
        d.line((6, h - 4, w - 6, 4), fill=r, width=int(w * 0.09))
    return np.array(im)


def _counter(left):
    """DEFENSORES DELES with two cars, `left` of them still standing, on a Noite plate cut at 45°."""
    ctx = S["ctx"]
    w, h = 420, 150
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (235,))
    d.text((26, 34), "DEFENSORES DELES", font=ctx.grotesk(34), fill=ctx.cores["klein_claro"] + (255,), anchor="lm")
    out = np.array(im)
    for i in range(2):
        car = _car_icon(120, crossed=i >= left)
        y0, x0 = 66, 30 + i * 150
        a = car[..., 3:4].astype(np.float32) / 255
        region = out[y0:y0 + car.shape[0], x0:x0 + car.shape[1]]
        region[..., :3] = (region[..., :3] * (1 - a) + car[..., :3] * a).astype(np.uint8)
        region[..., 3] = np.maximum(region[..., 3], car[..., 3])
    return np.array(P.shadowed(Image.fromarray(out)))


def _rew_text():
    """◀◀ REBOBINANDO, the VCR's on-screen display (the triangles drawn: the font has none)."""
    ctx = S["ctx"]
    font = ctx.grotesk(74)
    w = 130 + int(P.text_w(font, "REBOBINANDO")) + 20
    im, d = P.pil_rgba(w, 110)
    for x0 in (10, 62):
        tri = [(x0 + 52, 22), (x0 + 52, 88), (x0, 55)]
        d.polygon(tri, fill=(255, 255, 255, 255), outline=(0, 0, 0, 255), width=4)
    d.text((126, 58), "REBOBINANDO", font=font, fill=(255, 255, 255, 255), anchor="lm",
           stroke_width=4, stroke_fill=(0, 0, 0, 255))
    return np.array(im)


def _sack(w=360):
    """A burlap sack, its neck tied with rope, DEFENSORES stencilled on it (the thief's loot: original, generic)."""
    ctx = S["ctx"]
    h = int(w * 1.15)
    im, d = P.pil_rgba(w, h)
    body = (150, 108, 62, 255)
    dark = (104, 72, 38, 255)
    d.ellipse((w * 0.04, h * 0.30, w * 0.96, h * 0.99), fill=body, outline=dark, width=6)
    d.polygon([(w * 0.30, h * 0.36), (w * 0.38, h * 0.16), (w * 0.62, h * 0.16), (w * 0.70, h * 0.36)], fill=body)
    d.polygon([(w * 0.30, h * 0.16), (w * 0.22, h * 0.03), (w * 0.42, h * 0.10), (w * 0.50, h * 0.02),
               (w * 0.58, h * 0.10), (w * 0.78, h * 0.03), (w * 0.70, h * 0.16)], fill=body, outline=dark)
    d.rounded_rectangle((w * 0.33, h * 0.15, w * 0.67, h * 0.21), radius=6, fill=(214, 186, 120, 255),
                        outline=dark, width=3)
    rng = np.random.default_rng(3)
    for _ in range(140):  # the weave
        x, y = rng.uniform(w * 0.12, w * 0.88), rng.uniform(h * 0.40, h * 0.93)
        d.line((x, y, x + rng.uniform(6, 14), y + rng.uniform(-2, 2)), fill=dark, width=2)
    d.text((w / 2, h * 0.66), "DEFENSORES", font=ctx.grotesk(int(w * 0.13)), fill=(250, 244, 230, 255),
           anchor="mm", stroke_width=3, stroke_fill=dark)
    return np.array(im)


def setup(ctx):
    C.setup(ctx)
    T = C.T
    st = ctx.clock.starts
    S["t"] = {
        "chute": T(CHUTE, HOOK), "tirei": T(TIREI, HOOK), "dois": T(DOIS, HOOK), "nao_tem": T(NAO_TEM, HOOK),
        "concorda": T(CONCORDA, HOOK), "rew": st[REW], "setup": st[SETUP_A], "defender": T(DEFENDER, SETUP_B),
        "play": st[PLAY_A], "f1": st[FREEZE1], "play_b": st[PLAY_B], "f2": st[FREEZE2], "goal0": st[GOAL],
        "gol": T(GOL, GOAL), "sack": st[LEMA_K], "lema": T(LEMA, LEMA_K), "sem": T(SEM, LEMA_K),
        "nao_tem2": T(NAO_TEM2, LEMA_K),
        "end": st[END], "acabou": T(ACABOU, END), "simples": T(SIMPLES, END), "fim": ctx.clock.length,
    }
    S["frz1"] = _jogo_square(F1)
    n2 = round((ctx.clock.starts[FREEZE2 + 1] - ctx.clock.starts[FREEZE2]) * C.FPS) + 2
    j2 = F2 - JOGO_OFF
    S["boom"] = C.Reader(C.game_clip("semdef-boom", [(0, j2), (F2_HOLD, j2), (F2_HOLD + 1, j2 + 1)], n2,
                                     crop=(960, 540, SQ)))
    S["net"] = _jogo_square(NET)
    S["rew_frames"] = _rewind_frames(5309.9, 5279.0, 54)
    S["hook1"] = ctx.title_sprite(["SEM DEFENSOR,"], 112)
    S["hook2"] = P.label_plate("NÃO TEM DEFESA?", 84)
    S["sack"] = _sack(420)
    S["car_blue"] = _car_icon(150)
    S["car_counter"] = np.array(Image.fromarray(_car_icon(120, crossed=True)).resize((98, 55), Image.LANCZOS))
    S["roubei"] = P.label_plate("ROUBEI OS DOIS|DEFENSORES", 64)
    S["car_x"] = _car_icon(150, crossed=True)
    S["nao_tem"] = P.stamp_sprite(["NÃO TEM", "DEFESA"], size=120, angle=-6)
    S["rew_text"] = _rew_text()
    S["antes"] = P.label_plate("30 SEGUNDOS ANTES", 62, fill=ctx.cores["noite"], ink=(255, 255, 255))
    S["tomou"] = P.label_plate("TINHA ACABADO|DE TOMAR GOL", 58)
    S["voltou"] = P.label_plate("E AÍ…|VOLTOU PRA DEFENDER?", 60)
    S["nao"] = P.stamp_sprite(["NÃO."], size=170, angle=-9)
    S["demo"] = P.label_plate("FOI PRA DEMOLIÇÃO", 60, fill=VERMELHO, ink=(255, 255, 255))
    S["menos1"] = P.stamp_sprite(["-1 DEFENSOR"], size=110, angle=-7)
    S["menos2"] = P.stamp_sprite(["-1 DEFENSOR"], size=110, angle=6)
    S["junto"] = P.label_plate("(E EU JUNTO)", 56)
    S["counter"] = {n: _counter(n) for n in (2, 1, 0)}
    S["lei"] = P.label_plate("LEI Nº 1 DO CANAL", 62, fill=ctx.cores["noite"], ink=(255, 255, 255))
    S["motto1"] = ctx.title_sprite(["SEM DEFENSOR,"], 118)
    S["motto2"] = P.label_plate("NÃO TEM DEFESA", 96)
    S["zero"] = P.label_plate("DEFENSORES: 0", 70, fill=VERMELHO, ink=(255, 255, 255))
    S["caso"] = P.stamp_sprite(["CASO", "ENCERRADO"], size=120, angle=-7)
    rng = np.random.default_rng(1204)
    S["confete"] = P.confetti_plan(rng, 170, S["t"]["gol"], 140, 940, ctx.H + 40, burst=True)
    S["noise"] = np.random.default_rng(7).integers(-60, 60, (ctx.H // 4, ctx.W // 4), dtype=np.int16)


# ------------------------------------------------------------------------------------------------- per frame


def _env(o, a, b, fi=0.12, fo=0.15):
    if not a <= o < b:
        return 0.0
    return min(1.0, (o - a) / fi) * min(1.0, (b - o) / fo)


def _zoom_to(img, at, z, k):
    """img zoomed by z about the spot `at`, the spot moved a fraction k of the way to (540, TOP)."""
    cx, cy = at
    return P.warp(img, z, cx, cy, (540 - cx) * k, (TOP - cy) * k)


def _vhs(f, o, strength):
    """Tracking jitter, colour bleeding, scanlines and a rolling noise band over the whole frame."""
    h, w = f.shape[:2]
    rng = np.random.default_rng(int(o * 600))
    out = f.copy()
    for y0 in range(0, h, 24):  # rows shifted sideways in bands
        dx = int(rng.normal(0, 14 * strength))
        if dx:
            out[y0:y0 + 24] = np.roll(out[y0:y0 + 24], dx, axis=1)
    r = np.roll(out[..., 0], int(10 * strength), axis=1)
    b = np.roll(out[..., 2], -int(10 * strength), axis=1)
    out = np.stack([r, out[..., 1], b], -1)
    out[::3] = (out[::3].astype(np.float32) * 0.72).astype(np.uint8)
    band = int((o * 2400) % h)
    noise = cv2.resize(S["noise"], (w, h), interpolation=cv2.INTER_NEAREST)
    noise = np.roll(noise, int(o * 997) % h, axis=0)
    lo, hi = max(0, band - 70), min(h, band + 70)
    out[lo:hi] = np.clip(out[lo:hi].astype(np.int16) + noise[lo:hi, :, None] * 2, 0, 255).astype(np.uint8)
    f[:] = np.clip(out.astype(np.int16) + (noise[..., None] * 0.35 * strength).astype(np.int16), 0, 255
                   ).astype(np.uint8)


def _held(img, k):
    """A frozen frame with a little more contrast while it's held."""
    v = (img.astype(np.float32) - 128) * (1 + 0.15 * k) + 128
    return v.clip(0, 255).astype(np.uint8)


def antes(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    game = f[g0:g0 + SQ]
    # the hook: a slow push onto the empty goal while the ball rolls in
    if t["tirei"] - 0.3 <= o < t["rew"]:
        k = P.ease_out((o - t["tirei"] + 0.3) / 1.6)
        game[:] = P.warp(game.copy(), 1 + 0.22 * k, 560, 500)
    # the rewind: the game backwards, everything jittering
    if t["rew"] <= o < t["setup"]:
        x = (o - t["rew"]) / (t["setup"] - t["rew"])
        frames = S["rew_frames"]
        sq = frames[min(len(frames) - 1, int(x * len(frames)))]
        game[:] = cv2.resize(sq, (SQ, SQ), interpolation=cv2.INTER_LINEAR)
        _vhs(f, o, 1.0)
    # the first seconds after the rewind still jitter a little
    if t["setup"] <= o < t["setup"] + 0.25:
        _vhs(f, o, 1 - (o - t["setup"]) / 0.25)
    # the freezes: the hit held, zoomed onto it and moved up
    if t["f1"] <= o < t["play_b"]:
        x = o - t["f1"]
        k = P.ease_out(x / 0.22)
        game[:] = _held(_zoom_to(S["frz1"], F1_AT, 1 + 0.75 * k, k), k)
        if x < 0.07:
            P.flash(game, 0.85 * (1 - x / 0.07))
    # the second: held, then let go (zooming back out) as both cars blow up
    if t["f2"] <= o < t["goal0"]:
        x = o - t["f2"]
        img = S["boom"].frame(int(round(x * C.FPS)))
        k = P.ease_out(x / 0.22) if x < F2_HOLD else 1 - P.ease_out((x - F2_HOLD) / 0.25)
        game[:] = _held(_zoom_to(img, F2_AT, 1 + 0.75 * k, k), k if x < F2_HOLD else 0)
        if x < 0.07:
            P.flash(game, 0.85 * (1 - x / 0.07))
    # the goal: the camera pushing onto the far goal, held to the stretch's end
    if t["goal0"] <= o < t["sack"]:
        k = P.ease_out((o - t["goal0"]) / max(0.1, t["gol"] - t["goal0"] - 0.1))
        game[:] = _zoom_to(game.copy(), GOAL_AT, 1 + 0.5 * k, k)
    # the loot: the game (washed white after the goal) dimmed and blurred under the sack
    a = _env(o, t["sack"], t["sem"], 0.12, 0.25)
    if a > 0:
        soft = cv2.GaussianBlur(cv2.resize(game, (270, 270)), (0, 0), 5)
        soft = cv2.resize(soft, (SQ, SQ)).astype(np.float32) * 0.45
        game[:] = (game * (1 - a) + soft * a).clip(0, 255).astype(np.uint8)
    # the end: the empty net, frozen, desaturated, pushing in slowly
    if o >= t["end"]:
        x = o - t["end"]
        img = _zoom_to(S["net"], NET_AT, 1.15 + 0.05 * x, 0.6)
        g = img.astype(np.float32).mean(axis=2, keepdims=True)
        game[:] = (img.astype(np.float32) * 0.45 + g * 0.55).clip(0, 255).astype(np.uint8)
        if x < 0.06:
            P.flash(game, 0.7 * (1 - x / 0.06))
    return f


SACK_IN = (0.42, 0.80)  # when each defender lands in the sack, seconds after the loot starts
FLIGHT = 0.38


def _loot(f, o, ctx):
    """The counter's two cars fly out of it, arcing, into a sack of DEFENSORES that bounces as each lands."""
    t = S["t"]
    g0 = ctx.CAM_H
    s0 = t["sack"]
    a = _env(o, s0, t["sem"], 0.1, 0.15)
    if a <= 0:
        return
    x = o - s0
    mouth = (ctx.W / 2, g0 + 540)
    rise = P.back(min(1.0, x / 0.22))
    squash = sum(0.12 * math.exp(-(x - land) * 10) * math.cos((x - land) * 30)
                 for land in SACK_IN if x >= land)
    wob = 4 * math.sin(x * 9) * math.exp(-max(0.0, x - SACK_IN[1]) * 2)
    P.blit(f, S["sack"], mouth[0], g0 + 700 + 500 * (1 - rise), 1.0 + squash, a, wob)
    if x >= 0.15:
        y = x - 0.15
        P.blit(f, S["roubei"], ctx.W / 2, g0 + 290, 0.9 + 0.1 * P.back(min(1.0, y / 0.2)),
               a * min(1.0, y / 0.08) * (1 - _env(o, t["lema"], t["sem"], 0.01, 0.01)))
    for i, land in enumerate(SACK_IN):
        u = (x - (land - FLIGHT)) / FLIGHT
        if u < 0:  # still in the counter's place, waiting
            P.blit(f, S["car_counter"], 152 + 123 * i, g0 + 115, 1.0, 1.0)
        elif u < 1:
            sx, sy = 152 + 123 * i, g0 + 115
            px = sx + (mouth[0] - sx) * u
            py = sy + (mouth[1] - sy) * u - 110 * math.sin(math.pi * u)
            sc = 0.66 + 1.1 * math.sin(math.pi * u) * (1 - 0.5 * u)
            P.blit(f, S["car_blue"], px, py, sc, a, -360 * u)


def depois(f, o, ctx):
    t = S["t"]
    g0 = ctx.CAM_H
    # hook
    a = _env(o, 0.0, t["tirei"] - 0.05, 0.01, 0.12)
    if a > 0:
        sc = 1.3 - 0.3 * P.ease_out(o / 0.12) if o < 0.12 else 1.0
        P.blit(f, S["hook1"], ctx.W / 2, g0 + 150, sc, a)
        if o >= 0.3:
            x = o - 0.3
            sc = 1.4 - 0.4 * P.ease_out(x / 0.12) if x < 0.12 else 1.0
            P.blit(f, S["hook2"], ctx.W / 2, g0 + 290, sc, a * min(1.0, x / 0.05))
    for i, at in enumerate((t["tirei"] + 0.12, t["dois"] + 0.1)):
        if at <= o < t["rew"]:
            x = o - at
            sc = 1.0 + 0.6 * math.exp(-x * 14)
            P.blit(f, S["car_x"], ctx.W / 2 + (i - 0.5) * 210, g0 + 160, sc, min(1.0, x / 0.05 + 0.3))
    if t["nao_tem"] <= o < t["rew"]:
        P.stamp_in(f, S["nao_tem"], ctx.W / 2, g0 + 340, o, t["nao_tem"])
    # rewind
    if t["rew"] <= o < t["setup"]:
        P.blit(f, S["rew_text"], 320, g0 + 120, 1.0, 1.0 if int(o * 6) % 2 == 0 else 0.6)
        x = o - t["rew"]
        P.blit(f, S["antes"], ctx.W / 2, g0 + 330, 0.9 + 0.1 * P.back(min(1.0, x / 0.2)), min(1.0, x / 0.1))
    # setup: they had just conceded
    a = _env(o, t["setup"] + 0.1, t["defender"] - 0.3, 0.15, 0.2)
    if a > 0:
        x = o - t["setup"] - 0.1
        P.blit(f, S["tomou"], ctx.W / 2, g0 + 200, 0.9 + 0.1 * P.back(min(1.0, x / 0.2)), a)
    # …and did he go back to defend?
    p = t["play"]
    a = _env(o, p + 0.05, p + 1.45, 0.12, 0.12)
    if a > 0:
        P.blit(f, S["voltou"], ctx.W / 2, g0 + 200, 0.9 + 0.1 * P.back(min(1.0, (o - p) / 0.2)), a)
    if p + 1.45 <= o < p + 2.35:
        P.stamp_in(f, S["nao"], ctx.W / 2, g0 + 230, o, p + 1.45)
    a = _env(o, p + 2.35, t["f1"], 0.1, 0.05)
    if a > 0:
        x = o - p - 2.35
        P.blit(f, S["demo"], ctx.W / 2, g0 + 200 + 40 * (1 - P.ease_out(x / 0.2)), 1.0, a)
    # the counter, from the drive to just after the goal
    a = _env(o, p + 2.35, t["sack"], 0.15, 0.01)
    if a > 0:
        n = 2 if o < t["f1"] + 0.12 else 1 if o < t["f2"] + 0.12 else 0
        since = o - (t["f1"] + 0.12 if n == 1 else t["f2"] + 0.12)
        sc = 1 + (0.3 * math.exp(-since * 9) if n < 2 and since >= 0 else 0)
        P.blit(f, S["counter"][n], 250, g0 + 95, 0.82 * sc, a)
    # the freezes' stamps
    if t["f1"] + 0.12 <= o < t["play_b"]:
        P.stamp_in(f, S["menos1"], ctx.W / 2, g0 + 600, o, t["f1"] + 0.12)
    if t["f2"] + 0.12 <= o < t["goal0"]:
        P.stamp_in(f, S["menos2"], ctx.W / 2, g0 + 600, o, t["f2"] + 0.12)
        boom = t["f2"] + F2_HOLD + 0.2
        if o >= boom:
            x = o - boom
            P.blit(f, S["junto"], ctx.W / 2, g0 + 735 - 20 * (1 - P.ease_out(x / 0.15)),
                   0.9 + 0.1 * P.back(min(1.0, x / 0.2)), min(1.0, x / 0.08))
    # the loot: both defenders thrown into the sack
    _loot(f, o, ctx)
    # the goal, the law, the motto
    P.draw_confetti(f, o, S["confete"], y_min=g0)
    a = _env(o, t["lema"], t["sem"] - 0.05, 0.1, 0.08)
    if a > 0:
        x = o - t["lema"]
        P.blit(f, S["lei"], ctx.W / 2, g0 + 200, 0.85 + 0.15 * P.back(min(1.0, x / 0.2)), a)
    if t["sem"] <= o < t["end"]:
        x = o - t["sem"]
        sc = 1.35 - 0.35 * P.ease_out(x / 0.12) if x < 0.12 else 1.0
        P.blit(f, S["motto1"], ctx.W / 2, g0 + 190, sc, min(1.0, x / 0.06))
    if t["nao_tem2"] <= o < t["end"]:
        x = o - t["nao_tem2"]
        sc = 1.4 - 0.4 * P.ease_out(x / 0.12) if x < 0.12 else 1 + 0.03 * math.sin(x * 6)
        P.blit(f, S["motto2"], ctx.W / 2, g0 + 330, sc, min(1.0, x / 0.06))
    # the end
    if o >= t["end"]:
        x = o - t["end"]
        P.blit(f, S["zero"], ctx.W / 2, g0 + 170, 0.9 + 0.1 * P.back(min(1.0, x / 0.22)), min(1.0, x / 0.1))
    if o >= t["simples"]:
        P.stamp_in(f, S["caso"], ctx.W / 2, g0 + 640, o, t["simples"])
    return f


# ------------------------------------------------------------------------------------------------- sounds


def _tape(d=0.9):
    """A VHS rewinding: a squealing tone climbing over motor hiss and tape flutter."""
    sr = C.SR
    t = np.arange(int(d * sr)) / sr
    f0 = 700 + 2600 * (t / d) ** 1.4 + 120 * np.sin(2 * np.pi * 23 * t)
    tone = np.sin(2 * np.pi * np.cumsum(f0) / sr) * 0.5 + 0.25 * np.sin(4 * np.pi * np.cumsum(f0) / sr)
    rng = np.random.default_rng(31)
    hiss = P.band(rng.standard_normal(len(t)).astype(np.float32), 1500, 9000) * 0.5
    motor = np.sin(2 * np.pi * 95 * t) * 0.3
    x = (tone + hiss + motor) * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.05)
    return P.peak1(x.astype(np.float32))


def sons(ctx):
    t = S["t"]
    return [(0.0, "impact-boom", -11), (0.05, P.whoosh(0.4), -16),
            (t["tirei"] + 0.12, "pop", -10), (t["dois"] + 0.1, "pop", -10),
            (t["nao_tem"], "impact-boom", -7), (t["nao_tem"], P.crunch(5, 0.25), -12),
            (t["concorda"] + 0.05, P.question(), -14),
            (t["rew"], _tape(t["setup"] - t["rew"]), -10),
            (t["setup"] + 0.1, P.whoosh(0.35), -16), (t["defender"] + 0.25, P.question(), -15),
            (t["play"] + 0.05, P.question(), -15), (t["play"] + 1.45, "bonk", -8), (t["play"] + 1.45, "impact-boom", -10),
            (t["play"] + 2.35, P.whoosh(0.3), -15),
            (t["f1"], P.scratch(), -10), (t["f1"] + 0.12, "impact-boom", -6), (t["f1"] + 0.12, P.crunch(3, 0.25), -9),
            (t["f2"], P.scratch(), -10), (t["f2"] + 0.12, "impact-boom", -6), (t["f2"] + 0.12, P.crunch(4, 0.3), -9),
            (t["f2"] + F2_HOLD, "impact-boom", -3), (t["f2"] + F2_HOLD, P.crunch(6, 0.4), -7),
            (t["f2"] + F2_HOLD + 0.2, P.boing(0.5), -12),
            (t["sack"] + 0.02, P.whoosh(0.3), -16),
            (t["sack"] + SACK_IN[0] - FLIGHT, P.whoosh(0.35), -15), (t["sack"] + SACK_IN[0], "bloop", -9),
            (t["sack"] + SACK_IN[1] - FLIGHT, P.whoosh(0.35), -15), (t["sack"] + SACK_IN[1], "bloop", -9),
            (t["gol"], P.pops(8), -13), (t["gol"] + 0.1, C.applause(2.0), -13),
            (t["lema"], P.ding(), -13), (t["sem"], "hit", -10), (t["nao_tem2"], "glass-shatter", -12),
            (t["end"], P.whoosh(0.35), -16), (t["acabou"], P.ding(1046.5), -18),
            (t["simples"], C.gavel(), -5)]
