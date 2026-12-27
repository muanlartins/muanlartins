from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(
    slot="cintura",
    nome="Faixa de tecido com nó",
    ponto="cintura",
    cores=["#eac257", "#bd8a45", "#dc82a2"],
)


def modelar(m):
    faixa = secoes(
        m,
        "Faixa",
        [
            [
                (r * cos(a), 0.23 + r * 0.86 * sin(a), z + 0.03 * cos(a))
                for a in angulos(32)
            ]
            for z, r in [(0, 0.393), (0.02, 0.425), (0.115, 0.418), (0.15, 0.40)]
        ],
    )
    dobra = secoes(
        m,
        "Cós drapeado",
        [
            [
                (r * cos(a), 0.23 + r * 0.85 * sin(a), z + 0.022 * cos(a))
                for a in angulos(32)
            ]
            for z, r in [
                (0.12, 0.405),
                (0.17, 0.414),
                (0.19, 0.403),
                (0.23, 0.406),
                (0.28, 0.39),
            ]
        ],
        2,
    )
    partes = [
        faixa,
        dobra,
        oval(m, "Nó", (0.25, -0.067, 0.04), (0.09, 0.068, 0.072), 1),
    ]
    for sinal in [-1, 1]:
        aneis = []
        for t, w in [(0, 0.039), (0.46, 0.061), (1, 0.012)]:
            x = 0.25 + sinal * 0.089 * t
            y = -0.071 - 0.094 * t
            z = 0.04 - (0.25 + 0.055 * sinal) * t
            aneis.append(
                [
                    (x - w, y, z),
                    (x + w, y, z + 0.02),
                    (x + w, y + 0.02, z + 0.02),
                    (x - w, y + 0.02, z),
                ]
            )
        partes.append(secoes(m, "Ponta", aneis))
    return [m.colocar(o) for o in partes]
