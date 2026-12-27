from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    slot="face", nome="Feições de mestre", ponto="rosto", cores=["#92a77b", "#bbc5ab"]
)


def modelar(m):
    partes = [oval(m, "Nariz", (0, -1.12, -0.99), (0.44, 0.43, 0.32))]
    for s in (-1, 1):
        partes.append(
            tubo(
                m,
                "Supercílio",
                [
                    (s * 0.36, -0.60, 0.30),
                    (s * 0.68, -0.65, 0.57),
                    (s * 1.14, -0.58, 0.60),
                    (s * 1.67, -0.22, 0.44),
                ],
                [0.06, 0.17, 0.155, 0.027],
                1,
            )
        )
    return [m.colocar(o) for o in partes]
