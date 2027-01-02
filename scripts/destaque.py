"""Destaque da live: a live's moments made one vertical short with the edit turned up (Luan, 2026-11-12: "alta
dopamina, bem viciante, legendas brilhantes e animadas e efeitos sonoros e visuais que chamam a atenção"), on top of
clipe.py's picture: his camera on top (sharp, with the filter's costume and flashes), the game's middle square below,
Live.mp4 as the clock.

    scripts/.venv/bin/python scripts/destaque.py scripts/roteiros/<file>.json --palavras   # his words, in live s
    scripts/.venv/bin/python scripts/destaque.py scripts/roteiros/<file>.json             # the short, in Lives\\<live>\\Shorts

The roteiro is JSON and every time in it is a Live.mp4 second:
- "jogo": "valorant" (default) or "rocket-league": where the game scenes put his camera's box, until 2026-11-22;
  from 2026-11-23 every game scene has it at palco.html's (16, 774), 288×270 ("palco" picks it for Celeste's scene of
  2026-11-22).
- "trechos": [{"de", "ate", "camera", "baixo", "entrada", "seco", "som"}] ("som": "jogo" plays the recording's game
  track alone there, uncaptioned: a play with unrelated talk over it; "mudo" nothing, for an "extra" module's own
  picture and sound: a montage retimed from other seconds; "eu" his mic and the game's tracks, without Discord's and
  the browser's, also the roteiro's own "som" for every stretch; "mic" his voice alone), played in order, each edge moved onto a pause of
  his mic first (`bordas`: "seco" keeps one as written) and each after the first coming in with its "entrada"
  (`transitions`: "whip", the default, "zoom", "flash" or "seco"). "camera" says which scene the live showed, so
  where his camera was: "jogo" (the game scenes' small box), "conversa" (Conversa or Fim: big), "terapia" (the
  breathing scene's box: "Terapia" until 2026-12-01, "Respiração" since), "respiracao" (the same scene since
  December, his circle and "Inspira…" on top and the game going on below), "consultorio" (the therapist's "Terapia"
  since 2026-12-01: its left side taken as it is, the camera's box at (48, 64, 960, 540) with the Freud filter and the
  patient's head under it, `CONSULTORIO`; below it by default the scene's right side, `CONSULTORIO_BAIXO`: the
  diploma, the clock and the couch), "campeonato" (the narrated Campeonato scene since 2026-12-01: the game whole,
  his camera with the Narrador filter in a box at the bottom left, `CAMPEONATO_BOX`; a "camera_recorte" below row 72
  keeps the box's booth all over the top), "aula" (the classroom: him at the bottom left as the live
  shows him, `AULA`, over the board and the desks, `AULA_BAIXO`), "var" (the VAR scene's box, top right) or "lance"
  (Lance ruim: the live's zoomed camera, taken as it is). All but those cropped from the live itself (`DA_LIVE`) are
  his sharp camera (Câmera.mkv) with the filter's costume laid over it from the
  live (clipe.hd_camera): the live's own camera is the filter page's copy, ~22 new frames a second against
  Câmera.mkv's ~27, choppier (the Phoenix destaque's start, 11-12). "baixo" is the lower half: "jogo" (the game's
  middle square from Jogo.mp4; the default), "terapia" (the page's "Respira." and breathing circle; the default for
  "terapia"), "palco" (the live's Klein with its lattice: for moments with no game, where "rotulos" say what's
  happening) or [x, y, w, h] (that part of the live's screen, fitted in on the dark blue: the VAR's monitor, the
  credits).
- A stretch's "caixa": [x, y, w, h] is where its scene had his camera, when not where "camera" says (2026-12-04's
  Conversa: (64, 64, 1026, 577), the camera at ×0.8, not the whole camera at ×1).
- A stretch's "quadro": "camera" fills the whole frame with Câmera.mkv (its "recorte", default the middle 640×720)
  on the live's Klein, no lower half (the cats, 12-03); "legenda_y" moves its captions (default the seam, 840).
- "sons" also take a WAV's path (from the repo, or ~/…: a Pix's voice, kept by scripts/narrador.py, which plays only
  on the stream's track 5 and so is missing from the recording) and "pix" (pix.html's chime).
- "camera_lag": Câmera.mkv's picture ahead of its sound, used where his face can't be matched in the live (a car or a
  costume over it): 0.017 s measured on 11-11 in the VAR scene; Source Record is in step since OBS's buffering fix.
- A stretch's "ganho": dB on its sound before the mix is levelled (2026-12-13: goals with the game alone sat
  ~9 LU under his voice).
- "linear": true levels the short by one gain alone (no loudnorm, no limiter), so his voice is never squashed; it may
  end under -14 LUFS (2026-12-13, oito-a-nove: "não faz nada no áudio da minha voz").
- "legenda_manual": true takes the captions from "palavras" alone ([[from, to, word]], live seconds), whisper's
  words for each stretch left out: a stretch heard on its own mishears more than a wider window does.
- "trocas" (whisper's words fixed), "destaques" (key words: fire-coloured, bigger), "sem_legenda" ([[a, b]]).
- "titulo": {"linhas": [...], "de", "ate", "y", "tamanho"}: the hook's title, slammed in over the game's half (or
  centred on "y": 770 sits it on the camera's foot, above the game's top bar; 11-18), 118 px unless "tamanho".
- "rotulos": [{"linhas": [...], "de", "ate"}]: more titles the same way (an ability's name, the punchline).
- "impactos": [{"em", "flash": "quente" | "branco", "forca": 0-1, "flash_tau": its decay in s (0.16), "tremor": px,
  "chute": zoom kick, "soco": {"z", "entra" (frames), "segura" (s), "sai" (frames)}: a punch-in that holds, "onde":
  "camera" | "jogo" | "tudo" (where the kick, the punch and the flash go)}].
- "zoom": [{"de", "ate", "onde", "z", "centro": [x, y]}]: a slow push from 1 to z over the range, back at its end.
- "sons": [[t, name, dB] or [t, name, dB, "fim"] (ending at t)]: short-editing's files (impact-boom, riser, zhhh,
  pop-back, glass-shatter) or edicao.sfx's (hit, pop, ding, whoosh…, and the stream's palmas, uuuh, boing…).
- "figurinhas": [{"arquivo" (a PNG with alpha, under Videos), "de", "ate", "x", "y", "altura", "trocas": [[from, to,
  "other.png"]]}]: a sticker popping in at (x, y) of the short, breathing a little, swapped for another picture over
  each "trocas" range (a meme's mouth opening with his, 11-19). A "soco" can take "centro": [x, y], the point it zooms
  about (a point off his mouth puts the mouth where the zoom lands: p = (m' - z·m) / (1 - z)).
- "sons" also take "bloop" (a bubble, synthesised), and since 11-20 "zap" (electrocution), "apito" (a slide whistle
  falling), "bonk" (a cartoon knock), "coro" (a choir's "aaah") and "laser" (laser eyes), all synthesised.
- "impactos" take "choque": s (11-20): the half ("onde") flickers between its negative in electric blue and a cold
  glare, two frames each, for that long (an electrocution; with "tremor" and the "zap").
- "borrar": [{"de", "ate", "x", "y", "w", "h"}] (the short's pixels): blurred past reading. **Never for players'
  names in a live's reel** (Luan, 2026-12-04 and again 2026-12-14: "por que caralhos você tapou o nome das
  pessoas"): the game's names, the scoreboard's included, stay as the live showed them. Only for something that must
  not show at all (a private message, a password on screen).
- "capa": the cover's second (a frame of the short), or the cover drawn in the lives' thumbnail style, as
  capa.py takes it ({"quadro", "origem", "fundo", "texto", "emblema"}).

- "arquivos": {"live", "jogo", "camera"} (paths under Videos) for a live not filed yet; "filtro": false for a live
  without the camera filters (the top is Câmera.mkv alone); "camera_recorte": [x, y, w, h], the camera's part (in
  1280×720, 1080:840 in shape) that fills the top (default clipe.CAM_CROP; in a framed live's game scene, from
  2026-11-23, clipe.PALCO_RECORTE, inside the columns its camera box shows). A stretch's own "camera_recorte" overrides it there
  (2026-12-04's tecnologia: his head centred in each scene).
- "trecho": k on an impact, zoom, title, label, sticker or blur ({"trecho": k} at the end of a sound): its seconds
  placed in stretch k (0-based). Without it a time goes to the first stretch holding it, so a teaser that replays a
  later stretch's seconds takes everything there (11-20: the laser sticker meant for the end stayed on the whole short).
- A stretch's own "filtro": false (11-20) takes Câmera.mkv alone on top there: after the filter was switched off,
  or where the live's camera box is covered (a stinger as the scene switches) and would be read as a costume.
- "estilo": "simples" (since 2026-12-27, every new reel; Luan: "edições simples: cortes quando necessário, um efeito
  sonoro ou outro, um pequeno filtro de luz ou uma sombra"): a stretch without an "entrada" comes in on a plain cut,
  the titles fade in instead of slamming, the whole picture gets a light touch (`luz`: a little contrast and a soft
  shadow at the edges; "luz": false leaves it out) and the CTA closes it. No "extra" module.
- "jogo_ganho": dB on the game's sound alone, 6 dB of it given back while he talks (default 8 in "simples"); his voice
  is never touched. A stretch's "jogo_arquivo": true takes the game's sound from Jogo.mp4, for the seconds the live
  itself was silent (the Respiração scene mutes everything: the 12-13 comeback's 4–4 goal).
- "cta": the quick call over the reel's last seconds, on the channel's plate, never a card after it (default in
  "simples": {"texto": "lives na ttv/muanlartins", "dura": 1.8, "y": 1190}; false leaves it out; {"y": 300} puts it where the title was in a "quadro": "camera" reel, off his
  face).
- "beeps": [[from, to]] in the live's seconds: a swear word covered by a TV beep, his voice silenced under it and the
  game going on (Luan, 2027-01-01). Edges from the mic's own loudness, not whisper's times, leaving the word's first
  sound; the caption has it with asterisks ("f***r").
- "avisos": [{"rotulo", "texto", "de", "ate"}]: the stream's alert ("NOVO SEGUIDOR", the login) as it went out, in place
  of the channel's mark on the camera's background, for a "quadro": "camera" reel (Câmera.mkv doesn't have it).
- "chat": [{"quem", "texto", "de", "ate", "y" (its centre, 260)}]: a chat line he reads, in the stand's balloon: whoever
  wrote it and their words as written, from the live's own picture (Luan, 2027-01-01: "bem simples").
- "nota": {"audio" (under Videos), "de", "ate" (its seconds used), "texto", "palavras": [[from, to, word]] (the audio's
  seconds)}: a plain grey card joined at the end with a voice note of his, captioned, and the CTA over its last
  seconds instead of the reel's (2026-12-31, "corte do editor": he found out later what went wrong in the clip).
- "outro": true joins the shorts' outro (the site's call, Videos\\Partes\\Shorts\\outro-editado.mp4) after it. Off by default since
  2026-11-20 (Luan: "pode tirar a outro dos shorts, não sei se faz muito sentido mais").
- "extra": "scripts/efeitos/<file>.py" (11-20): a short's own effects in Python, beside the roteiro, so a gag needs no
  change here. The module may define `setup(ctx)` (once: load pictures, render a 3D sequence…), `antes(f, o, ctx)`
  (each frame, after the transitions, zooms, flashes, shocks and blurs, before stickers and titles), `depois(f, o,
  ctx)` (each frame, last; the captions are burnt over it afterwards) and `sons(ctx)` → [(short second, name or a
  mono float32 array at ctx.SR, dB)], mixed like the transitions' sounds. `f` is the 1080×1920 RGB frame (numpy,
  edit it in place or return a new one), `o` the short's second; `ctx` has roteiro, clock (`clock.out(live_s, k)`
  maps a live second into stretch k), W, H, CAM_H (the camera's half ends there), GAME_H, FPS, SR, VIDEOS, ROOT, work
  (the cache folder), partes (the reel's own pictures and renders: Videos\\Lives\\<live>\\Shorts\\Partes\\<slug>,
  the roteiro's name without the date; create it before writing), the helpers place, animate, ease, title_sprite and sound, and the channel's look: grotesk(size,
  weight) (Space Grotesk), plate(draw, x, y, w, h, fill) (the plate cut at 45°) and cores (klein, klein_escuro,
  klein_claro, branco, noite). Since 11-21 captions and titles are drawn in that look (Luan, three times: "mais
  elegante / atrativo e dentro da identidade visual do canal"); a module's own texts should be too, unless the joke
  is another look (a game's dialog box).

The sound is the live's mix (what the VOD plays) at -20 dBFS with the effects over it, then -14 LUFS.
"""
import argparse
import hashlib
import importlib.util
import json
import math
import multiprocessing
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
import clipe  # noqa: E402
from clipe import CAM_CROP, CAM_H, CONVERSA, GAME_H, H, PALCO, PALCO_RECORTE, W, caixa, ffmpeg, hd_camera, part_of  # noqa: E402
from cortes import camera_lag, camera_sound, material, offset, picture_lag  # noqa: E402
from edicao import FPS, SR, WORK, animate, ass_time, ease, pauses, place, plain, snap  # noqa: E402
from edicao import lowpass, svf_bandpass  # noqa: E402
from edicao import sfx as synth  # noqa: E402
from publicar import fora_do_ar  # noqa: E402
from windows import PARTES, VIDEOS, reel_parts, shorts_dir  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / ".claude" / "skills" / "short-editing" / "engine" / "fonts"
SFX = ROOT / ".claude" / "skills" / "short-editing" / "assets" / "sfx"
HEAVY = FONTS / "ArchivoBlack.ttf"
TERAPIA_BOX = (64, 64, 560, 315)  # his camera in the Terapia scene (matched against Câmera.mkv, 2026-11-12)
TERAPIA_PAGE = (286, 20, 890, 890)  # centred on "Respira." and the breathing circle, left of the chat
TERAPIA_HIDE = (0, 0, 360, 400)  # in that crop: his camera's box and the site's bar, covered
TERAPIA_FILL = 1000  # …with the live's background from x 1000 (between the text and the chat)
LANCE = (476, 0, 1389, 1080)  # Lance ruim's zoomed camera on the live, around his face
CONSULTORIO = (0, 140, 1030, 802)  # the therapist's Terapia (2026-12-01 on): his camera's box and the patient below it
# the Respiração scene since 2026-12: the circle with his camera and "Inspira…" under it, taken as the live showed them
RESPIRACAO = (465, 175, 990, 770)
# the Aula scene (seen on 2026-12-14's live): him cut out at the bottom left; the board and the desks beside him
AULA = (0, 550, 680, 530)
AULA_BAIXO = [560, 0, 1080, 1080]
DA_LIVE = {"lance": None, "consultorio": CONSULTORIO, "respiracao": RESPIRACAO, "aula": AULA}  # tops cropped from the live itself
CONSULTORIO_BAIXO = [1030, 0, 890, 1080]  # …and the rest of the scene: the diploma, the clock, the couch
CONVERSA_BOX = (*CONVERSA, 1280, 720)  # Conversa and Fim
CAMPEONATO_BOX = (40, 770, 480, 270)  # the Campeonato scene's camera, the whole camera at ×0.375 (2026-12-04's final)
VAR_BOX = (1344, 136, 512, 288)  # the VAR scenes
ESCURO = "0x001447"  # the live's dark blue (the booths' fill): behind a part of the live's screen
CAMERA_LAG = 0.017
ANTES = 4  # frames
QUADRO_MARGEM = 300  # "quadro": "camera" leaves this much Klein above and below, for the title and the captions
PAUSA = 0.25  # the shortest pause of his mic a stretch may start or end in
FOLGA = (0.2, 0.3)  # the quiet kept before his first word and after his last (editors: 150-250 ms in, 250-400 out)
LONGE = 0.1  # and an edge never closer than this to the speech on its other side
AJUSTE = 2.5  # how far an edge may move to reach a pause
TRANSICAO = (0.12, 0.2)  # a transition's seconds before and after its cut
OUTRO = PARTES / "Shorts" / "outro-editado.mp4"  # the site's call (montagem.py), after the short
OURO, FOGO, BRANCO = (255, 201, 60), (255, 106, 26), (255, 255, 255)
# The channel's identity (brand/README.md), as the live's captions and the thumbnails have it (Luan, 11-21: captions
# and texts "mais elegante / atrativo e dentro da identidade visual do canal"): Space Grotesk Bold, Branco, Klein
# claro for the word being said, dark Klein plates with two corners cut at 45° like the stream's camera frame.
GROTESK = ROOT / "brand" / "fonts" / "SpaceGrotesk.ttf"
KLEIN, KLEIN_DARK, KLEIN_CLARO, PAPER = (0, 47, 167), (0, 22, 84), (133, 167, 255), (244, 245, 247)
NOITE = (0, 20, 71)  # the live captions' plate (rgb(0 20 71 / 0.78) in torcida.html)
TITLE_Y = 1150  # the hook's title, on the game's half, above Shorts' bottom bar (y > 1248)


