from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    nome="Focinho e orelhas de burro",
    slot="face",
    ponto="topo",
    cores=["#8f8984", "#c9bbac", "#4a4543"],
)


def modelar(m):
    partes = []
    partes.append(
        oval(m, "Focinho", (0, -0.95, -1.30), (0.48, 0.36, 0.29), 1, lados=20, faixas=8)
    )
    partes.append(oval(m, "Trufa", (0, -1.277, -1.23), (0.22, 0.105, 0.145), 2))
    for s in (-1, 1):
        partes.append(
            oval(m, "Bochecha", (s * 0.195, -1.13, -1.38), (0.236, 0.16, 0.13), 1)
        )

        partes.append(
            tubo(
                m,
                "Orelha comprida",
                [
                    (s * 0.56, 0.02, -0.39),
                    (s * 0.67, 0.04, -0.10),
                    (s * 0.76, 0.055, 0.36),
                    (s * 0.75, 0.09, 0.65),
                ],
                [0.14, 0.23, 0.16, 0.025],
            )
        )
        partes.append(
            tubo(
                m,
                "Interior da orelha",
                [
                    (s * 0.63, -0.14, -0.14),
                    (s * 0.70, -0.155, 0.10),
                    (s * 0.755, -0.06, 0.43),
                ],
                [0.07, 0.104, 0.018],
                1,
            )
        )
    return [m.colocar(o) for o in partes]
