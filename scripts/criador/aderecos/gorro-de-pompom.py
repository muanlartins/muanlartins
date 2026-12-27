from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes
from math import cos, pi, sin

ADERECO = dict(
    nome="Gorro de pompom", slot="chapeu", ponto="topo", cores=["#ae2d3b", "#f6eee4"]
)


def modelar(m):
    partes = []
    perfil = [
        (-0.36, 0.97, 0),
        (-0.25, 0.99, 0),
        (0.04, 0.84, 0.07),
        (0.28, 0.66, 0.18),
        (0.42, 0.41, 0.35),
        (0.38, 0.26, 0.59),
        (0.19, 0.15, 0.83),
        (-0.03, 0.052, 0.99),
    ]
    partes.append(
        secoes(
            m,
            "Veludo",
            [
                [
                    (dx + r * cos(i * pi / 14), r * 0.97 * sin(i * pi / 14), z)
                    for i in range(28)
                ]
                for z, r, dx in perfil
            ],
        )
    )
    partes.append(
        secoes(
            m,
            "Barra",
            [
                [
                    (r * cos(i * pi / 16), r * 0.98 * sin(i * pi / 16), z)
                    for i in range(32)
                ]
                for z, r in [
                    (-0.45, 0.91),
                    (-0.43, 1.015),
                    (-0.26, 1.026),
                    (-0.215, 0.95),
                ]
            ],
            1,
        )
    )
    partes.append(oval(m, "Pompom", (0.99, 0, -0.085), (0.21, 0.20, 0.22), 1))
    return [m.colocar(o) for o in partes]
