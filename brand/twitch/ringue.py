"""The Ringue's sounds (public/stream/ringue/sons/; Luan, 2026-12-25: "trazer o barulho da torcida na hora da briga, que
está completamente ausente"): real recordings, all CC0 from Freesound (freesound.org/s/<id>), cut, levelled and laid in
a few files that public/stream/ringue/som.js mixes live. Beds loop, crossfaded there; the short ones (a crowd's "oh",
a glove on a body) go one after the other in one file each, at the seconds sons.json says.

  python3 brand/twitch/ringue.py       (needs ffmpeg; downloads Freesound's previews into ~/.cache)
"""

import json
import subprocess
import urllib.request
from pathlib import Path

SITE = Path(__file__).resolve().parents[2]
OUT = SITE / "public" / "stream" / "ringue" / "sons"
CACHE = Path.home() / ".cache" / "muanlartins" / "freesound"

# name: (Freesound id, author id, start s, seconds, LUFS)
CAMAS = {
    "sala": (486206, 2524442, 17, 30, -23),  # craigsmith, R07-06 Boxing Match: the hall between the exchanges
    "gritos": (438404, 2524442, 3, 46, -20),  # craigsmith, G29-44 Fight Crowd Yelling: the crowd on its feet
    "festa": (486214, 2524442, 2.5, 30, -20),  # craigsmith, R07-27 Sporting Event with Steady Cheers
    "aplauso": (480689, 2524442, 0.6, 17, -20),  # craigsmith, R07-08 Applause and Whistles
}
# name: [(id, author id, start s, seconds)], each cut from its first sound
CURTOS = {
    "oh": [
        *[(264499, 3890365, a, d) for a, d in ((0, 1.9), (2.1, 2.4), (6, 1.8), (8.35, 1.7), (11.15, 2), (13.95, 1.9), (22, 2.6))],  # Crowd Ooohs and Ahhhs in Excitement
        *[(488472, 9616576, a, d) for a, d in ((0, 2.3), (3.1, 2.5), (6.4, 2.2), (10, 1.2))],  # Small crowd reactions
    ],
    "susto": [(324898, 2104797, 0.65, 2.7), (264376, 1654262, 0, 3)],  # Crowd shock · small crowd gasp
    "luva": [(637254, 612689, a, 0.24) for a in (0.33, 0.66, 1.0, 1.4, 1.87, 2.17, 2.5, 5.05, 5.4, 6.0)],  # kyles, boxing glove punches close
    "pancada": [(383883, 7146007, a, 0.5) for a in (1.05, 3.4, 5.72, 7.42, 11.0, 13.78)],  # Punch Fist Fight Heavy Hit
    "gongo": [(438626, 2524442, 10.95, 2.5)],  # craigsmith, G39-09 Boxing Fight Bell
}


def baixar(sid, autor):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f"{sid}.mp3"
    if not f.exists() or f.stat().st_size < 10_000:
        req = urllib.request.Request(f"https://cdn.freesound.org/previews/{sid // 1000}/{sid}_{autor}-hq.mp3", headers={"User-Agent": "Mozilla/5.0"})
        f.write_bytes(urllib.request.urlopen(req, timeout=120).read())
    return f


def ffmpeg(*a):
    return subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, a)], check=True, capture_output=True).stdout


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for nome, (sid, autor, ini, dur, lufs) in CAMAS.items():
        ffmpeg("-ss", ini, "-t", dur, "-i", baixar(sid, autor), "-af", f"loudnorm=I={lufs}:TP=-2:LRA=9,aresample=48000",
               "-ac", 2, "-c:a", "libmp3lame", "-b:a", "128k", OUT / f"{nome}.mp3")
    SR = 48000
    onde = {}
    for nome, cortes in CURTOS.items():
        import numpy as np

        tudo, t, lista = [], 0.1, []
        tudo.append(np.zeros((int(0.1 * SR), 2), np.float32))
        for sid, autor, ini, dur in cortes:
            x = np.frombuffer(ffmpeg("-ss", ini, "-t", dur, "-i", baixar(sid, autor), "-ac", 2, "-ar", SR, "-f", "f32le", "-"), np.float32).reshape(-1, 2).copy()
            e = np.abs(x).max(1)
            # from where it starts sounding, a hit's attack kept whole
            i0 = max(0, int(np.argmax(e > e.max() * (0.25 if dur < 1 else 0.06))) - int(0.004 * SR))
            x = x[i0:]
            sai = min(len(x), int((0.08 if dur < 1 else 0.5) * SR))
            x[-sai:] *= np.linspace(1, 0, sai)[:, None] ** 1.5
            x[:96] *= np.linspace(0, 1, 96)[:, None]
            # every one as loud as the others: by its loudest 0.3 s, never past the ceiling
            n = min(len(x), int((0.05 if dur < 1 else 0.3) * SR))
            forca = max(np.sqrt((x[i:i + n] ** 2).mean()) for i in range(0, max(1, len(x) - n + 1), max(1, n // 4)))
            x *= min(0.22 / forca, 0.95 / np.abs(x).max())
            lista.append([round(t, 3), round(len(x) / SR, 3)])
            folga = np.zeros((int(0.15 * SR), 2), np.float32)
            tudo += [x, folga]
            t += (len(x) + len(folga)) / SR
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "160k",
                        str(OUT / f"{nome}.mp3")], input=np.concatenate(tudo).astype(np.float32).tobytes(), check=True)
        onde[nome] = lista
    (OUT / "sons.json").write_text(json.dumps(onde, indent=1).replace("\n   ", " ").replace("\n  ]", " ]") + "\n")
    for f in sorted(OUT.iterdir()):
        print(f.relative_to(SITE), f.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
