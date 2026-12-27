from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, tubo

ADERECO = dict(slot="orelhas", nome="Argolas douradas", cores=["#ffd23f"], ponto="orelhaE", par=True)


def modelar(m):
    # O alto da argola entra no lóbulo. O aro vira um pouco para a frente.
    aro = [(-.030 + .128 * cos(a) + .028 * (1 - sin(a)),
            -.058 + .059 * cos(a), -.294 + .148 * sin(a)) for a in angulos(40)]
    return [m.colocar(tubo(m, "Argola", aro, [.025] * len(aro), fechado=True))]
