from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = {
    "slot": "costas",
    "nome": "Emblema do clã do leque",
    "ponto": "costas",
    "cores": ["#bd323c", "#e8e5db"],
}


def modelar(m):
    partes = [
        oval(m, "Leque", (0, 0.032, -0.025), (0.121, 0.023, 0.118)),
        oval(m, "Base clara", (0, 0.053, -0.092), (0.090, 0.012, 0.038), 1),
        tubo(m, "Cabo", [(0, 0.046, -0.11), (0, 0.05, -0.21)], [0.020, 0.019], 1),
    ]
    return [m.colocar(o) for o in partes]
