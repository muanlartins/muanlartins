from pathlib import Path
import sys
from math import cos, sin, pi

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval

ADERECO = dict(
    nome="Flores para o calção",
    slot="cintura",
    ponto="cintura",
    cores=["#9064a9", "#745080"],
)


def modelar(m):
    partes = []
    for j, (x, z) in enumerate([(-0.21, -0.15), (0.19, -0.30), (0.29, -0.03)]):
        for i in range(5):
            a = i * 2 * pi / 5
            partes.append(
                oval(
                    m,
                    "Pétala",
                    (x + 0.044 * cos(a), -0.058 + 0.4 * x * x, z + 0.044 * sin(a)),
                    (0.043, 0.014, 0.040),
                    j % 2,
                    lados=10,
                    faixas=4,
                )
            )
    return [m.colocar(o) for o in partes]
