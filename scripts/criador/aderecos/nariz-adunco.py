from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(
    nome="Nariz adunco",
    slot="face",
    ponto="topo",
    cores=["#efc399"],
)


def modelar(m):
    perfil = [
        (-0.77, 0.12, 0.13, -0.88),
        (-0.98, 0.18, 0.17, -1.05),
        (-1.23, 0.16, 0.19, -1.16),
        (-1.49, 0.13, 0.16, -1.24),
        (-1.56, 0.09, 0.12, -1.38),
        (-1.54, 0.024, 0.03, -1.5),
    ]
    partes = [
        secoes(
            m,
            "Perfil",
            [
                [(w * cos(a), y, z + h * sin(a)) for a in angulos(16)]
                for y, w, h, z in perfil
            ],
        )
    ]
    return [m.colocar(o) for o in partes]
