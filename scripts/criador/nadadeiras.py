"""Nadadeiras articuladas e pés palmados, construídos sobre os ossos de cada lado."""

from math import cos, pi, sin
import bpy
from mathutils import Vector


def extremidades(arm, ossos, asas, patas=False):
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
        if patas:
            medidas = ([(0,.043,.04), (.27,.058,.062), (.8,.061,.059), (1,.056,.055),
                        (1.38,.058,.055), (1.84,.062,.057), (2,.059,.053), (2.22,.045,.043), (2.34,.013,.012)]
                       if asas else [(0,.062,.05), (.38,.075,.06), (.9,.083,.05), (1.32,.086,.045),
                                     (1.65,.078,.04), (1.86,.057,.031), (1.94,.04,.021)])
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
                if patas:
                    centro += .038*min(t, 1)*(-1 if lado == "L" else 1)*transversal
            else:
                transversal = Vector((1, 0, 0))
                frente = Vector((0, 0, 1))
                centro.z = max(.048, centro.z) if patas else max(0.016, centro.z - 0.018)
            for k in range(lados):
                a = 2 * pi * k / lados
                pt = (
                    centro
                    + largura * cos(a) * transversal
                    + espessura * sin(a) * frente
                )
                if not asas and not patas:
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
    garras = len(faces)
    if patas:
        for lado in "LR":
            osso = "Hand" if asas else "ToeBase"
            ponta = ossos[f"{lado}_{osso}"]
            direcao = ((ponta-ossos[f"{lado}_LowerArm"]).normalized() if asas else Vector((0,-1,0)))
            horizontal = direcao.cross(Vector((0,1,0))).normalized() if asas else Vector((1,0,0))
            normal = direcao.cross(horizontal)
            for dedo in (-1,0,1):
                centro = ponta + direcao*(.024 if asas else .022) + dedo*(.036 if asas else .047)*horizontal
                if asas:
                    centro += .038*(1 if lado == "L" else -1)*horizontal
                else:
                    centro.z = .036
                inicio = len(vertices)
                for j,(t,r) in enumerate([(0,.021),(.022,.022),(.065 if dedo==0 else .056,.002)]):
                    for k in range(8):
                        a = pi*k/4
                        vertices.append(centro+t*(direcao+dedo*.24*horizontal)+r*(cos(a)*normal+sin(a)*horizontal))
                        pesos.append((lado,osso,osso,0))
                        if j:
                            i = inicio+j*8+k
                            prox = inicio+j*8+(k+1)%8
                            faces.append((i-8,i,prox,prox-8))
                faces.append(tuple(range(inicio,inicio+8)))
    nome = "Asas nadadeiras" if asas else "Pés palmados"
    if patas: nome = "Patas"
    mesh = bpy.data.meshes.new(nome)
    mesh.from_pydata(vertices, [], faces)
    ob = bpy.data.objects.new(nome, mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = arm
    for n in ["T1", "T2"]:
        mesh.materials.append(bpy.data.materials.new(n))
    for face in mesh.polygons:
        face.use_smooth = True
        face.material_index = int(face.index >= garras) if patas else int(not asas and face.normal.z < -0.65)
    for i, (lado, osso, seguinte, peso) in enumerate(pesos):
        for nome, valor in [(osso, 1 - peso), (seguinte, peso)]:
            if valor:
                chave = f"J_Bip_{lado}_{nome}"
                grupo = ob.vertex_groups.get(chave) or ob.vertex_groups.new(name=chave)
                grupo.add([i], valor, "REPLACE")
    ob.modifiers.new("Armature", "ARMATURE").object = arm
    return ob
