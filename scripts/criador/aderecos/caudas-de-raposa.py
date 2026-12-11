from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo
from math import cos, sin

ADERECO = dict(
    nome="Nove caudas", slot="costas", ponto="costas", cores=["#f7ede7", "#cdbdc7"]
)


def modelar(m):
    partes = []
    for i in range(9):
        a = (i - 4) * 0.36
        x, z = sin(a), cos(a)
        partes.append(
            tubo(
                m,
                "Cauda",
                [
                    (0, 0.04, -0.18),
                    (0.24 * x, 0.20, -0.14 + 0.22 * z),
                    (0.52 * x, 0.29, -0.12 + 0.49 * z),
                    (0.71 * x, 0.26, -0.10 + 0.66 * z),
                    (0.77 * x, 0.21, -0.12 + 0.80 * z),
                ],
                [0.065, 0.088, 0.11, 0.084, 0.008],
                i % 2,
                lados=10,
            )
        )
    return [m.colocar(o) for o in partes]
