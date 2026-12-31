from math import cos, sin
from pathlib import Path
import sys

from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(slot="cintura", ponto="cintura", nome="Katana embainhada",
               cores=["#4b3029","#242334","#ba8f53"])


def modelar(m):
    partes = []
    for inclinacao, z in [(.025,.262), (-.107,.174)]:
        partes.append(secoes(m, "Correia", [
            [(.368*cos(a),.265+.367*sin(a),z+h+inclinacao*cos(a)) for a in angulos(36)]
            for h in (-.044,.044)]))
    partes.append(oval(m,"Fivela",(0,-.111,.259),(.094,.032,.061),2))
    espada = [tubo(m,"Bainha",[(0,0,-1.49),(.057,0,-.83),(.047,0,0)],[.032,.054,.058],1),
              oval(m,"Guarda",(.047,0,0),(.139,.098,.023),2),
              tubo(m,"Punho",[(.047,0,0),(.03,0,.478)],[.045,.043],1)]
    for z in (.05,.404,.47):
        espada.append(tubo(m,"Anel",[(.047-.036*z,0,z),(.047-.036*z,0,z+.021)],[.047,.047],2))
    for p in espada:
        p.data.transform(Matrix.Translation((.327,.12,.23)) @ Matrix.Rotation(1.06,4,"X"))
    return [m.colocar(p) for p in partes+espada]
