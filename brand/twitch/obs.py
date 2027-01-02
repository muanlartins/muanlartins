"""Writes the OBS scene collection for the stream: the overlays in public/stream/ as browser sources,
laid out with the camera and the game, and transicao.webm as the stinger.

    python3 brand/twitch/obs.py [stinger path] [alerts URL] > muanlartins.json
    python3 brand/twitch/obs.py --apply --dry-run    # what --apply would add
    python3 brand/twitch/obs.py --apply              # adds what's new to Windows' OBS (close OBS first)

The stinger path is where transicao.webm sits on the streaming machine (OBS plays stingers from local
files only). The alerts URL is the Twitch Alerts Box's browser source (Creator Dashboard → Alerts →
Copy); it carries a token, so it is passed in rather than kept here, and without it the scenes have no
alerts. Import with Scene Collection → Import. Devices and the canvas below are Luan's OBS setup.

--apply merges instead of replacing: it adds to the collection OBS already has (and its secrets: the alerts URL,
the overlays' keys) only what's missing here — sources, scenes, items in existing scenes, transitions, hotkeys
not yet bound — and never changes or removes anything, but for the hotkeys in RETIRED, which it unbinds, the items in
RETIRED_ITEMS, the scenes in RETIRED_SCENES, the sources in RETIRED_SOURCES and the transitions in RETIRED_TRANSITIONS,
which it takes out, the settings in FILTER_SETTINGS, SOURCE_SETTINGS and SYNC, which it makes sure of, the place of the
items in PLACED in each scene, the order of each scene's items (`em_ordem`), "Lance ruim", which it makes a layer once (`layer`), and Terapia's room, which it puts
under the camera filters once (`na_sala`). It also turns the profiles'
Replay Buffer off, copies the sound effects (brand/twitch/sons/) next to the stinger and adds the "Efeitos", "Filtros" and "Anúncios" docks (and takes out the ones in RETIRED_DOCKS). OBS must
be closed: it rewrites these files when it exits.
"""
import copy
import json
import re
import shutil
import subprocess
import sys
import time
import uuid
from pathlib import Path

from obs_shorts import CAMERA_CROP, camera_framing

ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SITE = "https://muanlartins.com.br/stream"
FOLDER = "C:/Users/muanl/Documents/muanlartins-obs"
STINGER = ARGS[0] if ARGS else f"{FOLDER}/transicao.webm"
# With --apply, the alerts are the source OBS already has (its URL stays there): the new scenes just place it.
FROM_OBS = "(o do OBS)"
ALERTS = ARGS[1] if len(ARGS) > 1 else FROM_OBS if "--apply" in sys.argv else None
# The sounds' triggers play a file with no sound from here, next to the stinger (`--apply` copies it).
SOUNDS = f"{FOLDER}/sons"
# Rocket League's window, matched by executable (priority 2) so a title change doesn't lose it.
ROCKET_LEAGUE = "Rocket League (64-bit, DX11, Cooked):LaunchUnrealUWindowsClient:RocketLeague.exe"
VALORANT = "VALORANT  :UnrealWindow:VALORANT-Win64-Shipping.exe"
CAMERA = "Camera (NVIDIA Broadcast):"
MIC = "{0.0.1.00000000}.{1bd84196-0816-4f00-8c22-a2b3950b995a}"
# OBS's base canvas, the size of Luan's monitor and of the stream. The overlays are laid out at 1920×1080 and
# scale themselves to it.
CANVAS = (1920, 1080)
K = CANVAS[0] / 1920

# OBS enums: alignment flags (left 1, right 2, top 4, bottom 8) and bounds types.
TOP_LEFT = 5
# Audio tracks, recorded side by side for editing: everything, the microphone alone, the game alone, Discord alone.
# Track 5, "Live", is what the stream sends: everything plus the goal narrator, which stays out of the recording.
# (The profile streams track 5 and records 1 to 4: Settings → Output → Streaming/Recording.)
TRACK_ALL, TRACK_MIC, TRACK_GAME, TRACK_DISCORD, TRACK_LIVE = 1, 2, 4, 8, 16
EVERYWHERE = TRACK_ALL | TRACK_LIVE
MONITOR_AND_OUTPUT = 2
BOUNDS_NONE, BOUNDS_SCALE_INNER, BOUNDS_SCALE_OUTER = 0, 2, 3


def source(kind, name, settings, **extra):
    return {"id": kind, "versioned_id": kind, "name": name, "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, name)),
            "settings": settings, "enabled": True, "flags": 0, "mixers": EVERYWHERE, "volume": 1.0, "balance": 0.5,
            "muted": False, "monitoring_type": 0, "sync": 0, "hotkeys": {}, "private_settings": {}, **extra}


def browser(name, page, restart=False):
    return source("browser_source", name, {"url": f"{SITE}/{page}", "width": CANVAS[0], "height": CANVAS[1], "fps_custom": True,
                                            "fps": 60, "restart_when_active": restart, "shutdown": False, "css": ""})


def item(src, i, pos=(0, 0), bounds=None, crop=(0, 0, 0, 0), scale_filter="disable", visible=True):
    """A scene item at `pos`; with `bounds`, the source is scaled to fill that box and cropped to it;
    `crop` (left, top, right, bottom) cuts the source first; `scale_filter` is OBS's (area, bicubic…); `visible`
    False keeps it hidden until something shows it.
    Both are in the overlays' 1920×1080 pixels. OBS 31+ reads the *_rel fields (relative to the canvas,
    in units of half its height, from its centre); the absolute ones are written too, for older versions."""
    (x, y), (w, h) = [v * K for v in pos], [v * K for v in bounds or (0, 0)]
    half = CANVAS[1] / 2
    return {"name": src["name"], "source_uuid": src["uuid"], "id": i, "visible": visible, "locked": False,
            "pos": {"x": x, "y": y}, "pos_rel": {"x": (x - CANVAS[0] / 2) / half, "y": (y - half) / half},
            "rot": 0.0, "scale": {"x": 1.0, "y": 1.0}, "scale_rel": {"x": 1.0, "y": 1.0},
            "scale_ref": {"x": CANVAS[0], "y": CANVAS[1]}, "align": TOP_LEFT,
            "bounds_type": BOUNDS_SCALE_OUTER if bounds else BOUNDS_NONE, "bounds_align": 0, "bounds_crop": bool(bounds),
            "bounds": {"x": w, "y": h}, "bounds_rel": {"x": w / half, "y": h / half},
            "crop_left": round(crop[0] * K), "crop_top": round(crop[1] * K), "crop_right": round(crop[2] * K),
            "crop_bottom": round(crop[3] * K),
            "scale_filter": scale_filter,
            "blend_method": "default", "blend_type": "normal", "private_settings": {}}


def scene(name, *items):
    return source("scene", name, {"id_counter": len(items), "custom_size": False,
                                  "items": [item(src, i + 1, **opts) for i, (src, opts) in enumerate(items)]})


# The VAR kept the last 20 s of the game's file until 2026-11-24, when Luan retired it ("não acho que ele esteja
# funcionando bem") with OBS's own Replay Buffer (`apply` turns that one off in the profiles). Since 2026-12-03 Rocket
# League's keeps the last LANCE_S for the post-credits (the day's plays): the Partidas dock saves it a moment after each
# of our goals and our team's saves, as "Lance <date> <time> jogo.mkv" in Videos (scripts/lances.py serves them). It goes
# through the same encoder as the game's file, so no encoder more, only memory (~80 MB). The other games keep none.
LANCE_S = 12
LANCES = {"replay_buffer": True, "replay_duration": LANCE_S,
          "replay_filename_formatting": "Lance %CCYY-%MM-%DD %hh-%mm-%ss jogo"}
SEM_REPLAY = {"replay_buffer": False}
# The Source Record files' encoder, light (2026-11-18): the RTX 4070 has one video encoder, and each 1080p60 encode at
# OBS's default p5 took ~21-24% of it; with the stream, the recording, two "Gravar jogo" and the camera's, the live lost
# 26.7% of its frames to encoding lag. Measured per 1080p60 encode (ffmpeg's h264_nvenc, CQP 22): p5 21%, p4 13%,
# p3 8%, p1/p2 6%. At CQP the passes, the look-ahead and AQ buy little (they steer a bitrate there isn't), so these go
# p4, single pass; the stream keeps p5 with its passes. OBS's NVENC (obs_nvenc_*_tex) reads "preset" and
# "adaptive_quantization": the old encoder's "preset2" and "psycho_aq" were never read, so p5 was only the default.
ENCODER_LEVE = {"preset": "p4", "multipass": "disabled", "lookahead": False, "adaptive_quantization": False}


# The game's file in AV1 since 2026-11-27 (the main recording too, the profile's RecEncoder): a 3h live wrote ~200 GB in
# H.264 and C:'s SSD slowed to ~20 MB/s as it filled, freezing the game late in the lives. Measured on a live's
# Rocket League: NVENC AV1 at the same CQP (OBS multiplies AV1's by 4) 56% of the size, the encoder's load the same
# (~17% at p4). The RLR studio plays it in the browser (HEVC it might not). The camera's stays H.264 (8 GB a live).
SOURCE_RECORD_AV1 = {"encoder": "nvenc_av1", "profile": "main"}


# Where OBS records, the recordings HD since 2026-12-11 (scripts/windows.py has why): the profile's RecFilePath and these
# Source Record filters (the game's, its Lances, the camera's).
VIDEOS = "D:\\Videos"
# The games' own file and its plays' clips go to C:'s SSD since 2027-01-01 (scripts/windows.py's JOGO has why); the
# stream's recording and the camera stay on the HD.
JOGO = "C:\\Users\\muanl\\Videos\\Live-hoje"


# The game also goes to a file of its own while recording, without camera or overlays (the Source Record plugin), for
# vertical shorts and commented videos; with its own sound. CQP 22: it's material for cuts, and space adds up daily.
def capture(name, window=None, replay=SEM_REPLAY):
    """A game's window, or (no `window`) whatever game is fullscreen in front: OBS's "any fullscreen application"."""
    what = {"capture_mode": "window", "window": window, "priority": 2} if window else {"capture_mode": "any_fullscreen"}
    return source("game_capture", name, {**what, "capture_cursor": False, "allow_transparency": False, "capture_audio": True},
                  mixers=EVERYWHERE | TRACK_GAME, filters=[
        source("source_record_filter", "Gravar jogo", {
            "record_mode": 3, "path": JOGO, "filename_formatting": "%CCYY-%MM-%DD %hh-%mm-%ss jogo",
            "rec_format": "mkv", "rate_control": "CQP", "cqp": 22, "keyint_sec": 2,
            "different_audio": False, **SOURCE_RECORD_AV1, **ENCODER_LEVE, **replay}),
    ])


