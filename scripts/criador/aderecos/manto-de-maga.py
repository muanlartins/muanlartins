"""Manto aberto à frente, com debrum e gola alta, no encaixe do pescoço."""
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes


ADERECO = dict(slot="pescoco", nome="Manto de maga", cores=["#f3efec", "#d3b46b", "#a23735"],
               ponto="pescoco")


def modelar(m):
    # Da gola à bainha. O corte abre à frente e o tecido repousa sobre os ombros.
    perfil = [
        (.72, .78, -.12, .12),
        (1.30, 1.02, -.27, .15),
        (1.84, 1.17, -.62, .18),
        (2.02, 1.32, -1.15, .20),
        (2.11, 1.38, -1.50, .21),
        (2.13, 1.40, -1.61, .21),
        (2.14, 1.40, -1.66, .21),
    ]
    voltas = [0, .015] + [i / 48 for i in range(1, 48)] + [.985, 1]
    vertices = []
    for rx, ry, z, abertura in perfil:
        for t in voltas:
            a = abertura + (2*pi - 2*abertura)*t
            prega = 1 + .025 * cos(8*a) * min(1, -z)
            vertices.append((rx*sin(a)*prega, -ry*cos(a)*prega*(1+.29*max(0,cos(a))), z - .20*max(0, cos(a))))
    n = len(voltas)
    faces = [(j*n+i, (j+1)*n+i, (j+1)*n+i+1, j*n+i+1)
             for j in range(len(perfil)-1) for i in range(n-1)]
    malha = bpy.data.meshes.new("Panos do manto")
    malha.from_pydata(vertices, [], faces)
    malha.materials.append(m.material(0))
    malha.materials.append(m.material(1))
    for f in malha.polygons:
        j, i = divmod(f.index, n-1)
        f.use_smooth = True
        f.material_index = int(i in (0, n-2) or j == len(perfil)-3)
    manto = bpy.data.objects.new(malha.name, malha)
    bpy.context.collection.objects.link(manto)
    gola = secoes(m, "Gola alta", [[(rx*sin(a), -ry*cos(a), z-.095*cos(a)) for a in angulos(40)]
                                  for rx, ry, z in [(.73,.78,-.17),(.74,.79,-.10),(.68,.72,.20),(.68,.72,.26)]])
    gola.data.materials.append(m.material(1))
    for face in gola.data.polygons:
        face.material_index = int(face.index // 40 in (0, 2))
    aro = oval(m, "Cravação", (0,-.77,-.056), (.11,.048,.115), 1)
    pedra = oval(m, "Granada", (0,-.807,-.056), (.067,.033,.073), 2)
    return [m.colocar(objeto) for objeto in (manto, gola, aro, pedra)]
