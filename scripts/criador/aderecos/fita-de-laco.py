from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = {
    "slot": "chapeu",
    "nome": "Laço de fita",
    "ponto": "topo",
    "cores": ["#ef99ab", "#c76f86"],
}


def modelar(m):
    partes = [oval(m, "Nó", (0.70, -0.58, -0.24), (0.12, 0.09, 0.105), 1)]
    for s in (-1, 1):
        partes.append(
            tubo(
                m,
                "Fita",
                [
                    (0.70, -0.59, -0.23),
                    (0.70 + s * 0.16, -0.59, -0.15),
                    (0.70 + s * 0.27, -0.53, -0.07),
                ],
                [0.046, 0.111, 0.07],
            )
        )
    return [m.colocar(o) for o in partes]
