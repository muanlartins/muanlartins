from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval

ADERECO = dict(
    nome="Pedra com olhos",
    slot="mao",
    ponto="maoE",
    cores=["#94867e", "#f6ebcb", "#343234"],
    pegada="punho",
)


def modelar(m):
    partes = [oval(m, "Seixo", (0, 0, 0.036), (0.175, 0.125, 0.11), 0, 10, 5)]
    for s in [-1, 1]:
        partes.extend(
            [
                oval(
                    m,
                    "Olho",
                    (s * 0.058, -0.113, 0.072),
                    (0.048, 0.025, 0.05),
                    1,
                    12,
                    5,
                ),
                oval(
                    m,
                    "Pupila",
                    (s * 0.057, -0.136, 0.069),
                    (0.021, 0.009, 0.024),
                    2,
                    10,
                    4,
                ),
            ]
        )
    for parte in partes:
        parte.scale = (1.38, 1.20, 1.36)
    return [m.colocar(p) for p in partes]
