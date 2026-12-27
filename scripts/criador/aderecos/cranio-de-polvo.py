from pathlib import Path
import sys
from math import sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval

ADERECO = dict(
    nome="Cabeça de polvo", slot="chapeu", ponto="topo", cores=["#95c1ad", "#739b89"]
)


def modelar(m):
    partes = [
        oval(m, "Cúpula", (0, 0.09, -0.32), (1.12, 0.94, 0.64), lados=28, faixas=10)
    ]
    for i in range(5):
        x = (i - 2) * 0.19
        partes.append(
            oval(
                m,
                "Pinta",
                (x, -0.77 + 0.24 * x * x, -0.12 + 0.045 * sin(i * 2)),
                (0.032 + i % 2 * 0.014, 0.021, 0.055),
                1,
                lados=10,
                faixas=4,
            )
        )
    return [m.colocar(o) for o in partes]
