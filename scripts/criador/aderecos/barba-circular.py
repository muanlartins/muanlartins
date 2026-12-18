from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, oval

ADERECO = dict(slot="face", ponto="maxilar", nome="Barba circular", cores=["#51362c", "#63483b"])


def modelar(m):
    partes = [oval(m, "Queixo", (0, -.815, -.176), (.298, .105, .126), 0, 18, 7),
              oval(m, "Mosca", (0, -.942, -.113), (.068, .047, .071), 1, 12, 5)]
    for s in (-1, 1):
        pontos = [(.005, -1.027, .119), (.098, -1.012, .13), (.218, -.977, .116),
                  (.318, -.921, .063), (.342, -.886, -.014), (.313, -.848, -.108),
                  (.22, -.817, -.18), (.08, -.804, -.203)]
        partes.append(tubo(m, "Bigode e costeleta", [(s*x, y, z) for x, y, z in pontos],
                           [.037, .056, .057, .046, .048, .066, .088, .085]))
    return [m.colocar(p) for p in partes]
