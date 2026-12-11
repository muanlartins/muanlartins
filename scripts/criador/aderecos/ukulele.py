from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo, secoes, angulos
from math import cos, sin

ADERECO = dict(
    nome="Ukulele",
    slot="mao",
    ponto="maoE",
    cores=["#a96138", "#482d29", "#f3d998"],
    pegada="punho",
)


def modelar(m):
    perfil = [
        (-0.77, 0.03),
        (-0.73, 0.17),
        (-0.65, 0.25),
        (-0.51, 0.27),
        (-0.40, 0.20),
        (-0.32, 0.17),
        (-0.22, 0.205),
        (-0.14, 0.16),
        (-0.095, 0.07),
    ]
    aneis = [
        [(larg * cos(a), 0.075 * sin(a), z) for a in angulos(20)] for z, larg in perfil
    ]
    partes = [
        secoes(m, "Caixa acústica", aneis),
        tubo(m, "Escala", [(0, 0, -0.19), (0, 0, 0.45)], [0.049, 0.044], 1, 8),
        oval(m, "Cabeçote", (0, 0, 0.50), (0.086, 0.044, 0.129), 0),
        oval(m, "Boca", (0, -0.077, -0.356), (0.079, 0.006, 0.080), 1),
        oval(m, "Cavalete", (0, -0.08, -0.57), (0.089, 0.016, 0.025), 1),
    ]
    for i in range(4):
        x = (i - 1.5) * 0.015
        partes.append(
            tubo(
                m, "Corda", [(x, -0.09, -0.57), (x, -0.058, 0.48)], [0.003, 0.003], 2, 5
            )
        )
        s = 1 if i % 2 else -1
        partes.append(
            oval(
                m,
                "Tarraxa",
                (s * 0.088, 0, 0.47 + (i // 2) * 0.079),
                (0.034, 0.022, 0.027),
                2,
                10,
                4,
            )
        )
    return [m.colocar(p) for p in partes]
