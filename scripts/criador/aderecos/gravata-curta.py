from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(nome="Gravata curta", slot="peito", ponto="peito", cores=["#bb433b"])


def modelar(m):
    perfil = [
        (-0.31, 0.009),
        (-0.26, 0.059),
        (-0.047, 0.024),
        (-0.025, 0.042),
        (0.039, 0.049),
        (0.065, 0.031),
    ]
    aneis = [
        [
            (x * w, -0.068 + y * 0.015, z)
            for x, y in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        ]
        for z, w in perfil
    ]
    return [m.colocar(secoes(m, "Ponta e nó", aneis, suave=False))]
