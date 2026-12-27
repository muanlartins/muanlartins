from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval

ADERECO = dict(slot="peito", ponto="peito", nome="Broche de patinha",
               cores=["#147b80","#fff8e9","#f8b147"])


def modelar(m):
    itens=[]
    def disco(x,y,z,a,b,cor):
        itens.append(oval(m,"Broche",(x-.223,y+.017-.35*x,z-.035),(a,.012,b),cor,18,5))
    disco(0,.026,0,.078,.078,2)
    disco(0,.015,0,.067,.067,0)
    disco(0,.005,-.016,.032,.022,1)
    for s in (-1,1):
        disco(s*.015,.004,.029,.011,.015,1)
        disco(s*.04,.004,.012,.010,.013,1)
    return [m.colocar(o) for o in itens]
