from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = {
    "slot": "orelhas",
    "nome": "Coques em espiral",
    "ponto": "orelhaE",
    "cores": ["#49352d", "#5c4031"],
    "par": True,
}


def modelar(m):
    partes = [oval(m, "Coque", (0.10, 0.13, 0.10), (0.34, 0.48, 0.49))]
    curva = []
    for i in range(76):
        u = i / 75
        r = 0.04 + 0.36 * u
        a = u * 4.6 * pi
        curva.append((0.42 - 0.14 * u * u, 0.13 + r * cos(a), 0.10 + r * sin(a)))
    partes.append(
        tubo(m, "Trança enrolada", curva, [0.052] * len(curva), 1, guia=(1, 0, 0))
    )
    return [m.colocar(o) for o in partes]
