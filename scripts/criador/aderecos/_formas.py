"""Seções de malha nas coordenadas locais do adereço."""
from math import cos, pi, sin

import bpy
from mathutils import Vector


def secoes(m, nome, aneis, cor=0, suave=True, fechado=False):
    """Une contornos de igual tamanho, na ordem anti-horária vista da ponta."""
    n = len(aneis[0])
    vertices = [p for anel in aneis for p in anel]
    faces = []
    for i in range(len(aneis) if fechado else len(aneis) - 1):
        a, b = i * n, (i + 1) % len(aneis) * n
        for j in range(n):
            k = (j + 1) % n
            faces.append((a + j, a + k, b + k, b + j))
    if not fechado:
        faces.extend([tuple(reversed(range(n))), tuple(range(len(vertices) - n, len(vertices)))])
    malha = bpy.data.meshes.new(nome)
    malha.from_pydata(vertices, [], faces)
    malha.materials.append(m.material(cor))
    for f in malha.polygons:
        f.use_smooth = suave and (fechado or f.index < len(faces) - 2)
    obj = bpy.data.objects.new(nome, malha)
    bpy.context.collection.objects.link(obj)
    return obj


def angulos(n):
    return [2 * pi * i / n for i in range(n)]


def tubo(m, nome, centros, raios, cor=0, lados=10, guia=(0, 1, 0), fechado=False):
    pontos = [Vector(p) for p in centros]
    aneis = []
    for i, (p, raio) in enumerate(zip(pontos, raios, strict=True)):
        anterior = pontos[(i - 1) % len(pontos)] if i or fechado else p
        proximo = pontos[(i + 1) % len(pontos)] if i < len(pontos) - 1 or fechado else p
        t = (proximo - anterior).normalized()
        u = t.cross(Vector(guia)).normalized()
        v = t.cross(u)
        aneis.append([p + raio * (u * cos(a) + v * sin(a)) for a in angulos(lados)])
    return secoes(m, nome, aneis, cor, fechado=fechado)


def oval(m, nome, centro, raios, cor=0, lados=20, faixas=8):
    x, y, z = centro
    rx, ry, rz = raios
    # Calotas planas muito pequenas nas extremidades evitam vértices coincidentes.
    latitudes = [-pi / 2 + .025] + [pi * (i / faixas - .5) for i in range(1, faixas)] + [pi / 2 - .025]
    return secoes(m, nome, [[(x + rx * cos(b) * cos(a), y + ry * cos(b) * sin(a), z + rz * sin(b))
                              for a in angulos(lados)] for b in latitudes], cor)


def nariz(m, nome, niveis, contorno, queda_da_ponta=0):
    """Da base ao dorso. Cada nível dá altura, meia largura e avanço no eixo da face."""
    fundo = 0.66  # embutido no rosto do molde, inclusive junto às bochechas
    aneis = [
        [(x * largura, -(fundo + t * (frente - fundo)), altura - queda_da_ponta * t**3)
         for x, t in contorno]
        for altura, largura, frente in niveis
    ]
    return [m.colocar(secoes(m, nome, aneis))]
