from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(slot="oculos", ponto="topo", nome="Cânula nasal", cores=["#d2e6df", "#78a499"])


def modelar(m):
    partes = []
    for s in (-1,1):
        linha = [(0,-1.043,-1.316),(.19,-1.032,-1.307),(.46,-.944,-1.25),
                 (.69,-.75,-1.17),(.88,-.495,-1.076),(1.002,-.267,-.987),
                 (1.037,-.026,-.96),(1.07,.157,-1.09),(1,.167,-1.28),
                 (.688,-.12,-1.39),(.39,-.289,-1.537),(.04,-.385,-1.635)]
        partes.append(tubo(m,"Tubo",[(s*x,y,z) for x,y,z in linha],[.017]*len(linha),lados=7))
    partes.append(tubo(m,"Conector",[(-.138,-1.036,-1.316),(0,-1.054,-1.316),(.138,-1.036,-1.316)],
                       [.026,.036,.026],1))
    return [m.colocar(p) for p in partes]
