# The arena's grade: a film curve over albedo × light, so the canvas burns white-hot under the rig and the stands fall
# into a deep blue that never reaches black (a stream's encoder turns black into blocks).
import numpy as np

# the exposure of each group's light, and how much of the hall's blue air is let into its shadows
EXPOR = {"lona": 1.0, "ringue": 1.7, "salao": 1.55, "soltos": 1.6, "metais": 1.7}
AR = np.array([0.030, 0.040, 0.105], np.float32)


def filme(cor, luz, brilho, nome):
    e = EXPOR[nome]
    x = cor * (luz * e + AR) + np.minimum(brilho, 6) * 0.55
    # ACES (Narkowicz), on a mix of the channels' own and the brightest's curve, which keeps the hue of the red
    aces = lambda v: np.clip(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 0, 1)
    p = np.maximum(x.max(axis=-1, keepdims=True), 1e-6)
    y = 0.6 * aces(x) + 0.4 * x / p * aces(p)
    y = np.clip(y, 0, 1)
    v = luz[..., 1] * e
    print("luz", nome, [round(float(q), 3) for q in np.percentile(v[v > 1e-6], [10, 50, 90, 99])], flush=True)
    return np.where(y <= 0.0031308, y * 12.92, 1.055 * np.power(np.maximum(y, 1e-9), 1 / 2.4) - 0.055).astype(np.float32)
