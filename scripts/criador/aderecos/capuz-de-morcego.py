from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

from _capuzes import capuz

ADERECO = dict(slot="chapeu", ponto="topo", nome="Capuz de morcego", cabelo="aperta",
               ocupa=["oculos","orelhas"], cores=["#1a1e30","#f4ffff","#38425c"])


def modelar(m):
    def recorte(x):
        return -1.186 - .124*max(0,1-x/.218) - .35*min(1,max(0,(x-.483)*6))
    partes = [capuz(m, recorte)]
    for s in (-1,1):
        aneis = [[(s*x+rx*cos(a),y+ry*sin(a),z) for a in angulos(12)]
                 for x,y,z,rx,ry in [(.761,0,-.67,.304,.35),(.829,.022,-.212,.221,.275),
                                     (.951,.09,.245,.102,.165),(1.024,.174,.71,.014,.018)]]
        partes.append(secoes(m,"Orelha",aneis,suave=False))
        # The lenses wrap the cheek. Their inner point sits lower than the outer point.
        pontos = [(.134,-1.135,-1.022),(.35,-1.118,-.952),(.593,-.995,-.85),(.803,-.833,-.804),
                  (.667,-.936,-.986),(.467,-1.056,-1.077),(.303,-1.12,-1.082)]
        partes.append(secoes(m,"Lente", [[(s*x,y+d,z) for x,y,z in pontos] for d in (.074,-.094)],1,False))
        partes.append(tubo(m,"Arco",[(s*x,y-.103,z+.055) for x,y,z in pontos[:4]],
                           [.022,.051,.048,.006],2,6))
    partes.append(secoes(m,"Ponte", [[(x*w,y,z) for x,y in [(-1,-.976),(1,-.976),(0,bico)]]
                    for w,z,bico in [(.012,-1.33,-1.274),(.157,-1.17,-1.31),(.066,-.934,-1.154)]],0,False))
    return [m.colocar(p) for p in partes]
