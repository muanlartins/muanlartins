from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    nome="Orelhas de ogro", slot="orelhas", ponto="topo", cores=["#a5b565", "#778b49"]
)


def modelar(m):
    partes = []
    for s in (-1, 1):
        partes.append(
            tubo(
                m,
                "Orelha tubular",
                [
                    (s * 0.74, 0.04, -0.64),
                    (s * 0.95, 0.05, -0.49),
                    (s * 1.12, 0.065, -0.36),
                    (s * 1.22, 0.063, -0.30),
                ],
                [0.16, 0.098, 0.11, 0.184],
            )
        )
        partes.append(
            oval(
                m,
                "Interior",
                (s * 1.22, -0.012, -0.27),
                (0.115, 0.047, 0.105),
                1,
                lados=14,
                faixas=6,
            )
        )
    return [m.colocar(o) for o in partes]
