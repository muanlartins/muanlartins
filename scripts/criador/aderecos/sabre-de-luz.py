from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = {
    "slot": "mao",
    "nome": "Sabre de luz",
    "ponto": "maoE",
    "cores": ["#515762", "#9adfff", "#eafaff"],
    "pegada": "punho",
}


def modelar(m):
    haste = tubo(
        m,
        "Empunhadura",
        [(0, 0, -0.26), (0, 0, -0.22), (0, 0, 0.19), (0, 0, 0.22)],
        [0.052, 0.067, 0.064, 0.052],
        lados=20,
    )
    lamina = tubo(
        m,
        "Luz",
        [(0, 0, 0.20), (0, 0, 1.68), (0, 0, 1.70)],
        [0.046, 0.045, 0.01],
        1,
        lados=20,
    )
    partes = [haste, lamina]
    for z in (-0.18, -0.105, -0.03, 0.13):
        partes.append(
            tubo(m, "Aro", [(0, 0, z), (0, 0, z + 0.019)], [0.069, 0.069], 2, lados=16)
        )
    return [m.colocar(o) for o in partes]
