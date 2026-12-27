from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(nome="Dentes separados", slot="face", ponto="topo", cores=["#faf3d6"])


def modelar(m):
    dentes = []
    for s in (-1, 1):
        perfil = [(-1.60, 0.086), (-1.59, 0.099), (-1.43, 0.106), (-1.41, 0.095)]
        contorno = [
            (-0.82, -1),
            (0.82, -1),
            (1, -0.7),
            (1, 0.7),
            (0.82, 1),
            (-0.82, 1),
            (-1, 0.7),
            (-1, -0.7),
        ]
        dentes.append(
            secoes(
                m,
                "Incisivo",
                [
                    [(s * 0.125 + x * w, -0.91 + 0.054 * y, z) for x, y in contorno]
                    for z, w in perfil
                ],
            )
        )
    return [m.colocar(o) for o in dentes]
