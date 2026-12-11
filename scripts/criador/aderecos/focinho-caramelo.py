from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo, secoes

ADERECO = dict(
    nome="Focinho e orelhas caramelo",
    slot="face",
    ponto="topo",
    cores=["#ca9a64", "#eddbbb", "#322d29"],
)


def modelar(m):
    # A narrow stop slopes into a longer muzzle. The jaw sits under the nose leather.
    from math import cos, sin, pi

    partes = []

    def aneis(perfil):
        return [
            [(w * cos(i * pi / 10), y, z + h * sin(i * pi / 10)) for i in range(20)]
            for y, z, w, h in perfil
        ]

    partes.append(
        secoes(
            m,
            "Cana nasal",
            aneis(
                [
                    (-0.71, -1.15, 0.45, 0.34),
                    (-0.94, -1.19, 0.40, 0.31),
                    (-1.23, -1.31, 0.34, 0.22),
                    (-1.48, -1.34, 0.28, 0.16),
                ]
            ),
            1,
        )
    )
    partes.append(
        secoes(
            m,
            "Trufa",
            aneis(
                [
                    (-1.40, -1.28, 0.24, 0.15),
                    (-1.49, -1.28, 0.25, 0.14),
                    (-1.57, -1.30, 0.19, 0.094),
                ]
            ),
            2,
        )
    )
    partes.append(
        oval(
            m,
            "Mandíbula",
            (0, -1.18, -1.54),
            (0.32, 0.30, 0.095),
            1,
            lados=16,
            faixas=5,
        )
    )
    for s in (-1, 1):
        partes.append(
            oval(
                m,
                "Lábio",
                (s * 0.17, -1.32, -1.43),
                (0.19, 0.18, 0.109),
                1,
                lados=14,
                faixas=5,
            )
        )
        partes.append(
            tubo(
                m,
                "Orelha dobrada",
                [
                    (s * 0.71, -0.10, -0.50),
                    (s * 0.99, -0.16, -0.56),
                    (s * 1.11, -0.20, -0.74),
                    (s * 1.10, -0.26, -0.93),
                    (s * 1.02, -0.32, -1.20),
                ],
                [0.20, 0.27, 0.22, 0.17, 0.038],
            )
        )
        partes.append(
            tubo(
                m,
                "Dobra",
                [
                    (s * 0.88, -0.35, -0.55),
                    (s * 0.99, -0.39, -0.64),
                    (s * 1.075, -0.41, -0.79),
                ],
                [0.043, 0.056, 0.015],
                1,
            )
        )
        for i in range(3):
            partes.append(
                oval(
                    m,
                    "Ponto de bigode",
                    (s * (0.15 + i * 0.05), -1.48 + i * 0.019, -1.43 + 0.024 * (i % 2)),
                    (0.015, 0.008, 0.015),
                    2,
                    lados=8,
                    faixas=4,
                )
            )
    return [m.colocar(o) for o in partes]
