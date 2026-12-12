from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(
    nome="Cabeça de ornitorrinco",
    slot="orelhas",
    ponto="topo",
    cores=["#189e98", "#fff9db", "#232835"],
)


def modelar(m):
    perfil = [
        (-2.04, 0.58, 0.71),
        (-1.88, 0.92, 0.98),
        (-1.48, 1.04, 1.09),
        (-0.63, 1.04, 1.08),
        (-0.27, 0.94, 1.0),
        (-0.09, 0.73, 0.85),
        (0.025, 0.36, 0.56),
        (0.06, 0.08, 0.16),
    ]
    partes = [
        secoes(
            m,
            "Pelagem",
            [[(r * cos(a), d * sin(a), z) for a in angulos(28)] for z, r, d in perfil],
        )
    ]
    for lado in (-1, 1):
        x = lado * 0.46
        partes.extend(
            [
                oval(m, "Olho", (x, -0.95, -0.94), (0.394, 0.19, 0.346), 1, 18, 7),
                oval(
                    m,
                    "Pupila",
                    (x - lado * 0.105, -1.122, -0.995),
                    (0.117, 0.041, 0.151),
                    2,
                    12,
                    5,
                ),
                oval(
                    m,
                    "Brilho",
                    (x - lado * 0.105 - 0.031, -1.158, -0.95),
                    (0.032, 0.012, 0.035),
                    1,
                    10,
                    4,
                ),
                tubo(
                    m,
                    "Sobrancelha",
                    [
                        (x - lado * 0.33, -1.045, -0.795),
                        (x, -1.101, -0.675),
                        (x + lado * 0.29, -0.95, -0.555),
                    ],
                    [0.040, 0.084, 0.016],
                    0,
                    9,
                ),
            ]
        )
    return [m.colocar(o) for o in partes]
