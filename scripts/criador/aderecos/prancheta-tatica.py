from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, secoes

ADERECO = dict(
    nome="Prancheta tática",
    slot="mao",
    ponto="maoE",
    cores=["#875d3e", "#ece1b9", "#384d57"],
    pegada="punho",
)


def modelar(m):
    contorno = [(-0.21, -0.025), (0.21, -0.025), (0.21, 0.50), (-0.21, 0.50)]
    partes = [
        secoes(
            m,
            "Prancheta",
            [[(x, y, z) for x, z in contorno] for y in [-0.026, 0.026]],
            0,
            False,
        ),
        secoes(
            m,
            "Papel",
            [
                [(0.89 * x, y, 0.023 + 0.88 * z) for x, z in contorno]
                for y in [-0.037, -0.028]
            ],
            1,
            False,
        ),
    ]
    for linha in [
        [(-0.124, 0.11), (-0.044, 0.19), (0.06, 0.16), (0.135, 0.31)],
        [(-0.075, 0.403), (0.078, 0.403)],
    ]:
        partes.append(
            tubo(
                m,
                "Diagrama",
                [(x, -0.039, z) for x, z in linha],
                [0.009] * len(linha),
                2,
                6,
            )
        )
    return [m.colocar(p) for p in partes]