game = capture("Rocket League", ROCKET_LEAGUE, replay=LANCES)
# The game louder (2026-12-11): on the 12-11 live Rocket League sat at -44 LUFS, peaking at -28 dBFS, 14 dB under his
# voice before the voice went up 8 dB (the Microfone's Compressor below); +9 dB keeps it ~13 dB under, room to spare.
GAME_GAIN = source("gain_filter", "Volume do jogo", {"db": 9.0})
game["filters"].insert(0, GAME_GAIN)
# Valorant's scenes have their own capture (a source can't share a scene's name, hence not just "Valorant"), overlays
# and crowd, with ?jogo=valorant (the record from scripts/valorant.py, the chat under the killfeed); the camera goes
# on top, over the minimap (Luan's choice), so its frame is ?altura=cima. Made by hand on 2026-11-08, as here.
valorant = capture("Captura · Valorant", VALORANT)
# Any other game (Luan, 2026-11-14): one scene for them all, "Diversos + chat", with nothing of a game's own: no rank
# or record (palco.html?jogo=diversos) and a stand that cheers no goals or rounds (?jogo=diversos).
# Its capture takes whatever game is fullscreen or borderless in front, so a new game needs no setup (a windowed one
# is picked in the capture's properties).
# Celeste needs nothing more here: its overlay (jogo=diversos) shows the chapter and its numbers by itself while the
# game's mod is connected (celeste.js, scripts/celeste-mod/), and the Filtros dock's "Celeste" follows the game.
various = capture("Captura · Diversos")
# Stays on between scenes, so switching to one with the camera doesn't wait for it to start. Off the air it's off
# altogether since 2026-11-20: the Efeitos dock presses its Activate/Deactivate button as the stream and the recording
# start and stop (cameraSoNoAr in efeitos.html), so OBS left open doesn't keep the webcam and its lamp on.
# It also goes to a file of its own at native resolution while recording (the Source Record plugin), with the
# microphone for syncing it to the main recording. That filter starts off, and the dock turns it on only once the camera
# is open (on with the camera off, it crashed OBS as the stream started: 2026-12-03 and 12-04).
camera = source("dshow_input", "Câmera", {"video_device_id": CAMERA, "last_video_device_id": CAMERA,
                                         "deactivate_when_not_showing": False}, filters=[
    camera_framing(source),
    source("source_record_filter", "Gravar câmera", {
        "record_mode": 3, "path": VIDEOS, "filename_formatting": "%CCYY-%MM-%DD %hh-%mm-%ss câmera",
        "rec_format": "mkv", "encoder": "nvenc", "rate_control": "CQP", "cqp": 18, "keyint_sec": 2, "profile": "high",
        "different_audio": True, "audio_source": "Microfone", **ENCODER_LEVE}, enabled=False),
])
# One scene per game, always with the chat (Luan, 2026-11-10: the scenes without it, "Jogo" and "Valorant", are gone,
# and Rocket League's is "RL + chat"). The overlays' sources keep the names they had.
# Every game is framed since 2026-11-23, as Celeste's scene was the day before (Luan: "copiar isso pros outros jogos",
# one layout, and room for the stand): the game shrunk to 1600×900 at (320, 0), and palco.html the Klein ground around
# it, with a column on the left (Pix's call and goal, the chat, the keyboard and the mouse, the camera) and a band under
# the game (the game's plate and numbers, the stand). Nothing over the game but the moments. Until then the camera, the
# chat and the stand sat over the game (jogo.html, which the commented videos keep), Valorant's camera on its minimap.
# The keyboard and the mouse (?teclas=1, from scripts/teclas.ps1; ErikMD's idea, 2026-11-20) are over the camera;
# ?jogo= picks the game's keys and its plate.
game_chat_overlay = browser("Overlay · Jogo + chat", "palco.html?teclas=1")
# Conversa: the camera, the Pix call and the minigames beside it, the topic, and the stand along the bottom (2026-12-04,
# in the chat's place; torcida.html as a copy inside the page, ?cena=conversa: no key, no sound).
chat_overlay = browser("Overlay · Conversa", "conversa.html")
valorant_chat_overlay = browser("Overlay · Valorant + chat", "palco.html?jogo=valorant&teclas=1")
various_chat_overlay = browser("Overlay · Diversos + chat", "palco.html?jogo=diversos&teclas=1")
# Who's talking in the Discord call (leila_m_30's idea, 2026-12-11; voz.html): each member as their character, the mouth
# moving with their voice, from the voice bridge on the stream PC (scripts/voz/voz.mjs, server-sent events on
# 127.0.0.1:8799). It shows only while someone is in the call: in the game scenes in the game's top left corner, in
# Conversa between the minigames' box and the stand (?lugar=conversa). Discord's own sound stays the hidden item it is
# there (HIDDEN): Luan switches it on for a call.
call_in_game = browser("Overlay · Call", "voz.html")
call_in_talk = browser("Overlay · Call · Conversa", "voz.html?lugar=conversa")
# In Campeonato (Luan, 2026-12-11: "os comentaristas do discord devem aparecer na cena do campeonato também") the call
# is campeonato.html's own booth (voz.html in an iframe over his camera's plate), so its screens make room for it; the
# source of its own it had that day is retired (RETIRED_ITEMS, RETIRED_SOURCES).
# The podcast (the same idea): a 3D studio with whoever is in the call at a round table, their characters talking with
# their voices, and a director cutting and gliding between shots (podcast.html). Discord's sound is on there.
podcast = browser("Tela · Podcast", "podcast.html")
# The Festa (2026-12-17; leila_m_30's idea, kept a surprise until Luan showed it with 100 followers): a 3D house with the
# whole torcida in it, the chat's online ones ringed, Luan walking his character from the Sala dock's Festa tab and the
# activities (sinuca, piscina, DJ…) taken from the chat or the dock (festa.html). Its sounds (the Parabéns, the pizza's
# moto) go to the stream and to his headphones. The baked rooms come from /personagens/festa/casa/.
party = browser("Tela · Festa", "festa.html")
party["settings"]["reroute_audio"] = True
party.update(monitoring_type=MONITOR_AND_OUTPUT)
# The Cinema (2026-12-12; Luan: "um 'cinema' pra visualização de algum conteúdo, uma cena fixa, que a gente pode
# customizar pra quando houver conteúdos especiais a serem assistidos"; it took the place of the RLCS co-stream's three
# scenes, RLCS, RLCS · Estúdio and RLCS · Pré-jogo, of 2026-12-11, retired below): a 3D cinema on the whole screen
# (cinema.html), the content on its screen (a Twitch channel, a YouTube video, any page, or what OBS shows under it),
# the chat seated in the rows in front of it, a session's poster under the camera, and its "fita" (a motion-design
# pre-show, public/stream/fitas/) played on the screen before the content. The Sala dock's Cinema tab
# (cinema/painel.js) picks the session and its step and drives the fita. The content's sound and the page's own go to the stream and to Luan's
# headphones. "Cinema · Janela" (Brave's window) sits hidden under the page at the screen, for content no page can
# embed: the content "obs" (his browser) leaves the screen clear for it, and the Sala dock's Cinema tab shows it and
# Brave's sound ("Navegador") then.
cinema = browser("Tela · Cinema", "cinema.html")
cinema["settings"]["reroute_audio"] = True
cinema.update(monitoring_type=MONITOR_AND_OUTPUT)
cinema_window = source("window_capture", "Cinema · Janela", {"window": "Brave:Chrome_WidgetWin_1:brave.exe", "method": 2,
                                                             "cursor": False, "client_area": True})
SCREEN_AT = {"pos": (32, 32), "bounds": (1408, 792), "scale_filter": "bicubic", "visible": False}
# The same window in the Aula's projector (2026-12-18), under "Tela · Aula" at the picture's box on the whiteboard
# (aula.html's box from the desks, which it writes to `aula:projetor:cena`); the Sala dock's Aula tab shows it while the
# projector shows "Meu navegador" (and puts it there itself in an OBS without it). The games' captures too since
# 2026-12-29 (Luan: "compartilhar o jogo ali"), hidden until the dock picks one, and moved when the camera goes up to
# the board.
PROJECTION_AT = {"pos": (639, 79), "bounds": (782, 449), "scale_filter": "bicubic", "visible": False}
in_cinema = {"pos": (1472, 32), "bounds": (416, 234)}
in_games = {"pos": (44, 40), "bounds": (384, 216)}  # jogos.html's #camera
in_ring = {"pos": (1472, 814), "bounds": (416, 234)}  # the Ringue's, under the scorebug's reach
# The Teatro (2026-12-18; Luan, through the Oficina: "um momento da fofoca… alguém do chat entra em destaque pra contar
# uma novidade", then "como um teatro mesmo, parecido com a cena do cinema, com um palco de madeira e holofotes"): a
# small theatre in 3D (teatro.html), the chat seated with their backs to us; "!fofoca <texto>" queues a viewer, who
# walks on stage under the spots with the line on a card, and the house votes "!riu" or "!tomate" (confetti, or the
# performer red all over). The Sala dock's Teatro tab (teatro/painel.js) runs it. The camera where the Cinema's is,
# its frame drawn by the page; the page's sounds (drum roll, laughs, splats, boos) to the stream and his headphones.
theatre = browser("Tela · Teatro", "teatro.html")
theatre["settings"]["reroute_audio"] = True
theatre.update(monitoring_type=MONITOR_AND_OUTPUT)


def stand(name, page):
    """The crowd, over the game overlay; the dock sends it the goals and saves. Its sound is the goal narrator: on the
    stream only, and in Luan's headphones."""
    crowd = browser(name, page)
    crowd["settings"]["reroute_audio"] = True
    crowd.update(mixers=TRACK_LIVE, monitoring_type=MONITOR_AND_OUTPUT)
    return crowd


crowd = stand("Torcida", "torcida.html")
# The live captions where there's no stand (Luan, 2026-12-15: "em todo lugar possível"): legendas.html, one source on
# top of those scenes, a band low in the middle; Jogo's stand, Conversa's copy of it and campeonato.html draw their own.
# On with the Partidas dock's "Legendas ao vivo", and by themselves while a Twitch ad break runs (the Anúncios dock).
captions = browser("Legendas", "legendas.html")
captions["settings"]["fps"] = 30
CAPTIONS_IN = {"Começando", "Sorteio", "Terapia", "Aula", "Oficina", "Tribunal", "Podcast", "Cinema", "Teatro", "Análise", "Ringue", "Jogos", "Festa", "Respiração", "Já volto", "Fim"}
valorant_crowd = stand("Torcida · Valorant", "torcida.html?jogo=valorant")
various_crowd = stand("Torcida · Diversos", "torcida.html?jogo=diversos")
# Celeste's overlay (Luan, 2026-11-22, made during its first live), the first framed one: Celeste's 320×180 five
# screen pixels to each in the 1600×900 (OBS's Area filter keeps them whole from a 1920×1080 window too: six to five).
# Diversos' without the keyboard. It had its own scene, "Celeste + chat · Diversos", until 2026-11-24; now it's
# Celeste in Jogo (below), on Diversos' capture.
celeste_overlay = browser("Overlay · Celeste + chat", "palco.html?jogo=celeste")
# Where the game scenes put the game, the stand (its page draws it in palco.html's whole band under the game, 336 to
# 1904, since 2026-12-01; moved 348 px right until then, beside the game's plate and numbers) and the camera, as tall
# as the old 480×270, so Luan is as big, cropped at the sides.
GAME_AT = {"pos": (320, 0), "bounds": (1600, 900), "scale_filter": "area"}
STAND_AT = {"pos": (0, 0)}
in_frame = {"pos": (16, 774), "bounds": (288, 270)}
# Live Pix: the band and the goal, over everything; its sound is the Pix voices, like the crowd's. One source in
# every scene that has the game or the talk, so an alert never plays twice: in Conversa (where a Pix "entre partidas"
# usually plays) it's cropped to the band and set on the camera's lower third, shrunk to its width (1024 since
# 2026-11-20). In the game scenes the page moves its call and goal into palco.html's column by itself (it knows the
# scene's name).
pix = browser("Pix", "pix.html")
pix["settings"]["reroute_audio"] = True
# Page permission 2 (read user information), so pix.html asks OBS for the scene on screen when it loads: with OBS's
# default it learned it only from the next scene change, and until then put its corner outside the game scenes' column
# (wider, over the game and the chat's top; seen 2026-11-24).
pix["settings"]["webpage_control_level"] = 2
pix.update(mixers=TRACK_LIVE, monitoring_type=MONITOR_AND_OUTPUT)
# The Pix's rain (chuva.html, 2026-12-11; Luan: Pix are rare, so "na tela cheia em todo canto… um evento digno"): the
# whole screen, over everything in every scene that has the Pix (it's the last item, so on top), its sound like the
# Pix's. pix.html tells it when a Pix plays (`pix:chuva` in the storage the sources share); between Pix it draws nothing.
rain = browser("Chuva de Pix", "chuva.html")
rain["settings"]["reroute_audio"] = True
rain.update(mixers=TRACK_LIVE, monitoring_type=MONITOR_AND_OUTPUT)
# Where the talk scenes show pix.html: only its alert band (top: 132, centred), from x 410, where the call and the
# goal at its top left have ended (from 320 their edge showed as a sliver).
PIX_BAND = (410, 110, 410, 660)
pix_in_talk = (pix, {"pos": (64, 360), "crop": PIX_BAND, "bounds": (1024, 289)})
# Restarts when shown, so its drawing starts over each time the scene goes live. No countdown (Luan, 2026-11-06).
starting = browser("Tela · Começando", "intervalo.html?tela=comecando", restart=True)
back = browser("Tela · Já volto", "intervalo.html?tela=volto")
# The end of the live, "Fim" (encerramento.html, 2026-12-12; Luan: the credits, the post-credits and the goodbye
# "deveriam virar uma coisa só"): the camera at the top left (704×396 at 64, 64) through both acts, the day's best
# plays and then the goodbye (who was here with their numbers as viewers, a two-minute countdown, !tchau, the lights
# out). Until then three scenes, each switching to the next: Fim's credits (creditos.html, 2026-11-10), Pós-créditos
# (poscreditos.html, 2026-12-03) and Tchau (tchau.html, 2026-12-05), RETIRED_SCENES and RETIRED_SOURCES below. Page
# permission 5 (all): at the end it stops the stream and the recording, only while Fim is still on air. Starts over
# each time it goes on air.
end = browser("Tela · Encerramento", "encerramento.html", restart=True)
end["settings"]["webpage_control_level"] = 5
# The day's plays (jogadas.html, 2026-12-12): one player UNDER the camera in the scenes that show them, Fim and
# Campeonato, told what to play by the page over the camera (public/stream/jogadas.js; inside Campeonato's page they
# froze, and the post-credits' camera flickered through the hole cut over them). Clear while nothing plays. Its sound
# through OBS, in Luan's headphones too. Page permission 2: it obeys only the scene on air. UNDER keeps it there.
plays = browser("Tela · Jogadas", "jogadas.html")
plays["settings"].update(reroute_audio=True, webpage_control_level=2)
plays.update(mixers=EVERYWHERE, monitoring_type=MONITOR_AND_OUTPUT)
# Since 2026-12-13 OBS plays them itself (Luan's OK, after the Campeonato post-game's plays froze again in the browser
# while the post-credits' played smoothly): jogadas.html, given the websocket's password (WEBSOCKET_PASSWORD_IN), steers
# this media source, right under it, with each clip's last seconds made one file with its sound by scripts/lances.py
# (`/lances/obs/…`, over HTTP from localhost:8126, given as a local file: as a network input OBS "reconnects" at each
# clip's end and plays it again). Its sound on every track and in Luan's headphones, as the page's.
plays_video = source("ffmpeg_source", "Jogadas · Vídeo", {"is_local_file": True, "local_file": "", "looping": False,
                                                         "restart_on_activate": False, "close_when_inactive": False,
                                                         "clear_on_media_end": True, "hw_decode": True,
                                                         "speed_percent": 125, "buffering_mb": 4},
                     mixers=EVERYWHERE, monitoring_type=MONITOR_AND_OUTPUT)
