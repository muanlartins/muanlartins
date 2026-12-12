from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from _bones_da_vila import copa

ADERECO = dict(nome="Chapéu de pescador amassado", slot="chapeu", ponto="topo", cabelo="aperta",
               cores=["#a5bad0", "#819bb4"])


def modelar(m):
    from math import atan2, cos, sin
    ob = copa(m,[(-.57,1.24),(-.53,1.25),(-.30,1.06),(-.23,1.02),(.12,.94),(.27,.77),(.25,.55)])
    ob.data.materials.append(m.material(1))
    for f in ob.data.polygons:
        if 64 <= f.index < 96: f.material_index = 1
    for v in ob.data.vertices:
        x,y,z = v.co
        a = atan2(y,x)
        v.co.z += .10*x + (.055*sin(3*a)+.04*cos(2*a))*(1 if z < -.29 else .45)
        v.co.x -= .085*max(0,z+.24)
    return [m.colocar(ob)]
