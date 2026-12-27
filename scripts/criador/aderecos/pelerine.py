from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(slot="pescoco", nome="Pelerine com broche", cores=["#f4e6d1","#e2b353"], ponto="pescoco")


def modelar(m):
    aneis=[]
    for r,z in [(1.58, -.51), (1.58, -.46), (1.44, -.18), (1.10, .02), (.64, .07)]:
        aneis.append([(r*cos(a),r*sin(a)*(.96 if sin(a) < 0 else .78),
                       z-.15*max(0,-sin(a))) for a in angulos(40)])
    capa=secoes(m,"Pelerine",aneis)
    broche=oval(m,"Fecho",(0, -1.44, -.52),(.085,.055,.11),1)
    return [m.colocar(capa),m.colocar(broche)]
