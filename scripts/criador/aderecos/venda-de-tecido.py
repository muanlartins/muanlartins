from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes
from math import cos, pi, sin

ADERECO = dict(
    nome="Venda de tecido", slot="oculos", ponto="topo", cores=["#34313e", "#524a5d"]
)


def modelar(m):
    # Continuous fabric silhouette, lifted over the bridge, with narrower folds at the temples.
    perfil = [
        (-1.07, 1.012),
        (-1.04, 1.048),
        (-0.95, 1.059),
        (-0.86, 1.052),
        (-0.78, 1.035),
        (-0.76, 1.010),
    ]
    aneis = [
        [
            (
                r * cos(a * pi / 24),
                r * 1.03 * sin(a * pi / 24),
                z + 0.06 * cos(a * pi / 12) + 0.06 * max(0, -sin(a * pi / 24)) ** 10,
            )
            for a in range(48)
        ]
        for z, r in perfil
    ]
    pano = secoes(m, "Venda contínua", aneis)
    pano.data.materials.append(m.material(1))
    for face in pano.data.polygons:
        if 48 <= face.index < 96:
            face.material_index = 1
    return [m.colocar(pano)]
