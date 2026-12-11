from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    nome="Harpa de arco",
    slot="mao",
    ponto="maoE",
    cores=["#b18146", "#f4d281", "#866341"],
    pegada="punho",
)


def modelar(m):
    partes = []
    partes.append(
        tubo(
            m,
            "Caixa",
            [(0, 0, -0.13), (0.06, 0, -0.1), (0.35, 0, 0.03), (0.37, 0, 0.1)],
            [0.045, 0.072, 0.064, 0.025],
        )
    )
    partes.append(
        tubo(
            m,
            "Coluna",
            [(0.33, 0, 0.03), (0.36, 0, 0.47), (0.32, 0, 0.51)],
            [0.043, 0.031, 0.024],
            1,
        )
    )
    partes.append(
        tubo(
            m,
            "Pescoço",
            [
                (0.33, 0, 0.49),
                (0.23, 0, 0.47),
                (0.09, 0, 0.35),
                (0, 0, 0.32),
                (0, 0, -0.1),
            ],
            [0.032, 0.036, 0.035, 0.034, 0.038],
        )
    )
    for i in range(6):
        x = 0.055 + i * 0.045
        partes.append(
            tubo(
                m,
                "Corda",
                [(x, 0, -0.08 + 0.34 * x), (x, 0, 0.28 + 0.53 * x)],
                [0.006, 0.006],
                1,
            )
        )
    partes.append(oval(m, "Roseta", (0.32, -0.04, 0.03), (0.023, 0.013, 0.024), 2))
    return [m.colocar(o) for o in partes]