# Twitch's Alerts Box, drawn by brand/twitch/alertas/: a band 168 px tall, centred in the source.
ALERTS_SIZE = (1100, 200)
alerts = ALERTS and source("browser_source", "Alertas", {"url": ALERTS, "width": ALERTS_SIZE[0], "height": ALERTS_SIZE[1],
                                                         "fps_custom": True, "fps": 60, "restart_when_active": False,
                                                         "shutdown": False, "css": "", "reroute_audio": True},
                                                monitoring_type=MONITOR_AND_OUTPUT)
# In the game, centred under the scoreboard (the framed game's centre is x 1120); in Conversa, on the camera's top
# third, shrunk to its width (under the camera until 2026-11-20, where the topic and the minigames are now), clear of
# the Pix band on its lower third.
alerts_in_frame = [(alerts, {"pos": (570, 130), "bounds": ALERTS_SIZE})] if alerts else []
alerts_in_talk = [(alerts, {"pos": (64, 70), "bounds": (1024, 186)})] if alerts else []
# In Respiração, centred at the bottom (over the step's word while one plays), like its Pix band.
alerts_in_calm = [(alerts, {"pos": (410, 830), "bounds": ALERTS_SIZE})] if alerts else []
PIX_IN_CALM = {"pos": (410, 740), "crop": PIX_BAND}

# The game's sound comes with its capture. The rest of the computer is captured app by app, not as desktop audio,
# which would carry the game a second time; each has its own fader.
apps = [source("wasapi_process_output_capture", name, {"window": window, "priority": 2}, mixers=mixers)
        for name, window, mixers in (("Discord", "Discord:Chrome_WidgetWin_1:Discord.exe", EVERYWHERE | TRACK_DISCORD),
                                     ("Navegador", "Brave:Chrome_WidgetWin_1:brave.exe", EVERYWHERE))]
# Until 2026-12-04 a "Spotify" capture played StreamBeats to the stream only (track 5); Luan retired it (RETIRED_SOURCES):
# the scenes that have music make it themselves (Respiração, Terapia), so it can go into the VOD.
# The narrator's mic (2026-12-01, Luan: "um filtro no áudio pra ficar estourado igual microfone de narrador", only to
# play with the mic: no AI, no delay): OBS's own filters, off until the Filtros dock's narrator filter turns them on
# with its "Voz de microfone" (filtros-painel.html, NARRADOR_VOZ, by these names). A stadium booth's mic: the lows
# thinned and the top cut like a broadcast in AM, then squeezed hard and pushed up, so his voice comes out loud and
# hot whether he whispers or shouts; the Limitador after them keeps it from clipping.
NARRATOR_VOICE = [
    source("basic_eq_filter", "Narrador · Rádio", {"low": -9.0, "mid": 4.0, "high": -12.0}, enabled=False),
    source("compressor_filter", "Narrador · Estouro", {"ratio": 20.0, "threshold": -34.0, "attack_time": 1,
                                                        "release_time": 40, "output_gain": 14.0}, enabled=False),
]
# The voice filters (2026-12-11, Luan: "filtros de voz que sejam engraçados", simple changes of pitch and the like): one
# VST 2 filter, our own effect (scripts/vozes/vozes.c, built by build.sh; `--apply` copies it to VOICE_DLL), off until
# the Filtros dock picks a voice, which it sends as the filter's settings (public/stream/vozes.js) and turns it on. Off,
# OBS skips it: no cost, no delay. On, 43 ms of delay with a pitch voice, none with the others. If his voice is ever
# stuck strange, this filter is on: turn it off in OBS.
VOICE_DLL = FOLDER.replace("/", "\\") + "\\vozes\\vozes.dll"  # backslashes: LoadLibrary asks for them
VOICE = source("vst_filter", "Voz", {"plugin_path": VOICE_DLL}, enabled=False)
mic = source("wasapi_input_capture", "Microfone", {"device_id": MIC}, mixers=EVERYWHERE | TRACK_MIC, filters=[
    # Noise is already removed by NVIDIA Broadcast, which the microphone goes through.
    # output_gain 8 since 2026-12-11 (0 before): his voice came out near -30 LUFS, quiet for Twitch, under every
    # page's sound; +8 dB puts it near -22 (narrating ~-17), the Limitador catching the shouts.
    source("compressor_filter", "Compressor", {"ratio": 4.0, "threshold": -18.0, "attack_time": 6, "release_time": 60,
                                               "output_gain": 8.0}),
    VOICE,
    *NARRATOR_VOICE,
    source("limiter_filter", "Limitador", {"threshold": -1.0, "release_time": 60}),
])

# --- Effects (the "Efeitos" dock, public/stream/efeitos.html) ---------------------------------------------------
# Hotkeys are OBS's own, so they work with the game focused: the F-row, which Rocket League leaves free but for F1
# (its console) and F10 (its stat graphs). F2 "Lance ruim", F3 "Respiração" ("Terapia" until 2026-12-01), F4 back to the scene before; the sounds
# palmas, uuuh and tambor on F5, F6 and F7; F8 is free (Absolute Cinema's from 2026-12-08 to 2026-12-30, the VAR's until 2026-11-24). `--apply` refuses a key that OBS already
# uses for something else. F2 and F4 are triggers, so the dock decides what they do; they were the scenes' own hotkeys
# until 2026-11-08, which RETIRED unbinds.
HOTKEYS = {"Respiração": "OBS_KEY_F3"}
RETIRED = {("Lance ruim", "OBSBasic.SelectScene", "OBS_KEY_F2"), ("Jogo + chat", "OBSBasic.SelectScene", "OBS_KEY_F4")}
# Sources taken out of a scene (and out of the collection, once no scene has them): the old end screen gave its place
# to the credits on 2026-11-10; the VAR's media source to var.html's own player on 2026-11-12.
# On 2026-11-20 the duel left the game scenes and the race its own source: both play in Conversa's overlay, taking turns.
RETIRED_ITEMS = {("Fim", "Tela · Fim"), ("RL + chat", "Duelo"), ("Valorant + chat", "Duelo"), ("Diversos + chat", "Duelo"),
                 ("Conversa", "Corrida"), ("Campeonato", "Overlay · Call · Campeonato")}
# Whole scenes, sources and transitions taken out: the VAR (2026-11-24, retired by Luan) with its booth, var.html, F8's
# trigger and its stinger; the Spotify capture (2026-12-04, Luan: "pode desligar o Spotify de uma forma geral").
# The end's three scenes became one on 2026-12-12 (Fim, above): Pós-créditos and Tchau go, and the credits' page. The
# RLCS co-stream's three scenes gave way to the Cinema (2026-12-12).
RETIRED_SCENES = {"VAR", "Pós-créditos", "Tchau", "RLCS", "RLCS · Estúdio", "RLCS · Pré-jogo"}
RETIRED_SOURCES = {"Gatilho · Cinema", "Efeito · VAR", "Gatilho · VAR", "VAR · replay", "Spotify", "Overlay · Call · Campeonato",
                   "Tela · Oficina frente", "Tela · Créditos", "Tela · Pós-créditos", "Tela · Tchau",
                   "RLCS · Transmissão", "Overlay · RLCS", "Tela · RLCS · Estúdio", "Tela · RLCS · Pré-jogo", "Torcida · RLCS"}
RETIRED_TRANSITIONS = {"VAR"}
# Settings `--apply` makes sure of on filters the collection already has (it only adds otherwise): no replay buffer on
# each capture's "Gravar jogo" (the VAR's, until 2026-11-24), and the light encoder on every Source Record filter. Never
# change them while OBS records (the obs skill). Which "Gravar jogo" is on is the Efeitos dock's: only the game on screen's.
FILTER_SETTINGS = {(name, "Gravar jogo"): {**SOURCE_RECORD_AV1, **ENCODER_LEVE, **(LANCES if name == "Rocket League" else SEM_REPLAY)}
                   for name in ("Rocket League", "Captura · Valorant", "Captura · Diversos")}
FILTER_SETTINGS[("Câmera", "Gravar câmera")] = ENCODER_LEVE
# The camera's framing follows the camera's resolution (obs_shorts.py's CAMERA_CROP says which).
FILTER_SETTINGS[("Câmera", "Enquadramento")] = CAMERA_CROP
# The voice up 8 dB (2026-12-11, Luan: "pode aumentar meu microfone"), on the Compressor OBS already has.
FILTER_SETTINGS[("Microfone", "Compressor")] = {"output_gain": 8.0}
# And on sources it already has: the game overlays' URLs (no key in them): the keyboard and the mouse since 2026-11-20
# (the chat under the ball duel, ?duelo=1, from 2026-11-15 until then).
# Pages that seldom show close while no scene on the air holds them and open again when one does (OBS's "Shutdown source
# when not visible"; Luan, 2026-12-13, after the live's review: every browser source stayed alive at 60 fps off the air,
# 24 of them, and the page audio's dropouts that day began as a scene came on). None keeps state of its own that its
# return can't read again: the call comes back from the bridge, the closing from the APIs, the screens from the agenda.
OFF_AIR_SHUTDOWN = (podcast, call_in_game, call_in_talk, various_chat_overlay, celeste_overlay, valorant_chat_overlay,
                    starting, back, end)
for page in OFF_AIR_SHUTDOWN:
    page["settings"]["shutdown"] = True

SOURCE_SETTINGS = {"Pix": ({"webpage_control_level": 2}, {}),
                   **{overlay["name"]: ({"url": overlay["settings"]["url"]}, {}) for overlay in
                      (game_chat_overlay, various_chat_overlay, valorant_chat_overlay, celeste_overlay)}}
for page in OFF_AIR_SHUTDOWN:
    SOURCE_SETTINGS.setdefault(page["name"], ({}, {}))[0]["shutdown"] = True


