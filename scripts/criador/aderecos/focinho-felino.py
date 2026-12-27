from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    nome="Focinho com bigodes",
    slot="face",
    ponto="topo",
    cores=["#b77e46", "#eed4a2", "#694e40"],
)


def modelar(m):
    partes = []
    partes.append(
        oval(m, "Focinho", (0, -0.95, -1.30), (0.32, 0.20, 0.16), 1, lados=20, faixas=8)
    )
    partes.append(oval(m, "Trufa", (0, -1.21, -1.24), (0.12, 0.07, 0.071), 2))
    for s in (-1, 1):
        partes.append(
            tubo(
                m,
                "Orelha felina",
                [
                    (s * 0.70, -0.02, -0.50),
                    (s * 0.87, -0.025, -0.31),
                    (s * 0.99, -0.01, -0.01),
                ],
                [0.25, 0.17, 0.014],
            )
        )

        partes.append(
            oval(m, "Bochecha", (s * 0.138, -1.12, -1.32), (0.17, 0.13, 0.095), 1)
        )

        for i in range(3):
            partes.append(
                tubo(
                    m,
                    "Bigode",
                    [
                        (s * 0.25, -1.25, -1.35 + i * 0.04),
                        (s * 0.57, -1.20, -1.36 + i * 0.05),
                        (s * 0.80, -1.18, -1.40 + i * 0.075),
                    ],
                    [0.015, 0.011, 0.005],
                    2,
                )
            )
    return [m.colocar(o) for o in partes]
