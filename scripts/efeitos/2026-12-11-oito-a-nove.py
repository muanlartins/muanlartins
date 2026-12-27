"""8 a 9 (2026-12-11): destaque.py's "extra" for the reel of match 2 of the 12-11 live (Luan's picks 1-4: "um reels
só, com bastantes cortes, foco nos gols, mostrando a bagunça que foi essa partida"), second cut (Luan's review of the
first, 12-13: no rubber stamps, his face only while his voice plays, bursts of goals and then a play in focus, a hook,
soft transitions and a soundtrack of our own, more tension on the 8-8).

Two layouts:
- the goals alone (the game's sound): no camera; on the Klein of the live's backgrounds a big scoreboard of the match
  (blue and orange as the game, the number rolling over at each goal), the strip of the 17 goals filling in under it
  (the newest popping), the game big under them (our own crop of Live.mp4, the game's HUD left out, read by this
  module); a line of what happened on a Branco plate with Klein capitals (GOL NO LAG, A 2 SEGUNDOS DO FIM,
  PRORROGAÇÃO) where it matters;
- his lines (his voice): his camera on top, the game below, the scorebug small over his hair.

The beats: a hook ("ESSA PARTIDA / VAI TER 17 GOLS") over the kickoff's 1, VAI!; 1-0 to 4-1 back to back; 5-1 with
"uau, uau, uau, o que que tá acontecendo nessa partida?"; 5-2, 5-3; the lag ("ih, gente, minha conexão caiu", the
picture frozen and glitched, his goal on the black MUANLARTINS MARCOU! screen: "ainda tô aqui, não? … ué, eu consegui
marcar?"); 6-4, 6-5, 6-6; his 7th ("esse cara vai defender, né? mas não vai defender bem"); 7-7, 8-7; the 8-8 built up
(slow motion into the last seconds, the clock on the scoreboard, a heartbeat, the music down to its pad) and released
on the explosion; overtime, 8-9 ("ai, vai no gol? golaço."); the scoreboard with his teammate's "ss horrible" in the
game's chat: "sí, sí, horrible. ah, eu sou horrible. eu fiz sete gols e cinco defesas. e eu sou horrible." (the line
that names the teammate after it is left out), his 7 goals and 5 saves ringed and labelled, the music stopping like a
tape and a sad trombone.

Every cut is a light wipe at 45° in Klein claro and Branco with a soft whoosh, a swell into each play in focus; under
it all the RLCS pre-show's loop (musica.js, rendered by scripts/musica_offline.py), ducked under his voice and rising
to the end. Every sound but his voice and the game is synthesised.
"""
import importlib.util
import math
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

def _load(name, file):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


C = _load("comum_1203_oito", "2026-12-03-comum.py")
P, S = C.P, C.S

AZUL, LARANJA, VERMELHO = (40, 120, 255), (255, 122, 26), (214, 32, 40)

# (live second of the explosion, whose): checked frame by frame on Live.mp4 (the lag goal shows only as the black
# MUANLARTINS MARCOU! screen at 1626.3, the 8-8 at 1928.7 with 0:02 on the clock)
GOLS = [(1360.1, "n"), (1421.1, "e"), (1455.4, "n"), (1477.3, "n"), (1517.6, "n"), (1541.2, "n"), (1565.8, "e"),
        (1593.1, "e"), (1626.3, "n"), (1699.1, "e"), (1728.1, "e"), (1754.9, "e"), (1804.7, "n"), (1832.7, "e"),
        (1862.0, "n"), (1928.7, "e"), (1964.4, "e")]
LAG0, LAG1 = 1625.2, 1626.28          # the frozen picture before the black "marcou" screen
SI, SETE, CINCO, ULTIMO = 1968.62, 1972.23, 1975.73, 1979.38

# the stretches (indices into the roteiro's "trechos")
INTRO, BUILD, RELEASE = 0, 18, 19
PAL_A, PAL_B = 22, 25                 # the game's scoreboard with the chat (the compact bug hides there)
# the 8-8's build: short seconds into its stretch → live seconds (real time, then ~0.58× into the explosion)
BUILD_MAP = [(0.0, 1926.0), (1.0, 1927.0), (3.4, 1928.4)]

# the game for the goals' layout: Live.mp4's game without its HUD (the score on top), the boost and the camera's line
GAME_CROP = (770, 90, 760, 810)
GAME_W, GAME_H = 1080, 1152
GAME_Y = 620
BOARD_Y = 410                         # the big scoreboard's middle
STRIP_Y = 548

