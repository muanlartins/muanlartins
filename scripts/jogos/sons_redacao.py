"""STOP's typewriters (public/stream/jogos/stop/sons/; Luan, 2027-01-01: the synthesized keys "parecendo pipoca"): real
people typing on real machines, all CC0 from Freesound (freesound.org/s/<id>). Each machine is one unbroken take, its
hands' rhythm and all; maquinas.json says when every key lands and when the carriage goes back, so the newsroom's hands
and carriages (stop/gente.js) move to the very sound that plays. `fundo` is the rest of the room, far off.

  <a Python with numpy> scripts/jogos/sons_redacao.py [--ver out.png]       (needs ffmpeg and ringue.py's cache)
"""

import json
import sys
from pathlib import Path

import numpy as np

SITE = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(SITE / "brand" / "twitch"))
from ringue import baixar, ffmpeg  # noqa: E402

OUT = SITE / "public" / "stream" / "jogos" / "stop" / "sons"
SR = 48000
# name: (Freesound id, author id, the stretches kept, when the carriage goes back), all in the recording's own seconds: read
# off its spectrogram, where a return is a level hiss between the bell and the next line
MAQUINAS = {
    # BennettFilmTeacher, Typewriter: Smith-Corona Corsair 1960s
    "smith": (608063, 7254895, [(29.5, 41.1), (43.0, 44.7), (46.5, 60.4), (61.15, 62.4), (63.95, 80.9), (83.0, 84.3)], [(43.25, 44.42), (61.35, 62.17), (83.2, 84.0)]),
    # evsecrets, Typing on a typewriter with ding at end of each line
    "linhas": (334458, 2367065, [(13.0, 61.7)], [(29.15, 29.9), (40.45, 41.3), (60.15, 61.05)]),
    # megashroom, Typewriter 170428_1482
    "portatil": (390343, 1830834, [(20.6, 70.6)], [(25.15, 25.72), (40.62, 41.02), (57.15, 57.6), (70.0, 70.35)]),
}
FUNDO = [(123344, 1848966, 34, 24), (390343, 1830834, 62, 24), (334458, 2367065, 58, 24), (608063, 7254895, 160, 24), (123344, 1848966, 70, 24)]  # 123344: keithpeter, typewriter-olivetti-lettra-22
CURTOS = {
    "volta": (345955, 191884, 1.68, 1.1),  # knufds, Typewriter bell & carriage reset: the carriage alone
    "sino": (345955, 191884, 0.1, 1.15),  # the bell alone
    "folha": (697389, 5135931, 74.05, 0.6),  # Gate13, Typewriter Sounds: the sheet pulled out
}


def ler(sid, autor, ini, dur):
    return np.frombuffer(ffmpeg("-ss", ini, "-t", dur, "-i", baixar(sid, autor), "-ac", 1, "-ar", SR, "-f", "f32le", "-"), np.float32).copy()


def gravar(nome, x, taxa="80k"):
    ffmpeg_in = OUT / f"{nome}.f32"
    x.astype(np.float32).tofile(ffmpeg_in)
    ffmpeg("-f", "f32le", "-ar", SR, "-ac", 1, "-i", ffmpeg_in, "-c:a", "libmp3lame", "-b:a", taxa, OUT / f"{nome}.mp3")
    ffmpeg_in.unlink()


def envelope(x, h=240):
    return np.sqrt(np.add.reduceat(x**2, np.arange(0, len(x), h)) / h)


def batidas(x):
    """When each key lands: the envelope's sharp peaks, 75 ms apart at least (a key's own release comes sooner)."""
    e = envelope(x)
    forte = np.percentile(e, 99)
    sai = []
    for i in range(3, len(e) - 3):
        if e[i] > 0.13 * forte and e[i] == e[i - 3 : i + 4].max() and e[i] > 3.0 * e[max(0, i - 8) : i - 2].mean():
            if sai and (i - sai[-1][0]) * 0.005 < 0.075:
                if e[i] > sai[-1][1]:
                    sai[-1] = (i, e[i])
            else:
                sai.append((i, e[i]))
    return [[round(i * 0.005, 3), round(float(min(1, v / forte)), 2)] for i, v in sai]


