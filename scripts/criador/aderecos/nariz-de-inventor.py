from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(
    nome="Nariz comprido arredondado",
    slot="face",
    ponto="topo",
    cores=["#efc399"],
)


def modelar(m):
    perfil = [
        (-0.86, 0.14, 0.17, -1.05),
        (-1.08, 0.19, 0.26, -1.19),
        (-1.3, 0.23, 0.21, -1.29),
        (-1.46, 0.14, 0.14, -1.32),
        (-1.51, 0.038, 0.045, -1.32),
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