CELULA_GOLS = (1141, 362)             # his row's GOLS and DEFESAS on the game's scoreboard (stretches 22-24)
CELULA_DEF = (1313, 362)

MUSICA = Path.home() / ".cache/muanlartins/edicao/destaque-2026-12-11-oito-a-nove/musica.wav"


def _sq(x, y):
    """A Live.mp4 pixel of the scoreboard stretches (baixo [610, 0, 900, 620] at ×1.2, 168 px down) → the short's."""
    return (x - 610) * 1.2, S["ctx"].CAM_H + 168 + y * 1.2


def _o(live):
    return S["ctx"].clock.out(live)


def _k(o):
    """The stretch the short's second o is in."""
    st = S["ctx"].clock.starts
    i = 0
    while i + 1 < len(st) and st[i + 1] <= o + 1e-6:
        i += 1
    return i


def _alone(t):
    return t.get("som") in ("jogo", "mudo")


# ---------------------------------------------------------------------------------------------------- the game


def _live_path():
    ctx = S["ctx"]
    return ctx.VIDEOS.joinpath(ctx.roteiro["arquivos"]["live"])


def _clip(nome, mapa, n):
    """n frames (60 fps) of Live.mp4's game, cropped and scaled to GAME_W×GAME_H, cached by recipe in the work folder.
    `mapa`: [(clip second, live second)], linear between (slow stretches blend their two neighbouring frames)."""
    import hashlib
    ctx = S["ctx"]
    recipe = repr((nome, mapa, n, GAME_CROP, GAME_W, GAME_H, 1)).encode()
    out = ctx.work / f"jogo-{nome}-{hashlib.sha1(recipe).hexdigest()[:8]}.mp4"
    if out.exists():
        return out
    us, ls = zip(*mapa)
    a, b = min(ls) - 0.05, max(ls) + 0.1
    x, y, w, h = GAME_CROP
    dec = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i",
                            str(_live_path()), "-vf", f"crop={w}:{h}:{x}:{y},scale={GAME_W}:{GAME_H}:flags=lanczos",
                            "-r", "60", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    tmp = out.with_suffix(".tmp.mp4")
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s",
                            f"{GAME_W}x{GAME_H}", "-r", "60", "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf",
                            "14", "-pix_fmt", "yuv420p", str(tmp)], stdin=subprocess.PIPE)
    size = GAME_W * GAME_H * 3
    buf, nxt = {}, 0

    def get(i):
        nonlocal nxt
        i = max(0, i)
        while nxt <= i:
            raw = dec.stdout.read(size)
            if len(raw) < size:
                return buf[max(buf)]
            buf[nxt] = np.frombuffer(raw, np.uint8).reshape(GAME_H, GAME_W, 3)
            nxt += 1
        return buf[i] if i in buf else buf[min(buf, key=lambda k: abs(k - i))]

    for k in range(n):
        j = float(np.interp(k / 60, us, ls))
        q = (j - a) * 60
        i = int(math.floor(q))
        wgt = q - i
        fr = get(i) if wgt < 0.02 else (get(i).astype(np.float32) * (1 - wgt) + get(i + 1).astype(np.float32) * wgt)
        enc.stdin.write(np.clip(fr, 0, 255).astype(np.uint8).tobytes())
        for old in [z for z in buf if z < i - 2]:
            del buf[old]
    enc.stdin.close()
    enc.wait()
    dec.kill()
    if enc.returncode or not tmp.exists():
        raise SystemExit(f"jogo {nome}: o ffmpeg falhou (o HD caiu?)")
    tmp.rename(out)
    return out


class _Reader:
    def __init__(self, path):
        self.path, self.proc, self.k, self.last = path, None, None, None

    def frame(self, k):
        if self.proc is None or k < self.k or k > self.k + 30:
            if self.proc:
                self.proc.kill()
            self.proc = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{k / 60:.4f}", "-i", str(self.path), "-f",
                                          "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
            self.k = k
        size = GAME_W * GAME_H * 3
        while self.k <= k:
            raw = self.proc.stdout.read(size)
            if len(raw) < size:
                break
            self.last = np.frombuffer(raw, np.uint8).reshape(GAME_H, GAME_W, 3)
            self.k += 1
        return self.last


# ---------------------------------------------------------------------------------------------------- pictures


