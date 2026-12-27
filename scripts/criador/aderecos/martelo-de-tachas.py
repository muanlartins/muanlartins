from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    nome="Martelo de tachas",
    slot="mao",
    ponto="maoE",
    cores=["#a37553", "#606674", "#c3bdb3"],
    pegada="punho",
)


def modelar(m):
    partes = []
    partes.append(tubo(m, "Cabo", [(0, 0, -0.16), (0, 0, 0.26)], [0.04, 0.029]))
    partes.append(
        tubo(
            m,
            "Cabeça",
            [(-0.14, 0, 0.26), (-0.10, 0, 0.26), (0.08, 0, 0.26), (0.17, 0, 0.235)],
            [0.063, 0.055, 0.045, 0.018],
            1,
        )
    )
    partes.append(oval(m, "Face plana", (-0.146, 0, 0.26), (0.018, 0.069, 0.066), 2))
    return [m.colocar(o) for o in partes]
