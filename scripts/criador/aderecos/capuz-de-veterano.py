from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, secoes
from math import cos, pi, sin

ADERECO = dict(
    nome="Plumagem de veterano",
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
    for i in range(13):
        a = (24 + i * 26) * pi / 180
        x, y = sin(a), -cos(a)
        partes.append(
            tubo(
                m,
                "Pluma comprida",
                [
                    (x * 0.71, y * 0.70, -0.31),
                    (x * 0.98, y * 0.91, -0.45),
                    (x * 1.08, y * 0.99 + 0.13, -0.77),
                    (x * 1.04, y * 1.02 + 0.18, -1.08 - 0.20 * (i % 3)),
                    (x * 0.98, y + 0.19, -1.18 - 0.20 * (i % 3)),
                ],
                [0.13, 0.17, 0.13, 0.085, 0.018],
                i % 3 == 1,
                lados=9,
            )
        )
    for s in (-1, 1):
        partes.append(
            tubo(
                m,
                "Supercílio",
                [
                    (s * 0.14, -0.91, -0.70),
                    (s * 0.42, -0.91, -0.61),
                    (s * 0.71, -0.73, -0.60),
                ],
                [0.06, 0.12, 0.04],
                2,
            )
        )
    return [m.colocar(o) for o in partes]