def _fundo():
    """The live's Klein: brighter in the middle, darker at the edges, the faint 45° lattice."""
    ctx = S["ctx"]
    W, H = ctx.W, ctx.H
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    glow = np.clip(1 - np.sqrt(((x - W / 2) / W) ** 2 + ((y - 760) / (H * 0.8)) ** 2) * 1.6, 0, 1)[..., None]
    k, kd = np.array(ctx.cores["klein"], np.float32), np.array(ctx.cores["klein_escuro"], np.float32)
    img = kd + (k - kd) * glow
    lat = ((np.mod(x + y, 96) < 2) | (np.mod(x - y, 96) < 2)).astype(np.float32)[..., None]
    img = img * (1 - 0.07 * lat) + 255 * 0.07 * lat
    return img.clip(0, 255).astype(np.uint8)


def _bug(a, b, sub):
    """The compact scorebug over his hair: AZUL a × b LARANJA on the Noite plate, a line under it."""
    ctx = S["ctx"]
    big, small, tiny = ctx.grotesk(92), ctx.grotesk(34), ctx.grotesk(30)
    w, h = 560, 128
    im, d = P.pil_rgba(w, h + 52)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (240,))
    d.rectangle((26, 14, 186, h - 14), fill=AZUL + (255,))
    d.rectangle((w - 186, 14, w - 26, h - 14), fill=LARANJA + (255,))
    d.text((106, h / 2 + 2), str(a), font=big, fill=(255, 255, 255, 255), anchor="mm")
    d.text((w - 106, h / 2 + 2), str(b), font=big, fill=(255, 255, 255, 255), anchor="mm")
    d.text((w / 2, h / 2 - 18), "RANKED", font=small, fill=ctx.cores["klein_claro"] + (255,), anchor="mm")
    d.text((w / 2, h / 2 + 22), "2V2", font=small, fill=ctx.cores["branco"] + (255,), anchor="mm")
    if sub:
        tw = P.text_w(tiny, sub)
        ctx.plate(d, (w - tw - 40) / 2, h + 6, tw + 40, 44, ctx.cores["branco"] + (245,))
        d.text((w / 2, h + 28), sub, font=tiny, fill=ctx.cores["klein"] + (255,), anchor="mm")
    return np.array(P.shadowed(im))


BW, BH = 920, 216                     # the big board
BOX = 236                             # each side's box


def _board():
    """The big board without its numbers: the Noite plate, the two boxes' frames, RANKED 2V2."""
    ctx = S["ctx"]
    im, d = P.pil_rgba(BW, BH)
    ctx.plate(d, 0, 0, BW, BH, ctx.cores["noite"] + (235,))
    d.text((BW / 2, 48), "RANKED 2V2", font=ctx.grotesk(34), fill=ctx.cores["klein_claro"] + (255,), anchor="mm")
    return np.array(P.shadowed(im))


def _digits(n, color):
    """A side's box with its number, BOX × (BH - 36)."""
    ctx = S["ctx"]
    h = BH - 36
    im, d = P.pil_rgba(BOX, h)
    d.rectangle((0, 0, BOX, h), fill=color + (255,))
    d.text((BOX / 2, h / 2 + 6), str(n), font=ctx.grotesk(170), fill=(255, 255, 255, 255), anchor="mm")
    return np.array(im)


def _centre(text, size, color):
    ctx = S["ctx"]
    font = ctx.grotesk(size)
    w = int(P.text_w(font, text)) + 20
    im, d = P.pil_rgba(w, size + 30)
    d.text((w / 2, (size + 30) / 2), text, font=font, fill=color + (255,), anchor="mm")
    return np.array(im)


def _chat():
    """The teammate's line from the game's chat, crisp: no name, as the game draws team chat."""
    ctx = S["ctx"]
    who, body = ctx.grotesk(38), ctx.grotesk(64)
    w, h = 640, 170
    im, d = P.pil_rgba(w, h)
    ctx.plate(d, 0, 0, w, h, ctx.cores["noite"] + (240,))
    d.rectangle((0, 0, 12, h - 30), fill=AZUL + (255,))
    d.text((44, 30), "CHAT DA PARTIDA · MEU ALIADO", font=who, fill=(120, 170, 255, 255))
    d.text((44, 80), "ss horrible", font=body, fill=ctx.cores["branco"] + (255,))
    return np.array(P.shadowed(im))


def _ring(w, h, color, t=8):
    im, d = P.pil_rgba(w + 2 * t, h + 2 * t)
    d.rounded_rectangle((t / 2, t / 2, w + 1.5 * t, h + 1.5 * t), 14, outline=color + (255,), width=t)
    return np.array(im)


