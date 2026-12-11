from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, secoes

ADERECO = dict(
    nome="Prancha de surfe",
    slot="costas",
    ponto="costas",
    cores=["#5aadae", "#f5d8a5", "#a7784e"],
)


def modelar(m):
    partes = []

    def secao(z, w, d):
        return [
            (x * w + 0.18 * z, 0.10 + y * d, z)
            for x, y in [
                (-1, 0),
                (-0.86, -0.65),
                (0, -1),
                (0.86, -0.65),
                (1, 0),
                (0.86, 0.65),
                (0, 1),
                (-0.86, 0.65),
            ]
        ]

    perfil = [
        (-0.75, 0.08, 0.034),
        (-0.63, 0.18, 0.042),
        (-0.27, 0.25, 0.052),
        (0.25, 0.24, 0.053),
        (0.58, 0.16, 0.046),
        (0.78, 0.018, 0.024),
    ]
    perfil = [(z * 1.42, w * 1.32, d) for z, w, d in perfil]
    partes.append(secoes(m, "Longboard", [secao(*s) for s in perfil]))
    partes.append(
        tubo(
            m,
            "Longarina",
            [(0.18 * z, 0.10 + d, z) for z, w, d in perfil],
            [0.011] * len(perfil),
            1,
            guia=(1, 0, 0),
        )
    )
    partes.append(
        secoes(
            m,
            "Quilha",
            [
                [(x, 0.13, -0.76), (x, 0.32, -0.89), (x, 0.13, -0.44)]
                for x in [-0.147, -0.133]
            ],
            2,
            False,
        )
    )
    return [m.colocar(o) for o in partes]
