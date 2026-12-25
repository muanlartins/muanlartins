# The atlas: like the Festa's base.desdobrar (one UV map, "assado", over a group), but every island is scaled here by
# its own real area and by how close the camera gets to it (`PESO`, by the piece's name): the printed cloths and the
# floor sharp, the ceiling and the backs of things cheap. Blender's smart_project and average_islands_scale blow a
# sliver island up to infinity, and the pack then shrinks everything else to a line.
import math
import bpy, bmesh
import numpy as np
from mathutils import Vector

PESO = [("teto", 0.05), ("parede", 0.15), ("pilastra", 0.22), ("friso", 0.12), ("garganta", 0.3), ("espelho", 0.34), ("degrau_piso", 0.3),
        ("face_", 0.4), ("piso", 1.0), ("faixa", 1.5), ("tapete", 0.6), ("base_ringue", 0.05), ("saia", 1.0), ("almofada_corpo", 0.5),
        ("almofada", 1.6), ("toalha", 1.1), ("tela_monitor", 1.5), ("tela_fundo", 0.4), ("barreira", 0.3), ("mesa", 0.4), ("corda", 0.75), ("caixa_som", 0.5), ("degrau_lado", 0.4),
        ("poltrona", 0.8), ("garfo", 0.5), ("cabecote", 0.5)]


def pesar():
    """Each piece's weight kept on its faces, before the pieces are joined."""
    for o in bpy.data.objects:
        if o.type != "MESH" or "peso" in o.data.attributes:
            continue
        k = next((p for n, p in PESO if o.name.startswith(n)), 0.7)
        at = o.data.attributes.new("peso", "FLOAT", "FACE")
        at.data.foreach_set("value", np.full(len(o.data.polygons), k, np.float32))


def desdobrar(obs, margem=0.001):
    """Islands grown from the biggest faces out, over neighbours facing within 50° of them, each laid flat on its
    mean plane in real metres times its weight, then packed."""
    limite = math.cos(math.radians(50))
    for o in obs:
        if "assado" not in o.data.uv_layers:
            o.data.uv_layers.new(name="assado")
        o.data.uv_layers.active = o.data.uv_layers["assado"]
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges)
        uv = bm.loops.layers.uv["assado"]
        peso = bm.faces.layers.float.get("peso")
        bm.faces.ensure_lookup_table()
        for i, f in enumerate(bm.faces):
            f.index = i
            f.normal_update()
        visto = [False] * len(bm.faces)
        n_ilha = 0
        for f0 in sorted(bm.faces, key=lambda f: -f.calc_area()):
            if visto[f0.index]:
                continue
            n0 = f0.normal.copy()
            ilha, pilha = [], [f0]
            visto[f0.index] = True
            while pilha:
                f = pilha.pop()
                ilha.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if not visto[g.index] and g.normal.dot(n0) > limite:
                            visto[g.index] = True
                            pilha.append(g)
            n = sum((f.normal * f.calc_area() for f in ilha), Vector())
            n = n.normalized() if n.length > 1e-9 else n0
            # its axes along its longest edge, so a long strip packs straight
            e = max(f0.edges, key=lambda e: e.calc_length())
            t = e.verts[1].co - e.verts[0].co
            t = t - n * t.dot(n)
            if t.length < 1e-7:
                t = n.orthogonal()
            t.normalize()
            b = n.cross(t)
            k = (f0[peso] if peso else 0.7) * 0.02
            c = f0.verts[0].co
            for f in ilha:
                for l in f.loops:
                    d = l.vert.co - c
                    l[uv].uv = (d.dot(t) * k, d.dot(b) * k)
            n_ilha += 1
        bm.to_mesh(o.data)
        bm.free()
        print("uv ilhas", o.name, n_ilha, flush=True)
    # near the size they'll have packed, so the pack's margin (absolute, in the square's units) is the one asked for
    k = (0.7 / max(cobertura(obs)[0], 1e-9)) ** 0.5
    for o in obs:
        a = np.empty(len(o.data.loops) * 2, np.float32)
        o.data.uv_layers["assado"].data.foreach_get("uv", a)
        o.data.uv_layers["assado"].data.foreach_set("uv", a * k)
    # without their materials meanwhile: the pack corrects for the shape of the material's image, and stretched the
    # corner pads' and the tables' prints by it
    mats = {o: list(o.data.materials) for o in obs}
    for o in obs:
        for i in range(len(o.data.materials)):
            o.data.materials[i] = None
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(shape_method="CONCAVE", rotate=True, margin_method="ADD", margin=margem)
    bpy.ops.object.mode_set(mode="OBJECT")
    for o, ms in mats.items():
        for j, m in enumerate(ms):
            o.data.materials[j] = m
    print("uv esticada", round(esticada(obs), 3), flush=True)


def esticada(obs):
    """The worst stretch among the big faces: 1 is a print with square texels."""
    pior = 1.0
    for o in obs:
        uv = o.data.uv_layers["assado"].data
        for p in o.data.polygons:
            if p.area < 0.05 or len(p.loop_indices) != 4:
                continue
            ls = list(p.loop_indices)
            r = []
            for a, b in ((0, 1), (1, 2)):
                d3 = (o.data.vertices[o.data.loops[ls[a]].vertex_index].co - o.data.vertices[o.data.loops[ls[b]].vertex_index].co).length
                r.append((uv[ls[a]].uv - uv[ls[b]].uv).length / max(d3, 1e-6))
            pior = max(pior, max(r) / max(min(r), 1e-9))
    return pior


def cobertura(obs, tam=4096):
    """How much of the texture is used, and each object's texels a metre."""
    U, por = 0.0, {}
    for o in obs:
        a = np.empty(len(o.data.loops) * 2, np.float32)
        o.data.uv_layers["assado"].data.foreach_get("uv", a)
        a = a.reshape(-1, 2)
        o.data.calc_loop_triangles()
        t = np.array([tuple(x.loops) for x in o.data.loop_triangles])
        e1, e2 = a[t[:, 1]] - a[t[:, 0]], a[t[:, 2]] - a[t[:, 0]]
        u = float((np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / 2).sum())
        por[o.name] = round((u * tam * tam / sum(p.area for p in o.data.polygons)) ** 0.5)
        U += u
    return round(U, 5), por
