from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="chapeu", ponto="topo", nome="Testeira de pontas", cores=["#201e2a", "#deab4c"])


def modelar(m):
    faixa = secoes(m, "Testeira", [
        [(r*cos(a), r*sin(a), z+.07*sin(a)+.07*abs(cos(a))) for a in angulos(48)]
        for z, r in [(-.72,1.06),(-.69,1.105),(-.42,1.12),(-.39,1.055)]])
    partes = [faixa]
    for s in (-1, 1):
        partes.append(tubo(m, "Aba", [(s*.9,.37,-.57),(s*1.14,.47,-.50),(s*1.34,.58,-.34)],
                           [.16,.116,.008], lados=7))
    for t in (-1, 0, 1):
        partes.append(tubo(m, "Ponta de ouro", [(.56,-.975,-.685),(.57+t*.071,-.986+t*.038,-.64),
                                                (.56+t*.125,-.946+t*.066,-.505-.046*abs(t))],
                           [.036,.051,.004], 1, 7))
    return [m.colocar(p) for p in partes]
