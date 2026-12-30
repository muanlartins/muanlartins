import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import secoes

# The jan-ken-pon's headband: a cloth band over the hair, tied behind with two loose ends, a round mark on the brow.
ADERECO = dict(slot="chapeu", ponto="topo", nome="Hachimaki", cores=["#f4efe2", "#d8362e"], cabelo="aperta", minimo=1.08)
N = 40


def modelar(m):
    def anel(r, z):
        return [(r * 0.99 * cos(2 * pi * i / N), r * 1.04 * sin(2 * pi * i / N), z - 0.07 * sin(2 * pi * i / N)) for i in range(N)]

    partes = [secoes(m, "Pano", [anel(1.12, -0.66), anel(1.18, -0.65), anel(1.19, -0.55), anel(1.16, -0.44), anel(1.1, -0.43)], 0, fechado=True)]
    # the mark
    disco = lambda y, r: [(r * cos(2 * pi * i / 20), y, -0.47 + r * sin(2 * pi * i / 20)) for i in range(20)]
    partes.append(secoes(m, "Marca", [disco(-1.2, 0.1), disco(-1.262, 0.095)], 1, False))
    # the knot and its ends
    no = lambda x, k: [(x, 1.21 + 0.1 * k * cos(2 * pi * i / 12), -0.62 + 0.12 * k * sin(2 * pi * i / 12)) for i in range(12)]
    partes.append(secoes(m, "No", [no(-0.12, 0.6), no(-0.07, 1), no(0.07, 1), no(0.12, 0.6)], 0, False))
    for s in (-1, 1):
        fita = []
        for q in range(6):
            t = q / 5
            x, y, z = s * (0.05 + 0.42 * t), 1.24 + 0.16 * sin(t * 2.6), -0.64 - 0.72 * t
            w = 0.075 + 0.035 * t
            fita.append([(x - w, y, z + 0.03 * s), (x + w, y, z - 0.03 * s), (x + w, y + 0.03, z - 0.03 * s), (x - w, y + 0.03, z + 0.03 * s)])
        partes.append(secoes(m, "Ponta", fita, 0, False))
    return [m.colocar(o) for o in partes]
