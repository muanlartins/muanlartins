from math import cos, sin
from pathlib import Path
import sys

from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(slot="costas", ponto="costas", nome="Montante de ferro",
               cores=["#272534", "#605d6c", "#984339"])


def modelar(m):
    # The sword hangs from the back, leaving both hands free in gestures and dances.
    partes = [tubo(m, "Punho", [(0,0,0), (0,0,.65)], [.05,.05]),
              oval(m,"Pomo",(0,0,.67),(.079,.066,.083),1),
              oval(m,"Guarda",(0,0,.015),(.332,.082,.064),1)]
    for i in range(6):
        z = .12 + i*.084
        partes.append(tubo(m,"Couro",[(0,0,z),(0,0,z+.055)],[.053,.053],2,10))
    aneis = []
    for z, w in [(-1.84,.012),(-1.57,.226),(-.27,.226),(-.14,.17),(-.05,.20),(0,.18)]:
        aneis.append([(w*x,y,z) for x,y in [(-1,0),(-.82,-.033),(0,-.049),(.82,-.033),
                                            (1,0),(.82,.033),(0,.049),(-.82,.033)]])
    aco = secoes(m,"Aço",aneis,suave=False)
    aco.data.materials.append(m.material(1))
    for face in aco.data.polygons:
        face.material_index = int(face.index%8 in (0,3,4,7))
    partes.append(aco)
    for p in partes:
        p.data.transform(Matrix.Translation((-.45,.255,.17)) @ Matrix.Rotation(-.73,4,"Y"))
    # The padded mount reaches the back even without a cloak.
    partes.append(oval(m, "Apoio", (-.08,.095,-.22), (.17,.195,.22), 0))
    for z in (-.29,-.77):
        tira = secoes(m, "Passador", [[(.248*cos(a),.071*sin(a),h) for a in angulos(24)]
                                     for h in (z,z+.08)], 2)
        tira.data.transform(Matrix.Translation((-.45,.255,.17)) @ Matrix.Rotation(-.73,4,"Y"))
        partes.append(tira)
    return [m.colocar(p) for p in partes]