def emendar(sid, autor, partes, voltas):
    """The stretches one after the other, their ends faded, and the returns moved along with them."""
    x, v, t = [], [], 0.0
    for a, b in partes:
        y = ler(sid, autor, a, b - a)
        y[:480] *= np.linspace(0, 1, 480)
        y[-2400:] *= np.linspace(1, 0, 2400)
        x.append(y)
        v += [[round(i - a + t, 3), round(f - a + t, 3)] for i, f in voltas if a <= i < b]
        t += len(y) / SR
    return np.concatenate(x), v


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    tudo = {}
    for nome, p in MAQUINAS.items():
        x, v = emendar(*p)
        x *= 0.1 / np.percentile(envelope(x), 97)
        x = np.tanh(x * 1.2) / 1.2  # the hardest keys rounded, not clipped
        t = [k for k in batidas(x) if not any(a - 0.02 < k[0] < b + 0.06 for a, b in v)]
        tudo[nome] = {"dur": round(len(x) / SR, 2), "teclas": t, "voltas": v}
        gravar(nome, x)
        d = np.diff([k[0] for k in t])
        print(nome, len(t), "keys, gaps p10/50/90", np.percentile(d, [10, 50, 90]).round(3), "returns", tudo[nome]["voltas"])
    # the far room: five at once, each from a place of its own, its edge worn off by the distance, looped over a second
    n = 21 * SR
    mix = np.zeros(n + SR)
    for k, p in enumerate(FUNDO):
        x = ler(*p)[: n + SR]
        x = x / np.percentile(envelope(x), 97)
        X = np.fft.rfft(x)
        f = np.fft.rfftfreq(len(x), 1 / SR)
        X *= 1 / np.sqrt(1 + (f / (1500 + 350 * k)) ** 4) * (f > 90)
        mix[: len(x)] += np.fft.irfft(X, len(x)) * (0.9 - 0.1 * k)
    s = np.linspace(0, 1, SR)
    laco = mix[:n].copy()
    laco[:SR] = laco[:SR] * np.sqrt(s) + mix[n : n + SR] * np.sqrt(1 - s)
    rng = np.random.default_rng(7)
    sala = rng.normal(size=int(0.5 * SR)) * np.exp(-np.arange(int(0.5 * SR)) / (0.11 * SR))
    molhado = np.fft.irfft(np.fft.rfft(laco) * np.fft.rfft(sala, n), n)  # circular: the tail wraps with the loop
    laco = laco + molhado * 0.9 * laco.std() / molhado.std()
    gravar("fundo", laco * 0.05 / np.percentile(envelope(laco), 90), "64k")
    for nome, p in CURTOS.items():
        x = ler(*p)
        x[-4800:] *= np.linspace(1, 0, 4800)
        x[:96] *= np.linspace(0, 1, 96)
        gravar(nome, x * 0.6 / np.abs(x).max())
    (OUT / "maquinas.json").write_text(json.dumps(tudo, separators=(",", ":")) + "\n")
    if "--ver" in sys.argv:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        fig, ax = plt.subplots(3, 1, figsize=(22, 8))
        for a, nome in zip(ax, MAQUINAS):
            x = np.frombuffer(ffmpeg("-i", OUT / f"{nome}.mp3", "-ss", 20, "-t", 30, "-ac", 1, "-ar", SR, "-f", "f32le", "-"), np.float32)
            a.specgram(x + 1e-7, NFFT=512, noverlap=256, Fs=SR, vmin=-130, vmax=-50)
            a.vlines([k[0] - 20 for k in tudo[nome]["teclas"] if 20 < k[0] < 50], 14000, 17000, "r", lw=1)
            for i, f in tudo[nome]["voltas"]:
                a.axvspan(i - 20, f - 20, 0.7, 0.8, color="w")
            a.set_xlim(0, 30)
            a.set_title(nome, fontsize=8)
        plt.tight_layout()
        plt.savefig(sys.argv[sys.argv.index("--ver") + 1], dpi=60)


if __name__ == "__main__":
    main()
