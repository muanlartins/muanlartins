from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(
    slot="mao",
    nome="Corrente de elos",
    ponto="maoE",
    pegada="punho",
    cores=["#b7c5d6", "#777e98"],
)


def modelar(m):
    partes = []
    for i in range(13):
        a = i * 1.14
        centro = (-0.04 - 0.13 * sin(pi * i / 12), -0.04, 0.06 - i * 0.052)
        pontos = [
            (
                centro[0] + 0.029 * cos(a) * cos(t),
                centro[1] + 0.029 * sin(a) * cos(t),
                centro[2] + 0.048 * sin(t),
            )
            for t in [2 * pi * j / 12 for j in range(12)]
        ]
        partes.append(
            tubo(
                m,
                "Elo",
                pontos,
                [0.009] * 12,
                cor=i % 2,
                guia=(sin(a), -cos(a), 0),
                lados=5,
                fechado=True,
            )
        )
    return [m.colocar(o) for o in partes]
