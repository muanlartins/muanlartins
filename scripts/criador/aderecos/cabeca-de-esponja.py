from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes
from math import sin

ADERECO = dict(
    nome="Moldura de esponja do mar",
    slot="chapeu",
    ponto="topo",
    cores=["#ebc547", "#b49a35", "#f7e687"],
)


def modelar(m):
    partes = []
    # The front stays open around the animated face. A rounded rectangle gives the porous crown its square silhouette.
    for s in (-1, 1):
        partes.append(
            oval(
                m,
                "Lateral",
                (s * 0.86, -0.015, -0.90),
                (0.29, 0.85, 0.83),
                lados=14,
                faixas=6,
            )
        )
        for i in range(4):
            partes.append(
                oval(
                    m,
                    "Poro",
                    (s * (0.88 + 0.035 * (i % 2)), -0.75, -0.57 - 0.23 * i),
                    (0.065 + 0.02 * (i % 2), 0.035, 0.058),
                    1,
                    lados=10,
                    faixas=4,
                )
            )
    perfil = [
        (-0.58, 0.99, 0.83),
        (-0.49, 1.12, 0.91),
        (-0.18, 1.14, 0.90),
        (-0.11, 1.05, 0.83),
    ]
    contorno = [
        (-0.8, -1),
        (0.8, -1),
        (1, -0.8),
        (1, 0.8),
        (0.8, 1),
        (-0.8, 1),
        (-1, 0.8),
        (-1, -0.8),
    ]
    partes.append(
        secoes(
            m,
            "Coroa quadrada",
            [
                [
                    (x * w, y * d, z + 0.027 * sin(i * 3))
                    for i, (x, y) in enumerate(contorno)
                ]
                for z, w, d in perfil
            ],
        )
    )
    contorno_costas = [
        (-1, 0.28),
        (-0.88, 0.09),
        (0.88, 0.09),
        (1, 0.28),
        (1, 0.78),
        (0.79, 1),
        (-0.79, 1),
        (-1, 0.78),
    ]
    partes.append(
        secoes(
            m,
            "Dorso poroso",
            [
                [(x * w, y * d, z) for x, y in contorno_costas]
                for z, w, d in [
                    (-1.65, 0.91, 0.75),
                    (-1.54, 1.02, 0.91),
                    (-0.55, 1.07, 1.02),
                    (-0.41, 1.02, 0.87),
                ]
            ],
        )
    )
    for i, x in enumerate([-0.89, -0.68, -0.24, 0.29, 0.77, 0.95]):
        partes.append(
            oval(
                m,
                "Poro da testa",
                (x, -0.94 if abs(x) < 0.9 else -0.89, -0.32 + 0.047 * sin(i * 2)),
                (0.048 + 0.024 * (i % 3), 0.02, 0.067),
                1,
                lados=10,
                faixas=4,
            )
        )
    partes.append(oval(m, "Nariz", (0, -1.01, -1.16), (0.11, 0.23, 0.105), 2))
    for s in (-1, 1):
        partes.append(
            oval(
                m,
                "Bochecha",
                (s * 0.56, -0.85, -1.30),
                (0.29, 0.123, 0.16),
                0,
                lados=12,
                faixas=5,
            )
        )
        for i in range(3):
            partes.append(
                oval(
                    m,
                    "Sarda",
                    (s * (0.54 + 0.06 * i), -0.966, -1.27 - 0.032 * (i % 2)),
                    (0.022, 0.014, 0.023),
                    1,
                    lados=8,
                    faixas=4,
                )
            )
    return [m.colocar(o) for o in partes]