def frames(t):
    return int(round((t["ate"] - t["de"]) * FPS))


def bgr(c):
    return f"&H00{c[2]:02X}{c[1]:02X}{c[0]:02X}&"


# ---------------------------------------------------------------------------------------------------- the clock


class Clock:
    """Live seconds ↔ the short's, through the stretches played in order."""

    def __init__(self, trechos):
        # each stretch a whole number of frames, so the picture's pieces and the sound add up to the same length
        self.spans = [(t["de"], t["de"] + frames(t) / FPS) for t in trechos]
        self.starts = np.cumsum([0] + [b - a for a, b in self.spans]).tolist()
        self.length = self.starts[-1]

    def out(self, t, k=None):
        """The first stretch holding live second t (a teaser replaying a later stretch's seconds takes them), or
        stretch k's (an effect's "trecho": the same seconds played again later, 11-20)."""
        if k is not None:
            (a, b), o = self.spans[k], self.starts[k]
            return o + min(max(t, a), b) - a
        for (a, b), o in zip(self.spans, self.starts):
            if a - 0.02 <= t <= b + 0.02:  # a stretch's end as the roteiro wrote it, before rounding to frames
                return o + min(max(t, a), b) - a
        raise SystemExit(f"roteiro: {t} não está em nenhum trecho")

    def cut_after(self, o):
        """The first cut after short second o."""
        return next((s for s in self.starts[1:] if s > o + 1e-6), self.length)


# ---------------------------------------------------------------------------------------------------- sync, picture


def lower(t):
    default = {"terapia": "terapia", "consultorio": CONSULTORIO_BAIXO, "aula": AULA_BAIXO}.get(t["camera"], "jogo")
    return t.get("baixo", default)


def bordas(live, trechos):
    """Every stretch's edges moved onto a pause of his mic (Luan, 2026-11-12, on the diamante: "o fim da frase sempre
    cortava": 17 of its 20 edges, picked from whisper's word times, fell while he spoke). A start inside his speech
    moves back to where that speech began, an end forward to where it stops, up to AJUSTE s, keeping FOLGA of quiet;
    an edge already in a pause keeps at least that much, and LONGE from the speech on its other side. "seco": "de" | "ate" | true keeps an edge as written (a cut
    on the game alone). No pause near enough stops the run: the stretch has to change."""
    out, wrong = [], []
    for t in trechos:
        seco = t.get("seco", False)
        a0 = t["de"] - AJUSTE - 1
        quiet = [(p + a0, q + a0) for p, q in pauses(pcm(live, a0, t["ate"] - t["de"] + 2 * AJUSTE + 2,
                                                         stream="0:a:1", channels=1)[:, 0], shortest=PAUSA)]
        de, ate = t["de"], t["ate"]
        if seco not in (True, "de"):
            inside = next(((p, q) for p, q in quiet if p <= de <= q), None)
            if not inside:
                before = [(p, q) for p, q in quiet if q < de and de - q <= AJUSTE]
                inside = before[-1] if before else None
            if inside:
                p, q = inside
                de = min(max(min(de, q - FOLGA[0]), p + LONGE), q - min(LONGE, (q - p) / 2))
            else:
                wrong.append(f"{t['de']:.2f}: começa na fala, sem pausa {AJUSTE} s antes")
        if seco not in (True, "ate"):
            inside = next(((p, q) for p, q in quiet if p <= ate <= q), None)
            if not inside:
                after = [(p, q) for p, q in quiet if p > ate and p - ate <= AJUSTE]
                inside = after[0] if after else None
            if inside:
                p, q = inside
                ate = max(min(max(ate, p + FOLGA[1]), q - LONGE), p + min(LONGE, (q - p) / 2))
            else:
                wrong.append(f"{t['ate']:.2f}: termina na fala, sem pausa {AJUSTE} s depois")
        de, ate = round(de, 2), round(ate, 2)
        if (de, ate) != (t["de"], t["ate"]):
            print(f"  bordas na pausa: {t['de']:.2f}–{t['ate']:.2f} → {de:.2f}–{ate:.2f}")
        out.append(dict(t, de=de, ate=ate))
    if wrong:
        raise SystemExit("cortes no meio da fala:\n  " + "\n  ".join(wrong))
    return out


