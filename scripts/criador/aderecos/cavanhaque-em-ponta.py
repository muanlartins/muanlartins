from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="face", ponto="maxilar", nome="Cavanhaque em ponta", cores=["#302328"])


def modelar(m):
    perfil = [(-.44,-.81,.012,.01),(-.31,-.827,.101,.057),(-.22,-.855,.167,.079),
              (-.136,-.868,.143,.072),(-.091,-.895,.083,.064)]
    barba = secoes(m, "Cavanhaque", [[(w*cos(a), y+d*sin(a), z) for a in angulos(12)]
                                       for z,y,w,d in perfil])
    return [m.colocar(barba)]
