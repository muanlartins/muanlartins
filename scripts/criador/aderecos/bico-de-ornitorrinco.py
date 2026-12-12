from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(
    nome="Bico de ornitorrinco",
    slot="face",
    ponto="topo",
    cores=["#efa349", "#9d542c", "#e59a46"],
)


def modelar(m):
    partes = []
    for baixo in (False, True):
        secoes_bico = []
        for y, w, h in [
            (-0.88, 0.31, 0.11),
            (-1.03, 0.58, 0.15),
            (-1.30, 0.48, 0.096),
            (-1.54, 0.61, 0.084),
            (-1.72, 0.56, 0.068),
            (-1.82, 0.34, 0.047),
            (-1.85, 0.09, 0.031),
        ]:
            z = (-1.42 if baixo else -1.29) + 0.045 * (y + 1.25)
            secoes_bico.append(
                [
                    (w * cos(a), y, z + h * sin(a) * (0.58 if baixo else 1))
                    for a in angulos(22)
                ]
            )
        partes.append(
            secoes(m, "Mandíbula" if baixo else "Bico", secoes_bico, 2 if baixo else 0)
        )
    for s in (-1, 1):
        partes.append(
            oval(m, "Narina", (s * 0.27, -1.21, -1.196), (0.054, 0.077, 0.02), 1, 10, 4)
        )
    return [m.colocar(o) for o in partes]
