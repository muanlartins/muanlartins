from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(nome="Capacete de Zenith", slot="chapeu", ponto="topo", cabelo="aperta",
               cores=["#9e72d2", "#b9e0ed", "#9bed44"])


def modelar(m):
    # Sweep the pointed crown back from the open brow. The rim dips around the ears.
    aneis = []
    for altura, raio in [(0, 1.08), (.10, 1.10), (.30, 1.08), (.53, .94), (.74, .68), (.90, .35), (1, .018)]:
        anel = []
        for a in angulos(48):
            frente = max(0, -sin(a))
            borda = -.85 + .48 * frente**2 + .38 * cos(a) * frente
            z = (1-altura) * borda + altura * .97
            anel.append((raio*cos(a) + .22*altura**3, .83*altura**2 + raio*1.06*sin(a), z))
        aneis.append(anel)
    partes = [secoes(m, "Capacete", aneis)]
    partes.append(tubo(m, "Vivo da abertura", aneis[0], [.036]*48, 1, lados=6, fechado=True))
    for s in (-1, 1):
        partes.append(oval(m, "Receptor", (s*1.06, .04, -.77), (.086, .245, .28), 1))
    partes.append(oval(m, "Engaste", (0, -1.12, -.23), (.153,.081,.21), 1))
    partes.append(oval(m, "Cristal", (0, -1.186, -.22), (.105,.047,.155), 2))
    return [m.colocar(p) for p in partes]