# Their tracks (2026-12-25, Luan's OK): OBS had these on all six, so the filters', the Terapia's and the sounds' audio
# was in the microphone's own track, which the cuts and captions are made from.
for name, tracks in (("Sons", EVERYWHERE | TRACK_DISCORD), ("Filtros", EVERYWHERE), ("Tela · Terapia", EVERYWHERE),
                     ("Legendas", EVERYWHERE), ("Overlay · Celeste + chat", EVERYWHERE)):
    SOURCE_SETTINGS.setdefault(name, ({}, {}))[1]["mixers"] = tracks


def trigger(name, key):
    """A hotkey the Efeitos dock answers: a media source playing gatilho.webm, which `key` restarts. The dock hears the
    restart and plays the sound (the "Sons" browser source) or picks the scene. OBS plays every media source once when it
    loads it, so sounds kept in media sources all went off at once; this way that's nothing. The file has no sound at
    all, only a tenth of a second of a transparent 16×16 picture: the silent WAV the triggers had until 2026-11-11
    came back with stale timestamps after minutes unplayed, and OBS raised its audio buffering to the maximum
    ("Max audio buffering reached!" in its log), which left the Source Record files' sound (Câmera.mkv, Jogo.mp4)
    ~0.93 s late behind their picture until OBS was closed; the stream and the recording stayed in step."""
    return source("ffmpeg_source", name, {"local_file": f"{SOUNDS}/gatilho.webm", "is_local_file": True, "looping": False,
                                          "restart_on_activate": False, "close_when_inactive": False,
                                          "clear_on_media_end": True, "hw_decode": False},
                  muted=True, hotkeys={"MediaSource.Restart": [{"key": key}]})


# tocador.html plays the sounds (public/stream/sons/), on every track and in Luan's headphones.
player = browser("Sons", "tocador.html")
player["settings"].update(width=64, height=64, fps=30, reroute_audio=True)
# On Discord's track too: its always-on low tone, alone there, tells when the pages' sound failed (their dropouts).
player.update(monitoring_type=MONITOR_AND_OUTPUT, volume=0.7, mixers=EVERYWHERE | TRACK_DISCORD)
sounds = [player] + [trigger(f"Som · {label}", key) for label, key in (
    ("Palmas", "OBS_KEY_F5"), ("Uuuh", "OBS_KEY_F6"), ("Tambor", "OBS_KEY_F7"))] + [
    trigger("Gatilho · Lance ruim", "OBS_KEY_F2"), trigger("Gatilho · Voltar ao jogo", "OBS_KEY_F4"),
    # the referee (2026-12-25), on whoever made the latest demolition; F10 is Rocket League's
    trigger("Gatilho · Cartão amarelo", "OBS_KEY_F9"), trigger("Gatilho · Cartão vermelho", "OBS_KEY_F11"),
    trigger("Gatilho · Revisão do VAR", "OBS_KEY_F12")]
# "Lance ruim": a layer hidden at the top of Jogo (below), the camera and its filters in their frame with lance.html's
# bars over them; the dock shows it, zooms that camera to the whole screen while the filters make Luan Sigma, and hides
# it. The bars play each time it comes on, and the dock has "Sons" play the sting.
bad_play = browser("Efeito · Lance ruim", "lance.html", restart=True)
# "Respiração" ("Terapia" until 2026-12-01, RENAMED below): water, breathing and music made by the page (so on every
# track, and in Luan's headphones); it starts over each time and stops off screen. Laid out around the middle since
# 2026-11-14 (a short's centre cut keeps it): the camera under the page, seen through the breathing circle (centre
# 960, 500), its face on the circle's centre.
calm = browser("Tela · Respiração", "respiracao.html", restart=True)
calm["settings"].update(reroute_audio=True, shutdown=True)
calm.update(monitoring_type=MONITOR_AND_OUTPUT)
# "Sorteio": the viewers' matches (sorteio.html, 2026-11-28; infra/sigma/pareamento.mjs): the list of whoever typed
# !jogar, the draw as a roulette, then the teams or the tournament's bracket, as the "Pareamento" dock (below) runs it.
# The camera at the top left, smaller than Conversa's (the page frames it at 640×360), the chat under it. The roulette's
# ticks are the page's own, on the stream and in Luan's headphones like the stand's narrator. Pix and the alerts sit on
# the camera as in Conversa, shrunk to its width.
draw = browser("Overlay · Sorteio", "sorteio.html")
draw["settings"]["reroute_audio"] = True
draw.update(monitoring_type=MONITOR_AND_OUTPUT)
in_draw = {"pos": (64, 64), "bounds": (640, 360)}
alerts_in_draw = [(alerts, {"pos": (64, 64), "bounds": (640, 116)})] if alerts else []
pix_in_draw = (pix, {"pos": (64, 244), "crop": PIX_BAND, "bounds": (640, 181)})
# "Campeonato": Luan narrating a viewers' match as a spectator (campeonato.html, 2026-12-01; Luan: the tournaments'
# layouts, "sobrescreve a UI"). The game on the whole screen with its own HUD hidden (H, as a spectator), and a
# tournament's drawn over it from what the Partidas dock passes on (the scorebug with the teams' fans, each player's
# boost, whom the camera follows, the goals, the end); his camera and its filters (the Narrador filter) at the bottom
# left, which the page frames at 480×270. The alerts and the Pix band come under the scorebug, over the game, as they
# do in the game scene.
# The camera stays UNDER the page (2027-01-01: Luan had raised it by hand, the screens' stinger and the podium going over
# it): the captions, the AI commentator's plate and the call's cards sit on it, and the frame's cut corners cover its
# square ones. So whatever fills the screen in a page over the camera must leave its hole clear (a clip-path).
championship = browser("Overlay · Campeonato", "campeonato.html")
in_championship = {"pos": (40, 770), "bounds": (480, 270)}
GAME_FULL = {"pos": (0, 0), "bounds": (1920, 1080), "scale_filter": "area"}
alerts_in_championship = [(alerts, {"pos": (410, 190), "bounds": ALERTS_SIZE})] if alerts else []
pix_in_championship = (pix, {"pos": (410, 170), "crop": PIX_BAND})
# "Terapia" (consultorio.html, 2026-12-01; Luan: "comigo em um set de terapia, como se eu fosse o terapeuta", the stand
# on the couch listening, "como a cena da conversa, mas mais focada em papos mais profundos"): a therapist's office in
# 3D, the chat's fans on the couch and the one who talks the most on the divan; the camera filters' Terapeuta (Freud)
# makes him the doctor. Since 2026-12-06 he's inside the room (Luan: "um green screen pro fundo do Terapia ... como se me
# integrasse ao ambiente"): the page is the whole screen under the Filtros source, which cuts him out of the camera
# there (the Filtros dock's `recorte` in this scene) and sits at in_room, his shirt running off the screen's bottom.
# The camera stays under the page, covered (kept showing, so OBS doesn't close and reopen it on the way in and out).
# Until then the camera was in a hole at the top left, 960×540. Alerts and the Pix band over the wall above him.
therapy = browser("Tela · Terapia", "consultorio.html")
# Its music (2026-12-04, Luan: "colocar musiquinha no escritório de terapia"): a waiting room's bossa with the clock, the
# record's crackle and the doctor's pen (consultorio-musica.js), made by the page, so through OBS like Respiração's, to
# the stream, the recording and Luan's headphones. It ducks under his voice: a compressor keyed by the Microfone
# ("Abaixa na voz"), about 8 dB down while he talks, back up in about a second.
DUCK = source("compressor_filter", "Abaixa na voz", {"ratio": 4.0, "threshold": -36.0, "attack_time": 20,
                                                      "release_time": 900, "output_gain": 0.0,
                                                      "sidechain_source": "Microfone"})
therapy["settings"]["reroute_audio"] = True
therapy.update(monitoring_type=MONITOR_AND_OUTPUT, filters=[DUCK])
# The Campeonato's sounds (2026-12-06, Luan: "uma atmosfera de hype no campeonato e nos resultados"): the stadium's
# crowd and drums, the stingers' hits, made by the page, so through OBS, ducking under his narration the same way.
championship["settings"]["reroute_audio"] = True
championship.update(monitoring_type=MONITOR_AND_OUTPUT, filters=[copy.deepcopy(DUCK)])
# The referee (arbitro.html, 2026-12-18; Luan: a referee for the viewers' tournament, football's cards in Rocket
# League): its own clear page over the Campeonato's, its moments (the yellow, the red with the sending-off, the medics
# and the VAR, in a corner on a football pitch) drawn only when he calls them (F9, F11, F12 or the docks). Its sounds go through OBS and
# into Luan's headphones. The VAR's frozen frame is a screenshot of the game's source asked of OBS (`#obs=`).
referee = browser("Overlay · Árbitro", "arbitro.html")
referee["settings"]["reroute_audio"] = True
referee.update(monitoring_type=MONITOR_AND_OUTPUT)
in_therapy = {"pos": (48, 64), "bounds": (960, 540)}
alerts_in_therapy = [(alerts, {"pos": (48, 70), "bounds": (960, 175)})] if alerts else []
pix_in_therapy = (pix, {"pos": (48, 250), "crop": PIX_BAND, "bounds": (960, 271)})
# "Aula" (aula.html, 2026-12-06; Luan: "uma cena de lousa / filtro de professor pra poder dar aula de alguma coisa"):
# a classroom in 3D, the chalkboard he draws on from the "Aula" dock with the mouse, the chat's fans at the desks,
# !pergunta raising a hand, the school bell. He's inside it like in Terapia: the page under the Filtros source cut
# out at in_room, the camera covered under the page. The chalk and the bell are made by the page, through OBS.
classroom = browser("Tela · Aula", "aula.html")
classroom["settings"]["reroute_audio"] = True
# Ducking under his voice like Terapia's and Campeonato's (2026-12-11): he explains while he draws.
classroom.update(monitoring_type=MONITOR_AND_OUTPUT, filters=[copy.deepcopy(DUCK)])
# The Sala de Análise (2026-12-29; Luan: "um estúdio de análise, pra quando a gente for fazer análises de replay"): a
# round table's studio in 3D (analise.html) with RLR on the wall, the viewers' matches on the tactics table and the
# patient of the day, run by the Sala dock's Análise tab (analise/painel.js). His camera at the top left, its frame the
# page's; the page's music and sounds duck under his voice, as the Terapia's.
analysis = browser("Tela · Análise", "analise.html?camera=1")
analysis["settings"]["reroute_audio"] = True
analysis.update(monitoring_type=MONITOR_AND_OUTPUT, filters=[copy.deepcopy(DUCK)])
in_analysis = {"pos": (40, 40), "bounds": (416, 234)}
# The Ringue (2026-12-25; Luan's, where the chat's disputes are settled): a boxing hall in 3D (ringue.html), two viewers
# in the corners, the chat cheering with !vermelho and !azul, and the Sala dock's Ringue tab ringing the bell. The
# camera at the bottom right, clear of the scorebug; the crowd and the gloves through OBS, ducking under his narration.
ring = browser("Tela · Ringue", "ringue.html?leve")
ring["settings"]["reroute_audio"] = True
ring.update(monitoring_type=MONITOR_AND_OUTPUT, filters=[copy.deepcopy(DUCK)])
# The games the chat plays on their phones at /jogar (2026-12-30; Luan: "sabe como um Kahoot da vida funciona?"): the quiz
# in its studio in 3D (jogos.html, the room's clock, with the stand's key), run from the Sala dock's Jogos tab.
games = browser("Tela · Jogos", "jogos.html")
games["settings"]["reroute_audio"] = True
games.update(monitoring_type=MONITOR_AND_OUTPUT, filters=[copy.deepcopy(DUCK)])
# His chess.com game on the live (2027-01-01; Luan: "uma cena de uma praça jogando xadrez na praça conectado com o
# chess.com"): the flat board, and the same game at a table in a square in 3D (xadrez.html), run from the Sala dock's
# Xadrez tab. The camera goes under the page, in the flat board's hole; the square covers it. The game comes from the
# bridge on this PC (scripts/xadrez/ponte.mjs).
chess = browser("Tela · Xadrez", "xadrez.html")
chess["settings"]["reroute_audio"] = True
chess.update(monitoring_type=MONITOR_AND_OUTPUT, filters=[copy.deepcopy(DUCK)])
in_chess = {"pos": (1080, 192), "bounds": (792, 446)}
# "Oficina" (oficina.html; Luan, 2026-12-14: "o estúdio de criação / programação do canal"): what the channel is having
# made, a tile a bench, since 2026-12-27 a mosaic over his camera at the bottom left (until then a 3D workshop with a
# talking host, in two pages with him cut out between them). A sound's preview is the page's, through OBS.
workshop = browser("Tela · Oficina", "oficina.html")
workshop["settings"]["reroute_audio"] = True
workshop.update(monitoring_type=MONITOR_AND_OUTPUT)
# The highlighted video plays in OBS's own media source (2026-12-15: inside the page it froze on one second in OBS's
# browser, as the Campeonato's plays had), under the page, which opens a hole over it, and over the camera. The Sala
# dock's Oficina tab points it at the file, puts it in the hole and drives it (oficina/painel.js's VIDEO_OBS): hidden
# and empty until then. It holds its last frame, so the player can go back from the end.
workshop_video = source("ffmpeg_source", "Oficina · Vídeo", {"is_local_file": True, "local_file": "", "looping": False,
                                                             "restart_on_activate": False, "close_when_inactive": False,
                                                             "clear_on_media_end": False, "hw_decode": True,
                                                             "buffering_mb": 8},
                        monitoring_type=MONITOR_AND_OUTPUT)
