from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, secoes, angulos

ADERECO = {
    "slot": "orelhas",
    "nome": "Orelhas do mestre",
    "ponto": "orelhaE",
    "cores": ["#89a771", "#b3b389"],
    "par": True,
}


def modelar(m):
    perfil = [
        (-0.12, 0, 0, 0.19, 0.25),
        (0.12, 0, 0.02, 0.235, 0.26),
        (0.38, 0.02, 0.04, 0.16, 0.19),
        (0.72, 0.10, 0.12, 0.085, 0.10),
        (0.97, 0.14, 0.22, 0.012, 0.014),
    ]
    pavilhao = secoes(
        m,
        "Orelha",
        [
            [(x, y + ry * cos(a), z + rz * sin(a)) for a in angulos(24)]
            for x, y, z, ry, rz in perfil
        ],
    )
    dobra = tubo(
        m,
        "Dobra",
        [
            (-0.03, -0.19, 0.04),
            (0.17, -0.227, 0.07),
            (0.40, -0.153, 0.09),
            (0.68, -0.008, 0.13),
        ],
        [0.028, 0.049, 0.038, 0.009],
        1,
        guia=(0, 0, 1),
    )
    return [m.colocar(o) for o in [pavilhao, dobra]]
