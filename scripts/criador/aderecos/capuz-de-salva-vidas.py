from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo, secoes
from math import cos, pi, sin

ADERECO = dict(
    nome="Plumagem de salva-vidas",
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
    for lado in (-1, 1):
        partes.append(
            tubo(
                m,
                "Mancha dourada",
                [
                    (lado * 0.74, -0.70, -0.65),
                    (lado * 0.89, -0.54, -0.79),
                    (lado * 0.92, -0.40, -1.05),
                    (lado * 0.88, -0.33, -1.22),
                ],
                [0.049, 0.12, 0.10, 0.015],
                2,
                lados=14,
            )
        )
        partes.append(
            tubo(
                m,
                "Nuca lisa",
                [
                    (lado * 0.70, 0.28, -0.45),
                    (lado * 0.82, 0.46, -0.78),
                    (lado * 0.80, 0.50, -1.26),
                    (lado * 0.71, 0.41, -1.48),
                ],
                [0.22, 0.21, 0.14, 0.012],
            )
        )
    partes.append(
        oval(
            m, "Garganta", (0, -0.58, -1.57), (0.40, 0.16, 0.23), 1, lados=12, faixas=5
        )
    )
    return [m.colocar(o) for o in partes]