# "Tribunal" (tribunal.html, 2026-12-15; o_JKXSS's idea, Luan the judge, everything from the Sala dock's Tribunal tab):
# a courtroom in 3D with him cut out behind the judge's bench, in three layers: the room still under him (the chair
# and the wall, "Tela · Tribunal fundo", ?fundo: no people, sound or chat, twice a second), the Filtros source cut out
# (`recorte`, as Terapia's) at in_court, and the court over him ("Tela · Tribunal", ?recorte: everything, see-through
# only where he stands behind the bench, so the bench, the gavel and the scales cover him from the chest down). Its
# camera holds still there so the bench and his cut-out never part. The gavel, the cell and the alarm are made by the
# page, through OBS, ducking under his voice like Terapia's.
court_back = browser("Tela · Tribunal fundo", "tribunal.html?fundo")
court = browser("Tela · Tribunal", "tribunal.html?recorte")
court["settings"]["reroute_audio"] = True
court.update(monitoring_type=MONITOR_AND_OUTPUT, filters=[copy.deepcopy(DUCK)])
# Heavy scenes load only when they come on (2026-12-18, Luan: "a gente realmente quer evitar carregamentos ou que
# páginas consumam nossos recursos quando não estão sendo usadas", and their entrances looked broken: kept alive off the
# air, they only paused, and drew everything that came meanwhile for the first time on the air). Their pages shut down
# while no scene holds them and load when one comes on, under the Cortina (below): stream.js's `noArDa` and `carga`,
# the Efeitos dock asking it to hold. Permission 2 lets a page that opened already on the air ask which scene is on
# (getCurrentScene). What a page kept only in memory went to the sources' shared storage with it (the Tribunal's cell,
# the Terapia's patient); the Campeonato stays alive (its post-game lives in memory, and it's mostly HTML).
LOAD_ON_AIR = (party, court_back, court, cinema, theatre, analysis, ring, games, chess, workshop, classroom, therapy, podcast)
for page in LOAD_ON_AIR:
    page["settings"].update(shutdown=True, webpage_control_level=2)
    SOURCE_SETTINGS.setdefault(page["name"], ({}, {}))[0].update(shutdown=True, webpage_control_level=2)
# Its page changed address with the mosaic (2026-12-27).
SOURCE_SETTINGS[workshop["name"]][0]["url"] = workshop["settings"]["url"]
# The Cortina (cortina.html): a stinger that holds, at the top of every scene, so it's in the scene a switch leaves and
# in the one it goes to. As a switch starts, the Efeitos dock asks it to close (unseen under OBS's stinger) and it
# opens when the new scene's heavy pages say they're ready. Idle it paints nothing.
curtain = browser("Cortina", "cortina.html")
# His camera behind the bench, its middle over the judge's chair: the bench's top is at y 255 (tribunal.html, BURACO).
# Raised on 2026-12-17 (Luan, live: only his forehead showed over the bench): his face above it, on the throne.
in_court = {"pos": (575, -96), "bounds": (720, 405)}
# Him cut out in a scene's own room (Terapia, Aula): the filtered camera at its own size, bottom left, its bottom edge
# off the screen's (his shirt runs off it as from a desk).
in_room = {"pos": (-400, 288), "bounds": (1408, 792)}
# The Oficina's camera, the filters over it: oficina.html's hole at the bottom left.
in_workshop = {"pos": (48, 796), "bounds": (420, 236)}
alerts_in_class = [(alerts, {"pos": (48, 40), "bounds": (960, 175)})] if alerts else []
pix_in_class = (pix, {"pos": (48, 250), "crop": PIX_BAND, "bounds": (960, 271)})
# The podcast's alerts and Pix band over the studio's wall, as Campeonato's over the match (only while they play).
alerts_in_podcast = [(alerts, {"pos": (410, 190), "bounds": ALERTS_SIZE})] if alerts else []
pix_in_podcast = (pix, {"pos": (410, 170), "crop": PIX_BAND})
# The Cinema's over the seats, never over the screen (only while they play).
alerts_in_cinema = [(alerts, {"pos": (321, 846), "bounds": (830, 151)})] if alerts else []
pix_in_cinema = (pix, {"pos": (321, 846), "crop": PIX_BAND, "bounds": (830, 234)})
# The chess's over the list of moves, never over the board or a clock. No captions there: their band covers his pieces.
alerts_in_chess = [(alerts, {"pos": (1080, 690), "bounds": (792, 144)})] if alerts else []
pix_in_chess = (pix, {"pos": (1080, 660), "crop": PIX_BAND, "bounds": (792, 224)})
# The ball duel (duelo.html, 2026-11-15) and the marble race (corrida.html, 2026-11-17), Lucca's ideas: since
# 2026-11-20 (Luan: the game scenes were getting crowded) both play in Conversa, taking turns in one box under the
# camera, inside its overlay (conversa.html holds each in an iframe); until then the duel had a source of its own in the
# game scenes' top right corner and the race one in Conversa ("Duelo", "Corrida", RETIRED_ITEMS). They record each
# fight and race shown while the stream is on (the Σ API's POST /duelo and /corrida) with the stand's Σ key, which
# Conversa's overlay now carries in its URL (#chave=…) and hands them.
# Sources OBS got before they needed the stand's Σ key, and the stand's page they take it from (never printed).
NEEDS_KEY = {"Overlay · Conversa": "torcida.html", "Tela · Jogos": "torcida.html"}

# Hole positions match palco.html and conversa.html.
# Shared with the camera and its dock on localhost. Transparent except during a collapse.
portals = browser("Portais", "portais.html")
portals["settings"]["url"] = "http://localhost:8126/stream/portais.html"
# The camera filters (public/stream/filtros.html): the filtered camera at the camera's own 1280×720, clear while no
# filter is on, one source just above the camera in every scene with it and placed over it like the camera itself
# (filters_at), so during a transition each scene shows it in its own box. (Until 2026-11-13 it was full screen and
# the page moved its box when OBS said the scene changed, which OBS says only once a transition ends: right after the
# stinger the game scene showed the filter in the talk scene's box.) Served from WSL on localhost by "Filtros
# muanlartins.vbs" at login, since Phoenix's model stays off the site. OBS must start with --enable-media-stream for a
# page to open the camera.
filters = browser("Filtros", "filtros.html")
# Page permission 2 (read user information), kept from when the page asked for the current scene.
# At 60 fps like the camera (at 30 until 2026-11-12, the filtered camera stepped beside OBS's own).
filters["settings"].update(url="http://localhost:8126/stream/filtros.html", width=1280, height=720, fps=60,
                           webpage_control_level=2)
# The abilities' sounds (sfx.js) go through OBS, to the stream and Luan's headphones like the Sons source's.
filters["settings"]["reroute_audio"] = True
filters.update(monitoring_type=MONITOR_AND_OUTPUT)
in_talk = {"pos": (64, 64), "bounds": (1024, 576)}
# The end's camera, at the top left through both its acts (encerramento.html frames it there; 1280×720 for the credits
# until 2026-12-12).
in_end = {"pos": (64, 64), "bounds": (704, 396)}
in_calm = {"pos": (336, 76), "bounds": (1248, 702)}
# The filters over the camera, shrunk with OBS's Area filter (made for scaling down: the 3D's edges stay smooth).
filters_at = {name: {**box, "scale_filter": "area"} for name, box in
              {"game": in_frame, "talk": in_talk, "end": in_end, "calm": in_calm, "draw": in_draw,
               "championship": in_championship, "therapy": in_therapy, "room": in_room,
               "workshop": in_workshop, "court": in_court}.items()}
# The game scenes: one of each for every game since 2026-11-24 (Luan: "organiza as cenas", the day Valorant was
# archived). "Jogo" holds every game's capture and overlay, and the game on screen is whichever's items are on: the
# Efeitos dock's "Jogo na cena" (JOGOS in efeitos.html) or their eyes in OBS, Rocket League's by default. "Lance ruim"
# was a scene with Jogo inside it, under the camera the dock zooms, and "VAR" the booth; since that evening Lance ruim
# is a layer hidden at the top of Jogo (Luan: "um momento de enfoque na câmera", with Sigma) and the VAR is gone. Celeste
# and any other game share Diversos' capture and the one stand (it cheers nothing a game doesn't send). Until then each
# game had three scenes of its own ("RL + chat", "Lance ruim · RL", "VAR · Rocket League", the same for Valorant and
# Diversos, and Celeste's "Celeste + chat · Diversos"): OBS's scene collection "Valorant (arquivo)" keeps them as they
# were, and Valorant's sources above stay defined for when it comes back (a capture and an overlay more in Jogo).
ARCHIVED = (valorant, valorant_chat_overlay, valorant_crowd, various_crowd)
bad_play_layer = scene("Lance ruim", (camera, in_frame), (filters, filters_at["game"]), (bad_play, {}))
jogo = scene("Jogo", (game, GAME_AT), (various, GAME_AT), (camera, in_frame), (filters, filters_at["game"]),
             (game_chat_overlay, {}), (various_chat_overlay, {}), (celeste_overlay, {}), (crowd, STAND_AT),
             (call_in_game, {}), *alerts_in_frame, (pix, {}), (bad_play_layer, {}), (rain, {}))
# Off until picked: the other games' capture and overlays; and the Lance ruim layer, until the dock shows it.
for each in jogo["settings"]["items"]:
    each["visible"] = each["name"] not in (various["name"], various_chat_overlay["name"], celeste_overlay["name"],
                                           bad_play_layer["name"])
