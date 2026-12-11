from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(
    nome="Cajado de ramo com amarração",
    slot="mao",
    ponto="maoE",
    cores=["#63483b", "#c3ab82", "#96704f"],
    pegada="punho",
)


def modelar(m):
    partes = [
        tubo(
            m,
            "Madeira",
            [
                (0, 0, -1.26),
                (0.018, 0, -0.93),
                (0, 0, 0),
                (-0.03, 0.012, 0.56),
                (-0.075, 0.018, 1.24),
                (-0.13, 0.028, 1.61),
            ],
            [0.025, 0.037, 0.044, 0.049, 0.055, 0.057],
            lados=14,
        )
    ]
    for sinal in (-1, 1):
        partes.append(
            tubo(
                m,
                "Forquilha",
                [
                    (-0.085, 0.018, 1.29),
                    (-0.10 + sinal * 0.11, 0.018, 1.46),
                    (-0.10 + sinal * 0.16, 0.025, 1.66),
                    (-0.12 + sinal * 0.125, 0.028, 1.84),
                ],
                [0.055, 0.047, 0.038, 0.009],
                2,
            )
        )
    for i in range(6):
        z = 1.24 + 0.032 * i
        partes.append(
            tubo(
                m,
                "Couro",
                [(-0.083, 0.014, z), (-0.084, 0.014, z + 0.021)],
                [0.065, 0.066],
                1,
            )
        )
    # A curved upper branch opens towards the outside of the grip, clear of the eyes at rest.
    for parte in partes:
        for vertice in parte.data.vertices:
            altura = max(0, vertice.co.z)
            vertice.co.x += 0.41 * altura
    return [m.colocar(o) for o in partes]
