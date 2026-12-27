"""Copa baixa com vinco circular e aba virada para cima."""
from math import sin, cos
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="chapeu", nome="Chapéu de aba curta", ponto="topo",
               cabelo="aperta", cores=["#24232a", "#393944"])


def modelar(m):
    # One continuous cross section, including the ribbon and raised lip.
    perfil = [(.82, -.44), (1.04, -.45), (1.18, -.42), (1.255, -.34),
              (1.262, -.28), (1.22, -.28), (1.16, -.36), (1.01, -.393),
              (1.008, -.365), (.983, -.176), (.963, -.17), (.932, .112),
              (.91, .168), (.85, .18), (.782, .12), (.72, .135), (.61, .16), (.11, .17)]
    copa = secoes(m, "Chapéu baixo", [
        [(r*cos(a), 1.025*r*sin(a), z + .061*r*sin(a)) for a in angulos(40)]
        for r, z in perfil])
    copa.data.materials.append(m.material(1))
    for f in copa.data.polygons:
        f.material_index = int(f.index // 40 in (7, 8, 9))
    return [m.colocar(copa)]
