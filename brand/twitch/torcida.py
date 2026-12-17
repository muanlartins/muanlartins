"""The Campeonato's crowd (2026-12-15, Luan: more variety and intensity between the matches, "um tambor melhor,
porque o atual está muito curto, e palmas com mais intensidade de campeonato"): real stadium recordings, all CC0
from Freesound (freesound.org/s/<id>), cut, faded and loudness-normalized into public/stream/sons/torcida/, which
campeonato.html plays by kind (each press of a kind draws one of its takes, never the one just played).

  python3 brand/twitch/torcida.py [name…]       (needs ffmpeg; downloads Freesound's previews into ~/.cache)

Every take was heard by whisper for words: club chants with names (a Chilean "Estrella Roja", Roma's, a bar's radio
with a song) are out or cut around. The anthems are brand/twitch/hinos.py's. After Luan heard the first previews
(2026-12-15) only the applause, the horns, the beds and three of the drums stayed; the uuuh, the chants, the roars and
two drums ("muito esquisitas") went, and torcida-sons.js composes its kinds from what stayed.
"""

import subprocess
import sys
import urllib.request
from pathlib import Path

SITE = Path(__file__).resolve().parents[2]
OUT = SITE / "public" / "stream" / "sons" / "torcida"
CACHE = Path.home() / ".cache" / "muanlartins" / "freesound"

# name: (Freesound id, preview URL, start s, seconds, LUFS) — the kinds are the name's first word.
TAKES = {
    # tambor: the fans' drums, long (Luan: the old one, 2.8 s, "muito curto")
    "tambor-surdo": (334469, "334/334469_2259055", 2, 24, -18),  # dacarpe, End of Brazilian Carnival: a surdo's beat
    "tambor-samba": (564823, "564/564823_12695362", 4, 22, -18),  # raquelgalvao, Samba: a bateria
    "tambor-organizada": (503091, "503/503091_752810", 0, 36, -18),  # Bruna32U, torcida organizada 4
    # palmas: the crowd clapping in time
    "palmas-ovacao": (504647, "504/504647_10725617", 38, 18, -18),  # tosha73, Ovation: it turns rhythmic
    "palmas-ritmadas": (438396, "438/438396_2524442", 62, 19, -18),  # craigsmith, Rhythmic Crowd Cheers Claps
    "palmas-arena": (455660, "455/455660_612689", 34, 16, -17),  # kyles, applause cheer, large crowd, encore
    # buzina: horns and vuvuzelas
    "buzina-corneta": (554508, "554/554508_1030167", 11, 13, -19),  # cupido-1, hooter
    "buzina-vuvuzela": (417136, "417/417136_7834424", 128, 14, -19),  # GirlWithSoundRecorder, Vuvuzelas
    "buzina-festa": (381673, "381/381673_1661766", 40, 15, -19),  # felix.blume, horns and vuvuzelas, a victory
    # clima: beds under the screens between games, long, quieter (they loop, crossfaded)
    "clima-batucada": (411465, "411/411465_1661766", 60, 90, -22),  # felix.blume, Batucada rehearsal in Chile
    "clima-rua": (99496, "99/99496_1535323", 0, 90, -22),  # Julien_Matthey, Soccer Supporters in the Street
    "clima-estadio": (612131, "612/612131_1661766", 0, 27, -22),  # felix.blume, 60k persons in a Brazilian stadium
}


def preview(sid: int, path: str) -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f"{sid}.mp3"
    if not f.exists() or f.stat().st_size < 10_000:
        req = urllib.request.Request(f"https://cdn.freesound.org/previews/{path}-hq.mp3", headers={"User-Agent": "Mozilla/5.0"})
        f.write_bytes(urllib.request.urlopen(req, timeout=120).read())
    return f


def cut(name: str):
    sid, path, start, dur, lufs = TAKES[name]
    src = preview(sid, path)
    fade_in = 0.25 if not name.startswith("clima") else 2
    fade_out = 1.5 if not name.startswith("clima") else 3
    OUT.mkdir(parents=True, exist_ok=True)
    out = OUT / f"{name}.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-t", str(dur), "-i", str(src), "-af",
                    f"afade=t=in:d={fade_in},afade=t=out:st={max(0, dur - fade_out):.2f}:d={fade_out},"
                    f"loudnorm=I={lufs}:TP=-2:LRA=11,aresample=48000", "-ac", "2", "-c:a", "libmp3lame", "-b:a", "160k",
                    str(out)], check=True)
    print(out.relative_to(SITE))


if __name__ == "__main__":
    for name in sys.argv[1:] or TAKES:
        cut(name)
