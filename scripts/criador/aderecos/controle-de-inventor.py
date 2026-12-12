from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(
    nome="Controle de inventor",
    slot="mao",
    ponto="maoE",
    cores=["#535967", "#92d45f", "#c96445"],
    pegada="punho",
)


def modelar(m):
    partes = [
        secoes(
            m,
            "Controle",
            [
                [(w * cos(a), d * sin(a), z) for a in angulos(12)]
                for z, w, d in [
                    (-0.16, 0.10, 0.066),
                    (-0.11, 0.151, 0.085),
                    (0.22, 0.145, 0.084),
                    (0.255, 0.105, 0.062),
                ]
            ],
        ),
        tubo(m, "Antena", [(0.075, 0, 0.22), (0.095, 0, 0.43)], [0.019, 0.013], 0),
        oval(m, "Botão", (0, -0.081, 0.11), (0.085, 0.032, 0.084), 2),
        oval(m, "Luz", (-0.065, -0.078, -0.048), (0.025, 0.015, 0.026), 1, 12, 5),
    ]
    return [m.colocar(o) for o in partes]
