from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(
    nome="Nariz triangular",
    slot="face",
    ponto="topo",
    cores=["#efc399"],
)


def modelar(m):
    perfil = [
        (-0.84, 0.21, 0.18, -1.12),
        (-1.09, 0.28, 0.22, -1.22),
        (-1.43, 0.19, 0.19, -1.24),
        (-1.74, 0.036, 0.035, -1.22),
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
