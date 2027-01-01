# The batatinha's doll (public/stream/jogos/ultimodepe/voz.mp3, voz.json): her nine syllables read apart by edge-tts, each
# trimmed and moved to its note, the phone's tune (components/site/jogar/avisos.ts, CANTO). Run it in an empty folder:
#   ~/.local/share/muanlartins/voz-expressiva/leve/bin/python <repo>/scripts/jogos/voz/batatinha.py pt-BR-ThalitaMultilingualNeural
#   ffmpeg -i voz.wav -c:a libmp3lame -q:a 3 voz.mp3
import asyncio, json, subprocess, sys
import numpy as np, parselmouth, edge_tts, soundfile as sf
from parselmouth.praat import call
VOZ = sys.argv[1]
SIL = ["Bá", "tá", "ti", "nha", "fri", "tá", "um", "dois", "três"]
NOTA = [587, 587, 698, 698, 587, 523, 587, 698, 880]
SR = 44100
async def ler(i, s):
    for k in range(5):
        try:
            await edge_tts.Communicate(s + ("!" if i > 5 else "."), VOZ, rate="-15%", pitch="+20Hz").save(f"{i}.mp3"); return
        except Exception as e: err = e; await asyncio.sleep(1 + k)
    raise err
async def main(): await asyncio.gather(*(ler(i, s) for i, s in enumerate(SIL)))
asyncio.run(main())
out, marcas, t = [], [], 0
for i, s in enumerate(SIL):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{i}.mp3", "-ac", "1", "-ar", str(SR), f"{i}.wav"], check=True)
    x, _ = sf.read(f"{i}.wav")
    e = np.convolve(np.abs(x), np.ones(441) / 441, "same"); on = np.where(e > 0.06 * e.max())[0]
    x = x[max(0, on[0] - 300): on[-1] + 1200]
    snd = parselmouth.Sound(x, SR)
    dur = snd.duration
    alvo = min(0.62 if i == 8 else 0.42, max(0.26, dur * 0.8))
    man = call(snd, "To Manipulation", 0.005, 90, 600)
    pt = call(man, "Extract pitch tier"); call(pt, "Remove points between", 0, dur)
    f = NOTA[i] / 1.5  # a fifth under the music box: a child, not a whistle
    n = 24
    for k in range(n): call(pt, "Add point", dur * (k + .5) / n, f * (1 + 0.012 * np.sin(k * 1.6)))
    call([pt, man], "Replace pitch tier")
    dt = call(man, "Extract duration tier"); call(dt, "Remove points between", 0, dur); call(dt, "Add point", dur / 2, alvo / dur)
    call([dt, man], "Replace duration tier")
    y = call(man, "Get resynthesis (overlap-add)")
    y = call(y, "Change gender", 75, 900, 1.16, 0, 1, 1).values[0]  # a smaller mouth
    y = y / (np.sqrt(np.mean(y ** 2)) + 1e-9) * 0.13; y = np.tanh(y * 1.2) / 1.2
    nf = 400; y[:120] *= np.linspace(0, 1, 120); y[-nf:] *= np.linspace(1, 0, nf)
    marcas.append([round(t, 4), round(len(y) / SR, 4)]); out += [y, np.zeros(int(.06 * SR))]; t += len(y) / SR + int(.06 * SR) / SR
    p = parselmouth.Sound(y, SR).to_pitch(pitch_floor=150, pitch_ceiling=900).selected_array["frequency"]; p = p[p > 0]
    print(s, round(dur, 2), "->", round(len(y) / SR, 2), "alvo", round(f), "mediu", round(float(np.median(p))) if len(p) else None)
sf.write("voz.wav", np.concatenate(out), SR); json.dump(marcas, open("voz.json", "w"))