scenes = [
    scene("Começando", (starting, {})),
    scene("Conversa", (camera, in_talk), (filters, filters_at["talk"]), (chat_overlay, {}), (call_in_talk, {}),
          *alerts_in_talk, pix_in_talk, (rain, {})),
    scene("Sorteio", (camera, in_draw), (filters, filters_at["draw"]), (draw, {}), *alerts_in_draw, pix_in_draw, (rain, {})),
    jogo,
    scene("Campeonato", (game, GAME_FULL), (plays, {}), (plays_video, {"bounds": CANVAS}), (camera, in_championship), (filters, filters_at["championship"]),
          (championship, {}), (referee, {}), *alerts_in_championship, pix_in_championship, (rain, {})),
    bad_play_layer,
    scene("Terapia", (camera, in_therapy), (therapy, {}), (filters, filters_at["room"]), *alerts_in_therapy,
          pix_in_therapy, (rain, {})),
    scene("Aula", (camera, in_therapy), (cinema_window, PROJECTION_AT), (game, PROJECTION_AT), (various, PROJECTION_AT),
          (classroom, {}), (filters, filters_at["room"]), *alerts_in_class, pix_in_class,
          (rain, {})),
    scene("Oficina", (camera, in_workshop), (filters, filters_at["workshop"]),
          (workshop_video, {"bounds": CANVAS, "visible": False}), (workshop, {}), *alerts_in_class, pix_in_class,
          (rain, {})),
    scene("Tribunal", (camera, in_therapy), (court_back, {}), (filters, filters_at["court"]), (court, {}),
          *alerts_in_cinema, pix_in_cinema, (rain, {})),
    scene("Podcast", (podcast, {}), *alerts_in_podcast, pix_in_podcast, (rain, {})),
    scene("Festa", (party, {}), *alerts_in_podcast, pix_in_podcast, (rain, {})),
    scene("Cinema", (cinema_window, SCREEN_AT), (cinema, {}), (camera, in_cinema), (filters, {**in_cinema, "scale_filter": "area"}),
          *alerts_in_cinema, pix_in_cinema, (rain, {})),
    scene("Teatro", (theatre, {}), (camera, in_cinema), (filters, {**in_cinema, "scale_filter": "area"}),
          *alerts_in_podcast, pix_in_podcast, (rain, {})),
    scene("Análise", (analysis, {}), (camera, in_analysis), (filters, {**in_analysis, "scale_filter": "area"}),
          *alerts_in_podcast, pix_in_podcast, (rain, {})),
    scene("Ringue", (ring, {}), (camera, in_ring), (filters, {**in_ring, "scale_filter": "area"}),
          *alerts_in_cinema, pix_in_cinema, (rain, {})),
    scene("Jogos", (games, {}), (camera, in_games), (filters, {**in_games, "scale_filter": "area"}),
          *alerts_in_podcast, pix_in_podcast, (rain, {})),
    scene("Xadrez", (camera, in_chess), (filters, {**in_chess, "scale_filter": "area"}), (chess, {}),
          *alerts_in_chess, pix_in_chess, (rain, {})),
    scene("Respiração", (camera, in_calm), (filters, filters_at["calm"]), (calm, {}), *alerts_in_calm,
          (pix, PIX_IN_CALM), (rain, {})),
    scene("Já volto", (back, {})),
    scene("Fim", (plays, {}), (plays_video, {"bounds": CANVAS}), (camera, in_end), (filters, filters_at["end"]), (end, {})),
]
# Luan's choice: Discord stays out of the game and talk scenes (and so out of the recording's track 4 there), and the
# browser out of the game scenes; they're kept as hidden items, ready to switch on. The Cinema hears neither until he
# shows one (Brave's sound with "Cinema · Janela", Discord's for a call watching along).
HIDDEN = {"Jogo": {"Discord", "Navegador"}, "Conversa": {"Discord"}, "Sorteio": {"Discord"}, "Terapia": {"Discord"}, "Aula": {"Discord"}, "Oficina": {"Discord"}, "Tribunal": {"Discord"}, "Respiração": {"Discord"},
          "Campeonato": {"Discord", "Navegador"}, "Cinema": {"Discord", "Navegador"}, "Teatro": {"Discord", "Navegador"}, "Análise": {"Navegador"}, "Ringue": {"Discord", "Navegador"}, "Jogos": {"Discord", "Navegador"}, "Xadrez": {"Discord", "Navegador"}}
BREAKS = {"Começando", "Já volto", "Fim"}
for each in scenes:
    if each["name"] in CAPTIONS_IN:
        each["settings"]["items"].append(item(captions, each["settings"]["id_counter"] + 1))
        each["settings"]["id_counter"] += 1
    if each is bad_play_layer:
        continue  # a layer in Jogo, which has the sounds
    extra = apps + ([] if each["name"] in BREAKS else sounds)
    added = [item(app, each["settings"]["id_counter"] + n + 1) for n, app in enumerate(extra)]
    for one in added:
        one["visible"] = one["name"] not in HIDDEN.get(each["name"], set())
    each["settings"]["items"] += added
    each["settings"]["id_counter"] += len(extra)
    if each["name"] in HOTKEYS:
        each["hotkeys"] = {"OBSBasic.SelectScene": [{"key": HOTKEYS[each["name"]]}]}
# The Cortina over everything in every scene (the Lance ruim's layer sits inside Jogo, which has it).
for each in scenes:
    if each is bad_play_layer:
        continue
    if each["name"] in ("Conversa", "Jogo"):
        each["settings"]["id_counter"] += 1
        each["settings"]["items"].append(item(portals, each["settings"]["id_counter"]))
    each["settings"]["id_counter"] += 1
    each["settings"]["items"].append(item(curtain, each["settings"]["id_counter"]))
# The games and the vitrine's video fill their box keeping their aspect ratio rather than cropping.
for captured in scenes:
    for each in captured["settings"]["items"]:
        if captured["name"] != "Aula" and each["name"] in (game["name"], valorant["name"], various["name"], workshop_video["name"]):
            each["bounds_type"] = BOUNDS_SCALE_INNER
            each["bounds_crop"] = False

# Software decoding: hardware VP9 decoders drop the alpha channel.
stinger = {"id": "obs_stinger_transition", "name": "muanlartins", "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "stinger")),
           "settings": {"path": STINGER, "tp_type": 0, "transition_point": 600, "hw_decode": False}}
# Terapia's own stinger, "Água" (public/stream/transicao-terapia.html, rendered the same way; `--apply` copies it),
# in and out of Terapia in place of the fade it had until 2026-11-14 (the Efeitos dock sets it as Terapia's override).
water_stinger = {"id": "obs_stinger_transition", "name": "Água", "uuid": str(uuid.uuid5(uuid.NAMESPACE_URL, "stinger-agua")),
                 "settings": {"path": f"{FOLDER}/transicao-terapia.webm", "tp_type": 0, "transition_point": 500, "hw_decode": False}}
# The Efeitos dock sets Terapia's transition override ("Água") each time it connects.

collection = {
    "name": "muanlartins",
    "current_scene": "Começando",
    "current_program_scene": "Começando",
    "scene_order": [{"name": s["name"]} for s in scenes],
    "sources": scenes + [game, various, camera, filters, portals, game_chat_overlay,
                         various_chat_overlay, celeste_overlay, chat_overlay, draw, championship, referee, crowd, pix, rain, starting, back, end, plays, plays_video, bad_play, therapy, classroom, workshop, workshop_video, party, court_back, court, calm, call_in_game, call_in_talk, podcast,
                         cinema, cinema_window, theatre, analysis, ring, games, chess, captions, curtain] + apps + sounds
               + ([alerts] if alerts else []),
    "groups": [],
    "AuxAudioDevice1": mic,
    "transitions": [stinger, water_stinger],
    "current_transition": "muanlartins",
    "transition_duration": 1300,
    "quick_transitions": [],
    "saved_projectors": [],
    "preview_locked": False,
    "scaling_enabled": False,
    "modules": {},
    "resolution": {"x": CANVAS[0], "y": CANVAS[1]},
    "version": 2,
}

OBS = Path("/mnt/c/Users/muanl/AppData/Roaming/obs-studio")
# The collection OBS has open (Luan renamed it "Live" on 11-07), from its user.ini.
LIVE = OBS / "basic/scenes" / re.search(r"^SceneCollectionFile=(.+)$", (OBS / "user.ini").read_text(encoding="utf-8-sig"), re.M)[1].strip()
# The docks this adds: Efeitos and Anúncios (Twitch's ad breaks), from the site, and Filtros (the camera filters'
# switches), served from this working copy like filtros.html itself; and Pareamento (the viewers' matches, 2026-11-28),
# which needs the stand's Σ key instead of OBS's password: it takes torcida.html's (DOCK_KEYS, never printed).
DOCKS = [
    ("Efeitos", f"{SITE}/efeitos.html"),
    ("Filtros", "http://localhost:8126/stream/filtros-painel.html"),
    ("Anúncios", f"{SITE}/anuncios.html"),
    ("Pareamento", f"{SITE}/pareamento.html"),
    # The rooms with fans in them, one tab each, turning to the scene on the air (2026-12-06): who sits where in
    # Terapia's consultório and in the Aula, by Twitch login; the Aula's board (drawn with the mouse), its bell and the
    # questions raised with !pergunta; and since 2026-12-13 the Cinema's (the session, its step, the content and the
    # fita's pace).
    ("Controle das cenas", f"{SITE}/sala-painel.html"),
]
# Docks whose title changed: renamed where they are, keeping their uuid (and so their place in OBS's window). "Sala"
# until 2026-12-30; not "Cenas", which is OBS's own dock in Portuguese.
RENAMED_DOCKS = {"Sala": "Controle das cenas"}
# Docks whose URL carries the Σ key from the page OBS has it on, in place of OBS's password.
DOCK_KEYS = {"Pareamento": "torcida.html"}
# Docks this takes out: "Ads", a local PowerShell server's page that Anúncios replaced (2026-11-11); "Consultório" and
# "Aula", which went into Sala (2026-12-06); "Campeonato", the Campeonato scene's screens, folded into Pareamento's
# top (2026-12-06, Luan: "um painel só"); "Cinema", Sala's third tab since 2026-12-13.
RETIRED_DOCKS = ["Ads", "Consultório", "Aula", "Campeonato", "RLCS", "Cinema"]


# Fields of sources OBS already has that `--apply` brings up to date (the rest stays as Luan left it): the camera
# filters' sound through OBS (2026-11-12) and their size (2026-11-13).
# Filters `--apply` adds to sources OBS already has (by name, in the place they have here: before the next filter of
# ours that's there), as they are here, off when they're off: the narrator's mic (2026-12-01), the consultório's
# music ducking under the mic (2026-12-04), the Campeonato's sounds the same way (2026-12-06) and the Aula's (2026-12-11), the voice filters
# (2026-12-11).
NEW_FILTERS = {("Microfone", f["name"]) for f in [VOICE, *NARRATOR_VOICE]} | {("Tela · Terapia", DUCK["name"]),
                                                                      ("Overlay · Campeonato", DUCK["name"]),
                                                                      ("Tela · Aula", DUCK["name"]),
                                                                      ("Rocket League", GAME_GAIN["name"])}
SYNC = {"Filtros": {"settings": ["reroute_audio", "width", "height"], "fields": ["monitoring_type"]},
        "Tela · Respiração": {"settings": ["url"]},
        "Tela · Terapia": {"settings": ["reroute_audio"], "fields": ["monitoring_type"]},
        "Overlay · Campeonato": {"settings": ["reroute_audio"], "fields": ["monitoring_type"]},
        "Tela · Aula": {"settings": ["reroute_audio"], "fields": ["monitoring_type"]}}
# Names `--apply` changes in OBS, everywhere they're used (the scene list, its items, its hotkey and transition
# override go with it): on 2026-12-01 the breathing scene became "Respiração" and its name went to the therapist's
# scene, which `merge` then adds. Only while the old "Terapia" is still the breathing one (it holds "Tela · Terapia"
# showing terapia.html) and the new name is free.
RENAMED = {"Terapia": "Respiração", "Tela · Terapia": "Tela · Respiração"}
# Scene items OBS already has whose place `--apply` brings up to date: by name in every scene, or (scene, name) in
# one. The camera filters over each scene's camera (2026-11-13; full screen before); Terapia laid out around the
# middle (2026-11-14); Conversa's smaller camera with the minigames under it (2026-11-20); the game scenes framed
# (2026-11-23): the game, the camera, the stand, Pix and the alerts; Terapia's Pix over the wall, with Luan in the room
# (2026-12-06; `na_sala` puts the room under the filters there).
PLACED = {"Filtros", ("Respiração", "Câmera"), ("Respiração", "Pix"), ("Respiração", "Alertas"), ("Conversa", "Câmera"),
          ("Conversa", "Pix"), ("Conversa", "Alertas")} | {
    ("Jogo", item_name) for item_name in (game["name"], various["name"], "Câmera", crowd["name"], "Pix", "Alertas")} | {
    ("Lance ruim", "Câmera")} | {("Terapia", "Pix")} | {("Fim", "Câmera")} | {("Oficina", "Câmera")}
# Scene items `--apply` keeps right under another one (an item it adds goes on top): the plays' player under the
# camera (2026-12-12), the highlighted preview's under the Oficina's page.
UNDER = {("Fim", "Tela · Jogadas"): "Jogadas · Vídeo", ("Campeonato", "Tela · Jogadas"): "Jogadas · Vídeo",
         ("Fim", "Jogadas · Vídeo"): "Câmera", ("Campeonato", "Jogadas · Vídeo"): "Câmera",
         ("Oficina", "Oficina · Vídeo"): "Tela · Oficina"}
