from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo, secoes, angulos

ADERECO = dict(
    nome="Focinho e orelhas caramelo",
    slot="face",
    ponto="topo",
    cores=["#ca9a64", "#eddbbb", "#322d29"],
)


def modelar(m):
    from math import sin, cos

    # Elliptical cross-sections continue from the occiput to the nose leather, narrowing towards the stop.
    def volume(nome, perfil, cor):
        return secoes(
            m,
            nome,
            [
                [(w * cos(a), y, z + h * sin(a)) for a in angulos(20)]
                for y, z, w, h in perfil
            ],
            cor,
        )

    partes = [
        volume(
            "Testa e ponte",
            [
                (0.79, -0.91, 0.38, 0.47),
                (0.50, -0.94, 0.90, 0.78),
                (-0.02, -0.94, 1.04, 0.92),
                (-0.64, -0.94, 0.92, 0.75),
                (-0.97, -1.02, 0.71, 0.61),
                (-1.14, -1.11, 0.49, 0.47),
                (-1.41, -1.28, 0.39, 0.31),
                (-1.55, -1.32, 0.33, 0.22),
            ],
            0,
        ),
        volume(
            "Queixo claro",
            [
                (0.03, -1.26, 0.80, 0.48),
                (-0.62, -1.32, 0.75, 0.46),
                (-1.03, -1.43, 0.57, 0.31),
                (-1.40, -1.49, 0.43, 0.20),
                (-1.60, -1.49, 0.32, 0.13),
            ],
            1,
        ),
        volume(
            "Trufa",
            [
                (-1.47, -1.33, 0.33, 0.18),
                (-1.61, -1.34, 0.36, 0.21),
                (-1.72, -1.35, 0.30, 0.17),
                (-1.75, -1.37, 0.20, 0.105),
            ],
            2,
        ),
    ]
    for s in (-1, 1):
        partes.append(
            oval(
                m,
                "Narina",
                (s * 0.16, -1.727, -1.365),
                (0.067, 0.032, 0.045),
                2,
                lados=12,
                faixas=4,
            )
        )
        partes.append(
            tubo(
                m,
                "Supercílio claro",
                [
                    (s * 0.32, -1.065, -0.675),
                    (s * 0.49, -1.02, -0.665),
                    (s * 0.635, -0.932, -0.71),
                ],
                [0.017, 0.044, 0.009],
                1,
            )
        )
        partes.append(
            oval(
                m,
                "Lábio claro",
                (s * 0.205, -1.45, -1.43),
                (0.235, 0.209, 0.150),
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
                    (s * 0.71, 0.02, -0.48),
                    (s * 0.92, 0.02, -0.54),
                    (s * 1.03, 0.01, -0.78),
                    (s * 0.99, -0.03, -1.10),
                ],
                [0.19, 0.23, 0.16, 0.046],
                0,
            )
        )
        partes.append(
            tubo(
                m,
                "Borda da orelha",
                [
                    (s * 0.79, -0.13, -0.60),
                    (s * 0.92, -0.15, -0.69),
                    (s * 0.985, -0.12, -0.85),
                ],
                [0.038, 0.054, 0.009],
                1,
            )
        )
        for i in range(3):
            partes.append(
                oval(
                    m,
                    "Vibrissa",
                    (
                        s * (0.17 + 0.082 * i),
                        -1.63 + 0.041 * i,
                        -1.45 + 0.027 * (i % 2),
                    ),
                    (0.014, 0.009, 0.014),
                    2,
                    lados=8,
                    faixas=3,
                )
            )
    return [m.colocar(o) for o in partes]
