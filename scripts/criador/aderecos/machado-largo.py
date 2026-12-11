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
                (0.15, 0.39),
                (0.28, 0.31),
                (0.25, 0.48),
                (0.30, 0.64),
                (0.13, 0.56),
                (0.01, 0.54),
            ]
        ]
        partes.append(
            secoes(
                m,
                "Meia-lua",
                [[(x, y, z) for x, z in perfil] for y in [-0.026, 0.025]],
                1,
                False,
            )
        )
    partes.append(oval(m, "Cabeça", (0, 0, 0.47), (0.07, 0.055, 0.10), 2))
    return [m.colocar(o) for o in partes]
