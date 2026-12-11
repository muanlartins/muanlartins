from math import cos, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = {
    "slot": "costas",
    "nome": "Capa longa pregueada",
    "ponto": "costas",
    "cores": ["#292834", "#454451"],
}


def modelar(m):
    # A thin closed strip over the shoulders, fanning out behind the calves.
    aneis = []
    for z, larg, prof in [
        (0.29, 0.23, 0),
        (0.20, 0.45, 0.07),
        (-0.02, 0.52, 0.13),
        (-0.60, 0.64, 0.23),
        (-1.25, 0.79, 0.42),
        (-1.64, 0.88, 0.53),
    ]:
        curva = []
        for i in range(25):
            x = i / 12 - 1
            curva.append(
                (
                    x * larg,
                    prof + 0.04 * cos(7 * pi * x) - (0.22 if z > 0.1 else 0.25) * x * x,
                    z + 0.04 * x * x,
                )
            )
        aneis.append(curva + [(x, y + 0.027, z) for x, y, z in reversed(curva)])
    capa = secoes(m, "Pregas", aneis)
    return [m.colocar(capa)]
