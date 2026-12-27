from math import cos, pi, sin

import bpy
from mathutils import Vector


ADERECO = dict(slot="oculos", nome="Óculos redondos", cores=["#b5462b"], ponto="rosto")


def modelar(m):
    vertices, faces = [], []
    lados = 10

    def tubo(caminho, raio, fechado=False):
        pontos = [Vector(p) for p in caminho]
        ini = len(vertices)
        for i, p in enumerate(pontos):
            antes = pontos[(i - 1) % len(pontos)] if fechado or i else p
            depois = pontos[(i + 1) % len(pontos)] if fechado or i + 1 < len(pontos) else p
            eixo = (depois - antes).normalized()
            guia = Vector((0, 1, 0)) if fechado else Vector((0, 0, 1))
            u = eixo.cross(guia).normalized()
            v = eixo.cross(u)
            for j in range(lados):
                a = 2 * pi * j / lados
                vertices.append(p + raio * (cos(a) * u + sin(a) * v))
        for i in range(len(pontos) if fechado else len(pontos) - 1):
            inicio = ini + i * lados
            fim = ini + (i + 1) % len(pontos) * lados
            for j in range(lados):
                k = (j + 1) % lados
                faces.append((inicio + j, inicio + k, fim + k, fim + j))
        if not fechado:
            faces.extend([tuple(reversed(range(ini, ini + lados))),
                          tuple(range(len(vertices) - lados, len(vertices)))])

    # Circular na vista frontal. A armação envolve as têmporas em profundidade.
    def frente(x):
        return -1.01 + .119 * x * x

    for lado in [-1, 1]:
        aro = []
        for i in range(44):
            a = 2 * pi * i / 44
            x = lado * (1.62 + 1.29 * cos(a))
            aro.append((x, frente(x), .03 + 1.29 * sin(a)))
        tubo(aro, .095, fechado=True)
        haste = [(2.89, frente(2.89), .22), (3.02, .10, .24), (3.29, .54, .26),
                 (3.53, 1.10, .30), (3.70, 2.12, .44), (3.83, 3.08, .73),
                 (3.94, 3.56, .93), (4.02, 3.83, .95), (4.07, 4.09, .84),
                 (4.08, 4.31, .56), (4.07, 4.45, .28), (4.03, 4.55, -.08)]
        tubo([(lado * x, y, z) for x, y, z in haste], .091)

    ponte = []
    for i in range(13):
        u = 2 * i / 12 - 1
        ponte.append((.36 * u, -1.025 + .031 * u * u, .21 + .16 * (1 - u * u)))
    tubo(ponte, .088)
    malha = bpy.data.meshes.new("Armação")
    malha.from_pydata(vertices, [], faces)
    malha.materials.append(m.material(0))
    for face in malha.polygons:
        face.use_smooth = True
    obj = bpy.data.objects.new("Óculos", malha)
    bpy.context.collection.objects.link(obj)
    return [m.colocar(obj)]
