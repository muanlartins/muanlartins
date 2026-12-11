from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(slot="chapeu", nome="Bandana", cores=["#e03131"], ponto="topo", cabelo="aperta")


def modelar(m):
    # A bainha inclina da testa até a nuca. As duas pontas nascem dentro do nó.
    perfil = [(-.73, 1.036), (-.704, 1.067), (-.665, 1.072), (-.635, 1.043), (-.610, 1.063),
              (-.52, 1.040), (-.40, 1.018), (-.27, .955), (-.15, .840),
              (-.045, .652), (.022, .46), (.055, .255), (.065, .060)]
    aneis = []
    for z, r in perfil:
        anel = []
        for a in angulos(48):
            nuca = (1 + sin(a)) / 2
            # A dobra transversal se afunila em direção ao nó.
            vinco = max(0, 1 - abs(z + .62) / .16) * .043 * cos(a + .45)
            anel.append((.979 * r * cos(a), r * sin(a),
                         z + vinco - .12 * nuca * max(0, -z) + .020 * cos(a) * max(0, -z)))
        aneis.append(anel)
    partes = [secoes(m, "Lenço e bainha", aneis)]
    no = (.32, .99, -.72)
    partes.append(oval(m, "Nó", no, (.17, .13, .12)))
    fitas = [[(.33, 1., -.73, .06), (.38, 1.10, -.82, .11), (.54, 1.16, -.98, .12),
              (.68, 1.17, -1.15, .08), (.73, 1.17, -1.24, .012)],
             [(.33, 1., -.73, .06), (.26, 1.12, -.84, .10), (.17, 1.19, -1.02, .115),
              (.14, 1.22, -1.20, .08), (.07, 1.23, -1.34, .012)]]
    for fita in fitas:
        aneis = [[(x + w * cos(a), y + .035 * sin(a) + (y - 1) * 1.6 * w * cos(a), z + .25 * w * cos(a))
                  for a in angulos(8)] for x, y, z, w in reversed(fita)]
        partes.append(secoes(m, "Ponta de pano", aneis))
    return [m.colocar(p) for p in partes]
