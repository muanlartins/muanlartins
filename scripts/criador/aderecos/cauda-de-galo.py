from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(
    nome="Cauda de galo", slot="cintura", ponto="cintura", cores=["#31574a", "#624736"]
)


def modelar(m):
    penas = []
    for i in range(-3, 4):
        aneis = []
        for t, r in [
            (0, 0.023),
            (0.21, 0.058),
            (0.42, 0.081),
            (0.65, 0.078),
            (0.84, 0.06),
            (1, 0.006),
        ]:
            x = i * 0.027 + i * 0.13 * t
            y = 0.54 + 0.70 * t
            z = -0.11 + (0.39 - 0.055 * abs(i)) * sin(t * 2.86) - 0.10 * t
            aneis.append(
                [(x + r * cos(a), y, z + 0.46 * r * sin(a)) for a in angulos(12)]
            )
        penas.append(m.colocar(secoes(m, "Pena curva", aneis, abs(i) % 2)))
    return penas
