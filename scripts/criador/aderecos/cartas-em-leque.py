from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(
    slot="mao",
    nome="Cartas em leque",
    ponto="maoE",
    pegada="punho",
    cores=["#fff5de", "#a3354c", "#3a3955"],
)


def modelar(m):
    partes = []
    for i, a in enumerate([-0.36, 0, 0.36]):

        def lamina(nome, poligono, frente, cor):
            return secoes(
                m,
                nome,
                [
                    [
                        (
                            x * cos(a) + z * sin(a),
                            y - 0.009 * i,
                            z * cos(a) - x * sin(a),
                        )
                        for x, z in poligono
                    ]
                    for y in [frente, frente + 0.006]
                ],
                cor,
                suave=False,
            )

        partes.append(
            lamina(
                "Carta",
                [(-0.072, 0.02), (0.072, 0.02), (0.072, 0.28), (-0.072, 0.28)],
                0,
                0,
            )
        )
        partes.append(
            lamina(
                "Naipe",
                [(0, 0.14), (0.035, 0.185), (0, 0.23), (-0.035, 0.185)],
                -0.007,
                1 + i % 2,
            )
        )
    return [m.colocar(o) for o in partes]