def synced(live, game, camera, table, trechos, work, fallback=CAMERA_LAG):
    """[(Jogo.mp4 second or None, Câmera.mkv second or None)] at each stretch's start, kept in sincronia.json.

    The game: measured on each stretch where the live shows it ("jogo"), over 24 s around it (from 8 s before), not
    over itself: a 2 s stretch on the VICTORY screen measured the game's picture 83 ms off, and 3 s of kills put the
    camera 67 ms off (2026-11-12). The game's sound offset and picture lag hold for a whole part of the recording (OBS's
    buffering), so every stretch with the game below takes its part's median.

    The camera: Câmera.mkv's sound against the live's mic places it (`camera_sound`, per stretch), then his head in the
    live against Câmera.mkv's gives the picture's lag (`camera_lag`, any of the scenes' boxes). Where that match is
    poor (a car or a costume over his head: every Rocket League stretch on 11-12), the best match of the roteiro's
    stretches stands in, or else `fallback` (0.017 s, measured on 11-11 in the VAR scene, q 0.998)."""
    cache = work / "sincronia.json"
    known = json.loads(cache.read_text()) if cache.exists() else {}
    measured = {}
    for t in trechos:
        if t["camera"] not in ("jogo", "campeonato") or lower(t) != "jogo":  # the game scene with the game closed (a browser, the menu)
            continue
        a, part = t["de"], part_of(table, t["de"])
        key = f"{a:.2f}-jogo"
        if key not in known:
            m = a - 8 if part_of(table, a - 8) == part else a
            shift, corr = offset(live, game, table, max(0.0, m - 10), 40)
            lag, q = picture_lag(live, game, m, shift, 24.0) if corr >= 0.3 else (0.0, 0.0)
            # a menu or a score screen can't be matched: the part's other stretches stand in for it
            known[key] = [shift, lag] if corr >= 0.3 and q >= 0.4 else None
            if known[key] is None:
                print(f"  {a:8.2f} jogo sem medida (som {corr:.2f}, imagem {q:.2f}): fica a da parte")
        if known[key]:
            measured.setdefault(part, []).append(tuple(known[key][:2]))
    sync = {part: tuple(np.median(np.array(v), axis=0)) for part, v in measured.items()}
    cams = {}
    for t in trechos:
        if t["camera"] in ("consultorio", "respiracao", "aula") or (t["camera"] == "lance" and lower(t) != "palco"):
            continue
        a = t["de"]
        key = f"{a:.2f}-camera"
        if key not in known:
            sound = camera_sound(live, camera, table, a)
            if sound is None:
                sys.exit(f"{a:.1f}: o som da câmera não bateu com o microfone da live")
            late, q = camera_lag(live, camera, table, a, min(8.0, t["ate"] - a + 4))
            known[key] = [sound, late, q]
        cams[a] = known[key]
    good = [(q, late) for _, late, q in cams.values() if late is not None and q >= 0.3]
    stand_in = max(good)[1] if good else fallback
    at = []
    for t in trechos:
        a, kind, part = t["de"], t["camera"], part_of(table, t["de"])
        j = c = None
        note = ""
        if lower(t) == "jogo":
            if part not in sync:
                sys.exit(f"{a}: nenhum trecho de jogo na mesma parte da gravação para sincronizar")
            shift, lag = sync[part]
            j = a + shift - lag
            note += f"jogo {shift:+.3f} − {lag:.3f}"
        if a in cams:
            sound, late, q = cams[a]
            used = late if late is not None and q >= 0.3 else stand_in
            c = a + sound - used
            note += f"  câmera {sound:+.3f} − {used:.3f}" + ("" if used == late else f" (rosto {q:.2f}: emprestado)")
        at.append((j, c))
        print(f"  {a:8.2f} {kind:8s} {lower(t) if isinstance(lower(t), str) else 'tela':8s} {note}")
    cache.write_text(json.dumps(known, indent=1))
    return at


def palco():
    """The lower half where there's no game: Klein brighter in the middle, darker at the edges, with the faint diagonal
    lattice of the live's backgrounds."""
    out = WORK / "palco-1080.png"
    if not out.exists():
        y, x = np.mgrid[0:GAME_H, 0:GAME_H].astype(np.float32) / GAME_H - 0.5
        glow = np.clip(1 - np.sqrt(x ** 2 + (y * 1.2) ** 2) * 1.5, 0, 1)[..., None]
        dark, klein = np.array((0, 20, 71), np.float32), np.array((0, 47, 167), np.float32)
        img = dark * (1 - glow) + klein * glow
        k = np.mgrid[0:GAME_H, 0:GAME_H]
        lattice = (((k[0] + k[1]) % 44 < 2) | ((k[0] - k[1]) % 44 < 2))[..., None]
        img = np.where(lattice, img * 0.9 + 255 * 0.1, img)
        Image.fromarray(img.astype(np.uint8)).save(out)
    return out


def piece(live, game, camera, t, jogo_at, cam_at, box, filtro=True, recorte=CAM_CROP):
    """ffmpeg's arguments (but the output) for one stretch's clean picture, 1080×1920 at 60 fps, no effects."""
    a, kind, below = t["de"], t["camera"], lower(t)
    # hd_camera's first frame comes with the costume half on (the booth in patches, seen at every cut of 12-13's and
    # 12-14's narrated reels): every input starts ANTES frames early and those are dropped at the end
    antes = ANTES if kind not in DA_LIVE and t.get("quadro") != "camera" and a > ANTES / FPS else 0
    a -= antes / FPS
    cam_at = cam_at - antes / FPS if cam_at is not None else None
    jogo_at = jogo_at - antes / FPS if jogo_at is not None else None
    n = (frames(t) + antes) / FPS + 0.25  # read a little more, keep exactly frames(t)
    inputs = ["-ss", f"{a:.3f}", "-t", f"{n:.3f}", "-i", str(live)]
    uses = {"live": [], "cam": []}
    if cam_at is not None:
        inputs += ["-ss", f"{cam_at:.3f}", "-t", f"{n:.3f}", "-i", str(camera)]
    if below == "jogo":
        inputs += ["-ss", f"{jogo_at:.3f}", "-t", f"{n:.3f}", "-i", str(game)]
    cam_in = "1:v" if cam_at is not None else None
    game_in = f"{inputs.count('-i') - 1}:v" if below == "jogo" else None
    graph = []
    if kind in DA_LIVE:
        lx, ly, lw, lh = DA_LIVE[kind] or LANCE
        uses["live"].append(f"crop={lw}:{lh}:{lx}:{ly},scale={W}:{CAM_H}:flags=lanczos[cam]")
    else:
        boxes = {"jogo": box, "conversa": CONVERSA_BOX, "terapia": TERAPIA_BOX, "var": VAR_BOX,
                 "campeonato": CAMPEONATO_BOX}
        if kind not in boxes:
            sys.exit(f"câmera desconhecida: {kind}")
        uses["live"].append(None)  # hd_camera's own input
        uses["cam"].append(None)
    if below == "jogo":
        graph.append(f"[{game_in}]crop={GAME_H}:{GAME_H}:{(1920 - GAME_H) // 2}:0[game]")
    elif below == "terapia":
        px, py, pw, ph = TERAPIA_PAGE
        hx, hy, hw, hh = TERAPIA_HIDE
        # the box's edge covered with plain background from the right of "Respira." (stripes, no text)
        uses["live"].append(f"split[l3][l4];[l3]crop={pw}:{ph}:{px}:{py}[p1];[l4]crop={hw}:{hh}:{TERAPIA_FILL}:"
                            f"{py + hy}[pb];[p1][pb]overlay={hx}:{hy},scale={GAME_H}:{GAME_H}:flags=lanczos[game]")
    elif below == "palco":
        # the live's Klein with its lattice, for the titles (his blurred camera there read as a ghost of his face)
        inputs += ["-loop", "1", "-framerate", str(FPS), "-t", f"{n:.3f}", "-i", str(palco())]
        graph.append(f"[{inputs.count('-i') - 1}:v]format=yuv420p[game]")
    else:
        x, y, w, h = below
        k = min(GAME_H / w, GAME_H / h)
        sw, sh = int(w * k) // 2 * 2, int(h * k) // 2 * 2
        uses["live"].append(f"crop={w}:{h}:{x}:{y},scale={sw}:{sh}:flags=lanczos[shot];"
                            f"color=c={ESCURO}:s={GAME_H}x{GAME_H}:r={FPS}[bg];"
                            f"[bg][shot]overlay={(GAME_H - sw) // 2}:{(GAME_H - sh) // 2}:shortest=1[game]")
    # each input split as many ways as it's used
    for name, src in (("live", "0:v"), ("cam", cam_in)):
        if not uses[name]:
            continue
        labels = [f"{name}{i}" for i in range(len(uses[name]))]
        graph.append(f"[{src}]" + (f"split={len(labels)}" + "".join(f"[{x}]" for x in labels) if len(labels) > 1
                                   else f"null[{labels[0]}]"))
        for label, use in zip(labels, uses[name]):
            if use is not None:
                graph.append(f"[{label}]{use}")
    if kind not in DA_LIVE:
        # in a framed live's game scene the box shows only the camera's middle: the short keeps to it (clipe.py)
        if kind == "jogo" and box == PALCO and recorte == CAM_CROP:
            recorte = PALCO_RECORTE
        graph.append(hd_camera(tuple(t.get("caixa", boxes[kind])), live="live0", camera="cam0", start=t["filtro_de"] + antes / FPS if t.get("filtro_de") else 0.0,
                                filtro=filtro, recorte=recorte).rstrip(";"))
    if t.get("quadro") == "camera":
        # the whole frame his sharp camera (Câmera.mkv, its "recorte" of the 1280×720, default its middle 640×720)
        # on the live's Klein: no lower half (2026-12-04, Luan: the cats' camera doubled below "ficou PODRE")
        x, y, w, h = t.get("recorte", (320, 0, 640, 720))
        k = min(W / w, (H - 2 * QUADRO_MARGEM) / h)
        sw, sh = int(w * k) // 2 * 2, int(h * k) // 2 * 2
        inputs += ["-loop", "1", "-framerate", str(FPS), "-t", f"{n:.3f}", "-i", str(palco())]
        # the crop is in 1280×720 whatever the file's size (1494×840 since 2026-12-25); start_time=0 repeats its
        # first frame back to the start, or the Klein alone shows for one frame
        graph[:] = [f"[1:v]crop=iw*{w}/1280:ih*{h}/720:iw*{x}/1280:ih*{y}/720,scale={sw}:{sh}:flags=lanczos,"
                    f"setsar=1,fps=60:start_time=0[c]",
                    f"[{inputs.count('-i') - 1}:v]scale={W}:{H},setsar=1[bg]",
                    f"[bg][c]overlay={(W - sw) // 2}:{t.get('quadro_y', (H - sh) // 2)}:shortest=1,fps=60,"
                    f"format=yuv420p[v]"]
        return [*inputs, "-filter_complex", ";".join(graph), "-map", "[v]", "-frames:v", str(frames(t)), "-an",
                "-c:v", "libx264", "-preset", "medium", "-crf", "16"]
    drop = f"trim=start_frame={antes},setpts=PTS-STARTPTS,fps=60," if antes else ""  # setpts forgets the rate (25)
    graph.append(f"[cam][game]vstack,fps=60,{drop}format=yuv420p[v]")
    return [*inputs, "-filter_complex", ";".join(graph), "-map", "[v]", "-frames:v", str(frames(t)), "-an",
            "-c:v", "libx264", "-preset", "medium", "-crf", "16"]


