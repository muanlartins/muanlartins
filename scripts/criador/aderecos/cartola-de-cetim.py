from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="chapeu", ponto="topo", nome="Cartola de cetim", cabelo="aperta",
               cores=["#1c1b2b", "#843779"])


def modelar(m):
    perfil = [(.75,-.455), (1.26,-.46), (1.32,-.43), (1.32,-.38), (1.29,-.37),
              (.99,-.39), (1,-.35), (.966,-.15), (.943,-.13), (.935,.011),
              (.975,.27), (1.009,.39), (.989,.432), (.886,.439), (.05,.442)]
    cartola = secoes(m,"Copa e aba", [[(r*cos(a),1.035*r*sin(a),z+.069*r*sin(a)+.044*(r*cos(a))**2)
                                      for a in angulos(40)] for r,z in perfil])
    cartola.data.materials.append(m.material(1))
    for f in cartola.data.polygons:
        f.material_index = int(5 <= f.index//40 <= 7)
    return [m.colocar(cartola)]
