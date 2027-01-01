import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import secoes

ADERECO = dict(slot="chapeu", ponto="topo", nome="Viseira de redação", cores=["#1fa36b", "#1b2340"], cabelo="contorna", minimo=1.06)
N = 40


def forma(m, sobe=0.0, k=1.0):
    """An old newsman's eyeshade: a leather band round the skull and the green celluloid over the brow, no crown."""

    def anel(z, r):
        ps = []
        for i in range(N):
            a = 2 * pi * i / N
            c, s = cos(a), sin(a)
            # higher on the brow than at the nape
            ps.append((r * c * k, r * s * 1.03 * k, (z - 0.13 * s) * k + sobe))
        return ps

    faixa = [anel(-0.60, 0.92), anel(-0.61, 1.03), anel(-0.50, 1.075), anel(-0.39, 1.05), anel(-0.38, 0.92)]
    # the shade: a leaf bent round the brow, thickest and longest in the middle; each ring a cut across it
    aba = []
    n = 26
    for i in range(n + 1):
        t = -1 + 2 * i / n
        a = -pi / 2 + t * 1.22
        longe = 0.06 + 0.62 * max(0.0, 1 - abs(t) ** 2.6) ** 0.75
        cai = 0.30 * longe + 0.1 * abs(t) ** 2 * longe
        z = -0.47 + 0.13
        anelzinho = []
        for r, dz in ((1.02, 0.03), (1.02 + longe * 0.5, 0.045 - cai * 0.35), (1.02 + longe, 0.02 - cai), (1.02 + longe, -0.02 - cai), (1.02 + longe * 0.5, -0.005 - cai * 0.35), (1.02, -0.03)):
            anelzinho.append((r * cos(a) * k, r * sin(a) * 1.03 * k, (z - 0.13 * (1 + sin(a)) + dz) * k + sobe))
        aba.append(anelzinho)
    return [m.colocar(o) for o in (secoes(m, "Faixa", faixa, 1), secoes(m, "Aba", aba))]


def modelar(m):
    return forma(m, 0.03, 1.07)