def _vignette(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    return np.clip((d - 0.6) / 0.55, 0, 1) ** 1.6


def setup(ctx):
    C.setup(ctx)
    tr = ctx.roteiro["trechos"]
    t = S["t"] = {}
    t["gols"] = [(_o(g), q) for g, q in GOLS]
    t["lag0"], t["lag1"] = _o(LAG0), _o(LAG1)
    t["si"], t["sete"], t["cinco"], t["ultimo"] = _o(SI), _o(SETE), _o(CINCO), _o(ULTIMO)
    st = ctx.clock.starts
    t["build"], t["release"] = st[BUILD], st[RELEASE]
    t["pal_a"], t["pal_b"] = st[PAL_A], st[PAL_B]
    t["ot"] = st[20]
    a = b = 0
    S["placar"] = []
    for o, q in t["gols"]:
        a, b = (a + 1, b) if q == "n" else (a, b + 1)
        S["placar"].append((a, b))
    S["bugs"] = {}
    for i, (sa, sb) in enumerate([(0, 0)] + S["placar"]):
        S["bugs"][i] = _bug(sa, sb, "")
    S["bug_sub"] = {key: _bug(*S["placar"][i], txt) for key, i, txt in (
        ("lag", 8, "GOL NO LAG"), ("sete", 12, "MEU 7º GOL"), ("fim", 16, "FIM · 8 × 9 NA PRORROGAÇÃO"))}
    S["bug_ot"] = _bug(8, 8, "PRORROGAÇÃO")
    S["board"] = _board()
    S["dig"] = {(n, c): _digits(n, col) for n in range(10) for c, col in (("a", AZUL), ("b", LARANJA))}
    S["gol_n"] = {n: _centre(f"GOL {n} DE 17", 46, ctx.cores["branco"]) for n in range(18)}
    S["relogio"] = {n: _centre(f"0:0{n}", 96, (255, 255, 255)) for n in range(1, 10)}
    S["sub"] = {txt: P.label_plate(txt, size=48) for txt in ("A 2 SEGUNDOS DO FIM", "PRORROGAÇÃO", "GOL NO LAG",
                                                                "FIM · 8 × 9 NA PRORROGAÇÃO")}
    S["hook"] = ctx.title_sprite(["ESSA PARTIDA", "VAI TER 17 GOLS"], 112)
    S["fundo"] = _fundo()
    S["chat"] = _chat()
    S["l7"] = P.label_plate("7 GOLS", size=60)
    S["l5"] = P.label_plate("5 DEFESAS", size=60)
    S["ring"] = _ring(84, 60, (255, 255, 255))
    S["vig"] = _vignette(ctx.W, ctx.H)
    # the wipe's axis: 0 at the top left corner, 1 at the bottom right, along 45°
    yy, xx = np.mgrid[0:ctx.H, 0:ctx.W].astype(np.float32)
    S["diag"] = (xx + yy) / (ctx.W + ctx.H)
    rng = np.random.default_rng(1211)
    S["conf"] = P.confetti_plan(rng, 120, t["gols"][5][0], 100, 980, ctx.H + 20, burst=True,
                                cores=[AZUL, ctx.cores["klein_claro"], (255, 255, 255)])
    S["conf7"] = P.confetti_plan(rng, 120, t["gols"][12][0], 100, 980, ctx.H + 20, burst=True,
                                 cores=[ctx.cores["klein_claro"], (255, 255, 255), AZUL])
    # the game for each stretch of goals, read once into the work folder
    S["clips"] = {}
    for k, tt in enumerate(tr):
        if not _alone(tt):
            continue
        n = int(round((tt["ate"] - tt["de"]) * 60))
        mapa = BUILD_MAP if k == BUILD else [(0.0, tt["de"]), (n / 60, tt["ate"])]
        S["clips"][k] = _Reader(_clip(f"{k:02d}", mapa, n))


# ---------------------------------------------------------------------------------------------------- per frame


def _env(o, a, b, fade_in=0.12, fade_out=0.15):
    if o < a or o > b:
        return 0.0
    return min(1.0, (o - a) / max(fade_in, 1e-3), (b - o) / max(fade_out, 1e-3))


def _scored(o):
    return sum(1 for x, _ in S["t"]["gols"] if x <= o)


def _clock_left(o):
    """The match's clock during the 8-8's build, as the game's HUD shows it (0:05 → 0:04 at 1926.2, 0:03 at 1927.2,
    0:02 at 1928.2; the explosion at 1928.7)."""
    live = float(np.interp(o - S["t"]["build"], *zip(*BUILD_MAP)))
    return max(2, 2 + int(math.ceil(1928.2 - live - 1e-6)))


def _beat(o, bpm, t0):
    return max(0.0, math.cos(2 * math.pi * (o - t0) * bpm / 60)) ** 8


def _layout_goals(f, o, ctx, k):
    """The goals' layout: the Klein, the game big, the board above it."""
    t = S["t"]
    f[:] = S["fundo"]
    g = S["clips"][k].frame(int(round((o - ctx.clock.starts[k]) * 60)))
    if g is None:
        return
    g = g.astype(np.float32)
    if k == BUILD:  # the build: colder, darker, pushing in
        x = (o - t["build"]) / 3.4
        grey = g.mean(axis=2, keepdims=True)
        g = g * (1 - 0.35 * x) + grey * 0.35 * x
        g *= 1 - 0.18 * x
        z = 1 + 0.10 * P.ease_out(x)
        if z > 1.001:
            import cv2
            hh, ww = int(GAME_H / z), int(GAME_W / z)
            y0, x0 = (GAME_H - hh) // 2, (GAME_W - ww) // 2
            g = cv2.resize(g[y0:y0 + hh, x0:x0 + ww], (GAME_W, GAME_H), interpolation=cv2.INTER_LINEAR)
    y1 = min(ctx.H, GAME_Y + GAME_H)
    f[GAME_Y:y1] = g[:y1 - GAME_Y].clip(0, 255).astype(np.uint8)
    f[GAME_Y - 4:GAME_Y] = ctx.cores["branco"]  # a thin line over the game


def antes(f, o, ctx):
    t = S["t"]
    k = _k(o)
    tr = ctx.roteiro["trechos"][k]
    if _alone(tr):
        _layout_goals(f, o, ctx, k)
        g0, g1 = GAME_Y, ctx.H
    else:
        g0, g1 = ctx.CAM_H, ctx.H
    # the lag: the frozen picture glitches (RGB split, torn bands) more and more until the black screen
    if t["lag0"] <= o < t["lag1"]:
        x = (o - t["lag0"]) / (t["lag1"] - t["lag0"])
        half = f[g0:g1]
        n = int(4 + 22 * x)
        r = np.roll(half[..., 0], n, axis=1)
        bl = np.roll(half[..., 2], -n, axis=1)
        half[..., 0], half[..., 2] = r, bl
        rng = np.random.default_rng(int(o * 60))
        for _ in range(int(2 + 6 * x)):
            y = int(rng.integers(0, half.shape[0] - 40))
            hgt = int(rng.integers(8, 40))
            half[y:y + hgt] = np.roll(half[y:y + hgt], int(rng.integers(-80, 80)), axis=1)
    # the 8-8's build: a red pulse round the frame with the heartbeat
    if t["build"] <= o < t["release"]:
        x = (o - t["build"]) / (t["release"] - t["build"])
        beat = _beat(o, 80 + 60 * x, t["build"])
        a = (0.25 + 0.5 * x) * (0.35 + 0.65 * beat) * 0.7
        v = S["vig"][..., None]
        f[:] = (f.astype(np.float32) * (1 - a * v) + np.array([190, 14, 24], np.float32) * a * v).clip(0, 255).astype(np.uint8)
    # a goal: the game flashes, white for ours, dark red for theirs
    for o_g, q in t["gols"]:
        x = o - o_g
        if 0 <= x < 0.3:
            P.flash(f[g0:g1], (0.5 if q == "n" else 0.3) * math.exp(-x / 0.08),
                    (255, 255, 255) if q == "n" else (150, 10, 20))
    # the end: grey under the last "horrible"
    if o >= t["ultimo"]:
        a = min(1.0, (o - t["ultimo"]) / 0.3) * 0.85
        grey = f.mean(axis=2, keepdims=True)
        f[:] = (f * (1 - a) + grey * a).astype(np.uint8)
    return f


def _big_board(f, o, ctx):
    t = S["t"]
    W = ctx.W
    n = _scored(o)
    a, b = S["placar"][n - 1] if n else (0, 0)
    pa, pb = S["placar"][n - 2] if n >= 2 else (0, 0)
    age = o - t["gols"][n - 1][0] if n else 9.0
    # the board, with a kick on each goal
    kick = 1 + 0.05 * math.exp(-age * 9) if age >= 0 else 1
    if t["build"] <= o < t["release"]:
        kick *= 1 + 0.03 * _beat(o, 80 + 60 * (o - t["build"]) / 3.4, t["build"])
    cx, cy = W / 2, BOARD_Y
    P.blit(f, S["board"], cx, cy, kick, 1.0)
    # each side's number rolling over (the old one up and out, the new one up from below)
    side = None if not n else ("a" if t["gols"][n - 1][1] == "n" else "b")
    for s, now, before, bx in (("a", a, pa, cx - (BW / 2 - 24 - BOX / 2) * kick),
                               ("b", b, pb, cx + (BW / 2 - 24 - BOX / 2) * kick)):
        roll = P.ease_out(age / 0.28) if side == s and age < 0.28 else 1.0
        box_h = BH - 36
        if roll >= 1.0:
            P.blit(f, S["dig"][(now, s)], bx, cy + 12, kick, 1.0)
        else:
            old, new = S["dig"][(before, s)], S["dig"][(now, s)]
            off = int(roll * box_h)
            comp = np.concatenate([old, new], axis=0)[off:off + box_h]
            P.blit(f, comp, bx, cy + 12, kick, 1.0)
        if side == s and 0 <= age < 0.25:  # the box lights up
            glow = np.zeros((box_h, BOX, 4), np.uint8)
            glow[..., :3] = 255
            glow[..., 3] = int(200 * (1 - age / 0.25))
            P.blit(f, glow, bx, cy + 12, kick, 1.0)
    # the middle: the clock in the build, else how many goals so far
    if t["build"] <= o < t["release"] + 0.3:
        sec = _clock_left(o) if o < t["release"] else 2
        beat = _beat(o, 80 + 60 * min(1.0, (o - t["build"]) / 3.4), t["build"])
        P.blit(f, S["relogio"][sec], cx, cy + 30, 1 + 0.12 * beat, 1.0)
    else:
        if n:
            P.blit(f, S["gol_n"][n], cx, cy + 30, 1.0, 1.0)
    # the strip of the 17 goals
    _strip(f, o, ctx, STRIP_Y, 40, 8)


def _strip(f, o, ctx, y, size, gap):
    t = S["t"]
    gols = t["gols"]
    n = _scored(o)
    x0 = ctx.W / 2 - (17 * size + 16 * gap) / 2
    hook = o < ctx.clock.starts[1]
    for i in range(17):
        xa = int(x0 + i * (size + gap))
        if i < n:
            col = AZUL if gols[i][1] == "n" else LARANJA
            age = o - gols[i][0]
            s2 = int(size * (1 + 0.7 * math.exp(-age * 10)))
            mix = 0.9
        else:
            col, s2, mix = (20, 34, 90), size, 0.8
            if hook:  # the hook counts the 17 squares, one after another
                x = o - (0.35 + i * 0.05)
                if x >= 0:
                    col, mix = ctx.cores["klein_claro"], min(1.0, 0.75 * math.exp(-x / 0.35) + 0.25)
        off = (s2 - size) // 2
        ys, xs = slice(y - off, y - off + s2), slice(xa - off, xa - off + s2)
        f[ys, xs] = (f[ys, xs] * (1 - mix) + np.array(col) * mix).astype(np.uint8)
        if i < n and 0 <= o - gols[i][0] < 0.2:
            f[ys, xs] = (f[ys, xs] * 0.4 + 255 * 0.6).astype(np.uint8)


def _sub_line(o, ctx):
    """The line under the board, when there's something to say."""
    t = S["t"]
    st = ctx.clock.starts
    if t["gols"][15][0] <= o < st[RELEASE + 1]:
        return "A 2 SEGUNDOS DO FIM", t["gols"][15][0]
    if t["ot"] <= o < st[21]:
        return "PRORROGAÇÃO", t["ot"]
    if o >= st[26]:
        return "FIM · 8 × 9 NA PRORROGAÇÃO", st[26]
    return None, 0


def depois(f, o, ctx):
    t = S["t"]
    W, g0 = ctx.W, ctx.CAM_H
    k = _k(o)
    tr = ctx.roteiro["trechos"][k]
    gols = t["gols"]
    if _alone(tr):
        _big_board(f, o, ctx)
        txt, at = _sub_line(o, ctx)
        if txt:
            x = o - at
            P.blit(f, S["sub"][txt], W / 2, GAME_Y + 10 - 24 * (1 - P.ease_out(x / 0.25)), 0.92 + 0.08 * P.back(x / 0.2),
                   min(1.0, x / 0.12))
        if k == INTRO:  # the hook, line by line
            x = o - ctx.clock.starts[0]
            spr = S["hook"]
            a = min(1.0, max(0.0, x / 0.18))
            P.blit(f, spr, W / 2 - 60 * (1 - P.ease_out(x / 0.3)), 1090, 0.94 + 0.06 * P.back(x / 0.3), a)
    elif not (t["pal_a"] <= o < t["pal_b"]):
        n = _scored(o)
        bug = S["bugs"][n]
        if t["lag1"] - 0.02 <= o < ctx.clock.starts[12]:
            bug = S["bug_sub"]["lag"]
        elif gols[12][0] <= o < ctx.clock.starts[16]:
            bug = S["bug_sub"]["sete"]
        elif t["ot"] <= o < gols[16][0]:
            bug = S["bug_ot"]
        elif o >= t["pal_b"]:
            bug = S["bug_sub"]["fim"]
        sc = 1 + 0.12 * math.exp(-(o - gols[n - 1][0]) * 9) if n and o >= gols[n - 1][0] else 1.0
        P.blit(f, bug, W / 2, 196, sc, 1.0)  # over his hair, clear of his eyes
        _strip(f, o, ctx, 282, 26, 6)
    P.draw_confetti(f, o, S["conf"], y_min=0, y_max=ctx.H)
    P.draw_confetti(f, o, S["conf7"], y_min=0, y_max=ctx.H)
    # the end: the teammate's line, then his numbers ringed and labelled on the game's scoreboard
    if t["pal_a"] <= o < t["pal_b"]:
        C.card_in(f, S["chat"], W / 2, g0 + 190, o, t["si"] - 0.05, t["sete"] - 0.3)
        for at, cell, lab, lx in ((t["sete"], CELULA_GOLS, "l7", 300), (t["cinco"], CELULA_DEF, "l5", 760)):
            if o >= at:
                x = o - at
                cx, cy = _sq(*cell)
                P.blit(f, S["ring"], cx, cy, 1 + 0.15 * math.exp(-x * 10), min(1.0, x / 0.08))
                P.blit(f, S[lab], lx, g0 + 250 - 20 * (1 - P.ease_out(x / 0.22)), 0.9 + 0.1 * P.back(x / 0.2),
                       min(1.0, x / 0.1))
    _wipe(f, o, ctx)
    return f


def _wipe(f, o, ctx):
    """At every cut a band of light sweeps across at 45° (Klein claro edges, a Branco core) with a soft glow."""
    for c in ctx.clock.starts[1:len(ctx.roteiro["trechos"])]:
        x = o - c
        if not -0.13 <= x < 0.13:
            continue
        p = (x + 0.13) / 0.26                  # 0 → 1 across the cut
        centre = -0.3 + 1.6 * p
        d = np.abs(S["diag"] - centre)
        core = np.clip(1 - d / 0.09, 0, 1)[..., None]
        edge = np.clip(1 - d / 0.26, 0, 1)[..., None] ** 1.5
        glow = 0.35 * math.exp(-abs(x) / 0.06)
        out = f.astype(np.float32)
        kc = np.array(ctx.cores["klein_claro"], np.float32)
        out = out * (1 - 0.55 * edge) + kc * 0.55 * edge
        out = out * (1 - 0.85 * core) + 255 * 0.85 * core
        out = out * (1 - glow) + 255 * glow
        f[:] = out.clip(0, 255).astype(np.uint8)


# ---------------------------------------------------------------------------------------------------- sounds


def _heart(d, bpm0, bpm1):
    sr = C.SR
    out = np.zeros(int(d * sr), np.float32)
    tt = np.arange(int(0.25 * sr)) / sr

    def beat(f0, g):
        return (g * np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.6 * np.exp(-tt / 0.03))) / sr) * C.env(tt, 0.004, 0.06)
                ).astype(np.float32)

    at = 0.0
    while at < d - 0.3:
        P.place_in(out, beat(58, 1.0), at)
        P.place_in(out, beat(50, 0.7), at + 0.18)
        at += 60 / (bpm0 + (bpm1 - bpm0) * at / d)
    return P.peak1(np.tanh(2.2 * out))


