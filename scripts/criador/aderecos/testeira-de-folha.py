from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(
    slot="chapeu", nome="Testeira com placa gravada", cores=["#30446c", "#c4ced6", "#394354"], ponto="topo"
)


def modelar(m):
    faixa = secoes(
        m,
        "Faixa de tecido",
        [
            [(r * cos(a), r * sin(a), z + 0.06 * sin(a)) for a in angulos(48)]
            for z, r in [(-0.80, 1.07), (-0.77, 1.10), (-0.46, 1.085), (-0.43, 1.05)]
        ],
    )

    # Curved plate follows the forehead. Its face carries the spiral and leaf tip.
    def placa(x, z, d=0):
        return (x, -1.111 + 0.45 * x * x + d, z)

    placa_m = secoes(
        m,
        "Placa",
        [
            [
                placa(x, -0.67 + altura * dz, d)
                for d, dz in [(0.02, 1), (-0.035, 1), (-0.035, -1), (0.02, -1)]
            ]
            for x, altura in [
                (-0.53, 0.085),
                (-0.46, 0.146),
                (-0.25, 0.156),
                (0, 0.156),
                (0.25, 0.156),
                (0.46, 0.146),
                (0.53, 0.085),
            ]
        ],
        1,
        suave=False,
    )
    folha = [
        (-0.17, -0.68),
        (-0.09, -0.54),
        (0.03, -0.51),
        (0.135, -0.56),
        (0.117, -0.65),
        (0.036, -0.676),
        (-0.03, -0.644),
        (-0.032, -0.593),
        (0.022, -0.574),
        (0.065, -0.598),
    ]
    marca = tubo(m, "Folha", [placa(x, z - 0.061, -0.059) for x, z in folha], [0.014] * len(folha), 2, 8)
    return [m.colocar(o) for o in (faixa, placa_m, marca)]
