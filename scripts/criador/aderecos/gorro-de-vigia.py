from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="chapeu", nome="Gorro de vigia", ponto="topo", cabelo="aperta",
               cores=["#1b2731", "#394952"])


def modelar(m):
    # A barra acompanha a franja e a ponta se dobra sobre a nuca.
    perfil = [
        (-.615, 0, 1.12, 1.15, .145),
        (-.55, 0, 1.14, 1.16, .145),
        (-.49, 0, 1.116, 1.137, .135),
        (-.28, .025, 1.04, 1.045, .12),
        (-.06, .12, .92, .923, .105),
        (.14, .32, .736, .826, .07),
        (.22, .64, .545, .676, .015),
        (.185, .924, .44, .54, -.06),
        (.025, 1.15, .38, .437, -.072),
        (-.355, 1.35, .338, .325, -.078),
        (-.83, 1.51, .27, .225, -.1),
        (-1.17, 1.71, .218, .158, -.135),
        (-1.43, 1.94, .127, .10, -.12),
        (-1.54, 2.19, .015, .015, -.01),
    ]
    aneis = [[(r*cos(a), y+d*sin(a), z-k*sin(a)) for a in angulos(36)]
             for z,y,r,d,k in perfil]
    gorro = secoes(m, "Feltro", aneis)
    gorro.data.materials.append(m.material(1))
    for face in gorro.data.polygons:
        face.material_index = int(face.index < 72)
    return [m.colocar(gorro)]