def _thud():
    sr = C.SR
    tt = np.arange(int(0.5 * sr)) / sr
    x = np.sin(2 * np.pi * np.cumsum(70 * (1 + 1.5 * np.exp(-tt / 0.04))) / sr) * C.env(tt, 0.003, 0.14)
    x += 0.4 * P.band(np.random.default_rng(3).standard_normal(len(tt)).astype(np.float32), 200, 1200) * C.env(tt, 0.002, 0.05)
    return P.peak1(np.tanh(2.5 * x).astype(np.float32))


def _swell(d=0.9):
    """Air rising into a cut (a reversed cymbal's shape)."""
    sr = C.SR
    tt = np.arange(int(d * sr)) / sr
    n = np.random.default_rng(21).standard_normal(len(tt)).astype(np.float32)
    x = P.band(n, 1500, 9000) * (tt / d) ** 3
    return P.peak1(x)


def _tick():
    sr = C.SR
    tt = np.arange(int(0.12 * sr)) / sr
    return P.peak1((np.sin(2 * np.pi * 1760 * tt) * np.exp(-tt / 0.02)).astype(np.float32))


def _music(ctx):
    """The soundtrack: the rendered loop, ducked under his voice, rising to the end, stopping like a tape on the last
    "horrible"."""
    with wave.open(str(MUSICA)) as w:
        sr, ch = w.getframerate(), w.getnchannels()
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    x = x.reshape(-1, ch).mean(axis=1)
    assert sr == C.SR
    n = int(ctx.clock.length * sr) + sr
    x = np.pad(x, (0, max(0, n - len(x))))[:n]
    tr = ctx.roteiro["trechos"]
    st = list(ctx.clock.starts) + [ctx.clock.length]
    g = np.zeros(n, np.float32)
    for k, t in enumerate(tr):
        a, b = int(st[k] * sr), int(st[k + 1] * sr)
        rise = 0.8 + 0.2 * min(1.0, st[k] / st[PAL_A])
        level = rise * (1.0 if _alone(t) else 0.3)
        if k == BUILD:
            level = 0.75
        g[a:b] = level
    # smooth the steps (80 ms), so the ducking breathes instead of clicking
    win = int(0.08 * sr)
    g = np.convolve(g, np.ones(win, np.float32) / win, mode="same")
    y = x * g
    # the tape stop: the last half second before the last "horrible" slowing to nothing, then silence
    stop = int(S["t"]["ultimo"] * sr)
    d = int(0.55 * sr)
    seg = y[stop:stop + 4 * d].copy()
    pos = np.cumsum(np.linspace(1.0, 0.0, d)) if len(seg) else np.array([])
    pos = pos[pos < len(seg) - 1]
    slowed = np.interp(pos, np.arange(len(seg)), seg) * np.linspace(1, 0, len(pos)) if len(pos) else np.array([])
    y[stop:] = 0
    y[stop:stop + len(slowed)] = slowed
    return P.peak1(y)


