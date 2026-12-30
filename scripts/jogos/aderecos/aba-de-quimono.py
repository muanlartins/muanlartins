import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import secoes

# The festival coat's skirt, under the sash: it opens a little at the front, one side over the other. The kit's haori is
# one with the body and ends at the crotch; this is what falls over the hips.
ADERECO = dict(slot="ombro", ponto="cintura", nome="Aba de quimono", cores=["#1c46d6", "#f4efe2"])
N = 44


def modelar(m):
    a0, a1 = -pi / 2 - 0.30, -pi / 2 + 2 * pi + 0.30

    def tira(niveis, cor, folga=0.0):
        aneis = []
        for i in range(N + 1):
            t = i / N
            a = a0 + (a1 - a0) * t
            fora = 0.022 * t + folga  # the last side goes over the first
            sobe = 0.05 * max(0, abs(t - 0.5) * 2 - 0.82) / 0.18  # the corners lift where it opens
            onda = 0.010 * sin(a * 9)
            p = lambda r, z, dr: ((r + dr + fora + onda * (0.1 - z)) * cos(a), 0.215 + (r + dr + fora + onda * (0.1 - z)) * 0.88 * sin(a), z + (sobe if z < -0.1 else 0))
            aneis.append([p(r, z, 0) for r, z in niveis] + [p(r, z, -0.022) for r, z in reversed(niveis)])
        return secoes(m, "Aba", aneis, cor)

    return [m.colocar(o) for o in (
        tira([(0.40, 0.08), (0.435, -0.06), (0.47, -0.20), (0.50, -0.315)], 0),
        tira([(0.499, -0.315), (0.512, -0.375)], 1, 0.004),
    )]
