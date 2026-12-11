from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(
    slot="cintura", nome="Faixa de peles", ponto="cintura", cores=["#85644b", "#a98565"]
)


def modelar(m):
    aneis = []
    for j, (r, z) in enumerate(
        [(0.38, 0.09), (0.42, 0.01), (0.47, -0.16), (0.48, -0.23)]
    ):
        aneis.append(
            [
                (
                    r * cos(a),
                    0.24 + r * 0.82 * sin(a),
                    z - (0.10 * (i % 3 == 1) if j == 3 else 0),
                )
                for i, a in enumerate(angulos(48))
            ]
        )
    faixa = secoes(m, "Pelagem recortada", aneis)
    faixa.data.materials.append(m.material(1))
    for f in faixa.data.polygons:
        f.material_index = int(f.index // 48 == 2 and f.index % 6 in (1, 2))
    return [m.colocar(faixa)]
