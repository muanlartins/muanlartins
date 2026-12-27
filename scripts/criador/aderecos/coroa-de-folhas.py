from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo
from math import cos, pi, sin

ADERECO = dict(
    nome="Coroa de folhas", slot="chapeu", ponto="topo", cores=["#d8ac57", "#8baf7a"]
)


def modelar(m):
    partes = []
    centros = [
        (0.60 * cos(i * pi / 12), 0.58 * sin(i * pi / 12), -0.12) for i in range(24)
    ]
    partes.append(tubo(m, "Aro", centros, [0.043] * 24, guia=(0, 0, 1), fechado=True))
    for i in range(9):
        a = i * 2 * pi / 9
        partes.append(
            tubo(
                m,
                "Ponta",
                [
                    (0.6 * cos(a), 0.58 * sin(a), -0.13),
                    (0.63 * cos(a), 0.61 * sin(a), 0.07 + (0.07 if i == 7 else 0)),
                ],
                [0.076, 0.007],
            )
        )
    partes.append(oval(m, "Pedra", (0, -0.595, -0.085), (0.052, 0.021, 0.067), 1))
    return [m.colocar(o) for o in partes]
