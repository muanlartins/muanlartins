from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(
    nome="Nariz longo de polvo", slot="face", ponto="topo", cores=["#91bda8", "#769986"]
)


def modelar(m):
    partes = [
        tubo(
            m,
            "Dorso",
            [
                (0, -0.83, -1.00),
                (0, -0.99, -1.12),
                (0, -1.21, -1.31),
                (0, -1.32, -1.51),
                (0, -1.33, -1.61),
            ],
            [0.13, 0.16, 0.19, 0.18, 0.10],
            lados=18,
        )
    ]
    for s in (-1, 1):
        partes.append(
            tubo(
                m,
                "Pálpebra",
                [
                    (s * 0.15, -0.91, -0.86),
                    (s * 0.40, -0.96, -0.86),
                    (s * 0.64, -0.83, -0.84),
                ],
                [0.028, 0.085, 0.012],
                1,
            )
        )
    return [m.colocar(o) for o in partes]