# Browser sources given obs-websocket's password in their URL (`#obs=`), like the docks: jogadas.html steers
# "Jogadas · Vídeo".
WEBSOCKET_PASSWORD_IN = ["Tela · Jogadas", "Overlay · Árbitro"]
PLACE_FIELDS = ["pos", "pos_rel", "scale", "scale_rel", "scale_ref", "align", "bounds_type", "bounds_align",
                "bounds_crop", "bounds", "bounds_rel", "crop_left", "crop_top", "crop_right", "crop_bottom", "rot",
                "scale_filter"]


def same(a, b):
    """Equal, but for the float32 rounding OBS saves numbers with (pos_rel and the like)."""
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
        return abs(a - b) < 1e-4
    return a == b


def rename(live):
    """RENAMED, once: every string in the collection equal to an old name becomes the new one."""
    tela = next((s for s in live["sources"] if s["name"] == "Tela · Terapia"), None)
    if not tela or not tela["settings"].get("url", "").split("#")[0].split("?")[0].endswith("/terapia.html"):
        return []
    names = {s["name"] for s in live["sources"]}
    pairs = {old: new for old, new in RENAMED.items() if old in names and new not in names}

    def walk(x):
        if isinstance(x, dict):
            return {k: walk(v) for k, v in x.items()}
        if isinstance(x, list):
            return [walk(v) for v in x]
        return pairs.get(x, x) if isinstance(x, str) else x

    live.update(walk(live))
    return [f"{old} renomeada para {new}" for old, new in pairs.items()]


def merge(live, new):
    """Adds to `live` what `new` has and it lacks; returns what was added, to print."""
    added = rename(live)
    by_name = {s["name"]: s for s in live["sources"]}
    ours = {s["name"]: s for s in new["sources"]}
    for name, what in SYNC.items():
        mine, want = by_name.get(name), ours.get(name)
        if not mine or not want:
            continue
        for key in what.get("settings", []):
            if mine["settings"].get(key) != want["settings"].get(key):
                mine["settings"][key] = want["settings"][key]
                added.append(f"{name}: {key}")
        for key in what.get("fields", []):
            if mine.get(key) != want.get(key):
                mine[key] = want[key]
                added.append(f"{name}: {key}")
    for name, action, key in RETIRED:
        hotkeys = (by_name.get(name) or {}).get("hotkeys") or {}
        if any(b.get("key") == key for b in hotkeys.get(action) or []):
            hotkeys[action] = [b for b in hotkeys[action] if b.get("key") != key]
            added.append(f"atalho {key.removeprefix('OBS_KEY_')} tirado de {name}")
    for s in new["sources"]:
        if s["name"] not in by_name:
            if s["settings"].get("url") == FROM_OBS:
                raise SystemExit("O OBS não tem a fonte Alertas: rode obs.py com a URL dos alertas para gerar a coleção inteira.")
            # A new copy of a page OBS already has with a key (the stand's Σ key, #chave=) takes that key along.
            twin = keyed(live, s)
            if twin:
                s = {**s, "settings": {**s["settings"], "url": f"{s['settings']['url']}#{twin[1]}"}}
            # A uuid comes from the name, so a name RENAMED away and taken again here would bring the old one's
            # (2026-12-03: the new "Terapia" and its "Tela · Terapia" got Respiração's, and OBS, which ties scenes to
            # sources by uuid, loaded Terapia with the breathing page and dropped consultorio.html). A new one then.
            if any(have.get("uuid") == s["uuid"] for have in live["sources"]):
                s = {**s, "uuid": str(uuid.uuid4())}
            live["sources"].append(s)
            by_name[s["name"]] = s
            added.append(f"fonte {s['name']}" + (f" (com a chave de {twin[0]})" if twin else ""))
    for name in WEBSOCKET_PASSWORD_IN:
        mine = by_name.get(name)
        url = (mine or {}).get("settings", {}).get("url", "")
        if mine and "#" not in url:
            password = json.loads((OBS / "plugin_config/obs-websocket/config.json").read_text())["server_password"]
            mine["settings"]["url"] = f"{url}#obs={password}"
            added.append(f"{name}: com a senha do websocket")
    for name, page in NEEDS_KEY.items():
        mine = by_name.get(name)
        url = (mine or {}).get("settings", {}).get("url", "")
        if not mine or "#" in url:
            continue
        key = next((s["settings"]["url"].split("#", 1)[1] for s in live["sources"]
                    if s.get("id") == "browser_source" and "#" in s["settings"].get("url", "")
                    and s["settings"]["url"].split("#")[0].split("?")[0].endswith("/" + page)), None)
        if key:
            mine["settings"]["url"] = f"{url}#{key}"
            added.append(f"{name}: com a chave de {page}")
    for scene_name, item_name in RETIRED_ITEMS:
        mine = by_name.get(scene_name)
        items = (mine or {}).get("settings", {}).get("items", [])
        if any(i["name"] == item_name for i in items):
            mine["settings"]["items"] = [i for i in items if i["name"] != item_name]
            added.append(f"{item_name} tirado da cena {scene_name}")
        used = any(i["name"] == item_name for s in live["sources"] if s["id"] == "scene" for i in s["settings"].get("items", []))
        if not used and item_name in by_name and item_name not in {s["name"] for s in new["sources"]}:
            live["sources"] = [s for s in live["sources"] if s["name"] != item_name]
            del by_name[item_name]
            added.append(f"fonte {item_name} removida")
    # The microphone is one of the collection's own audio devices (AuxAudioDevice1), not in its sources.
    def device_or_source(col, named, name):
        return named.get(name) or next((v for k, v in col.items() if k.startswith(("AuxAudioDevice", "DesktopAudioDevice"))
                                        and isinstance(v, dict) and v.get("name") == name), None)
    for source_name, filter_name in sorted(NEW_FILTERS):
        mine, want = device_or_source(live, by_name, source_name), device_or_source(new, ours, source_name)
        if not mine or not want:
            continue
        have = mine.setdefault("filters", [])
        if any(f["name"] == filter_name for f in have):
            continue
        wanted_list = want.get("filters") or []
        i = next(k for k, f in enumerate(wanted_list) if f["name"] == filter_name)
        after = next((f["name"] for f in wanted_list[i + 1:] if any(h["name"] == f["name"] for h in have)), None)
        at = next((k for k, h in enumerate(have) if h["name"] == after), len(have))
        have.insert(at, wanted_list[i])
        added.append(f"{source_name}: filtro {filter_name}")
    for (source_name, filter_name), wanted in FILTER_SETTINGS.items():
        for f in (device_or_source(live, by_name, source_name) or {}).get("filters") or []:
            if f["name"] != filter_name:
                continue
            for key, value in wanted.items():
                if f["settings"].get(key) != value:
                    f["settings"][key] = value
                    added.append(f"{source_name} · {filter_name}: {key} = {value}")
    for source_name, (settings, fields) in SOURCE_SETTINGS.items():
        mine = by_name.get(source_name)
        if not mine:
            continue
        for key, value in settings.items():
            if mine["settings"].get(key) != value:
                mine["settings"][key] = value
                added.append(f"{source_name}: {key} = {value}")
        for key, value in fields.items():
            if mine.get(key) != value:
                mine[key] = value
                added.append(f"{source_name}: {key} = {value}")
    added += layer(live, by_name)
    added += na_sala(live, by_name)
    uuids = {name: s["uuid"] for name, s in by_name.items()}
    for s in new["sources"]:
        if s["id"] != "scene":
            continue
        mine = by_name[s["name"]]
        items = mine["settings"].setdefault("items", [])
        for it in s["settings"]["items"]:
            it["source_uuid"] = uuids[it["name"]]
            if mine is not s and (it["name"] in PLACED or (s["name"], it["name"]) in PLACED):
                for there in (i for i in items if i["name"] == it["name"]):
                    if any(not same(there.get(k), it[k]) for k in PLACE_FIELDS):
                        there.update({k: it[k] for k in PLACE_FIELDS})
                        added.append(f"{it['name']} reposicionado na cena {s['name']}")
            if mine is s or any(i["name"] == it["name"] for i in items):
                continue
            mine["settings"]["id_counter"] = mine["settings"].get("id_counter", len(items)) + 1
            items.append({**it, "id": mine["settings"]["id_counter"]})
            added.append(f"{it['name']} na cena {s['name']}")
    added += por_baixo(by_name)
    added += em_ordem(by_name, new)
    for s in new["sources"]:
        for action, binding in (s.get("hotkeys") or {}).items():
            mine = by_name[s["name"]].setdefault("hotkeys", {})
            if not mine.get(action):
                mine[action] = binding
                added.append(f"atalho {binding[0]['key'].removeprefix('OBS_KEY_')} → {s['name']}")
        if s["id"] == "scene" and s.get("private_settings", {}).get("transition"):
            by_name[s["name"]].setdefault("private_settings", {}).setdefault("transition", s["private_settings"]["transition"])
            by_name[s["name"]]["private_settings"].setdefault("transition_duration", s["private_settings"]["transition_duration"])
    added += retire(live, by_name)
    names = {t["name"] for t in live.get("transitions", [])}
    for t in new["transitions"]:
        if t["name"] not in names:
            live.setdefault("transitions", []).append(t)
            added.append(f"transição {t['name']}")
    # A new scene goes after the one before it here (Diversos + chat after Valorant + chat), else last.
    order = live.setdefault("scene_order", [])
    for i, o in enumerate(new["scene_order"]):
        names = [have["name"] for have in order]
        if o["name"] in names:
            continue
        before = next((n["name"] for n in reversed(new["scene_order"][:i]) if n["name"] in names), None)
        order.insert(names.index(before) + 1 if before else len(order), {"name": o["name"]})
    return added


def por_baixo(by_name):
    """UNDER: each item right under the one named (OBS lists a scene's items bottom first). Returns what it moved."""
    moved = []
    for (scene_name, name), above in UNDER.items():
        items = by_name.get(scene_name, {}).get("settings", {}).get("items", [])
        names = [i["name"] for i in items]
        if name not in names or above not in names or names.index(name) < names.index(above):
            continue
        it = items.pop(names.index(name))
        items.insert([i["name"] for i in items].index(above), it)
        moved.append(f"{name} embaixo de {above} na cena {scene_name}")
    return moved


def em_ordem(by_name, new):
    """Every scene's items in the order they have here (2026-12-25, Luan's OK: `merge` adds on top, so each scene had its
    own, with the call over the Pix's rain). An item only OBS has (the "Browser" capture) stays right over the one it was
    over. Returns the scenes it changed."""
    changed = []
    for s in new["sources"]:
        if s["id"] != "scene":
            continue
        rank = {i["name"]: n for n, i in enumerate(s["settings"]["items"])}
        settings = by_name[s["name"]]["settings"]
        keyed_items, last = [], -1
        for n, it in enumerate(settings.get("items", [])):
            last = rank.get(it["name"], last)
            keyed_items.append(((last, it["name"] not in rank, n), it))
        items = [it for _, it in sorted(keyed_items, key=lambda k: k[0])]
        if items != settings.get("items", []):
            settings["items"] = items
            changed.append(f"cena {s['name']} na ordem do obs.py")
    return changed


def layer(live, by_name):
    """Makes "Lance ruim" a layer (2026-11-24) in a collection where it's still a scene with Jogo inside it: it keeps
    its camera and lance.html, gets the filters (placed as Jogo's) between them, and loses Jogo, the apps and the
    sounds (Jogo has them); the new hidden item at the top of Jogo comes with the rest. Returns what it did."""
    mine = by_name.get(bad_play_layer["name"])
    items = (mine or {}).get("settings", {}).get("items", [])
    if not any(i["name"] == jogo["name"] for i in items):
        return []
    keep = [i for i in items if i["name"] in (camera["name"], bad_play["name"])]
    jogo_items = by_name.get(jogo["name"], {}).get("settings", {}).get("items", [])
    filters_there = next((i for i in jogo_items if i["name"] == filters["name"]), None)
    new_filters = item(filters, mine["settings"].get("id_counter", len(items)) + 1, **filters_at["game"])
    new_filters["source_uuid"] = by_name[filters["name"]]["uuid"]
    if filters_there:
        new_filters.update({k: filters_there[k] for k in PLACE_FIELDS if k in filters_there})
    mine["settings"]["id_counter"] = new_filters["id"]
    mine["settings"]["items"] = [i for i in keep if i["name"] == camera["name"]] + [new_filters] + \
                                [i for i in keep if i["name"] == bad_play["name"]]
    for i in mine["settings"]["items"]:
        i["visible"] = True
    gone = [i["name"] for i in items if i not in keep]
    return [f"Lance ruim virou camada: {', '.join(gone)} saíram, Filtros entrou"]


