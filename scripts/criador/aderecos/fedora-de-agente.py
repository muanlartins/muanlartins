from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(
    nome="Fedora de agente",
    slot="chapeu",
    ponto="topo",
    cores=["#875a39", "#44352f"],
    cabelo="aperta",
)


def modelar(m):
    partes = []
    for nome, perfil, cor in [
        ("Aba", [(-0.26, 1.33, 1.44), (-0.201, 1.38, 1.46), (-0.161, 1.32, 1.42)], 0),
        (
            "Copa",
            [
                (-0.21, 0.99, 1.08),
                (0.12, 0.96, 1.04),
                (0.52, 0.83, 0.89),
                (0.66, 0.62, 0.76),
                (0.52, 0.39, 0.57),
            ],
            0,
        ),
        ("Fita", [(-0.16, 1.008, 1.095), (0.03, 0.979, 1.073)], 1),
    ]:
        aneis = []
        for z, x, y in perfil:
            aneis.append(
                [
                    (
                        x * cos(a),
                        y * sin(a),
                        z
                        + 0.09 * cos(a)
                        + (0.12 * cos(a) ** 2 if nome == "Aba" else 0),
                    )
                    for a in angulos(28)
                ]
            )
        partes.append(secoes(m, nome, aneis, cor))
    return [m.colocar(o) for o in partes]
