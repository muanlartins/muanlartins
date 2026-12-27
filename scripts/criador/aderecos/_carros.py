"""Miniatures on the normal topo point. Inputs prepared by garagem/mini.py."""
import json
import sys
from math import pi, sin, cos
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

# Track centre, then front and rear axles (position, tyre radius) in workshop cm.
EIXOS = {
    "octane": (29, (39, 14.5), (-38, 14.5)),
    "fennec": (30, (41, 13.5), (-37, 13.5)),
}


def miniatura(m, modelo):
    kit = Path(sys.argv[sys.argv.index("--") + 1]).expanduser().resolve()
    carro = json.loads((kit.parent / "carros.json").read_text())[modelo]
    # Keep the flank visible at the front of the stand. Map +Z forward, +Y up
    # to the mannequin's -Y forward, +Z up in the non-uniform topo frame.
    escala = {"octane": .019, "fennec": .0187}[modelo]
    giro = Matrix.Rotation(-pi * .235, 4, 'Z')
    quadro = Matrix.Translation((0, 0, .048)) @ Matrix.Diagonal((1, .967, .71, 1)) @ giro @ Matrix.Scale(escala, 4)
    partes = []

    def malha(nome, pontos, faces, tinta, limite=0):
        me = bpy.data.meshes.new(nome)
        me.from_pydata(pontos, [], faces)
        if limite:
            bm = bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.035)
            bm.to_mesh(me)
            bm.free()
        me.transform(quadro)
        me.materials.append(m.material(tinta))
        ob = bpy.data.objects.new(nome, me)
        bpy.context.collection.objects.link(ob)
        if limite and len(me.polygons) > limite:
            mod = ob.modifiers.new("Miniatura", "DECIMATE")
            mod.ratio = limite / len(me.polygons)
        partes.append(m.colocar(ob))

    for p in carro:
        nome = p["nome"].split("_")[-1]
        limite = {"Chassis": 395, "Body": 1090, "Paint": 455, "Headlights": 80, "Window": 138}.get(nome, 0)
        malha(nome, [(x, -z, y) for x, y, z in p["v"]], list(zip(*[iter(p["f"])]*3)), p["tinta"], limite)

    def aneis(nome, perfil, n, pos, tinta):
        pontos, faces = [], []
        for j, (d, r) in enumerate(perfil):
            for i in range(n):
                a = 2*pi*i/n
                pontos.append(pos(d, r*cos(a), r*sin(a)))
                if j:
                    a0, b0 = (j-1)*n+i, (j-1)*n+(i+1)%n
                    faces.append((a0, b0, b0+n, a0+n))
        faces.extend([tuple(reversed(range(n))), tuple(range(len(pontos)-n, len(pontos)))])
        malha(nome, pontos, faces, tinta)

    # Shape the underside like a cap, so the normal hair fitting can tuck
    # even a bun or long spikes under the track without lifting the wheels.
    inv = quadro.inverted()
    def apoio(d, x, y):
        return inv @ Vector((x, y*1.04, d))
    aneis("Copa", [(-.35, 1.025), (-.21, .97), (.043, .87)], 20, apoio, 1)
    aneis("Faixa", [(-.36, 1.037), (-.275, 1.008)], 20, apoio, 0)
    aneis("Pista", [(-4, 46), (0, 49)], 20, lambda d, a, b: (a, b*1.39, d), 1)
    # Checkered flag on the front of the band, clear of the wheel arches.
    for i in range(6):
        j = i % 2
        def ponto(col, lin):
            a = (col-3)*.159
            r = 1.014 - .046*lin
            return inv @ Vector((r*sin(a), -1.04*r*cos(a), -.267+.112*lin))
        malha("Xadrez", [ponto(i,j), ponto(i+1,j), ponto(i+1,j+1), ponto(i,j+1)], [(0,1,2,3)], 2)
    x, frente, tras = EIXOS[modelo]
    for s in [-1, 1]:
        for z, r in [frente, tras]:
            def eixo(d, a, b):
                return (s*(x+d), -z+s*a, r+b)
            aneis("Pneu", [(-6, r), (5, r), (7, r*.86)], 12, eixo, 1)
            aneis("Aro", [(6.8, r*.64), (7.5, r*.64)], 10, eixo, 2)
            aneis("Cubo", [(7.4, r*.39), (8, r*.39)], 6, eixo, 1)
        if modelo == "octane":
            aneis("Farol", [(65, 3.1), (68.7, 3.1)], 8, lambda d, a, b: (s*16+a, -d, 18+b), 2)
    return partes
