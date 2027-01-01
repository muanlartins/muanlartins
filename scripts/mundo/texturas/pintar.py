# The world's painted textures (mundo/estilo.md), made from code: tiles of 512, one under the other in one picture.
# Red is how light the paint is there (128: the piece's own colour), green the height the light plays on.
#   uv run --no-project --with numpy --with pillow python3 -I scripts/mundo/texturas/pintar.py <out.png>
import math, sys
import numpy as np
from PIL import Image

N = 512
G = np.random.default_rng(11)
yy, xx = np.mgrid[0:N, 0:N] / N

def ruido(de, ate, semente, ax=1.0, ay=1.0):
    """Tiling noise with features between `de` and `ate` cycles a tile; ax/ay stretch it."""
    f = np.fft.fftfreq(N, 1 / N)
    r = np.hypot(f[None, :] * ax, f[:, None] * ay)
    m = np.exp(-((np.log(np.maximum(r, 0.3)) - math.log(math.sqrt(de * ate))) / (math.log(ate / de) / 2 + 0.2)) ** 2)
    n = np.fft.ifft2(np.fft.fft2(np.random.default_rng(semente).normal(size=(N, N))) * m).real
    return n / n.std()

def carimbar(tela, alt, n, comp, larg, ang, forca, semente, altura=0.0, ponta=1.0):
    """Brush strokes laid one over the other, wrapping at the edges. ang: (middle, spread) in radians."""
    Q = np.random.default_rng(semente)
    R = int(comp[1] / 2 + 4)
    q = np.arange(-R, R + 1)
    X, Y = np.meshgrid(q, q)
    for _ in range(n):
        cx, cy = Q.integers(0, N, 2)
        a = Q.normal(ang[0], ang[1]); L, W = Q.uniform(*comp) / 2, Q.uniform(*larg) / 2
        u = (X * math.cos(a) + Y * math.sin(a)) / L; v = (-X * math.sin(a) + Y * math.cos(a)) / W
        v = v / np.maximum(0.15, (1 - ponta * np.clip((u + 1) / 2, 0, 1) * 0.8))
        d = np.clip((1 - np.maximum(u * u, v * v)) * 2.5, 0, 1)
        cerda = 0.92 + 0.08 * np.sin(v * 7 + Q.uniform(0, 6))
        ix, iy = (cx + q) % N, (cy + q) % N
        k = d * cerda * 0.75
        alvo = Q.normal(0, forca)
        tela[np.ix_(iy, ix)] = tela[np.ix_(iy, ix)] * (1 - k) + alvo * k
        if altura: alt[np.ix_(iy, ix)] = alt[np.ix_(iy, ix)] * (1 - d) + (Q.uniform(0, altura) + 0.12 * altura * (1 - v * v)) * d

def sulco(d, l):
    """A groove where the distance `d` is under `l`."""
    return np.clip(1 - d / l, 0, 1)

def reboco():
    t, h = 0.035 * ruido(2, 6, 1), np.zeros((N, N))
    carimbar(t, h, 900, (50, 130), (14, 30), (0.4, 0.9), 0.06, 2, 0.35, 0.2)
    return t + 0.012 * ruido(40, 120, 3), h + 0.05 * ruido(30, 90, 4)
def madeira():
    veio = ruido(3, 30, 5, 0.09, 1)
    t = 0.07 * veio + 0.03 * ruido(1, 3, 6)
    k = 4
    fx = xx * k
    d = np.abs((fx + 0.5) % 1 - 0.5) / k * N
    tom = np.array([0.05, -0.05, 0.02, -0.03])[(fx.astype(int)) % k]
    s = sulco(d, 5)
    return t + tom - 0.28 * s, 0.12 * veio - 1.0 * s
