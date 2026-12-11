"""Nadadeiras articuladas e pés palmados, construídos sobre os ossos de cada lado."""

from math import cos, pi, sin
import bpy
from mathutils import Vector


def extremidades(arm, ossos, asas):
    vertices, faces, pesos = [], [], []
    lados = 14
    for lado in "LR":
        o = lambda nome: ossos[f"{lado}_{nome}"]
        if asas:
            apoios = [o(n) for n in ("UpperArm", "LowerArm", "Hand", "Middle3_end")]
            juntas = ["UpperArm", "LowerArm", "Hand", "Hand"]
            medidas = [
                (0, 0.023, 0.028),
                (0.34, 0.044, 0.039),
                (0.82, 0.063, 0.040),
                (1, 0.071, 0.039),
                (1.43, 0.078, 0.033),
                (1.81, 0.066, 0.028),
                (2, 0.061, 0.021),
                (2.55, 0.040, 0.018),
                (3, 0.008, 0.008),
            ]
        else:
            apoios = [o(n) for n in ("Foot", "ToeBase", "ToeBase_end")]
            juntas = ["Foot", "ToeBase", "ToeBase"]
            medidas = [
                (0, 0.044, 0.048),
                (0.30, 0.052, 0.042),
                (0.72, 0.072, 0.030),
                (1, 0.081, 0.023),
                (1.48, 0.089, 0.017),
                (1.86, 0.094, 0.012),
                (2, 0.095, 0.009),
            ]
        inicio = len(vertices)
        for nivel, (t, largura, espessura) in enumerate(medidas):
            j = min(int(t), len(apoios) - 2)
            f = t - j
            centro = apoios[j].lerp(apoios[j + 1], f)
            eixo = (apoios[j + 1] - apoios[j]).normalized()
            if asas:
                # The broad plane faces the viewer; the narrow edge is visible from the side.
                transversal = eixo.cross(Vector((0, -1, 0))).normalized()
                frente = eixo.cross(transversal)
            else:
                transversal = Vector((1, 0, 0))
                frente = Vector((0, 0, 1))
                centro.z = max(0.016, centro.z - 0.018)
            for k in range(lados):
                a = 2 * pi * k / lados
                pt = (
                    centro
                    + largura * cos(a) * transversal
                    + espessura * sin(a) * frente
                )
                if not asas:
                    # Three rounded toes with two scoops in the membrane.
                    pt.y -= max(0, t - 1) * (0.040 + 0.035 * cos(2 * pi * cos(a)))
                    pt.z = max(0.005, pt.z)
                vertices.append(pt)
                mistura = (
                    min(1, max(0, (f - 0.57) / 0.43)) * 0.5
                    if juntas[j] != juntas[j + 1]
                    else 0
                )
                pesos.append((lado, juntas[j], juntas[j + 1], mistura))
                if nivel:
                    idx = inicio + nivel * lados + k
                    prox = inicio + nivel * lados + (k + 1) % lados
                    faces.append((idx - lados, prox - lados, prox, idx))
        faces.extend(
            [
                tuple(reversed(range(inicio, inicio + lados))),
                tuple(range(len(vertices) - lados, len(vertices))),
            ]
        )
    nome = "Asas nadadeiras" if asas else "Pés palmados"
    mesh = bpy.data.meshes.new(nome)
    mesh.from_pydata(vertices, [], faces)
    ob = bpy.data.objects.new(nome, mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = arm
    for n in ["T1", "T2"]:
        mesh.materials.append(bpy.data.materials.new(n))
    for face in mesh.polygons:
        face.use_smooth = True
        face.material_index = int(not asas and face.normal.z < -0.65)
    for i, (lado, osso, seguinte, peso) in enumerate(pesos):
        for nome, valor in [(osso, 1 - peso), (seguinte, peso)]:
            if valor:
                chave = f"J_Bip_{lado}_{nome}"
                grupo = ob.vertex_groups.get(chave) or ob.vertex_groups.new(name=chave)
                grupo.add([i], valor, "REPLACE")
    ob.modifiers.new("Armature", "ARMATURE").object = arm
    return ob
