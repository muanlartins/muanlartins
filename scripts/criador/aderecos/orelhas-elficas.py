from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="orelhas", nome="Orelhas élficas com argolas", cores=["#f6c9a4", "#dd9e80", "#e4b749"],
               ponto="orelhaE", par=True)


def modelar(m):
    # The root cups the existing helix; the point grows out and slightly back.
    perfil = [(-.19, .06, -.05, .025, .05), (-.09, .02, -.06, .115, .17),
              (.01, -.005, -.045, .12, .18), (.11, .02, .005, .095, .145),
              (.25, .085, .09, .061, .095), (.44, .19, .20, .008, .011)]
    aneis = [[(x, y + ry*cos(a), z + rz*sin(a)) for a in angulos(20)]
             for x, y, z, ry, rz in perfil]
    partes = [secoes(m, "Pavilhão", aneis)]
    dobra = [(-.055,-.095,-.085),(.02,-.120,-.008),(.135,-.064,.057),(.30,.076,.135)]
    partes.append(tubo(m, "Dobra interna", dobra, [.017,.029,.023,.006], 1, guia=(0,0,1)))
    arco = [(.008+.10*cos(a), -.053+.028*cos(a), -.235+.123*sin(a)) for a in angulos(28)]
    partes.append(tubo(m, "Argola", arco, [.018]*len(arco), 2, fechado=True))
    return [m.colocar(p) for p in partes]
