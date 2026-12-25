# base.py's primitives without modifiers or curves: each of those evaluates the whole scene again, and a set of thousands
# of pieces took minutes. Same calls, same shapes; importing this puts them in base's place.
import bpy, bmesh, math
from mathutils import Vector
import base

def _pronto(nome, bm, material, pos, rot, rx, rz, liso=False, vivo=None):
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me); bm.free()
    o = base.objeto(nome, me)
    if liso:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=vivo or math.radians(40))
    if material is not None: base.pintar(o, material)
    base._transformar(o, pos, rot, rx, rz)
    return o

def caixa(nome, w, d, h, pos, material, bevel=0.0, segs=3, rot=0.0, rx=0.0, rz=0.0, base=True, subdiv=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h + (h / 2 if base else 0)))
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(w, d, h) * 0.49), segments=segs, profile=0.5, affect="EDGES", clamp_overlap=True)
    return _pronto(nome, bm, material, pos, rot, rx, rz, liso=bevel > 0, vivo=math.radians(60))

def cilindro(nome, r, h, pos, material, verts=24, bevel=0.0, segs=2, r2=None, rot=0.0, rx=0.0, rz=0.0, base=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if base:
        for v in bm.verts: v.co.z += h / 2
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > math.radians(40)], offset=bevel, segments=segs, profile=0.5, affect="EDGES")
    return _pronto(nome, bm, material, pos, rot, rx, rz, liso=True)

def tubo(nome, pontos, raio, material, verts=10):
    pts = [base.P(*p) for p in pontos]
    pts = [p for i, p in enumerate(pts) if i == 0 or (p - pts[i - 1]).length > 1e-6]
    fechado = len(pts) > 3 and (pts[0] - pts[-1]).length < 1e-4
    if fechado: pts = pts[:-1]
    n = len(pts)
    bm = bmesh.new()
    t0 = (pts[1] - pts[0]).normalized()
    lado = t0.cross(Vector((0, 0, 1)) if abs(t0.z) < 0.9 else Vector((1, 0, 0))).normalized()
    aneis = []
    for i in range(n):
        a = pts[i - 1] if (i or fechado) else pts[i]
        b = pts[(i + 1) % n] if (i < n - 1 or fechado) else pts[i]
        t = (b - a).normalized()
        lado = (lado - t * lado.dot(t)).normalized()
        cima = t.cross(lado)
        aneis.append([bm.verts.new(pts[i] + (lado * math.cos(k / verts * math.tau) + cima * math.sin(k / verts * math.tau)) * raio) for k in range(verts)])
    for i in range(n if fechado else n - 1):
        A, B = aneis[i], aneis[(i + 1) % n]
        for k in range(verts):
            bm.faces.new((A[k], A[(k + 1) % verts], B[(k + 1) % verts], B[k]))
    if not fechado:
        bm.faces.new(list(reversed(aneis[0]))); bm.faces.new(aneis[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _pronto(nome, bm, material, (0, 0, 0), 0, 0, 0, liso=True, vivo=math.radians(70))

def engrossar(o, esp):
    """A sheet given `esp` of thickness (SOLIDIFY's, on the mesh itself)."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=esp)
    bm.to_mesh(o.data); bm.free()

base.caixa, base.cilindro, base.tubo = caixa, cilindro, tubo
