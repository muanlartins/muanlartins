from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(slot="pescoco", ponto="pescoco", nome="Gola de pontas",
               cores=["#fff6e7","#ffffff"])


def modelar(m):
    partes = []
    aneis = []
    for r,z in [(.21,.025),(.34,.036),(.712,-.106),(.716,-.15),(.32,-.062)]:
        aneis.append([(r*cos(a),1.33*r*sin(a),z+.046*sin(a)) for a in angulos(24)])
    partes.append(secoes(m,"Gola",aneis))
    for i in range(7):
        a = -pi/2 + 2*pi*i/7
        p = (1.02*cos(a),1.2*sin(a),-.39 + .31*sin(a))
        partes.append(secoes(m,"Ponta",[[(r*cos(a+da),1.10*r*sin(a+da),z+d+.302*sin(a))
                     for da,r,z in [(-.5,.73,.035),(.5,.73,.035),(0,1.10,-.39)]] for d in (0,-.042)]))
        partes.append(oval(m,"Pompom",p,(.117,.117,.117),1,9,5))
    return [m.colocar(p) for p in partes]
