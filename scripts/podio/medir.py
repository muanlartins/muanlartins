# uv run --no-project --with numpy --with scipy python3 scripts/podio/medir.py <saida.mp4>: the loudness of a preview
# mixed by mixar.mjs: the narrator's lines, what's under them, and the scene between them (400 ms blocks, K-weighted).
import sys, numpy as np
from scipy.signal import lfilter
def ler(n): return np.fromfile(f"{sys.argv[1]}.{n}.pcm", np.int16).reshape(-1, 2).astype(np.float64) / 32768
def k(x):
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0)
    return lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], x, axis=0)
tudo, voz = ler("tudo"), ler("voz")
pico = 20 * np.log10(np.abs(tudo).max())
n = min(len(tudo), len(voz)); tudo, voz = tudo[:n], voz[:n]
H = 4800
def blocos(x):
    p = (k(x) ** 2).sum(1); m = len(p) // H
    return p[: m * H].reshape(m, H).mean(1)
def lufs(p): return -0.691 + 10 * np.log10(np.mean(p) + 1e-12)
pv, pr, pt = blocos(voz), blocos(tudo - voz), blocos(tudo)
fala = -0.691 + 10 * np.log10(pv + 1e-12) > -32
print(f"pico {pico:.1f} dBFS; voz {lufs(pv[fala]):.1f}; por baixo dela {lufs(pr[fala]):.1f}; sem fala {lufs(pt[~fala]):.1f}; tudo {lufs(pt):.1f} LUFS")
passo = 50
for i in range(0, len(pt), passo):
    f = fala[i:i + passo]
    print(f"{i / 10:5.0f} s  voz {lufs(pv[i:i+passo][f]) if f.any() else float('nan'):6.1f}  resto {lufs(pr[i:i + passo]):6.1f}")
