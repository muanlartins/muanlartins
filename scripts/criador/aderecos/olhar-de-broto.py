from math import sqrt
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(nome="Olhar de broto sorridente", slot="oculos", ponto="topo",
               cores=["#38271f","#fff0d9","#815535"])


def modelar(m):
    partes = []
    for s in (-1,1):
        partes.append(oval(m,"Órbita de casca",(s*.485,-1.016,-1.03),(.272,.128,.294),2,16,6))
        partes.append(oval(m,"Olho de semente",(s*.485,-1.073,-1.033),(.232,.15,.251),0,20,8))
        partes.append(oval(m,"Reflexo",(s*.485-.054,-1.204,-.951),(.058,.021,.067),1,12,5))
        partes.append(oval(m,"Reflexo menor",(s*.485+.067,-1.204,-1.102),(.022,.012,.020),1,10,4))
    xs=[-.31,-.20,-.06,.08,.22,.31]
    pontos=[(x,-1.12*sqrt(1-(x/1.04)**2)-.014,-1.565+.079*(x/.31)**2) for x in xs]
    partes.append(tubo(m,"Sorriso",pontos,[.012,.029,.032,.031,.027,.011],0,8))
    return [m.colocar(p) for p in partes]