# ---------------------------------------------------------------------------------------------------- words, captions


def transcribe(live, trechos, work, roteiro):
    """Per stretch, [(live from, live to, word)] said inside it: each stretch heard on its own (cached), the words
    pulled out of the mic's pauses (whisper stretches a first word back over the silence), then the roteiro's
    fixes: "trocas" (a word everywhere), "corrigir" ([[start, text]], the start as --palavras prints it: one word,
    "" drops it) and "palavras" ([[from, to, text]]: words whisper missed)."""
    from shorts import words
    fixes, skip = roteiro.get("trocas", {}), roteiro.get("sem_legenda", [])
    fix_at = roteiro.get("corrigir", [])
    added = roteiro.get("palavras", [])
    out = []
    for t in trechos:
        a, b = t["de"] - 0.6, t["ate"] + 0.6
        cache = work / f"palavras-{a:.2f}-{b:.2f}.json"
        if roteiro.get("legenda_manual"):
            said = []
        elif cache.exists():
            said = json.loads(cache.read_text(encoding="utf-8"))
        else:
            said = [(x + a, y + a, w) for x, y, w in words(live, a, b)]
            cache.write_text(json.dumps(said, ensure_ascii=False), encoding="utf-8")
        quiet = [(p + a, q + a) for p, q in pauses(pcm(live, a, b - a, stream="0:a:1", channels=1)[:, 0])]
        fixed = []
        # "legenda_manual": the captions are the roteiro's "palavras" alone, written from a wider window's
        # transcription and checked by ear (12-04: whisper on a stretch alone heard "Casey", "Lisa", "Era você")
        for x, y, w in snap(said, quiet) if said else []:
            hit = next((text for at, text in fix_at if abs(at - x) < 0.015), None)
            if hit is not None:
                w = hit
            lead, core, tail = re.fullmatch(r"(\W*)(.*?)(\W*)", w).groups()
            for wrong, right in fixes.items():
                if core.casefold() == wrong.casefold():
                    w = lead + right + tail
            if w:
                fixed.append((x, y, w))
        fixed += [tuple(p) for p in added if a <= p[0] < b]
        out.append(spread(sorted((x, y, w) for x, y, w in fixed
                                 if t["de"] <= x < t["ate"] and not any(p <= x < q for p, q in skip))))
    return out


def spread(said):
    """Words whisper put on (almost) the same instant, spread over the time they took, by their length."""
    out, i = list(said), 0
    while i < len(out):
        j = i
        while j + 1 < len(out) and out[j + 1][0] - out[j][0] < 0.07:
            j += 1
        if j > i:
            start = out[i][0]
            end = out[j + 1][0] if j + 1 < len(out) else max(y for _, y, _ in out[i:j + 1])
            end = max(end, start + 0.12 * (j - i + 1))
            sizes = [len(w) + 1 for _, _, w in out[i:j + 1]]
            at = start
            for k, size in zip(range(i, j + 1), sizes):
                d = (end - start) * size / sum(sizes)
                out[k] = (at, at + d, out[k][2])
                at += d
        i = j + 1
    return out


_fonts = {}


def grotesk(size, weight=700):
    """Space Grotesk (a variable font) at a weight: 700 for captions and titles."""
    key = (int(size), weight)
    if key not in _fonts:
        f = ImageFont.truetype(str(GROTESK), int(size))
        f.set_variation_by_axes([weight])
        _fonts[key] = f
    return _fonts[key]


def plate(draw, x, y, w, h, fill, cut=None):
    """The brand's plate: two opposite corners cut at 45°, as the stream's camera frame (thumb.plate)."""
    c = cut if cut is not None else h * 0.28
    draw.polygon([(x + c, y), (x + w, y), (x + w, y + h - c), (x + w - c, y + h), (x, y + h), (x, y + c)], fill=fill)


class Legendas:
    """Word by word on the seam, three words at most, never across a cut, in the channel's look (since 11-21): a dark
    Klein plate cut at 45° holding the whole group (so it never jumps), the words appearing as they're said, the one
    being said in Branco popping in, the said ones in Klein claro (since 2026-12-31, Luan: Branco has more contrast
    on the plate, so it's the word "falando agora"; the other way round until then); a key word ("destaques") gets the thumbnails'
    Branco plate with Klein letters while it's said. Drawn on the frames in Python
    (Space Grotesk is a variable font, which libass can't set to Bold)."""
    SIZE, PAD_X, PAD_Y, GAP = 76, 30, 16, 20

    def __init__(self, said, keys, clock, ys=None):
        self.clock, self.ys = clock, ys or []
        groups, group = [], []
        for w in said:
            if group and (len(group) >= 3 or len(" ".join(x[2] for x in group + [w])) > 15
                          or w[0] - group[-1][1] > 0.35 or group[-1][2][-1] in ".?!,…"
                          or clock.cut_after(group[0][0]) <= w[0]):
                groups.append(group)
                group = []
            group.append(w)
        if group:
            groups.append(group)
        self.groups = []
        f = grotesk(self.SIZE)
        for n, g in enumerate(groups):
            end = min(g[-1][1] + 0.35, clock.cut_after(g[0][0]))
            if n + 1 < len(groups):
                end = min(end, groups[n + 1][0][0])
            words = [w.upper() for _, _, w in g]
            widths = [f.getlength(w) for w in words]
            self.groups.append({"start": g[0][0], "end": end, "starts": [x[0] for x in g], "words": words,
                                "widths": widths, "keys": [plain(w) in keys for _, _, w in g]})

    def draw(self, frame, o):
        g = next((g for g in self.groups if g["start"] <= o < g["end"]), None)
        if g is None:
            return
        f = grotesk(self.SIZE)
        asc, desc = f.getmetrics()
        th = asc + desc
        width = sum(g["widths"]) + self.GAP * (len(g["words"]) - 1) + 2 * self.PAD_X
        height = th + 2 * self.PAD_Y
        m = 40  # room around the plate for its shadow and a word popping past it
        img = Image.new("RGBA", (int(width) + 2 * m, int(height) + 2 * m))
        shadow = Image.new("RGBA", img.size)
        plate(ImageDraw.Draw(shadow), m, m + 6, width, height, (0, 0, 0, 120))
        img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(8)))
        d = ImageDraw.Draw(img)
        plate(d, m, m, width, height, NOITE + (228,))
        current = max(i for i, t in enumerate(g["starts"]) if t <= o)
        x = m + self.PAD_X
        for i, (word, w, key) in enumerate(zip(g["words"], g["widths"], g["keys"])):
            if i < current:
                d.text((x, m + self.PAD_Y), word, font=f, fill=KLEIN_CLARO)
            elif i == current:  # the word being said, popped in (118% → 100%)
                k = 1 + 0.18 * max(0.0, 1 - (o - g["starts"][i]) / 0.11)
                fs = grotesk(self.SIZE * k)
                sw, sh = fs.getlength(word), th * k
                tile = Image.new("RGBA", (int(sw) + 36, int(sh) + 20))
                dt = ImageDraw.Draw(tile)
                if key:
                    plate(dt, 2, 2, sw + 32, sh + 14, PAPER + (255,))
                    dt.text((18, 8), word, font=fs, fill=KLEIN)
                else:
                    dt.text((18, 8), word, font=fs, fill=PAPER)
                cx, cy = x + w / 2, m + self.PAD_Y + th / 2
                img.alpha_composite(tile, (max(0, int(cx - tile.width / 2)), max(0, int(cy - tile.height / 2))))
            x += w + self.GAP
        out = np.array(img)
        pop = min(1.0, (o - g["start"]) / 0.08)
        k = next((i for i, s in reversed(list(enumerate(self.clock.starts[:-1]))) if s <= g["start"] + 1e-6), 0)
        y = self.ys[k] if k < len(self.ys) and self.ys[k] is not None else CAM_H
        place(frame, out, W / 2, y, 0.92 + 0.08 * pop, pop)


def captions(said, keys, clock):
    """Word by word on the seam, three words at most: each word pops in gold with a fire glow when said, then stays
    white (key words fire and 12% bigger). Heavy capitals, a black edge and a soft shadow. Never across a cut."""
    groups, group = [], []
    for w in said:
        if group and (len(group) >= 3 or len(" ".join(x[2] for x in group + [w])) > 13 or w[0] - group[-1][1] > 0.35
                      or group[-1][2][-1] in ".?!,…" or clock.cut_after(group[0][0]) <= w[0]):
            groups.append(group)
            group = []
        group.append(w)
    if group:
        groups.append(group)
    events = []
    for n, group in enumerate(groups):
        end = min(group[-1][1] + 0.35, clock.cut_after(group[0][0]))
        if n + 1 < len(groups):
            end = min(end, groups[n + 1][0][0])
        key = [plain(w) in keys for _, _, w in group]
        for i, (start, _, _) in enumerate(group):
            until = group[i + 1][0] if i + 1 < len(group) else end
            if until - start < 0.02:
                continue
            at = f"{ass_time(start)},{ass_time(until)}"
            glow, face = [], []
            for j, (_, _, w) in enumerate(group):
                size = 112 if key[j] else 100
                pop = f"\\fscx{size * 1.32:.0f}\\fscy{size * 1.32:.0f}\\t(0,110,\\fscx{size}\\fscy{size})"
                still = f"\\fscx{size}\\fscy{size}"
                word = w.upper()
                if j == i:
                    glow.append(f"{{\\1a&HFF&\\3a&H40&\\4a&HFF&\\3c{bgr(FOGO)}\\bord22\\blur14{pop}}}{word}")
                    face.append(f"{{\\alpha&H00&\\c{bgr(OURO)}{pop}}}{word}")
                else:
                    glow.append(f"{{\\alpha&HFF&{still}}}{word}")
                    color = bgr(FOGO) if key[j] else bgr(BRANCO)
                    face.append(f"{{\\alpha&H{'00' if j < i else 'FF'}&\\c{color}{still}}}{word}")
            pos = f"{{\\an5\\pos({W // 2},{CAM_H})}}"
            events.append(f"Dialogue: 0,{at},Legenda,,0,0,0,,{pos}{' '.join(glow)}")
            events.append(f"Dialogue: 1,{at},Legenda,,0,0,0,,{pos}{' '.join(face)}")
    return f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Legenda,Archivo Black,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H70000000,0,0,0,0,100,100,0,0,1,9,5,5,30,30,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(events) + "\n"


