from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="costas", nome="Leque de plumas", cores=["#365949","#504234"], ponto="costas")


def modelar(m):
    partes = []
    for i in range(-2,3):
        h = .65 - .09*abs(i)
        aneis = []
        for t,r in [(0,.025),(.27,.09),(.55,.105),(.8,.07),(1,.007)]:
            x, y, z = i*.03+i*.22*t, .035+.78*t, -.73+h*(1-(2*t-1)**2)+.23*t
            aneis.append([(x+r*cos(a),y,z+r*.50*sin(a)) for a in angulos(12)])
        partes.append(m.colocar(secoes(m,"Pluma",aneis,abs(i)%2)))
    return partes
