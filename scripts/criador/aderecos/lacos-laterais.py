from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(slot="chapeu", ponto="topo", nome="Laços laterais", cores=["#c18ec9", "#814b97"])


def modelar(m):
    partes = []
    for s in (-1, 1):
        for lado in (-1, 1):
            aneis = []
            for t, r in [(0,.04), (.52,.125), (1,.169), (1.06,.13)]:
                aneis.append([(s*(.99+.26*t+.123*cos(a)), .053+t*.08+.123*sin(a),
                               -.49+lado*.125*t+r*cos(a)) for a in angulos(12)])
            partes.append(secoes(m, "Fita", aneis))
        partes.append(oval(m, "Nó", (s*1.066, -.028, -.495), (.115,.13,.092), 1, 12, 6))
    return [m.colocar(p) for p in partes]
