from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = {
    "slot": "face",
    "nome": "Bambu com fita",
    "ponto": "rosto",
    "cores": ["#79a04c", "#cad48b", "#a54458"],
}


def modelar(m):
    partes = [
        tubo(
            m,
            "Bambu",
            [(-1.20, -0.46, -1.32), (1.20, -0.46, -1.32)],
            [0.31, 0.31],
            lados=24,
        )
    ]
    for s in (-1, 1):
        for x in (0.80, 1.19):
            partes.append(
                tubo(
                    m,
                    "Nó",
                    [(s * (x - 0.045), -0.46, -1.32), (s * (x + 0.045), -0.46, -1.32)],
                    [0.34, 0.34],
                    1,
                    lados=20,
                )
            )
        partes.append(
            tubo(
                m,
                "Cordão",
                [
                    (s * 1.12, -0.44, -1.32),
                    (s * 1.8, -0.10, -1.10),
                    (s * 2.8, 0.76, -0.75),
                ],
                [0.085, 0.10, 0.07],
                2,
            )
        )
    for o in partes:
        o.location.y -= 1.05
        o.location.z -= 0.91
    return [m.colocar(o) for o in partes]
