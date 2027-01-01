import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import secoes

ADERECO = dict(slot="mao", ponto="maoE", nome="Paleta", pegada="punho", cores=["#c98f55", "#e23b3b", "#ffd02e"])


def modelar(m):
    """A kidney of wood lying across the fist, the thumb's bite at its edge, dabs of paint round the far side."""
    n = 40

    def borda(z, k):
        ps = []
        for i in range(n):
            a = 2 * pi * i / n
            r = 0.44 * (1 + 0.1 * cos(2 * a)) - 0.17 * max(0.0, cos(a - pi)) ** 8
            ps.append((0.3 + r * k * cos(a), r * k * 1.12 * sin(a), z))
        return ps

    partes = [secoes(m, "Madeira", [borda(0.085, 0.97), borda(0.10, 1), borda(0.13, 1), borda(0.145, 0.97)])]
    for i in range(6):
        a = -1.25 + i * 0.5
        x, y = 0.3 + 0.32 * cos(a), 0.36 * sin(a)
        d = lambda z, r: [(x + r * cos(b), y + r * sin(b), z) for b in [2 * pi * e / 12 for e in range(12)]]
        partes.append(secoes(m, "Tinta", [d(0.14, 0.07), d(0.165, 0.062), d(0.185, 0.03)], 1 + i % 2))
    return [m.colocar(o) for o in partes]
