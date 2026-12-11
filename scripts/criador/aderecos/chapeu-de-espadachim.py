from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, secoes
from math import cos, pi, sin

ADERECO = dict(
    nome="Chapéu de espadachim",
    slot="chapeu",
    ponto="topo",
    cores=["#514034", "#b79162", "#dfb85a"],
)


def modelar(m):
    partes = []
    perfil = [
        (-0.36, 0.58),
        (-0.31, 1.20),
        (-0.25, 1.22),
        (-0.25, 0.72),
        (0.10, 0.61),
        (0.21, 0.43),
    ]
    partes.append(
        secoes(
            m,
            " feltro",
            [
                [
                    (
                        r * cos(i * pi / 16),
                        r * 0.94 * sin(i * pi / 16),
                        z + 0.12 * max(0, -cos(i * pi / 16)) ** 2,
                    )
                    for i in range(32)
                ]
                for z, r in perfil
            ],
        )
    )
    partes.append(
        tubo(
            m,
            "Fita",
            [
                (0.72 * cos(i * pi / 14), 0.67 * sin(i * pi / 14), -0.20)
                for i in range(28)
            ],
            [0.05] * 28,
            1,
            guia=(0, 0, 1),
            fechado=True,
        )
    )
    partes.append(
        tubo(
            m,
            "Pluma",
            [
                (-0.54, 0, -0.20),
                (-0.76, 0.015, 0.10),
                (-1, 0.06, 0.45),
                (-1.13, 0.10, 0.65),
            ],
            [0.055, 0.14, 0.11, 0.006],
            2,
        )
    )
    return [m.colocar(o) for o in partes]
