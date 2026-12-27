from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(
    slot="pescoco",
    nome="Gola alta ninja",
    ponto="pescoco",
    cores=["#34436b", "#4a5880"],
)


def modelar(m):
    perfil = [
        (0.78, -0.26),
        (0.98, -0.15),
        (0.96, 0.20),
        (1.00, 0.38),
        (0.90, 0.39),
        (0.85, 0.19),
    ]
    gola = secoes(
        m,
        "Gola",
        [
            [
                (raio * cos(a), raio * 0.84 * sin(a), z + 0.12 * sin(a))
                for a in angulos(36)
            ]
            for raio, z in perfil
        ],
    )
    gola.data.materials.append(m.material(1))
    for f in gola.data.polygons:
        f.material_index = int(f.index // 36 in (3, 4))
    return [m.colocar(gola)]
