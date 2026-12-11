from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes, angulos
from math import cos, sin

ADERECO = dict(
    nome="Peixe prateado",
    slot="mao",
    ponto="maoE",
    cores=["#88b3b9", "#d1ddc8", "#354e5e"],
    pegada="punho",
)


def modelar(m):
    perfil = [
        (-0.39, 0.015, 0.027),
        (-0.25, 0.073, 0.110),
        (-0.07, 0.092, 0.141),
        (0.13, 0.072, 0.092),
        (0.23, 0.034, 0.037),
        (0.34, 0.018, 0.142),
    ]
    partes = [
        secoes(
            m,
            "Peixe",
            [
                [(x, w * cos(a), h * sin(a) + 0.058) for a in angulos(16)]
                for x, w, h in perfil
            ],
        )
    ]
    # Join both fins along the flank so the fish reads even when seen against a white belly.
    for nome, contorno in [
        ("Dorsal", [(-0.16, 0.17), (-0.04, 0.31), (0.065, 0.157)]),
        ("Peitoral", [(-0.115, 0.052), (0.04, -0.075), (0.012, 0.06)]),
    ]:
        y = -0.071 if nome == "Peitoral" else 0
        partes.append(
            secoes(
                m,
                nome,
                [[(x, y + esp, z) for x, z in contorno] for esp in (-0.013, 0.013)],
                2,
                False,
            )
        )
    for s in [-1, 1]:
        partes.extend(
            [
                oval(
                    m,
                    "Olho",
                    (-0.24, s * 0.065, 0.097),
                    (0.035, 0.012, 0.036),
                    1,
                    12,
                    5,
                ),
                oval(
                    m,
                    "Pupila",
                    (-0.249, s * 0.076, 0.10),
                    (0.018, 0.008, 0.02),
                    2,
                    10,
                    4,
                ),
            ]
        )
    return [m.colocar(p) for p in partes]
