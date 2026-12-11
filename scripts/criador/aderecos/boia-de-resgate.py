from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    nome="Boia de resgate",
    slot="cintura",
    ponto="cintura",
    cores=["#dc5339", "#f4dbc0", "#654d41"],
)


def modelar(m):
    partes = [
        oval(
            m, "Torpedo", (0.48, -0.04, -0.12), (0.104, 0.14, 0.34), lados=18, faixas=7
        )
    ]
    for z in [-0.24, 0.008]:
        partes.append(
            oval(m, "Faixa refletiva", (0.48, -0.04, z), (0.108, 0.143, 0.038), 1)
        )
    partes.append(
        tubo(
            m,
            "Tirante",
            [(0.17, 0.02, 0.04), (0.34, 0.035, 0.13), (0.48, -0.04, 0.21)],
            [0.019, 0.016, 0.018],
            2,
        )
    )
    return [m.colocar(o) for o in partes]