def title_sprite(lines, size=118):
    """A title in the thumbnails' hook style (since 11-21): Space Grotesk Bold capitals, the first line Branco with a
    dark Klein edge and a soft shadow, each line after it Klein on the Branco plate cut at 45°."""
    lines = [line.upper() for line in lines]
    first = grotesk(size)
    rest = grotesk(size * 0.82)
    probe = ImageDraw.Draw(Image.new("L", (1, 1)))
    widths = [probe.textlength(lines[0], font=first)] + [probe.textlength(x, font=rest) + 56 for x in lines[1:]]
    if max(widths) > W - 120:  # a long line: the size that fits, never past the frame's edges
        return title_sprite(lines, int(size * (W - 120) / max(widths)))
    pad, edge = 40, max(6, int(size * 0.085))
    b1 = first.getbbox(lines[0])
    h1 = b1[3] - b1[1]
    boxes = [rest.getbbox(x) for x in lines[1:]]
    plates = [(b[3] - b[1]) + int(size * 0.34) for b in boxes]
    gap = int(size * 0.2)
    w = int(max(widths)) + 2 * pad
    h = h1 + sum(p + gap for p in plates) + 2 * pad + 16
    img = Image.new("RGBA", (w, h))
    shadow = Image.new("RGBA", (w, h))
    ds = ImageDraw.Draw(shadow)
    y = pad - b1[1]
    ds.text(((w - widths[0]) / 2 + 5, y + 8), lines[0], font=first, fill=(0, 0, 0, 170), stroke_width=edge,
            stroke_fill=(0, 0, 0, 170))
    yy = pad + h1 + gap
    for line, box, ph, lw in zip(lines[1:], boxes, plates, widths[1:]):
        plate(ds, (w - lw) / 2 + 5, yy + 8, lw, ph, (0, 0, 0, 150))
        yy += ph + gap
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(9)))
    d = ImageDraw.Draw(img)
    d.text(((w - widths[0]) / 2, y), lines[0], font=first, fill=PAPER, stroke_width=edge, stroke_fill=KLEIN_DARK)
    yy = pad + h1 + gap
    for line, box, ph, lw in zip(lines[1:], boxes, plates, widths[1:]):
        x0 = (w - lw) / 2
        plate(d, x0, yy, lw, ph, PAPER)
        d.text((x0 + 28, yy + (ph - (box[3] - box[1])) / 2 - box[1]), line, font=rest, fill=KLEIN)
        yy += ph + gap
    return np.array(img)


# ---------------------------------------------------------------------------------------------------- the effects


CTA = {"texto": "lives na ttv/muanlartins", "dura": 1.8, "y": 1190}


def simples(roteiro):
    """The roteiro with the simple style's defaults filled in (its own keys win)."""
    if roteiro.get("estilo") != "simples":
        return roteiro
    if roteiro.get("extra"):
        raise SystemExit('"estilo": "simples" não leva "extra": é corte, som e luz, só')
    trechos = [{"entrada": "seco", **t} for t in roteiro["trechos"]]
    return {"luz": True, "cta": {}, "jogo_ganho": 8, **roteiro, "trechos": trechos}


def cta_sprite(text):
    """The call as it's read on Twitch, in the brand's plate: small, lowercase, one line."""
    f = grotesk(54)
    a, d = f.getmetrics()
    w, h, m = f.getlength(text) + 64, a + d + 30, 24
    img = Image.new("RGBA", (int(w) + 2 * m, int(h) + 2 * m))
    plate(ImageDraw.Draw(img), m, m + 5, w, h, (0, 0, 0, 120))
    img = img.filter(ImageFilter.GaussianBlur(7))
    draw = ImageDraw.Draw(img)
    plate(draw, m, m, w, h, PAPER + (255,))
    draw.text((m + 32, m + 15), text, font=f, fill=KLEIN)
    return np.array(img)


MARCA = (300, 572, 780, 722)  # the channel's mark on the camera's background, in a "quadro": "camera" reel