def tabua():
    k = 8
    f = (yy * k) % 1 # 0 at a board's top, 1 at its lower lip
    linha = (yy * k).astype(int) % k
    veio = ruido(3, 26, 7, 1, 0.09)
    t = 0.028 * veio + np.array([0.02, -0.02, 0.01, 0.03, -0.03, 0.0, 0.02, -0.01])[linha]
    sombra = np.clip(1 - f / 0.2, 0, 1) # the lip above shades it
    labio = np.clip((f - 0.86) / 0.14, 0, 1)
    emenda = np.array([0.2, 0.7, 0.45, 0.9, 0.1, 0.6, 0.35, 0.8])[linha]
    j = sulco(np.abs((xx - emenda + 0.5) % 1 - 0.5) * N, 3)
    return t - 0.20 * sombra + 0.06 * labio - 0.14 * j, 1.1 * f + 0.05 * veio - 0.5 * j
def pedra():
    t, h = 0.04 * ruido(2, 7, 8), np.zeros((N, N))
    carimbar(t, h, 500, (40, 90), (20, 44), (0.8, 1.5), 0.05, 9, 0.5, 0.0)
    p = np.clip(ruido(30, 90, 10) - 1.9, 0, 1)
    return t - 0.16 * p, h - 0.6 * p
def rocha():
    t, h = 0.05 * ruido(1, 4, 12), np.zeros((N, N))
    carimbar(t, h, 420, (110, 230), (26, 62), (0.12, 0.35), 0.085, 13, 1.5, 0.35)
    carimbar(t, h, 260, (40, 100), (10, 22), (0.2, 0.5), 0.10, 14, 1.2, 0.5)
    return t, h
def grama():
    t, h = 0.05 * ruido(2, 6, 16), np.zeros((N, N))
    carimbar(t, h, 3800, (22, 52), (5, 9), (math.pi / 2, 0.55), 0.075, 17, 0.5, 1.0)
    return t, h
def folhagem():
    t, h = 0.05 * ruido(2, 5, 18), np.zeros((N, N))
    carimbar(t, h, 1500, (26, 48), (14, 24), (math.pi / 2, 0.9), 0.075, 19, 0.9, 1.0)
    return t, h
def tijolo():
    k = 12
    l = (yy * k).astype(int)
    u = (xx * 5 + 0.5 * (l % 2)) % 5
    b = u.astype(int)
    dx = np.minimum(u % 1, 1 - u % 1) / 5 * N; dy = np.minimum((yy * k) % 1, 1 - (yy * k) % 1) / k * N
    s = sulco(np.minimum(dx, dy) - 1.5, 3)
    tom = G.normal(0, 0.075, (k, 5))[l % k, b]
    return tom + 0.03 * ruido(12, 40, 20) + 0.2 * s, 0.9 * (1 - s) + 0.06 * ruido(20, 60, 21)
def pedrinhas():
    """Rounded cobbles."""
    k = 9
    Q = np.random.default_rng(22)
    P = [((i + 0.5 * (j % 2) + Q.uniform(-.2, .2)) / k, (j + 0.5 + Q.uniform(-.2, .2)) / k) for j in range(k) for i in range(k)]
    d = np.stack([np.hypot((xx - x + .5) % 1 - .5, (yy - y + .5) % 1 - .5) for x, y in P])
    o = np.sort(d, 0); q = d.argmin(0)
    borda = (o[1] - o[0]) * k
    s = np.clip(1 - borda / 0.28, 0, 1)
    tom = Q.normal(0, 0.055, len(P))[q]
    return tom - 0.2 * s ** 2 + 0.02 * ruido(20, 60, 23), 1.6 * (1 - s ** 2)
def nuvens():
    """Soft noise: the clouds' shadows, the washes of paint, the water."""
    return 0.17 * ruido(1, 4, 24), 0.17 * ruido(3, 9, 25) * 2.2

CAMADAS = [reboco, madeira, tabua, pedra, rocha, grama, folhagem, tijolo, pedrinhas, nuvens]
if __name__ == "__main__":
    tiras = []
    for f in CAMADAS:
        t, h = f()
        if f is not nuvens: t = t - t.mean()
        h = (h - h.mean()) * 0.22 + 0.5
        tiras.append(np.stack([np.clip(t + 0.5, 0, 1), np.clip(h, 0, 1), np.zeros((N, N))], -1))
    Image.fromarray((np.concatenate(tiras) * 255).round().astype(np.uint8)).save(sys.argv[1], quality=92, method=6)  # .webp: 0.4 MB where the .png has 2.1
    print(len(tiras), "tiles")
