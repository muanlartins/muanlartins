# What the live games' sets share, over the Festa's base.py: lights, many small pieces in one mesh, raised letters.
# Page coordinates: (x, z, y), metres, a character about 1 m tall.
import math, random
import bpy, bmesh
from mathutils import Vector, Matrix, Euler
import base
from base import P, caixa, cilindro, esfera, tubo, malha, mat, em, marca


def luz(tipo, onde, alvo, forca, cor="#ffffff", **o):
    l = bpy.data.lights.new("luz", tipo)
    l.energy = forca
    l.color = base._rgb(cor)[:3]
    for k, v in o.items():
        setattr(l, k, v)
    ob = bpy.data.objects.new("luz", l)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = P(*onde)
    if alvo:
        ob.rotation_euler = (P(*alvo) - ob.location).to_track_quat("-Z", "Y").to_euler()
    return ob


def spot(onde, alvo, forca, cor="#ffffff", ang=50, macio=0.6, raio=0.08):
    return luz("SPOT", onde, alvo, forca, cor, spot_size=math.radians(ang), spot_blend=macio, shadow_soft_size=raio)


def painel(onde, alvo, forca, cor="#ffffff", w=2.0, h=1.0):
    return luz("AREA", onde, alvo, forca, cor, shape="RECTANGLE", size=w, size_y=h)


class Monte:
    """Many small bevelled boxes in one mesh (foam cubes, planks, stones): soma(w, d, h, pos, euler)."""

    def __init__(self, bevel=0.0, segs=2):
        self.bm = bmesh.new()
        self.bevel, self.segs = bevel, segs

    def soma(self, w, d, h, pos, giro=(0, 0, 0), bevel=None):
        b = self.bevel if bevel is None else bevel
        parte = bmesh.new()
        bmesh.ops.create_cube(parte, size=1.0)
        for v in parte.verts:
            v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
        if b > 0:
            bmesh.ops.bevel(parte, geom=parte.edges[:], offset=min(b, min(w, d, h) * 0.45), segments=self.segs, affect="EDGES", profile=0.6)
        m = Matrix.Translation(P(*pos)) @ Euler(giro, "XYZ").to_matrix().to_4x4()
        parte.transform(m)
        me = bpy.data.meshes.new("tmp")
        parte.to_mesh(me)
        parte.free()
        self.bm.from_mesh(me)
        bpy.data.meshes.remove(me)
        return self

    def objeto(self, nome, material, liso=True):
        me = bpy.data.meshes.new(nome)
        self.bm.to_mesh(me)
        self.bm.free()
        o = base.objeto(nome, me)
        for p in me.polygons:
            p.use_smooth = False
        return base.pintar(o, material)