def aviso_sprite(label, text):
    """palco.html's alert, drawn sharp: the mark, the label in Klein claro and the text in Branco."""
    with tempfile.NamedTemporaryFile(suffix=".png") as tmp:
        subprocess.run(["resvg", "-w", "300", str(ROOT / "brand/logo/mark.svg"), tmp.name], check=True)
        mark = Image.open(tmp.name).convert("RGBA")
    mark = mark.crop(mark.getbbox())
    small, size = grotesk(38, 500), 116
    while (big := grotesk(size)).getlength(text) > 700:
        size -= 2
    gap = 56
    w = mark.width + gap + max(big.getlength(text), small.getlength(label) + 3 * len(label))
    img = Image.new("RGBA", (int(w) + 8, 210))
    img.alpha_composite(mark, (0, (210 - mark.height) // 2))
    d, x = ImageDraw.Draw(img), mark.width + gap
    for c in label:
        d.text((x, 14), c, font=small, fill=KLEIN_CLARO)
        x += small.getlength(c) + 3
    d.text((mark.width + gap - 4, 122), text, font=big, fill=PAPER, anchor="lm")
    return np.array(img)


def sem_marca(f, alpha):
    """The background's mark faded out of the frame: the blue above and below it, blended across."""
    x0, y0, x1, y1 = MARCA
    a = cv2.GaussianBlur(f[y0 - 14:y0, x0:x1].mean(axis=0, keepdims=True).astype(np.float32), (41, 1), 0)
    b = cv2.GaussianBlur(f[y1:y1 + 14, x0:x1].mean(axis=0, keepdims=True).astype(np.float32), (41, 1), 0)
    k = np.linspace(0, 1, y1 - y0, dtype=np.float32)[:, None, None]
    side = np.clip(np.minimum(np.arange(x1 - x0), np.arange(x1 - x0)[::-1]) / 24, 0, 1)[None, :, None] * alpha
    f[y0:y1, x0:x1] = (f[y0:y1, x0:x1] * (1 - side) + (a * (1 - k) + b * k) * side).astype(np.uint8)


def chat_sprite(who, text):
    """The stand's balloon (torcida.html): the Branco plate cut at 45°, the login in Klein, the words in Noite."""
    name, body, lines = grotesk(40), grotesk(44, 500), [""]
    for word in text.split():
        if lines[-1] and body.getlength(f"{lines[-1]} {word}") > 880:
            lines.append("")
        lines[-1] = f"{lines[-1]} {word}".strip()
    w, h, m = max([name.getlength(who)] + [body.getlength(x) for x in lines]) + 72, 58 * len(lines) + 104, 24
    img = Image.new("RGBA", (int(w) + 2 * m, int(h) + 2 * m))
    plate(ImageDraw.Draw(img), m, m + 5, w, h, (0, 0, 0, 120), cut=28)
    img = img.filter(ImageFilter.GaussianBlur(7))
    d = ImageDraw.Draw(img)
    plate(d, m, m, w, h, PAPER + (255,), cut=28)
    d.text((m + 36, m + 20), who, font=name, fill=KLEIN)
    for i, line in enumerate(lines):
        d.text((m + 36, m + 70 + 58 * i), line, font=body, fill=NOITE)
    return np.array(img)


CINZA = (128, 131, 138)  # the note's card


def nota_final(nota, cta, alvo, work):
    """The "nota" card as a video with its sound: grey, its title small, his words in the captions' plate and the CTA.
    His voice gets one gain, toward the reel's own loudness (`alvo`, LUFS) as far as its peak allows."""
    audio, a, b = VIDEOS / nota["audio"], nota["de"], nota["ate"]
    length = b - a
    end = SimpleNamespace(starts=[0.0, length], cut_after=lambda o: length)
    legendas = Legendas([(x - a, y - a, w) for x, y, w in nota["palavras"]], set(), end, [H / 2])
    ground = np.full((H, W, 3), CINZA, np.uint8)
    f = grotesk(64)
    title = Image.new("RGBA", (int(f.getlength(nota["texto"])) + 8, sum(f.getmetrics()) + 8))
    ImageDraw.Draw(title).text((4, 4), nota["texto"], font=f, fill=PAPER)
    place(ground, np.array(title), W / 2, H / 2 - 190, 1.0, 1.0)
    call = cta_sprite(cta["texto"]) if cta else None
    cut = ["-ss", f"{a}", "-t", f"{length}", "-i", str(audio)]
    probe = subprocess.run(["ffmpeg", "-hide_banner", *cut, "-af", "ebur128=peak=true", "-f", "null", "-"],
                           capture_output=True, text=True).stderr
    probe = probe[probe.rindex("Summary:"):]
    loud = float(re.search(r"I:\s+(-?[\d.]+) LUFS", probe).group(1))
    top = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", probe).group(1))
    out = work / "nota.mp4"
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r",
                            str(FPS), "-i", "-", *cut, "-af", f"volume={min(alvo - loud, -1 - top):.2f}dB", "-c:v",
                            "libx264", "-crf", "14", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", str(out)],
                           stdin=subprocess.PIPE)
    for i in range(int(round(length * FPS))):
        o, frame = i / FPS, ground.copy()
        legendas.draw(frame, o)
        if cta and o >= length - cta["dura"]:
            place(frame, call, W / 2, cta["y"], 1.0, min(1.0, (o - length + cta["dura"]) / 0.18))
        enc.stdin.write(frame.tobytes())
    enc.stdin.close()
    if enc.wait():
        raise SystemExit("a nota não renderizou")
    return out


def luz_mapa():
    """How much of the light each pixel keeps: all of it in the middle, 78% at the corners."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((x - W / 2) / (W * 0.75)) ** 2 + ((y - H / 2) / (H * 0.68)) ** 2)
    return (1 - 0.22 * np.clip(d - 0.45, 0, 0.55) / 0.55)[..., None].astype(np.float32)


# the light's curve: a gentle S, so the picture gains contrast without crushing the dark arenas
LUZ_CURVA = np.array([255 * (v + 0.045 * math.sin(2 * math.pi * (v - 0.5)) + 0.012) for v in np.linspace(0, 1, 256)],
                     np.float32).clip(0, 255)


def transitions(trechos, clock):
    """[(short second of the cut, kind)]: each stretch's "entrada" ("whip", the default: the frame swept sideways
    with motion blur, out and back in; "zoom": punched in and out with a white flash; "flash"; "seco": a plain cut)."""
    return [(o, t.get("entrada", "whip")) for o, t in zip(clock.starts[1:], trechos[1:])
            if t.get("entrada", "whip") != "seco"]


def transition_sounds(cuts):
    """Their sounds, by short second: a whoosh peaking on the cut (synth's peaks 62% into it), a hit on a zoom's."""
    out = []
    for o, kind in cuts:
        if kind == "whip":
            out.append((o - 0.42 * 0.62, "whoosh", -10))
        elif kind == "zoom":
            out += [(o - 0.26 * 0.62, "whoosh_curto", -12), (o, "hit", -12)]
        else:
            out.append((o, "pop", -14))
    return out


class Effects:
    def __init__(self, roteiro, clock, trechos=()):
        def at(item, key):  # an item's live second in the short, in its own "trecho" when it names one
            return clock.out(item[key], item.get("trecho"))
        self.cuts = transitions(trechos, clock) if trechos else []
        self.impacts = [dict(i, em=at(i, "em")) for i in roteiro.get("impactos", [])]
        self.zooms = [dict(z, de=at(z, "de"), ate=at(z, "ate")) for z in roteiro.get("zoom", [])]
        self.titles = [{"de": at(t, "de"), "ate": at(t, "ate"), "anim": "fade" if roteiro.get("estilo") == "simples" else "slam",
                        "y": t.get("y", TITLE_Y),
                        "sprite": title_sprite(t["linhas"], t.get("tamanho", 118))}
                       for t in ([roteiro["titulo"]] if roteiro.get("titulo") else []) + roteiro.get("rotulos", [])]
        self.avisos = [dict(a, de=at(a, "de"), ate=at(a, "ate"), sprite=aviso_sprite(a["rotulo"], a["texto"]))
                       for a in roteiro.get("avisos", [])]
        self.chat = [dict(c, de=at(c, "de"), ate=at(c, "ate"), sprite=chat_sprite(c["quem"], c["texto"]))
                     for c in roteiro.get("chat", [])]
        self.luz = luz_mapa() if roteiro.get("luz") else None
        self.cta = None
        if roteiro.get("cta") not in (None, False):
            c = {**CTA, **roteiro["cta"]}
            self.cta = dict(c, de=clock.length - c["dura"], sprite=cta_sprite(c["texto"]))
        self.blurs = [dict(b, de=at(b, "de"), ate=at(b, "ate")) for b in roteiro.get("borrar", [])]
        self.stickers = []
        for st in roteiro.get("figurinhas", []):
            def load(path, h=st["altura"]):
                im = np.array(Image.open(VIDEOS / path).convert("RGBA"))
                return cv2.resize(im, None, fx=h / im.shape[0], fy=h / im.shape[0], interpolation=cv2.INTER_AREA)
            k = st.get("trecho")
            self.stickers.append({"de": at(st, "de"), "ate": at(st, "ate"), "anim": "pop", "x": st["x"], "y": st["y"],
                                  "base": load(st["arquivo"]),
                                  "trocas": [(clock.out(a, k), clock.out(b, k), load(path))
                                             for a, b, path in st.get("trocas", [])]})

    def zoom(self, o, where):
        z, center = 1.0, ((W / 2, CAM_H * 0.45) if where == "camera" else (W / 2, GAME_H / 2))
        for p in self.zooms:
            if p["onde"] == where and p["de"] <= o < p["ate"]:
                z = 1 + (p["z"] - 1) * ease((o - p["de"]) / (p["ate"] - p["de"]))
                center = tuple(p.get("centro", center))
        for i in self.impacts:
            if i.get("chute") and i.get("onde", "tudo") in (where, "tudo") and o >= i["em"]:
                z *= 1 + i["chute"] * math.exp(-(o - i["em"]) / 0.09)
            punch = i.get("soco")
            if punch and i.get("onde", "tudo") in (where, "tudo"):
                x = o - i["em"]
                up, hold, down = punch.get("entra", 5) / FPS, punch.get("segura", 0.4), punch.get("sai", 15) / FPS
                k = (ease(x / up) if 0 <= x < up else 1.0 if up <= x < up + hold
                     else 1 - ease((x - up - hold) / down) if up + hold <= x < up + hold + down else 0.0)
                z *= 1 + (punch["z"] - 1) * k
                if k > 0 and punch.get("centro"):
                    center = tuple(punch["centro"])
        return z, center

    def shake(self, o):
        dx = dy = 0.0
        for i in self.impacts:
            x = o - i["em"]
            if 0 <= x < 0.6 and i.get("tremor"):
                a = i["tremor"] * math.exp(-x / 0.12)
                dx += a * math.sin(2 * math.pi * 19 * x + 1.3)
                dy += a * math.cos(2 * math.pi * 23 * x)
        return dx, dy

    def flash(self, o, where):
        color, alpha = (255, 255, 255), 0.0
        for i in self.impacts:
            x = o - i["em"]
            if i.get("flash") and 0 <= x < 0.9 and i.get("onde", "tudo") in (where, "tudo"):
                a = i.get("forca", 0.5) * min(1, x / 0.03 + 0.4) * math.exp(-x / i.get("flash_tau", 0.16))
                if a > alpha:
                    color = (255, 236, 205) if i["flash"] == "quente" else (255, 255, 255)
                    alpha = a
        return color, alpha

    def transition(self, f, o):
        """The cut's sweep: u climbs to 1 at the cut (accelerating out) and falls back to 0 after (easing in)."""
        before, after = TRANSICAO
        for c, kind in self.cuts:
            x = o - c
            if not -before <= x < after:
                continue
            u = ((x + before) / before) ** 2 if x < 0 else (1 - x / after) ** 2
            if kind == "whip":
                dx = -0.5 * W * u if x < 0 else 0.5 * W * u  # out to the left, in from the right
                m = np.float32([[1, 0, dx], [0, 1, 0]])
                f[:] = cv2.warpAffine(f, m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT101)
                k = 1 + int(140 * u)
                if k > 1:
                    f[:] = cv2.blur(f, (k, 1))
            elif kind == "zoom":
                z = 1 + 0.2 * u
                m = np.float32([[z, 0, (1 - z) * W / 2], [0, z, (1 - z) * H / 2]])
                f[:] = cv2.warpAffine(f, m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT101)
                k = 1 + int(24 * u)
                if k > 1:
                    f[:] = cv2.blur(f, (k, k))
            if kind in ("zoom", "flash"):
                a = (0.55 if kind == "zoom" else 0.85) * math.exp(-abs(x) / 0.05)
                f[:] = (f.astype(np.float32) * (1 - a) + 255 * a).astype(np.uint8)
        return f

    extra = None  # (module, ctx) of the roteiro's "extra"
    legendas = None  # the captions, drawn last

    def hook(self, name, f, o):
        if self.extra and hasattr(self.extra[0], name):
            out = getattr(self.extra[0], name)(f, o, self.extra[1])
            if out is not None:
                f[:] = out
        return f

    def frame(self, f, o):
        self.transition(f, o)
        dx, dy = self.shake(o)
        for y0, y1, where in ((0, CAM_H, "camera"), (CAM_H, H, "jogo")):
            z, (cx, cy) = self.zoom(o, where)
            if abs(z - 1) > 1e-3 or dx or dy:
                z *= 1 + (abs(dx) + abs(dy)) / 400  # the shake never shows the frame's edge
                m = np.float32([[z, 0, (1 - z) * cx + dx], [0, z, (1 - z) * cy + dy]])
                f[y0:y1] = cv2.warpAffine(f[y0:y1], m, (W, y1 - y0), flags=cv2.INTER_LINEAR,
                                          borderMode=cv2.BORDER_REFLECT101)
        for y0, y1, where in ((0, CAM_H, "camera"), (CAM_H, H, "jogo")):
            color, a = self.flash(o, where)
            if a > 0.004:
                f[y0:y1] = (f[y0:y1].astype(np.float32) * (1 - a) + np.array(color, np.float32) * a).astype(np.uint8)
        for b in self.blurs:  # other players' names (a scoreboard in the game's square): never readable
            if b["de"] <= o < b["ate"]:
                x, y, w, h = b["x"], b["y"], b["w"], b["h"]
                f[y:y + h, x:x + w] = cv2.GaussianBlur(f[y:y + h, x:x + w], (0, 0), 14)
        for i in self.impacts:
            x = o - i["em"]
            if i.get("choque") and 0 <= x < i["choque"]:
                # electrocuted: the half flickers between its negative and a cold electric glare, two frames each
                y0, y1 = {"camera": (0, CAM_H), "jogo": (CAM_H, H)}.get(i.get("onde", "tudo"), (0, H))
                part = f[y0:y1].astype(np.float32)
                if int(x * FPS) // 2 % 2 == 0:
                    part = 255 - part
                    part = part * 0.75 + np.array((40, 170, 255), np.float32) * 0.25
                else:
                    part = np.clip(part * 1.25 + np.array((10, 40, 90), np.float32), 0, 255)
                f[y0:y1] = part.astype(np.uint8)
        if self.luz is not None:
            f[:] = (LUZ_CURVA[f] * self.luz).astype(np.uint8)
        self.hook("antes", f, o)
        for st in self.stickers:
            if st["de"] - 0.1 <= o <= st["ate"] + 0.5:
                scale, alpha, lift = animate(st, o)
                sprite, bump = st["base"], 1.0
                for a, b, im in st["trocas"]:
                    if a <= o < b:  # the other picture, popping a little as it comes in
                        sprite, bump = im, 1 + 0.1 * math.exp(-(o - a) / 0.05)
                breathe = 1 + 0.025 * math.sin(2 * math.pi * 2.5 * (o - st["de"]))
                place(f, sprite, st["x"], st["y"] + lift, scale * bump * breathe, alpha)
        for a in self.avisos + self.chat:
            if a["de"] <= o < a["ate"]:
                u = ease(min(1.0, (o - a["de"]) / 0.2, (a["ate"] - o) / 0.2))
                if "rotulo" in a:
                    sem_marca(f, u)
                place(f, a["sprite"], W / 2, a.get("y", 645 if "rotulo" in a else 260) + 20 * (1 - u), 1.0, u)
        for title in self.titles:
            if title["de"] - 0.1 <= o <= title["ate"] + 0.5:
                scale, alpha, lift = animate(title, o) if title["anim"] != "fade" else (
                    1.0, min(1.0, max(0.0, (o - title["de"]) / 0.12 + (title["de"] == 0)),
                             max(0.0, 1 - (o - title["ate"]) / 0.15)), 0)
                place(f, title["sprite"], W / 2, title["y"] + lift, scale, alpha)
        self.hook("depois", f, o)
        if self.cta and o >= self.cta["de"]:
            u = min(1.0, (o - self.cta["de"]) / 0.18)
            place(f, self.cta["sprite"], W / 2, self.cta["y"] + 24 * (1 - ease(u)), 1.0, u)
        if self.legendas:
            self.legendas.draw(f, o)
        return f


# ---------------------------------------------------------------------------------------------------- the sound


def pcm(path, a=None, n=None, stream="0:a:0", channels=2):
    args = ["ffmpeg", "-v", "error"] + (["-ss", f"{a:.3f}", "-t", f"{n:.3f}"] if a is not None else [])
    raw = subprocess.run(args + ["-i", str(path), "-map", stream, "-ac", str(channels), "-ar", str(SR), "-f", "f32le",
                                 "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, channels).copy()


def peak1(x):
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def sound(name):
    if isinstance(name, np.ndarray):  # an "extra" module's own sound
        return name.astype(np.float32)
    if name.endswith(".wav"):  # a file, from the home folder (~/…) or the repo: a voice the recording lacks
        x = pcm(Path(name).expanduser() if name.startswith("~") else ROOT / name, stream="0:a:0", channels=1)[:, 0]
        return x / (np.abs(x).max() + 1e-9)
    if name == "pix":  # pix.html's chime (two sines, G5 then D6), heard only on the stream's track 5
        out = np.zeros(int(0.7 * SR), np.float32)
        for i, f in enumerate((784, 1175)):
            t = np.arange(int(0.5 * SR)) / SR
            env = np.where(t < 0.02, t / 0.02, np.exp(-(t - 0.02) / 0.07))
            out[int(i * 0.14 * SR):][:len(t)] += (np.sin(2 * np.pi * f * t) * env).astype(np.float32)
        return peak1(out)
    if name == "bloop":  # a bubble: a short sine gliding up, for a fish's mouth (11-19)
        t = np.arange(int(0.11 * SR)) / SR
        x = np.sin(2 * np.pi * np.cumsum(260 * (1100 / 260) ** np.minimum(1, t / 0.07)) / SR)
        return (x * np.minimum(1, t / 0.003) * np.exp(-t * 32)).astype(np.float32)
    rng = np.random.default_rng(11)
    if name == "zap":  # electrocution (11-20, "choque de realidade"): a mains buzz stuttering, with crackle
        t = np.arange(int(0.9 * SR)) / SR
        buzz = np.sign(np.sin(2 * np.pi * 110 * t)) * 0.5 + np.sin(2 * np.pi * 330 * t) * 0.3
        stutter = (np.sin(2 * np.pi * 13 * t + 2 * np.sin(2 * np.pi * 3 * t)) > -0.2).astype(np.float32)
        crackle = svf_bandpass(rng.standard_normal(len(t)).astype(np.float32), np.full(len(t), 3500.0), 0.7)
        crackle *= (rng.random(len(t)) < 0.02).astype(np.float32) * 6 + 0.3
        x = (buzz * stutter + crackle) * np.minimum(1, t / 0.01) * np.minimum(1, (0.9 - t) / 0.15)
        return peak1(np.tanh(1.5 * x))
    if name == "apito":  # a slide whistle falling: "a gente caiu" (11-20)
        t = np.arange(int(1.0 * SR)) / SR
        f = 1700 * (320 / 1700) ** (t / 1.0) * (1 + 0.015 * np.sin(2 * np.pi * 6 * t))
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.15 * np.sin(4 * np.pi * np.cumsum(f) / SR)
        breath = svf_bandpass(rng.standard_normal(len(t)).astype(np.float32), f, 4.0) * 0.08
        return peak1((x + breath) * np.minimum(1, t / 0.03) * np.minimum(1, (1.0 - t) / 0.2))
    if name == "bonk":  # a cartoon knock on a head: a hollow wooden tone and a click (11-20)
        t = np.arange(int(0.3 * SR)) / SR
        tone = np.sin(2 * np.pi * np.cumsum(560 * np.exp(-t * 3) + 300) / SR) * np.exp(-t * 18)
        click = svf_bandpass(rng.standard_normal(len(t)).astype(np.float32), np.full(len(t), 2500.0), 1.0)
        return peak1(np.tanh(1.3 * (tone + click * np.exp(-t * 200))))
    if name == "coro":  # an "aaah" from a choir, a major chord swelling (11-20: the cat held up like a trophy)
        t = np.arange(int(2.0 * SR)) / SR
        x = np.zeros_like(t)
        for f0 in (220.0, 277.18, 329.63, 440.0, 554.37):
            for voice in range(3):
                vib = 1 + 0.006 * np.sin(2 * np.pi * (5 + voice * 0.4) * t + voice)
                ph = 2 * np.pi * np.cumsum(f0 * (1 + (voice - 1) * 0.004) * vib) / SR
                x += sum(np.sin(k * ph) / k for k in range(1, 9))
        x = svf_bandpass(x.astype(np.float32), np.full(len(t), 800.0), 1.2) + 0.5 * svf_bandpass(
            x.astype(np.float32), np.full(len(t), 1200.0), 2.0)
        env = np.minimum(1, t / 0.35) * np.minimum(1, (2.0 - t) / 0.6)
        return peak1(x * env)
    if name == "laser":  # laser eyes (11-20, "hoje eu acordei diferente"): a beam humming, then a falling zap
        t = np.arange(int(0.8 * SR)) / SR
        f = 1400 * (220 / 1400) ** (t / 0.8)
        x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR) * 0.4
        return peak1(lowpass(x.astype(np.float32), 5000) * np.minimum(1, t / 0.01) * np.exp(-t * 2.5))
    path = SFX / f"{name}.mp3"
    if path.exists():
        x = pcm(path, stream="0:a:0", channels=1)[:, 0]
        return x / (np.abs(x).max() + 1e-9)
    return synth(name)


def sob_a_voz(mic, dip=6.0):
    """The game's gain per sample while he talks: down `dip` dB, in ~80 ms and back in ~350 ms."""
    win = SR // 100
    n = len(mic) // win + 1
    level = np.sqrt((np.pad(mic[:, 0], (0, n * win - len(mic))).reshape(n, win) ** 2).mean(axis=1))
    k, out = 0.0, np.zeros(n, np.float32)
    for i, talking in enumerate(level > 0.01):  # -40 dBFS: his voice sits at -25, the mic's silence under -60
        k += (talking - k) * (0.12 if talking else 0.03)
        out[i] = k
    db = -dip * np.interp(np.arange(len(mic)) / win, np.arange(n), out)
    return (10 ** (db / 20)).astype(np.float32)[:, None]


def beep(length):
    """TV's censor tone, 1 kHz, `length` seconds."""
    t = np.arange(int(length * SR)) / SR
    return (np.sin(2 * np.pi * 1000 * t) * np.clip(np.minimum(t, length - t) / 0.005, 0, 1)).astype(np.float32)


def mixdown(live, trechos, clock, sons, extra=(), som_padrao=None, jogo_ganho=0, game=None, at=None, beeps=()):
    """The live's mix per stretch (15 ms fades at the cuts), its loud parts at -20 dBFS, the effects over it ("sons"
    by live second, `extra` by the short's: the transitions')."""
    chunks = []
    for i, ((a, b), t) in enumerate(zip(clock.spans, trechos)):
        n = int(round((b - a) * SR))
        g = 10 ** (t.get("jogo_ganho", jogo_ganho) / 20)

        def sem_palavrao(x):
            """`x` silent under each beep, with 5 ms edges."""
            s = a + np.arange(len(x)) / SR
            for c, d in beeps:
                x = x * np.clip(np.maximum(c - s, s - d) / 0.005, 0, 1)[:, None].astype(np.float32)
            return x

        def do_jogo():
            if t.get("jogo_arquivo"):
                return pcm(game, at[i][0] + a - t["de"], b - a, stream="0:a:0") * g
            return pcm(live, a, b - a, stream="0:a:2") * g
        # "som": "jogo" takes the recording's game track (3) alone: a play whose talk over it is about something
        # else (2026-11-30: a goal while he told a story from school); "mudo" none: an "extra" module's own picture
        # and sound there (a montage retimed from other seconds)
        # "eu" his mic and the game's tracks (2 and 3), without Discord's and the browser's (2026-12-04, Luan: the
        # friends' voices out of a reel, "focar só na minha track de áudio")
        som = t.get("som", som_padrao)
        if som == "mudo":
            x = np.zeros((n, 2), np.float32)
        elif som == "eu":
            mic, jogo = sem_palavrao(pcm(live, a, b - a, stream="0:a:1")), do_jogo()
            k = min(len(mic), len(jogo))
            if g != 1:
                jogo = jogo[:k] * sob_a_voz(mic[:k])
            x = mic[:k] + jogo[:k]
        elif som == "mic":  # his voice alone (under a slowed replay of the game: its sound would be out of step)
            x = sem_palavrao(pcm(live, a, b - a, stream="0:a:1"))
        else:
            x = do_jogo() if som == "jogo" else sem_palavrao(pcm(live, a, b - a, stream="0:a:0"))
        x = x[:n]
        x = np.pad(x, ((0, n - len(x)), (0, 0)))
        x *= 10 ** (t.get("ganho", 0) / 20)  # "ganho": dB on this stretch's sound (the game alone is quieter than his voice)
        f = int(0.015 * SR)
        ramp = np.linspace(0, 1, f, dtype=np.float32)[:, None]
        x[:f] *= ramp
        x[-f:] *= ramp[::-1]
        chunks.append(x)
    mix = np.concatenate(chunks)
    win = int(0.05 * SR)
    rms = np.sqrt((mix.mean(axis=1)[: len(mix) // win * win].reshape(-1, win) ** 2).mean(axis=1))
    mix *= 0.1 / (np.percentile(rms, 90) + 1e-9)
    peak = 0.1 * 2.8  # speech's typical peak at that level: the effects' gains are set against it, as in edicao.py
    extra = list(extra) + [(clock.out(c), beep(d - c), -5) for c, d in beeps]
    # a sound may end with {"trecho": k}: placed in that stretch when its seconds are played twice (a teaser)
    placed = [(clock.out(t, next((h["trecho"] for h in how if isinstance(h, dict)), None)), name, gain,
               *[h for h in how if not isinstance(h, dict)]) for t, name, gain, *how in sons] + extra
    for o, name, gain, *how in placed:
        s = sound(name) * peak * 10 ** (gain / 20)
        o -= len(s) / SR if how and how[0] == "fim" else 0
        i = int(round(o * SR))
        if i < 0:
            s, i = s[-i:], 0
        s = s[: len(mix) - i]
        mix[i:i + len(s)] += s[:, None]
    return mix


# ---------------------------------------------------------------------------------------------------- the run


def desenha_parte(fx, k, first, last, work):
    """Frames [first, last) of limpo.mp4 with the effects on, into parte-<k>.mp4; how many came out."""
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", "limpo.mp4", "-vf",
                            f"trim=start_frame={first}:end_frame={last},setpts=PTS-STARTPTS", "-fps_mode", "passthrough", "-f", "rawvideo",
                            "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, cwd=work)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", str(FPS), "-i", "-", "-vf", f"ass=legendas.ass:fontsdir={FONTS}", "-c:v", "libx264",
                            "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", f"parte-{k}.mp4"],
                           stdin=subprocess.PIPE, cwd=work)
    n, size = first, W * H * 3
    while n < last and len(buf := dec.stdout.read(size)) == size:
        enc.stdin.write(fx.frame(np.frombuffer(buf, np.uint8).reshape(H, W, 3).copy(), n / FPS).tobytes())
        n += 1
    enc.stdin.close()
    dec.kill()
    if enc.wait():
        raise SystemExit(f"parte {k}: o ffmpeg falhou")
    return n - first


def desenha(fx, frames, work, parts):
    """The effects over every frame, in `parts` processes (1 with an "extra" module, which may keep state between
    frames), joined into video.mp4."""
    edges = [round(frames * k / parts) for k in range(parts + 1)]
    jobs = [(fx, k, edges[k], edges[k + 1], work) for k in range(parts)]
    if parts == 1:
        counts = [desenha_parte(*jobs[0])]
    else:
        with multiprocessing.get_context("fork").Pool(parts, initializer=cv2.setNumThreads, initargs=(2,)) as pool:
            counts = pool.starmap(desenha_parte, jobs)
    if any(c != j[3] - j[2] for c, j in zip(counts[:-1], jobs)):
        raise SystemExit(f"faltaram quadros no meio: {counts}")
    (work / "partes.txt").write_text("".join(f"file 'parte-{k}.mp4'\n" for k in range(parts)))
    ffmpeg("-f", "concat", "-safe", "0", "-i", "partes.txt", "-c", "copy", "video.mp4", cwd=work)
    return sum(counts)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("roteiro")
    ap.add_argument("--palavras", action="store_true")
    args = ap.parse_args()
    fora_do_ar()
    roteiro = simples(json.loads(Path(args.roteiro).read_text(encoding="utf-8")))
    live, game, camera, table = material(roteiro)
    slug = Path(args.roteiro).stem  # kept apart: the stretch loop below reuses the name `args`
    work = WORK / f"destaque-{slug}"
    work.mkdir(parents=True, exist_ok=True)
    trechos = bordas(live, roteiro["trechos"])
    nota, nota_cta = roteiro.get("nota"), None
    if nota and roteiro.get("cta") not in (None, False):  # the call closes the card, not the reel
        nota_cta, roteiro["cta"] = {**CTA, **roteiro["cta"]}, False
    clock = Clock(trechos)
    heard = transcribe(live, trechos, work, roteiro)
    if args.palavras:
        for t, said, (a, _), start in zip(trechos, heard, clock.spans, clock.starts):
            print(f"— {t['de']}–{t['ate']} ({t['camera']})")
            for x, y, w in said:
                print(f"  {x:8.2f} {y:8.2f}  [{start + x - a:6.2f}]  {w}")
        return
    print("sincronia (o Live.mp4 é o relógio):")
    at = synced(live, game, camera, table, trechos, work, roteiro.get("camera_lag", CAMERA_LAG))
    box = caixa(roteiro["live"], roteiro.get("jogo"))  # the game scenes' camera box in that live (brand/twitch/obs.py)
    pieces, novas = [], []
    for t, (j, c) in zip(trechos, at):
        args = piece(live, game, camera, t, j, c, box, t.get("filtro", roteiro.get("filtro", True)),
                     tuple(t.get("camera_recorte", roteiro.get("camera_recorte", CAM_CROP))))
        # named by its recipe: a changed stretch, sync or filter is a new file, so nothing needs deleting
        out = work / f"{t['camera']}-{t['de']:.2f}-{hashlib.sha1(repr(args).encode()).hexdigest()[:8]}.mp4"
        if not out.exists() and out not in [o for _, o in novas]:
            novas.append((args, out))
        pieces.append(out)

    def corta(nova):  # written aside and renamed, so a failed render never leaves a broken piece
        ffmpeg(*nova[0], str(nova[1].with_suffix(".tmp.mp4")))
        nova[1].with_suffix(".tmp.mp4").rename(nova[1])
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(corta, novas))
    (work / "lista.txt").write_text("".join(f"file '{p.name}'\n" for p in pieces))
    ffmpeg("-f", "concat", "-safe", "0", "-i", "lista.txt", "-c", "copy", "limpo.mp4", cwd=work)

    # each word placed in its own stretch: a stretch may replay the live's seconds of another (the hook's teaser)
    said = [(o, min(o + y - x, clock.cut_after(o)), w)
            for (a, _), start, s, t in zip(clock.spans, clock.starts, heard, trechos) if t.get("som") not in ("jogo", "mudo")
            for x, y, w in s for o in [start + x - a]]
    (work / "legendas.ass").write_text(captions([], set(), clock), encoding="utf-8")  # the captions are drawn below
    fx = Effects(roteiro, clock, trechos)
    fx.legendas = Legendas(said, {plain(k) for k in roteiro.get("destaques", [])}, clock,
                           [t.get("legenda_y") for t in trechos])
    extra_sounds = []
    if roteiro.get("extra"):
        path = ROOT / roteiro["extra"]
        spec = importlib.util.spec_from_file_location(f"extra_{path.stem.replace('-', '_')}", path)
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        ctx = SimpleNamespace(roteiro=roteiro, clock=clock, W=W, H=H, CAM_H=CAM_H, GAME_H=GAME_H, FPS=FPS, SR=SR,
                              VIDEOS=VIDEOS, ROOT=ROOT, work=work,
                              partes=reel_parts(roteiro["live"], slug), place=place, animate=animate, ease=ease,
                              title_sprite=title_sprite, sound=sound, grotesk=grotesk, plate=plate,
                              cores={"klein": KLEIN, "klein_escuro": KLEIN_DARK, "klein_claro": KLEIN_CLARO,
                                     "branco": PAPER, "noite": NOITE})
        if hasattr(module, "setup"):
            module.setup(ctx)
        fx.extra = (module, ctx)
        extra_sounds = [(o, name, gain) for o, name, gain in module.sons(ctx)] if hasattr(module, "sons") else []
    frames = int(round(clock.length * FPS))
    n = desenha(fx, frames, work, 1 if roteiro.get("extra") else int(os.environ.get("PARTES", 4)))
    if n < frames - len(trechos):  # the last part short: a stretch came out with fewer frames
        raise SystemExit(f"faltaram quadros no fim: {n} de {frames}")
    print(f"  {n} quadros, {n / FPS:.2f} s")

    mix = mixdown(live, trechos, clock, roteiro.get("sons", []), transition_sounds(fx.cuts) + extra_sounds
                  + ([(fx.cta["de"], "pop", -16)] if fx.cta else []),
                  roteiro.get("som"), roteiro.get("jogo_ganho", 0), game, at, roteiro.get("beeps", []))
    (work / "som-cru.f32").write_bytes(mix.astype(np.float32).tobytes())
    raw = ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "som-cru.f32"]
    probe = subprocess.run(["ffmpeg", "-hide_banner", *raw, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
                            "-f", "null", "-"], capture_output=True, text=True, cwd=work).stderr
    m = json.loads(probe[probe.rindex("{"):probe.rindex("}") + 1])
    norm = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:"
            f"linear=true,aresample=192000,alimiter=limit=0.7:attack=1:release=80:level=false,aresample=48000")
    alvo = -14.0  # what the reel comes out at, LUFS
    if roteiro.get("linear"):
        # "linear": true raises the whole by one gain, toward -14 LUFS as far as the true peak allows (-1 dBTP), and
        # nothing else: no limiter, no compression. loudnorm with peaks too high for one gain falls back to its dynamic
        # mode and pumps the quiet parts up, and a limiter in front of it squashed his shouts (2026-12-13, oito-a-nove:
        # "COMPLETAMENTE ESTOURADO", then "não faz nada no áudio da minha voz")
        probe = subprocess.run(["ffmpeg", "-hide_banner", *raw, "-af", "ebur128=peak=true", "-f", "null", "-"],
                               capture_output=True, text=True, cwd=work).stderr
        tail = probe[probe.rindex("Summary:"):]
        i_in = float(re.search(r"I:\s+(-?[\d.]+) LUFS", tail).group(1))
        tp_in = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", tail).group(1))
        gain = min(-14 - i_in, -1 - tp_in)
        norm, alvo = f"volume={gain:.2f}dB", i_in + gain
    out = shorts_dir(roteiro["live"]) / f"{roteiro['live']} destaque - {roteiro['nome']}.mp4"
    out.parent.mkdir(parents=True, exist_ok=True)
    if nota or roteiro.get("outro", False):  # the site's call after it (11-12 to 11-20 by default; Luan dropped it 11-20)
        # the levelled sound written whole first: loudnorm holds ~3 s back, and muxing it with the video under
        # -shortest dropped them (11-12: the Diamante's and the ace's last 3 s before the outro came out silent)
        ffmpeg("-y", *raw, "-af", norm, "-c:a", "pcm_s16le", "som.wav", cwd=work)
        ffmpeg("-y", "-i", "video.mp4", "-i", "som.wav", "-i",
               str(nota_final(nota, nota_cta, alvo, work) if nota else OUTRO), "-filter_complex",
               f"[0:v]fps={FPS},format=yuv420p,setsar=1[a];[2:v]fps={FPS},format=yuv420p,setsar=1[b];"
               f"[1:a]aresample={SR},aformat=sample_fmts=fltp:channel_layouts=stereo,"
               f"apad,atrim=0:{n / FPS:.6f}[x];"
               f"[2:a]aresample={SR},aformat=sample_fmts=fltp:channel_layouts=stereo[y];"
               "[a][x][b][y]concat=n=2:v=1:a=1[v][o]", "-map", "[v]", "-map", "[o]", "-c:v", "libx264", "-preset",
               "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags",
               "+faststart", str(out), cwd=work)
    else:
        ffmpeg("-i", "video.mp4", *raw, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", norm, "-c:a", "aac",
               "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(out), cwd=work)
    if isinstance(roteiro.get("capa"), dict):  # drawn in the lives' thumbnail style (capa.py)
        import capa
        capa.compose(roteiro)
    else:  # a frame of the short
        cover = clock.out(roteiro["capa"]) if "capa" in roteiro else 0
        ffmpeg("-ss", f"{cover:.3f}", "-i", str(out), "-frames:v", "1", "-q:v", "2",
               str(out.with_name(out.stem + " (capa).jpg")))
    print(out)


if __name__ == "__main__":
    main()
