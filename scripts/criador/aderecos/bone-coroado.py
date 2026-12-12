from pathlib import Path
import sys
from math import cos, sin

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes, angulos, tubo

ADERECO = dict(nome="Boné coroado",slot="chapeu",ponto="topo",cores=["#be3d2b","#f8bc49","#f5deab"])


def modelar(m):
    # Forward tilt on the visor, small raised front emblem and hollow five-point crown.
    def elipse(z,x,y,cy=0):
        def canto(v):
            return (1 if v >= 0 else -1)*abs(v)**.72
        return [(x*canto(cos(a)),cy+y*canto(sin(a)),z+.05*cos(a)) for a in angulos(24)]
    partes=[secoes(m,"Copa", [elipse(-.53,1.30,1.31),elipse(-.36,1.30,1.31),
                 elipse(.03,1.21,1.23),elipse(.24,.89,.87),elipse(.36,.49,.50),elipse(.38,.14,.18)]),
            secoes(m,"Aba",[elipse(-.51,1.15,.69,-1.01),elipse(-.43,1.20,.76,-1.00),elipse(-.38,1.13,.73,-1.00)])]
    aros=[]
    for r,z,dente in [(.42,.22,0),(.46,.42,0),(.53,.50,.32),(.47,.495,.32),(.38,.29,0)]:
        aros.append([(r*cos(a)-.13,r*sin(a)+.05,z+(i%2)*dente) for i,a in enumerate(angulos(10))])
    partes.append(secoes(m,"Coroa dourada",aros,1,suave=False))
    partes.append(tubo(m,"Emblema bordado",[(-.15,-1.30,-.27),(-.04,-1.26,-.10),(.096,-1.26,-.06),(.026,-1.29,-.20),(.16,-1.30,-.20)],
                       [.018,.032,.027,.033,.013],2,7))
    return [m.colocar(p) for p in partes]
