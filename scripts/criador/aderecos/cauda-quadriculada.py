from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(
    nome="Cauda de ornitorrinco",
    slot="costas",
    ponto="costas",
    cores=["#c78742", "#955629"],
)


def modelar(m):
    niveis = [
        (0, 0.07, 0.08),
        (0.20, 0.14, 0.11),
        (0.46, 0.25, 0.12),
        (0.72, 0.31, 0.12),
        (0.91, 0.28, 0.10),
        (1.06, 0.17, 0.07),
        (1.11, 0.045, 0.035),
    ]

    def ponto(t, x, d):
        return (0.35 * t + x, 0.14 + 0.97 * t + d, -0.22 - 0.64 * t)

    partes = [
        secoes(
            m,
            "Cauda",
            [
                [ponto(t, w * cos(a), h * sin(a)) for a in angulos(18)]
                for t, w, h in niveis
            ],
        )
    ]
    for k in range(3):
        t = 0.34 + k * 0.19
        for s in (-1, 1):
            partes.append(
                tubo(
                    m,
                    "Escamas",
                    [
                        ponto(t, -s * 0.15, 0.082),
                        ponto(t + 0.09, 0, 0.127),
                        ponto(t + 0.18, s * 0.15, 0.084),
                    ],
                    [0.009, 0.013, 0.009],
                    1,
                    6,
                )
            )
    return [m.colocar(o) for o in partes]
