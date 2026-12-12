from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="chapeu", ponto="topo", nome="Diadema de Hyrule", cores=["#dfb34b", "#ba3054"])


def modelar(m):
    aro = [(1.04*cos(a), 1.045*sin(a), -.42+.13*sin(a)) for a in angulos(40)]
    partes = [tubo(m,"Aro",aro,[.045]*len(aro),guia=(0,0,1),fechado=True)]
    for lado in (-1,1):
        linha = [(lado*x, -1.16+.56*x*x,z) for x,z in
                 [(0,-.73),(.22,-.52),(.42,-.61),(.65,-.44),(.85,-.44)]]
        partes.append(tubo(m,"Filigrana",linha,[.04,.045,.037,.033,.023]))
    for nome,rx,rz,y,cor in [("Engaste",.138,.18,-1.19,0),("Rubi",.089,.127,-1.23,1)]:
        aneis=[[(0,d,-.69+h),(w,d,-.69),(0,d,-.69-h),(-w,d,-.69)]
               for d,w,h in [(y+.045,rx*.8,rz*.8),(y,rx,rz),(y-.026,rx*.55,rz*.62)]]
        partes.append(secoes(m,nome,aneis,cor,suave=False))
    return [m.colocar(p) for p in partes]
