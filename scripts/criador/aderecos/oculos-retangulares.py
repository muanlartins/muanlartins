from math import copysign, cos, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(slot="oculos", nome="Óculos retangulares", cores=["#46404b", "#272637"], ponto="rosto")


def modelar(m):
    def curva(x):
        return -1.01 + .119 * x * x

    # A superellipse keeps a straight brow line and rounds the lower corners.
    def canto(v):
        return copysign(abs(v) ** .59, v)

    partes = []
    for lado in (-1, 1):
        aro = []
        for i in range(48):
            a = tau * i / 48
            z = canto(sin(a))
            x = lado * (1.63 + (1.31 + .065 * z) * canto(cos(a)))
            aro.append((x, curva(x), .025 + .955 * z))
        partes.append(tubo(m, "Aro", aro, [.074] * len(aro), fechado=True))
        haste = [(2.94, curva(2.94), .44), (3.1, .21, .45), (3.49, 1.07, .50),
                 (3.69, 2.1, .63), (3.87, 3.1, .79), (4.02, 3.83, .94),
                 (4.08, 4.31, .56), (4.03, 4.55, -.08)]
        partes.append(tubo(m, "Haste", [(lado * x, y, z) for x, y, z in haste],
                           [.088] * len(haste), cor=1, guia=(0, 0, 1)))

    ponte = [(x, curva(x), .35 - 1.15 * x * x) for x in (-.34, -.22, -.11, 0, .11, .22, .34)]
    partes.append(tubo(m, "Ponte", ponte, [.068] * len(ponte)))
    return [m.colocar(p) for p in partes]
