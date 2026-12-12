from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes, tubo

ADERECO = dict(
    nome="Chave de boca",
    slot="mao",
    ponto="maoE",
    cores=["#879da6", "#c9d7d6"],
    pegada="punho",
)


def modelar(m):
    contorno = [
        (-0.055, -0.28),
        (0.054, -0.28),
        (0.047, 0.20),
        (0.13, 0.29),
        (0.14, 0.39),
        (0.081, 0.45),
        (0.055, 0.346),
        (-0.009, 0.321),
        (-0.074, 0.36),
        (-0.068, 0.462),
        (-0.142, 0.405),
        (-0.151, 0.295),
        (-0.05, 0.195),
    ]
    partes = [
        secoes(
            m,
            "Chave",
            [[(x, y, z) for x, z in contorno] for y in (-0.03, 0.03)],
            0,
            False,
        ),
        tubo(m, "Nervura", [(0, -0.032, -0.20), (0, -0.032, 0.153)], [0.016, 0.014], 1),
    ]
    return [m.colocar(o) for o in partes]
