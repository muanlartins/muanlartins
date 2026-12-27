# The bake's speckle out: Blender doesn't denoise a bake, so the light pass is smoothed here before the grade, over the
# texels alike in light (an à-trous wavelet with a range weight), island by island (the empty texels between them
# weigh nothing). The albedo, sharp, isn't touched, so a print stays a print.
import numpy as np


def limpar(luz, voltas=4, sigma=0.55):
    x = luz.astype(np.float32)
    vale = (x.sum(-1) > 1e-7).astype(np.float32)
    k = np.array([1, 4, 6, 4, 1], np.float32) / 16
    log = lambda a: np.log(a.mean(-1) + 0.004)
    for v in range(voltas):
        d = 2**v
        ref = log(x)
        soma = np.zeros_like(x)
        peso = np.zeros(x.shape[:2], np.float32)
        s2 = 2 * (sigma / (1 + v * 0.6)) ** 2
        for i in range(-2, 3):
            for j in range(-2, 3):
                y = np.roll(x, (i * d, j * d), (0, 1))
                w = np.roll(vale, (i * d, j * d), (0, 1)) * k[i + 2] * k[j + 2]
                w = w * np.exp(-((np.roll(ref, (i * d, j * d), (0, 1)) - ref) ** 2) / s2)
                soma += y * w[..., None]
                peso += w
        x = np.where(vale[..., None] > 0, soma / np.maximum(peso, 1e-6)[..., None], x)
    return x
