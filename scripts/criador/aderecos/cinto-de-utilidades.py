from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="cintura", ponto="cintura", nome="Cinto de utilidades",
               cores=["#c5842b","#ffc449","#ffda66"])


def modelar(m):
    partes = []
    faixa = [[(r*cos(a),.215+.735*r*sin(a),z) for a in angulos(36)]
             for r,z in [(.25,.018),(.39,.018),(.397,.168),(.26,.168)]]
    partes.append(secoes(m,"Correia",faixa))
    for i in range(-4,5):
        a = .425*i
        for z,w,h,d,c in [(.098,.064,.095,.041,1),(.14,.066,.036,.05,2)] if i else [(.09,.096,.079,.057,2)]:
            aneis = []
            for dz in (-h,h):
                aneis.append([((.398+v*d)*sin(a)+u*w*cos(a),.215-(.29+v*d)*cos(a)+u*w*sin(a),z+dz)
                              for u,v in [(-1,-1),(-1,1),(1,1),(1,-1)]])
            partes.append(secoes(m,"Bolso" if i else "Fivela",aneis,c,False))
    return [m.colocar(o) for o in partes]
