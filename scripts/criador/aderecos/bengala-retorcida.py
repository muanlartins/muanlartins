from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = {
    "slot": "mao",
    "nome": "Bengala retorcida",
    "ponto": "maoE",
    "cores": ["#766046", "#a58a5b"],
    "pegada": "punho",
}


def modelar(m):
    haste = tubo(
        m,
        "Raiz",
        [
            (-0.05, 0, -1.13),
            (-0.075, 0, -0.91),
            (0.01, 0.008, -0.52),
            (-0.03, 0, -0.22),
            (0, 0, 0.02),
            (0.055, 0, 0.12),
            (0.11, 0, 0.09),
        ],
        [0.032, 0.045, 0.04, 0.055, 0.059, 0.062, 0.041],
    )
    no = oval(m, "Nó", (-0.02, -0.018, -0.32), (0.045, 0.037, 0.09), 1)
    return [m.colocar(o) for o in [haste, no]]
