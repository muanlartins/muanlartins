from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(
    nome="Orelhas de raposa", slot="orelhas", ponto="topo", cores=["#39303a", "#c69091"]
)


def modelar(m):
    partes = []
    for s in (-1, 1):
        partes.append(
            tubo(
                m,
                "Orelha",
                [
                    (s * 0.52, 0.02, -0.33),
                    (s * 0.65, 0.03, -0.03),
                    (s * 0.80, 0.06, 0.34),
                ],
                [0.29, 0.23, 0.014],
            )
        )
        partes.append(
            tubo(
                m,
                "Interior",
                [
                    (s * 0.58, -0.17, -0.16),
                    (s * 0.68, -0.14, 0.018),
                    (s * 0.77, -0.012, 0.22),
                ],
                [0.107, 0.087, 0.012],
                1,
            )
        )
    return [m.colocar(o) for o in partes]
