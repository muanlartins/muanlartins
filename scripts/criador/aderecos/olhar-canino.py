from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    slot="oculos",
    nome="Olhar canino amendoado",
    ponto="topo",
    cores=["#332b27", "#9c8557", "#a9daca"],
)


def modelar(m):
    partes = []
    for s in (-1, 1):
        # The sockets slope back with the cheeks, with a small reflection above each warm iris.
        partes.extend(
            [
                oval(
                    m,
                    "Órbita",
                    (s * 0.52, -1.02, -0.89),
                    (0.237, 0.108, 0.176),
                    0,
                    lados=16,
                    faixas=6,
                ),
                oval(
                    m,
                    "Íris",
                    (s * 0.51, -1.119, -0.88),
                    (0.122, 0.047, 0.126),
                    1,
                    lados=16,
                    faixas=6,
                ),
                oval(
                    m,
                    "Pupila",
                    (s * 0.51, -1.162, -0.88),
                    (0.064, 0.021, 0.079),
                    0,
                    lados=12,
                    faixas=5,
                ),
                oval(
                    m,
                    "Reflexo",
                    (s * 0.50 - 0.034, -1.182, -0.845),
                    (0.035, 0.009, 0.036),
                    2,
                    lados=10,
                    faixas=4,
                ),
                tubo(
                    m,
                    "Canto externo",
                    [
                        (s * 0.60, -1.06, -0.91),
                        (s * 0.71, -0.963, -0.86),
                        (s * 0.77, -0.875, -0.81),
                    ],
                    [0.042, 0.04, 0.012],
                    0,
                ),
            ]
        )
    return [m.colocar(o) for o in partes]