def na_sala(live, by_name):
    """Puts Luan inside Terapia's room (2026-12-06) in a collection where the room is still over the camera's hole: the
    room's page goes under the Filtros source (which cuts him out there and PLACED moves to in_room), the camera stays
    at the bottom, covered. Returns what it did."""
    mine = by_name.get("Terapia")
    items = (mine or {}).get("settings", {}).get("items", [])
    names = [i["name"] for i in items]
    if therapy["name"] not in names or filters["name"] not in names or names.index(therapy["name"]) < names.index(filters["name"]):
        return []
    room = items.pop(names.index(therapy["name"]))
    items.insert([i["name"] for i in items].index(filters["name"]), room)
    return [f"Terapia: {therapy['name']} foi pra baixo de {filters['name']} (ele dentro da sala)"]


def retire(live, by_name):
    """Takes out RETIRED_SCENES (with their place in the scene order), RETIRED_SOURCES (from every scene too) and
    RETIRED_TRANSITIONS. Returns what it took out."""
    done = []
    for name in sorted(RETIRED_SCENES | RETIRED_SOURCES):
        if name not in by_name:
            continue
        live["sources"] = [s for s in live["sources"] if s["name"] != name]
        del by_name[name]
        done.append(f"{'cena' if name in RETIRED_SCENES else 'fonte'} {name} removida")
    for s in live["sources"]:
        if s.get("id") == "scene":
            s["settings"]["items"] = [i for i in s["settings"].get("items", []) if i["name"] not in RETIRED_SCENES | RETIRED_SOURCES]
    live["scene_order"] = [o for o in live.get("scene_order", []) if o["name"] not in RETIRED_SCENES]
    for t in [t for t in live.get("transitions", []) if t["name"] in RETIRED_TRANSITIONS]:
        live["transitions"].remove(t)
        done.append(f"transição {t['name']} removida")
    if live.get("current_transition") in RETIRED_TRANSITIONS:
        live["current_transition"] = "muanlartins"
    return done


def replay_buffer_off():
    """OBS's own Replay Buffer off in each profile ([AdvOut] and [SimpleOutput] RecRB): it only kept 20 s for the VAR.
    And the profiles record on the recordings HD (VIDEOS) since 2026-12-11: RecFilePath, FilePath and FFFilePath in
    C:\\Users\\muanl\\Videos (or a folder of it) move there. Returns the profiles it changed."""
    changed = []
    old_videos = re.escape("C:\\\\Users\\\\muanl\\\\Videos")  # as basic.ini writes it, its backslashes doubled
    for ini in sorted((OBS / "basic/profiles").glob("*/basic.ini")):
        text = ini.read_text(encoding="utf-8-sig")
        new = re.sub(r"^RecRB=true$", "RecRB=false", text, flags=re.M)
        new = re.sub(rf"^((?:Rec|FF)?FilePath=){old_videos}(?=\\\\|$)", lambda m: m[1] + VIDEOS.replace("\\", "\\\\"),
                     new, flags=re.M)
        if new != text:
            shutil.copy(ini, ini.with_name(f"basic.ini.antes-{time.strftime('%Y%m%d-%H%M%S')}"))
            ini.write_text(new, encoding="utf-8")
            changed.append(ini.parent.name)
    return changed


def record_paths(live):
    """The Source Record filters already in OBS record where they should, "Gravar jogo" in JOGO and "Gravar câmera" in
    VIDEOS: merge only adds what's missing, so a filter keeps the path it was made with. Returns what it moved."""
    moved = []
    for src in live["sources"]:
        for f in src.get("filters", []):
            certa = JOGO if f.get("name") == "Gravar jogo" else VIDEOS
            if f.get("id") == "source_record_filter" and f.get("settings", {}).get("path", "") != certa:
                f.setdefault("settings", {})["path"] = certa
                moved.append(f"{certa}: {src['name']} · {f['name']}")
    return moved


def keyed(live, new):
    """The (name, fragment) of a browser source in `live` showing `new`'s page with a #fragment (a key), if any."""
    url = new["settings"].get("url", "")
    if new["id"] != "browser_source" or "#" in url:
        return None
    page = url.split("?")[0]
    return next(((s["name"], s["settings"]["url"].split("#", 1)[1]) for s in live["sources"]
                 if s.get("id") == "browser_source" and "#" in s["settings"].get("url", "")
                 and s["settings"]["url"].split("#")[0].split("?")[0] == page), None)


def add_docks(live):
    """Our docks in OBS's custom browser docks, each with the websocket password in its URL, or the Σ key for the ones
    in DOCK_KEYS (never printed). Returns what it changed."""
    ini = OBS / "user.ini"
    text = ini.read_text(encoding="utf-8-sig")
    line = re.search(r"^ExtraBrowserDocks=(.*)$", text, re.M)
    docks = json.loads(line.group(1)) if line else []
    retired = [d for d in docks if d.get("title") in RETIRED_DOCKS]
    docks = [d for d in docks if d not in retired]
    renamed = [d for d in docks if d.get("title") in RENAMED_DOCKS and not any(o.get("title") == RENAMED_DOCKS[d["title"]] for o in docks)]
    changes = [f"{d['title']} → {RENAMED_DOCKS[d['title']]}" for d in renamed]
    for d in renamed:
        d["title"] = RENAMED_DOCKS[d["title"]]
    missing = [d for d in DOCKS if not any(have.get("title") == d[0] for have in docks)]
    if not missing and not retired and not renamed:
        return []
    password = json.loads((OBS / "plugin_config/obs-websocket/config.json").read_text())["server_password"]

    def fragment(title):
        if title not in DOCK_KEYS:
            return f"obs={password}"
        return next((s["settings"]["url"].split("#", 1)[1] for s in live["sources"]
                     if s.get("id") == "browser_source" and "#" in s["settings"].get("url", "")
                     and s["settings"]["url"].split("#")[0].split("?")[0].endswith("/" + DOCK_KEYS[title])), None)
    keyless = [title for title, _ in missing if fragment(title) is None]
    missing = [d for d in missing if d[0] not in keyless]
    docks += [{"title": title, "url": f"{url}#{fragment(title)}", "uuid": str(uuid.uuid4())} for title, url in missing]
    value = "ExtraBrowserDocks=" + json.dumps(docks, ensure_ascii=False, separators=(",", ":"))
    # A function as the replacement, so re.sub leaves the value's backslashes alone.
    text = re.sub(r"^ExtraBrowserDocks=.*$", lambda _: value, text, count=1, flags=re.M) if line else text.replace("[BasicWindow]\n", f"[BasicWindow]\n{value}\n", 1)
    ini.write_text(text, encoding="utf-8")
    return changes + [title for title, _ in missing] + [f"{d['title']} (tirado)" for d in retired] + [f"{t} (sem a chave do Σ: não adicionado)" for t in keyless]


def clashes(live):
    """Our hotkeys that OBS already gives to something else: a source in the collection or the profiles' own
    (start recording and the like, in each profile's basic.ini, read for its OBS_KEY_ lines only)."""
    ours = {b[0]["key"]: s["name"] for s in collection["sources"] for b in (s.get("hotkeys") or {}).values() if b}
    taken = []
    for s in live["sources"]:
        for action, binding in (s.get("hotkeys") or {}).items():
            for b in binding or []:
                if (s["name"], action, b.get("key")) in RETIRED:
                    continue
                if b.get("key") in ours and ours[b["key"]] != s["name"]:
                    taken.append(f"{b['key'].removeprefix('OBS_KEY_')}: {ours[b['key']]} × {s['name']} ({action})")
    for ini in sorted((OBS / "basic/profiles").glob("*/basic.ini")):
        for line in ini.read_text(encoding="utf-8-sig", errors="replace").splitlines():
            action = line.split("=", 1)[0]
            for key in re.findall(r'"key":\s*"(OBS_KEY_[A-Z0-9]+)"', line):
                if key in ours:
                    taken.append(f"{key.removeprefix('OBS_KEY_')}: {ours[key]} × {action} (perfil {ini.parent.name})")
    return taken


def install_voices():
    """The voice filters' effect where the "Voz" filter loads it (VOICE_DLL), built first if need be. OBS is closed
    here: open, it holds the file."""
    built = Path(__file__).resolve().parents[2] / "scripts/vozes/vozes.dll"
    if not built.exists():
        subprocess.run([str(built.with_name("build.sh"))], check=True)
    target = Path("/mnt/c" + VOICE_DLL[2:].replace("\\", "/"))
    if target.exists() and target.read_bytes() == built.read_bytes():
        return f"vozes.dll já estava em {target.parent}"
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(built, target)
    return f"vozes.dll copiado para {target.parent}"


def apply(dry=False):
    live = json.loads(LIVE.read_text(encoding="utf-8"))
    rename(live)  # a renamed scene keeps its own hotkey: not a clash with itself
    if taken := clashes(live):
        raise SystemExit("Atalhos que o OBS já usa:\n" + "\n".join(taken) + "\nTroque as teclas em obs.py e rode de novo.")
    if dry:
        live = json.loads(LIVE.read_text(encoding="utf-8"))
        added = merge(live, collection) + [f"gravação em {name}" for name in record_paths(live)]
        print("\n".join(added) or "nada novo na coleção")
        print("(nada foi escrito: --dry-run)")
        return
    running = subprocess.run(["tasklist.exe", "/FI", "IMAGENAME eq obs64.exe"], capture_output=True, encoding="cp850").stdout
    if "obs64.exe" in running:
        raise SystemExit("O OBS está aberto: feche e rode de novo (ele reescreve esses arquivos ao sair).")
    stamp = time.strftime("%Y%m%d-%H%M%S")
    shutil.copy(LIVE, LIVE.with_name(f"{LIVE.name}.antes-{stamp}"))
    shutil.copy(OBS / "user.ini", OBS / f"user.ini.antes-{stamp}")
    live = json.loads(LIVE.read_text(encoding="utf-8"))
    added = merge(live, collection)
    added += [f"gravação em {name}" for name in record_paths(live)]
    LIVE.write_text(json.dumps(live, ensure_ascii=False, indent=4), encoding="utf-8")
    sons = Path("/mnt/c/Users/muanl/Documents/muanlartins-obs/sons")
    sons.mkdir(parents=True, exist_ok=True)
    shutil.copy(Path(__file__).resolve().parent / "gatilho.webm", sons / "gatilho.webm")  # the triggers' file
    print("\n".join(added) or "nada novo na coleção")
    print(f"arquivo dos gatilhos em {sons}")
    for name in ("transicao-terapia.webm",):
        webm = Path(__file__).resolve().parents[2] / "public/stream" / name
        if webm.exists():
            shutil.copy(webm, sons.parent / webm.name)
            print(f"{name} copiado para {sons.parent}")
    print(install_voices())
    print(f"docks: {', '.join(docks)}" if (docks := add_docks(live)) else "os docks já estavam lá")
    print(f"Replay Buffer desligado e gravação em {VIDEOS} no perfil {', '.join(off)}" if (off := replay_buffer_off())
          else f"Replay Buffer já estava desligado e a gravação em {VIDEOS}")
    print(f"cópias de antes: {LIVE.name}.antes-{stamp}, user.ini.antes-{stamp}")


# Only as a script: imported (to compare the collection with OBS's), it must never write (2026-12-25: it did).
if __name__ == "__main__":
    if "--apply" in sys.argv:
        apply(dry="--dry-run" in sys.argv)
    else:
        json.dump(collection, sys.stdout, ensure_ascii=False, indent=2)
        print()
