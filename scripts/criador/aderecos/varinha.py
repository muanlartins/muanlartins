from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(
    slot="mao", nome="Varinha entalhada", cores=["#58362b", "#977453"], ponto="maoE", pegada="punho"
)


def modelar(m):
    haste = tubo(
        m,
        "Madeira",
        [
            (0, 0, -0.22),
            (0.007, 0, -0.15),
            (0, 0, 0.11),
            (0.012, 0.009, 0.21),
            (0.018, 0.015, 0.49),
            (0.043, 0.020, 0.89),
        ],
        [0.038, 0.052, 0.040, 0.034, 0.024, 0.006],
    )
    anel = tubo(m, "Virola", [(0, 0, 0.088), (0, 0, 0.110), (0, 0, 0.135)], [0.045, 0.052, 0.041], 1)
    return [m.colocar(o) for o in (haste, anel)]
