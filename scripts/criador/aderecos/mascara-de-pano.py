"""Cut the mask on the mannequin's cheeks and jaw, in the neutral pose."""

from math import cos, pi, sin
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = {
    "slot": "face",
    "nome": "Máscara de tecido ninja",
    "ponto": "maxilar",
    "cores": ["#2d394e", "#414c64"],
}


def modelar(m):
    olhos = m.objeto("ponto:rosto").matrix_world
    vertices, faces = [], []

    def altura(p):
        # Descends below the eye and rises to the bridge and the ears.
        x = abs(p.x)
        return -0.82 + 0.25 * cos(min(x / 1.7, 1) * pi) + 0.58 * min(x / 3.7, 1) ** 2

    def cortar(poligono, distancia):
        recorte = []
        for i, (p, n) in enumerate(poligono):
            q, nq = poligono[i - 1]
            a, b = distancia(p), distancia(q)
            if (a <= 0) != (b <= 0):
                t = b / (b - a)
                recorte.append((q.lerp(p, t), nq.lerp(n, t).normalized()))
            if a <= 0:
                recorte.append((p, n))
        return recorte

    # The front of the jaw belongs to Face. The nape and the back of the
    # cheeks belong to Body. Cutting both gives one continuous fabric band.
    for nome in ("rosto:Facebaked_7", "corpo:Body"):
        pele = m.objeto(nome)
        local = olhos.inverted() @ pele.matrix_world
        normais = local.to_3x3().inverted().transposed()
        for pol in pele.data.polygons:
            pontos = []
            for idx in pol.vertices:
                vert = pele.data.vertices[idx]
                p = local @ vert.co
                pontos.append((p, (normais @ vert.normal).normalized()))
            # Leave the ear lobes visible; the tie goes under them.
            if all(abs(p.x) > 3.30 for p, n in pontos):
                continue
            pontos = cortar(pontos, lambda p: p.z - altura(p))
            pontos = cortar(pontos, lambda p: -3.96 - p.z)
            if len(pontos) < 3:
                continue
            comeco = len(vertices)
            for p, n in pontos:
                margem = 0.12 + 0.065 * max(0, 1 - abs(p.x) / 2)
                vertices.append(p + n * margem)
            faces.append(tuple(range(comeco, len(vertices))))
    malha = bpy.data.meshes.new("Tecido cortado no molde")
    malha.from_pydata(vertices, [], faces)
    malha.materials.append(m.material(0))
    for f in malha.polygons:
        f.use_smooth = True
    pano = bpy.data.objects.new("Máscara", malha)
    bpy.context.collection.objects.link(pano)
    pano.matrix_world = olhos
    # Cover the opening of the lips and join the underside of the jaw to the collar.
    aneis = []
    for z, y, rx, ry in [
        (-1.50, 0.49, 1.55, 1.68),
        (-2.03, 0.61, 1.55, 1.78),
        (-2.58, 0.68, 1.51, 1.51),
        (-3.10, 0.73, 1.17, 1.22),
        (-3.55, 1.03, 1.10, 1.0),
        (-3.94, 1.43, 1.03, 0.9),
    ]:
        aneis.append([(rx * cos(a), y + ry * sin(a), z) for a in angulos(40)])
    gola = secoes(m, "Tecido sob o queixo", aneis)
    gola.matrix_world = olhos
    gola.data.materials.append(m.material(1))
    for pol in gola.data.polygons:
        if 160 <= pol.index < 200:
            pol.material_index = 1
    return [pano, gola]
