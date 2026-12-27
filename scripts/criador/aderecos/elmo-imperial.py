from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from functools import partial
from _formas import oval as elipsoide, tubo, secoes, angulos

oval = partial(elipsoide, lados=14, faixas=5)

ADERECO = {
    "slot": "chapeu",
    "nome": "Elmo imperial",
    "ponto": "topo",
    "cores": ["#242735", "#454c59", "#161723"],
    "cabelo": "aperta",
}


def modelar(m):
    aneis = []
    for z, r in [
        (0.18, 0.06),
        (0.13, 0.47),
        (-0.06, 0.84),
        (-0.42, 1.026),
        (-0.72, 1.07),
        (-1.04, 1.12),
        (-1.58, 1.26),
    ]:
        aneis.append(
            [
                (r * cos(a), r * sin(a), z + max(0, -sin(a)) ** 3 * max(0, -z - 0.58))
                for a in angulos(60)
            ]
        )
    partes = [
        secoes(m, "Cúpula e abas", aneis),
        oval(m, "Máscara", (0, -0.66, -1.13), (0.89, 0.50, 0.82)),
    ]
    for s in (-1, 1):
        partes.extend(
            [
                oval(m, "Lente", (s * 0.41, -1.064, -0.96), (0.33, 0.125, 0.21), 2),
                tubo(
                    m,
                    "Sobrancelha",
                    [
                        (s * 0.04, -1.15, -0.88),
                        (s * 0.36, -1.14, -0.73),
                        (s * 0.77, -0.97, -0.77),
                    ],
                    [0.061, 0.076, 0.042],
                    1,
                ),
                tubo(
                    m,
                    "Face facetada",
                    [
                        (s * 0.72, -1.005, -1.01),
                        (s * 0.53, -1.12, -1.33),
                        (s * 0.42, -1.14, -1.65),
                    ],
                    [0.077, 0.103, 0.067],
                    1,
                ),
            ]
        )
    partes.append(
        tubo(
            m,
            "Respirador",
            [(0, -1.18, -1.65), (0, -1.20, -1.55), (0, -1.23, -1.21)],
            [0.39, 0.34, 0.06],
            2,
            lados=3,
        )
    )
    for i in range(-2, 3):
        x = i * 0.085
        partes.append(
            tubo(
                m,
                "Grade",
                [(x, -1.39, -1.57), (x, -1.38, -1.28 - abs(x) * 0.85)],
                [0.014, 0.012],
                1,
            )
        )
    return [m.colocar(o) for o in partes]
