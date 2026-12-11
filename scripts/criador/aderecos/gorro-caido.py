from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="chapeu", nome="Gorro de ponta caída", cores=["#529b52", "#386e42"], ponto="topo")


def modelar(m):
    # Crown bends down behind the skull, flattening into a pointed tail.
    perfil = [
        (-0.58, 0.00, 1.015, 0.93),
        (-0.52, 0.00, 1.035, 0.95),
        (-0.37, 0.03, 0.995, 0.95),
        (-0.12, 0.10, 0.88, 0.88),
        (0.085, 0.25, 0.72, 0.76),
        (0.17, 0.51, 0.56, 0.59),
        (0.12, 0.77, 0.43, 0.45),
        (-0.025, 1.01, 0.32, 0.33),
        (-0.32, 1.26, 0.24, 0.20),
        (-0.68, 1.39, 0.15, 0.125),
        (-1.18, 1.46, 0.023, 0.022),
    ]
    gorro = secoes(
        m,
        "Gorro",
        [
            [(1.05 * r * cos(a), y + 1.13 * ry * sin(a), z + 0.06 - 0.13 * sin(a)) for a in angulos(36)]
            for z, y, r, ry in perfil
        ],
    )
    gorro.data.materials.append(m.material(1))
    for f in gorro.data.polygons:
        f.material_index = int(f.index // 36 == 0)
    return [m.colocar(gorro)]
