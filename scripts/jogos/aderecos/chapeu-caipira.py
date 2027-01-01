import random
import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import secoes, tubo

ADERECO = dict(slot="chapeu", ponto="topo", nome="Chapéu de palha desfiado", cores=["#ecc56b", "#d8343c", "#c08a35"], cabelo="aperta", minimo=1.08)
N = 48


def forma(m, sobe=0.0, k=1.0):
    """June's straw hat: a dented crown, a print's band, and a brim whose straw has come undone all round."""
    rnd = random.Random(6)

    def anel(z, r, onda=0.0, dobra=0.0):
        ps = []
        for i in range(N):
            a = 2 * pi * i / N
            c, s = cos(a), sin(a)
            zz = z + onda * (0.6 * cos(2 * a) + 0.4 * sin(3 * a + 1)) - dobra * max(0.0, 1 - abs(c) * 1.9) * (1 if s < 0.2 else 0.7)
            ps.append((r * c * k, r * s * 1.03 * k, zz * k + sobe))
        return ps

    corpo = secoes(m, "Palha", [
        anel(-0.46, 0.92), anel(-0.46, 1.12, 0.02), anel(-0.44, 1.52, 0.09), anel(-0.40, 1.54, 0.09), anel(-0.38, 1.14, 0.02), anel(-0.38, 1.02),
        anel(-0.12, 0.96), anel(0.14, 0.88, 0, 0.02), anel(0.27, 0.74, 0, 0.07), anel(0.32, 0.52, 0, 0.12), anel(0.31, 0.24, 0, 0.12), anel(0.30, 0.04, 0, 0.1),
    ])
    fita = secoes(m, "Chita", [anel(-0.40, 1.0), anel(-0.38, 1.055), anel(-0.17, 1.005), anel(-0.15, 0.95)], 1, fechado=True)
    # the loose ends of the straw
    fios = []
    for i in range(62):
        a = 2 * pi * (i + rnd.uniform(-0.35, 0.35)) / 62
        L = rnd.uniform(0.12, 0.32)
        b = a + rnd.uniform(-0.22, 0.22)
        z = -0.42 + 0.09 * (0.6 * cos(2 * a) + 0.4 * sin(3 * a + 1))
        w = 0.024
        p = lambda r, t, d, h: ((r * cos(t) - d * sin(t)) * k, (r * sin(t) + d * cos(t)) * 1.03 * k, (z + h) * k + sobe)
        q = rnd.uniform(-0.05, 0.05)
        fios.append(secoes(m, "Fiapo", [[p(1.46, a, -w, -0.012), p(1.46, a, w, -0.012), p(1.46, a, 0, 0.022)], [p(1.5 + L, b, -0.004, q), p(1.5 + L, b, 0.004, q), p(1.5 + L, b, 0, q + 0.006)]], 2, False))
    return [m.colocar(o) for o in (corpo, fita, *fios)]


def modelar(m):
    return forma(m, 0.0, 1.06)
