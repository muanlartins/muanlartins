from pathlib import Path
from math import cos, pi, sin
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, oval

ADERECO = dict(
    nome="Colar de concha",
    slot="pescoco",
    ponto="pescoco",
    cores=["#684d36", "#e2c695", "#95734d"],
)


def modelar(m):
    pontos = [
        (
            0.29 * cos(a * pi / 14),
            0.27 * sin(a * pi / 14),
            -0.06 + 0.15 * sin(a * pi / 14),
        )
        for a in range(28)
    ]
    partes = [tubo(m, "Cordão", pontos, [0.018] * 28, guia=(0, 0, 1), fechado=True)]
    for i in range(-2, 3):
        partes.append(
            oval(
                m,
                "Leque da concha",
                (i * 0.021, -0.27, -0.25 + 0.006 * abs(i)),
                (0.028, 0.016, 0.068 - 0.01 * abs(i)),
                1 if i % 2 == 0 else 2,
                lados=12,
                faixas=5,
            )
        )
    return [m.colocar(o) for o in partes]
