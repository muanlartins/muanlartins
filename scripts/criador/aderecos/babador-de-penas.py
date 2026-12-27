from pathlib import Path
import sys
from math import cos, pi

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(
    nome="Peito de pinguim", slot="peito", ponto="peito", cores=["#f5eacc", "#d4c9b1"]
)


def modelar(m):
    # Curved patch feathers narrow towards the keel and wrap towards the sides of the chest.
    partes = []
    for i in range(-2, 3):
        x = i * 0.060
        perfil = [
            (-0.39 + 0.024 * abs(i), 0.010),
            (-0.27, 0.056),
            (-0.06, 0.067),
            (0.095, 0.039),
            (0.135 - 0.026 * abs(i), 0.008),
        ]
        aneis = [
            [
                (
                    x + w * cos(a * pi / 6),
                    -0.074 + 0.46 * x * x + (0.012 if a >= 6 else 0),
                    z,
                )
                for a in range(12)
            ]
            for z, w in perfil
        ]
        partes.append(secoes(m, "Pluma do peito", aneis, int(abs(i) == 2)))
    return [m.colocar(o) for o in partes]
