from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    nome="Bastão do tempo",
    slot="mao",
    ponto="maoE",
    cores=["#549bb7", "#c9e2df", "#385d80"],
    pegada="punho",
)


def modelar(m):
    partes = []
    partes.append(
        tubo(
            m,
            "Cabo segmentado",
            [(0, 0, -0.49), (0, 0, -0.47), (0, 0, 0.54), (0, 0, 0.57)],
            [0.025, 0.036, 0.034, 0.022],
        )
    )
    for z in [-0.4, -0.14, 0.17, 0.49]:
        partes.append(oval(m, "Aro", (0, 0, z), (0.041, 0.041, 0.023), 1))
    partes.append(oval(m, "Cristal", (0, 0, 0.59), (0.054, 0.054, 0.066), 2))
    for parte in partes:
        for vertice in parte.data.vertices:
            vertice.co.z *= 1.78
    return [m.colocar(o) for o in partes]
