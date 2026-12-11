from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, secoes, angulos
from math import cos, sin

ADERECO = dict(
    nome="Desentupidor de borracha",
    slot="mao",
    ponto="maoE",
    cores=["#a24e3c", "#c39962", "#723b33"],
    pegada="punho",
)


def modelar(m):
    partes = [tubo(m, "Cabo", [(0, 0, -0.20), (0, 0, 0.37)], [0.031, 0.033], 1, 12)]
    perfil = [
        (0.29, 0.049),
        (0.35, 0.067),
        (0.40, 0.134),
        (0.43, 0.162),
        (0.45, 0.158),
        (0.448, 0.121),
        (0.41, 0.079),
        (0.37, 0.047),
    ]
    partes.append(
        secoes(
            m,
            "Ventosa",
            [[(r * cos(a), r * sin(a), z) for a in angulos(20)] for z, r in perfil],
        )
    )
    return [m.colocar(p) for p in partes]
