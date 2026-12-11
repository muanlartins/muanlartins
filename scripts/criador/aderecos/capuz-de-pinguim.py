from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo, secoes
from math import cos, pi, sin

ADERECO = dict(
    nome="Capuz de pinguim",
    slot="chapeu",
    ponto="topo",
    cores=["#383a41", "#eee2ca", "#e8b04e"],
)


def modelar(m):
    partes = []
    partes.append(
        secoes(
            m,
            "Nuca e testa",
            [
                [
                    (
                        r * cos(a * pi / 16),
                        r * sin(a * pi / 16),
                        z + max(0, -sin(a * pi / 16)) * c,
                    )
                    for a in range(32)
                ]
                for z, r, c in [
                    (-1.44, 0.91, 0.86),
                    (-1.00, 1.025, 0.49),
                    (-0.59, 1.01, 0.29),
                    (-0.30, 0.94, 0.12),
                    (-0.03, 0.70, 0.04),
                    (0.11, 0.18, 0),
                ]
            ],
        )
    )
    for s in (-1, 1):
        for i in range(3):
            partes.append(
                tubo(
                    m,
                    "Penacho",
                    [
                        (s * (0.43 + 0.10 * i), -0.83 + 0.10 * i, -0.63),
                        (s * (0.74 + 0.09 * i), -0.69 + 0.10 * i, -0.46),
                        (s * (1.24 + 0.09 * i), -0.38 + 0.10 * i, -0.15 + i * 0.08),
                    ],
                    [0.083, 0.09, 0.005],
                    2,
                )
            )
        partes.append(
            oval(m, "Face clara", (s * 0.78, -0.54, -0.98), (0.19, 0.15, 0.30), 1)
        )
    return [m.colocar(o) for o in partes]
