"""The birthday's crowd (2026-12-31, Luan: the guests' arrival sounded odd, and the start of the parabéns wanted "uma
atmosfera brasileira de gritaiada e farra"): real recordings, all CC0 from Freesound (freesound.org/s/<id>), cut,
faded and loudness-normalized into public/stream/sons/festa/, which festa/aniversario.js plays.

  python3 brand/twitch/festa_sons.py [name…]       (needs ffmpeg; the previews are kept in ~/.cache, as torcida.py's)

Whisper looked for words in every take: the bar's talk is a murmur in its first half minute, and the men's "boo" in the
middle of 675058 is cut around.
"""

import subprocess
import sys

from torcida import SITE, preview

OUT = SITE / "public" / "stream" / "sons" / "festa"

# name: (Freesound id, preview, start s, seconds, LUFS, fade in, fade out)
TAKES = {
    "conversa": (660454, "660/660454_5570855", 1, 28, -27, 1.5, 1.5),  # Castleguard, a Brazilian bar's chatter: the bed
    "farra-assobio": (675058, "675/675058_2524442", 0.6, 9, -17, 0.05, 2),  # craigsmith, men cheer, clap and whistle
    "farra-palmas": (675058, "675/675058_2524442", 28, 12.5, -17, 0.4, 2.5),  # the same, later on
    "farra-yay": (848423, "848/848423_71257", 0, 7, -17, 0.05, 1.5),  # qubodup, cheers and yays, close
    "farra-gritos": (184416, "184/184416_71257", 1, 7.4, -18, 0.05, 1.2),  # qubodup, women and girls cheering
    "farra-chegou": (803833, "803/803833_2524442", 0, 4.4, -19, 0.05, 1.5),  # craigsmith, a birthday party's cheer
    "farra-multidao": (764055, "764/764055_11744683", 1, 12.5, -19, 0.2, 3),  # ShangusBurger, cheering and whistling
    "lingua-1": (332172, "332/332172_3616957", 0, 0.9, -23, 0.01, 0.1),  # funisfun8, party blowers
    "lingua-2": (332172, "332/332172_3616957", 2.4, 1.3, -23, 0.01, 0.1),
    "lingua-3": (332172, "332/332172_3616957", 47.4, 2.0, -23, 0.01, 0.1),
    "encher": (760346, "760/760346_13504080", 0.2, 6, -31, 0.05, 0.4),  # xkeril, somebody blowing up a balloon
    # the gifts and the toast (2027-01-01, festa/presentes.js)
    "papel": (173939, "173/173939_3229685", 1.6, 2.6, -20, 0.05, 0.5),  # JohnsonBrandEditing, a gift torn open
    "rufo": (191718, "191/191718_185249", 1.0, 3.7, -20, 0.3, 0.25),  # adriann, a drum roll that grows into its hit
    "oooh": (870652, "870/870652_18412227", 0.35, 2.3, -18, 0.05, 0.5),  # CHallSmith, a group's ooh
    "aaah": (870652, "870/870652_18412227", 3.9, 2.2, -18, 0.05, 0.5),  # the same group's aah
    "risada": (138112, "138/138112_1572282", 0.6, 2.6, -20, 0.05, 0.7),  # snakebarney, a small crowd laughing
    "susto": (264376, "264/264376_1654262", 0.3, 3.2, -19, 0.05, 1.2),  # HowardV, a small crowd's gasp
    "tintim": (458408, "458/458408_9159316", 0.4, 2.6, -20, 0.01, 0.8),  # Breviceps, champagne glasses meeting
}


def cut(name: str):
    sid, path, start, dur, lufs, fi, fo = TAKES[name]
    OUT.mkdir(parents=True, exist_ok=True)
    out = OUT / f"{name}.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-t", str(dur), "-i", str(preview(sid, path)), "-af",
                    f"highpass=f=70,afade=t=in:d={fi},afade=t=out:st={dur - fo:.2f}:d={fo},"
                    f"apad=whole_dur={max(dur, 3.2)},loudnorm=I={lufs}:TP=-2:LRA=11,atrim=0:{dur},aresample=48000",
                    "-ac", "2", "-c:a", "libmp3lame", "-b:a", "128k", str(out)], check=True)
    print(out.relative_to(SITE))


if __name__ == "__main__":
    for name in sys.argv[1:] or TAKES:
        cut(name)
