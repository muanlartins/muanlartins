import sys
from math import cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import secoes, tubo

ADERECO = dict(slot="chapeu", ponto="topo", nome="Chapéu de vaqueiro", cores=["#8a5a34", "#3b2416", "#ffc94d"], cabelo="aperta", minimo=1.1)
N = 40


def forma(m, sobe=0.0, k=1.0):
    def anel(z, rx, ry, vinco=0.0, enrola=0.0, bico=0.0):
        """One outline: `enrola` lifts the sides (the rolled brim), `bico` drops the front and back, `vinco` the crease."""
        ps = []
        for i in range(N):
            a = 2 * pi * i / N
            c, s = cos(a), sin(a)
            zz = z + enrola * abs(c) ** 2.2 - bico * abs(s) ** 3
            x = rx * c * (1 - 0.10 * enrola * abs(c) ** 6)
            y = ry * s * (1.06 if s < 0 else 1)
            ps.append((x * k, y * k, (zz - vinco * (1 - abs(c)) ** 0.8) * k + sobe))
        return ps

    copa = [
        anel(-0.50, 0.93, 0.99),
        # the brim, under then over: rolled up at the sides, dipping before the face and behind
        anel(-0.48, 1.32, 1.34, enrola=0.16, bico=0.05),
        anel(-0.42, 1.66, 1.60, enrola=0.50, bico=0.12),
        anel(-0.36, 1.71, 1.64, enrola=0.58, bico=0.12),
        anel(-0.34, 1.62, 1.57, enrola=0.50, bico=0.11),
        anel(-0.40, 1.28, 1.30, enrola=0.16, bico=0.04),
        anel(-0.40, 0.98, 1.03),
        # the crown: straight up, pinched at the front, creased down the middle
        anel(-0.10, 0.93, 0.98),
        anel(0.22, 0.86, 0.92),
        anel(0.46, 0.76, 0.84),
        anel(0.58, 0.64, 0.72, vinco=0.02),
        anel(0.60, 0.44, 0.56, vinco=0.06),
        anel(0.52, 0.22, 0.46, vinco=0.06),
        anel(0.44, 0.05, 0.40),
    ]
    partes = [secoes(m, "Feltro", copa)]
    fita = lambda r, z: [(r * 0.99 * cos(2 * pi * i / 32) * k, r * 1.045 * sin(2 * pi * i / 32) * (1.03 if i > 16 else 1) * k, z * k + sobe) for i in range(32)]
    partes.append(secoes(m, "Fita", [fita(0.98, -0.40), fita(1.03, -0.38), fita(1.01, -0.18), fita(0.93, -0.16)], 1, fechado=True))
    # the sheriff's star of the band, standing on its front
    pts = []
    for r, y in ((1, -1.09), (1, -1.16)):
        pts.append([((0.17 if i % 2 == 0 else 0.075) * sin(pi * i / 5) * k, y * k, (-0.27 + (0.17 if i % 2 == 0 else 0.075) * cos(pi * i / 5)) * k + sobe) for i in range(10)])
    partes.append(secoes(m, "Estrela", [pts[0], pts[1]], 2, False))
    return [m.colocar(o) for o in partes]


def modelar(m):
    return forma(m, 0.02, 1.1)
