from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, oval

ADERECO = dict(
    nome="Tranças até a cintura",
    slot="costas",
    ponto="costas",
    cores=["#328fab", "#276b8c", "#985579"],
)


def modelar(m):
    partes = []
    for s in (-1, 1):
        for n in range(2):
            caminho = []
            for i in range(30):
                t = i / 29
                w = 0.027 * (1 - 0.6 * t)
                a = t * 7 * pi + n * pi
                caminho.append(
                    (
                        s * (0.22 + 0.08 * sin(t * pi)) + w * cos(a),
                        0.07 + 0.06 * t + w * sin(a),
                        0.46 - 0.99 * t,
                    )
                )
            partes.append(
                tubo(
                    m,
                    "Trança",
                    caminho,
                    [0.036 * (1 - 0.64 * i / 29) for i in range(30)],
                    n,
                    lados=8,
                )
            )
        partes.append(
            oval(
                m,
                "Fita",
                (s * 0.22, 0.13, -0.51),
                (0.036, 0.032, 0.027),
                2,
                lados=10,
                faixas=4,
            )
        )
    return [m.colocar(o) for o in partes]
