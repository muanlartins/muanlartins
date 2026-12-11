from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo, secoes, angulos

ADERECO = dict(
    nome="Clarinete",
    slot="mao",
    ponto="maoE",
    cores=["#312e36", "#c3cbd0", "#8c6749"],
    pegada="punho",
)


def modelar(m):
    perfil = [
        (-0.66, 0.11),
        (-0.62, 0.11),
        (-0.53, 0.075),
        (-0.43, 0.042),
        (0.30, 0.037),
        (0.35, 0.045),
        (0.43, 0.033),
        (0.56, 0.021),
        (0.605, 0.010),
    ]
    partes = [
        secoes(
            m,
            "Corpo",
            [[(r * cos(a), r * sin(a), z) for a in angulos(16)] for z, r in perfil],
        )
    ]
    for z in [-0.61, -0.43, -0.29, -0.14, 0.04, 0.17, 0.31, 0.40]:
        partes.append(
            tubo(
                m,
                "Anel",
                [(0, 0, z), (0, 0, z + 0.013)],
                [0.044 if z > -0.45 else 0.109] * 2,
                1,
                lados=14,
            )
        )
    for i in range(6):
        z = -0.32 + i * 0.092
        partes.append(
            oval(
                m,
                "Chave",
                (0.032, -0.035, z),
                (0.021, 0.014, 0.027),
                1,
                lados=10,
                faixas=4,
            )
        )
    partes.append(
        oval(
            m,
            "Palheta",
            (0, -0.019, 0.53),
            (0.019, 0.008, 0.064),
            2,
            lados=10,
            faixas=4,
        )
    )
    return [m.colocar(o) for o in partes]