def sons(ctx):
    t = S["t"]
    gols = t["gols"]
    tr = ctx.roteiro["trechos"]
    st = ctx.clock.starts
    # no sound of the game anywhere (2026-12-13, Luan: "tá ridículo. De estourado, de esquisito"): the live's game
    # track is harsh all through 12-11 (~15 dB over 4 kHz, saturated before OBS) and there's no Jogo.mp4 before
    # ~5926 s, so his mic alone under his lines ("som": "mic") and the music and our hits under the goals
    out = [(0.0, _music(ctx), 0)]
    for i, (o, q) in enumerate(gols):
        if i == 8:  # the lag goal: a glitchy riser into it, the boom on the black screen
            out += [(t["lag0"], "riser", -18), (o, "impact-boom", -14), (o, P.crowd(1.2, seed=8), -17)]
        elif i == 15:  # the 8-8: the release
            out += [(o, "impact-boom", -11), (o + 0.02, "glass-shatter", -14), (o, _thud(), -14)]
        elif q == "n":
            out += [(o, "impact-boom", -12), (o, P.crowd(1.1, seed=i), -18), (o + 0.02, P.pops(5, seed=i), -21)]
        else:
            out += [(o, _thud(), -16)]
    # the cuts: a soft whoosh each, a swell into each of his lines after the goals
    for k in range(1, len(tr)):
        c = st[k]
        out.append((c - 0.16, P.whoosh(0.32), -24))
        if not _alone(tr[k]) and _alone(tr[k - 1]):
            out.append((c - 0.9, _swell(0.9), -24))
    # the 8-8's build: the slowed game, a heartbeat speeding up, the clock's ticks
    out += [(t["build"], _heart(3.4, 84, 150), -11),
            (t["build"] - 0.9, _swell(0.9), -20)]
    last = None
    for j in range(int(3.4 * 60)):
        o = t["build"] + j / 60
        s = _clock_left(o)
        if last is not None and s != last:
            out.append((o, _tick(), -16))
        last = s
    out += [(t["ot"], P.whoosh(0.4), -20),
            (gols[16][0] + 0.1, "uuuh", -15),
            (t["si"] - 0.05, P.ping(), -15),
            (t["sete"], P.ding(1318.5), -17),
            (t["cinco"], P.ding(1568.0), -17),
            (t["ultimo"] - 0.05, C.sad_trombone(), -13)]
    # 2026-12-13, Luan: "áudio COMPLETAMENTE ESTOURADO". The booms, thuds, heartbeat and the music's bass piled up under
    # 150 Hz (7-16 dB over the other reels), which loudness meters weigh little and phones and earbuds can't play:
    # every sound of ours goes above 110 Hz
    return [(o, P.band(ctx.sound(s) if isinstance(s, str) else s, 110, None), g) for o, s, g in out]
