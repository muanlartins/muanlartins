from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(
    nome="Banana",
    slot="mao",
    ponto="maoE",
    cores=["#f0cd4b", "#987746", "#fff1ac"],
    pegada="punho",
)


def modelar(m):
    centros = [
        (-0.10, 0, -0.15),
        (-0.085, 0, -0.08),
        (0, 0, 0),
        (0.14, 0, 0.08),
        (0.23, 0, 0.23),
        (0.25, 0, 0.37),
        (0.235, 0, 0.45),
    ]
    partes = [
        tubo(
            m,
            "Fruta",
            centros,
            [0.022, 0.065, 0.088, 0.091, 0.079, 0.045, 0.026],
            0,
            12,
        ),
        tubo(
            m,
            "Talo",
            [(0.235, 0, 0.43), (0.235, 0, 0.49), (0.218, 0, 0.53)],
            [0.031, 0.029, 0.026],
            1,
        ),
        tubo(
            m,
            "Quina",
            [(x, y - 0.067, z + 0.02) for x, y, z in centros[1:-1]],
            [0.008, 0.014, 0.016, 0.013, 0.005],
            2,
            7,
        ),
    ]
    return [m.colocar(p) for p in partes]
