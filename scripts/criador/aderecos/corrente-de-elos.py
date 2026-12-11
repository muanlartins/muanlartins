from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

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
        centro = (0.18 * sin(pi * i / 24), -0.08 * sin(pi * i / 12), 0.06 - i * 0.080)
        pontos = [
            (
                centro[0] + 0.040 * cos(a) * cos(t),
                centro[1] + 0.040 * sin(a) * cos(t),
                centro[2] + 0.062 * sin(t),
            )
            for t in [2 * pi * j / 12 for j in range(12)]
        ]
        partes.append(
            tubo(
                m,
                "Elo",
                pontos,
                [0.014] * 12,
                cor=i % 2,
                guia=(sin(a), -cos(a), 0),
                lados=5,
                fechado=True,
            )
        )
    partes.append(oval(m, "Prumo", (centro[0], centro[1], centro[2] - .11),
                       (.052, .052, .105), 0, lados=6, faixas=3))
    return [m.colocar(o) for o in partes]
