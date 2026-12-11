from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo
from math import cos, pi, sin

ADERECO = dict(
    nome="Venda de tecido", slot="oculos", ponto="topo", cores=["#34313e", "#524a5d"]
)


def modelar(m):
    partes = []
    for z, r, cor in [(-0.95, 0.98, 0), (-0.87, 0.995, 0), (-0.81, 0.995, 1)]:
        pontos = [
            (
                r * cos(i * pi / 20),
                1.035 * r * sin(i * pi / 20),
                z + 0.055 * cos(i * pi / 10),
            )
            for i in range(40)
        ]
        partes.append(
            tubo(
                m,
                "Faixa",
                pontos,
                [0.092 if cor == 0 else 0.026] * 40,
                cor,
                guia=(0, 0, 1),
                fechado=True,
            )
        )
    return [m.colocar(o) for o in partes]
