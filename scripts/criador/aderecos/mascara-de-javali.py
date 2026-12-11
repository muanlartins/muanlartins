from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from functools import partial
from _formas import oval as elipsoide, tubo

oval = partial(elipsoide, lados=12, faixas=5)

ADERECO = {
    "slot": "chapeu",
    "nome": "Máscara de javali",
    "ponto": "topo",
    "cores": ["#87929c", "#d69a9e", "#70cbe8"],
    "cabelo": "aperta",
}


def modelar(m):
    partes = [
        oval(m, "Pelagem", (0, 0, -0.93), (1.10, 1.12, 1.13), lados=28, faixas=10),
        oval(m, "Focinho", (0, -1.00, -1.24), (0.59, 0.49, 0.44)),
        oval(m, "Nariz", (0, -1.44, -1.17), (0.36, 0.13, 0.235), 1),
    ]
    for s in (-1, 1):
        partes.extend(
            [
                oval(m, "Narina", (s * 0.14, -1.568, -1.16), (0.051, 0.025, 0.075)),
                oval(m, "Órbita", (s * 0.60, -0.92, -0.84), (0.214, 0.104, 0.21)),
                oval(m, "Íris", (s * 0.60, -1.008, -0.84), (0.157, 0.047, 0.154), 2),
                oval(m, "Pupila", (s * 0.60, -1.062, -0.84), (0.051, 0.018, 0.087)),
                tubo(
                    m,
                    "Orelha",
                    [
                        (s * 0.67, -0.02, -0.36),
                        (s * 0.83, -0.03, -0.08),
                        (s * 1.02, 0.015, 0.36),
                    ],
                    [0.29, 0.24, 0.01],
                ),
                tubo(
                    m,
                    "Presa",
                    [
                        (s * 0.29, -1.30, -1.53),
                        (s * 0.40, -1.40, -1.48),
                        (s * 0.48, -1.42, -1.29),
                    ],
                    [0.115, 0.080, 0.009],
                    1,
                ),
                tubo(
                    m,
                    "Sobrancelha",
                    [
                        (s * 0.32, -1.01, -0.72),
                        (s * 0.58, -0.98, -0.59),
                        (s * 0.80, -0.76, -0.56),
                    ],
                    [0.058, 0.097, 0.038],
                ),
            ]
        )
        for i in range(4):
            partes.append(
                tubo(
                    m,
                    "Tufo",
                    [
                        (s * (0.89 - 0.03 * i), -0.12 + 0.18 * i, -1.10),
                        (s * (1.09 - 0.026 * i), -0.12 + 0.19 * i, -1.30 - 0.055 * i),
                        (s * (1.16 - 0.03 * i), -0.14 + 0.19 * i, -1.54 - 0.065 * i),
                    ],
                    [0.15, 0.12, 0.006],
                )
            )
    return [m.colocar(o) for o in partes]
