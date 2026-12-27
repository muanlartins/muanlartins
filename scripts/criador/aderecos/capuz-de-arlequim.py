from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

from _capuzes import capuz

ADERECO = dict(slot="chapeu", ponto="topo", nome="Capuz de arlequim", cabelo="aperta",
               ocupa=["orelhas"], cores=["#1f2031","#d82a44","#fff7ef"])


def modelar(m):
    def recorte(x):
        return -.358 - .273*max(0,1-x/.39) - .88*min(1,max(0,(x-.63)*4.65))
    partes = [capuz(m, recorte, True)]
    for s in (-1,1):
        pontos = [(s*x,y,z) for x,y,z in [(.415,.026,-.41),(.55,.046,-.093),(.758,.036,.073),
                 (1.005,.013,.12),(1.266,-.004,.07),(1.459,-.06,-.102),(1.544,-.151,-.381),(1.531,-.232,-.6)]]
        partes.append(tubo(m,"Ponta",pontos,[.46,.426,.376,.302,.227,.153,.083,.034],int(s<0),16))
        partes.append(oval(m,"Pompom",pontos[-1],(.155,.166,.134),2,14,7))
    return [m.colocar(p) for p in partes]
