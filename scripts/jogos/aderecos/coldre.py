import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import angulos, secoes, tubo

# T3 is the revolver waiting in it: the scene hides it once it's drawn
ADERECO = dict(slot="cintura", ponto="cintura", nome="Cinto com coldre", cores=["#6b3f22", "#ffc94d", "#c9d2ea"])


def modelar(m):
    partes = []
    # the belt, slung lower on the right (the character's right is -x)
    cai = lambda a: 0.05 * cos(a)
    faixa = [[(r * cos(a), 0.215 + 0.735 * r * sin(a), z + cai(a)) for a in angulos(36)] for r, z in [(0.27, -0.03), (0.41, -0.03), (0.417, 0.09), (0.28, 0.09)]]
    partes.append(secoes(m, "Correia", faixa))

    def bloco(a, w, h, z, cor, d0=-0.3, d1=0.9, esp=0.04):
        aneis = []
        for dz in (-h, h):
            aneis.append([((0.413 + v * esp) * cos(a) - u * w * sin(a), 0.215 + (0.305 + v * esp) * sin(a) + u * w * cos(a), z + cai(a) + dz) for u, v in [(-1, d0), (1, d0), (1, d1), (-1, d1)]])
        return secoes(m, "Bloco", aneis, cor, False)

    partes.append(bloco(-pi / 2, 0.085, 0.085, 0.03, 1, esp=0.05))
    partes.append(bloco(-pi / 2, 0.05, 0.05, 0.03, 0, d0=0.8, d1=1.1, esp=0.05))
    for i in range(9):  # the bullets round the back
        partes.append(bloco(0.5 + i * 0.25, 0.022, 0.05, 0.035, 1))
    # the holster on the right thigh: a tapering pouch, its mouth up, leaning forward a little
    x0, y0 = -0.455, 0.20
    boca = lambda z, w, d, dy=0.0: [(x0 - 0.02 + d * cos(a) * 0.8, y0 + dy + w * sin(a), z) for a in angulos(14)]
    partes.append(secoes(m, "Coldre", [boca(-0.44, 0.055, 0.05, -0.07), boca(-0.42, 0.075, 0.062, -0.065), boca(-0.22, 0.10, 0.075, -0.03), boca(-0.02, 0.125, 0.085), boca(0.0, 0.132, 0.092), boca(0.0, 0.10, 0.07), boca(-0.05, 0.09, 0.06)]))
    partes.append(secoes(m, "Tira", [boca(-0.17, 0.112, 0.085, -0.022), boca(-0.13, 0.118, 0.088, -0.016)], 1))
    # the revolver in it: the frame's back, the hammer and the grip, curving back out of the mouth
    partes.append(tubo(m, "Armação", [(x0 - 0.02, y0 - 0.02, -0.04), (x0 - 0.02, y0 - 0.005, 0.07)], [0.052, 0.055], 2, 10))
    partes.append(tubo(m, "Cabo", [(x0 - 0.02, y0 + 0.0, 0.05), (x0 - 0.02, y0 + 0.06, 0.11), (x0 - 0.02, y0 + 0.135, 0.125), (x0 - 0.02, y0 + 0.20, 0.09)], [0.045, 0.043, 0.047, 0.055], 2, 10))
    partes.append(tubo(m, "Cão", [(x0 - 0.02, y0 - 0.02, 0.07), (x0 - 0.02, y0 + 0.01, 0.13)], [0.022, 0.012], 2, 6))
    return [m.colocar(o) for o in partes]
