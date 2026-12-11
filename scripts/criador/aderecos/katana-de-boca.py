from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, secoes

ADERECO = dict(
    nome="Katana de empunhadura branca",
    slot="face",
    ponto="rosto",
    cores=["#eee4c9", "#b6c9d1", "#bf9851"],
)


def modelar(m):
    # Grip at the lips in the same face frame as the bamboo mouthpiece.
    y, z = -1.42, -2.38
    partes = [
        tubo(m, "Empunhadura", [(-1.23, y, z), (1.22, y, z)], [0.15, 0.15], lados=16)
    ]
    for x in [-1.16, -0.82, -0.42, 0.40, 0.81, 1.15]:
        partes.append(
            tubo(
                m,
                "Trama",
                [(x - 0.035, y, z), (x + 0.04, y, z)],
                [0.16, 0.16],
                2,
                lados=12,
            )
        )
    partes.append(
        tubo(m, "Guarda", [(1.21, y, z), (1.38, y, z)], [0.53, 0.53], 2, lados=24)
    )
    aneis = []
    for x, w, curva in [
        (1.35, 0.22, 0),
        (2.1, 0.24, 0.018),
        (6.4, 0.25, 0.11),
        (10.7, 0.21, 0.29),
        (12.5, 0.008, 0.57),
    ]:
        aneis.append(
            [
                (x, y - 0.072, z + curva),
                (x, y, z + curva + w),
                (x, y + 0.07, z + curva),
                (x, y, z + curva - w),
            ]
        )
    partes.append(secoes(m, "Aço", aneis, 1, suave=False))
    return [m.colocar(o) for o in partes]
