import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import secoes, tubo

ADERECO = dict(slot="chapeu", ponto="topo", nome="Boina de pintor", cores=["#c9303c", "#8d1f2b"], cabelo="aperta", minimo=1.06)
N = 36


def forma(m, sobe=0.0, k=1.0):
    """A band round the skull, the cloth spilling wide over it and falling to the character's left, its little stem."""

    def anel(z, r, dx=0.0, cai=0.0, onda=0.0):
        ps = []
        for i in range(N):
            a = 2 * pi * i / N
            c, s = cos(a), sin(a)
            q = r * (1 + onda * cos(a * 7 + 0.6))
            x, y = q * c + dx, q * s * 1.03
            # tilted: the left side hangs, the right one stands up, the front lifts off the brow
            zz = z - cai * max(0.0, c) ** 1.5 + 0.10 * cai * max(0.0, -c) - 0.05 * s
            ps.append((x * k, y * k, zz * k + sobe))
        return ps

    faixa = [anel(-0.55, 0.90), anel(-0.57, 1.02), anel(-0.40, 1.05), anel(-0.36, 1.0), anel(-0.40, 0.90)]
    copa = [
        anel(-0.42, 0.97),
        anel(-0.40, 1.14, 0.05, 0.10, 0.012),
        anel(-0.30, 1.36, 0.12, 0.26, 0.014),
        anel(-0.14, 1.46, 0.16, 0.34, 0.012),
        anel(0.02, 1.38, 0.16, 0.32, 0.006),
        anel(0.13, 1.12, 0.13, 0.22),
        anel(0.20, 0.74, 0.08, 0.11),
        anel(0.23, 0.34, 0.03, 0.03),
        anel(0.235, 0.05),
    ]
    talo = tubo(m, "Talinho", [(0, 0, 0.2 * k + sobe), (0.01, 0, 0.32 * k + sobe), (0.05, 0.01, 0.41 * k + sobe)], [0.05 * k, 0.042 * k, 0.035 * k], 0, 8)
    return [m.colocar(o) for o in (secoes(m, "Faixa", faixa, 1), secoes(m, "Boina", copa), talo)]


def modelar(m):
    return forma(m, 0.03, 1.07)
