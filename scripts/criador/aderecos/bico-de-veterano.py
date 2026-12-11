from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(
    slot="face",
    nome="Bico largo de pinguim",
    cores=["#494437", "#2e2928"],
    ponto="maxilar",
)


def modelar(m):
    # Horizontal sections of a hooked upper bill and the short lower mandible.
    partes = []
    for nome, cor, secoes_bico in [
        (
            "Maxila",
            0,
            [
                (0.02, -1.18, 1.02, 0.50),
                (0.88, -1.17, 1.08, 0.53),
                (1.62, -1.33, 0.78, 0.4),
                (2.08, -1.63, 0.42, 0.25),
                (2.14, -2.02, 0.07, 0.08),
            ],
        ),
        (
            "Mandíbula",
            1,
            [
                (0.12, -1.85, 0.89, 0.27),
                (1, -1.82, 0.85, 0.23),
                (1.72, -1.73, 0.35, 0.12),
            ],
        ),
    ]:
        aneis = [
            [(w * cos(a), -y, z + h * sin(a)) for a in angulos(20)]
            for y, z, w, h in secoes_bico
        ]
        partes.append(secoes(m, nome, aneis, cor))
    for p in partes:
        p.scale = (0.48, 0.50, 0.32)
        p.location = (0, -0.73, 0.60)
    return [m.colocar(p) for p in partes]
