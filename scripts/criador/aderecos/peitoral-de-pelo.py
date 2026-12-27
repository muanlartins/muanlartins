from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(
    nome="Peito e gola de pelo claro",
    slot="peito",
    ponto="peito",
    cores=["#efddbd", "#d9b986"],
)


def modelar(m):
    partes = []
    for i in range(-3, 4):
        x = i * 0.068
        partes.append(
            tubo(
                m,
                "Mecha do peito",
                [
                    (x, -0.025, 0.14 - 0.09 * abs(i) / 3),
                    (x * 0.96, -0.080, -0.017),
                    (x * 0.75, -0.071, -0.19 - 0.19 * (1 - abs(i) / 3)),
                    (x * 0.64, -0.036, -0.27 - 0.21 * (1 - abs(i) / 3)),
                ],
                [0.079, 0.095, 0.065, 0.006],
                abs(i) // 3,
                lados=10,
            )
        )
    return [m.colocar(o) for o in partes]
