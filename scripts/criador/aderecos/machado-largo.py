from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo, secoes

ADERECO = dict(
    nome="Machado de duas luas",
    slot="mao",
    ponto="maoE",
    cores=["#704738", "#a4bac4", "#893f37"],
    pegada="punho",
)


def modelar(m):
    partes = []
    partes.append(
        tubo(
            m,
            "Haste",
            [(0, 0, -0.40), (0, 0, -0.36), (0, 0, 0.50), (0, 0, 0.59)],
            [0.028, 0.038, 0.035, 0.026],
        )
    )
    for s in (-1, 1):
        perfil = [
            (s * x, z)
            for x, z in [
                (0.01, 0.36),
                (0.12, 0.39),
                (0.20, 0.36),
                (0.28, 0.29),
                (0.31, 0.37),
                (0.325, 0.45),
                (0.325, 0.51),
                (0.318, 0.58),
                (0.29, 0.66),
                (0.22, 0.596),
                (0.13, 0.56),
                (0.01, 0.54),
            ]
        ]
        partes.append(
            secoes(
                m,
                "Meia-lua",
                [
                    [(x * escala, y, 0.477 + (z - 0.477) * escala) for x, z in perfil]
                    for y, escala in [(-0.034, 0.80), (0, 1), (0.034, 0.80)]
                ],
                1,
                False,
            )
        )
    partes.append(oval(m, "Cabeça", (0, 0, 0.47), (0.07, 0.055, 0.10), 2))
    for i in range(5):
        z = -0.34 + 0.038 * i
        partes.append(
            tubo(m, "Empunhadura", [(0, 0, z), (0, 0, z + 0.019)], [0.039, 0.039], 2)
        )
    for parte in partes:
        for vertice in parte.data.vertices:
            vertice.co.x *= 1.80
            vertice.co.z *= 2.49
    return [m.colocar(o) for o in partes]
