from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    nome="Máscara de olho único e antenas",
    slot="chapeu",
    ponto="topo",
    cores=["#637e53", "#f0dd99", "#a13e42"],
)


def modelar(m):
    partes = [
        oval(m, "Máscara", (0, 0, -0.90), (1.02, 1.05, 1.08), lados=24, faixas=9),
        oval(m, "Olho", (0, -0.97, -0.81), (0.51, 0.13, 0.51), 1, lados=22, faixas=7),
        oval(
            m,
            "Pupila",
            (0, -1.099, -0.83),
            (0.187, 0.042, 0.195),
            2,
            lados=18,
            faixas=6,
        ),
        tubo(
            m,
            "Sobrancelha",
            [
                (-0.47, -0.91, -0.48),
                (-0.25, -1, -0.49),
                (0, -1.03, -0.57),
                (0.26, -1, -0.50),
                (0.49, -0.9, -0.44),
            ],
            [0.055, 0.09, 0.108, 0.091, 0.034],
        ),
    ]
    for s in [-1, 1]:
        partes.append(
            tubo(
                m,
                "Antena",
                [
                    (s * 0.38, 0.02, -0.15),
                    (s * 0.50, 0.04, 0.24),
                    (s * 0.63, 0.045, 0.65),
                    (s * 0.64, 0, 0.87),
                ],
                [0.047, 0.039, 0.03, 0.016],
            )
        )
        for i in range(3):
            z = 0.32 + i * 0.15
            partes.append(
                tubo(
                    m,
                    "Cílio",
                    [
                        (s * (0.52 + 0.042 * i), 0.04, z),
                        (s * (0.64 + 0.042 * i), 0.04, z + 0.07),
                    ],
                    [0.025, 0.005],
                    lados=6,
                )
            )
    partes.append(
        tubo(
            m,
            "Sorriso torto",
            [
                (-0.38, -0.91, -1.34),
                (-0.18, -0.985, -1.43),
                (0.15, -0.98, -1.4),
                (0.40, -0.88, -1.28),
            ],
            [0.016, 0.022, 0.019, 0.008],
            2,
        )
    )
    return [m.colocar(o) for o in partes]