def letra(nome, txt, altura, prof, pos, material, rot=0.0, rx=0.0, rz=0.0, chanfro=0.01, fonte=None):
    """Raised letters standing up, facing +z, `altura` tall, their foot at pos."""
    cu = bpy.data.curves.new(nome, "FONT")
    if fonte:
        cu.font = bpy.data.fonts.load(fonte, check_existing=True)
    cu.body, cu.align_x, cu.size, cu.extrude, cu.bevel_depth, cu.bevel_resolution = txt, "CENTER", 1.0, prof / 2, chanfro, 2
    ob = bpy.data.objects.new(nome + "_c", cu)
    base._ligar(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    ys = [v.co.y for v in me.vertices]
    k = altura / (max(ys) - min(ys))
    for v in me.vertices:
        x, y, z = v.co
        v.co = Vector((x * k, -z, (y - min(ys)) * k))
    o = base.objeto(nome, me)
    base.pintar(o, material)
    base._transformar(o, pos, rot, rx, rz)
    return o


def juntos(nome, antes):
    """Everything made since `antes` (a set of objects) as one object, its origin where the group's bottom centre is."""
    obs = [o for o in bpy.data.objects if o not in antes and o.type == "MESH"]
    with bpy.context.temp_override(active_object=obs[0], selected_editable_objects=obs, selected_objects=obs):
        bpy.ops.object.join()
    obs[0].name = nome
    return obs[0]


def origem(o, pos):
    """The object's origin moved to a page point (a hinge), its rotation and scale applied."""
    bpy.context.view_layer.update()
    mw = o.matrix_world.copy()
    o.data.transform(Matrix.Translation(-P(*pos)) @ mw)
    o.matrix_world = Matrix.Translation(P(*pos))
    return o


def trelica(nome, a, b, material, lado=0.26, passo=0.42, r=0.018):
    A, B = Vector(a), Vector(b)
    d = (B - A).normalized()
    s = d.cross(Vector((0, 0, 1)))
    s = s.normalized() if s.length > 0.1 else Vector((1, 0, 0))
    u = s.cross(d).normalized()
    q = [(s * x + u * y) * (lado / 2) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    n = max(1, round((B - A).length / passo))
    for k in q:
        tubo(nome, [tuple(A + k), tuple(B + k)], r, material, 8)
    for i in range(n):
        p, p2 = A + (B - A) * (i / n), A + (B - A) * ((i + 1) / n)
        for j in range(4):
            e, f = (q[j], q[(j + 1) % 4]) if (i + j) % 2 else (q[(j + 1) % 4], q[j])
            tubo(nome, [tuple(p + e), tuple(p2 + f)], r * 0.6, material, 4)


def cano(nome, pontos, raio, material, verts=10):
    """base.tubo without the curve: that one evaluates the whole scene at each tube, minutes in a set with a thousand."""
    ps = [P(*p) for p in pontos]
    vs, fs = [], []
    u = None
    for i, p in enumerate(ps):
        d = (ps[min(i + 1, len(ps) - 1)] - ps[max(i - 1, 0)]).normalized()
        if u is None:
            u = d.orthogonal().normalized()
        u = (u - d * u.dot(d)).normalized()
        w = d.cross(u)
        vs += [p + (u * math.cos(a) + w * math.sin(a)) * raio for a in [2 * math.pi * k / verts for k in range(verts)]]
    n = len(ps)
    for j in range(n - 1):
        fs += [(j * verts + k, j * verts + (k + 1) % verts, (j + 1) * verts + (k + 1) % verts, (j + 1) * verts + k) for k in range(verts)]
    fs += [tuple(reversed(range(verts))), tuple((n - 1) * verts + k for k in range(verts))]
    me = bpy.data.meshes.new(nome)
    me.from_pydata([tuple(v) for v in vs], [], fs)
    o = base.objeto(nome, me)
    for f in me.polygons:
        f.use_smooth = len(f.vertices) == 4
    return base.pintar(o, material)


def sigma(nome, altura, prof, pos, material, rot=0.0):
    """The channel's Σ standing up, facing +z (the letters' font hasn't got one), its foot at pos. In convex pieces: one
    outline this hollow comes out with its faces turned, and bakes dark."""
    x, z, y = pos
    for k, pts in enumerate((
        [(-0.36, 0), (0.38, 0), (0.38, 0.15), (-0.36, 0.15)], [(0.24, 0.1), (0.38, 0.1), (0.38, 0.24), (0.24, 0.24)],
        [(-0.36, 0.85), (0.38, 0.85), (0.38, 1), (-0.36, 1)], [(0.24, 0.76), (0.38, 0.76), (0.38, 0.9), (0.24, 0.9)],
        [(-0.36, 0.13), (-0.11, 0.13), (0.16, 0.5), (-0.08, 0.5)], [(-0.08, 0.5), (0.16, 0.5), (-0.11, 0.87), (-0.36, 0.87)],
    )):
        base.contorno_plano(nome, [(a * altura, b * altura) for a, b in pts], prof, (x, z + 0.0005 * k, y), material, rot=rot, rx=math.pi / 2)
