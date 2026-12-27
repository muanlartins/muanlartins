from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes, angulos

ADERECO = dict(
    nome="Ponta de estrela-do-mar",
    slot="chapeu",
    ponto="topo",
    cores=["#eb9a96", "#d78183"],
)


def modelar(m):
    perfil = [
        (-0.72, 0.96, 0),
        (-0.46, 0.96, 0.01),
        (-0.14, 0.80, 0.04),
        (0.21, 0.59, 0.09),
        (0.55, 0.37, 0.15),
        (0.80, 0.17, 0.24),
        (0.85, 0.060, 0.30),
    ]
    partes = [
        secoes(
            m,
            "Ponta macia",
            [
                [(dx + r * cos(a), 0.91 * r * sin(a), z) for a in angulos(24)]
                for z, r, dx in perfil
            ],
        )
    ]
    for i in range(5):
        x = (i - 2) * 0.16
        partes.append(
            oval(
                m,
                "Sarda",
                (x, -0.76 + 0.20 * x * x, -0.1 + 0.045 * sin(i)),
                (0.031, 0.022, 0.045),
                1,
                lados=10,
                faixas=4,
            )
        )
    return [m.colocar(o) for o in partes]
