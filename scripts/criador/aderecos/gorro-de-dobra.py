from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="chapeu", nome="Gorro de dobra", ponto="topo",
               cabelo="aperta", cores=["#282635", "#383646"])


def modelar(m):
    perfil = [(-.79, .91, 0), (-.80, 1.064, 0), (-.763, 1.103, 0),
              (-.51, 1.063, 0), (-.478, 1.033, 0), (-.49, .998, 0),
              (-.29, .968, .035), (-.071, .855, .123), (.095, .69, .22),
              (.185, .47, .314), (.226, .29, .37), (.197, .07, .44)]
    aneis = []
    for i, (z, r, y) in enumerate(perfil):
        anel = []
        for a in angulos(64):
            raio = r * (1 + (.009*cos(32*a) if i in (2, 3) else .023*cos(7*a) if i > 6 else 0))
            anel.append((raio*cos(a), y+1.03*raio*sin(a), z-.152*r*sin(a)+.043*r*cos(a)))
        aneis.append(anel)
    gorro = secoes(m, "Malha", aneis)
    gorro.data.materials.append(m.material(1))
    for f in gorro.data.polygons:
        f.material_index = int(f.index // 64 in (1, 2, 3))
    return [m.colocar(gorro)]
