from math import cos, sin, sqrt
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(slot="mao", ponto="maoE", pegada="aberta", nome="Ocarina do Tempo",
               cores=["#315dbe", "#162853", "#e5b952"])


def modelar(m):
    # The transverse vessel rests across the palm. The mouthpiece emerges on its upper edge.
    perfil = [(-.31, .018), (-.28, .071), (-.20, .128), (-.07, .151),
              (.06, .144), (.16, .113), (.245, .068), (.31, .013)]
    corpo = secoes(m, "Cerâmica", [[(x, r*.83*cos(a)-.045, .069+r*sin(a)+.16*x)
                                    for a in angulos(24)] for x, r in perfil])
    partes = [corpo]
    bocal = [(-.09,-.044,.167), (-.114,-.041,.211), (-.154,-.04,.298), (-.177,-.04,.328)]
    partes.append(tubo(m, "Bocal", bocal, [.080,.056,.043,.034]))
    partes.append(tubo(m, "Anel dourado", bocal[1:3], [.058,.047], 2))
    for x, r in perfil[2:6]:
        for lado in (-1, 1):
            z = .069+.16*x+lado*.045
            y = -.045-.83*sqrt(r*r-.045**2)
            partes.append(oval(m, "Orifício", (x+.016*lado,y,z), (.025,.012,.021), 1, 14))
    return [m.colocar(p) for p in partes]
