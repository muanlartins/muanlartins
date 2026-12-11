from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(
    nome="Asas de penas", slot="costas", ponto="costas", cores=["#f3edde", "#b8ab99"]
)


def modelar(m):
    partes = []
    for s in (-1, 1):
        for i in range(5):
            x = s * (0.12 + i * 0.072)
            partes.append(
                tubo(
                    m,
                    "Pena",
                    [
                        (s * 0.08, 0, 0.21),
                        (x, 0.045, 0.19 - i * 0.045),
                        (x + s * (0.11 + i * 0.027), 0.11, -0.26 + i * 0.06),
                    ],
                    [0.08, 0.105, 0.007],
                    int(i == 0),
                    lados=10,
                )
            )
    return [m.colocar(o) for o in partes]
