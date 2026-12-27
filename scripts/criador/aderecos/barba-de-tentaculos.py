from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo
from math import sin

ADERECO = dict(
    nome="Barba de tentáculos",
    slot="face",
    ponto="topo",
    cores=["#798a75", "#a7a590", "#5e7165"],
)


def modelar(m):
    partes = []
    for i in range(11):
        x = (i - 5) * 0.105
        z = -1.42 - 0.08 * (1 - abs(x))
        y = -0.87 + 0.48 * x * x
        partes.append(
            tubo(
                m,
                "Tentáculo",
                [
                    (x, y, z),
                    (x * 1.12, y - 0.11, z - 0.15),
                    (x * 1.19 + 0.046 * sin(i), y - 0.08, z - 0.30),
                    (x * 1.31 + 0.08 * sin(i), y - 0.04, z - 0.46 + 0.25 * abs(x)),
                    (x * 1.29 + 0.105 * sin(i), y - 0.14, z - 0.44 + 0.25 * abs(x)),
                ],
                [0.102, 0.086, 0.075, 0.046, 0.008],
                i % 3,
                lados=9,
            )
        )
    return [m.colocar(o) for o in partes]
